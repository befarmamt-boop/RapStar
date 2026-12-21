// The dice the simulation rolls. Every roll comes from a seed of its own — the
// day, the track and the group of listeners — so the same day plays out the
// same way twice and a reload never re-rolls an outcome. Two tracks, or two
// days of one track, never share their luck.

export function makeRng(seed) {
  const text = String(seed);
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }

  let state = h >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/// How many of `n` listeners do a thing each has probability `p` of doing.
/// A small group is rolled person by person; a big one is drawn around what
/// it should be, so a huge crowd costs no more to simulate than a small one.
export function howMany(n, p, rng) {
  const count = Math.max(0, Math.round(n));
  if (count === 0 || p <= 0) return 0;
  if (p >= 1) return count;

  if (count <= 200) {
    let hits = 0;
    for (let i = 0; i < count; i += 1) if (rng() < p) hits += 1;
    return hits;
  }

  const mean = count * p;
  const spread = Math.sqrt(mean * (1 - p));
  const roll = Math.sqrt(-2 * Math.log(Math.max(1e-9, rng()))) * Math.cos(2 * Math.PI * rng());
  return Math.max(0, Math.min(count, Math.round(mean + spread * roll)));
}
