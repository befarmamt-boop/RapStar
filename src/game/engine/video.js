// Music video: one released track can get one video. The artist picks a style
// and a director — each has its own price, and the director its own craft and
// days — and the budget leaves the wallet on the day the order is placed. The
// video takes its days to make; the day it comes out, the video platforms
// and the shares pick up, the track's own chance of catching fire rises, and
// the feed says so.

import { fa } from '../../ui/format.js';

// The styles a video can be shot in: each has a price and a length of its
// own, and a pull on how much it shows the track.
export const VIDEO_STYLES = [
  { id: 'lyric', name: 'لیریک', cost: 140, days: 2, reach: 1.0, fire: 0.1, color: '#8fc9ff' },
  { id: 'street', name: 'خیابانی', cost: 260, days: 3, reach: 1.3, fire: 0.18, color: '#ffc94a' },
  { id: 'live', name: 'زنده', cost: 380, days: 3, reach: 1.25, fire: 0.16, color: '#ff5c9a' },
  { id: 'animated', name: 'انیمیشنی', cost: 620, days: 5, reach: 1.55, fire: 0.24, color: '#54e8b0' },
  { id: 'cinematic', name: 'سینمایی', cost: 900, days: 7, reach: 1.9, fire: 0.3, color: '#e4dff2' }
];

// The directors: a fee, how much care they take (the craft that multiplies
// what the style does), and how many extra days they ask for.
export const VIDEO_DIRECTORS = [
  { id: 'self', name: 'خودت', fee: 0, care: 0.85, days: 0 },
  { id: 'under', name: 'زیرزمینی', fee: 130, care: 1.0, days: 0 },
  { id: 'pro', name: 'حرفه‌ای', fee: 340, care: 1.2, days: 1 },
  { id: 'famous', name: 'مشهور', fee: 760, care: 1.45, days: 1 }
];

export const VIDEO_NEWS_KEPT = 12;

export function videoStyle(id) {
  return VIDEO_STYLES.find((s) => s.id === id) ?? VIDEO_STYLES[0];
}

export function videoDirector(id) {
  return VIDEO_DIRECTORS.find((d) => d.id === id) ?? VIDEO_DIRECTORS[0];
}

/// What a video of this style and director costs, how many days it takes
/// and how much it pulls: the budget is both prices together, and the craft of
/// the director carries both the reach and the fire the style has.
export function videoPlan(styleId, directorId) {
  const style = videoStyle(styleId);
  const director = videoDirector(directorId);
  return {
    style,
    director,
    budget: style.cost + director.fee,
    days: style.days + director.days,
    reach: style.reach * director.care,
    fire: style.fire * director.care
  };
}

/// A music video kept in a save, with anything missing filled in so an older
/// or a hand-edited slot still behaves.
export function cleanVideo(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (!VIDEO_STYLES.some((s) => s.id === raw.style)) return null;
  if (!VIDEO_DIRECTORS.some((d) => d.id === raw.director)) return null;
  const state = raw.state === 'released' ? 'released' : raw.state === 'production' ? 'production' : null;
  if (!state) return null;

  const plan = videoPlan(raw.style, raw.director);
  const num = (v) => Math.max(0, Math.round(Number(v) || 0));
  const fin = (v) => Number.isFinite(Number(v)) && Number(v) > 0;
  const days = num(raw.days) || plan.days;

  return {
    state,
    style: raw.style,
    director: raw.director,
    budget: num(raw.budget) || plan.budget,
    days,
    daysLeft: state === 'production' ? Math.min(days, num(raw.daysLeft)) : 0,
    reach: fin(raw.reach) ? Number(raw.reach) : plan.reach,
    fire: Number.isFinite(Number(raw.fire)) && Number(raw.fire) >= 0 ? Number(raw.fire) : plan.fire,
    startedDay: num(raw.startedDay),
    releasedDay: state === 'released' ? Math.max(1, num(raw.releasedDay)) : null,
    views: num(raw.views),
    shares: num(raw.shares)
  };
}

/// Places the order: the budget leaves the wallet now and the video goes into
/// production for the days the style and the director ask for.
export function startVideo(state, trackId, styleId, directorId) {
  const track = (state.tracks ?? []).find((t) => t.id === trackId);
  if (!track || track.state !== 'released') return { ok: false, reason: 'track' };
  if (track.video) return { ok: false, reason: 'made' };

  const plan = videoPlan(styleId, directorId);
  if ((Number(state.money) || 0) < plan.budget) return { ok: false, reason: 'money', plan };
  if (!state.spend(plan.budget)) return { ok: false, reason: 'money', plan };

  track.video = {
    state: 'production',
    style: plan.style.id,
    director: plan.director.id,
    budget: plan.budget,
    days: plan.days,
    daysLeft: plan.days,
    reach: plan.reach,
    fire: plan.fire,
    startedDay: state.day,
    releasedDay: null,
    views: 0,
    shares: 0
  };
  state.save();
  return { ok: true, plan, video: track.video };
}

/// One day in the studio: every video in production counts down, and the
/// day one reaches zero it comes out — its news goes to the feed, and from
/// today on the day's simulation lets it work.
export function advanceVideos(state) {
  const day = state.day;
  for (const track of state.tracks ?? []) {
    const video = track.video;
    if (!video || video.state !== 'production') continue;

    video.daysLeft = Math.max(0, (Number(video.daysLeft) || 0) - 1);
    if (video.daysLeft > 0) continue;

    video.state = 'released';
    video.daysLeft = 0;
    video.releasedDay = day;

    const style = videoStyle(video.style);
    const director = videoDirector(video.director);
    const item = {
      day,
      trackId: track.id,
      outlet: 'خبر خودت',
      color: '#54e8b0',
      kind: 'video',
      text: `موزیک ویدیوی «${track.title}» با سبک ${style.name} و کارگردانی ${director.name} منتشر شد`
    };
    state.videoNews = [item, ...(state.videoNews ?? [])].slice(0, VIDEO_NEWS_KEPT);
  }
}

/// What a released video does for its track in one day: its own views on the
/// video platforms and its own shares, both fading as the video gets older.
export function videoDay(video, record, day, rng) {
  if (!video || video.state !== 'released') return { views: 0, shares: 0 };

  const age = Math.max(0, day - (Number(video.releasedDay) || day));
  const fresh = Math.exp(-age / 10);
  const reach = Math.max(0.5, Number(video.reach) || 1);
  const roll = 0.85 + 0.3 * (rng ? rng() : 0.5);
  const plays = Math.max(0, Number(record?.streams) || 0);
  const shares = Math.max(0, Number(record?.shares) || 0);

  const views = Math.round((60 + plays * 0.08 + shares * 12) * reach * (0.35 + 0.65 * fresh) * roll);
  const extra = Math.round(views * (0.015 + 0.06 * Math.max(0, Number(video.fire) || 0)));
  return { views, shares: Math.max(1, extra) };
}

/// How much a released video raises the chance that its own track catches
/// fire: the style's fire and the director's craft, strongest while fresh.
export function videoSpark(track, state) {
  const video = track?.video;
  if (!video || video.state !== 'released') return 0;
  const age = Math.max(0, (Number(state?.day) || 0) - (Number(video.releasedDay) || 0));
  const fresh = Math.exp(-age / 18);
  return Math.max(0, Number(video.fire) || 0.12) * (0.35 + 0.65 * fresh);
}

/// The video's own figures as one line, for the track's page.
export function videoLine(video) {
  if (!video) return '';
  const style = videoStyle(video.style);
  const director = videoDirector(video.director);
  return `${style.name} · ${director.name} · بودجه ${fa(video.budget)} پول`;
}
