// Track Performance Engine: what a track is worth to a listener on a given
// day. The song itself never changes — what changes is how new it still feels,
// and which taste a listener has to bring to give it a chance at all.

import { BEATS, platformById } from '../data.js';

// How many days of a track's performance are kept with it: enough to look
// back on a long tail, short enough for a slot in storage.
export const DAYS_KEPT = 60;

// The genre a beat belongs to, so a track written on it is of that genre.
const BEAT_GENRE = {
  street: 'boombap',
  trap: 'trap',
  lofi: 'hiphop',
  drill: 'drill'
};

// Every number one day of one track keeps.
export const DAY_KEYS = [
  'listeners',
  'plays',
  'skipped',
  'complete',
  'dropped',
  'replay',
  'streams',
  'saves',
  'playlists',
  'shares',
  'follows'
];

export function beatOf(track) {
  return BEATS.find((b) => b.name === track.beatName) ?? BEATS[0];
}

// The stages of a track's life, in the order they usually run — though the
// numbers never have to walk them in that order.
export const STAGES = [
  { id: 'release', name: 'انتشار', color: 0x4fe3ff },
  { id: 'discovery', name: 'کشف', color: 0x8fb4ff },
  { id: 'growth', name: 'رشد', color: 0x4fdc8b },
  { id: 'breakout', name: 'انفجار', color: 0xffc94a },
  { id: 'peak', name: 'اوج', color: 0xff9a4d },
  { id: 'decline', name: 'افت', color: 0xff6b7a },
  { id: 'tail', name: 'دنباله بلند', color: 0x9b6bff }
];

export function stageById(id) {
  return STAGES.find((s) => s.id === id) ?? STAGES[0];
}

export function trackGenre(track) {
  return BEAT_GENRE[beatOf(track).id] ?? 'hiphop';
}

export function trackAge(track, day) {
  return Math.max(0, day - (track.releasedDay ?? 1));
}

/// How new a track still feels: close to 1 on its first days and fading as
/// it ages, never quite reaching zero.
export function freshnessOf(age) {
  return 1 / (1 + 0.09 * Math.max(0, age));
}

/// The track's quality (0 to 1), its freshness today and the stage of its life.
export function appealOf(track, day) {
  const age = trackAge(track, day);
  return {
    age,
    stage: stageById(track.stage).id,
    quality: Math.max(0.05, Math.min(1, (Number(track.quality) || 0) / 100)),
    freshness: freshnessOf(age)
  };
}

export function emptyCounts() {
  const out = {};
  for (const key of DAY_KEYS) out[key] = 0;
  return out;
}

export function blankDay(day) {
  return { day, ...emptyCounts(), sources: {}, platforms: {} };
}

export function addToDay(into, part) {
  for (const key of DAY_KEYS) into[key] = (into[key] ?? 0) + (Number(part?.[key]) || 0);
  return into;
}

/// Keeps a day's record with the track, dropping the oldest once the history
/// is longer than anyone needs to look back on.
export function keepDay(track, record) {
  const days = Array.isArray(track.days) ? track.days : [];
  days.push(record);
  track.days = days.slice(-DAYS_KEPT);
}

export function copyDays(days) {
  if (!Array.isArray(days)) return [];
  return days.map((day) => ({
    ...day,
    sources: Object.fromEntries(
      Object.entries(day.sources ?? {}).map(([name, value]) => [name, { ...value }])
    ),
    platforms: Object.fromEntries(
      Object.entries(day.platforms ?? {}).map(([id, value]) => [id, { ...value }])
    )
  }));
}

/// Reads a stored day back into shape: a save from before the simulation
/// existed has no days at all, and a damaged one never breaks the career.
export function cleanDays(raw) {
  if (!Array.isArray(raw)) return [];

  const out = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const day = blankDay(Math.max(1, Math.round(Number(item.day) || 1)));
    for (const key of DAY_KEYS) day[key] = Math.max(0, Math.round(Number(item[key]) || 0));

    if (item.sources && typeof item.sources === 'object') {
      for (const [name, value] of Object.entries(item.sources)) {
        if (!value || typeof value !== 'object') continue;
        const part = {};
        for (const key of DAY_KEYS) part[key] = Math.max(0, Math.round(Number(value[key]) || 0));
        // Before the recommendation engine had its name, its listeners were
        // stored as the test group they started as.
        day.sources[name === 'test' ? 'algorithm' : name] = part;
      }
    }

    // What one day did on each platform it went out on. A day from before
    // platforms were kept has none, and the screen reads it back itself.
    if (item.platforms && typeof item.platforms === 'object') {
      for (const [id, value] of Object.entries(item.platforms)) {
        if (!platformById(id) || !value || typeof value !== 'object') continue;
        day.platforms[id] = {
          units: Math.max(0, Math.round(Number(value.units) || 0)),
          earnings: Math.max(0, Math.round(Number(value.earnings) || 0))
        };
      }
    }

    if (typeof item.verdict === 'string') day.verdict = item.verdict;
    if (Number.isFinite(item.score)) {
      day.score = Math.max(0, Math.min(1, Math.round(Number(item.score) * 1000) / 1000));
    }

    out.push(day);
  }

  return out.slice(-DAYS_KEPT);
}

/// Where a track stands in its own life after today, read from what the
/// numbers actually did. Nothing here runs on a calendar: a track can dwell in
/// discovery for good, take off weeks after its release, or climb back out of
/// the tail.
export function nextStage(track, record) {
  const today = Math.max(0, record?.streams ?? 0);
  const past = (track.days ?? []).slice(-5);
  const recent = past.length
    ? past.reduce((sum, day) => sum + (Number(day.streams) || 0), 0) / past.length
    : today;
  const peak = Math.max(Number(track.peakStreams) || 0, today);
  const trend = recent > 0 ? today / recent : today > 0 ? 2 : 0;
  const level = peak > 0 ? today / peak : 0;
  const was = stageById(track.stage).id;

  if (was === 'release') return today > 0 ? 'discovery' : 'release';

  if (was === 'discovery') {
    if (trend >= 1.7 && today >= 20) return 'breakout';
    if (trend >= 1.15 && today >= 12) return 'growth';
    return 'discovery';
  }

  if (was === 'growth') {
    if (trend >= 1.7 && today >= 40) return 'breakout';
    if (trend <= 0.84) return 'decline';
    if (trend <= 1.04 && level >= 0.8) return 'peak';
    return 'growth';
  }

  if (was === 'breakout') {
    if (trend >= 1.15) return 'breakout';
    if (trend <= 0.86) return level >= 0.55 ? 'peak' : 'decline';
    return level >= 0.7 ? 'peak' : 'decline';
  }

  if (was === 'peak') {
    if (trend >= 1.25) return 'breakout';
    if (trend <= 0.86 || level <= 0.75) return 'decline';
    return 'peak';
  }

  if (was === 'decline') {
    if (trend >= 1.7 && today >= 30) return 'breakout';
    if (trend >= 1.3) return 'growth';
    if (level <= 0.35 && trend >= 0.82 && trend <= 1.2) return 'tail';
    return 'decline';
  }

  // The tail: a small, steady trickle — until something brings it back.
  if (trend >= 1.5 && today >= 15) return 'growth';
  return 'tail';
}

/// A track restored from a save that never kept its stage: the last days of
/// its own record tell where it probably stood.
export function guessStage(track) {
  const days = Array.isArray(track.days) ? track.days : [];
  if (days.length === 0) return 'release';

  const last = Number(days[days.length - 1]?.streams) || 0;
  const earlier = days.slice(-6, -1);
  const recent = earlier.length
    ? earlier.reduce((sum, d) => sum + (Number(d.streams) || 0), 0) / earlier.length
    : last;

  if (recent > 0 && last >= recent * 1.15) return 'growth';
  if (recent > 0 && last <= recent * 0.85) return 'decline';
  return 'discovery';
}
