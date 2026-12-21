// What each in-game app has to show, worked out from the career itself. The
// three apps each look different, but they all live on the same data: the
// tracks an account carries, what that account earned and is still owed, and
// what the world did to the artist's music there.

import { fa, faShort } from '../ui/format.js';
import { platformById, beatById, METRIC_NAMES } from './data.js';
import { trackLength } from './releases.js';
import { VIRAL_CAUSES } from './engine/viral.js';
import { stageById } from './engine/performance.js';

/// The artist's own tracks that are actually out on one platform.
export function tracksOn(state, id) {
  return state.releasedTracks
    .filter((t) => (t.platforms ?? []).includes(id))
    .sort((a, b) => (Number(b.streams) || 0) - (Number(a.streams) || 0));
}

/// The colour a track's cover tile takes: the beat's own colour, falling back
/// to a neutral slate when the beat is unknown.
export function trackColor(state, track) {
  const beat = beatById(track.beatId);
  return beat?.color ?? 0x8fc9ff;
}

/// How long a track runs, in seconds, from its beat's tempo.
export function trackSeconds(track) {
  const beat = beatById(track.beatId);
  return beat ? trackLength(beat) : 180;
}

/// The stage's name, for rows that say where a track is in its life.
export function stageName(track) {
  return stageById(track.stage)?.name ?? '';
}

/// A day count, read as "how long ago".
export function ago(state, day) {
  const age = Math.max(0, (state.day ?? 1) - (Number(day) || 1));
  return age === 0 ? 'امروز' : `${fa(age)} روز پیش`;
}

/// The notifications one platform's account holds, worked out from what
/// actually happened: viral moments, chart entries, money waiting to settle,
/// yesterday's earnings and the newest release. Nothing here is invented —
/// every row comes from a record the game already keeps.
export function notifications(state, id) {
  const platform = platformById(id);
  if (!platform) return [];
  const out = [];
  const seen = new Set();
  const push = (item) => {
    if (!item || seen.has(item.title)) return;
    seen.add(item.title);
    out.push(item);
  };
  const mine = tracksOn(state, id);
  const byKey = new Map(mine.map((t) => [`p:${t.id}`, t]));

  for (const track of mine) {
    for (const event of track.viral ?? []) {
      const cause = VIRAL_CAUSES.find((c) => c.id === event.cause) ?? VIRAL_CAUSES[0];
      push({
        icon: event.comeback ? 'rotate-ccw' : 'flame',
        color: '#ff9a4d',
        title: `«${track.title}» ${event.comeback ? 'دوباره سر زبان‌ها آمد' : 'ویروسی شد'}`,
        note: `${cause.name} · اوج ${faShort(event.peak ?? 0)} استریم`,
        day: event.day
      });
    }
  }

  const charts = state.charts;
  if (charts) {
    const boards = [
      [charts.top, 'چارت اصلی'],
      [charts.trending, 'چارت ترند'],
      [charts.viral, 'چارت ویروسی']
    ];
    for (const [board, name] of boards) {
      for (const entry of board ?? []) {
        const track = byKey.get(entry.key);
        if (!track) continue;
        push({
          icon: 'trending-up',
          color: '#4fdc8b',
          title: `«${track.title}» در ${name}`,
          note: `رتبه ${fa(entry.rank)} · ${faShort(entry.week)} استریم این هفته`,
          day: charts.day
        });
      }
    }
    const rising = (charts.rising ?? []).find((entry) => entry.key === 'artist:p');
    if (rising) {
      push({
        icon: 'sparkles',
        color: '#ffc94a',
        title: 'تو در فهرست هنرمندان در حال اوجی',
        note: `رتبه ${fa(rising.rank)} این هفته`,
        day: charts.day
      });
    }
  }

  const bucket = state.pending?.[id];
  if (bucket && bucket.amount > 0) {
    push({
      icon: 'banknote',
      color: '#ffc94a',
      title: `${faShort(bucket.amount)} پول در انتظار تسویه`,
      note: `از روز ${fa(bucket.since)} · ${platform.name} هر ${fa(platform.payout.days)} روز تسویه می‌کند`,
      day: bucket.since
    });
  }

  const last = (state.ledger ?? []).slice(-1)[0];
  const by = last?.byPlatform?.[id];
  if (by && (Number(by.earnings) || 0) > 0) {
    push({
      icon: 'banknote',
      color: '#4fdc8b',
      title: `درآمد روز ${fa(last.day)} از ${platform.name}`,
      note: `${faShort(by.net)} پول خالص · ${faShort(by.units ?? by.streams ?? 0)} ${platform.unitName}`,
      day: last.day
    });
  }

  const fresh = state.lastPublish;
  if (fresh && (fresh.platforms ?? []).includes(id)) {
    push({
      icon: 'circle-play',
      color: '#ff4d8d',
      title: `«${fresh.title}» منتشر شد`,
      note: `روی ${platform.name} و ${fa(Math.max(0, fresh.platforms.length - 1))} پلتفرم دیگر`,
      day: fresh.releasedDay
    });
  }

  if (state.isMonetized(id)) {
    push({
      icon: 'badge-check',
      color: '#4fdc8b',
      title: 'درآمدزایی روی این حساب فعاله',
      note: `مدل ${platform.modelName} · سهم هنرمند ${fa(Math.round((platform.share ?? 1) * 100))}٪`,
      day: state.day
    });
  }

  if (!out.length) {
    push({
      icon: 'bell',
      color: '#8f8f98',
      title: 'فعلا خبری نیست',
      note: 'یه ترک تازه منتشر کن یا یک روز جلو برو.',
      day: state.day
    });
  }

  return out.sort((a, b) => (Number(b.day) || 0) - (Number(a.day) || 0)).slice(0, 12);
}

/// Watch time on the video platform, in hours: what every video's viewers
/// actually sat through, the figure its monetization gate asks for.
export function watchHours(state) {
  let seconds = 0;
  for (const track of tracksOn(state, 'youtube')) {
    seconds += (Number(track.streams) || 0) * trackSeconds(track);
  }
  return seconds / 3600;
}

/// One platform's headline numbers in its own words: the figures its own
/// account lives on — streams, views or sales, its following, its monthly
/// listeners where it keeps them, and the money it has brought in.
export function keyMetrics(state, id) {
  const platform = platformById(id);
  if (!platform) return [];
  const stats = state.statsFor(id);
  const rows = [];
  for (const key of platform.metrics ?? ['streams', 'followers', 'earnings']) {
    rows.push({
      key,
      name: METRIC_NAMES[key] ?? key,
      value: Number(stats[key]) || 0
    });
  }
  return rows;
}
