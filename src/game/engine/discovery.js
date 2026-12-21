// Music Recommendation Engine: who gets to hear a track today, and what the
// algorithm makes of the reaction it hears.
//
// A track reaches the artist's own fans, the listeners the recommendation
// algorithm puts it in front of, and the listeners who find it on somebody's
// playlist. The algorithm starts every release — a famous artist's or a
// nobody's — with a small test group of the track's genre, so its real
// reaction can be seen. Each day it reads what that audience did with the
// track — plays, completion, skips, replays, saves, playlist adds, shares
// and follows — and decides whether tomorrow's audience grows, holds,
// shrinks, or the track leaves the recommendation cycle for good. No single
// signal carries a track: the decision leans on the whole day of listening at
// once, so a track with big saves and nothing else goes nowhere, and a weak
// track slowly leaves the recommendations even when the artist has fans.

import { platformById } from '../data.js';
import { trackGenre } from './performance.js';
import { fansReached } from './fanbase.js';
import { AD_FIT, AD_REACH } from './ads.js';

// The cold start: the size of the test group every new release is put in
// front of on its first day, for a track on one platform of reach 1.
export const INITIAL_REACH = 60;

// The biggest audience the algorithm can ever hand one track: the pool grows
// with how good the track is, so a fine track fills small rooms and a great
// one fills big ones. A track can reach INITIAL_REACH × (1 + this × quality²).
export const POOL_GROWTH = 60;

// How much of its reach a widening track can add in a day, before the pool
// starts to hold it back.
export const REACH_GROWTH = 0.9;

// What a shrinking track keeps of its reach each day, and the point below
// which it is not worth recommending at all.
export const SHRINK_RATE = 0.6;
export const REACH_FLOOR = 12;

// A listener on a playlist is a little less of a sure fit than one the
// algorithm picked, but more than a stranger. A listener caught by a viral
// moment is a little less of a sure fit still — they came for the moment, not
// for the song.
export const PLAYLIST_FIT = 0.75;
export const VIRAL_FIT = 0.8;

// How many listeners one playlist add pulls a day, and how fast a playlist's
// pull fades as the track ages in it.
export const PLAYLIST_PULL = 1.2;
export const PLAYLIST_FADE = 0.85;

// What the algorithm has to see in a day to widen, to hold, and to keep the
// track in the cycle at all.
export const GATES = { widen: 0.62, hold: 0.36, shrink: 0.16 };

// A track that is already growing gets a little more benefit of the doubt from
// the algorithm, and a track in the long tail keeps a small steady crowd of
// its own — a share of the best day it ever had.
export const GROWTH_LEAN = 0.06;
export const TAIL_CORE = 0.02;

// What the algorithm reads each day, and how much of yesterday's reading it
// still keeps, so one unlucky day does not throw a track out.
export const READ_KEYS = [
  'listeners',
  'plays',
  'complete',
  'dropped',
  'replay',
  'saves',
  'playlists',
  'shares',
  'follows'
];
export const READ_FADE = 0.6;

// The genres that sit close enough that a listener of one gives the other a
// real chance.
const NEAR = {
  rap: ['trap', 'hiphop', 'boombap', 'poprap', 'drill', 'althiphop'],
  hiphop: ['rap', 'trap', 'boombap', 'poprap', 'althiphop', 'drill'],
  trap: ['rap', 'hiphop', 'drill', 'poprap'],
  drill: ['trap', 'rap', 'hiphop'],
  boombap: ['rap', 'hiphop', 'althiphop'],
  poprap: ['rap', 'hiphop', 'trap', 'rnb'],
  althiphop: ['hiphop', 'rap', 'boombap', 'rnb'],
  rnb: ['poprap', 'althiphop', 'hiphop']
};

// What each signal is worth to the algorithm. None of them is worth enough
// on its own to carry a track past the widen gate: even the play rate, the
// heaviest, leaves a track a long way short without the rest of the day.
const WEIGHTS = {
  play: 0.4,
  completion: 0.15,
  save: 0.12,
  share: 0.07,
  replay: 0.07,
  follow: 0.1,
  playlist: 0.09
};

/// How well a track of `genre` fits a listener whose taste is `taste`.
export function genreFit(taste, genre) {
  if (!taste || !genre) return 0.6;
  if (taste === genre) return 0.85;
  return NEAR[taste]?.includes(genre) ? 0.65 : 0.45;
}

/// The signals one day of a track leaves behind, as rates rather than counts
/// so a big audience and a small one are read the same way. A handful of
/// listeners is never taken at its word: small counts lean toward what an
/// ordinary track does until there is enough of a crowd to say otherwise.
/// `completion` and `skip` split the people who pressed play: completed went
/// to the end, skip left halfway; `play` is out of everyone shown the track.
const PRIOR = {
  play: 0.2,
  completion: 0.62,
  replay: 0.15,
  save: 0.045,
  playlist: 0.012,
  share: 0.015,
  follow: 0.04
};
const PRIOR_N = 25;

function shrunk(count, trials, prior) {
  return (Math.max(0, count) + prior * PRIOR_N) / (Math.max(0, trials) + PRIOR_N);
}

export function signalsOf(record) {
  const listeners = Math.max(0, record?.listeners ?? 0);
  const plays = Math.max(0, record?.plays ?? 0);

  return {
    play: shrunk(plays, listeners, PRIOR.play),
    completion: shrunk(record?.complete, plays, PRIOR.completion),
    skip: shrunk(record?.dropped, plays, 1 - PRIOR.completion),
    replay: shrunk(record?.replay, plays, PRIOR.replay),
    save: shrunk(record?.saves, plays, PRIOR.save),
    playlist: shrunk(record?.playlists, plays, PRIOR.playlist),
    share: shrunk(record?.shares, plays, PRIOR.share),
    follow: shrunk(record?.follows, plays, PRIOR.follow)
  };
}

/// Puts a rate on a 0 to 1 scale between what counts as weak and what counts
/// as strong for that signal.
function scaled(value, weak, strong) {
  return Math.max(0, Math.min(1, (value - weak) / (strong - weak)));
}

/// How good the day looked to the algorithm, from 0 to 1, with the signal
/// that carried it.
export function scoreOf(record) {
  const signals = signalsOf(record);
  const parts = {
    play: scaled(signals.play, 0.08, 0.35),
    completion: scaled(signals.completion, 0.45, 0.85),
    replay: scaled(signals.replay, 0.03, 0.3),
    save: scaled(signals.save, 0.02, 0.09),
    playlist: scaled(signals.playlist, 0.004, 0.025),
    share: scaled(signals.share, 0.005, 0.04),
    follow: scaled(signals.follow, 0.02, 0.11)
  };

  let score = 0;
  let top = 'play';
  for (const [key, weight] of Object.entries(WEIGHTS)) {
    score += weight * parts[key];
    if (parts[key] * weight > parts[top] * WEIGHTS[top]) top = key;
  }

  return { score, parts, signals, top };
}

/// What the algorithm has recently heard about a track: today's numbers laid
/// over the days before, as one running tally. A handful of listeners on a
/// quiet day cannot swing the reading on its own.
export function readOf(previous, record) {
  const out = {};
  for (const key of READ_KEYS) {
    const before = previous && Number.isFinite(previous[key]) ? previous[key] : 0;
    const now = Math.max(0, Number(record?.[key]) || 0);
    out[key] = previous ? before * READ_FADE + now : now;
  }
  return out;
}

/// Reads a stored tally back into shape; a track from before the algorithm
/// existed has none and starts fresh.
export function cleanRead(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const out = {};
  for (const key of READ_KEYS) out[key] = Math.max(0, Number(raw[key]) || 0);
  return out;
}

/// What the algorithm does with a track after the day it just had: tomorrow's
/// recommended audience, and the verdict it came from. Where the track is in
/// its own life counts too: a track on its way out is pulled off the
/// recommendations, and one in the long tail stays off them.
export function recommendFor(track, read) {
  const reach = Math.max(0, Math.round(Number(track.reach ?? INITIAL_REACH)));
  if (reach <= 0) return { verdict: 'drop', reach: 0, score: 0 };

  const { score } = scoreOf(read);
  const stage = track.stage ?? 'release';

  if (stage === 'tail') return { verdict: 'drop', reach: 0, score };

  const quality = Math.max(0.05, Math.min(1, (Number(track.quality) || 0) / 100));
  const pool = Math.round(INITIAL_REACH * (1 + POOL_GROWTH * quality * quality));

  if (stage === 'decline' || score < GATES.shrink) {
    const next = Math.round(reach * SHRINK_RATE);
    if (next < REACH_FLOOR) return { verdict: 'drop', reach: 0, score };
    return { verdict: 'shrink', reach: next, score };
  }

  if (score < GATES.hold) {
    const next = Math.round(reach * SHRINK_RATE);
    if (next < REACH_FLOOR) return { verdict: 'drop', reach: 0, score };
    return { verdict: 'shrink', reach: next, score };
  }

  const widenGate =
    stage === 'growth' || stage === 'breakout' ? GATES.widen - GROWTH_LEAN : GATES.widen;
  if (score < widenGate) return { verdict: 'hold', reach, score };

  const room = Math.max(0, 1 - reach / pool);
  const next = Math.min(pool, Math.round(reach * (1 + REACH_GROWTH * room)));
  return { verdict: 'widen', reach: Math.max(reach, next), score };
}

/// The groups of listeners a track is put in front of today.
export function audienceFor(state, track, appeal) {
  const on = (track.platforms ?? []).map(platformById).filter(Boolean);
  const weight = on.reduce((sum, p) => sum + (p.reach || 0), 0);
  if (weight <= 0) return [];

  const scale = Math.sqrt(weight);
  const genre = trackGenre(track);
  const cohorts = [];

  const fans = fansReached(state.followers, appeal.freshness, scale);
  if (fans > 0) {
    cohorts.push({
      source: 'fans',
      listeners: fans,
      fit: genreFit(state.genre, genre),
      loyal: true
    });
  }

  // The recommendation algorithm: the test group on day one, and the audience
  // its own verdicts have earned the track since. A dropped track gets none.
  const reach = Math.round(Math.max(0, Number(track.reach ?? INITIAL_REACH)) * scale);
  if (reach > 0) {
    cohorts.push({ source: 'algorithm', listeners: reach, fit: 0.9, loyal: false });
  }

  // The listeners who hear it on a playlist somebody put it on.
  const lists = Math.round(Math.max(0, Number(track.playlistReach) || 0) * scale);
  if (lists > 0) {
    cohorts.push({ source: 'playlists', listeners: lists, fit: PLAYLIST_FIT, loyal: false });
  }

  // The listeners a viral moment swept in, while the wave still runs.
  const wave = Math.round(Math.max(0, Number(track.viralReach) || 0) * scale);
  if (wave > 0) {
    cohorts.push({ source: 'viral', listeners: wave, fit: VIRAL_FIT, loyal: false });
  }

  // The long tail: the listeners who never left stay on, a small steady crowd
  // measured by the track's best day rather than by its age.
  if (track.stage === 'tail') {
    const core = Math.max(
      6,
      Math.round((Number(track.peakStreams) || 0) * TAIL_CORE * scale)
    );
    cohorts.push({ source: 'fans', listeners: core, fit: 0.85, loyal: true });
  }

  // The advertising campaign: listeners the money put the track in front of.
  // Whether they press play is still their own decision.
  if ((Number(track.adLeft) || 0) > 0) {
    const ads = Math.round(Math.max(0, Number(track.adReach) || AD_REACH) * scale);
    if (ads > 0) {
      cohorts.push({ source: 'ads', listeners: ads, fit: AD_FIT, loyal: false });
    }
  }

  return cohorts;
}
