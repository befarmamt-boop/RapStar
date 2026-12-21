// Social feed and diss battles: the posts the artist puts out on the feed —
// the fans answer them with likes, comments and the clout that comes with
// being seen — and the battles with the rival rappers, decided by the last
// track's quality and the clout each side carries. A win lifts the name and
// the fans; a loss takes some of both. One post and one battle a day.

import { makeRng } from './chance.js';

export const CLOUT_MAX = 100;
export const CLOUT_FADE = 0.985;
export const POST_LIMIT = 20;
export const BATTLE_LIMIT = 10;

// What a post can be: each kind pulls the room a little differently.
export const POST_TONES = [
  { id: 'tease', name: 'تیزر', lift: 1.12, clout: 1.05 },
  { id: 'bars', name: 'چند خط', lift: 1.0, clout: 1.15 },
  { id: 'thanks', name: 'تشکر', lift: 0.9, clout: 0.85 },
  { id: 'hype', name: 'هیجان', lift: 1.18, clout: 1.0 }
];

export function clamp(value, lo, hi) {
  return Math.max(lo, Math.min(hi, value));
}

export function cloutOf(state) {
  return clamp(Math.round(Number(state?.clout) || 0), 0, CLOUT_MAX);
}

/// The clout a rival carries: their name and the following behind it.
export function rivalClout(rival) {
  return clamp(Math.round((Number(rival?.fame) || 0) / 6), 0, CLOUT_MAX);
}

export function addClout(state, amount) {
  state.clout = clamp((Number(state.clout) || 0) + (Number(amount) || 0), 0, CLOUT_MAX);
  return state.clout;
}

/// A post for the feed: how many of the followers it reaches that day, the
/// likes and comments it draws, and the clout it earns.
export function postFor(state, text) {
  const clean = String(text ?? '').trim() || 'امروز تو استودیوم';
  const followers = Math.max(0, Number(state.followers) || 0);
  const popularity = Number(state.meters?.popularity) || 0;
  const hype = Number(state.meters?.hype) || 0;

  const rng = makeRng(`post|${state.day}|${(state.posts ?? []).length}|${clean}`);
  const tone = POST_TONES[Math.floor(rng() * POST_TONES.length)];
  const luck = 0.75 + 0.5 * rng();

  const reach = Math.round(
    (followers * clamp(0.1 + popularity / 500, 0.05, 0.4) + 4) * luck * tone.lift
  );
  const likes = Math.round(reach * (0.12 + 0.1 * rng()) + hype * 0.06);
  const comments = Math.round(likes * (0.12 + 0.12 * rng()));
  const clout = clamp(
    Math.round((1 + likes / 60 + comments / 24) * tone.clout * (0.85 + 0.3 * rng())),
    1,
    14
  );

  return {
    day: state.day,
    text: clean,
    tone: tone.id,
    toneName: tone.name,
    likes,
    comments,
    clout
  };
}

/// The score a side brings to a diss battle: the quality of its newest
/// track and the clout it carries, with a little luck of the day on top.
function battleScore(quality, clout, luck) {
  return Math.round(quality * 0.7 + clout * 0.3 + luck * 6);
}

/// One diss battle between the artist and a rival: both sides' newest track
/// and clout are laid out and the higher score takes it.
export function battleFor(state, rival) {
  const mineTrack = (state.tracks ?? []).find((t) => t.state !== 'ready') ?? null;
  const theirTrack = rival.tracks?.[0] ?? null;
  if (!mineTrack || !theirTrack) return null;

  const rng = makeRng(`battle|${state.day}|${rival.id}`);
  const mineClout = cloutOf(state);
  const theirClout = rivalClout(rival);

  const mine = battleScore(Number(mineTrack.quality) || 0, mineClout, rng() * 2 - 1);
  const theirs = battleScore(Number(theirTrack.quality) || 0, theirClout, rng() * 2 - 1);

  return {
    mine,
    theirs,
    won: mine >= theirs,
    mineQuality: Math.round(Number(mineTrack.quality) || 0),
    theirQuality: Math.round(Number(theirTrack.quality) || 0),
    mineClout,
    theirClout,
    title: mineTrack.title,
    rivalTitle: theirTrack.title
  };
}
