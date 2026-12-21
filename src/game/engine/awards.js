// The annual awards: every year, on the first day of the new year, the
// industry's award show hands out its prizes for the year that just ended.
// Nobody is nominated by hand: every nominee is read from what actually
// happened that year — the streams each track gathered day by day, the best
// place it sat on the chart, the quality it was made at, the following an
// artist gained and the meters of their name at year's end — for the
// player and for every rival of the world by the very same rules. The
// highest real score in a category wins it: a win brings fame, followers,
// clout and a line in the feed, and a nominee who went home empty-handed
// still takes a little attention and credibility with them.
//
// The year's figures are kept in a year book that every day writes its
// own numbers into: the first day of a new year holds the ceremony for
// the book that just closed and opens a fresh one.

import { awardFor } from '../industry.js';
import { dateFor } from '../calendar.js';
import { addFame, fameFrom } from './fame.js';
import { addClout } from './social.js';
import { faDigits } from '../../ui/format.js';

// The categories of the night: the track of the year, the artist of the
// year and the collaboration of the year.
export const AWARD_CATEGORIES = [
  {
    id: 'track',
    name: 'ترک سال',
    note: 'پراستریم‌ترین و پرکیفیت‌ترین ترک سال',
    icon: 'music-2'
  },
  {
    id: 'artist',
    name: 'هنرمند سال',
    note: 'استریم، طرفدار و شهرت سال',
    icon: 'crown'
  },
  {
    id: 'collab',
    name: 'همکاری سال',
    note: 'بهترین ترک مشترک سال',
    icon: 'users'
  }
];

// How many names each category puts up, how many ceremonies stay in the
// books and how many award lines stay on the feed.
export const NOMINEES = 4;
export const AWARDS_KEPT = 6;
export const AWARDS_NEWS_KEPT = 12;

// What a win puts into the name, into the following and into the clout,
// and what being nominated without a win is worth, in each category.
const WIN_GAIN = {
  track: { popularity: 36, credibility: 30, fanbase: 16, hype: 22, media: 26, impact: 24 },
  artist: { popularity: 48, credibility: 44, fanbase: 24, hype: 28, media: 36, impact: 34 },
  collab: { popularity: 26, credibility: 22, fanbase: 12, hype: 18, media: 20, impact: 16 }
};
const WIN_SCALE = { track: 1, artist: 1.4, collab: 0.8 };
const WIN_CLOUT = { track: 6, artist: 8, collab: 5 };
const NOMINEE_GAIN = { popularity: 2.5, credibility: 2, media: 1.5 };

function num(value) {
  return Math.max(0, Math.round(Number(value) || 0));
}

function str(value, fallback = '') {
  return typeof value === 'string' && value ? value : fallback;
}

// ---- the calendar ----------------------------------------------------------

/// The calendar year a career day falls in.
export function yearOf(day) {
  return dateFor(day).year;
}

/// The first career day of a calendar year: day 1 is 1 January 2025, so
/// every year's first day is counted from there.
export function firstDayOfYear(year) {
  const start = Date.UTC(2025, 0, 1);
  return Math.round((Date.UTC(Math.round(Number(year) || 2025), 0, 1) - start) / 86400000) + 1;
}

/// The day a year's ceremony is held: the first day of the year after
/// it, when the year it honours has just ended.
export function ceremonyDayFor(year) {
  return firstDayOfYear(year + 1);
}

/// The next ceremony the career has ahead of it: the year it will honour,
/// the day it opens, the show that hosts it and how many days are left.
export function nextCeremony(state) {
  const day = Math.max(1, Math.round(Number(state?.day) || 1));
  let year = yearOf(day);
  if (day >= ceremonyDayFor(year)) year += 1;
  const at = ceremonyDayFor(year);
  const show = awardFor(`awards|${year}`);
  return {
    year,
    day: at,
    inDays: Math.max(0, at - day),
    showId: show.id,
    showName: show.name,
    color: show.color ?? '#ffc94a',
    icon: show.icon ?? 'trophy'
  };
}

// ---- the year book ---------------------------------------------------------

function emptyTrack() {
  return { streams: 0, bestChart: null };
}

/// A fresh year book: what the artist and every rival of the world have
/// done since the year began, each starting from the following they had
/// the moment the year opened, so what they gained is the real difference.
export function newYearBook(state, year) {
  const rivals = {};
  for (const rival of state?.rivals ?? []) {
    rivals[rival.id] = {
      followers0: num(rival.followers),
      tracks: {}
    };
  }
  return {
    year,
    followers0: num(state?.followers),
    tracks: {},
    rivals
  };
}

function bookTrack(list, id) {
  if (!list[id]) list[id] = emptyTrack();
  return list[id];
}

function bookRival(book, rival) {
  if (!book.rivals[rival.id]) {
    book.rivals[rival.id] = { followers0: num(rival.followers), tracks: {} };
  }
  const row = book.rivals[rival.id];
  row.tracks = row.tracks ?? {};
  return row;
}

function bestOf(entry, rank) {
  const r = Math.round(Number(rank) || 0);
  if (!entry || r <= 0) return;
  if (!entry.bestChart || r < entry.bestChart) entry.bestChart = r;
}

/// One day written into the year's book: every stream the day's report
/// counted on the artist's tracks, every stream the rivals' tracks
/// gathered today, and the place each track sat at on today's chart.
function writeDay(state, book) {
  const day = Math.max(1, Math.round(Number(state.day) || 1));
  book.tracks = book.tracks ?? {};
  book.rivals = book.rivals ?? {};

  const report = state.lastReport;
  for (const track of state.tracks ?? []) {
    if (track.state === 'ready') continue;
    const streams = num(report?.tracks?.[track.id]?.streams);
    if (streams <= 0) continue;
    bookTrack(book.tracks, track.id).streams += streams;
  }

  for (const rival of state.rivals ?? []) {
    const row = bookRival(book, rival);
    for (const track of rival.tracks ?? []) {
      const today = (track.days ?? []).find((d) => num(d?.day) === day);
      const streams = num(today?.streams);
      if (streams <= 0) continue;
      bookTrack(row.tracks, track.id).streams += streams;
    }
  }

  // Where a track sat on the chart today: the best place it reached in
  // the year is part of what it actually did.
  for (const entry of state.charts?.top ?? []) {
    const key = String(entry?.key ?? '');
    const rank = Math.round(Number(entry?.rank) || 0);
    if (!key || rank <= 0) continue;
    if (key.startsWith('p:')) {
      bestOf(bookTrack(book.tracks, key.slice(2)), rank);
      continue;
    }
    const at = key.lastIndexOf(':');
    if (at <= 0) continue;
    const rivalId = key.slice(0, at);
    const trackId = key.slice(at + 1);
    const rival = (state.rivals ?? []).find((r) => r.id === rivalId);
    if (!rival) continue;
    bestOf(bookTrack(bookRival(book, rival).tracks, trackId), rank);
  }
}

// ---- the nominees ----------------------------------------------------------

function chartPoints(bestChart, perPlace) {
  if (!bestChart) return 0;
  return Math.max(0, 101 - Math.min(100, Math.round(Number(bestChart) || 100))) * perPlace;
}

/// The score a track earned in the year: the streams it gathered, the
/// quality it was made at and the best place it reached on the chart.
function trackScore(row) {
  return Math.round(row.streams + (Number(row.quality) || 0) * 180 + chartPoints(row.bestChart, 400));
}

/// The score an artist earned in the year: their streams, the following
/// they actually gained, the name they carry at year's end and the best
/// place any of their tracks reached.
function artistScore(row) {
  return Math.round(
    row.streams * 0.5 +
      (Number(row.gained) || 0) * 12 +
      (Number(row.fame) || 0) * 260 +
      chartPoints(row.bestChart, 250)
  );
}

function bestChartOf(list) {
  let best = null;
  for (const entry of list) {
    const rank = entry?.bestChart;
    if (!rank) continue;
    if (!best || rank < best) best = rank;
  }
  return best;
}

function trackRows(state, book) {
  const rows = [];

  for (const track of state.tracks ?? []) {
    if (track.state === 'ready') continue;
    const entry = book.tracks?.[track.id];
    const streams = num(entry?.streams);
    if (streams <= 0) continue;
    rows.push({
      key: `p:${track.id}`,
      ownerId: 'p',
      ownerName: state.name || 'تو',
      title: track.title,
      partnerName: '',
      mine: true,
      streams,
      quality: Number(track.quality) || 0,
      bestChart: entry?.bestChart ?? null
    });
  }

  for (const rival of state.rivals ?? []) {
    const row = book.rivals?.[rival.id];
    if (!row) continue;
    for (const track of rival.tracks ?? []) {
      const entry = row.tracks?.[track.id];
      const streams = num(entry?.streams);
      if (streams <= 0) continue;
      rows.push({
        key: `${rival.id}:${track.id}`,
        ownerId: rival.id,
        ownerName: rival.name,
        title: track.title,
        partnerName: '',
        mine: false,
        streams,
        quality: Number(track.quality) || 0,
        bestChart: entry?.bestChart ?? null
      });
    }
  }

  return rows;
}

function artistRows(state, book) {
  const rows = [];

  const mine = state.tracks ?? [];
  const myTracks = mine.map((track) => book.tracks?.[track.id]).filter(Boolean);
  const myStreams = myTracks.reduce((sum, entry) => sum + num(entry.streams), 0);
  if (myStreams > 0) {
    const name = state.name || 'تو';
    rows.push({
      key: 'artist:p',
      ownerId: 'p',
      ownerName: name,
      title: name,
      partnerName: '',
      mine: true,
      streams: myStreams,
      followers: num(state.followers),
      gained: Math.max(0, num(state.followers) - num(book.followers0)),
      fame: Math.max(0, Math.round(Number(state.fame) || 0)),
      bestChart: bestChartOf(myTracks)
    });
  }

  for (const rival of state.rivals ?? []) {
    const row = book.rivals?.[rival.id];
    if (!row) continue;
    const entries = Object.values(row.tracks ?? {});
    const streams = entries.reduce((sum, entry) => sum + num(entry?.streams), 0);
    if (streams <= 0) continue;
    rows.push({
      key: `artist:${rival.id}`,
      ownerId: rival.id,
      ownerName: rival.name,
      title: rival.name,
      partnerName: '',
      mine: false,
      streams,
      followers: num(rival.followers),
      gained: Math.max(0, num(rival.followers) - num(row.followers0)),
      fame: Math.max(0, Math.round(Number(rival.fame) || 0)),
      bestChart: bestChartOf(entries)
    });
  }

  return rows.map((row) => ({ ...row, score: artistScore(row) }));
}

/// The tracks two artists made together: the artist's own tracks with a
/// feature on them and the rivals' tracks made with another rival.
function collabRows(state, book) {
  const rows = [];
  const rivals = state.rivals ?? [];

  for (const track of state.tracks ?? []) {
    if (track.state === 'ready' || !track.featureId) continue;
    const partner = rivals.find((r) => r.id === track.featureId);
    if (!partner) continue;
    const entry = book.tracks?.[track.id];
    const streams = num(entry?.streams);
    if (streams <= 0) continue;
    rows.push({
      key: `collab:p:${track.id}`,
      ownerId: 'p',
      ownerName: state.name || 'تو',
      title: track.title,
      partnerName: partner.name,
      mine: true,
      streams,
      quality: Number(track.quality) || 0,
      bestChart: entry?.bestChart ?? null
    });
  }

  for (const rival of rivals) {
    const row = book.rivals?.[rival.id];
    if (!row) continue;
    for (const track of rival.tracks ?? []) {
      if (!track.with) continue;
      const partner = rivals.find((r) => r.id === track.with);
      if (!partner) continue;
      const entry = row.tracks?.[track.id];
      const streams = num(entry?.streams);
      if (streams <= 0) continue;
      rows.push({
        key: `collab:${rival.id}:${track.id}`,
        ownerId: rival.id,
        ownerName: rival.name,
        title: track.title,
        partnerName: partner.name,
        mine: false,
        streams,
        quality: Number(track.quality) || 0,
        bestChart: entry?.bestChart ?? null
      });
    }
  }

  return rows;
}

function buildCategory(state, book, def) {
  let rows;
  if (def.id === 'track') rows = trackRows(state, book);
  else if (def.id === 'artist') rows = artistRows(state, book);
  else rows = collabRows(state, book);

  const scored = (def.id === 'artist' ? rows : rows.map((row) => ({ ...row, score: trackScore(row) })))
    .sort((a, b) => b.score - a.score || b.streams - a.streams || a.key.localeCompare(b.key))
    .slice(0, NOMINEES);

  const nominees = scored.map((row, index) => ({
    key: row.key,
    ownerId: row.ownerId,
    ownerName: row.ownerName,
    title: row.title,
    partnerName: row.partnerName ?? '',
    mine: Boolean(row.mine),
    streams: num(row.streams),
    followers: num(row.followers),
    winner: index === 0
  }));

  return {
    id: def.id,
    name: def.name,
    note: def.note,
    icon: def.icon,
    nominees
  };
}

// ---- the night -------------------------------------------------------------

/// Holds the ceremony for the year the book closes: the categories of
/// the night are read from the book, the highest real score wins each one,
/// the winners take fame, followers, clout and a line in the feed, and a
/// nomination without a win still adds a little attention and credibility.
function holdCeremony(state, book) {
  const year = Math.max(2025, Math.round(Number(book?.year) || 2025));
  const day = Math.max(1, Math.round(Number(state.day) || 1));
  const show = awardFor(`awards|${year}`);
  const color = show.color ?? '#ffc94a';
  const showName = `${show.name} ${faDigits(year)}`;

  const categories = AWARD_CATEGORIES.map((def) => buildCategory(state, book, def)).filter(
    (cat) => cat.nominees.length > 0
  );

  let won = 0;
  let nominated = 0;
  let gainFollowers = 0;
  let gainClout = 0;
  const news = [];

  for (const cat of categories) {
    const winner = cat.nominees.find((nom) => nom.winner);
    for (const nom of cat.nominees) {
      if (!nom.mine) continue;
      nominated += 1;
      if (nom.winner) won += 1;
    }
    if (!winner) continue;

    const isArtist = cat.id === 'artist';
    const scale = WIN_SCALE[cat.id] ?? 1;
    const gains = WIN_GAIN[cat.id] ?? WIN_GAIN.track;
    const clout = WIN_CLOUT[cat.id] ?? 5;
    const who = winner.partnerName
      ? `«${winner.ownerName}» و «${winner.partnerName}»`
      : `«${winner.ownerName}»`;
    const line = isArtist
      ? `«${winner.ownerName}» هنرمند سال «${showName}» شد`
      : `جایزه‌ی ${cat.name} «${showName}» به «${winner.title}» از ${who} رسید`;

    if (winner.mine) {
      const followers = num(state.followers);
      const add = Math.max(8, Math.round(scale * (10 + Math.sqrt(followers) * 0.8)));
      state.followers = followers + add;
      gainFollowers += add;
      addFame(state, gains);
      const before = Number(state.clout) || 0;
      addClout(state, clout);
      gainClout += Math.max(0, Math.round((Number(state.clout) || 0) - before));
      news.push({
        day,
        mine: true,
        outlet: 'خبر خودت',
        color,
        kind: 'award',
        text: line
      });
    } else {
      const rival = (state.rivals ?? []).find((r) => r.id === winner.ownerId);
      if (rival) {
        const followers = num(rival.followers);
        const add = Math.max(6, Math.round(scale * (6 + Math.sqrt(followers) * 0.5)));
        rival.followers = followers + add;
        addFame(rival, gains);
        rival.fame = fameFrom(rival.meters);
      }
      news.push({
        day,
        mine: false,
        outlet: showName,
        color,
        kind: 'award',
        text: line
      });
    }
  }

  // A nominee who did not win still leaves with a little attention and
  // credibility for having been up there.
  const lost = Math.max(0, nominated - won);
  if (lost > 0) {
    addFame(state, {
      popularity: NOMINEE_GAIN.popularity * lost,
      credibility: NOMINEE_GAIN.credibility * lost,
      media: NOMINEE_GAIN.media * lost
    });
  }

  const ceremony = {
    year,
    day,
    showId: show.id,
    showName: show.name,
    color,
    icon: show.icon ?? 'trophy',
    categories,
    won,
    nominated,
    gainFollowers,
    gainClout,
    seen: false
  };

  state.awards = [ceremony, ...(state.awards ?? [])].slice(0, AWARDS_KEPT);
  if (news.length) {
    state.awardsNews = [...news, ...(state.awardsNews ?? [])].slice(0, AWARDS_NEWS_KEPT);
  }
  return ceremony;
}

/// One day for the award books: the day is written into the year's book,
/// and a day that opens a new year first holds the ceremony for the year
/// that just ended, then starts a fresh book for the new one.
export function runAwards(state) {
  const day = Math.max(1, Math.round(Number(state.day) || 1));
  const year = yearOf(day);
  const book = state.yearBook && typeof state.yearBook === 'object' ? state.yearBook : null;

  let ceremony = null;
  if (book && book.year < year) ceremony = holdCeremony(state, book);

  if (!state.yearBook || state.yearBook.year !== year) {
    state.yearBook = newYearBook(state, year);
    // The day's own new followers already arrived before the books were
    // opened: the year starts from what the following was before them.
    const gained = num(state.lastReport?.gained);
    state.yearBook.followers0 = Math.max(0, num(state.followers) - gained);
  }

  writeDay(state, state.yearBook);
  return ceremony;
}

// ---- saving ----------------------------------------------------------------

function cleanChart(value) {
  const n = Math.round(Number(value) || 0);
  return n > 0 ? n : null;
}

function cleanEntries(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [id, entry] of Object.entries(raw)) {
    if (!entry || typeof entry !== 'object') continue;
    const streams = num(entry.streams);
    const bestChart = cleanChart(entry.bestChart);
    if (streams <= 0 && !bestChart) continue;
    out[id] = { streams, bestChart };
  }
  return out;
}

/// Reads the year book back from a save; a career from before the awards
/// has none and starts one on its next day.
export function cleanYearBook(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const year = Math.round(Number(raw.year) || 0);
  if (year < 2025) return null;

  const rivals = {};
  for (const [id, row] of Object.entries(raw.rivals ?? {})) {
    if (!row || typeof row !== 'object') continue;
    rivals[id] = { followers0: num(row.followers0), tracks: cleanEntries(row.tracks) };
  }

  return {
    year,
    followers0: num(raw.followers0),
    tracks: cleanEntries(raw.tracks),
    rivals
  };
}

export function copyYearBook(book) {
  if (!book || typeof book !== 'object') return null;
  const tracks = {};
  for (const [id, entry] of Object.entries(book.tracks ?? {})) tracks[id] = { ...entry };
  const rivals = {};
  for (const [id, row] of Object.entries(book.rivals ?? {})) {
    const list = {};
    for (const [tid, entry] of Object.entries(row.tracks ?? {})) list[tid] = { ...entry };
    rivals[id] = { followers0: row.followers0, tracks: list };
  }
  return { year: book.year, followers0: book.followers0, tracks, rivals };
}

/// Reads the ceremonies back from a save, newest first.
export function cleanAwards(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const year = Math.round(Number(item.year) || 0);
    if (year < 2025) continue;
    const show = awardFor(`awards|${year}`);

    const categories = [];
    for (const cat of Array.isArray(item.categories) ? item.categories : []) {
      if (!cat || typeof cat !== 'object') continue;
      const def = AWARD_CATEGORIES.find((d) => d.id === cat.id);
      if (!def) continue;
      const nominees = [];
      for (const nom of Array.isArray(cat.nominees) ? cat.nominees : []) {
        if (!nom || typeof nom !== 'object' || typeof nom.title !== 'string') continue;
        nominees.push({
          key: str(nom.key),
          ownerId: str(nom.ownerId),
          ownerName: str(nom.ownerName),
          title: nom.title,
          partnerName: str(nom.partnerName),
          mine: Boolean(nom.mine),
          streams: num(nom.streams),
          followers: num(nom.followers),
          winner: Boolean(nom.winner)
        });
      }
      if (!nominees.length) continue;
      categories.push({
        id: def.id,
        name: def.name,
        note: def.note,
        icon: def.icon,
        nominees
      });
    }

    out.push({
      year,
      day: Math.max(1, Math.round(Number(item.day) || 1)),
      showId: str(item.showId, show.id),
      showName: str(item.showName, show.name),
      color: str(item.color, '#ffc94a'),
      icon: str(item.icon, 'trophy'),
      categories,
      won: num(item.won),
      nominated: num(item.nominated),
      gainFollowers: num(item.gainFollowers),
      gainClout: num(item.gainClout),
      seen: Boolean(item.seen)
    });
  }

  return out.slice(0, AWARDS_KEPT);
}

export function copyAwards(awards) {
  if (!Array.isArray(awards)) return [];
  return awards.map((item) => ({
    ...item,
    categories: (item.categories ?? []).map((cat) => ({
      ...cat,
      nominees: (cat.nominees ?? []).map((nom) => ({ ...nom }))
    }))
  }));
}

/// Reads the award lines on the feed back from a save.
export function cleanAwardsNews(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item) => item && typeof item.text === 'string')
    .slice(0, AWARDS_NEWS_KEPT)
    .map((item) => ({
      day: Math.max(1, Math.round(Number(item.day) || 1)),
      mine: Boolean(item.mine),
      outlet: str(item.outlet, 'خبر خودت'),
      color: str(item.color, '#ffc94a'),
      kind: 'award',
      text: item.text
    }));
}
