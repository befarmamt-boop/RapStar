// Live touring: the artist takes the stage in city after city. Each city has
// a venue with its own capacity, the following it asks for and the name it
// asks for, tickets sold at the city's own price to the fans of that city
// and to the pull of the artist's name, and travel and the show cost what
// they cost. The night itself adds money, fans and fame. Two nights too
// close together leave the tour tired, and a tired night sells less.

import { addFame } from './fame.js';

// The cities on the tour. A bigger room asks for more following and more
// fame; each city keeps its own ticket price, its own travel and show cost
// and its own share of the artist's fans.
export const CITIES = [
  { id: 'tehran', name: 'تهران', venue: 'سالن شب', capacity: 2200, fans: 8000, fame: 260, ticket: 6, travel: 200, show: 1400, share: 0.2 },
  { id: 'mashhad', name: 'مشهد', venue: 'سالن آفتاب', capacity: 1500, fans: 5500, fame: 180, ticket: 5, travel: 130, show: 800, share: 0.13 },
  { id: 'isfahan', name: 'اصفهان', venue: 'سالن زاینده', capacity: 1200, fans: 4200, fame: 140, ticket: 5, travel: 100, show: 680, share: 0.11 },
  { id: 'shiraz', name: 'شیراز', venue: 'سالن حافظ', capacity: 1000, fans: 3400, fame: 115, ticket: 5, travel: 95, show: 560, share: 0.1 },
  { id: 'tabriz', name: 'تبریز', venue: 'سالن ارک', capacity: 900, fans: 2800, fame: 95, ticket: 4, travel: 90, show: 480, share: 0.09 },
  { id: 'karaj', name: 'کرج', venue: 'سالن مهر', capacity: 700, fans: 2200, fame: 75, ticket: 4, travel: 55, show: 360, share: 0.08 },
  { id: 'ahvaz', name: 'اهواز', venue: 'سالن کارون', capacity: 600, fans: 1800, fame: 65, ticket: 4, travel: 80, show: 320, share: 0.07 },
  { id: 'rasht', name: 'رشت', venue: 'سالن ساحل', capacity: 500, fans: 1400, fame: 55, ticket: 4, travel: 70, show: 260, share: 0.06 },
  { id: 'kermanshah', name: 'کرمانشاه', venue: 'سالن بیستون', capacity: 400, fans: 1100, fame: 45, ticket: 3, travel: 70, show: 220, share: 0.05 },
  { id: 'yazd', name: 'یزد', venue: 'سالن کویر', capacity: 300, fans: 800, fame: 35, ticket: 3, travel: 60, show: 180, share: 0.04 }
];

// How long the tour needs between two nights, and how much of a room the
// tiredness can take away when the next night comes straight after one.
export const REST_DAYS = 7;
export const TIRED_SELL = 0.45;

export function cityById(id) {
  return CITIES.find((city) => city.id === id) ?? null;
}

/// How tired the tour is today: 0 after a week's rest, rising to 1 on the
/// day of the last show. Two nights close together sell less.
export function fatigueFor(state) {
  const last = Number(state?.lastShowDay) || 0;
  if (!last) return 0;
  const day = Math.max(1, Number(state?.day) || 1);
  const since = Math.max(0, day - last);
  if (since >= REST_DAYS) return 0;
  return Math.max(0, Math.min(1, (REST_DAYS - since) / REST_DAYS));
}

/// What one night in this city would be today: how many tickets sell, what
/// the room brings after travel and the show, and whether the city's door is
/// open to this artist yet.
export function tourPlan(state, city) {
  const c = city ?? CITIES[0];
  const capacity = Math.max(1, Number(c.capacity) || 1);
  const followers = Math.max(0, Number(state?.followers) || 0);
  const fame = Math.max(0, Number(state?.fame) || 0);
  const fansHere = Math.round(followers * (Number(c.share) || 0));

  // The city's own fans come first, and the name reaches past them: the
  // higher the fame, the more of the city turns out.
  const draw = fansHere * (0.55 + Math.min(1, fame / 600)) + fame * 0.6;
  const fatigue = fatigueFor(state);
  const fill = Math.max(0, Math.min(1, (draw / capacity) * (1 - TIRED_SELL * fatigue)));
  const sold = Math.round(capacity * fill);
  const gross = sold * (Number(c.ticket) || 0);
  const cost = (Number(c.travel) || 0) + (Number(c.show) || 0);
  const income = gross - cost;
  const open =
    followers >= (Number(c.fans) || 0) && fame >= (Number(c.fame) || 0);

  return { city: c, capacity, fansHere, draw, fatigue, fill, sold, gross, cost, income, open };
}

/// One night on tour: the tickets sell, travel and the show are paid, and
/// the night adds money, fans and fame to the artist. A show too close to
/// the last one sells less; the city's door has to be open first.
export function playShow(state, cityId) {
  const city = cityById(cityId);
  if (!city) return { ok: false, reason: 'city' };

  const plan = tourPlan(state, city);
  if (!plan.open) return { ok: false, reason: 'gate', plan };

  const gainFollowers = Math.max(1, Math.round(plan.sold * 0.04));
  const gains = {
    popularity: plan.sold / 120 + gainFollowers / 40,
    credibility: plan.sold / 400,
    fanbase: gainFollowers / 16,
    hype: plan.sold / 160,
    media: plan.sold / 300
  };

  const before = Math.max(0, Number(state.fame) || 0);
  addFame(state, gains);
  const gainFame = Math.max(0, state.fame - before);

  state.followers = Math.max(0, Math.round(Number(state.followers) || 0)) + gainFollowers;
  state.money = Math.max(0, Math.round((Number(state.money) || 0) + plan.income));
  state.lastShowDay = Math.max(1, Number(state.day) || 1);
  state.save();

  return {
    ok: true,
    plan,
    followers: gainFollowers,
    fame: gainFame,
    money: plan.income
  };
}
