// The music platform's discovery page and its playlists: playlist
// collections, featured playlists, genre playlists, the artists on top, the
// tracks trending today and the artists the platform suggests. Every playlist
// is gathered from the tracks the player and the rival artists actually put
// out on the platform, and every artist card from the artist book — nothing
// here is invented.

import { GENRES, genreById, platformById } from './data.js';
import { trackGenre } from './engine/performance.js';
import { PLAYER_ID, artistFollowed, artistFor, trackTint } from './artistdata.js';

const LIST_LIMIT = 12;
const VIRAL_DAYS = 14;
const NEWCOMER_FOLLOWERS = 500;
const TOP_ARTISTS = 4;
const SUGGESTED = 4;
const TRENDING = 5;

const KIND_NAMES = {
  collection: 'مجموعه',
  featured: 'ویژه',
  genre: 'ژانری'
};

function sumDays(track, day, from, to) {
  let sum = 0;
  for (const entry of track.days ?? []) {
    const age = day - (Number(entry?.day) || 0);
    if (age < from || age >= to) continue;
    sum += Math.max(0, Number(entry?.streams) || 0);
  }
  return sum;
}

/// Every track out on one platform — the player's released tracks and the
/// rival artists' tracks — each with what the platform keeps for it: its
/// plays, the week behind it, the last three days against the three before,
/// the day it came out, its genre and the colour of its cover.
export function platformTracks(state, appId) {
  const day = Math.max(1, Number(state.day) || 1);
  const out = [];
  const add = (track, artistId, artistName, mine, artistGenre) => {
    if (!(track.platforms ?? []).includes(appId)) return;
    const recent = sumDays(track, day, 0, 3);
    const before = sumDays(track, day, 3, 6);
    // The genre a track belongs to is the one its artist makes — what they
    // picked for it, or the genre of the beat it was written on.
    const picked = mine && genreById(track.genre) ? track.genre : null;
    const genre = picked ?? (genreById(artistGenre) ? artistGenre : trackGenre(track));
    out.push({
      key: mine ? `p:${track.id}` : `${artistId}:${track.id}`,
      trackId: track.id,
      rivalId: mine ? null : artistId,
      mine,
      artistId,
      artistName,
      title: track.title,
      streams: Math.max(0, Number(track.streams) || 0),
      week: sumDays(track, day, 0, 7),
      recent,
      before,
      rise: recent - before,
      releasedDay: Math.max(1, Number(track.releasedDay) || 1),
      genre,
      tint: trackTint(track),
      viral: (track.viral ?? []).slice(),
      collab: mine ? Boolean(track.featureId) : Boolean(track.with)
    });
  };
  for (const track of state.releasedTracks ?? []) {
    add(track, PLAYER_ID, state.name || 'تو', true, state.genre);
  }
  for (const rival of state.rivals ?? []) {
    for (const track of rival.tracks ?? []) add(track, rival.id, rival.name, false, rival.genre);
  }
  return out;
}

const byWeek = (list) =>
  list.slice().sort((a, b) => b.week - a.week || b.recent - a.recent || b.streams - a.streams);
const byHot = (list) =>
  list.slice().sort((a, b) => b.recent - a.recent || b.week - a.week || b.streams - a.streams);
const byStreams = (list) => list.slice().sort((a, b) => b.streams - a.streams);
const byFresh = (list) =>
  list.slice().sort((a, b) => b.releasedDay - a.releasedDay || b.streams - a.streams);

/// Every artist of the world — the player and the rivals — with what their
/// tracks out on the platform did this week and who follows them.
function artistRows(state, rows) {
  const totals = new Map();
  for (const row of rows) {
    const at = totals.get(row.artistId) ?? { week: 0, recent: 0, before: 0, streams: 0, tracks: 0 };
    at.week += row.week;
    at.recent += row.recent;
    at.before += row.before;
    at.streams += row.streams;
    at.tracks += 1;
    totals.set(row.artistId, at);
  }
  const acts = [];
  const ids = [...(state.rivals ?? []).map((r) => r.id), PLAYER_ID];
  for (const id of ids) {
    const artist = artistFor(state, id);
    if (!artist) continue;
    const at = totals.get(id) ?? { week: 0, recent: 0, before: 0, streams: 0, tracks: 0 };
    acts.push({
      id: artist.id,
      name: artist.name,
      gender: artist.gender,
      look: artist.look,
      tint: artist.tint,
      hex: artist.hex,
      followers: artist.followers,
      genreId: artist.genreId,
      genreName: artist.genre?.tag ?? artist.genre?.name ?? 'بدون ژانر',
      rank: artist.rank,
      mine: artist.mine,
      followed: artistFollowed(state, artist.id),
      week: at.week,
      recent: at.recent,
      before: at.before,
      streams: at.streams,
      tracks: at.tracks
    });
  }
  return acts;
}

function makePlaylist(def, rows) {
  const list = rows.slice(0, LIST_LIMIT);
  return {
    id: def.id,
    name: def.name,
    note: def.note,
    kind: def.kind,
    kindName: KIND_NAMES[def.kind] ?? 'پلی‌لیست',
    color: def.color,
    art: def.art,
    tracks: list,
    count: list.length,
    streams: list.reduce((sum, t) => sum + t.streams, 0),
    week: list.reduce((sum, t) => sum + t.week, 0)
  };
}

/// The whole discovery page of one music platform: its playlist
/// collections, its featured and genre playlists, the artists on top, the
/// tracks trending today and the artists it suggests.
export function discoverFor(state, appId) {
  const wanted = platformById(appId);
  const app = wanted && wanted.kind !== 'social' ? wanted : platformById('spotify');
  const day = Math.max(1, Number(state.day) || 1);
  const rows = platformTracks(state, app.id);
  const mine = rows.filter((r) => r.mine);
  const viral = rows.filter((r) => (r.viral ?? []).some((e) => day - (Number(e?.day) || 1) <= VIRAL_DAYS));
  const fresh = rows.filter((r) => day - r.releasedDay >= 0 && day - r.releasedDay <= VIRAL_DAYS);
  const hot = byHot(rows);
  const week = byWeek(rows);
  const hasWeek = week.some((r) => r.week > 0);
  const collab = rows.filter((r) => r.collab);
  const acts = artistRows(state, rows);
  const playerGenre = genreById(state.genre) ?? GENRES[0];
  const genreTracks = rows.filter((r) => r.genre === playerGenre.id);

  // The artists on top: what each one's tracks pulled on the platform this
  // week, and their following where the week is quiet.
  const topArtists = acts
    .slice()
    .sort((a, b) => b.week - a.week || b.followers - a.followers || b.streams - a.streams)
    .slice(0, TOP_ARTISTS);
  const topIds = new Set(topArtists.map((a) => a.id));

  // The artists suggested: the ones the player does not follow yet, the
  // player's own genre first, then the rest by their week and following.
  const suggested = acts
    .filter((a) => !a.mine && !a.followed)
    .sort((a, b) => {
      const same = (x) => (x.genreId === playerGenre.id ? 1 : 0);
      return same(b) - same(a) || b.week - a.week || b.followers - a.followers;
    })
    .slice(0, SUGGESTED);

  // What each featured shelf gathers, from what the platform's tracks did.
  const starTracks = rows
    .filter((r) => topIds.has(r.artistId))
    .sort((a, b) => b.releasedDay - a.releasedDay || b.week - a.week || b.streams - a.streams);
  const newcomerTracks = rows
    .filter((r) => (acts.find((a) => a.id === r.artistId)?.followers ?? 0) < NEWCOMER_FOLLOWERS)
    .sort((a, b) => b.streams - a.streams);

  const collections = [
    makePlaylist(
      {
        id: 'col:you',
        name: 'مجموعه‌ی تو',
        note: 'همه‌ی ترک‌هات اینجا',
        kind: 'collection',
        color: app.color,
        art: { style: 'stack', icon: 'heart' }
      },
      byStreams(mine)
    ),
    makePlaylist(
      {
        id: 'col:chart',
        name: 'چارت این هفته',
        note: 'پرشنیده‌های همین هفته',
        kind: 'collection',
        color: 0xffc94a,
        art: { style: 'burst', icon: 'trending-up' }
      },
      hasWeek ? week : byStreams(rows)
    ),
    makePlaylist(
      {
        id: 'col:fresh',
        name: 'تازه اومده‌ها',
        note: 'ترک‌های دو هفته‌ی اخیر',
        kind: 'collection',
        color: 0x4fe3ff,
        art: { style: 'grid', icon: 'sparkles' }
      },
      byFresh(fresh.length ? fresh : rows)
    ),
    makePlaylist(
      {
        id: 'col:fire',
        name: 'آتیش‌گرفته‌ها',
        note: 'ترک‌هایی که داغ شدن',
        kind: 'collection',
        color: 0xff9a4d,
        art: { style: 'waves', icon: 'flame' }
      },
      viral.length ? byHot(viral) : hot
    )
  ];

  const featured = [
    makePlaylist(
      {
        id: 'feat:week',
        name: 'ویژه‌ی هفته',
        note: 'دست‌چین پرشنیده‌های هفته',
        kind: 'featured',
        color: 0xff4d8d,
        art: { style: 'burst', icon: 'star' }
      },
      week
    ),
    makePlaylist(
      {
        id: 'feat:genre',
        name: 'هم‌قد و قواره‌ی تو',
        note: `ترک‌های ${playerGenre.tag}`,
        kind: 'featured',
        color: playerGenre.color,
        art: { style: 'disc', icon: 'disc' }
      },
      byWeek(genreTracks.length ? genreTracks : rows)
    ),
    makePlaylist(
      {
        id: 'feat:collab',
        name: 'دوتایی‌ها',
        note: 'همکاری‌های دو نفره',
        kind: 'featured',
        color: 0x9b6bff,
        art: { style: 'stack', icon: 'users' }
      },
      byWeek(collab)
    ),
    makePlaylist(
      {
        id: 'feat:new',
        name: 'تازه‌نفس‌ها',
        note: 'ترک‌های هنرمندهای تازه‌کار',
        kind: 'featured',
        color: 0x4fdc8b,
        art: { style: 'grid', icon: 'zap' }
      },
      byStreams(newcomerTracks.length ? newcomerTracks : rows)
    ),
    makePlaylist(
      {
        id: 'feat:stars',
        name: 'کارهای تازه‌ی ستاره‌ها',
        note: 'ترک تازه‌ی هنرمندهای برتر',
        kind: 'featured',
        color: app.color,
        art: { style: 'rings', icon: 'crown' }
      },
      starTracks.length ? starTracks : week
    ),
    makePlaylist(
      {
        id: 'feat:viral',
        name: 'ویروسی‌ها',
        note: 'ترک‌هایی که ویروسی شدن',
        kind: 'featured',
        color: 0xff9a4d,
        art: { style: 'waves', icon: 'megaphone' }
      },
      viral.length ? byHot(viral) : hot
    )
  ];

  const coverStyles = ['disc', 'waves', 'rings', 'burst', 'grid', 'stack', 'burst', 'rings'];
  // The genre playlists: every genre that has music out on the platform,
  // each gathered from its own tracks and the most played first.
  const genres = [];
  GENRES.forEach((genre, i) => {
    const tracks = byWeek(rows.filter((r) => r.genre === genre.id));
    if (!tracks.length) return;
    genres.push(
      makePlaylist(
        {
          id: `genre:${genre.id}`,
          name: genre.tag,
          note: `پرشنیده‌ترین ترک‌های ${genre.tag}`,
          kind: 'genre',
          color: genre.color,
          art: { style: coverStyles[i % coverStyles.length], icon: genre.icon }
        },
        tracks
      )
    );
  });

  // The tracks trending today: the ones rising over the three days before,
  // the week where the last days are quiet yet, and the most played where
  // the world has only just started.
  let trendList = hot;
  if (!(trendList[0]?.recent > 0)) trendList = hasWeek ? week : byStreams(rows);
  const trending = trendList.slice(0, TRENDING);

  return {
    app,
    rows,
    empty: rows.length === 0,
    collections,
    featured,
    genres,
    topArtists,
    trending,
    suggested
  };
}

/// One playlist of the platform by its id, or null when it is not there.
export function playlistFor(state, appId, playlistId) {
  if (typeof playlistId !== 'string' || !playlistId) return null;
  const data = discoverFor(state, appId);
  const all = [...data.collections, ...data.featured, ...data.genres];
  return all.find((p) => p.id === playlistId) ?? null;
}
