// The day the music moves: every released track goes in front of the
// listeners it reaches today — the artist's fans, the recommendation
// algorithm, the playlists it is on and any viral wave it is riding — and
// each listener decides for themselves what to do with it. What they played,
// saved and shared is what the day adds up to.
//
// Nothing here hands a track streams for being released or for being new: a
// track nobody played gets nothing, a new track can beat every one before it,
// and a weak track can flop no matter whose name is on it.

import { platformById } from '../data.js';
import {
  audienceFor,
  PLAYLIST_FADE,
  PLAYLIST_PULL,
  readOf,
  recommendFor
} from './discovery.js';
import { simulateListeners } from './listeners.js';
import { addToDay, appealOf, blankDay, emptyCounts, keepDay, nextStage } from './performance.js';
import { applyFollows } from './fanbase.js';
import { advanceFame, fameFrom } from './fame.js';
import { earningsFrom, splitStreams } from './revenue.js';
import { makeRng } from './chance.js';
import { viralFor } from './viral.js';
import { videoDay } from './video.js';
import { CLOUT_FADE } from './social.js';

export function runDay(state) {
  const day = state.day;
  const report = {
    day,
    streams: 0,
    earnings: 0,
    gross: 0,
    net: 0,
    feature: 0,
    gained: 0,
    fame: 0,
    platforms: {},
    tracks: {},
    sources: {},
    viral: []
  };
  const ledgerByPlatform = {};

  let follows = 0;
  let attention = 0;
  let completes = 0;
  let saves = 0;
  let qualityStreams = 0;

  for (const track of state.tracks) {
    // A track kept for a release has not been heard by anyone yet.
    if (track.state === 'ready') continue;
    const appeal = appealOf(track, day);
    const record = blankDay(day);

    for (const cohort of audienceFor(state, track, appeal)) {
      const part = simulateListeners({
        listeners: cohort.listeners,
        fit: cohort.fit,
        loyal: cohort.loyal,
        appeal,
        fame: state.fame,
        seed: `${day}|${track.id}|${cohort.source}`
      });

      record.sources[cohort.source] = part;
      addToDay(record, part);

      const source = report.sources[cohort.source] ?? emptyCounts();
      addToDay(source, part);
      report.sources[cohort.source] = source;
    }

    // A released music video brings its own views and its own shares every
    // day, fading as it gets older; the shares join the day's before the
    // social platforms count them in.
    let videoLift = null;
    if (track.video && track.video.state === 'released') {
      videoLift = videoDay(track.video, record, day, makeRng(`video|${day}|${track.id}`));
      record.shares += videoLift.shares;
    }

    const on = (track.platforms ?? []).map(platformById).filter(Boolean);
    // Only the platforms whose account can earn pay anything today; the rest
    // still put the track in front of their listeners.
    const monetized = new Set(
      on.filter((platform) => state.isMonetized?.(platform.id)).map((platform) => platform.id)
    );
    // On a fan-powered platform the fans themselves decide what a play is
    // worth, so how much they saved, shared and followed counts too.
    const engagement = Math.max(
      0,
      Math.min(
        1.4,
        ((record.saves + record.shares + record.follows * 2) / Math.max(1, record.streams)) * 4
      )
    );

    // What the track got on each platform it went out on, in that platform's
    // own unit: the streaming and video platforms share the plays between
    // them; TikTok, Instagram and X carry clips of it, so their views come
    // from what listeners shared and saved and from the noise it is making;
    // and Bandcamp sells it, a few of the people who heard it out buying a
    // copy.
    const playsOn = on.filter((p) => p.kind === 'stream' || p.kind === 'video');
    const units = splitStreams(record.streams, playsOn);
    const buzzing = (track.viral ?? []).some((e) => day - (Number(e.day) || 0) <= 3);
    const hypeNow = Number(state.meters?.hype) || 0;
    for (const platform of on) {
      if (platform.kind === 'social') {
        const rng = makeRng(`social|${platform.id}|${day}|${track.id}`);
        const base =
          record.shares * platform.reach +
          record.saves * platform.reach * 0.5 +
          record.streams * platform.reach * 0.03;
        units[platform.id] = Math.round(
          base *
            (0.8 + 0.4 * rng()) *
            (1 + Math.min(0.8, hypeNow / 160)) *
            (buzzing ? 1.5 : 1)
        );
      } else if (platform.kind === 'store') {
        const rng = makeRng(`sale|${platform.id}|${day}|${track.id}`);
        units[platform.id] = Math.round(
          (record.streams * 0.004 + record.saves * 0.12 + record.complete * 0.006) *
            (0.6 + 0.8 * rng())
        );
      }
    }

    // The video's own views land on the video platforms the track is out on,
    // split by how much of an audience each platform reaches, on top of what
    // the shares and saves brought them.
    if (videoLift && videoLift.views > 0) {
      const videoOn = on.filter((p) => p.kind === 'video' || p.kind === 'social');
      const videoWeight = videoOn.reduce((sum, p) => sum + (p.reach || 0), 0);
      if (videoWeight > 0) {
        for (const platform of videoOn) {
          units[platform.id] =
            (units[platform.id] || 0) +
            Math.round((videoLift.views * (platform.reach || 0)) / videoWeight);
        }
      }
    }

    const { earnings, gross, net, feature, byPlatform } = earningsFrom(units, {
      day,
      monetized,
      featureId: track.featureId,
      engagement
    });

    // What the day did on each platform the track went out on, kept with the
    // day itself so a release's platforms can be read back straight from it.
    record.platforms = {};
    for (const platform of on) {
      const money = byPlatform[platform.id];
      record.platforms[platform.id] = {
        units: Math.max(0, Math.round(Number(units[platform.id]) || 0)),
        earnings: Math.max(0, Math.round(Number(money?.earnings) || 0))
      };
    }

    // What the ad campaign put the track in front of today, and how much of
    // the money those listeners brought back.
    const ads = record.sources.ads;
    if (ads) {
      track.adListeners = (track.adListeners ?? 0) + ads.listeners;
      track.adStreams = (track.adStreams ?? 0) + ads.streams;
      if (record.streams > 0 && ads.streams > 0) {
        track.adEarned =
          (track.adEarned ?? 0) + Math.round((earnings * ads.streams) / record.streams);
      }
    }
    if ((Number(track.adLeft) || 0) > 0) track.adLeft = track.adLeft - 1;

    track.streams += record.streams;
    track.earnings += earnings;
    track.grossEarnings = (Number(track.grossEarnings) || 0) + gross;
    track.featureEarned = (Number(track.featureEarned) || 0) + feature;
    track.saves = (track.saves ?? 0) + record.saves;
    track.playlists = (track.playlists ?? 0) + record.playlists;
    track.shares = (track.shares ?? 0) + record.shares;
    if (videoLift) {
      track.video.views = (Number(track.video.views) || 0) + videoLift.views;
      track.video.shares = (Number(track.video.shares) || 0) + videoLift.shares;
    }

    // Where the track stands in its own life today, read from what the
    // numbers actually did — the algorithm and the viral engine both go by it.
    track.peakStreams = Math.max(Number(track.peakStreams) || 0, record.streams);
    track.stage = nextStage(track, record);

    // What the algorithm makes of the day, for tomorrow's recommended
    // audience, and how much the playlists the track got onto pull in.
    const read = readOf(track.recent, record);
    const decision = recommendFor(track, read);
    track.recent = read;
    track.reach = decision.reach;
    track.verdict = decision.verdict;
    record.verdict = decision.verdict;
    record.score = Math.round(decision.score * 1000) / 1000;
    track.playlistReach = Math.round(
      Math.max(0, Number(track.playlistReach) || 0) * PLAYLIST_FADE + record.playlists * PLAYLIST_PULL
    );

    // The viral engine reads the day after the algorithm has had its say: a
    // moment that fires lifts the reach the algorithm just set.
    const viral = viralFor(state, track, record);
    if (viral.events.length) report.viral.push(...viral.events);
    attention += viral.fame;

    keepDay(track, record);

    for (const [id, part] of Object.entries(byPlatform)) {
      const platform = platformById(id);
      const unitKey = platform?.unitKey ?? 'streams';
      const before = state.platformStats[id] ?? {};
      const num = (v) => Number(v) || 0;
      const total = {
        streams: num(before.streams) + (unitKey === 'streams' ? part.units : 0),
        views: num(before.views) + (unitKey === 'views' ? part.units : 0),
        sales: num(before.sales) + (unitKey === 'sales' ? part.units : 0),
        // Monthly listeners roll with the month: a slow average that only
        // the streaming platforms keep.
        listeners: (platform?.metrics ?? []).includes('listeners')
          ? Math.round(num(before.listeners) * 0.94 + part.units * 0.5)
          : num(before.listeners),
        // Each account grows its own following from the listeners it brings.
        followers:
          num(before.followers) + Math.round(part.units * (platform?.followerRate || 0)),
        earnings: num(before.earnings) + part.earnings,
        gross: num(before.gross) + part.gross,
        net: num(before.net) + part.net,
        feature: num(before.feature) + part.feature
      };
      state.platformStats[id] = total;

      // What the platform pulled reaches the artist's name too: views on a
      // video or social platform are noise in the air, a Bandcamp sale is a
      // listener who kept the track, and the account's new followers are
      // fans of the artist as well.
      if (platform?.kind === 'video' || platform?.kind === 'social') {
        attention += part.units * 0.004;
      }
      if (platform?.kind === 'store') saves += part.units * 0.5;
      follows += part.units * (platform?.followerRate || 0) * 0.2;

      // What the platform owes the artist waits for the platform's own
      // payout schedule before it reaches the wallet.
      if (part.earnings > 0) {
        state.pending = state.pending ?? {};
        const bucket = state.pending[id];
        state.pending[id] = {
          amount: (Number(bucket?.amount) || 0) + part.earnings,
          since: bucket?.since ?? day
        };
      }

      const seen = report.platforms[id] ?? { units: 0, earnings: 0, gained: 0 };
      seen.units += part.units;
      seen.earnings += part.earnings;
      seen.gross = (seen.gross || 0) + part.gross;
      seen.net = (seen.net || 0) + part.net;
      report.platforms[id] = seen;

      const row = ledgerByPlatform[id] ?? {
        units: 0,
        gross: 0,
        net: 0,
        feature: 0,
        earnings: 0
      };
      row.units += part.units;
      row.gross += part.gross;
      row.net += part.net;
      row.feature += part.feature;
      row.earnings += part.earnings;
      ledgerByPlatform[id] = row;
    }

    report.tracks[track.id] = record;
    report.streams += record.streams;
    report.earnings += earnings;
    report.gross += gross;
    report.net += net;
    report.feature += feature;
    follows += record.follows;
    completes += record.complete;
    saves += record.saves;
    qualityStreams += (Number(track.quality) || 0) * record.streams;
  }

  report.gained = applyFollows(state, Math.round(follows));

  // The name takes the day: each of the six meters keeps its own pace and
  // answers to what the day actually brought it.
  const fameBefore = fameFrom(state.meters);
  const quality = report.streams > 0 ? qualityStreams / report.streams / 100 : 0;
  const fameStep = advanceFame(state, {
    streams: report.streams,
    gained: report.gained,
    completes,
    saves,
    quality,
    attention
  });
  report.fame = fameFrom(state.meters) - fameBefore;
  state.fameLog = [
    ...(state.fameLog ?? []).slice(-39),
    { day, change: { ...fameStep.change } }
  ];
  // Clout fades a little every day it is not kept warm.
  state.clout = Math.max(0, (Number(state.clout) || 0) * CLOUT_FADE);

  // The day written into the books: what was made, what was kept from it,
  // and what each platform made of it. The money itself is not put in the
  // wallet here — it waits for the platform's payout and settles then.
  state.ledger = [
    ...(state.ledger ?? []),
    {
      day,
      gross: report.gross,
      net: report.net,
      feature: report.feature,
      earnings: report.earnings,
      byPlatform: ledgerByPlatform
    }
  ].slice(-14);
  state.finance = state.finance ?? { gross: 0, net: 0, feature: 0, paid: 0 };
  state.finance.gross += report.gross;
  state.finance.net += report.net;
  state.finance.feature += report.feature;

  return report;
}
