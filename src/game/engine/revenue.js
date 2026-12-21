// Revenue Calculation: how each platform pays for the plays it got. The rules
// are not the same everywhere — a video platform pays an RPM on its monetized
// views, a streaming platform out of a shared pool (streamshare), and a
// fan-powered platform by how much the fans actually put into it. Every
// platform keeps its own cut, a featured collaborator takes their share, and
// only what is left over goes to the artist — waiting on the platform's own
// payout schedule before it reaches the wallet.

import { platformById } from '../data.js';
import { makeRng } from './chance.js';
import { FEATURE_SHARE } from './production.js';

/// Splits a track's streams between the platforms it went out on.
export function splitStreams(streams, platforms) {
  const total = Math.max(0, Math.round(streams));
  const out = {};
  if (total === 0 || !platforms || platforms.length === 0) return out;

  const weight = platforms.reduce((sum, p) => sum + (p.reach || 0), 0);
  if (weight <= 0) return out;

  let given = 0;
  platforms.forEach((platform, i) => {
    let share;
    if (i === platforms.length - 1) {
      share = total - given;
    } else {
      share = Math.round((total * (platform.reach || 0)) / weight);
      share = Math.max(0, Math.min(total - given, share));
    }
    out[platform.id] = share;
    given += share;
  });

  return out;
}

/// What one stream pays today on this platform. The pool moves with the
/// market, the listeners' region and the premium/free mix move it a little
/// more, and a fan-powered platform pays more when its fans really engage
/// with the track. Under RPM the same figure is what a thousand monetized
/// views pay.
export function dayRate(platform, day, engagement = 0) {
  const rng = makeRng(`rate|${platform.id}|${day}`);
  const pool = 0.82 + 0.36 * rng();
  const region = 0.88 + 0.24 * rng();
  const mix = 0.9 + 0.2 * rng();

  if (platform.model === 'fanpowered') {
    const power = 0.35 + 0.9 * Math.max(0, Math.min(1.4, engagement));
    return platform.perStream * pool * power;
  }
  if (platform.model === 'sales') {
    // A sale pays the price of a copy, give or take what the store sells it for.
    return platform.perStream * (0.92 + 0.16 * rng());
  }
  return platform.perStream * pool * region * mix;
}

/// What the day's units paid on each platform — streams on a streaming
/// platform, views on a video or social one, sales on a store: the gross the
/// platform's money made, its own cut, the collaborator's share, and what the
/// artist keeps. A platform that cannot earn yet still counts its units but
/// pays nothing.
export function earningsFrom(
  unitsByPlatform,
  { day = 1, monetized = null, featureId = null, engagement = 0 } = {}
) {
  const byPlatform = {};
  let earnings = 0;
  let grossTotal = 0;
  let netTotal = 0;
  let featureTotal = 0;

  for (const [id, units] of Object.entries(unitsByPlatform)) {
    const platform = platformById(id);
    if (!platform) continue;

    const on = !monetized || monetized.has(id);
    const rate = dayRate(platform, day, engagement);
    const gross = on ? Math.round(units * rate) : 0;
    const net = Math.round(gross * (platform.share ?? 1));
    const feature = featureId ? Math.round(net * FEATURE_SHARE) : 0;
    const artist = net - feature;

    byPlatform[id] = { units, gross, net, feature, earnings: artist };
    earnings += artist;
    grossTotal += gross;
    netTotal += net;
    featureTotal += feature;
  }

  return { earnings, gross: grossTotal, net: netTotal, feature: featureTotal, byPlatform };
}
