// Everything the game is made of: beats, the phrase cards you write with,
// stage names on offer, and the ladder of ranks fame climbs.

// A card is one bar of lyric. `f` is its flow (how crowded the bar is) and the
// beat asks for a certain flow; `r` is its rhyme family, and bars whose
// families match score as a rhyme scheme.
export const BEATS = [
  {
    id: 'street',
    name: 'بوم‌بپ خیابانی',
    tag: 'خیابانی',
    bpm: 88,
    flow: 4,
    color: 0xffc94a,
    icon: 'disc',
    cards: [
      { t: 'توی کوچه بزرگ شدم', f: 5, r: 'am' },
      { t: 'شب که میاد شهر خاموش', f: 5, r: 'ush' },
      { t: 'دستام پُرِ زخم', f: 4, r: 'am' },
      { t: 'یه قدم تا قله', f: 4, r: 'eh' },
      { t: 'نمی‌ترسم از هیچ‌کس', f: 5, r: 'as' },
      { t: 'حرفام سنگین مثل بتن', f: 5, r: 'on' },
      { t: 'از صفر شروع کردم', f: 5, r: 'am' },
      { t: 'سایه‌ام شد رفیقم', f: 5, r: 'am' },
      { t: 'پاهام روی خط باریک', f: 5, r: 'ik' },
      { t: 'راست می‌گم، الکی نیس', f: 5, r: 'is' },
      { t: 'هرچی داشتم گذاشتم', f: 5, r: 'am' },
      { t: 'چشم‌هام شده فانوس', f: 4, r: 'us' }
    ]
  },
  {
    id: 'trap',
    name: 'ترپ شبانه',
    tag: 'ترپ',
    bpm: 140,
    flow: 6,
    color: 0xff4d8d,
    icon: 'zap',
    cards: [
      { t: 'زیر نور بنفش می‌رقصم', f: 6, r: 'am' },
      { t: 'لیوان تو دستم می‌چرخه', f: 6, r: 'eh' },
      { t: 'شبِ ما تموم نمی‌شه', f: 5, r: 'eh' },
      { t: 'همه چی تند، مثل برق', f: 5, r: 'ar' },
      { t: 'لمس کن ستاره‌ها رو', f: 5, r: 'a' },
      { t: 'تیکت توی جیبمه', f: 5, r: 'eh' },
      { t: 'بالا می‌ریم، بی‌توقف', f: 5, r: 'af' },
      { t: 'موزیک بلند، مغز خالی', f: 6, r: 'i' },
      { t: 'امشب شهر مالِ ماست', f: 5, r: 'ast' },
      { t: 'تو چشمت برقِ دیسکو', f: 6, r: 'o' },
      { t: 'بیت می‌زنه، پا می‌کوبم', f: 6, r: 'om' },
      { t: 'هیچ‌کسی جلودارم نیس', f: 6, r: 'is' }
    ]
  },
  {
    id: 'lofi',
    name: 'لو‌فای آرام',
    tag: 'لو‌فای',
    bpm: 72,
    flow: 4,
    color: 0x4fe3ff,
    icon: 'cloud',
    cards: [
      { t: 'چای سرد و پنجره', f: 4, r: 'eh' },
      { t: 'بارون آروم می‌زنه', f: 5, r: 'eh' },
      { t: 'فکرام بی‌صدا', f: 4, r: 'a' },
      { t: 'یه چراغ روشن مونده', f: 5, r: 'eh' },
      { t: 'کاغذ و خودکار', f: 4, r: 'ar' },
      { t: 'شب آرومه، من نه', f: 4, r: 'eh' },
      { t: 'گذشته پشت سر', f: 4, r: 'ar' },
      { t: 'می‌نویسم تا صبح', f: 4, r: 'ob' },
      { t: 'حالا خوبم، تقریباً', f: 5, r: 'an' },
      { t: 'دلم یه گوشه نشسته', f: 5, r: 'eh' },
      { t: 'صدای بارون، نه موزیک', f: 5, r: 'ik' },
      { t: 'نفس عمیق، بعد سکوت', f: 5, r: 'ut' }
    ]
  },
  {
    id: 'drill',
    name: 'دریل تند',
    tag: 'دریل',
    bpm: 150,
    flow: 6,
    color: 0x9b6bff,
    icon: 'flame',
    cards: [
      { t: 'سنگین‌تر از هر روزم', f: 6, r: 'om' },
      { t: 'قدم‌هام می‌شکنه زمین', f: 6, r: 'in' },
      { t: 'تو بازی موندی، من بیرون', f: 6, r: 'un' },
      { t: 'کسی جلوم وایمیسه؟', f: 6, r: 'eh' },
      { t: 'شهر می‌لرزه از صدام', f: 5, r: 'am' },
      { t: 'تورو از دور می‌بینم', f: 6, r: 'am' },
      { t: 'پول و درد، هر دو یکسان', f: 6, r: 'an' },
      { t: 'یه بار گفتم، تمومه', f: 6, r: 'eh' },
      { t: 'زودتر از همه رسیدم', f: 6, r: 'am' },
      { t: 'کسی حریفم نمی‌شه', f: 6, r: 'eh' },
      { t: 'سرعتم بالاتر از نور', f: 6, r: 'ur' },
      { t: 'همه ساکت، من بلند', f: 5, r: 'and' }
    ]
  }
];

export function beatById(id) {
  return BEATS.find((b) => b.id === id) ?? BEATS[0];
}

// What a platform's numbers are called, whichever platform they belong to.
export const METRIC_NAMES = {
  streams: 'استریم',
  views: 'بازدید',
  sales: 'فروش',
  listeners: 'شنونده ماهانه',
  followers: 'دنبال‌کننده',
  earnings: 'درآمد'
};

// The music and social platforms a track can go out on. Each one is its own
// room with its own nature (`kind`): a streaming platform plays the whole
// song and counts `streams`; a video platform counts `views` and pays an RPM
// on them; a social platform carries clips of it and counts `views` that come
// from what listeners share; and a store sells it, counting `sales`. Each one
// keeps its own cut (`share`), pays out on its own schedule (`payout`),
// asks its own conditions before the account can earn (`monetize`), and has
// its own following, monthly listeners and income — all separate numbers.
// `metrics` is the set of figures that app shows, `gate` the following a
// rival needs to put its own tracks there.
export const PLATFORMS = [
  {
    id: 'spotify',
    name: 'Spotify',
    kind: 'stream',
    audience: 12000000,
    reach: 1,
    model: 'streamshare',
    modelName: 'استریم‌شیر',
    unitKey: 'streams',
    unitName: 'استریم',
    perStream: 0.02,
    share: 0.55,
    followerRate: 0.03,
    payout: { days: 7, min: 10 },
    monetize: { tracks: 1, note: 'یه ترک منتشرشده' },
    gate: 0,
    color: 0x1ed760,
    icon: 'radio',
    metrics: ['listeners', 'streams', 'followers', 'earnings']
  },
  {
    id: 'applemusic',
    name: 'Apple Music',
    kind: 'stream',
    audience: 4000000,
    reach: 0.8,
    model: 'streamshare',
    modelName: 'استریم‌شیر',
    unitKey: 'streams',
    unitName: 'استریم',
    perStream: 0.035,
    share: 0.58,
    followerRate: 0.02,
    payout: { days: 14, min: 20 },
    monetize: { tracks: 1, note: 'یه ترک منتشرشده' },
    gate: 350,
    color: 0xfa5c73,
    icon: 'music-2',
    metrics: ['listeners', 'streams', 'earnings']
  },
  {
    id: 'deezer',
    name: 'Deezer',
    kind: 'stream',
    audience: 1200000,
    reach: 0.32,
    model: 'streamshare',
    modelName: 'استریم‌شیر',
    unitKey: 'streams',
    unitName: 'استریم',
    perStream: 0.02,
    share: 0.55,
    followerRate: 0.02,
    payout: { days: 14, min: 15 },
    monetize: { tracks: 1, note: 'یه ترک منتشرشده' },
    gate: 180,
    color: 0xa238ff,
    icon: 'audio-lines',
    metrics: ['listeners', 'streams', 'earnings']
  },
  {
    id: 'audiomack',
    name: 'Audiomack',
    kind: 'stream',
    audience: 800000,
    reach: 0.22,
    model: 'streamshare',
    modelName: 'استریم‌شیر',
    unitKey: 'streams',
    unitName: 'استریم',
    perStream: 0.006,
    share: 0.5,
    followerRate: 0.05,
    payout: { days: 7, min: 10 },
    monetize: { tracks: 1, note: 'یه ترک منتشرشده' },
    gate: 120,
    color: 0xffa200,
    icon: 'headphones',
    metrics: ['streams', 'followers', 'earnings']
  },
  {
    id: 'soundcloud',
    name: 'SoundCloud',
    kind: 'stream',
    audience: 2000000,
    reach: 0.35,
    model: 'fanpowered',
    modelName: 'Fan-powered',
    unitKey: 'streams',
    unitName: 'استریم',
    perStream: 0.06,
    share: 0.7,
    followerRate: 0.03,
    payout: { days: 3, min: 5 },
    monetize: { followers: 100, tracks: 1, note: '۱۰۰ طرفدار و مالکیت ترک اصلی' },
    gate: 60,
    color: 0xff5500,
    icon: 'cloud',
    metrics: ['streams', 'followers', 'earnings']
  },
  {
    id: 'bandcamp',
    name: 'Bandcamp',
    kind: 'store',
    audience: 400000,
    reach: 0,
    model: 'sales',
    modelName: 'فروش مستقیم',
    unitKey: 'sales',
    unitName: 'فروش',
    perStream: 9,
    share: 0.85,
    followerRate: 0.5,
    payout: { days: 2, min: 3 },
    monetize: { tracks: 1, note: 'یه ترک برای فروش' },
    gate: 150,
    color: 0x629aa9,
    icon: 'disc',
    metrics: ['sales', 'followers', 'earnings']
  },
  {
    id: 'youtube',
    name: 'YouTube',
    kind: 'video',
    audience: 6000000,
    reach: 0.7,
    model: 'rpm',
    modelName: 'RPM',
    unitKey: 'views',
    unitName: 'بازدید',
    perStream: 0.006,
    share: 0.55,
    followerRate: 0.08,
    payout: { days: 14, min: 20 },
    monetize: { followers: 1000, units: 4000, note: '۱۰۰۰ دنبال‌کننده و ۴۰۰۰ ساعت تماشا' },
    gate: 800,
    color: 0xff3b30,
    icon: 'circle-play',
    metrics: ['views', 'followers', 'earnings']
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    kind: 'social',
    audience: 8000000,
    reach: 0.5,
    model: 'rpm',
    modelName: 'RPM',
    unitKey: 'views',
    unitName: 'بازدید',
    perStream: 0.0012,
    share: 0.5,
    followerRate: 0.12,
    payout: { days: 21, min: 20 },
    monetize: { followers: 1000, units: 10000, note: '۱۰۰۰ دنبال‌کننده و ۱۰٬۰۰۰ بازدید' },
    gate: 300,
    color: 0x25f4ee,
    icon: 'video',
    metrics: ['views', 'followers', 'earnings']
  },
  {
    id: 'instagram',
    name: 'Instagram',
    kind: 'social',
    audience: 5000000,
    reach: 0.4,
    model: 'rpm',
    modelName: 'RPM',
    unitKey: 'views',
    unitName: 'بازدید',
    perStream: 0.0018,
    share: 0.5,
    followerRate: 0.1,
    payout: { days: 21, min: 20 },
    monetize: { followers: 1000, units: 5000, note: '۱۰۰۰ دنبال‌کننده و ۵٬۰۰۰ بازدید' },
    gate: 500,
    color: 0xe1306c,
    icon: 'camera',
    metrics: ['views', 'followers', 'earnings']
  },
  {
    id: 'x',
    name: 'X',
    kind: 'social',
    audience: 1500000,
    reach: 0.3,
    model: 'rpm',
    modelName: 'RPM',
    unitKey: 'views',
    unitName: 'بازدید',
    perStream: 0.001,
    share: 0.5,
    followerRate: 0.09,
    payout: { days: 21, min: 25 },
    monetize: { followers: 500, note: '۵۰۰ دنبال‌کننده' },
    gate: 700,
    color: 0xd8dde6,
    icon: 'at-sign',
    metrics: ['views', 'followers', 'earnings']
  }
];

export function platformById(id) {
  return PLATFORMS.find((p) => p.id === id) ?? null;
}

// The genres a career can be built on. A genre is part of who the artist is,
// the way the stage name is — every card offers the same list, and the chosen
// one stays on the character wherever it is shown.
export const GENRES = [
  { id: 'rap', name: 'Rap', tag: 'رپ', icon: 'mic', color: 0xffc94a },
  { id: 'trap', name: 'Trap', tag: 'ترپ', icon: 'zap', color: 0xff4d8d },
  { id: 'hiphop', name: 'Hip-Hop', tag: 'هیپ‌هاپ', icon: 'disc', color: 0x9b6bff },
  { id: 'drill', name: 'Drill', tag: 'دریل', icon: 'flame', color: 0x4fe3ff },
  { id: 'rnb', name: 'R&B', tag: 'آر اند بی', icon: 'music', color: 0x4fdc8b },
  { id: 'boombap', name: 'Boom Bap', tag: 'بوم بپ', icon: 'radio', color: 0xff9a4d },
  { id: 'poprap', name: 'Pop Rap', tag: 'پاپ رپ', icon: 'sparkles', color: 0xff8ad0 },
  { id: 'althiphop', name: 'Alternative Hip-Hop', tag: 'آلترنتیو هیپ‌هاپ', icon: 'headphones', color: 0x8fb4ff }
];

export function genreById(id) {
  return GENRES.find((g) => g.id === id) ?? null;
}

export const NAME_SUGGESTIONS = [
  'مِلو رَپ', 'شاهین بیت', 'نَوا', 'کایان', 'میدیا', 'آرمان',
  'سولماز', 'تیراژ', 'نُت سیاه', 'رَپتور', 'آتش', 'پارسا',
  'زَروان', 'هیوا', 'باران', 'سنگین'
];

const RANKS = [
  { min: 0, name: 'تازه‌کار' },
  { min: 20, name: 'زیرزمینی' },
  { min: 60, name: 'در حال رشد' },
  { min: 150, name: 'شناخته‌شده' },
  { min: 350, name: 'ستاره' },
  { min: 800, name: 'اسطوره' }
];

export function rankFor(fame) {
  let rank = RANKS[0].name;
  for (const r of RANKS) if (fame >= r.min) rank = r.name;
  return rank;
}

/// Where the artist is on the ladder, and how far it is to the next rung. The
/// dashboard shows this as progress toward the next rank rather than a bare
/// fame number.
export function rankProgress(fame) {
  let index = 0;
  for (let i = 0; i < RANKS.length; i += 1) {
    if (fame >= RANKS[i].min) index = i;
  }
  const current = RANKS[index];
  const next = RANKS[index + 1] ?? null;
  return {
    name: current.name,
    next: next ? next.name : null,
    nextMin: next ? next.min : null,
    progress: next
      ? Math.max(0, Math.min(1, (fame - current.min) / (next.min - current.min)))
      : 1
  };
}