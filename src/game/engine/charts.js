// Music Charts Engine: where a release lands on the chart the day it comes
// out, and where every track stands this week.
//
// The boards are built from what was actually played in the last few days —
// never from the pile of streams a track gathered in its whole life. A track
// that was huge months ago and is quiet now falls off; a fresh one with a
// fast rise climbs. Every entry is a track, an artist or a release of the
// player or of the rival artists, and each board remembers the day before,
// so a climb or a fall can be read against it.

import { GENRES } from '../data.js';
import { CHART_SIZE, releaseType } from '../releases.js';
import { faShort } from '../../ui/format.js';
import { trackGenre } from './performance.js';

// The days a board counts, the days a trend compares, and how many entries
// each board holds.
export const CHART_WINDOW = 7;
export const TREND_WINDOW = 3;
export const TOP_LIMIT = 100;
export const TRENDING_LIMIT = 30;
export const VIRAL_LIMIT = 20;
export const GENRE_LIMIT = 10;
export const RISING_LIMIT = 10;
export const ALBUM_LIMIT = 20;

// A track needs this many plays in the last three days before it can trend,
// a viral moment counts for this many days, and an artist needs this much of
// a week behind them before they can be called rising.
export const RISE_MIN = 20;
export const VIRAL_DAYS = 14;
export const ARTIST_MIN = 40;

/// The score a release earns and the chart position it buys on its release
/// day. A kind of release that does not chart, or one that scores too low,
/// stays off it.
export function chartFor({ quality, hype, fame, followers, kind }) {
  const score =
    quality * 0.45 +
    hype * 0.35 +
    Math.min(100, fame / 3 + followers / 40) * 0.2 +
    kind.chartBonus;

  if (!kind.chart || score < 30) return { score, chart: null };

  const chart = Math.max(
    1,
    Math.min(CHART_SIZE, Math.round(CHART_SIZE - ((score - 30) * (CHART_SIZE - 1)) / 70))
  );

  return { score, chart };
}

// ---- the boards ---------------------------------------------------------

function sumStreams(track, day, from, to) {
  let sum = 0;
  for (const entry of track.days ?? []) {
    const age = day - (Number(entry?.day) || 0);
    if (age < from || age >= to) continue;
    sum += Math.max(0, Number(entry?.streams) || 0);
  }
  return sum;
}

function allTracks(state) {
  const rows = [];

  for (const track of state.tracks ?? []) {
    // A track kept for a release has not been heard yet, so it has nothing
    // to rank.
    if (track.state === 'ready') continue;
    rows.push({ key: `p:${track.id}`, owner: 'p', artist: state.name || 'تو', mine: true, track });
  }

  for (const rival of state.rivals ?? []) {
    for (const track of rival.tracks ?? []) {
      rows.push({
        key: `${rival.id}:${track.id}`,
        owner: rival.id,
        artist: rival.name,
        mine: false,
        track
      });
    }
  }

  return rows;
}

function rankBoard(list, previous, limit, make) {
  const before = new Map();
  for (const entry of previous ?? []) before.set(entry.key, entry.rank);

  return list.slice(0, limit).map((item, index) => {
    const entry = make(item);
    entry.rank = index + 1;
    const was = before.get(entry.key);
    entry.move = was === undefined ? null : was - entry.rank;
    return entry;
  });
}

/// Builds every board for the day: Top 100 tracks, the trending tracks, the
/// viral chart, one chart per genre, the artists on the way up and the most
/// streamed albums.
export function buildCharts(state) {
  const day = state.day;
  const previous = state.charts && state.charts.day === day - 1 ? state.charts : null;

  const rows = allTracks(state).map((row) => ({
    ...row,
    genre: trackGenre(row.track),
    week: sumStreams(row.track, day, 0, CHART_WINDOW),
    recent: sumStreams(row.track, day, 0, TREND_WINDOW),
    before: sumStreams(row.track, day, TREND_WINDOW, TREND_WINDOW * 2)
  }));

  const trackEntry = (row) => ({
    key: row.key,
    title: row.track.title,
    sub: row.mine ? 'تو' : row.artist,
    mine: row.mine,
    genre: row.genre,
    week: row.week
  });

  const top = rankBoard(
    rows.filter((r) => r.week > 0).sort((a, b) => b.week - a.week),
    previous?.top,
    TOP_LIMIT,
    trackEntry
  );

  const trending = rankBoard(
    rows
      .filter((r) => r.recent >= RISE_MIN && r.recent > r.before)
      .sort((a, b) => b.recent - b.before - (a.recent - a.before) || b.recent - a.recent),
    previous?.trending,
    TRENDING_LIMIT,
    trackEntry
  );

  const viral = rankBoard(
    rows
      .filter(
        (r) =>
          r.week > 0 &&
          (r.track.viral ?? []).some((event) => day - (Number(event?.day) || 0) <= VIRAL_DAYS)
      )
      .sort((a, b) => b.recent - a.recent || b.week - a.week),
    previous?.viral,
    VIRAL_LIMIT,
    trackEntry
  );

  const genres = {};
  for (const genre of GENRES) {
    genres[genre.id] = rankBoard(
      rows.filter((r) => r.genre === genre.id && r.week > 0).sort((a, b) => b.week - a.week),
      previous?.genres?.[genre.id],
      GENRE_LIMIT,
      trackEntry
    );
  }

  // Rising artists: the ones whose week is going up.
  const acts = [
    {
      key: 'artist:p',
      owner: 'p',
      name: state.name || 'تو',
      mine: true,
      followers: state.followers
    }
  ];
  for (const rival of state.rivals ?? []) {
    acts.push({
      key: `artist:${rival.id}`,
      owner: rival.id,
      name: rival.name,
      mine: false,
      followers: rival.followers
    });
  }

  const risingRows = acts
    .map((act) => {
      let week = 0;
      let recent = 0;
      let before = 0;
      for (const row of rows) {
        if (row.owner !== act.owner) continue;
        week += row.week;
        recent += row.recent;
        before += row.before;
      }
      return { ...act, week, recent, before };
    })
    .filter((act) => act.week >= ARTIST_MIN && act.recent > act.before)
    .sort((a, b) => b.recent - b.before - (a.recent - a.before) || b.week - a.week);

  const rising = rankBoard(risingRows, previous?.rising, RISING_LIMIT, (act) => ({
    key: act.key,
    title: act.name,
    sub: `${faShort(act.followers)} طرفدار`,
    mine: act.mine,
    genre: null,
    week: act.week
  }));

  // Most streamed albums: the artist's released projects, counted by what
  // their tracks did this week.
  const albumRows = [];
  for (const project of state.albums ?? []) {
    if (project.state !== 'released') continue;
    let week = 0;
    for (const id of project.trackIds ?? []) {
      const row = rows.find((r) => r.mine && r.track.id === id);
      if (row) week += row.week;
    }
    if (week <= 0) continue;
    albumRows.push({ project, week });
  }
  albumRows.sort((a, b) => b.week - a.week);

  const albums = rankBoard(albumRows, previous?.albums, ALBUM_LIMIT, (item) => ({
    key: `project:${item.project.id}`,
    title: item.project.name,
    sub: releaseType(item.project.type).name,
    mine: true,
    genre: null,
    week: item.week
  }));

  return { day, first: previous === null, top, trending, viral, genres, rising, albums };
}

export function copyCharts(charts) {
  if (!charts) return null;
  const copy = (board) => (board ?? []).map((entry) => ({ ...entry }));

  const genres = {};
  for (const [id, board] of Object.entries(charts.genres ?? {})) genres[id] = copy(board);

  return {
    day: charts.day,
    first: Boolean(charts.first),
    top: copy(charts.top),
    trending: copy(charts.trending),
    viral: copy(charts.viral),
    genres,
    rising: copy(charts.rising),
    albums: copy(charts.albums)
  };
}

/// Reads the boards back from a save; an older save has none until the first
/// day of the new charts is played.
export function cleanCharts(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const list = (value) => {
    if (!Array.isArray(value)) return [];
    const out = [];
    for (const entry of value) {
      if (!entry || typeof entry !== 'object' || typeof entry.key !== 'string') continue;
      out.push({
        key: entry.key,
        title: typeof entry.title === 'string' ? entry.title : '',
        sub: typeof entry.sub === 'string' ? entry.sub : '',
        mine: Boolean(entry.mine),
        genre: typeof entry.genre === 'string' ? entry.genre : null,
        week: Math.max(0, Math.round(Number(entry.week) || 0)),
        rank: Math.max(1, Math.round(Number(entry.rank) || 1)),
        move: Number.isFinite(entry.move) ? Math.round(entry.move) : null
      });
    }
    return out;
  };

  const genres = {};
  if (raw.genres && typeof raw.genres === 'object') {
    for (const [id, board] of Object.entries(raw.genres)) genres[id] = list(board);
  }

  return {
    day: Math.max(1, Math.round(Number(raw.day) || 1)),
    first: Boolean(raw.first),
    top: list(raw.top),
    trending: list(raw.trending),
    viral: list(raw.viral),
    genres,
    rising: list(raw.rising),
    albums: list(raw.albums)
  };
}
