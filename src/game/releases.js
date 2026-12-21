// The kinds of release the game knows, taken from how the industry ships
// music. A single is one song; an EP is a short set of 2 to 6; a full album is
// seven or more with no ceiling at all — an album never runs out of room. A
// mixtape, compilation, remix album and soundtrack are project types of their
// own, and a deluxe edition is not a format at all: it is a special version of
// another release, so it always has a parent.
//
// Each type answers a release day its own way — how many copies sell, how many
// streams it pulls, how the followers answer and where it can chart — so the
// same songs are not worth the same twice.

export const TEASER_HYPE = 7;
export const PROMO_HYPE = 16;
export const CHART_SIZE = 50;

// What each group of release is, in the words the player reads.
export const GROUPS = {
  format: 'فرمت انتشار',
  project: 'نوع پروژه',
  edition: 'نسخه‌ی ویژه'
};

export const RELEASE_TYPES = [
  {
    id: 'single',
    name: 'سینگل',
    en: 'Single',
    group: 'format',
    min: 1,
    max: 1,
    color: 0x4fe3ff,
    icon: 'circle-play',
    range: 'یه ترک',
    sales: 0.5,
    streams: 2.4,
    followers: 1.5,
    fame: 0.8,
    chart: true,
    chartBonus: 4
  },
  {
    id: 'ep',
    name: 'ای‌پی',
    en: 'EP',
    group: 'format',
    min: 2,
    max: 6,
    color: 0xffc94a,
    icon: 'headphones',
    range: '۲ تا ۶ ترک',
    sales: 0.9,
    streams: 1.2,
    followers: 1.15,
    fame: 1,
    chart: true,
    chartBonus: 2
  },
  {
    id: 'album',
    name: 'آلبوم',
    en: 'Album',
    group: 'format',
    min: 7,
    max: Infinity,
    color: 0xff4d8d,
    icon: 'disc',
    range: '۷ ترک به بالا',
    sales: 1.5,
    streams: 1,
    followers: 1,
    fame: 1.35,
    chart: true,
    chartBonus: 6
  },
  {
    id: 'mixtape',
    name: 'میکس‌تیپ',
    en: 'Mixtape',
    group: 'project',
    min: 3,
    max: Infinity,
    color: 0x9b6bff,
    icon: 'radio',
    range: '۳ ترک به بالا',
    sales: 0,
    streams: 1.6,
    followers: 1.9,
    fame: 0.8,
    chart: false,
    chartBonus: 0
  },
  {
    id: 'compilation',
    name: 'کامپلیکیشن',
    en: 'Compilation Album',
    group: 'project',
    min: 5,
    max: Infinity,
    color: 0xff9a4d,
    icon: 'library',
    range: '۵ ترک به بالا',
    sales: 0.9,
    streams: 0.9,
    followers: 0.7,
    fame: 0.8,
    chart: true,
    chartBonus: -4
  },
  {
    id: 'remix',
    name: 'آلبوم ریمیکس',
    en: 'Remix Album',
    group: 'project',
    min: 3,
    max: Infinity,
    color: 0x4fdc8b,
    icon: 'rotate-ccw',
    range: '۳ ترک به بالا',
    sales: 0.6,
    streams: 1.8,
    followers: 0.9,
    fame: 0.75,
    chart: true,
    chartBonus: 0
  },
  {
    id: 'soundtrack',
    name: 'ساندترک',
    en: 'Soundtrack',
    group: 'project',
    min: 5,
    max: Infinity,
    color: 0x8fb4ff,
    icon: 'film',
    range: '۵ ترک به بالا',
    sales: 0.8,
    streams: 1.4,
    followers: 0.95,
    fame: 1.05,
    chart: true,
    chartBonus: 1
  },
  {
    id: 'deluxe',
    name: 'دلاکس',
    en: 'Deluxe Edition',
    group: 'edition',
    min: 1,
    max: Infinity,
    color: 0xffd166,
    icon: 'sparkles',
    range: 'از یه انتشار',
    sales: 0.9,
    streams: 1.3,
    followers: 0.9,
    fame: 1.1,
    chart: true,
    chartBonus: 3,
    parent: true
  }
];

export function releaseType(id) {
  return RELEASE_TYPES.find((t) => t.id === id) ?? RELEASE_TYPES[0];
}

// A track's length in seconds: its bars as a full song, counted against the
// beat's tempo, plus a little for the intro and the outro. A drill track runs
// quicker than a lofi one because the beat does.
export function trackLength(beat) {
  return Math.round((64 * 4 * 60) / beat.bpm) + 10;
}

// The covers a release can be given. Each one is drawn, not loaded, so a cover
// is a style the game already knows how to paint with the project's own name.
export const COVER_STYLES = [
  { id: 'night', name: 'شب', color: 0xffc94a, ink: '#ffc94a' },
  { id: 'stripes', name: 'نوار', color: 0xff4d8d, ink: '#ffffff' },
  { id: 'wave', name: 'موج', color: 0x4fe3ff, ink: '#f5f1ff' },
  { id: 'grid', name: 'شبکه', color: 0x9b6bff, ink: '#ffffff' },
  { id: 'burst', name: 'شعاع', color: 0xff9a4d, ink: '#ffffff' }
];

export function coverStyle(id) {
  return COVER_STYLES.find((c) => c.id === id) ?? COVER_STYLES[0];
}

// The versions a track can take on a release: the original, a remix, or the
// instrumental — so a single can go out with more than one face. `name` is what
// the track is called with on the release; the original has none.
export const VERSIONS = [
  { id: 'original', name: '', chip: 'اصلی' },
  { id: 'remix', name: 'ریمیکس', chip: 'ریمیکس' },
  { id: 'instrumental', name: 'اینسترومنتال', chip: 'اینسترومنتال' }
];

export function versionName(id) {
  return (VERSIONS.find((v) => v.id === id) ?? VERSIONS[0]).name;
}

export function versionChip(id) {
  return (VERSIONS.find((v) => v.id === id) ?? VERSIONS[0]).chip;
}

export function nextVersion(id) {
  const at = VERSIONS.findIndex((v) => v.id === id);
  return VERSIONS[(at + 1) % VERSIONS.length].id;
}
