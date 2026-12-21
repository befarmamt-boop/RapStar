// Scenario runner: the simulation put through its paces on fresh careers
// that never touch the player's save. Each scenario is played several times,
// each run a career of its own on its own days, so the numbers are not one
// lucky roll: an unknown artist, a rookie with a great track, a track that
// catches fire, a famous name on a weak song, a hit sliding into decline and
// an old track pulled back out of the tail.

import { GameState } from '../state.js';
import { metersFromFame } from './fame.js';
import { fa } from '../../ui/format.js';

export const RUNS = 3;

export const SCENARIOS = [
  { id: 'unknown', name: 'هنرمند ناشناس' },
  { id: 'rookie', name: 'تازه‌کار با ترک باکیفیت' },
  { id: 'viral', name: 'ترک ویروسی' },
  { id: 'flop', name: 'مشهور با ترک ضعیف' },
  { id: 'decline', name: 'افت محبوبیت' },
  { id: 'comeback', name: 'بازگشت غیرمنتظره' }
];

const BEAT = 'ترپ شبانه';

function base(run, name = 'آزمایش') {
  const gs = new GameState();
  gs.name = name;
  gs.genre = 'trap';
  gs.day = 1 + run * 13;
  // A scenario is the player's own road only: no other artists in the way.
  gs.rivals = [];
  gs.rivalsNews = [];
  return gs;
}

function addTrack(gs, quality, title = 'ترک آزمایشی') {
  const track = {
    id: gs.nextTrackId++,
    title,
    beatName: BEAT,
    bars: [],
    rhyme: Math.max(0, Math.min(100, Math.round(quality))),
    flow: Math.max(0, Math.min(100, Math.round(quality))),
    quality,
    platforms: ['spotify'],
    releasedDay: gs.day,
    streams: 0,
    earnings: 0,
    saves: 0,
    playlists: 0,
    shares: 0,
    days: [],
    reach: 60,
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
    seconds: 200
  };
  gs.tracks.unshift(track);
  return track;
}

function average(list) {
  if (!list.length) return 0;
  return Math.round(list.reduce((sum, value) => sum + value, 0) / list.length);
}

// A: an artist nobody knows, with an ordinary song.
function runUnknown(run) {
  const gs = base(run);
  const track = addTrack(gs, 42);
  for (let i = 0; i < 30; i += 1) gs.nextDay();
  return { streams: track.streams, peak: track.peakStreams, followers: gs.followers, stage: track.stage };
}

// B: a rookie with a very good track.
function runRookie(run) {
  const gs = base(run);
  const track = addTrack(gs, 92);
  for (let i = 0; i < 30; i += 1) gs.nextDay();
  return { streams: track.streams, peak: track.peakStreams, followers: gs.followers, stage: track.stage };
}

// C: a track that catches fire — rarely, never promised.
function runViral(run) {
  const gs = base(run);
  const track = addTrack(gs, 90);
  let hitAt = null;
  for (let i = 0; i < 60; i += 1) {
    gs.nextDay();
    if (hitAt === null && track.viral.length) {
      hitAt = track.viral[0].day - track.releasedDay;
    }
  }
  return { hitAt, peak: track.peakStreams, streams: track.streams };
}

// D: a famous name on a weak song.
function runFlop(run) {
  const gs = base(run);
  gs.followers = 8000;
  gs.meters = metersFromFame(180);
  const track = addTrack(gs, 25);
  for (let i = 0; i < 30; i += 1) gs.nextDay();
  return {
    streams: track.streams,
    peak: track.peakStreams,
    followers: gs.followers,
    reach: track.reach,
    stage: track.stage
  };
}

// E: a hit that slides into decline and settles into a long tail.
function runDecline(run) {
  const gs = base(run);
  gs.followers = 300;
  gs.meters = metersFromFame(30);
  const track = addTrack(gs, 80);

  let peak = 0;
  let tailAt = null;
  let tailStreams = 0;

  for (let i = 0; i < 150 && tailAt === null; i += 1) {
    gs.nextDay();
    peak = Math.max(peak, track.peakStreams);
    if (track.stage === 'tail') {
      tailAt = gs.day - track.releasedDay;
      tailStreams = track.days[track.days.length - 1]?.streams ?? 0;
    }
  }

  return { peak, tailAt, tailStreams, reached: tailAt !== null };
}

// F: an old track pulled back out of the tail by another moment.
function runComeback(run) {
  const gs = base(run);
  gs.followers = 300;
  gs.meters = metersFromFame(30);
  const track = addTrack(gs, 80);

  // Let the hit run its course and settle.
  for (let i = 0; i < 120; i += 1) gs.nextDay();

  const before = track.viral.length;
  let cameAt = null;
  let cameBack = false;
  let backStage = null;

  for (let i = 0; i < 240; i += 1) {
    gs.nextDay();
    if (cameAt === null && track.viral.length > before) {
      const event = track.viral[track.viral.length - 1];
      cameAt = event.day - track.releasedDay;
      cameBack = Boolean(event.comeback);
    }
    if (
      cameAt !== null &&
      (track.stage === 'growth' || track.stage === 'breakout' || track.stage === 'peak')
    ) {
      backStage = track.stage;
    }
  }

  return { cameAt, cameBack, backStage };
}

function scenarioUnknown(runs) {
  const list = [];
  for (let r = 0; r < runs; r += 1) list.push(runUnknown(r));

  const streams = average(list.map((x) => x.streams));
  const peak = average(list.map((x) => x.peak));
  const followers = average(list.map((x) => x.followers));
  const stayed = list.every((x) => x.stage === 'discovery');
  const good = stayed && streams < 600;

  return {
    id: 'unknown',
    name: 'هنرمند ناشناس',
    lines: [
      `۳۰ روز: ${fa(streams)} استریم · بیشترین روز ${fa(peak)} · طرفدار ${fa(followers)}`,
      stayed
        ? 'همه توی «کشف» موندن؛ کسی بی‌شهرت ترک رو نشناخت'
        : 'یکی از اجراها از کشف جلوتر رفت'
    ],
    good
  };
}

function scenarioRookie(runs) {
  const list = [];
  for (let r = 0; r < runs; r += 1) list.push(runRookie(r));

  const streams = average(list.map((x) => x.streams));
  const peak = average(list.map((x) => x.peak));
  const followers = average(list.map((x) => x.followers));
  const grew = list.every((x) => x.followers >= 30 && x.streams >= 1000 && x.stage !== 'discovery');

  return {
    id: 'rookie',
    name: 'تازه‌کار با ترک باکیفیت',
    lines: [
      `۳۰ روز: ${fa(streams)} استریم · بیشترین روز ${fa(peak)} · طرفدار ${fa(followers)}`,
      grew
        ? 'همه با ترک باکیفیت راه افتادن و از کشف گذشتن'
        : 'یکی از اجراها از کشف جلوتر نرفت'
    ],
    good: grew
  };
}

function scenarioViral(runs) {
  const list = [];
  for (let r = 0; r < runs; r += 1) list.push(runViral(r));

  const hits = list.filter((x) => x.hitAt !== null);
  const hitDays = hits.map((x) => x.hitAt);
  const peak = average((hits.length ? hits : list).map((x) => x.peak));

  return {
    id: 'viral',
    name: 'ترک ویروسی',
    lines: [
      hits.length
        ? `${fa(hits.length)} از ${fa(runs)} اجرا ویروسی شد · روز رویداد: ${fa(average(hitDays))} · بیشترین روز ${fa(peak)}`
        : `در ${fa(runs)} اجرا ویروسی نشد — اتفاقیه، نه تضمینی`,
      hits.length === runs
        ? 'هر بار ویروسی شد؛ شاید یه کم زیادی سخاوتمنده'
        : hits.length === 0
          ? 'هیچ‌کدوم ویروسی نشدن؛ شاید یه کم زیاد سخت‌گیره'
          : 'ویروسی شدن نه تضمینیه، نه محاله'
    ],
    good: hits.length > 0 && hits.length < runs
  };
}

function scenarioFlop(runs) {
  const list = [];
  for (let r = 0; r < runs; r += 1) list.push(runFlop(r));

  const streams = average(list.map((x) => x.streams));
  const peak = average(list.map((x) => x.peak));
  const dropped = list.every((x) => x.reach === 0 || x.stage === 'decline' || x.stage === 'tail');
  const good = dropped && streams < 3000;

  return {
    id: 'flop',
    name: 'مشهور با ترک ضعیف',
    lines: [
      `۳۰ روز: ${fa(streams)} استریم · بیشترین روز ${fa(peak)} · طرفدار ${fa(average(list.map((x) => x.followers)))}`,
      dropped
        ? 'الگوریتم کنارش گذاشت؛ شهرت هنرمند نجاتش نداد'
        : 'ترک ضعیف توی پیشنهادهای الگوریتم موند'
    ],
    good
  };
}

function scenarioDecline(runs) {
  const list = [];
  for (let r = 0; r < runs; r += 1) list.push(runDecline(r));

  const peak = average(list.map((x) => x.peak));
  const tail = average(list.map((x) => x.tailStreams));
  const at = average(list.map((x) => x.tailAt ?? 0));
  const fell = list.every((x) => x.reached);

  return {
    id: 'decline',
    name: 'افت محبوبیت',
    lines: [
      `اوج ${fa(peak)} استریم روزانه ← دنباله بلند ${fa(tail)} استریم (روز ${fa(at)})`,
      fell ? 'همه افت کردن و هسته‌ی طرفدارها یه جریان کوچیک نگه داشتن' : 'یکی از اجراها از اوج پایین نیومد'
    ],
    good: fell
  };
}

function scenarioComeback(runs) {
  const list = [];
  for (let r = 0; r < runs; r += 1) list.push(runComeback(r));

  const backs = list.filter((x) => x.cameAt !== null);
  const back = list.filter((x) => x.backStage);

  return {
    id: 'comeback',
    name: 'بازگشت غیرمنتظره',
    lines: [
      backs.length
        ? `${fa(backs.length)} از ${fa(runs)} اجرا برگشت · روز بازگشت: ${fa(average(backs.map((x) => x.cameAt)))}`
        : `در ${fa(runs)} اجرا برنگشت — بازگشت هم اتفاقیه`,
      back.length
        ? 'بعد از بازگشت دوباره به رشد و انفجار رسید'
        : 'بعد از بازگشت از کشف جلوتر نرفت'
    ],
    good: backs.length > 0 && back.length > 0
  };
}

/// Runs all six scenarios on their own careers and reports what the system
/// did with each one.
export function runScenarios(times = RUNS) {
  const runs = Math.max(1, Math.min(5, Math.round(Number(times) || RUNS)));

  return [
    scenarioUnknown(runs),
    scenarioRookie(runs),
    scenarioViral(runs),
    scenarioFlop(runs),
    scenarioDecline(runs),
    scenarioComeback(runs)
  ];
}
