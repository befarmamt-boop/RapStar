// Market timing: the room a genre gives a new release is taken up by what the
// other artists have out right now. A fresh, hot track in the same genre
// fills the room; a hot one anywhere else takes a share of it. A track that
// comes out while the room is full gets a smaller first audience — fewer of
// the listeners who would have heard it are paying attention.

import { trackGenre } from './performance.js';

// How recent a release still pulls ears, how many streams a day it takes to
// count as hot, and how much of a first audience a full room takes away.
export const FRESH_DAYS = 10;
export const HOT_STREAMS = 120;
export const CROWD_FULL = 0.5;

/// How crowded the room is for a track of `genre` coming out on `day`, from
/// 0 (an open market) to 1 (the ears are elsewhere).
export function crowdFor(state, genre, day = state.day, exceptId = null) {
  let crowd = 0;

  for (const rival of state.rivals ?? []) {
    if (exceptId && rival.id === exceptId) continue;
    for (const track of rival.tracks ?? []) {
      const age = day - (track.releasedDay ?? day);
      if (age < 0 || age > FRESH_DAYS) continue;

      const days = track.days ?? [];
      const daily = Math.max(0, Number(days[days.length - 1]?.streams) || 0);
      if (daily < HOT_STREAMS) continue;

      const fresh = 1 - age / (FRESH_DAYS + 1);
      const heat = Math.min(1, daily / (HOT_STREAMS * 6));
      const near = trackGenre(track) === genre ? 0.55 : 0.2;
      crowd += fresh * heat * near;
    }
  }

  return Math.min(1, crowd);
}

/// How much of its first audience a track of this genre keeps on this day.
export function openFactor(state, genre, day = state.day, exceptId = null) {
  return 1 - CROWD_FULL * crowdFor(state, genre, day, exceptId);
}
