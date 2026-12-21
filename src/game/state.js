// The whole career, in one object. Screens read it and call into it; nothing
// else holds a number the player cares about.

import { BEATS, beatById, genreById, platformById, PLATFORMS, rankFor } from './data.js';
import { defaultLook, fitLook } from './creator.js';
import { SONGWRITERS, featuredById } from './industry.js';
import {
  CHART_SIZE,
  COVER_STYLES,
  PROMO_HYPE,
  RELEASE_TYPES,
  TEASER_HYPE,
  coverStyle,
  releaseType,
  trackLength,
  versionName,
  nextVersion
} from './releases.js';
import { writeSlot } from './saves.js';
import {
  beatOfferById,
  beatOffers,
  bestTakeIndex,
  DELAYS,
  defaultExtras,
  defaultFx,
  ENGINEERS,
  featureBoost,
  featureById,
  featureCost,
  lyricsOf,
  masteringById,
  MAX_TAKES,
  mixPresetById,
  MOODS,
  producerById,
  REVERBS,
  rollTake,
  scoreTrack,
  studioById,
  TEMPOS,
  TOPICS,
  TRACK_EXTRAS
} from './engine/production.js';
import { runDay } from './engine/day.js';
import { advanceVideos, cleanVideo, startVideo } from './engine/video.js';
import { playShow as runTourShow } from './engine/tour.js';
import { guestArtists, remixKind, remixResult } from './engine/remix.js';
import {
  cleanLimited,
  cleanSale,
  orderMerch as runMerchOrder,
  startLimited as runMerchLimited,
  startSale as runMerchSale
} from './engine/merch.js';
import { chartRanks, cleanTotals, summarizeWeek } from './engine/week.js';
import { buildCharts, chartFor, cleanCharts, copyCharts } from './engine/charts.js';
import {
  cleanAwards,
  cleanAwardsNews,
  cleanYearBook,
  copyAwards,
  copyYearBook,
  runAwards
} from './engine/awards.js';
import { INITIAL_REACH, cleanRead } from './engine/discovery.js';
import { cleanViral } from './engine/viral.js';
import {
  addFame,
  cleanMeters,
  emptyMeters,
  fameFrom,
  fameFromRelease,
  metersFromFame
} from './engine/fame.js';
import { cleanDays, copyDays, guessStage, STAGES, trackGenre } from './engine/performance.js';
import { AD_COST, AD_DAYS, AD_HYPE, AD_MEDIA, AD_REACH } from './engine/ads.js';
import { openFactor } from './engine/market.js';
import { cleanRivals, copyRivals, createRivals, rivalsDay } from './engine/competitors.js';
import {
  addClout,
  BATTLE_LIMIT,
  battleFor,
  cloutOf,
  POST_LIMIT,
  postFor
} from './engine/social.js';

// The ids the platforms had before the full set arrived: an older save
// still speaks in these, so everything is read under the new names.
const OLD_IDS = { streamly: 'spotify', vibetube: 'youtube', cloudview: 'soundcloud' };
const OLD_OF = { spotify: 'streamly', youtube: 'vibetube', soundcloud: 'cloudview' };
const newId = (id) => OLD_IDS[id] ?? id;

function titleFromBars(bars) {
  const first = bars[0]?.t ?? 'ترک بی‌نام';
  return first.length > 18 ? `${first.slice(0, 18)}…` : first;
}

function copyTrack(track) {
  return {
    ...track,
    bars: [...(track.bars ?? [])],
    platforms: [...(track.platforms ?? [])],
    days: copyDays(track.days),
    recent: track.recent ? { ...track.recent } : null,
    viral: (track.viral ?? []).map((event) => ({ ...event })),
    video: track.video ? { ...track.video } : null,
    factors: track.factors ? { ...track.factors } : null,
    draft: copyDraft(track.draft),
    versions: Array.isArray(track.versions) ? [...track.versions] : [],
    remixOf: typeof track.remixOf === 'number' ? track.remixOf : null
  };
}

function copySection(section) {
  return section && typeof section === 'object' ? { ...section } : null;
}

// A draft copied out on its own: nothing done after saving can change a
// track already kept in Songs.
function copyDraft(draft) {
  if (!draft || typeof draft !== 'object') return null;
  return {
    ...draft,
    songwriters: [...(draft.songwriters ?? ['self'])],
    bars: (draft.bars ?? []).map((bar) => ({ ...bar })),
    takes: (draft.takes ?? []).map((take) => ({ ...take })),
    extras: { ...defaultExtras(), ...(draft.extras ?? {}) },
    fx: { ...defaultFx(), ...(draft.fx ?? {}) },
    hook: copySection(draft.hook),
    intro: copySection(draft.intro),
    bridge: copySection(draft.bridge),
    outro: copySection(draft.outro),
    result: copySection(draft.result)
  };
}

// What a fresh draft starts as, before anything is chosen on it.
function blankDraft() {
  return {
    serial: 0,
    stage: 'setup',
    title: '',
    coverArt: null,
    explicit: false,
    songwriters: ['self'],
    genre: null,
    moodId: null,
    topicId: null,
    tempoId: null,
    bpm: 0,
    beatKey: null,
    beatId: null,
    producerId: null,
    exclusive: false,
    beatQuality: 0,
    beatPaid: 0,
    bars: [],
    hook: null,
    intro: null,
    bridge: null,
    outro: null,
    studioId: null,
    takes: [],
    takePick: null,
    takeManual: false,
    extras: defaultExtras(),
    fx: defaultFx(),
    featureId: null,
    featurePaid: 0,
    engineerId: null,
    masteringEngineerId: null,
    mixPreset: null,
    result: null
  };
}

// The screen each stage of production is saved from, and the four states
// an unreleased track kept in Songs can stand in.
const DRAFT_STAGES = ['setup', 'credits', 'idea', 'beat', 'write', 'record', 'elements', 'mix', 'result'];
const DRAFT_SCENES = {
  setup: 'TrackSetup',
  credits: 'Credits',
  idea: 'TrackSetup',
  beat: 'BeatPick',
  write: 'Write',
  record: 'Record',
  elements: 'Elements',
  mix: 'Mix',
  result: 'Result'
};
const TRACK_STATUSES = ['draft', 'in_progress', 'completed', 'ready'];
const cleanStatus = (status) => (TRACK_STATUSES.includes(status) ? status : 'ready');

// Where a track saved while it is being made stands: no beat picked yet is
// a draft, a beat with a step still missing is in progress, and every
// production step — the room, the takes, the mix and the master — in place
// is completed.
function statusForDraft(draft) {
  if (!draft?.beatKey) return 'draft';
  if (draft.studioId && draft.takes?.length && draft.engineerId && draft.masteringEngineerId) {
    return 'completed';
  }
  return 'in_progress';
}

// A stored draft read back, with anything the save is missing filled in, so
// a track saved before can still be opened and finished.
function cleanDraft(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const draft = blankDraft();
  draft.serial = Math.max(0, Math.round(Number(raw.serial) || 0));
  draft.stage = DRAFT_STAGES.includes(raw.stage) ? raw.stage : 'setup';
  draft.title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 18) : '';
  draft.coverArt = typeof raw.coverArt === 'string' ? raw.coverArt : null;
  draft.explicit = Boolean(raw.explicit);
  draft.songwriters = Array.isArray(raw.songwriters)
    ? raw.songwriters.filter((id) => typeof id === 'string')
    : ['self'];
  if (!draft.songwriters.includes('self')) draft.songwriters.unshift('self');
  draft.genre = genreById(raw.genre) ? raw.genre : null;
  draft.moodId = MOODS.some((m) => m.id === raw.moodId) ? raw.moodId : null;
  draft.topicId = TOPICS.some((t) => t.id === raw.topicId) ? raw.topicId : TOPICS[0].id;
  draft.tempoId = TEMPOS.some((t) => t.id === raw.tempoId) ? raw.tempoId : null;
  draft.bpm = Math.max(0, Math.round(Number(raw.bpm) || 0));
  draft.beatKey = typeof raw.beatKey === 'string' ? raw.beatKey : null;
  draft.beatId = typeof raw.beatId === 'string' ? raw.beatId : null;
  draft.producerId = typeof raw.producerId === 'string' ? raw.producerId : null;
  draft.exclusive = Boolean(raw.exclusive);
  draft.beatQuality = Math.max(0, Math.min(100, Math.round(Number(raw.beatQuality) || 0)));
  draft.beatPaid = Math.max(0, Math.round(Number(raw.beatPaid) || 0));
  draft.bars = Array.isArray(raw.bars)
    ? raw.bars
        .filter((bar) => bar && typeof bar === 'object' && typeof bar.t === 'string')
        .slice(0, 4)
        .map((bar) => ({
          ...bar,
          t: bar.t,
          r: typeof bar.r === 'string' ? bar.r : '',
          f: Math.max(0, Number(bar.f) || 0)
        }))
    : [];
  draft.hook = copySection(raw.hook);
  draft.intro = copySection(raw.intro);
  draft.bridge = copySection(raw.bridge);
  draft.outro = copySection(raw.outro);
  draft.studioId = typeof raw.studioId === 'string' ? raw.studioId : null;
  draft.takes = Array.isArray(raw.takes)
    ? raw.takes
        .filter((take) => take && typeof take === 'object')
        .slice(0, MAX_TAKES)
        .map((take) => ({ ...take }))
    : [];
  draft.takePick = Number.isInteger(raw.takePick) ? raw.takePick : null;
  draft.takeManual = Boolean(raw.takeManual);
  const extras = defaultExtras();
  if (raw.extras && typeof raw.extras === 'object') {
    for (const element of TRACK_EXTRAS) {
      if (raw.extras[element.id] !== undefined) extras[element.id] = Boolean(raw.extras[element.id]);
    }
  }
  draft.extras = extras;
  const fx = defaultFx();
  if (raw.fx && typeof raw.fx === 'object') {
    if (REVERBS.some((item) => item.id === raw.fx.reverb)) fx.reverb = raw.fx.reverb;
    if (DELAYS.some((item) => item.id === raw.fx.delay)) fx.delay = raw.fx.delay;
  }
  draft.fx = fx;
  draft.featureId = typeof raw.featureId === 'string' ? raw.featureId : null;
  draft.featurePaid = Math.max(0, Math.round(Number(raw.featurePaid) || 0));
  draft.engineerId = typeof raw.engineerId === 'string' ? raw.engineerId : null;
  draft.masteringEngineerId = typeof raw.masteringEngineerId === 'string' ? raw.masteringEngineerId : null;
  draft.mixPreset = typeof raw.mixPreset === 'string' ? raw.mixPreset : null;
  draft.result = copySection(raw.result);
  return draft;
}

// A track kept by a version that did not store its draft still opens for
// editing: everything the track remembers is put back into a draft, and its
// verse gives its lines a neutral family and the beat's own flow.
function draftFromTrack(track) {
  const draft = blankDraft();
  const beat = beatById(track.beatId);
  const offer =
    beatOffers().find((o) => o.beat.id === track.beatId && (!track.exclusive || o.exclusive > 0)) ??
    beatOffers().find((o) => o.beat.id === track.beatId) ??
    null;
  draft.stage = 'result';
  draft.title = typeof track.title === 'string' ? track.title : '';
  draft.coverArt = typeof track.coverArt === 'string' ? track.coverArt : null;
  draft.explicit = Boolean(track.explicit);
  draft.songwriters = Array.isArray(track.songwriterIds) && track.songwriterIds.length
    ? [...track.songwriterIds]
    : ['self'];
  if (!draft.songwriters.includes('self')) draft.songwriters.unshift('self');
  draft.genre = genreById(track.genre) ? track.genre : null;
  draft.moodId = MOODS.some((m) => m.id === track.mood) ? track.mood : null;
  draft.topicId = TOPICS.some((t) => t.id === track.topic) ? track.topic : TOPICS[0].id;
  draft.tempoId = TEMPOS.some((t) => t.id === track.tempo) ? track.tempo : null;
  draft.beatKey = offer?.key ?? null;
  draft.beatId = typeof track.beatId === 'string' ? track.beatId : null;
  draft.producerId = typeof track.producerId === 'string' ? track.producerId : null;
  draft.exclusive = Boolean(track.exclusive);
  draft.beatQuality = offer?.quality ?? 0;
  draft.bars = (Array.isArray(track.bars) ? track.bars : []).map((text, i) => ({
    t: typeof text === 'string' ? text : '',
    r: `saved-${i}`,
    f: Math.max(1, Number(beat?.flow) || 8)
  }));
  draft.hook = track.hook ? { t: track.hook, c: 70, topic: draft.topicId } : null;
  draft.intro = track.intro ? { t: track.intro } : null;
  draft.bridge = track.bridge ? { t: track.bridge } : null;
  draft.outro = track.outro ? { t: track.outro } : null;
  draft.featureId = typeof track.featureId === 'string' ? track.featureId : null;
  return draft;
}

// A release's version list only says something where a track has been given
// something other than its original take, so the original is never stored.
function cleanVersions(versions, ids) {
  const out = {};
  if (!versions || typeof versions !== 'object') return out;
  for (const id of ids) {
    const value = versions[id];
    if (value === 'remix' || value === 'instrumental') out[id] = value;
  }
  return out;
}

function emptyStats() {
  return { sales: 0, streams: 0, earnings: 0, followers: 0 };
}

// An older save holds albums from before releases had types: its count tells
// what the release would be under the new rules, and none of it is thrown away.
function guessType(count, rawType) {
  if (rawType && RELEASE_TYPES.some((t) => t.id === rawType)) return rawType;
  if (count >= 7) return 'album';
  if (count >= 2) return 'ep';
  return 'single';
}

export class GameState {
  constructor() {
    this.reset();
  }

  reset() {
    this.slot = null;
    this.name = '';
    this.genre = null;
    this.gender = 'm';
    this.look = defaultLook('m');
    this.money = 0;
    this.followers = 0;
    this.meters = emptyMeters();
    this.meterChange = emptyMeters();
    this.day = 1;
    this.tracks = [];
    this.albums = [];
    this.nextAlbumId = 1;
    this.platformStats = {};
    // The first platform takes anyone, so a career starts on it.
    this.joined = { spotify: true };
    this.lastReport = null;
    this.lastPublish = null;
    this.draft = null;
    this.nextTrackId = 1;
    this.rivals = createRivals(1);
    this.rivalsNews = [];
    this.videoNews = [];
    this.charts = null;
    this.fameLog = [];
    this.clout = 0;
    this.posts = [];
    this.lastPostDay = 0;
    this.lastBattleDay = 0;
    this.battles = [];
    // What was bought outright, what each platform account can earn, what is
    // still waiting to be paid out, and the books of the whole career.
    this.ownedBeats = [];
    this.monetized = {};
    // The artists of the world whose page the player follows.
    this.follows = {};
    this.pending = {};
    this.ledger = [];
    this.finance = { gross: 0, net: 0, feature: 0, paid: 0 };
    this.draftSerial = 0;
    // The day of the last live show: two nights too close together leave the
    // tour tired and the room sells less.
    this.lastShowDay = 0;
    // What the merch shop has sold of every item, and the day of the last
    // order: one order a day goes out.
    this.merch = {};
    this.lastMerchDay = 0;
    // The week just lived and the week before it, for the week's summary.
    this.lastWeek = null;
    this.weekTotals = null;
    this.weekSummary = null;
    // The year's book the awards are read from, the ceremonies held so
    // far and the award lines they put on the feed.
    this.yearBook = null;
    this.awards = [];
    this.awardsNews = [];
  }

  /// The artist's name: the six meters added up the way the rest of the game
  /// reads it — the rank, the platform doors and the pull of a listener.
  get fame() {
    return fameFrom(this.meters);
  }

  get rank() {
    return rankFor(this.fame);
  }

  get totalStreams() {
    const tracks = this.tracks.reduce((sum, t) => sum + (Number(t.streams) || 0), 0);
    // A release streams as its own project too, so the career's total counts
    // both what its tracks pulled and what its releases did.
    const releases = this.albums.reduce(
      (sum, a) => sum + (a.state === 'released' ? Number(a.stats?.streams) || 0 : 0),
      0
    );
    return tracks + releases;
  }

  get totalEarnings() {
    const tracks = this.tracks.reduce((sum, t) => sum + (Number(t.earnings) || 0), 0);
    const releases = this.albums.reduce(
      (sum, a) => sum + (a.state === 'released' ? Number(a.stats?.earnings) || 0 : 0),
      0
    );
    return tracks + releases;
  }

  /// Every track that has actually come out. A track kept for a release is
  /// still the artist's own, but the world has not heard it yet.
  get releasedTracks() {
    return this.tracks.filter((t) => t.state !== 'ready');
  }

  /// The tracks saved in Songs as ready for release: a single, an EP or an
  /// album in Release Management is built out of these.
  get readyTracks() {
    return this.tracks.filter((t) => t.state === 'ready' && (t.status ?? 'ready') === 'ready');
  }

  get latestTrack() {
    return this.releasedTracks[0] ?? null;
  }

  get draftBeat() {
    return this.draft && this.draft.beatId ? beatById(this.draft.beatId) : null;
  }

  /// The platform account's followers, streams, earnings and what it still
  /// owes the wallet.
  get pendingTotal() {
    return Object.values(this.pending ?? {}).reduce(
      (sum, bucket) => sum + (Number(bucket?.amount) || 0),
      0
    );
  }

  // ---- saving -----------------------------------------------------------

  /// Everything about this career, small enough to keep in one slot as JSON.
  snapshot() {
    const stats = {};
    for (const [id, value] of Object.entries(this.platformStats)) {
      stats[id] = {
        streams: value.streams,
        views: value.views ?? 0,
        sales: value.sales ?? 0,
        listeners: value.listeners ?? 0,
        earnings: value.earnings,
        followers: value.followers ?? 0,
        gross: value.gross ?? 0,
        net: value.net ?? 0,
        feature: value.feature ?? 0
      };
    }

    const pending = {};
    for (const [id, bucket] of Object.entries(this.pending ?? {})) {
      if (bucket && bucket.amount > 0) pending[id] = { amount: bucket.amount, since: bucket.since };
    }

    return {
      version: 4,
      name: this.name,
      genre: this.genre,
      gender: this.gender,
      look: { ...this.look },
      money: this.money,
      followers: this.followers,
      fame: this.fame,
      meters: { ...this.meters },
      meterChange: { ...this.meterChange },
      day: this.day,
      tracks: this.tracks.map(copyTrack),
      albums: this.albums.map((a) => ({
        ...a,
        trackIds: [...a.trackIds],
        versions: { ...a.versions },
        stats: { ...a.stats },
        platforms: [...(a.platforms ?? [])]
      })),
      nextAlbumId: this.nextAlbumId,
      platformStats: stats,
      joined: { ...this.joined },
      nextTrackId: this.nextTrackId,
      lastReport: this.lastReport,
      lastPublishId: this.lastPublish ? this.lastPublish.id : null,
      rivals: copyRivals(this.rivals),
      rivalsNews: (this.rivalsNews ?? []).map((item) => ({ ...item })),
      videoNews: (this.videoNews ?? []).map((item) => ({ ...item })),
      charts: copyCharts(this.charts),
      fameLog: (this.fameLog ?? []).map((item) => ({ day: item.day, change: { ...item.change } })),
      clout: this.clout,
      posts: (this.posts ?? []).map((post) => ({ ...post })),
      lastPostDay: this.lastPostDay ?? 0,
      lastBattleDay: this.lastBattleDay ?? 0,
      battles: (this.battles ?? []).map((battle) => ({ ...battle })),
      ownedBeats: [...(this.ownedBeats ?? [])],
      monetized: { ...(this.monetized ?? {}) },
      follows: { ...(this.follows ?? {}) },
      pending,
      ledger: (this.ledger ?? []).slice(-14).map((entry) => ({
        day: entry.day,
        gross: entry.gross,
        net: entry.net,
        feature: entry.feature,
        earnings: entry.earnings,
        byPlatform: Object.fromEntries(
          Object.entries(entry.byPlatform ?? {}).map(([id, part]) => [id, { ...part }])
        )
      })),
      finance: { ...(this.finance ?? { gross: 0, net: 0, feature: 0, paid: 0 }) },
      draftSerial: this.draftSerial ?? 0,
      lastShowDay: this.lastShowDay ?? 0,
      merch: Object.fromEntries(
        Object.entries(this.merch ?? {}).map(([id, record]) => [
          id,
          {
            ...record,
            limited: record.limited ? { ...record.limited } : null,
            sale: record.sale ? { ...record.sale } : null
          }
        ])
      ),
      lastMerchDay: this.lastMerchDay ?? 0,
      weekTotals: this.weekTotals ? { ...this.weekTotals } : null,
      weekSummary: this.weekSummary ? JSON.parse(JSON.stringify(this.weekSummary)) : null,
      yearBook: copyYearBook(this.yearBook),
      awards: copyAwards(this.awards),
      awardsNews: (this.awardsNews ?? []).map((item) => ({ ...item }))
    };
  }

  /// Replaces this career with a stored one, filling in anything the stored
  /// copy is missing so an older slot can still be continued.
  restore(data, slot = null) {
    this.reset();
    if (!data || typeof data !== 'object') return;

    this.name = typeof data.name === 'string' ? data.name : '';
    this.genre = genreById(data.genre) ? data.genre : null;
    this.gender = data.gender === 'f' ? 'f' : 'm';
    this.look = fitLook(data.look, this.gender);
    this.money = Math.max(0, Math.round(Number(data.money) || 0));
    this.followers = Math.max(0, Math.round(Number(data.followers) || 0));
    // A save from before the name had six meters kept one fame number: every
    // meter starts from it, so nothing the artist earned is lost.
    this.meters = cleanMeters(data.meters) ?? metersFromFame(Math.max(0, Number(data.fame) || 0));
    this.meterChange = cleanMeters(data.meterChange) ?? emptyMeters();
    this.day = Math.max(1, Math.round(Number(data.day) || 1));
    this.lastShowDay = Math.max(0, Math.round(Number(data.lastShowDay) || 0));
    this.lastMerchDay = Math.max(0, Math.round(Number(data.lastMerchDay) || 0));
    this.merch = {};
    if (data.merch && typeof data.merch === 'object') {
      for (const [id, record] of Object.entries(data.merch)) {
        if (!record || typeof record !== 'object') continue;
        this.merch[id] = {
          sales: Math.max(0, Math.round(Number(record.sales) || 0)),
          earned: Math.max(0, Math.round(Number(record.earned) || 0)),
          dropDay: Math.max(0, Math.round(Number(record.dropDay) || 0)),
          drops: Math.max(0, Math.round(Number(record.drops) || 0)),
          limited: cleanLimited(record.limited),
          sale: cleanSale(record.sale)
        };
      }
    }
    this.weekTotals = cleanTotals(data.weekTotals);
    this.weekSummary = data.weekSummary && typeof data.weekSummary === 'object' ? data.weekSummary : null;

    const tracks = Array.isArray(data.tracks)
      ? data.tracks.map(copyTrack).map((t) => {
          const ready = t.state === 'ready';
          return {
          ...t,
          streams: Math.max(0, Math.round(Number(t.streams) || 0)),
          earnings: Math.max(0, Math.round(Number(t.earnings) || 0)),
          seconds: Number.isFinite(t.seconds) && t.seconds > 0 ? Math.round(t.seconds) : undefined,
          saves: Math.max(0, Math.round(Number(t.saves) || 0)),
          playlists: Math.max(0, Math.round(Number(t.playlists) || 0)),
          shares: Math.max(0, Math.round(Number(t.shares) || 0)),
          days: cleanDays(t.days),
          reach: Number.isFinite(t.reach) && t.reach >= 0 ? Math.round(t.reach) : INITIAL_REACH,
          playlistReach: Math.max(0, Math.round(Number(t.playlistReach) || 0)),
          verdict: typeof t.verdict === 'string' ? t.verdict : null,
          recent: cleanRead(t.recent),
          viral: cleanViral(t.viral),
          viralReach: Math.max(0, Math.round(Number(t.viralReach) || 0)),
          stage: STAGES.some((s) => s.id === t.stage) ? t.stage : guessStage(t),
          peakStreams: Math.max(
            Number.isFinite(t.peakStreams) ? Math.round(t.peakStreams) : 0,
            ...(Array.isArray(t.days)
              ? t.days.map((d) => Math.max(0, Math.round(Number(d?.streams) || 0)))
              : [])
          ),
          adLeft: Math.max(0, Math.round(Number(t.adLeft) || 0)),
          adReach: Math.max(0, Math.round(Number(t.adReach) || 0)),
          adSpend: Math.max(0, Math.round((Number(t.adSpend) || 0) * 10) / 10),
          adListeners: Math.max(0, Math.round(Number(t.adListeners) || 0)),
          adStreams: Math.max(0, Math.round(Number(t.adStreams) || 0)),
          adEarned: Math.max(0, Math.round(Number(t.adEarned) || 0)),
          video: cleanVideo(t.video),
          // A track saved in Songs is still the artist's and not the world's
          // yet; one from an older save is already out.
          platforms: (Array.isArray(t.platforms) ? t.platforms : [])
            .map((id) => newId(id))
            .filter((id) => platformById(id)),
          state: ready ? 'ready' : 'released',
          status: ready ? cleanStatus(t.status) : 'released',
          draft: ready ? cleanDraft(t.draft) ?? draftFromTrack(t) : null,
          savedDay: Math.max(1, Math.round(Number(t.savedDay) || Number(t.releasedDay) || 1)),
          createdDay: Math.max(1, Math.round(Number(t.createdDay) || Number(t.savedDay) || Number(t.releasedDay) || 1)),
          releasedDay: ready ? null : Math.max(1, Math.round(Number(t.releasedDay) || 1)),
          genre: genreById(t.genre) ? t.genre : null,
          beatId: typeof t.beatId === 'string' ? t.beatId : null,
          producerId: typeof t.producerId === 'string' ? t.producerId : ready ? 'block' : null,
          producerName: typeof t.producerName === 'string' ? t.producerName : '',
          exclusive: Boolean(t.exclusive),
          explicit: Boolean(t.explicit),
          coverArt: typeof t.coverArt === 'string' ? t.coverArt : null,
          mood: typeof t.mood === 'string' ? t.mood : null,
          topic: typeof t.topic === 'string' ? t.topic : null,
          tempo: typeof t.tempo === 'string' ? t.tempo : null,
          hook: typeof t.hook === 'string' ? t.hook : '',
          intro: typeof t.intro === 'string' ? t.intro : '',
          bridge: typeof t.bridge === 'string' ? t.bridge : '',
          outro: typeof t.outro === 'string' ? t.outro : '',
          factors: t.factors && typeof t.factors === 'object' ? { ...t.factors } : null,
          featureId: typeof t.featureId === 'string' ? t.featureId : null,
          featureName: typeof t.featureName === 'string' ? t.featureName : '',
          songwriterIds: Array.isArray(t.songwriterIds)
            ? t.songwriterIds.filter((id) => typeof id === 'string')
            : [],
          songwriterNames: Array.isArray(t.songwriterNames)
            ? t.songwriterNames.filter((name) => typeof name === 'string')
            : [],
          albumId:
            t.albumId === null || t.albumId === undefined
              ? null
              : Math.round(Number(t.albumId) || 0) || null,
          grossEarnings: Math.max(0, Math.round(Number(t.grossEarnings) || 0)),
          featureEarned: Math.max(0, Math.round(Number(t.featureEarned) || 0)),
          // A remix or a guest version points back at the track it came from,
          // with the guest and the kind it was made in; the original keeps
          // the list of versions made from it.
          remixOf:
            Number.isInteger(t.remixOf) && t.remixOf > 0 && t.remixOf !== t.id ? t.remixOf : null,
          remixKind: t.remixKind === 'remix' || t.remixKind === 'guest' ? t.remixKind : null,
          remixName: typeof t.remixName === 'string' ? t.remixName : '',
          guestId: typeof t.guestId === 'string' ? t.guestId : null,
          guestName: typeof t.guestName === 'string' ? t.guestName : '',
          guestKind: t.guestKind === 'rival' || t.guestKind === 'featured' ? t.guestKind : null,
          featureKind: t.featureKind === 'rival' || t.featureKind === 'featured' ? t.featureKind : null,
          versions: Array.isArray(t.versions)
            ? t.versions.filter((id) => Number.isInteger(id))
            : []
          };
        })
      : [];

    // A version only points back at a track the career still has, a version
    // of a version points at the original track at the head of the chain,
    // and the track it came from keeps it in its own versions list.
    const byId = new Map(tracks.map((t) => [t.id, t]));
    for (const track of tracks) {
      if (track.remixOf === null) continue;
      let root = byId.get(track.remixOf) ?? null;
      if (!root) {
        track.remixOf = null;
        continue;
      }
      let guard = 0;
      while (
        root.remixOf !== null &&
        byId.has(root.remixOf) &&
        root.remixOf !== track.id &&
        guard < 8
      ) {
        root = byId.get(root.remixOf);
        guard += 1;
      }
      track.remixOf = root.id === track.id ? null : root.id;
    }
    for (const track of tracks) {
      track.versions = track.versions.filter((id) => id !== track.id && byId.has(id));
    }
    for (const track of tracks) {
      if (track.remixOf === null) continue;
      const root = byId.get(track.remixOf);
      if (root && !root.versions.includes(track.id)) root.versions.push(track.id);
    }
    this.tracks = tracks;

    if (data.platformStats && typeof data.platformStats === 'object') {
      for (const [rawId, value] of Object.entries(data.platformStats)) {
        const id = newId(rawId);
        if (!platformById(id) || !value) continue;
        const before = this.platformStats[id] ?? {};
        const num = (v) => Math.max(0, Math.round(Number(v) || 0));
        this.platformStats[id] = {
          streams: num(before.streams) + num(value.streams),
          views: num(before.views) + num(value.views),
          sales: num(before.sales) + num(value.sales),
          listeners: num(before.listeners) + num(value.listeners),
          earnings: num(before.earnings) + num(value.earnings),
          followers: num(before.followers) + num(value.followers),
          gross: num(before.gross) + num(value.gross),
          net: num(before.net) + num(value.net),
          feature: num(before.feature) + num(value.feature)
        };
        // A save from before monthly listeners were kept gets an estimate
        // from the streams it already has.
        const saved = this.platformStats[id];
        if ((platformById(id)?.metrics ?? []).includes('listeners') && !saved.listeners && saved.streams > 0) {
          saved.listeners = Math.round(saved.streams * 0.12);
        }
      }
    }

    this.joined = { spotify: true };
    if (data.joined && typeof data.joined === 'object') {
      for (const p of PLATFORMS) {
        const old = OLD_OF[p.id];
        this.joined[p.id] = Boolean(data.joined[p.id] ?? (old ? data.joined[old] : false));
      }
      if (!Object.values(this.joined).some(Boolean)) this.joined.spotify = true;
    }

    this.nextTrackId = Math.max(
      this.tracks.length + 1,
      Math.round(Number(data.nextTrackId) || 1)
    );

    // Releases: only the ones whose tracks are still here, so a stored release
    // can never point at a track the career no longer has.
    this.albums = [];
    if (Array.isArray(data.albums)) {
      for (const raw of data.albums) {
        if (!raw || typeof raw !== 'object') continue;
        const ids = Array.isArray(raw.trackIds)
          ? raw.trackIds.filter((id) => this.tracks.some((t) => t.id === id))
          : [];
        if (ids.length === 0) continue;

        const type = guessType(ids.length, raw.type);
        const kind = releaseType(type);
        const released = raw.state === 'released';

        // Older albums kept their numbers flat; newer ones keep them together.
        const flat = {
          sales: Number(raw.sales) || 0,
          streams: Number(raw.streams) || 0,
          earnings: Number(raw.earnings) || 0,
          followers: Number(raw.followers) || 0
        };
        const src = raw.stats && typeof raw.stats === 'object' ? raw.stats : flat;

        this.albums.push({
          id: Math.round(Number(raw.id) || this.albums.length + 1),
          type,
          name:
            typeof raw.name === 'string' && raw.name.trim()
              ? raw.name.trim()
              : kind.name,
          cover: coverStyle(raw.cover).id,
          trackIds: ids,
          versions: cleanVersions(raw.versions, ids),
          parentId:
            kind.parent && raw.parentId !== null && raw.parentId !== undefined
              ? Math.round(Number(raw.parentId) || 0)
              : null,
          platforms: this.projectPlatforms(raw.platforms),
          state: released ? 'released' : 'draft',
          hype: Math.max(0, Math.min(100, Math.round(Number(raw.hype) || 0))),
          createdDay: Math.max(1, Math.round(Number(raw.createdDay) || 1)),
          teaseDay: Math.max(0, Math.round(Number(raw.teaseDay) || 0)),
          promoDay: Math.max(0, Math.round(Number(raw.promoDay) || 0)),
          releasedDay: released ? Math.max(1, Math.round(Number(raw.releasedDay) || 1)) : null,
          chart:
            released && raw.chart !== null && raw.chart !== undefined
              ? Math.max(1, Math.round(Number(raw.chart) || 1))
              : null,
          fameGain: released ? Math.max(0, Math.round(Number(raw.fameGain) || 0)) : 0,
          stats: released
            ? {
                sales: Math.max(0, Math.round(Number(src.sales) || 0)),
                streams: Math.max(0, Math.round(Number(src.streams) || 0)),
                earnings: Math.max(0, Math.round(Number(src.earnings) || 0)),
                followers: Math.max(0, Math.round(Number(src.followers) || 0))
              }
            : emptyStats()
        });
      }
    }
    this.nextAlbumId = Math.max(
      this.albums.length + 1,
      Math.round(Number(data.nextAlbumId) || 1)
    );

    this.lastReport = data.lastReport && typeof data.lastReport === 'object' ? data.lastReport : null;
    this.lastPublish = this.tracks.find((t) => t.id === data.lastPublishId) ?? null;
    // A save from before the world had other artists gets a fresh cast, each
    // with a following and a track or two already out.
    this.rivals = cleanRivals(data.rivals) ?? createRivals(this.day);
    // The rivals' own tracks move to the new platform names too.
    for (const rival of this.rivals) {
      for (const track of rival.tracks ?? []) {
        track.platforms = (track.platforms ?? [])
          .map((id) => newId(id))
          .filter((id) => platformById(id));
      }
    }
    this.rivalsNews = Array.isArray(data.rivalsNews)
      ? data.rivalsNews
          .filter((item) => item && typeof item.text === 'string')
          .slice(0, 12)
          .map((item) => ({ ...item }))
      : [];
    this.videoNews = Array.isArray(data.videoNews)
      ? data.videoNews
          .filter((item) => item && typeof item.text === 'string')
          .slice(0, 12)
          .map((item) => ({
            ...item,
            day: Math.max(1, Math.round(Number(item.day) || 1)),
            text: item.text
          }))
      : [];
    // Boards from before the chart engine keep the ranks they had; the first
    // new day builds them fresh.
    this.charts = cleanCharts(data.charts);
    this.yearBook = cleanYearBook(data.yearBook);
    this.awards = cleanAwards(data.awards);
    this.awardsNews = cleanAwardsNews(data.awardsNews);
    this.fameLog = Array.isArray(data.fameLog)
      ? data.fameLog
          .filter((item) => item && typeof item === 'object')
          .slice(-40)
          .map((item) => ({
            day: Math.max(1, Math.round(Number(item.day) || 1)),
            change: cleanMeters(item.change) ?? emptyMeters()
          }))
      : [];
    this.clout = Math.max(0, Math.min(100, Math.round(Number(data.clout) || 0)));
    this.posts = Array.isArray(data.posts)
      ? data.posts
          .filter((post) => post && typeof post.text === 'string')
          .slice(0, POST_LIMIT)
          .map((post) => ({
            day: Math.max(1, Math.round(Number(post.day) || 1)),
            text: post.text,
            tone: typeof post.tone === 'string' ? post.tone : 'hype',
            toneName: typeof post.toneName === 'string' ? post.toneName : 'پست',
            likes: Math.max(0, Math.round(Number(post.likes) || 0)),
            comments: Math.max(0, Math.round(Number(post.comments) || 0)),
            clout: Math.max(0, Math.round(Number(post.clout) || 0))
          }))
      : [];
    this.lastPostDay = Math.max(0, Math.round(Number(data.lastPostDay) || 0));
    this.lastBattleDay = Math.max(0, Math.round(Number(data.lastBattleDay) || 0));
    this.battles = Array.isArray(data.battles)
      ? data.battles
          .filter((battle) => battle && typeof battle === 'object')
          .slice(0, BATTLE_LIMIT)
          .map((battle) => ({
            day: Math.max(1, Math.round(Number(battle.day) || 1)),
            rivalId: typeof battle.rivalId === 'string' ? battle.rivalId : '',
            rivalName: typeof battle.rivalName === 'string' ? battle.rivalName : 'رقیب',
            won: Boolean(battle.won),
            mine: Math.round(Number(battle.mine) || 0),
            theirs: Math.round(Number(battle.theirs) || 0),
            mineQuality: Math.round(Number(battle.mineQuality) || 0),
            theirQuality: Math.round(Number(battle.theirQuality) || 0),
            mineClout: Math.round(Number(battle.mineClout) || 0),
            theirClout: Math.round(Number(battle.theirClout) || 0),
            followers: Math.round(Number(battle.followers) || 0),
            fame: Math.round(Number(battle.fame) || 0),
            clout: Math.round(Number(battle.clout) || 0)
          }))
      : [];
    // What was bought outright, what each account can earn from, and the books.
    const offers = beatOffers();
    this.ownedBeats = Array.isArray(data.ownedBeats)
      ? data.ownedBeats.filter((key) => offers.some((o) => o.key === key))
      : [];
    this.monetized = {};
    if (data.monetized && typeof data.monetized === 'object') {
      for (const p of PLATFORMS) {
        const old = OLD_OF[p.id];
        this.monetized[p.id] = Boolean(data.monetized[p.id] ?? (old ? data.monetized[old] : false));
      }
    }
    // The artist pages that were followed: the player's own and the rivals'.
    this.follows = {};
    if (data.follows && typeof data.follows === 'object') {
      for (const [rawId, on] of Object.entries(data.follows)) {
        if (!on) continue;
        const id = newId(rawId);
        if (id === 'p' || this.rivals.some((r) => r.id === id)) this.follows[id] = true;
      }
    }
    this.pending = {};
    if (data.pending && typeof data.pending === 'object') {
      for (const [rawId, bucket] of Object.entries(data.pending)) {
        const id = newId(rawId);
        if (!platformById(id) || !bucket) continue;
        const amount = Math.max(0, Math.round(Number(bucket.amount) || 0));
        if (amount <= 0) continue;
        const before = this.pending[id];
        this.pending[id] = {
          amount: (Number(before?.amount) || 0) + amount,
          since: Math.min(
            Number(before?.since) || this.day,
            Math.max(1, Math.round(Number(bucket.since) || this.day))
          )
        };
      }
    }
    this.ledger = Array.isArray(data.ledger)
      ? data.ledger
          .filter((entry) => entry && typeof entry === 'object')
          .slice(-14)
          .map((entry) => {
            const byPlatform = {};
            for (const [rawId, part] of Object.entries(entry.byPlatform ?? {})) {
              const id = newId(rawId);
              if (!platformById(id) || !part) continue;
              const before = byPlatform[id] ?? {};
              const num = (v) => Math.max(0, Math.round(Number(v) || 0));
              byPlatform[id] = {
                units: num(before.units) + num(part.units ?? part.streams),
                gross: num(before.gross) + num(part.gross),
                net: num(before.net) + num(part.net),
                feature: num(before.feature) + num(part.feature),
                earnings: num(before.earnings) + num(part.earnings)
              };
            }
            return {
              day: Math.max(1, Math.round(Number(entry.day) || 1)),
              gross: Math.max(0, Math.round(Number(entry.gross) || 0)),
              net: Math.max(0, Math.round(Number(entry.net) || 0)),
              feature: Math.max(0, Math.round(Number(entry.feature) || 0)),
              earnings: Math.max(0, Math.round(Number(entry.earnings) || 0)),
              byPlatform
            };
          })
      : [];
    const money = data.finance && typeof data.finance === 'object' ? data.finance : {};
    this.finance = {
      gross: Math.max(0, Math.round(Number(money.gross) || 0)),
      net: Math.max(0, Math.round(Number(money.net) || 0)),
      feature: Math.max(0, Math.round(Number(money.feature) || 0)),
      paid: Math.max(0, Math.round(Number(money.paid) || 0))
    };
    this.draftSerial = Math.max(0, Math.round(Number(data.draftSerial) || 0));
    this.slot = slot;
  }

  /// Writes the career into the slot it was started in, if it was started in
  /// one at all.
  save() {
    if (this.slot === null || this.slot === undefined) return;
    writeSlot(this.slot, { career: this.snapshot() });
  }

  // ---- tracks -----------------------------------------------------------

  /// A track's length in seconds. Tracks written before lengths existed get
  /// theirs from the beat they were written on, so an old slot still has one.
  trackSeconds(track) {
    if (Number.isFinite(track.seconds) && track.seconds > 0) return track.seconds;
    const beat = BEATS.find((b) => b.name === track.beatName) ?? BEATS[0];
    return trackLength(beat);
  }

  /// What a track is called on a release: its name, and the version when it
  /// was given one instead of the original take.
  trackNameWithVersion(track, version) {
    const suffix = versionName(version);
    return suffix ? `${track.title} (${suffix})` : track.title;
  }

  // ---- releases ---------------------------------------------------------

  projectById(id) {
    return this.albums.find((a) => a.id === id) ?? null;
  }

  projectTracks(project) {
    return project.trackIds
      .map((id) => this.tracks.find((t) => t.id === id))
      .filter(Boolean);
  }

  projectQuality(project) {
    const tracks = this.projectTracks(project);
    if (!tracks.length) return 0;
    return Math.round(tracks.reduce((sum, t) => sum + t.quality, 0) / tracks.length);
  }

  /// How long the whole release runs: every track's length added together.
  projectSeconds(project) {
    return this.projectTracks(project).reduce((sum, t) => sum + this.trackSeconds(t), 0);
  }

  /// The platforms a release goes out on: only the ones the artist has an
  /// account on, never the same one twice. An empty list means every
  /// platform the artist is on, which is how releases went out before the
  /// platforms were picked in Release Management.
  projectPlatforms(list) {
    const out = [];
    for (const raw of Array.isArray(list) ? list : []) {
      const id = newId(raw);
      if (!platformById(id) || !this.joined?.[id] || out.includes(id)) continue;
      out.push(id);
    }
    return out;
  }

  /// Starts a new release. It begins as a draft with no hype and nothing is
  /// released until the release button is pressed; a deluxe edition has to name
  /// the release it is the special version of. The platforms it was given in
  /// Release Management are kept with it and are where it goes out.
  createProject({ type, name, cover, trackIds, parentId = null, versions = {}, platforms = [] }) {
    const kind = releaseType(type);
    const ids = (trackIds ?? [])
      .filter((id) => this.tracks.some((t) => t.id === id))
      .slice(0, kind.max);
    if (ids.length < kind.min) return null;

    if (kind.parent) {
      const parent = parentId === null ? null : this.projectById(parentId);
      if (!parent || parent.state !== 'released') return null;
    }

    const project = {
      id: this.nextAlbumId++,
      type: kind.id,
      name: (name || '').trim() || `${kind.name} ${this.albums.length + 1}`,
      cover: coverStyle(cover).id,
      trackIds: ids,
      versions: cleanVersions(versions, ids),
      parentId: kind.parent ? parentId : null,
      platforms: this.projectPlatforms(platforms),
      state: 'draft',
      hype: 0,
      createdDay: this.day,
      teaseDay: 0,
      promoDay: 0,
      releasedDay: null,
      chart: null,
      fameGain: 0,
      stats: emptyStats()
    };

    this.albums.unshift(project);
    this.save();
    return project;
  }

  /// Replaces what a draft says: its name, its cover and the tracks on it in
  /// the order given. A released release is history and is not edited.
  updateProject(id, patch) {
    const project = this.projectById(id);
    if (!project || project.state !== 'draft') return null;
    const kind = releaseType(project.type);

    if (patch.name !== undefined && String(patch.name).trim()) {
      project.name = String(patch.name).trim();
    }
    if (patch.cover !== undefined) project.cover = coverStyle(patch.cover).id;
    if (patch.platforms !== undefined) project.platforms = this.projectPlatforms(patch.platforms);
    if (patch.trackIds !== undefined) {
      const ids = patch.trackIds
        .filter((tid) => this.tracks.some((t) => t.id === tid))
        .slice(0, kind.max);
      if (ids.length < kind.min) return null;
      project.trackIds = ids;
      project.versions = cleanVersions(patch.versions ?? project.versions, ids);
    }

    this.save();
    return project;
  }

  /// One day's push for a release: a teaser or a promotion. Each works once
  /// a day, so the hype builds over several days rather than in one go.
  promoteProject(id, kind) {
    const project = this.projectById(id);
    if (!project || project.state !== 'draft') return 0;

    const dayKey = kind === 'promo' ? 'promoDay' : 'teaseDay';
    if (project[dayKey] === this.day) return 0;

    const gain = kind === 'promo' ? PROMO_HYPE : TEASER_HYPE;
    project.hype = Math.min(100, project.hype + gain);
    project[dayKey] = this.day;
    this.save();
    return gain;
  }

  // ---- advertising ------------------------------------------------------

  /// Buys a few days of advertising for one track. The money buys the reach;
  /// what the listeners do with the track is still theirs to decide.
  buyTrackAd(id) {
    const track = this.tracks.find((t) => t.id === id);
    if (!track) return false;
    if (track.state === 'ready') return false;
    if ((Number(track.adLeft) || 0) > 0) return false;
    if (this.money < AD_COST) return false;

    this.money -= AD_COST;
    track.adLeft = AD_DAYS;
    track.adReach = AD_REACH;
    track.adSpend = (Number(track.adSpend) || 0) + AD_COST;
    addFame(this, { hype: AD_HYPE, media: AD_MEDIA });
    this.save();
    return true;
  }

  /// Buys the same campaign for a released project: its reach is shared out
  /// over the tracks on it, and each one shows what the ad brought it.
  buyProjectAd(id) {
    const project = this.projectById(id);
    if (!project || project.state !== 'released') return false;

    const tracks = this.projectTracks(project);
    if (!tracks.length) return false;
    if (tracks.some((track) => (Number(track.adLeft) || 0) > 0)) return false;
    if (this.money < AD_COST) return false;

    this.money -= AD_COST;
    const reach = Math.max(40, Math.round(AD_REACH / tracks.length));
    const each = AD_COST / tracks.length;
    for (const track of tracks) {
      track.adLeft = AD_DAYS;
      track.adReach = Math.max(Number(track.adReach) || 0, reach);
      track.adSpend = Math.round(((Number(track.adSpend) || 0) + each) * 10) / 10;
    }

    addFame(this, { hype: AD_HYPE, media: AD_MEDIA });
    this.save();
    return true;
  }

  /// The release day. The kind of release decides what it is worth: a single
  /// sells fewer copies but feeds the streams and the followers, an album is
  /// the bigger project, a mixtape is free and never charts, and a deluxe
  /// edition is carried by the release it extends.
  releaseProject(id) {
    const project = this.projectById(id);
    if (!project || project.state !== 'draft') return null;

    const kind = releaseType(project.type);
    const tracks = this.projectTracks(project);
    if (tracks.length < kind.min) return null;

    let parent = null;
    if (kind.parent) {
      parent = project.parentId === null ? null : this.projectById(project.parentId);
      if (!parent || parent.state !== 'released') return null;
    }

    const quality = this.projectQuality(project);
    const hype = project.hype;
    const reach = 1 + this.fame / 60 + this.followers / 600;
    // The same crowded market that thins a track's first audience thins a
    // release's opening day.
    const open = openFactor(this, trackGenre(tracks[0]), this.day);
    const base = quality * tracks.length * (0.6 + hype / 40) * reach * open;

    // A parent's own sales lift its deluxe edition: the people who bought it
    // are the first to look at the extras.
    const carry = parent ? 1 + Math.min(0.6, parent.stats.sales / 6000) : 1;

    const sales = Math.round(base * kind.sales * carry);
    // Streams come from what the release reached, not only from what it sold:
    // a free mixtape shifts no copies at all and is still heard.
    const streams = Math.round(base * 8 * kind.streams * carry);
    const earnings = Math.round(sales * 0.4 + streams * 0.02);
    const followers = Math.round(
      (sales * 0.3 + streams * 0.02) * kind.followers + hype * quality * 0.04
    );
    const gains = fameFromRelease({ quality, hype, sales, followers, kind });

    const { chart } = chartFor({
      quality,
      hype,
      fame: this.fame,
      followers: this.followers,
      kind
    });

    project.state = 'released';
    project.releasedDay = this.day;
    project.chart = chart;
    project.fameGain = fameFrom(gains);
    project.stats = { sales, streams, earnings, followers };

    // The release day puts out whatever was kept for it and gives every track
    // on it a fresh push: one that was never out comes out now with its own
    // name and numbers, and one that was already a single keeps what it has
    // and rides the attention the release brings.
    const lift = 0.25 + Math.min(1, hype / 100);
    // The release goes out on the platforms picked for it in Release
    // Management; without a pick it goes out on every platform the artist
    // is on.
    const chosen = this.projectPlatforms(project.platforms);
    const on = chosen.length ? chosen : this.joinedPlatforms().map((p) => p.id);
    if (!on.length) return null;
    for (const track of tracks) {
      track.albumId = project.id;
      if (track.state === 'ready' || !track.releasedDay) {
        track.state = 'released';
        track.status = 'released';
        track.draft = null;
        track.releasedDay = this.day;
        track.platforms = on.length ? on : ['spotify'];
        track.reach = Math.max(
          Number(track.reach) || 0,
          Math.max(20, Math.round(INITIAL_REACH * open * (1 + lift)))
        );
      } else {
        track.reach = Math.round((Number(track.reach) || 0) + INITIAL_REACH * lift);
      }
    }

    // The release day is the newest release: the feed and the app
    // notifications read it from here.
    const fresh = tracks.find((track) => track.releasedDay === this.day) ?? null;
    if (fresh) this.lastPublish = fresh;

    this.money += earnings;
    this.followers += followers;
    addFame(this, gains);
    this.save();
    return project;
  }

  // ---- remixes and guest versions ----------------------------------------

  /// The guest artists who can be invited onto one of the artist's tracks: a
  /// rival rapper of the world (their own name, following and pull) or a
  /// featured artist of the industry book (a fee, a name and their crowd).
  remixGuests() {
    const rivals = (this.rivals ?? []).map((rival) => {
      const genre = genreById(rival.genre);
      return {
        id: rival.id,
        name: rival.name,
        kind: 'rival',
        role: 'رپر رقیب',
        followers: Math.max(0, Math.round(Number(rival.followers) || 0)),
        fame: Math.max(0, Number(rival.fame) || 0),
        skill: Math.max(0, Math.min(1, Number(rival.skill) || 0.5)),
        fee: featureCost(rival),
        color: genre ? `#${genre.color.toString(16).padStart(6, '0')}` : '#9b6bff',
        icon: 'mic'
      };
    });
    return [...rivals, ...guestArtists()];
  }

  /// The versions already made from a track: the remixes and guest versions
  /// that point back at it, newest first.
  trackVersions(trackId) {
    return this.tracks
      .filter((t) => t.remixOf === trackId && t.state !== 'ready')
      .sort((a, b) => b.id - a.id);
  }

  /// Invites a guest onto a released track and puts out the new version: the
  /// collab fee is paid from the wallet, the version gets its own id, its own
  /// quality and first audience from the original track and the guest, and
  /// from its release day it streams and earns on its own. The original keeps
  /// all of its own numbers and lists the version under it.
  makeRemix(sourceId, guestId, kindId = 'guest') {
    const source = this.tracks.find((t) => t.id === sourceId);
    if (!source || source.state === 'ready') return { ok: false, reason: 'track' };
    const kind = remixKind(kindId);
    const guest = this.remixGuests().find((g) => g.id === guestId);
    if (!guest) return { ok: false, reason: 'guest' };
    if (guest.fee > 0 && this.money < guest.fee) {
      return { ok: false, reason: 'money', price: guest.fee, guest, kind };
    }

    const on = this.joinedPlatforms().map((p) => p.id);
    if (!on.length) return { ok: false, reason: 'platform' };
    const allowed = (source.platforms ?? []).filter((id) => on.includes(id));
    const onPlatforms = allowed.length ? allowed : on;
    const length =
      Number.isFinite(source.seconds) && source.seconds > 0 ? source.seconds : this.trackSeconds(source);
    // A version of a version still belongs to the original track: its title
    // reads the original's name and every version lands under it.
    const rootId = source.remixOf ?? source.id;
    const root = this.tracks.find((t) => t.id === rootId) ?? source;
    const result = remixResult(this, source, guest, kind, root.title);
    const day = this.day;

    if (guest.fee > 0) {
      this.money -= guest.fee;
      this.finance = this.finance ?? { gross: 0, net: 0, feature: 0, paid: 0 };
      this.finance.feature = (Number(this.finance.feature) || 0) + guest.fee;
    }

    const version = {
      id: this.nextTrackId++,
      title: result.versionTitle,
      coverArt: source.coverArt ?? null,
      explicit: Boolean(source.explicit),
      beatName: source.beatName ?? '',
      beatId: source.beatId ?? null,
      producerId: source.producerId ?? null,
      producerName: source.producerName ?? '',
      exclusive: Boolean(source.exclusive),
      genre: source.genre ?? this.genre ?? 'rap',
      mood: source.mood ?? null,
      topic: source.topic ?? null,
      tempo: source.tempo ?? null,
      hook: source.hook ?? '',
      intro: source.intro ?? '',
      bridge: source.bridge ?? '',
      outro: source.outro ?? '',
      bars: [...(source.bars ?? [])],
      rhyme: source.rhyme ?? 0,
      flow: source.flow ?? 0,
      quality: result.quality,
      factors: result.factors,
      featureId: guest.id,
      featureName: guest.name,
      featureKind: guest.kind,
      songwriterIds: [...(source.songwriterIds ?? [])],
      songwriterNames: [...(source.songwriterNames ?? [])],
      albumId: null,
      state: 'released',
      status: 'released',
      draft: null,
      platforms: onPlatforms,
      releasedDay: day,
      savedDay: day,
      createdDay: day,
      streams: 0,
      earnings: 0,
      grossEarnings: 0,
      featureEarned: 0,
      saves: 0,
      playlists: 0,
      shares: 0,
      days: [],
      reach: result.reach,
      playlistReach: 0,
      verdict: null,
      recent: null,
      viral: [],
      viralReach: 0,
      stage: 'release',
      peakStreams: 0,
      adLeft: 0,
      adReach: 0,
      adSpend: 0,
      adListeners: 0,
      adStreams: 0,
      adEarned: 0,
      video: null,
      remixOf: rootId,
      remixKind: kind.id,
      remixName: kind.name,
      guestId: guest.id,
      guestName: guest.name,
      guestKind: guest.kind,
      versions: [],
      seconds: length
    };

    // Every version points at the original track it came from, and the
    // original keeps the list of versions made from it.
    this.tracks.unshift(version);
    root.versions = [...(root.versions ?? []), version.id];
    this.lastPublish = version;
    addFame(this, { hype: kind.id === 'remix' ? 3 : 4, media: 2 });
    this.save();
    return { ok: true, track: version, guest, kind, cost: guest.fee };
  }

  /// What every release of one kind has done so far. Each kind is kept apart,
  /// so a single's streams are never added into an album's.
  totalsForType(typeId) {
    const total = { releases: 0, sales: 0, streams: 0, earnings: 0, followers: 0 };
    for (const project of this.albums) {
      if (project.type !== typeId || project.state !== 'released') continue;
      total.releases += 1;
      total.sales += project.stats.sales;
      total.streams += project.stats.streams;
      total.earnings += project.stats.earnings;
      total.followers += project.stats.followers;
    }
    return total;
  }

  // ---- making a track ----------------------------------------------------

  /// A fresh draft: the idea, the beat, the writing, the studio, the feature,
  /// the mixing engineer, the mastering engineer and the mix preset are
  /// filled in step by step. A serial keeps two drafts on the same day from
  /// sharing the same luck.
  newDraft() {
    this.draftSerial = (this.draftSerial || 0) + 1;
    this.draft = { ...blankDraft(), serial: this.draftSerial, genre: this.genre };
    return this.draft;
  }

  /// Step one: the idea the track is built on — genre, mood, topic and tempo.
  setIdea({ genre, moodId, topicId, tempoId }) {
    if (!this.draft) this.newDraft();
    const draft = this.draft;
    if (genreById(genre)) draft.genre = genre;
    if (MOODS.some((m) => m.id === moodId)) draft.moodId = moodId;
    if (TOPICS.some((t) => t.id === topicId)) draft.topicId = topicId;
    const tempo = TEMPOS.find((t) => t.id === tempoId);
    if (tempo) {
      draft.tempoId = tempo.id;
      draft.bpm = tempo.bpm;
    }
    draft.stage = 'idea';
    return true;
  }

  /// Step one: the track's own identity — its name, its cover, whether it is
  /// explicit, and the genre and mood it is made in. The topic and tempo the
  /// rest of the studio reads get sensible defaults here, so a track saved
  /// from this stage can still be written and scored; choosing them later
  /// replaces them, and nothing already done on the track is thrown away.
  setTrackSetup({ title, coverArt, explicit, genre, moodId } = {}) {
    if (!this.draft) this.newDraft();
    const draft = this.draft;
    const name = typeof title === 'string' ? title.trim().slice(0, 18) : '';
    if (name) draft.title = name;
    if (coverArt === null || typeof coverArt === 'string') draft.coverArt = coverArt;
    draft.explicit = Boolean(explicit);
    if (genreById(genre)) draft.genre = genre;
    if (MOODS.some((m) => m.id === moodId)) draft.moodId = moodId;

    if (!TOPICS.some((t) => t.id === draft.topicId)) draft.topicId = TOPICS[0].id;
    let tempo = TEMPOS.find((t) => t.id === draft.tempoId);
    if (!tempo) {
      tempo = TEMPOS.find((t) => t.id === 'mid') ?? TEMPOS[0];
      draft.tempoId = tempo.id;
    }
    draft.bpm = tempo.bpm;
    draft.stage = 'setup';
    this.save();
    return draft;
  }

  /// Step three: the credits — who wrote the track with the artist and which
  /// featured artist is expected on it. The artist is always a songwriter;
  /// the featured artist's expected cost is shown in the credits menu and
  /// the booking itself is left for the collaboration stage.
  setCredits({ songwriters, featureId } = {}) {
    if (!this.draft) this.newDraft();
    const draft = this.draft;

    if (songwriters !== undefined) {
      const chosen = new Set(['self']);
      for (const id of Array.isArray(songwriters) ? songwriters : []) {
        if (id === 'self') continue;
        if (SONGWRITERS.some((writer) => writer.id === id)) chosen.add(id);
      }
      draft.songwriters = [...chosen].slice(0, 1 + SONGWRITERS.length);
    }

    if (featureId !== undefined) {
      if (!featureId) {
        draft.featureId = null;
        draft.featurePaid = 0;
      } else if (featuredById(featureId)) {
        draft.featureId = featureId;
      }
    }

    draft.stage = 'credits';
    this.save();
    return draft;
  }

  /// The beat market: every offer on it, marked with whether the artist has
  /// already bought it outright.
  beatOffers() {
    return beatOffers().map((offer) => ({
      ...offer,
      owned: (this.ownedBeats ?? []).includes(offer.key)
    }));
  }

  /// Takes a little money out of the wallet; nothing leaves when the wallet
  /// cannot cover it.
  spend(amount) {
    const cost = Math.max(0, Math.round(Number(amount) || 0));
    if (this.money < cost) return false;
    this.money -= cost;
    return true;
  }

  /// Step two: the beat. A lease is paid per track, an exclusive is bought
  /// once and stays in the artist's own library. Changing to another style
  /// clears writing that was done on the old one.
  chooseBeat(key, exclusive = false) {
    if (!this.draft) return { ok: false, reason: 'no-draft' };
    const offer = beatOfferById(key);
    if (!offer) return { ok: false, reason: 'no-beat' };

    const owned = (this.ownedBeats ?? []).includes(offer.key);
    const wantExclusive = Boolean(exclusive) && offer.exclusive > 0;
    const already = this.draft.beatKey === offer.key && this.draft.exclusive === wantExclusive;
    if (!already) {
      const price = wantExclusive ? (owned ? 0 : offer.exclusive) : offer.lease;
      if (!this.spend(price)) return { ok: false, reason: 'money', price };
      if (wantExclusive && !owned) this.ownedBeats = [...(this.ownedBeats ?? []), offer.key];
      this.draft.beatPaid = (Number(this.draft.beatPaid) || 0) + price;
    }

    if (this.draft.beatId !== offer.beat.id) {
      this.draft.bars = [];
      this.draft.hook = null;
      this.draft.intro = null;
      this.draft.bridge = null;
      this.draft.outro = null;
      this.draft.result = null;
    }

    this.draft.beatKey = offer.key;
    this.draft.beatId = offer.beat.id;
    this.draft.producerId = offer.producer.id;
    this.draft.exclusive = wantExclusive;
    this.draft.beatQuality = offer.quality;
    this.draft.stage = 'beat';
    this.save();
    return { ok: true, offer };
  }

  /// Step three: the writing — the verse's bars, the hook, and the sections
  /// around them. Writing again keeps everything already picked.
  writeDraft(patch = {}) {
    if (!this.draft) return null;
    if (patch.bars !== undefined) this.draft.bars = (patch.bars ?? []).slice(0, 4);
    if (patch.hook !== undefined) this.draft.hook = patch.hook;
    if (patch.intro !== undefined) this.draft.intro = patch.intro;
    if (patch.bridge !== undefined) this.draft.bridge = patch.bridge;
    if (patch.outro !== undefined) this.draft.outro = patch.outro;
    this.draft.stage = 'write';
    return this.draft;
  }

  /// How the writing reads right now, before it is recorded.
  lyricsNow() {
    if (!this.draft) return null;
    return lyricsOf(this.draft, this.draftBeat);
  }

  /// Step four: the room. A studio is paid for once per track.
  setStudio(id) {
    if (!this.draft) return { ok: false, reason: 'no-draft' };
    const studio = studioById(id);
    if (!studio) return { ok: false, reason: 'no-studio' };
    if (this.draft.studioId === id) return { ok: true };
    if (studio.cost > 0 && !this.spend(studio.cost)) {
      return { ok: false, reason: 'money', price: studio.cost };
    }
    this.draft.studioId = id;
    this.draft.stage = 'record';
    this.save();
    return { ok: true };
  }

  /// Records one more take, up to the limit. Every take rolls its own quality
  /// from the room and the artist's skill; the best one recorded so far is
  /// the default version until the artist picks another, so the first take is
  /// never forced once a better one is in.
  recordTake() {
    if (!this.draft || !this.draft.studioId) return null;
    if (this.draft.takes.length >= MAX_TAKES) return null;
    const take = rollTake(this, this.draft, this.draft.takes.length);
    this.draft.takes.push(take);
    const picked = this.draft.takePick;
    const valid = Number.isInteger(picked) && picked >= 0 && picked < this.draft.takes.length;
    if (!this.draft.takeManual || !valid) {
      this.draft.takePick = bestTakeIndex(this.draft.takes);
    }
    this.save();
    return take;
  }

  /// Marks one recorded take as the final version going to the mix.
  selectTake(index) {
    if (!this.draft) return { ok: false, reason: 'no-draft' };
    if (!Number.isInteger(index) || index < 0 || index >= this.draft.takes.length) {
      return { ok: false, reason: 'no-take' };
    }
    this.draft.takePick = index;
    this.draft.takeManual = true;
    this.save();
    return { ok: true, take: this.draft.takes[index] };
  }

  /// The optional extras and the space choices after recording. Nothing here
  /// is required: leaving every element off and every effect dry is a valid
  /// track, and a track without Ad-libs can still be great.
  setTrackExtras({ extras, reverb, delay } = {}) {
    if (!this.draft) this.newDraft();
    const draft = this.draft;

    if (extras && typeof extras === 'object') {
      const next = { ...defaultExtras(), ...(draft.extras ?? {}) };
      for (const element of TRACK_EXTRAS) {
        if (extras[element.id] !== undefined) next[element.id] = Boolean(extras[element.id]);
      }
      draft.extras = next;
    }

    const fx = { ...defaultFx(), ...(draft.fx ?? {}) };
    if (reverb !== undefined && REVERBS.some((item) => item.id === reverb)) fx.reverb = reverb;
    if (delay !== undefined && DELAYS.some((item) => item.id === delay)) fx.delay = delay;
    draft.fx = fx;
    draft.stage = 'elements';
    this.save();
    return draft;
  }

  /// The featured rapper: a verse is paid for when it is booked. Null takes
  /// the feature back off the track.
  setFeature(rivalId) {
    if (!this.draft) return { ok: false, reason: 'no-draft' };
    if (!rivalId) {
      this.draft.featureId = null;
      this.draft.featurePaid = 0;
      this.save();
      return { ok: true };
    }
    const rival = (this.rivals ?? []).find((r) => r.id === rivalId);
    if (!rival) return { ok: false, reason: 'no-rival' };
    if (this.draft.featureId === rival.id) return { ok: true };
    const price = featureCost(rival);
    if (!this.spend(price)) return { ok: false, reason: 'money', price };
    this.draft.featureId = rival.id;
    this.draft.featurePaid = (Number(this.draft.featurePaid) || 0) + price;
    this.save();
    return { ok: true };
  }

  /// Step five: the mixing engineer, paid once per track.
  setEngineer(id) {
    if (!this.draft) return { ok: false, reason: 'no-draft' };
    const engineer = ENGINEERS.find((e) => e.id === id);
    if (!engineer) return { ok: false, reason: 'no-engineer' };
    if (this.draft.engineerId === id) return { ok: true };
    if (engineer.cost > 0 && !this.spend(engineer.cost)) {
      return { ok: false, reason: 'money', price: engineer.cost };
    }
    this.draft.engineerId = id;
    this.save();
    return { ok: true };
  }

  /// Step six: the mastering engineer, paid once per track. Doing it
  /// yourself is free; a mastering room with a name has a price.
  setMasteringEngineer(id) {
    if (!this.draft) return { ok: false, reason: 'no-draft' };
    const engineer = masteringById(id);
    if (!engineer) return { ok: false, reason: 'no-engineer' };
    if (this.draft.masteringEngineerId === id) return { ok: true };
    if (engineer.cost > 0 && !this.spend(engineer.cost)) {
      return { ok: false, reason: 'money', price: engineer.cost };
    }
    this.draft.masteringEngineerId = id;
    this.save();
    return { ok: true };
  }

  /// The balance the mix is built in. Leaving it empty keeps the preset the
  /// track's genre asks for; picking one sets it by hand. It costs nothing:
  /// it is a decision about the sound, not a purchase.
  setMixPreset(id) {
    if (!this.draft) return { ok: false, reason: 'no-draft' };
    if (!id) {
      this.draft.mixPreset = null;
      this.save();
      return { ok: true };
    }
    const preset = mixPresetById(id);
    if (!preset) return { ok: false, reason: 'no-preset' };
    this.draft.mixPreset = preset.id;
    this.save();
    return { ok: true, preset };
  }

  /// The whole draft scored: everything that went into it added up.
  scoreDraft() {
    if (!this.draft) return null;
    this.draft.result = scoreTrack(this, this.draft);
    return this.draft.result;
  }

  /// The finished track, when the studio, a take and both the mixing and
  /// the mastering engineer are in.
  finishDraft() {
    if (!this.draft || !this.draft.beatKey) return null;
    if (!this.draft.studioId || !this.draft.takes.length) return null;
    if (!this.draft.engineerId || !this.draft.masteringEngineerId) return null;
    this.draft.result = scoreTrack(this, this.draft);
    return this.draft.result;
  }

  /// Builds the track out of the draft: released on its platforms, or
  /// saved unreleased in Songs with the status its production reached —
  /// Draft, In Progress, Completed or Ready for Release. A saved track
  /// keeps its own draft, so it can be opened again months or years later,
  /// finished and released then; nothing unreleased goes out on a platform.
  buildTrack(draft, mode, platforms, status = null, keepId = null) {
    const released = mode === 'released';
    const beat = draft.beatKey ? beatById(draft.beatId) : null;
    const producer = draft.producerId ? producerById(draft.producerId) : null;
    const feature = featureById(this, draft.featureId);
    const songwriters = (Array.isArray(draft.songwriters) ? draft.songwriters : ['self'])
      .map((id) => {
        if (id === 'self') return { id: 'self', name: this.name || 'خودت' };
        const writer = SONGWRITERS.find((entry) => entry.id === id);
        return writer ? { id: writer.id, name: writer.name } : null;
      })
      .filter(Boolean);
    const result = scoreTrack(this, draft);
    const beatName = beat?.name ?? '';

    // A crowded market means fewer ears for a first listen; a featured
    // rapper brings their own following along to the release.
    const open = released ? openFactor(this, trackGenre({ beatName }), this.day) : 1;
    const boost = feature ? featureBoost(feature, this.followers) : 1;
    const startReach = released ? Math.max(20, Math.round(INITIAL_REACH * open * boost)) : 0;

    return {
      id: Number.isInteger(keepId) && keepId > 0 ? keepId : this.nextTrackId++,
      title: (typeof draft.title === 'string' ? draft.title.trim() : '') || titleFromBars(draft.bars),
      coverArt: typeof draft.coverArt === 'string' ? draft.coverArt : null,
      explicit: Boolean(draft.explicit),
      beatName,
      beatId: beat?.id ?? null,
      producerId: producer?.id ?? null,
      producerName: producer?.name ?? '',
      exclusive: Boolean(draft.exclusive),
      genre: genreById(draft.genre) ? draft.genre : this.genre ?? 'rap',
      mood: draft.moodId,
      topic: draft.topicId,
      tempo: draft.tempoId,
      hook: draft.hook?.t ?? '',
      intro: draft.intro?.t ?? '',
      bridge: draft.bridge?.t ?? '',
      outro: draft.outro?.t ?? '',
      bars: (draft.bars ?? []).map((b) => b.t ?? ''),
      rhyme: result.rhyme,
      flow: result.flow,
      quality: result.quality,
      factors: {
        beat: result.beat,
        production: result.production,
        lyrics: result.lyrics,
        performance: result.performance,
        recording: result.recording,
        mix: result.mix,
        mastering: result.mastering,
        coherence: result.coherence,
        originality: result.originality,
        hook: result.hook,
        structure: result.structure,
        take: result.take,
        extras: result.extras,
        extrasBonus: result.extrasBonus,
        luck: result.luck
      },
      featureId: feature ? feature.id : null,
      featureName: feature ? feature.name : '',
      songwriterIds: songwriters.map((writer) => writer.id),
      songwriterNames: songwriters.map((writer) => writer.name),
      albumId: null,
      state: released ? 'released' : 'ready',
      status: released ? 'released' : cleanStatus(status ?? 'ready'),
      draft: released ? null : copyDraft(draft),
      platforms: released ? platforms : [],
      releasedDay: released ? this.day : null,
      savedDay: this.day,
      // The day the track was first saved into Songs: a track opened and
      // saved again keeps the day it was made.
      createdDay: this.day,
      streams: 0,
      earnings: 0,
      grossEarnings: 0,
      featureEarned: 0,
      saves: 0,
      playlists: 0,
      shares: 0,
      days: [],
      // Every release starts in front of the algorithm's small test group.
      reach: startReach,
      playlistReach: 0,
      verdict: null,
      recent: null,
      viral: [],
      viralReach: 0,
      stage: 'release',
      peakStreams: 0,
      adLeft: 0,
      adReach: 0,
      adSpend: 0,
      adListeners: 0,
      adStreams: 0,
      adEarned: 0,
      video: null,
      remixOf: null,
      versions: [],
      seconds: beat ? trackLength(beat) : 0
    };
  }

  /// Releases the draft as a single on the platforms picked for it. A track
  /// that was saved in Songs earlier takes its own place in the list, not a
  /// second copy beside itself.
  publishDraft(platformIds) {
    if (!this.draft || !this.draft.beatKey) return null;

    // A track goes out on the platforms picked for it, and only on platforms
    // the artist has an account on.
    const picked = (platformIds ?? []).filter((id) => this.joined[id]);
    const on = picked.length ? picked : this.joinedPlatforms().map((p) => p.id);
    if (!on.length) return null;

    const resumeId = Number.isInteger(this.draft.resumeId) ? this.draft.resumeId : null;
    const at = resumeId === null ? -1 : this.tracks.findIndex((t) => t.id === resumeId);
    const track = this.buildTrack(this.draft, 'released', on, null, at >= 0 ? resumeId : null);
    if (at >= 0) this.tracks.splice(at, 1);
    this.tracks.unshift(track);
    addFame(this, { credibility: Math.round(track.quality / 10) });
    this.draft = null;
    this.lastPublish = track;
    this.save();
    return track;
  }

  /// Saves the track being made into Songs without putting it out: no
  /// platform is picked, no album is asked for, and nothing goes out to a
  /// platform or the public stream. A track saved before it is finished
  /// stays in the status its production reached, editable and waiting to
  /// be finished or released later.
  saveDraft(status = null) {
    if (!this.draft) return null;
    const draft = this.draft;
    const title = typeof draft.title === 'string' ? draft.title.trim() : '';
    if (!title && !(draft.bars?.length)) return null;

    const wanted = status === null ? statusForDraft(draft) : cleanStatus(status);
    const resumeId = Number.isInteger(draft.resumeId) ? draft.resumeId : null;
    const at = resumeId === null ? -1 : this.tracks.findIndex((t) => t.id === resumeId);
    const track = this.buildTrack(draft, 'ready', [], wanted, at >= 0 ? resumeId : null);

    if (at >= 0) {
      const before = this.tracks[at];
      track.createdDay = Math.min(
        before.createdDay ?? before.savedDay ?? this.day,
        track.createdDay ?? this.day
      );
      this.tracks.splice(at, 1, track);
    } else this.tracks.unshift(track);
    this.draft = null;
    this.save();
    return track;
  }

  /// Opens an unreleased track from Songs back into production, at the
  /// screen where it was saved, with everything already done on it. The
  /// track keeps its place in Songs and its own id, so a release that
  /// already points at it still finds it when the track is saved again.
  resumeTrack(id) {
    const track = this.tracks.find((t) => t.id === id);
    if (!track || track.state !== 'ready' || !track.draft) return null;
    const draft = copyDraft(track.draft);
    if (!draft) return null;

    draft.resumeId = track.id;
    this.draft = draft;

    let scene = DRAFT_SCENES[draft.stage] ?? 'TrackSetup';
    if (scene === 'Result' && !(draft.result && draft.beatKey)) scene = 'Mix';
    if (scene === 'Mix' && !(draft.beatKey && draft.studioId && draft.takes?.length)) scene = 'Elements';
    if (scene === 'Elements' && !(draft.beatKey && draft.studioId && draft.takes?.length)) scene = 'Record';
    if (scene === 'Record' && !draft.beatKey) scene = 'Write';
    if (scene === 'Write' && !draft.beatKey) scene = 'BeatPick';
    return { scene, draft };
  }

  // ---- social feed and diss battles --------------------------------------

  /// Puts a post out on the feed: the fans answer it and the clout it earns
  /// is kept. One post a day is enough.
  post(text) {
    if (this.lastPostDay === this.day) return null;
    const post = postFor(this, text);

    this.posts = [post, ...(this.posts ?? [])].slice(0, POST_LIMIT);
    this.lastPostDay = this.day;
    addClout(this, post.clout);
    addFame(this, {
      popularity: Math.max(1, Math.round(post.likes / 70)),
      hype: 2
    });
    this.save();
    return post;
  }

  /// Moves meters by signed amounts — a lost battle takes some away where an
  /// add only ever gives.
  shiftMeters(owner, change) {
    if (!owner) return;
    if (!owner.meters) owner.meters = emptyMeters();
    if (!owner.meterChange) owner.meterChange = emptyMeters();

    for (const [id, delta] of Object.entries(change)) {
      const before = Number(owner.meters[id]) || 0;
      const next = Math.max(0, before + delta);
      owner.meters[id] = next;
      owner.meterChange[id] = (Number(owner.meterChange[id]) || 0) + (next - before);
    }
  }

  /// A diss battle with one of the rival rappers: the newest track's quality
  /// and the clout each side carries decide it. A win lifts the name and the
  /// followers; a loss takes some of both. One battle a day.
  battle(rivalId) {
    const rival = (this.rivals ?? []).find((r) => r.id === rivalId);
    if (!rival) return null;
    if (this.lastBattleDay === this.day) return null;

    const round = battleFor(this, rival);
    if (!round) return null;

    this.lastBattleDay = this.day;

    let followers = 0;
    let clout = 0;
    let fame = 0;

    if (round.won) {
      followers = Math.round(Math.min(6000, rival.followers * 0.04) + 12 + cloutOf(this) * 0.2);
      clout = 9;
      fame = Math.max(2, Math.round(2 + rival.fame / 40));
      this.shiftMeters(this, { popularity: fame, hype: 5 });
      rival.followers = Math.max(0, rival.followers - Math.round(rival.followers * 0.03));
      this.shiftMeters(rival, {
        popularity: -Math.max(1, Math.round(rival.fame / 80)),
        hype: -4
      });
    } else {
      followers = -Math.round(this.followers * 0.05);
      clout = -4;
      fame = -Math.max(1, Math.round(1 + (Number(this.latestTrack?.quality) || 0) / 60));
      this.shiftMeters(this, { popularity: fame, hype: -4 });
      rival.followers = Math.round(rival.followers * 1.02 + 8);
      this.shiftMeters(rival, { popularity: 2, hype: 3 });
    }

    this.followers = Math.max(0, this.followers + followers);
    addClout(this, clout);
    rival.fame = fameFrom(rival.meters);

    const record = {
      day: this.day,
      rivalId: rival.id,
      rivalName: rival.name,
      won: round.won,
      mine: round.mine,
      theirs: round.theirs,
      mineQuality: round.mineQuality,
      theirQuality: round.theirQuality,
      mineClout: round.mineClout,
      theirClout: round.theirClout,
      followers,
      fame,
      clout
    };
    this.battles = [record, ...(this.battles ?? [])].slice(0, BATTLE_LIMIT);
    this.save();
    return record;
  }

  // ---- platforms -------------------------------------------------------

  isJoined(id) {
    return Boolean(this.joined[id]);
  }

  joinedPlatforms() {
    return PLATFORMS.filter((p) => this.joined[p.id]);
  }

  isMonetized(id) {
    return Boolean(this.monetized?.[id]);
  }

  /// An account is free to open on any platform from the first day: a name is
  /// not what a platform asks for before someone can sign up.
  joinPlatform(id) {
    const platform = platformById(id);
    if (!platform || this.joined[id]) return false;
    this.joined[id] = true;
    this.monetized = this.monetized ?? {};
    this.monetized[id] = false;
    this.save();
    return true;
  }

  leavePlatform(id) {
    if (!this.joined[id]) return false;
    // Never off every platform at once: a track has to have somewhere to go.
    const on = Object.values(this.joined).filter(Boolean).length;
    if (on <= 1) return false;
    this.joined[id] = false;
    if (this.monetized) this.monetized[id] = false;
    this.save();
    return true;
  }

  /// What a platform's own account has done so far, and what it still owes:
  /// each of the figures is its own — streams, views, sales, monthly
  /// listeners, followers and income — and the platform's unit is the one it
  /// counts in.
  statsFor(id) {
    const stats = this.platformStats[id] ?? {};
    const platform = platformById(id);
    const num = (v) => Math.max(0, Math.round(Number(v) || 0));
    const unitKey = platform?.unitKey ?? 'streams';
    return {
      streams: num(stats.streams),
      views: num(stats.views),
      sales: num(stats.sales),
      listeners: num(stats.listeners),
      followers: num(stats.followers),
      units: num(stats[unitKey]),
      unitKey,
      earnings: num(stats.earnings),
      gross: num(stats.gross),
      net: num(stats.net),
      feature: num(stats.feature),
      pending: Math.round(Number(this.pending?.[id]?.amount) || 0)
    };
  }

  /// What a platform still asks for before the account can earn: its own
  /// conditions — a following, watch hours or views, a track that is the
  /// artist's own.
  monetizeGap(platform) {
    const need = platform?.monetize ?? {};
    const stats = this.platformStats?.[platform?.id] ?? {};
    const unitKey = platform?.unitKey ?? 'streams';
    return {
      tracks: need.tracks ? Math.max(0, need.tracks - this.releasedTracks.length) : 0,
      followers: need.followers
        ? Math.max(0, need.followers - (Number(stats.followers) || 0))
        : 0,
      units: need.units ? Math.max(0, need.units - (Number(stats[unitKey]) || 0)) : 0
    };
  }

  canMonetize(id) {
    const platform = platformById(id);
    if (!platform || !this.joined[id]) return false;
    const gap = this.monetizeGap(platform);
    return gap.tracks === 0 && gap.followers === 0 && gap.units === 0;
  }

  /// Turns earning on or off on a platform the artist has an account on. The
  /// conditions of the platform are what stand in the way, never the name.
  toggleMonetize(id) {
    const platform = platformById(id);
    if (!platform || !this.joined[id]) return false;
    this.monetized = this.monetized ?? {};
    if (this.monetized[id]) {
      this.monetized[id] = false;
      this.save();
      return true;
    }
    if (!this.canMonetize(id)) return false;
    this.monetized[id] = true;
    this.save();
    return true;
  }

  /// Pays out what the platforms have been holding once their own schedule
  /// has passed and their minimum is met.
  settle() {
    let paid = 0;
    this.pending = this.pending ?? {};
    for (const id of Object.keys(this.pending)) {
      const bucket = this.pending[id];
      if (!bucket || !(bucket.amount > 0)) continue;
      const platform = platformById(id);
      if (!platform) continue;
      const rule = platform.payout ?? { days: 7, min: 0 };
      if (this.day - bucket.since < rule.days) continue;
      if (bucket.amount < rule.min) continue;
      const amount = Math.round(bucket.amount);
      this.money += amount;
      paid += amount;
      delete this.pending[id];
    }
    this.finance = this.finance ?? { gross: 0, net: 0, feature: 0, paid: 0 };
    this.finance.paid += paid;
    return paid;
  }

  /// The newest awards ceremony the industry has held, or null when no
  /// year has closed yet.
  get latestAwards() {
    return this.awards?.[0] ?? null;
  }

  /// The ceremony the player has not opened yet, if there is one: the
  /// Studio's trophy carries a light for it.
  get unseenAwards() {
    const latest = this.latestAwards;
    return latest && !latest.seen ? latest : null;
  }

  /// Opens the newest ceremony: it is marked seen from now on and handed
  /// back to the screen.
  openAwards() {
    const latest = this.latestAwards;
    if (!latest) return null;
    if (!latest.seen) {
      latest.seen = true;
      this.save();
    }
    return latest;
  }

  /// One night on tour in a city: the tickets sell to the city's own fans and
  /// to the pull of the name, travel and the show are paid, and the night
  /// adds money, fans and fame. A city whose door is not open yet, or a show
  /// squeezed right after the last one, is refused or sells less.
  playShow(cityId) {
    return runTourShow(this, cityId);
  }

  /// Orders one item of the merch shop: the drop goes out today, the fans
  /// buy it by the following, the name and how fresh the item is, the money
  /// goes into the wallet and the shop's best-selling item brings new fans.
  /// One order a day.
  orderMerch(itemId) {
    return runMerchOrder(this, itemId);
  }

  /// Opens a limited edition on one merch item: a set count of pieces at a
  /// higher price, kept only a few days, sold apart from the normal stock
  /// and fresh again.
  startMerchLimited(itemId) {
    return runMerchLimited(this, itemId);
  }

  /// Opens a day sale on one merch item: a cut price for a few days that
  /// sells the item faster, sold apart from the normal stock and fresh
  /// again.
  startMerchSale(itemId) {
    return runMerchSale(this, itemId);
  }

  /// Orders a music video for one released track: the budget leaves the
  /// wallet now and the video takes its days in production.
  orderVideo(trackId, styleId, directorId) {
    return startVideo(this, trackId, styleId, directorId);
  }

  // One day passes: the listeners work through every released track and what
  // they actually played, saved and shared is what the day adds up to. The
  // day itself runs in the engine's own modules; this only moves the clock,
  // then what the platforms owe is settled when it is due.
  nextDay() {
    this.day += 1;
    // A video in production counts down first: the morning one comes out, the
    // day's simulation already lets it work for its track.
    advanceVideos(this);
    this.lastReport = runDay(this);
    rivalsDay(this);
    this.charts = buildCharts(this);
    // The awards read the year from the books the days write: the first day
    // of a new year holds the ceremony for the year that just ended.
    runAwards(this);
    const paid = this.settle();
    if (this.lastReport) this.lastReport.paid = paid;
    this.save();
    return this.lastReport;
  }

  /// One week passes, a day at a time: every one of the seven days runs its
  /// own course — tracks, rivals, viral waves, charts and payouts — so nothing
  /// that would have happened in the week is stepped over. What the week added
  /// up to is kept as its summary, set beside the week before it.
  nextWeek() {
    const reports = [];
    const beforeCharts = chartRanks(this.charts);
    const prevTotals = this.weekTotals ? { ...this.weekTotals } : null;
    for (let i = 0; i < 7; i += 1) reports.push(this.nextDay());
    this.lastWeek = reports;
    this.weekSummary = summarizeWeek(this, reports, { beforeCharts, prevTotals });
    this.weekTotals = { ...this.weekSummary.totals };
    this.save();
    return reports;
  }
}

// Re-exported so a screen holding a picked version can step to the next one
// without reaching into the release table itself.
export { nextVersion, versionName, RELEASE_TYPES, TEASER_HYPE, PROMO_HYPE, CHART_SIZE, COVER_STYLES };
