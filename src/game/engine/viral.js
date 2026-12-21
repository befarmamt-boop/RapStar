// Viral Event Engine: the sudden social moment that lifts a track listeners
// are already saving and sending to each other. A short video, a pick by an
// influential playlist, a repost by a famous artist — any of them can catch
// fire on an ordinary day. It is rare and never promised: the chance rises
// with the song's quality and how different it is, how well it suits the
// taste of its genre's own crowd, and how many real shares and saves stand
// behind it; a weak track almost never gets there.
//
// Once it catches, it lifts that one track and nothing else — the artist's
// next song still starts where every song starts. The wave runs through the
// same pieces as the rest of the engine: a 'viral' audience each day whose
// shares feed the wave back, more reach in the recommendation engine, and the
// artist's name in the papers.

import { makeRng } from './chance.js';
import { trackGenre } from './performance.js';
import { videoSpark } from './video.js';

export const VIRAL_CAUSES = [
  { id: 'clip', name: 'ویدیوی کوتاه', weight: 0.55 },
  { id: 'playlist', name: 'پلی‌لیست تأثیرگذار', weight: 0.3 },
  { id: 'repost', name: 'بازنشر یک هنرمند مشهور', weight: 0.15 }
];

// The biggest first audience a moment can bring, before the song's own
// quality and the genre's crowd are counted in.
export const WAVE_PEAK = 3600;

// A wave is fed by the shares its own listeners make and fades a little
// every day; below a handful of listeners it dies out.
export const VIRAL_FADE = 0.78;
export const VIRAL_PULL = 4;
export const VIRAL_FLOOR = 8;

// How many shares, and how many saves, it takes for a track to have something
// worth spreading, and the reach the recommendation engine hands a track that
// caught fire — enough to put even a dropped track back in front of listeners.
export const SHARE_HALF = 60;
export const SAVE_HALF = 250;
export const VIRAL_REACH = 360;

// The chance a day catches fire at its very best: a perfect track, in its own
// genre's crowd, with a pile of shares behind it, still only has a few in a
// hundred each day.
export const BASE_CHANCE = 0.06;

// A track sliding into decline or the long tail can be pulled back out: an old
// clip making the rounds again, a challenge, someone famous mentioning it out
// of nowhere. It comes back at discovery, to a smaller crowd, and the artist's
// name gets the lift.
export const COMEBACK_CHANCE = 0.02;
export const COMEBACK_PEAK = 900;

// How far a track stands apart: outside the artist's own lane, from a corner
// genre, or simply the best thing they have made.
const NICHE = {
  rap: 0.2,
  hiphop: 0.35,
  trap: 0.25,
  drill: 0.4,
  boombap: 0.5,
  poprap: 0.15,
  rnb: 0.55,
  althiphop: 0.65
};

// How much of a crowd a genre's own scene is, and how well a track made in
// it lands there.
const SCENES = {
  rap: 0.75,
  hiphop: 0.8,
  trap: 0.85,
  drill: 0.75,
  boombap: 0.65,
  poprap: 0.55,
  rnb: 0.6,
  althiphop: 0.7
};

export function distinctOf(track, state) {
  const genre = trackGenre(track);
  const niche = NICHE[genre] ?? 0.3;
  const outside = state.genre && state.genre !== genre ? 1 : 0;

  const quality = (Number(track.quality) || 0) / 100;
  const others = state.tracks.filter((t) => t.id !== track.id);
  const avgOther = others.length
    ? others.reduce((sum, t) => sum + (Number(t.quality) || 0), 0) / others.length / 100
    : quality;
  const standout = Math.max(0, Math.min(1, 0.5 + (quality - avgOther) * 2));

  return Math.max(0, Math.min(1, 0.25 + outside * 0.25 + niche * 0.3 + standout * 0.2));
}

export function sceneOf(track, state) {
  const genre = trackGenre(track);
  const base = SCENES[genre] ?? 0.6;
  const home = state.genre === genre ? 0.1 : 0;
  return Math.max(0, Math.min(1, base + home));
}

/// The chance that today is the day the track catches fire. A track nobody
/// shared has no chance at all, and a weak one has none whatever.
export function viralChance(track, state) {
  const quality = (Number(track.quality) || 0) / 100;
  const pull = Math.max(0, (quality - 0.3) / 0.7);
  if (pull <= 0) return 0;

  const shares = Math.max(0, Number(track.shares) || 0);
  if (shares <= 0) return 0;

  const saves = Math.max(0, Number(track.saves) || 0);
  const spread = shares / (shares + SHARE_HALF);
  const kept = 0.5 + 0.5 * (saves / (saves + SAVE_HALF));

  // A music video out for this track puts it in front of more eyes: the
  // style's fire and the director's craft raise the chance that this track,
  // and only this track, catches fire.
  const spark = 1 + videoSpark(track, state);

  return (
    BASE_CHANCE *
    pull *
    pull *
    distinctOf(track, state) *
    sceneOf(track, state) *
    spread *
    kept *
    spark
  );
}

/// The chance that a fading track is pulled back onto the feed today.
export function comebackChance(track) {
  const quality = (Number(track.quality) || 0) / 100;
  const pull = Math.max(0, (quality - 0.35) / 0.65);
  if (pull <= 0) return 0;

  const shares = Math.max(0, Number(track.shares) || 0);
  if (shares <= 0) return 0;

  return COMEBACK_CHANCE * pull * (shares / (shares + SHARE_HALF));
}

export function pickCause(rng) {
  let roll = rng();
  for (const cause of VIRAL_CAUSES) {
    if (roll < cause.weight) return cause;
    roll -= cause.weight;
  }
  return VIRAL_CAUSES[0];
}

/// A day for one track in the viral engine: the wave it is riding fades or is
/// fed by today's shares, and a track with no wave running may catch fire.
/// Says what fired today and how much attention it brought the artist's name.
export function viralFor(state, track, record) {
  const events = [];
  const before = Math.max(0, Number(track.viralReach) || 0);
  const shares = Math.max(0, record?.sources?.viral?.shares ?? 0);

  // A wave feeds on the shares its own listeners make and fades every day.
  let next = before > 0 ? Math.round(before * VIRAL_FADE + shares * VIRAL_PULL) : 0;
  if (next < VIRAL_FLOOR) next = 0;

  if (before <= 0) {
    const chance = viralChance(track, state);
    if (chance > 0) {
      const rng = makeRng(`viral|${state.day}|${track.id}`);
      if (rng() < chance) {
        const cause = pickCause(rng);
        const strength = 0.5 + 0.5 * rng();
        const quality = (Number(track.quality) || 0) / 100;
        const peak = Math.round(
          WAVE_PEAK * strength * (0.3 + 0.7 * quality) * (0.5 + 0.5 * sceneOf(track, state))
        );

        const event = {
          day: state.day,
          cause: cause.id,
          name: cause.name,
          strength: Math.round(strength * 100) / 100,
          peak
        };
        events.push(event);
        track.viral = [...(track.viral ?? []), event];
        next = Math.max(next, peak);

        // The noise reaches the recommendation engine: the track is put back
        // in front of listeners, even if it had been dropped.
        track.reach = Math.max(Math.max(0, Number(track.reach) || 0), VIRAL_REACH);
      }
    }
  }

  // A track that has slipped into decline or the long tail can be pulled back
  // out by another moment on social media.
  const fading = track.stage === 'decline' || track.stage === 'tail';
  if (before <= 0 && events.length === 0 && fading) {
    const chance = comebackChance(track);
    if (chance > 0) {
      const rng = makeRng(`comeback|${state.day}|${track.id}`);
      if (rng() < chance) {
        const cause = pickCause(rng);
        const strength = 0.4 + 0.4 * rng();
        const quality = (Number(track.quality) || 0) / 100;
        const peak = Math.round(
          COMEBACK_PEAK * strength * (0.4 + 0.6 * quality) * (0.5 + 0.5 * sceneOf(track, state))
        );

        const event = {
          day: state.day,
          cause: cause.id,
          name: cause.name,
          strength: Math.round(strength * 100) / 100,
          peak,
          comeback: true
        };
        events.push(event);
        track.viral = [...(track.viral ?? []), event];
        next = Math.max(next, peak);

        // The life starts over at discovery, and the algorithm hears of it.
        track.stage = 'discovery';
        track.reach = Math.max(Math.max(0, Number(track.reach) || 0), VIRAL_REACH);
      }
    }
  }

  track.viralReach = next;

  // What the papers made of it: a headline for the moment itself, and a few
  // lines a day while the wave still runs. A comeback makes less noise than a
  // first fire, but it still lifts the artist's name.
  let fame = 0;
  for (const event of events) {
    fame += event.comeback
      ? Math.round(3 + 6 * event.strength)
      : Math.round(4 + 10 * event.strength);
  }
  if (next > 0) fame += Math.round(next / 500);

  return { events, fame };
}

/// Reads the events a track has had back into shape; a track from before the
/// viral engine existed has none.
export function cleanViral(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const cause = VIRAL_CAUSES.find((c) => c.id === item.cause) ?? VIRAL_CAUSES[0];
    out.push({
      day: Math.max(1, Math.round(Number(item.day) || 1)),
      cause: cause.id,
      name: cause.name,
      strength: Math.max(0, Math.min(1, Number(item.strength) || 0.5)),
      peak: Math.max(0, Math.round(Number(item.peak) || 0)),
      ...(item.comeback ? { comeback: true } : {})
    });
  }

  return out.slice(-20);
}
