// Listener Simulation: a group of listeners hears about a track and each one
// decides for themselves. Some play it, some pass over it; of those who play,
// some stop halfway and some stay to the end; of those, a few play it again,
// save it, put it on a playlist, send it to a friend or follow the artist.
// Streams are counted from what was actually played — nothing else.

import { makeRng, howMany } from './chance.js';

function clamp(value, lo, hi) {
  return Math.max(lo, Math.min(hi, value));
}

/// The chance a listener gives the track a play at all: a strong song, one
/// that fits their taste, one that still feels new, and an artist whose name
/// carries some weight. A fan of the artist is a little quicker to press play.
export function playChance(appeal, fit, fame, loyal) {
  const quality = 0.08 + 0.92 * Math.pow(appeal.quality, 1.6);
  const taste = 0.35 + 0.65 * fit;
  const fresh = 0.35 + 0.65 * appeal.freshness;
  const pull = 0.75 + 0.35 * Math.min(1.5, Math.log10(1 + Math.max(0, fame)) / 2.2);

  // In decline and the tail the crowd thins but the loyal core stays: a fan
  // presses play about as readily as ever while the casual listener drifts off.
  const fading = appeal.stage === 'decline' || appeal.stage === 'tail';
  const lift = fading ? (loyal ? 1.15 : 0.85) : 1;

  const chance = quality * taste * fresh * pull * 0.62 * (loyal ? 1.18 : 1) * lift;
  return clamp(chance, 0.005, 0.95);
}

/// Staying to the end is mostly the song's own doing, and a listener who
/// likes the genre is a little more patient with it.
export function finishChance(appeal, fit) {
  return clamp(0.3 + 0.6 * appeal.quality + 0.1 * (fit - 0.5), 0.15, 0.95);
}

export function replayChance(appeal) {
  return clamp(0.02 + 0.45 * appeal.quality * appeal.quality, 0, 0.6);
}

export function saveChance(appeal, fit) {
  return clamp(0.01 + 0.12 * appeal.quality * (0.5 + 0.5 * fit), 0, 0.6);
}

export function shareChance(appeal) {
  return clamp(0.004 + 0.06 * appeal.quality * appeal.quality, 0, 0.5);
}

/// Only a listener who is not a fan yet can become one.
export function followChance(appeal, fit) {
  return clamp(0.01 + 0.15 * appeal.quality * (0.4 + 0.6 * fit), 0, 0.5);
}

/// One group of listeners for one day: how many of them played the track and
/// what they did with it.
export function simulateListeners({ listeners, fit, loyal, appeal, fame, seed }) {
  const rng = makeRng(seed);
  const n = Math.max(0, Math.round(listeners));
  const out = {
    listeners: n,
    plays: 0,
    skipped: n,
    complete: 0,
    dropped: 0,
    replay: 0,
    streams: 0,
    saves: 0,
    playlists: 0,
    shares: 0,
    follows: 0
  };
  if (n === 0) return out;

  out.plays = howMany(n, playChance(appeal, fit, fame, loyal), rng);
  out.skipped = n - out.plays;
  out.streams = out.plays;
  if (out.plays === 0) return out;

  out.complete = howMany(out.plays, finishChance(appeal, fit), rng);
  out.dropped = out.plays - out.complete;

  // A replay is another stream, and it mostly comes from the ones who stayed
  // to the end.
  const replay = replayChance(appeal);
  out.replay = howMany(out.complete, replay, rng) + howMany(out.dropped, replay * 0.25, rng);
  out.streams += out.replay;

  // Saving, playlisting and sharing come from the ones who heard it out.
  const save = saveChance(appeal, fit);
  out.saves = howMany(out.complete, save, rng) + howMany(out.dropped, save * 0.15, rng);
  out.playlists = howMany(out.complete, save * 0.3, rng);
  out.shares = howMany(out.complete, shareChance(appeal), rng);

  if (!loyal) {
    out.follows = howMany(out.complete, followChance(appeal, fit), rng);
  }

  return out;
}
