// Fanbase Simulation: the artist's own fans, and the new ones a day brings.
//
// Fans are the listeners who already follow the artist. Not all of them come
// out for every track: a fresh release pulls a good share of them, an old one
// only a small crowd. On top of that each fan still has to like the track
// itself, which is the same listener's decision every listener makes.

export function fansReached(followers, freshness, scale = 1) {
  const total = Math.max(0, Number(followers) || 0);
  const share = 0.04 + 0.1 * Math.max(0, Math.min(1, freshness));
  return Math.round(total * share * scale);
}

/// Adds the listeners who followed the artist today to the fanbase and says
/// how many there were.
export function applyFollows(state, follows) {
  const gained = Math.max(0, Math.round(Number(follows) || 0));
  state.followers += gained;
  return gained;
}
