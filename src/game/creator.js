// Everything a character can be. Each option carries the name the player reads
// and an id the drawing is keyed on, so every option on screen is a look the
// character can actually wear.

export const GENDERS = [
  { id: 'm', name: 'پسر', tag: 'MALE' },
  { id: 'f', name: 'دختر', tag: 'FEMALE' }
];

// The face's own shape: how wide the temples are and how the jaw comes down.
export const FACE_SHAPES = [
  { id: 'oval', name: 'بیضی' },
  { id: 'square', name: 'چهارگوش' },
  { id: 'round', name: 'گرد' },
  { id: 'diamond', name: 'لوزی' },
  { id: 'heart', name: 'قلبی' },
  { id: 'long', name: 'کشیده' }
];

// Skin tones, each with the light and shade the face is drawn in.
export const SKIN_TONES = [
  { id: 'deep', name: 'قهوه‌ای پررنگ', color: '#6b4429', shade: '#553320', line: '#3c2315', hi: '#8a5b3a' },
  { id: 'brown', name: 'قهوه‌ای', color: '#9a6a43', shade: '#7f5232', line: '#5d3b22', hi: '#b8845a' },
  { id: 'tan', name: 'گندمی', color: '#c68b60', shade: '#a76f48', line: '#7a4a2b', hi: '#dfa87c' },
  { id: 'olive', name: 'زیتونی', color: '#b08a63', shade: '#916d4a', line: '#684b31', hi: '#c9a37b' },
  { id: 'light', name: 'روشن', color: '#e0b48c', shade: '#c2936c', line: '#8f6645', hi: '#f2caa5' },
  { id: 'fair', name: 'خیلی روشن', color: '#f0cfb0', shade: '#d3ad8c', line: '#a17e60', hi: '#fbe3cb' }
];

// The hair the creator offers, fourteen per gender. The styles are the ones a
// rap video is built on — fades and line-ups, cornrows and braids, locks and
// twists, afros and waves — rather than anything that would not be worn.
export const HAIR = {
  m: [
    { id: 'buzz', name: 'بوز کات' },
    { id: 'lowfade', name: 'فید پایین' },
    { id: 'highfade', name: 'فید بالا' },
    { id: 'taper', name: 'تیپر' },
    { id: 'cornrows', name: 'کورنرو' },
    { id: 'zigzag', name: 'کورنرو زیک‌زاک' },
    { id: 'boxbraids', name: 'باکس بریدز' },
    { id: 'shortlocks', name: 'دردلاکس کوتاه' },
    { id: 'longlocks', name: 'دردلاکس بلند' },
    { id: 'twists', name: 'توییست' },
    { id: 'afro', name: 'آفرو' },
    { id: 'afrofade', name: 'آفرو فید' },
    { id: 'waves', name: 'وِیو' },
    { id: 'freeform', name: 'فری‌فرم' }
  ],
  f: [
    { id: 'longbraids', name: 'بریدز بلند' },
    { id: 'bobraids', name: 'بریدز کوتاه' },
    { id: 'boxbraids', name: 'باکس بریدز' },
    { id: 'cornrows', name: 'کورنرو' },
    { id: 'sidecornrows', name: 'کورنرو جانبی' },
    { id: 'longlocks', name: 'دردلاکس بلند' },
    { id: 'shortlocks', name: 'دردلاکس کوتاه' },
    { id: 'twists', name: 'توییست' },
    { id: 'afro', name: 'آفرو' },
    { id: 'puffs', name: 'دو پفی' },
    { id: 'ponytail', name: 'دم‌اسبی' },
    { id: 'sleekbob', name: 'باب صاف' },
    { id: 'bantuknots', name: 'بنتو نات' },
    { id: 'undercut', name: 'آنادرکات' }
  ]
};

export const EYE_SHAPES = [
  { id: 'almond', name: 'بادامی' },
  { id: 'round', name: 'گرد' },
  { id: 'narrow', name: 'باریک' },
  { id: 'sleepy', name: 'خواب‌آلود' },
  { id: 'cat', name: 'گربه‌ای' },
  { id: 'wide', name: 'درشت' },
  { id: 'hooded', name: 'پلکی' }
];

export const EYE_COLORS = [
  { id: 'black', name: 'مشکی', color: '#16131c' },
  { id: 'brown', name: 'قهوه‌ای', color: '#5c3a22' },
  { id: 'hazel', name: 'فندقی', color: '#8f6a3c' },
  { id: 'amber', name: 'عسلی', color: '#a5762c' },
  { id: 'green', name: 'سبز', color: '#3f7a52' },
  { id: 'blue', name: 'آبی', color: '#3f6fa8' },
  { id: 'grey', name: 'طوسی', color: '#8a8f99' }
];

export const BROWS = [
  { id: 'straight', name: 'صاف' },
  { id: 'arched', name: 'قوس‌دار' },
  { id: 'angled', name: 'زاویه‌دار' },
  { id: 'thick', name: 'ضخیم' },
  { id: 'thin', name: 'نازک' }
];

export const NOSES = [
  { id: 'narrow', name: 'باریک' },
  { id: 'round', name: 'گرد' },
  { id: 'wide', name: 'پهن' },
  { id: 'hook', name: 'عقابی' },
  { id: 'button', name: 'دکمه‌ای' }
];

export const LIPS = [
  { id: 'thin', name: 'نازک' },
  { id: 'medium', name: 'معمولی' },
  { id: 'full', name: 'پر' },
  { id: 'wide', name: 'پهن' }
];

export const EARS = [
  { id: 'close', name: 'چسبیده' },
  { id: 'normal', name: 'معمولی' },
  { id: 'out', name: 'بیرون‌زده' }
];

// Headwear. Each one carries its own colour so a durag never looks like a cap.
export const HATS = [
  { id: 'none', name: 'بدون' },
  { id: 'durag', name: 'دوپتا', color: '#141019', shade: '#07050b', hi: '#3b2f55' },
  { id: 'bandana', name: 'بندانا', color: '#8a2430', shade: '#5b131c', hi: '#c04a58' },
  { id: 'cap', name: 'کلاه کپ', color: '#17151d', shade: '#0a090f', hi: '#3a3548' },
  { id: 'beanie', name: 'کلاه بافت', color: '#3a2f5e', shade: '#251d40', hi: '#5c4d8c' },
  { id: 'bucket', name: 'کلاه سطلی', color: '#262b27', shade: '#141815', hi: '#434c45' }
];

export const GLASSES = [
  { id: 'none', name: 'بدون' },
  { id: 'round', name: 'گرد' },
  { id: 'square', name: 'مربعی' },
  { id: 'shades', name: 'آفتابی' },
  { id: 'slim', name: 'باریک' }
];

export const EARRINGS = [
  { id: 'none', name: 'بدون' },
  { id: 'hoop', name: 'حلقه طلایی' },
  { id: 'stud', name: 'نگین' },
  { id: 'cross', name: 'صلیب' },
  { id: 'double', name: 'دو حلقه' }
];

export const PIERCINGS = [
  { id: 'none', name: 'بدون' },
  { id: 'lip', name: 'حلقه لب' },
  { id: 'brow', name: 'میله ابرو' },
  { id: 'nose', name: 'حلقه بینی' }
];

export const CHAINS = [
  { id: 'none', name: 'بدون' },
  { id: 'gold', name: 'زنجیر طلا' },
  { id: 'silver', name: 'زنجیر نقره' },
  { id: 'iced', name: 'زنجیر یخی' },
  { id: 'rope', name: 'زنجیر طنابی' }
];

// What the character wears. Every outfit is painted on the same figure with the
// cut of its top, its colours and the length of its sleeves.
export const OUTFITS = [
  {
    id: 'blacktee',
    name: 'تیشرت مشکی',
    style: 'tee',
    sleeve: 'short',
    top: '#17131d',
    shade: '#0e0b14',
    hi: '#2b2439'
  },
  {
    id: 'hoodie',
    name: 'هودی بنفش',
    style: 'hoodie',
    sleeve: 'long',
    top: '#3b2b6b',
    shade: '#2a1e4e',
    hi: '#58449a',
    trim: '#6a54b0'
  },
  {
    id: 'varsity',
    name: 'جکت دانشگاهی',
    style: 'varsity',
    sleeve: 'long',
    top: '#1d1a26',
    shade: '#100e18',
    hi: '#3a3550',
    sleeveTop: '#e9e2d6',
    sleeveShade: '#c9c0af',
    sleeveHi: '#faf5ec',
    trim: '#c9a94f'
  },
  {
    id: 'jersey',
    name: 'جرسی بسکتبال',
    style: 'jersey',
    sleeve: 'none',
    top: '#5b3aa6',
    shade: '#43297f',
    hi: '#7d5cc9',
    trim: '#ffc94a'
  },
  {
    id: 'puffer',
    name: 'پافر مشکی',
    style: 'puffer',
    sleeve: 'long',
    top: '#22202a',
    shade: '#141219',
    hi: '#3a3745'
  },
  {
    id: 'flannel',
    name: 'فلانل چهارخانه',
    style: 'flannel',
    sleeve: 'long',
    top: '#7a2f33',
    shade: '#5a2024',
    hi: '#a34b4f',
    plaidDark: '#2a1418',
    plaidLight: '#d7b7b0'
  },
  {
    id: 'leather',
    name: 'کاپشن چرم',
    style: 'leather',
    sleeve: 'long',
    top: '#16161a',
    shade: '#0a0a0d',
    hi: '#4a4a55',
    trim: '#2a2a33'
  },
  {
    id: 'track',
    name: 'لباس ورزشی',
    style: 'track',
    sleeve: 'long',
    top: '#2b2e3a',
    shade: '#1a1c25',
    hi: '#454a5c',
    pants: '#22242e',
    pantsShade: '#14161d',
    pantsHi: '#3c4050',
    trim: '#e8e6f0'
  },
  {
    id: 'crew',
    name: 'سویشرت طوسی',
    style: 'crew',
    sleeve: 'long',
    top: '#8a8a94',
    shade: '#6a6a74',
    hi: '#b2b2bc'
  },
  {
    id: 'tank',
    name: 'تاپ مشکی',
    style: 'tank',
    sleeve: 'none',
    top: '#141218',
    shade: '#0b0a0e',
    hi: '#2b2833'
  }
];

// The creator's categories in the order they are shown. `part` is the key in the
// look each one changes, and `crop` the part of the drawing its thumbnails show.
export const PARTS = [
  { key: 'face', name: 'فرم صورت', crop: 'face' },
  { key: 'skin', name: 'رنگ پوست', crop: 'face' },
  { key: 'eye', name: 'چشم', crop: 'face' },
  { key: 'eyeColor', name: 'رنگ چشم', crop: 'face' },
  { key: 'brow', name: 'ابرو', crop: 'face' },
  { key: 'nose', name: 'بینی', crop: 'face' },
  { key: 'lips', name: 'لب', crop: 'face' },
  { key: 'ear', name: 'گوش', crop: 'ears' },
  { key: 'hair', name: 'مو', crop: 'hair' },
  { key: 'hat', name: 'کلاه', crop: 'hair' },
  { key: 'glasses', name: 'عینک', crop: 'face' },
  { key: 'earring', name: 'گوشواره', crop: 'ears' },
  { key: 'piercing', name: 'پیرسینگ', crop: 'face' },
  { key: 'chain', name: 'زنجیر', crop: 'bust' },
  { key: 'outfit', name: 'لباس', crop: 'outfit' }
];

export function outfitById(id) {
  return OUTFITS.find((o) => o.id === id) ?? OUTFITS[0];
}

export function optionsFor(key, gender) {
  switch (key) {
    case 'face':
      return FACE_SHAPES;
    case 'skin':
      return SKIN_TONES;
    case 'hair':
      return HAIR[gender] ?? HAIR.m;
    case 'eye':
      return EYE_SHAPES;
    case 'eyeColor':
      return EYE_COLORS;
    case 'brow':
      return BROWS;
    case 'nose':
      return NOSES;
    case 'lips':
      return LIPS;
    case 'ear':
      return EARS;
    case 'hat':
      return HATS;
    case 'glasses':
      return GLASSES;
    case 'earring':
      return EARRINGS;
    case 'piercing':
      return PIERCINGS;
    case 'chain':
      return CHAINS;
    case 'outfit':
      return OUTFITS;
    default:
      return [];
  }
}

export function defaultLook(gender = 'm') {
  return {
    face: 'oval',
    skin: 'tan',
    hair: gender === 'f' ? 'longbraids' : 'buzz',
    eye: 'almond',
    eyeColor: 'brown',
    brow: 'straight',
    nose: 'narrow',
    lips: 'medium',
    ear: 'normal',
    hat: 'none',
    glasses: 'none',
    earring: 'none',
    piercing: 'none',
    chain: 'none',
    outfit: 'blacktee'
  };
}

/// A random look, used by the randomise button and by any career that has no
/// look stored yet.
export function randomLook(gender, pick = Math.random) {
  const look = {};
  for (const part of PARTS) {
    const options = optionsFor(part.key, gender);
    look[part.key] = options[Math.floor(pick() * options.length)].id;
  }
  return look;
}

/// Fills in anything a stored look is missing, so an old save never breaks the
/// drawing.
export function fitLook(look, gender) {
  const base = defaultLook(gender);
  const out = { ...base };
  if (!look) return out;
  // A chain used to be kept among the earrings; it moves to its own part.
  const legacyChain = look.earring === 'chain';
  for (const part of PARTS) {
    const options = optionsFor(part.key, gender);
    let value = look[part.key];
    if (part.key === 'chain' && (!value || value === 'none') && legacyChain) value = 'gold';
    if (options.some((o) => o.id === value)) out[part.key] = value;
  }
  return out;
}
