// Remixes and guest versions: a new version of a track that is already out.
// A rival rapper or a featured artist of the industry book is invited onto
// it: the collaboration is paid for from the wallet and the new version is
// released at once with its own id. Its quality comes from blending the
// original track and the guest artist, its first audience from the original
// track's audience and the guest's own following, and from its release day
// it gathers streams, earns, charts and lands on playlists on its own while
// the original keeps every number it already had.

import { FEATURED } from '../industry.js';
import { makeRng } from './chance.js';
import { INITIAL_REACH } from './discovery.js';

export const REMIX_KINDS = [
  {
    id: 'remix',
    name: 'ریمیکس',
    short: 'ریمیکس',
    note: 'بیت و میکس تازه روی ترک اصلی',
    icon: 'disc'
  },
  {
    id: 'guest',
    name: 'نسخه‌ی مهمان',
    short: 'مهمان',
    note: 'ورس مهمان روی ترک اصلی',
    icon: 'mic'
  }
];

export function remixKind(id) {
  return REMIX_KINDS.find((kind) => kind.id === id) ?? REMIX_KINDS[0];
}

/// The featured artists of the industry book who can be invited onto a
/// track: their name, role, following, fame, skill and the fee they take.
export function guestArtists() {
  return FEATURED.map((artist) => ({
    id: artist.id,
    name: artist.name,
    kind: 'featured',
    role: artist.role ?? 'هنرمند مهمان',
    followers: Math.max(0, Math.round(Number(artist.followers) || 0)),
    fame: Math.max(0, Number(artist.fame) || 0),
    skill: Math.max(0, Math.min(1, Number(artist.skill) || 0.5)),
    fee: Math.max(12, Math.round(Number(artist.cost) || 0)),
    color: artist.color ?? '#9b6bff',
    icon: artist.icon ?? 'mic',
    genre: artist.genre ?? null
  }));
}

function clamp(value, lo, hi) {
  return Math.max(lo, Math.min(hi, value));
}

/// How good the guest artist is on their own: their skill and the name they
/// carry, on the same 0–100 scale as a track's quality.
export function guestQuality(guest) {
  const skill = clamp(Number(guest?.skill) || 0.5, 0, 1);
  const fame = Math.max(0, Number(guest?.fame) || 0);
  return clamp(Math.round(40 + skill * 45 + fame * 0.15), 5, 100);
}

/// The first audience a version gets: half of what the original track
/// reaches today and the crowd the guest brings with them, a little wider
/// for a guest verse than for a remix.
export function remixReach(source, guest, kind) {
  const sourceReach = Math.max(INITIAL_REACH, Math.round(Number(source?.reach) || 0));
  const followers = Math.max(0, Number(guest?.followers) || 0);
  const fame = Math.max(0, Number(guest?.fame) || 0);
  const pull = Math.min(INITIAL_REACH * 2.2, Math.sqrt(followers) * 1.4 + fame * 0.35);
  const blended = sourceReach * 0.5 + pull;
  const reach = kind?.id === 'remix' ? blended * 0.9 + 10 : blended + 16;
  return Math.max(INITIAL_REACH, Math.round(reach));
}

function shortTitle(title, limit) {
  const text = typeof title === 'string' && title ? title : 'ترک بی‌نام';
  return text.length > limit ? `${text.slice(0, limit)}…` : text;
}

/// What a new version of a track is: its own quality from blending the
/// original track and the guest artist, its own first audience, its own
/// title and the factors behind the number.
export function remixResult(state, source, guest, kind, title = null) {
  const quality0 = clamp(Math.round(Number(source?.quality) || 50), 5, 100);
  const guestQ = guestQuality(guest);
  const isRemix = kind?.id === 'remix';

  const rng = makeRng(
    `remix|${state?.day ?? 1}|${source?.id ?? 0}|${guest?.id ?? ''}|${kind?.id ?? ''}|${(state?.tracks ?? []).length}`
  );
  const luck = Math.round(rng() * 6 - 3);

  const base = isRemix
    ? quality0 * 0.7 + guestQ * 0.3 + 2
    : quality0 * 0.62 + guestQ * 0.38 + 1;
  const quality = clamp(Math.round(base + luck * 0.6), 5, 100);
  const reach = remixReach(source, guest, kind);

  const baseTitle = shortTitle(title ?? source?.title, 12);
  const versionTitle = `${baseTitle} (${kind?.short ?? 'نسخه‌ی تازه'})`;

  return {
    quality,
    reach,
    versionTitle,
    factors: {
      original: quality0,
      guest: guestQ,
      luck,
      kind: isRemix ? 'remix' : 'guest'
    }
  };
}
