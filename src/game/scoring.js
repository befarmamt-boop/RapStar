// Turns four chosen bars into a score.
//
// Two things are judged, and they are the two things a listener hears: whether
// the ends of the lines rhyme, and whether the words fit the beat's flow. A
// track that repeats the same line to farm the rhyme score is penalised, so the
// shapes that score well are the ones that sound good.

export const BARS_PER_TRACK = 4;

export function scoreLyrics(beat, bars) {
  const n = Math.max(1, bars.length);

  // Rhyme: how much of the track shares one rhyme family. All four matching is
  // a full scheme, all four different is noise.
  const families = new Map();
  for (const bar of bars) {
    families.set(bar.r, (families.get(bar.r) ?? 0) + 1);
  }
  const biggest = Math.max(1, ...families.values());
  const rhyme = Math.round(20 + 80 * ((biggest - 1) / Math.max(1, n - 1)));

  // Flow: distance between each bar's crowding and what the beat wants.
  let error = 0;
  for (const bar of bars) error += Math.abs(bar.f - beat.flow) / beat.flow;
  const flow = Math.round(Math.max(0, 100 * (1 - error / n)));

  const unique = new Set(bars.map((b) => b.t)).size;
  const repeats = n - unique;

  const quality = Math.max(
    5,
    Math.min(100, Math.round(rhyme * 0.55 + flow * 0.45) - repeats * 10)
  );

  return { rhyme, flow, quality, repeats };
}