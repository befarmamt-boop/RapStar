// Advertising: money buys reach and nothing else. A campaign puts a track in
// front of listeners it would not have reached — the 'ads' audience — and
// what they do with it is their own call: the same quality, taste and
// freshness decide for them as for anyone. A track they pass over shows the
// algorithm the same cold reception it would have shown anyone, and the
// money is gone.

// What one campaign costs, how many days it runs, and how many listeners it
// puts the track in front of each day (before the platforms are counted in).
export const AD_COST = 60;
export const AD_DAYS = 3;
export const AD_REACH = 3400;

// How well a listener an ad brought fits the track: they were not looking
// for it.
export const AD_FIT = 0.55;

// What the noise does to the artist's name: a little wind in the hype and a
// few cameras turned this way.
export const AD_HYPE = 4;
export const AD_MEDIA = 6;

/// What the campaign brought back against what it cost.
export function paybackOf(track) {
  const spend = Math.max(0, Number(track?.adSpend) || 0);
  const earned = Math.max(0, Number(track?.adEarned) || 0);
  return { spend, earned, net: earned - spend, paid: spend > 0 && earned >= spend };
}
