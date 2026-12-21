// The artist pages inside the music apps: who the artist is — the player
// themselves or one of the rival artists the world is built from — and what
// the simulation actually recorded for them on the platforms: the tracks and
// releases they put out, the listeners they pull, where they chart and the
// releases of other artists they appear on. Nothing here is invented: every
// figure is read from the days and the books the game already keeps.

import { BEATS, PLATFORMS, beatById, genreById, rankFor } from './data.js';
import { coverStyle, releaseType } from './releases.js';
import { chartForBoard, industryById, labelFor } from './industry.js';
import { tracksOn } from './appdata.js';
import { fa, faShort } from '../ui/format.js';

export const PLAYER_ID = 'p';

// A cover style for the artists who never picked one of their own: the
// genre they work in decides what their art looks like.
const GENRE_COVER = {
  rap: 'night',
  trap: 'burst',
  hiphop: 'stripes',
  drill: 'grid',
  rnb: 'wave',
  boombap: 'night',
  poprap: 'burst',
  althiphop: 'grid'
};

export function coverStyleFor(genreId) {
  return GENRE_COVER[genreId] ?? 'grid';
}

/// The apps that carry an artist page: every music app — streaming, video
/// and store — and never a social feed.
export function isMusicApp(platform) {
  return Boolean(platform) && platform.kind !== 'social';
}

function hexOf(color) {
  return `#${Number(color).toString(16).padStart(6, '0')}`;
}

/// The colour a track's tile is painted in: its beat's own colour, looked
/// up by the beat the track was written on.
export function trackTint(track) {
  const beat = beatById(track?.beatId) ?? BEATS.find((b) => b.name === track?.beatName) ?? null;
  return beat ? beat.color : 0x8fc9ff;
}

/// One artist: the player, or a rival artist of the industry book with the
/// name, look, genre, label and following the world gave them.
export function artistFor(state, id) {
  const key = typeof id === 'string' && id ? id : PLAYER_ID;
  if (key === PLAYER_ID) {
    const genre = genreById(state.genre) ?? null;
    const tint = genre ? genre.color : 0xffc94a;
    return {
      id: PLAYER_ID,
      mine: true,
      name: state.name || 'بی‌نام',
      gender: state.gender === 'f' ? 'f' : 'm',
      look: state.look,
      genreId: state.genre,
      genre,
      tint,
      hex: hexOf(tint),
      followers: Math.max(0, Number(state.followers) || 0),
      fame: Math.max(0, Number(state.fame) || 0),
      rank: state.rank,
      label: null,
      entry: null
    };
  }

  const rival = (state.rivals ?? []).find((r) => r.id === key) ?? null;
  if (!rival) return null;
  const entry = industryById(key);
  const genre = genreById(rival.genre) ?? null;
  const tint = entry?.color
    ? Number.parseInt(entry.color.replace('#', ''), 16)
    : genre
      ? genre.color
      : 0xffc94a;
  return {
    id: rival.id,
    mine: false,
    name: rival.name,
    gender: rival.gender === 'f' ? 'f' : 'm',
    look: rival.look,
    genreId: rival.genre,
    genre,
    tint,
    hex: hexOf(tint),
    followers: Math.max(0, Number(rival.followers) || 0),
    fame: Math.max(0, Number(rival.fame) || 0),
    rank: rankFor(rival.fame),
    label: labelFor(rival),
    entry: entry ?? null
  };
}

/// The artist's tracks on one platform, the most played first. A rival's
/// tracks live in their own record; the player's in the career.
export function artistTracks(state, id, appId) {
  const key = typeof id === 'string' && id ? id : PLAYER_ID;
  if (key === PLAYER_ID) {
    return tracksOn(state, appId).map((track, index) => ({
      key: `p:${track.id}`,
      trackId: track.id,
      rivalId: null,
      mine: true,
      owner: PLAYER_ID,
      track,
      title: track.title,
      streams: Math.max(0, Number(track.streams) || 0),
      releasedDay: track.releasedDay ?? null,
      tint: trackTint(track),
      rank: index + 1
    }));
  }

  const rival = (state.rivals ?? []).find((r) => r.id === key) ?? null;
  if (!rival) return [];
  return (rival.tracks ?? [])
    .filter((track) => (track.platforms ?? []).includes(appId))
    .slice()
    .sort(
      (a, b) =>
        (Number(b.streams) || 0) - (Number(a.streams) || 0) ||
        (Number(a.id) || 0) - (Number(b.id) || 0)
    )
    .map((track, index) => ({
      key: `${rival.id}:${track.id}`,
      trackId: track.id,
      rivalId: rival.id,
      mine: false,
      owner: rival.id,
      track,
      title: track.title,
      streams: Math.max(0, Number(track.streams) || 0),
      releasedDay: track.releasedDay ?? null,
      tint: trackTint(track),
      rank: index + 1
    }));
}

/// The artist's releases on one platform, the most streamed first. The
/// player's releases are the albums, EPs and singles they put out; a rival
/// puts every track out as a single of its own.
export function artistReleases(state, id, appId) {
  const key = typeof id === 'string' && id ? id : PLAYER_ID;
  const out = [];

  if (key === PLAYER_ID) {
    for (const project of state.albums ?? []) {
      if (project.state !== 'released') continue;
      const tracks = state.projectTracks(project).filter((t) => (t.platforms ?? []).includes(appId));
      if (!tracks.length) continue;
      const streams = tracks.reduce((sum, t) => sum + Math.max(0, Number(t.streams) || 0), 0);
      const kind = releaseType(project.type);
      out.push({
        key: `project:${project.id}`,
        kind: 'project',
        id: project.id,
        rivalId: null,
        trackId: null,
        mine: true,
        owner: PLAYER_ID,
        title: project.name,
        typeName: kind.name,
        color: coverStyle(project.cover).color,
        streams,
        releasedDay: project.releasedDay ?? null
      });
    }
  } else {
    const rival = (state.rivals ?? []).find((r) => r.id === key) ?? null;
    if (!rival) return [];
    for (const track of rival.tracks ?? []) {
      if (!(track.platforms ?? []).includes(appId)) continue;
      out.push({
        key: `${rival.id}:${track.id}`,
        kind: 'track',
        id: null,
        rivalId: rival.id,
        trackId: track.id,
        mine: false,
        owner: rival.id,
        title: track.title,
        typeName: 'سینگل',
        color: trackTint(track),
        streams: Math.max(0, Number(track.streams) || 0),
        releasedDay: track.releasedDay ?? null
      });
    }
  }

  return out.sort(
    (a, b) =>
      b.streams - a.streams || (Number(b.releasedDay) || 0) - (Number(a.releasedDay) || 0)
  );
}

/// The artist's monthly listeners: what the streaming platforms keep for
/// the player, and for a rival the same half of the daily plays over the
/// days the world kept for their tracks.
export function artistMonthlyListeners(state, id) {
  const key = typeof id === 'string' && id ? id : PLAYER_ID;
  if (key === PLAYER_ID) {
    let total = 0;
    for (const platform of PLATFORMS) {
      if (!(platform.metrics ?? []).includes('listeners')) continue;
      total += Math.max(0, Number(state.statsFor(platform.id).listeners) || 0);
    }
    return Math.round(total);
  }

  const rival = (state.rivals ?? []).find((r) => r.id === key) ?? null;
  if (!rival) return 0;
  const byDay = new Map();
  for (const track of rival.tracks ?? []) {
    for (const entry of track.days ?? []) {
      const day = Math.round(Number(entry?.day) || 0);
      if (day <= 0) continue;
      byDay.set(day, (byDay.get(day) ?? 0) + Math.max(0, Number(entry?.streams) || 0));
    }
  }
  if (!byDay.size) return 0;
  const days = [...byDay.entries()].sort((a, b) => b[0] - a[0]).slice(0, 7);
  const total = days.reduce((sum, [, streams]) => sum + streams, 0);
  return Math.round((total / days.length) * 15);
}

/// Where the artist stands on the charts today: the best place they hold on
/// every board — the tracks boards, the genre boards, the rising artists and
/// the albums — for the player or for a rival.
export function artistRanks(state, id) {
  const charts = state.charts;
  if (!charts) return [];
  const key = typeof id === 'string' && id ? id : PLAYER_ID;
  const mine = key === PLAYER_ID;
  const artistKey = mine ? 'artist:p' : `artist:${key}`;
  const prefix = mine ? 'p:' : `${key}:`;
  const best = new Map();
  const push = (group, boardId, boardName, entry, genre = null) => {
    const row = {
      board: boardId,
      boardName,
      genre,
      key: entry.key,
      title: entry.title,
      rank: entry.rank,
      move: entry.move ?? null,
      week: entry.week ?? 0
    };
    const at = best.get(group);
    if (!at || row.rank < at.rank) best.set(group, row);
  };

  const boards = [
    ['top', chartForBoard('top').name],
    ['trending', chartForBoard('trending').name],
    ['viral', chartForBoard('viral').name],
    ['rising', chartForBoard('rising').name]
  ];
  for (const [boardId, boardName] of boards) {
    for (const entry of charts[boardId] ?? []) {
      if (entry.key !== artistKey && !entry.key.startsWith(prefix)) continue;
      push(boardId, boardId, boardName, entry);
    }
  }

  for (const [genreId, board] of Object.entries(charts.genres ?? {})) {
    const genre = genreById(genreId);
    if (!genre) continue;
    for (const entry of board ?? []) {
      if (!entry.key.startsWith(prefix)) continue;
      push(`genres:${genreId}`, 'genres', `چارت ${genre.name}`, entry, genreId);
    }
  }

  if (mine) {
    for (const entry of charts.albums ?? []) {
      if (!entry.key.startsWith('project:')) continue;
      push('albums', 'albums', chartForBoard('albums').name, entry);
    }
  }

  return [...best.values()].sort((a, b) => a.rank - b.rank);
}

/// The releases of other artists the artist appears on: the player's
/// releases where this rival was booked as the featured artist, and the
/// collab tracks the other rivals put out with them on it.
export function artistAppearsOn(state, id, appId) {
  const key = typeof id === 'string' && id ? id : PLAYER_ID;
  if (key === PLAYER_ID) return [];
  const out = [];

  for (const track of state.releasedTracks ?? []) {
    if (track.featureId !== key) continue;
    if (!(track.platforms ?? []).includes(appId)) continue;
    out.push({
      key: `p:${track.id}`,
      owner: PLAYER_ID,
      rivalId: null,
      trackId: track.id,
      artistName: state.name || 'تو',
      title: track.title,
      streams: Math.max(0, Number(track.streams) || 0),
      releasedDay: track.releasedDay ?? null,
      tint: trackTint(track)
    });
  }

  for (const other of state.rivals ?? []) {
    if (other.id === key) continue;
    for (const track of other.tracks ?? []) {
      if (track.with !== key) continue;
      if (!(track.platforms ?? []).includes(appId)) continue;
      out.push({
        key: `${other.id}:${track.id}`,
        owner: other.id,
        rivalId: other.id,
        trackId: track.id,
        artistName: other.name,
        title: track.title,
        streams: Math.max(0, Number(track.streams) || 0),
        releasedDay: track.releasedDay ?? null,
        tint: trackTint(track)
      });
    }
  }

  return out.sort((a, b) => b.streams - a.streams);
}

/// Whether the artist's page is followed, kept with the career so it is
/// still there when the game is opened again.
export function artistFollowed(state, id) {
  return Boolean(state.follows?.[id]);
}

export function toggleArtistFollow(state, id) {
  const artist = artistFor(state, id);
  if (!artist) return null;
  state.follows = state.follows ?? {};
  const next = !state.follows[artist.id];
  if (next) state.follows[artist.id] = true;
  else delete state.follows[artist.id];
  state.save?.();
  return next;
}

/// The cover the banner is painted with: the player's best running release
/// where there is one, and the genre's own art otherwise.
export function artistCover(state, artist) {
  if (artist.mine) {
    let best = null;
    let bestStreams = -1;
    for (const project of state.albums ?? []) {
      if (project.state !== 'released') continue;
      const streams = state.projectTracks(project).reduce(
        (sum, t) => sum + Math.max(0, Number(t.streams) || 0),
        0
      );
      if (streams > bestStreams) {
        best = project;
        bestStreams = streams;
      }
    }
    if (best) return { style: best.cover, name: best.name };
  }
  return { style: coverStyleFor(artist.genreId), name: artist.name };
}

/// The artist's story and the facts about them: the industry book's own
/// words for a rival, and the career's real numbers for the player.
export function artistAbout(state, artist) {
  const genre = artist.genre ?? null;
  if (artist.mine) {
    const tracks = (state.releasedTracks ?? []).length;
    const releases = (state.albums ?? []).filter((a) => a.state === 'released').length;
    return {
      bio: `«${artist.name}» ${genre ? genre.name : 'موسیقی'} می‌سازد؛ تا امروز ${fa(tracks)} ترک منتشرشده و ${fa(releases)} انتشار دارد و در رتبه‌ی «${artist.rank}» ایستاده.`,
      lines: [
        { name: 'ژانر', value: genre ? genre.name : '—' },
        { name: 'طرفدار', value: faShort(artist.followers) },
        { name: 'شهرت', value: faShort(artist.fame) },
        { name: 'رتبه', value: artist.rank },
        { name: 'ترک منتشرشده', value: fa(tracks) },
        { name: 'انتشار', value: fa(releases) }
      ]
    };
  }

  const entry = artist.entry ?? null;
  const lines = [];
  if (entry?.role) lines.push({ name: 'نقش', value: entry.role });
  if (entry?.style) lines.push({ name: 'سبک', value: entry.style });
  if (artist.label?.name) lines.push({ name: 'لیبل', value: artist.label.name });
  if (genre) lines.push({ name: 'ژانر', value: genre.name });
  lines.push({ name: 'طرفدار', value: faShort(artist.followers) });
  lines.push({ name: 'شهرت', value: faShort(artist.fame) });
  lines.push({ name: 'رتبه', value: artist.rank });
  if (entry?.experience) lines.push({ name: 'سابقه', value: `${fa(entry.experience)} سال` });
  return { bio: entry?.profile ?? '', lines };
}
