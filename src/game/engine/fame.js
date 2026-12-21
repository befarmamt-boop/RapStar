// Fame & Reputation Engine: an artist's name is not one number but six that
// move in their own ways — how widely they are heard (popularity), how much
// the work is trusted (credibility), how many fans truly stay (fanbase), how
// loud the moment is (hype), what they have changed in the music (impact),
// and how many cameras are on them (media).
//
// Each meter answers to its own causes and keeps its own pace: hype slips
// away in days if nothing happens, cameras cool off a little slower, fans
// are let go slowly, credibility moves slowly either way, and impact is
// built over a long time of good work. The single fame number the rest of
// the game reads — the rank, the platform doors, the pull of the name — is
// their weighted sum, so an artist with big streams and few loyal fans is
// not the same as a beloved artist in a small community.

export const METERS = [
  { id: 'popularity', name: 'محبوبیت عمومی', icon: 'trending-up', color: 0x4fe3ff },
  { id: 'credibility', name: 'اعتبار هنری', icon: 'award', color: 0xffc94a },
  { id: 'fanbase', name: 'طرفداران واقعی', icon: 'users', color: 0xff4d8d },
  { id: 'hype', name: 'هایپ', icon: 'flame', color: 0xff9a4d },
  { id: 'impact', name: 'تأثیر فرهنگی', icon: 'sparkles', color: 0x9b6bff },
  { id: 'media', name: 'توجه رسانه‌ای', icon: 'megaphone', color: 0x4fdc8b }
];

// What each meter is worth when the six are added up into one standing.
export const WEIGHTS = {
  popularity: 0.26,
  credibility: 0.2,
  fanbase: 0.2,
  hype: 0.14,
  impact: 0.12,
  media: 0.08
};

// What each meter keeps of itself on a quiet day. Hype is gone within a
// week or two, cameras cool off a little slower, fans are lost slowly, and
// credibility and impact hardly slip at all.
const KEEP = {
  popularity: 0.97,
  credibility: 0.996,
  fanbase: 0.995,
  hype: 0.82,
  impact: 0.998,
  media: 0.9
};

export function emptyMeters() {
  return { popularity: 0, credibility: 0, fanbase: 0, hype: 0, impact: 0, media: 0 };
}

/// The six meters added up into the one standing the rest of the game reads.
export function fameFrom(meters) {
  let sum = 0;
  for (const meter of METERS) sum += (Number(meters?.[meter.id]) || 0) * WEIGHTS[meter.id];
  return Math.max(0, Math.round(sum));
}

/// A save from before the name had six meters kept one number: every meter
/// starts from it, so nothing that was earned is lost.
export function metersFromFame(fame) {
  const value = Math.max(0, Number(fame) || 0);
  const out = emptyMeters();
  for (const meter of METERS) out[meter.id] = value;
  return out;
}

export function cleanMeters(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const out = emptyMeters();
  for (const meter of METERS) out[meter.id] = Math.max(0, Number(raw[meter.id]) || 0);
  return out;
}

/// One day for the name: every meter keeps what it keeps, then takes what
/// the day actually brought it. Returns the change so a screen can show what
/// moved since yesterday.
export function advanceFame(state, day = {}) {
  const before = state.meters ?? emptyMeters();
  const next = emptyMeters();

  const streams = Math.max(0, Number(day.streams) || 0);
  const gained = Math.max(0, Number(day.gained) || 0);
  const completes = Math.max(0, Number(day.completes) || 0);
  const saves = Math.max(0, Number(day.saves) || 0);
  const quality = Math.max(0, Math.min(1, Number(day.quality) || 0));
  const attention = Math.max(0, Number(day.attention) || 0);

  // Popularity: the streams of the day and the new listeners behind them.
  next.popularity = before.popularity * KEEP.popularity + streams / 120 + gained / 30;

  // Credibility: listeners who heard the work out, saved it, and came back
  // as fans — slow, and slow to leave.
  next.credibility =
    before.credibility * KEEP.credibility + completes / 3000 + saves / 500 + gained / 60;

  // Fanbase: the fans who actually arrived today; they are let go much
  // slower than they come.
  next.fanbase = before.fanbase * KEEP.fanbase + gained / 16;

  // Hype: a viral moment or a release's promotion; gone in days if nothing
  // else happens.
  next.hype = before.hype * KEEP.hype + attention * 1.5;

  // Impact: good work that keeps being listened to over time.
  next.impact = before.impact * KEEP.impact + (quality * quality * streams) / 2000;

  // Media: the same noise as hype, with a slower news cycle.
  next.media = before.media * KEEP.media + attention * 2.5;

  const change = emptyMeters();
  for (const meter of METERS) {
    const value = Math.max(0, next[meter.id]);
    next[meter.id] = value;
    change[meter.id] = value - (Number(before[meter.id]) || 0);
  }

  state.meters = next;
  state.meterChange = change;
  return { meters: next, change };
}

/// A single event outside the day's listening — a new track, a release —
/// adding straight to the meters it belongs to.
export function addFame(state, gains) {
  const meters = state.meters ?? emptyMeters();
  const change = state.meterChange ?? emptyMeters();

  for (const meter of METERS) {
    const add = Number(gains?.[meter.id]) || 0;
    if (!add) continue;
    meters[meter.id] = (Number(meters[meter.id]) || 0) + add;
    change[meter.id] = (Number(change[meter.id]) || 0) + add;
  }

  state.meters = meters;
  state.meterChange = change;
  return meters;
}

/// What a release day puts into the name: its quality into credibility, its
/// sales into popularity, the hype it built into hype and the cameras it
/// drew into media, and the fans it brought into the fanbase.
export function fameFromRelease({ quality, hype, sales, followers, kind }) {
  const pull = Number(kind?.fame) || 1;
  return {
    popularity: (sales / 200) * pull * 3 + followers / 40,
    credibility: (quality / 8) * pull * 3,
    fanbase: followers / 16,
    hype: (hype / 25) * pull * 3,
    media: (hype / 20) * pull * 3
  };
}
