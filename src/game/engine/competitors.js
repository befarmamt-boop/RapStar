// Competitor Simulation: the other artists of the game's world. They live by
// the very same rules as the player — the same listener simulation, the same
// recommendation verdicts, the same viral moments and comebacks, the same
// crowded market — with no head start and no ceiling for being NPCs. They
// release tracks, win and lose followers, fall into decline, climb back, make
// tracks with each other and land on the same charts.

import { BEATS, PLATFORMS, genreById } from '../data.js';
import { fitLook, randomLook } from '../creator.js';
import { castRappers, chartForBoard, labelFor, outletFor } from '../industry.js';
import { fa, faShort } from '../../ui/format.js';
import { makeRng } from './chance.js';
import {
  addToDay,
  appealOf,
  blankDay,
  nextStage,
  STAGES,
  trackGenre
} from './performance.js';
import {
  audienceFor,
  cleanRead,
  INITIAL_REACH,
  PLAYLIST_FADE,
  PLAYLIST_PULL,
  readOf,
  recommendFor
} from './discovery.js';
import { simulateListeners } from './listeners.js';
import { cleanViral, viralFor } from './viral.js';
import { advanceFame, cleanMeters, emptyMeters, fameFrom, metersFromFame } from './fame.js';
import { chartFor } from './charts.js';
import { openFactor } from './market.js';
import { releaseType } from '../releases.js';

// The cast: the rappers of the comedic industry book, each with a name, a
// genre, a look and a following of their own. None of the names is one the
// player can pick, so no two artists in the world share a name.
const CAST = castRappers();

// A beat that fits the lane an artist works in.
const GENRE_BEAT = { boombap: 'street', trap: 'trap', hiphop: 'lofi', althiphop: 'lofi', drill: 'drill' };

// How many tracks an artist keeps, how many news lines stay on their page,
// how often two of them make a track together, and what counts as a day
// worth writing about.
export const MAX_TRACKS = 10;
export const NEWS_KEPT = 8;
export const COLLAB_CHANCE = 0.18;
export const CHART_NEWS = 30;
export const HOT_NEWS = 800;

function beatFor(genre, rng) {
  const id = GENRE_BEAT[genre];
  if (id) return BEATS.find((b) => b.id === id) ?? BEATS[0];
  return BEATS[Math.floor(rng() * BEATS.length)];
}

function titleFor(beat, rng) {
  const card = beat.cards[Math.floor(rng() * beat.cards.length)];
  const text = card?.t ?? 'ترک بی‌نام';
  return text.length > 18 ? `${text.slice(0, 18)}…` : text;
}

function qualityOf(skill, rng) {
  return Math.max(20, Math.min(97, Math.round(30 + 65 * (0.25 + 0.45 * skill + 0.35 * rng()))));
}

function colorOf(rival) {
  const genre = genreById(rival.genre);
  return genre ? `#${genre.color.toString(16).padStart(6, '0')}` : '#ffc94a';
}

function newsItem(rival, day, kind, text) {
  const outlet = outletFor(`news|${rival.id}|${day}|${kind}|${text}`);
  const item = {
    day,
    rival: rival.id,
    outlet: outlet.name,
    color: colorOf(rival),
    kind,
    text
  };
  rival.news = [item, ...(rival.news ?? [])].slice(0, NEWS_KEPT);
  return item;
}

/// The cast of the world when a career begins: each with a following, a look
/// and a track or two already out, so the scene is not empty on day one.
export function createRivals(fromDay = 1) {
  return CAST.map((row) => {
    const rng = makeRng(`rival|${row.id}|${fromDay}`);
    const fame0 = Math.round(Math.sqrt(row.followers) * 1.4);

    const rival = {
      id: row.id,
      name: row.name,
      genre: row.genre,
      gender: row.gender,
      skill: row.skill,
      labelId: labelFor(row).id,
      look: randomLook(row.gender, makeRng(`look|${row.id}`)),
      followers: row.followers,
      meters: metersFromFame(fame0),
      meterChange: emptyMeters(),
      fame: fame0,
      tracks: [],
      news: [],
      nextId: 1,
      nextRelease: fromDay + 1 + Math.floor(rng() * 6)
    };

    const count = row.followers >= 1000 ? 2 : 1;
    for (let i = 0; i < count; i += 1) {
      const beat = beatFor(row.genre, rng);
      const peak = Math.max(20, Math.round(row.followers * (0.25 + 0.3 * rng())));
      rival.tracks.push({
        id: rival.nextId++,
        title: titleFor(beat, rng),
        beatName: beat.name,
        quality: qualityOf(row.skill, rng),
        releasedDay: Math.max(1, fromDay - 6 - Math.floor(rng() * 6)),
        streams: Math.round(peak * (2 + rng() * 3)),
        saves: Math.round(peak * 0.2),
        shares: Math.round(peak * 0.06),
        peakStreams: peak,
        stage: 'tail',
        reach: 0,
        playlistReach: 0,
        viralReach: 0,
        viral: [],
        recent: null,
        days: [],
        platforms: ['spotify'],
        chart: null,
        with: null
      });
    }

    return rival;
  });
}

function platformsFor(rival) {
  // Where a rival puts a track out: the platforms their following already
  // reaches.
  const on = PLATFORMS.filter((p) => rival.followers >= (p.gate ?? 0)).map((p) => p.id);
  return on.length ? on : ['spotify'];
}

/// One release day for one artist: a new track — on its own, or made with
/// another artist of the world — put out under the same first-audience rules
/// the player gets, chart and all.
function releaseRival(state, rival, day) {
  const rng = makeRng(`release|${rival.id}|${day}`);
  const rivals = state.rivals ?? [];

  let partner = null;
  if (rivals.length > 1 && rng() < COLLAB_CHANCE) {
    const others = rivals.filter((r) => r.id !== rival.id);
    partner = others[Math.floor(rng() * others.length)];
  }

  const beat = beatFor(rival.genre, rng);
  let quality = qualityOf(rival.skill, rng);
  if (partner) {
    quality = Math.max(
      20,
      Math.min(97, Math.round((quality + qualityOf(partner.skill, rng)) / 2 + 3))
    );
  }

  const title = titleFor(beat, rng);
  const genre = trackGenre({ beatName: beat.name });
  const kind = releaseType('single');
  const { chart } = chartFor({
    quality,
    hype: 0,
    fame: rival.fame,
    followers: rival.followers,
    kind
  });

  const track = {
    id: rival.nextId++,
    title,
    beatName: beat.name,
    quality,
    releasedDay: day,
    streams: 0,
    saves: 0,
    shares: 0,
    peakStreams: 0,
    stage: 'release',
    reach: Math.max(20, Math.round(INITIAL_REACH * openFactor(state, genre, day, rival.id))),
    playlistReach: 0,
    viralReach: 0,
    viral: [],
    recent: null,
    days: [],
    platforms: platformsFor(rival),
    chart,
    with: partner ? partner.id : null
  };

  rival.tracks.unshift(track);
  if (rival.tracks.length > MAX_TRACKS) rival.tracks = rival.tracks.slice(0, MAX_TRACKS);

  const items = [];
  const label = labelFor(rival);
  items.push(
    partner
      ? newsItem(
          rival,
          day,
          'collab',
          `«${rival.name}» و «${partner.name}» ترک مشترک «${title}» را زیر پرچم «${label.name}» منتشر کردند`
        )
      : newsItem(
          rival,
          day,
          'release',
          `«${rival.name}» ترک تازه‌اش «${title}» را زیر پرچم «${label.name}» منتشر کرد`
        )
  );

  if (chart && chart <= CHART_NEWS) {
    const chartBrand = chartForBoard('top');
    items.push(
      newsItem(
        rival,
        day,
        'chart',
        `«${title}» از «${rival.name}» در رتبه ${fa(chart)} «${chartBrand.name}» نشست`
      )
    );
  }

  rival.nextRelease = day + 4 + Math.floor(rng() * 14);
  return items;
}

/// What the artist looks like from the outside: their own following, or both
/// fanbases when the track was made with someone else.
function actOf(state, rival, track, day) {
  const mate = track.with ? (state.rivals ?? []).find((r) => r.id === track.with) : null;
  return {
    day,
    genre: rival.genre,
    followers: rival.followers + (mate ? mate.followers : 0),
    fame: Math.max(rival.fame, mate ? mate.fame : 0),
    tracks: mate ? rival.tracks.concat(mate.tracks) : rival.tracks
  };
}

/// One day for the whole scene: everyone who has a release due puts it out,
/// every track of theirs goes in front of its listeners under the same rules
/// the player's tracks live by, and the day's news is written down.
export function rivalsDay(state) {
  const day = state.day;
  const news = [];
  const rivals = state.rivals ?? [];

  for (const rival of rivals) {
    if (day >= (Number(rival.nextRelease) || day + 1)) {
      news.push(...releaseRival(state, rival, day));
    }
  }

  for (const rival of rivals) {
    let streams = 0;
    let gained = 0;
    let completes = 0;
    let saves = 0;
    let qualityStreams = 0;
    let attention = 0;

    for (const track of rival.tracks) {
      const act = actOf(state, rival, track, day);
      const appeal = appealOf(track, day);
      const record = blankDay(day);

      for (const cohort of audienceFor(act, track, appeal)) {
        const part = simulateListeners({
          listeners: cohort.listeners,
          fit: cohort.fit,
          loyal: cohort.loyal,
          appeal,
          fame: act.fame,
          seed: `${day}|r|${rival.id}|${track.id}|${cohort.source}`
        });
        record.sources[cohort.source] = part;
        addToDay(record, part);
      }

      track.streams += record.streams;
      track.saves = (track.saves ?? 0) + record.saves;
      track.shares = (track.shares ?? 0) + record.shares;

      const wasTop = Number(track.peakStreams) || 0;
      track.peakStreams = Math.max(wasTop, record.streams);
      track.stage = nextStage(track, record);

      if (record.streams >= HOT_NEWS && wasTop < HOT_NEWS) {
        news.push(
          newsItem(
            rival,
            day,
            'hot',
            `«${track.title}» از «${rival.name}» دارد می‌ترکد؛ ${faShort(record.streams)} استریم در یک روز`
          )
        );
      }

      const read = readOf(track.recent, record);
      const decision = recommendFor(track, read);
      track.recent = read;
      track.reach = decision.reach;
      track.verdict = decision.verdict;
      track.playlistReach = Math.round(
        Math.max(0, Number(track.playlistReach) || 0) * PLAYLIST_FADE +
          record.playlists * PLAYLIST_PULL
      );

      const viral = viralFor(act, track, record);
      for (const event of viral.events) {
        news.push(
          newsItem(
            rival,
            day,
            'viral',
            event.comeback
              ? `«${track.title}» از «${rival.name}» دوباره تو دهن‌ها افتاد (${event.name})`
              : `«${track.title}» از «${rival.name}» ویروسی شد (${event.name})`
          )
        );
      }
      attention += viral.fame;

      track.days = [...(track.days ?? []).slice(-5), { day, streams: record.streams }];

      streams += record.streams;
      gained += record.follows;
      completes += record.complete;
      saves += record.saves;
      qualityStreams += (Number(track.quality) || 0) * record.streams;
    }

    rival.followers += gained;
    advanceFame(rival, {
      streams,
      gained,
      completes,
      saves,
      quality: streams > 0 ? qualityStreams / streams / 100 : 0,
      attention
    });
    rival.fame = fameFrom(rival.meters);
  }

  state.rivalsNews = news;
  return news;
}

export function copyRivals(rivals) {
  if (!Array.isArray(rivals)) return [];
  return rivals.map((rival) => ({
    ...rival,
    look: { ...rival.look },
    meters: { ...rival.meters },
    meterChange: { ...rival.meterChange },
    news: (rival.news ?? []).map((item) => ({ ...item })),
    tracks: (rival.tracks ?? []).map((track) => ({
      ...track,
      platforms: [...(track.platforms ?? [])],
      days: (track.days ?? []).map((d) => ({ ...d })),
      recent: track.recent ? { ...track.recent } : null,
      viral: (track.viral ?? []).map((event) => ({ ...event }))
    }))
  }));
}

/// Reads the cast back from a save; a save from before the world existed has
/// none and gets a fresh one.
export function cleanRivals(raw) {
  if (!Array.isArray(raw)) return null;
  const out = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object' || typeof item.id !== 'string') continue;
    const gender = item.gender === 'f' ? 'f' : 'm';
    const genre = genreById(item.genre) ? item.genre : 'rap';
    const meters = cleanMeters(item.meters) ?? metersFromFame(Number(item.fame) || 0);

    // A rival from an older save keeps everything he had and gets a label of
    // the same world so he still stands beside the new cast.
    const labelId = labelFor({ id: item.id, genre, labelId: item.labelId }).id;

    const rival = {
      id: item.id,
      name: typeof item.name === 'string' && item.name ? item.name : 'بی‌نام',
      genre,
      gender,
      skill: Math.max(0, Math.min(1, Number(item.skill) || 0.5)),
      labelId,
      look: fitLook(item.look, gender),
      followers: Math.max(0, Math.round(Number(item.followers) || 0)),
      meters,
      meterChange: cleanMeters(item.meterChange) ?? emptyMeters(),
      fame: 0,
      nextId: Math.max(1, Math.round(Number(item.nextId) || 1)),
      nextRelease: Math.max(1, Math.round(Number(item.nextRelease) || 1)),
      news: Array.isArray(item.news)
        ? item.news
            .filter((n) => n && typeof n.text === 'string')
            .slice(0, NEWS_KEPT)
            .map((n) => ({ ...n }))
        : [],
      tracks: []
    };
    rival.fame = fameFrom(meters);

    for (const track of Array.isArray(item.tracks) ? item.tracks : []) {
      if (!track || typeof track !== 'object') continue;
      rival.tracks.push({
        id: Math.round(Number(track.id) || rival.tracks.length + 1),
        title: typeof track.title === 'string' ? track.title : 'ترک بی‌نام',
        beatName: typeof track.beatName === 'string' ? track.beatName : BEATS[0].name,
        quality: Math.max(5, Math.min(100, Math.round(Number(track.quality) || 50))),
        releasedDay: Math.max(1, Math.round(Number(track.releasedDay) || 1)),
        streams: Math.max(0, Math.round(Number(track.streams) || 0)),
        saves: Math.max(0, Math.round(Number(track.saves) || 0)),
        shares: Math.max(0, Math.round(Number(track.shares) || 0)),
        peakStreams: Math.max(0, Math.round(Number(track.peakStreams) || 0)),
        stage: STAGES.some((s) => s.id === track.stage) ? track.stage : 'discovery',
        reach: Math.max(0, Math.round(Number(track.reach) || 0)),
        playlistReach: Math.max(0, Math.round(Number(track.playlistReach) || 0)),
        viralReach: Math.max(0, Math.round(Number(track.viralReach) || 0)),
        viral: cleanViral(track.viral),
        recent: cleanRead(track.recent),
        days: (Array.isArray(track.days) ? track.days : [])
          .filter((d) => d && typeof d === 'object')
          .slice(-6)
          .map((d) => ({
            day: Math.max(1, Math.round(Number(d.day) || 1)),
            streams: Math.max(0, Math.round(Number(d.streams) || 0))
          })),
        platforms:
          Array.isArray(track.platforms) && track.platforms.length
            ? track.platforms.filter((id) => typeof id === 'string')
            : ['spotify'],
        chart: Number.isFinite(track.chart) ? Math.round(track.chart) : null,
        with: typeof track.with === 'string' ? track.with : null
      });
    }

    out.push(rival);
  }

  return out.length ? out : null;
}
