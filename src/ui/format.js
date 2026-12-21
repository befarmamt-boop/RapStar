// Numbers in Persian digits, grouped in threes. Everything the player reads is
// Persian, so a Latin digit would look out of place in a stat chip.

const FA = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

function group(digits) {
  let out = '';
  for (let i = 0; i < digits.length; i += 1) {
    const left = digits.length - i;
    out += digits[i];
    if (left > 1 && (left - 1) % 3 === 0) out += '٬';
  }
  return out;
}

export function fa(value) {
  const n = Math.round(Number(value) || 0);
  const digits = group(String(Math.abs(n))).replace(/\d/g, (d) => FA[Number(d)]);
  return n < 0 ? `-${digits}` : digits;
}

/// A number in Persian digits with no grouping: a year reads ۲۰۲۵ and never
/// ۲٬۰۲۵, and a day of the month stays ۱۳.
export function faDigits(value) {
  const n = Math.round(Number(value) || 0);
  return String(Math.abs(n)).replace(/\d/g, (d) => FA[Number(d)]);
}

/// Short form for tight spots: ۸۴۰k, ۱٫۲M. The number is cut to one decimal
/// and takes the letter of its size, so ten thousand plays reads ۱۰k and not
/// ۱ هزار.
export function faShort(value) {
  const n = Math.round(Number(value) || 0);
  const abs = Math.abs(n);
  if (abs < 1000) return fa(n);

  const sign = n < 0 ? '-' : '';
  const units = [
    [1e3, 'k'],
    [1e6, 'M'],
    [1e9, 'B']
  ];
  let at = 0;
  for (let i = 0; i < units.length; i += 1) if (abs >= units[i][0]) at = i;

  let scaled = Math.round((abs / units[at][0]) * 10) / 10;
  if (scaled >= 1000 && at < units.length - 1) {
    at += 1;
    scaled = Math.round((abs / units[at][0]) * 10) / 10;
  }
  return `${sign}${faDecimal(scaled, 1)}${units[at][1]}`;
}

/// A length of time as minutes and seconds: ۲:۵۵. What a track runs for, and
/// what a whole release runs for once its tracks are added up.
export function faTime(seconds) {
  const s = Math.max(0, Math.round(Number(seconds) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  const mm = String(m).replace(/\d/g, (d) => FA[Number(d)]);
  const ss = String(r)
    .padStart(2, '0')
    .replace(/\d/g, (d) => FA[Number(d)]);
  return `${mm}:${ss}`;
}

/// A number that never reaches one, kept as a fraction: what a stream pays is
/// ۰٫۰۲, which rounding to a whole number would show as ۰.
export function faDecimal(value, digits = 2) {
  const n = Number(value) || 0;
  let text = n.toFixed(digits);
  if (text.includes('.')) text = text.replace(/0+$/, '').replace(/\.$/, '');
  return text.replace(/\d/g, (d) => FA[Number(d)]).replace('.', '٫');
}

export function qualityColor(quality) {
  if (quality >= 80) return 0xffc46b;
  if (quality >= 60) return 0x54e8b0;
  if (quality >= 40) return 0x67c7ff;
  if (quality >= 25) return 0xffa25c;
  return 0xff6e83;
}

export const qualityHex = (quality) => `#${qualityColor(quality).toString(16).padStart(6, '0')}`;

export function qualityWord(quality) {
  if (quality >= 85) return 'این ترک می‌ترکونه';
  if (quality >= 70) return 'محکم بود، ملت تکون می‌خورن';
  if (quality >= 50) return 'قابل قبول، جا برای بهتر شدن هست';
  if (quality >= 30) return 'خام مونده، بیشتر کار کن';
  return 'این یکی رو باید می‌ریختی دور';
}

// Where an unreleased track saved in Songs stands in its production: a
// draft before a beat is picked, in progress while a step is missing, the
// finished record before its report is saved, and ready for release once
// the report is saved. The names stay the industry's own.
export function songStatusWord(status) {
  if (status === 'draft') return 'Draft';
  if (status === 'in_progress') return 'In Progress';
  if (status === 'completed') return 'Completed';
  return 'Ready for Release';
}

export function songStatusColor(status) {
  if (status === 'draft') return 0x9a9aa4;
  if (status === 'in_progress') return 0x67c7ff;
  if (status === 'completed') return 0x54e8b0;
  return 0xffc94a;
}

export const songStatusHex = (status) =>
  `#${songStatusColor(status).toString(16).padStart(6, '0')}`;

// A rhyme family is a group of line endings that sound alike. Giving each one
// a fixed colour is what lets the player see a rhyme scheme forming while the
// bars go in, which the raw family name could never show.
const FAMILY_COLORS = [0x4fe3ff, 0xff4d8d, 0x4fdc8b, 0xffc94a, 0x9b6bff, 0xff9a4d];

export function rhymeColor(family) {
  let hash = 0;
  for (let i = 0; i < family.length; i += 1) {
    hash = (hash * 31 + family.charCodeAt(i)) % 9973;
  }
  return FAMILY_COLORS[hash % FAMILY_COLORS.length];
}