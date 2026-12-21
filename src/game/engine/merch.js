// Merch: the shop the artist's own look is printed on. Every item is cut
// from the outfit the artist wears and priced on its own; the fans buy by
// what the following and the name carry and by how fresh the item is — a
// drop the fans have never seen sells at its best, while a drop that came
// out only days ago sells less until the item has rested and is fresh
// again. Every sale goes into the wallet, and the shop's best-selling item
// brings new fans with it. One order a day.
//
// An item can open a limited edition or a day sale: the limited edition is
// a set count of pieces at a higher price, kept only a few days; the day
// sale cuts the price for a few days and sells the item faster. Both are
// counted and paid apart from the normal stock, and both make the item
// fresh again.

import { addFame } from './fame.js';

export const MERCH_ITEMS = [
  { id: 'hoodie', name: 'هودی', note: 'اورسایز · پنبه‌ی سنگین', price: 48, weight: 0.42 },
  { id: 'tshirt', name: 'تیشرت', note: 'اسلیو کوتاه · نخ پنبه', price: 26, weight: 0.72 },
  { id: 'cap', name: 'کپ', note: 'لبه‌صاف · تنظیم‌دار', price: 20, weight: 0.58 },
  { id: 'poster', name: 'پوستر', note: 'لمینت · سایز بزرگ', price: 12, weight: 0.9 }
];

// The days an item rests before it is fresh again: a drop the fans saw
// today sells a little while it waits, and a full rest sells it at its best.
export const REST_DAYS = 6;
export const FRESH_FLOOR = 0.35;

// The limited edition: its own count of pieces at a higher price, kept
// only a few days, sized to about two drops of the item.
export const LIMITED_DAYS = 3;
export const LIMITED_PRICE_MULT = 1.8;
export const LIMITED_STOCK_DROPS = 2;
export const LIMITED_STOCK_MIN = 6;
export const LIMITED_STOCK_MAX = 150;

// The day sale: a few days at a cut price that sells the item faster.
export const SALE_DAYS = 3;
export const SALE_PCT = 25;
export const SALE_BOOST = 1.7;

export function merchItemById(id) {
  return MERCH_ITEMS.find((item) => item.id === id) ?? null;
}

function num(value) {
  return Math.max(0, Math.round(Number(value) || 0));
}

/// The limited edition as it is kept: the pieces left, how many it opened
/// with, what it sold and brought in, its own price and its last day.
function cleanLimited(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const stock = num(raw.stock);
  return {
    stock,
    total: Math.max(stock, num(raw.total ?? raw.stock)),
    sold: num(raw.sold),
    earned: num(raw.earned),
    price: num(raw.price),
    endDay: num(raw.endDay)
  };
}

/// The day sale as it is kept: its cut, what it sold and brought in and
/// its last day.
function cleanSale(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return {
    pct: Math.max(0, Math.min(90, num(raw.pct))),
    sold: num(raw.sold),
    earned: num(raw.earned),
    endDay: num(raw.endDay)
  };
}

export { cleanLimited, cleanSale };

/// What one item has done so far: how many sold, what they brought in, the
/// day it was last dropped, how many drops it has had, and its limited
/// edition and day sale when it has had one.
export function merchRecord(state, id) {
  const record = state?.merch?.[id] ?? {};
  return {
    sales: num(record.sales),
    earned: num(record.earned),
    dropDay: num(record.dropDay),
    drops: num(record.drops),
    limited: cleanLimited(record.limited),
    sale: cleanSale(record.sale)
  };
}

/// How fresh an item is today: a design the fans have never seen is at its
/// freshest, and a drop that came out days ago is fresh again once it has
/// rested.
export function freshnessFor(state, item) {
  const record = merchRecord(state, item?.id);
  if (!record.dropDay) return 1;
  const day = Math.max(1, Number(state?.day) || 1);
  const gap = Math.max(0, day - record.dropDay);
  return Math.min(1, FRESH_FLOOR + (gap / REST_DAYS) * (1 - FRESH_FLOOR));
}

/// How many fans a fresh item would draw today: the following the artist
/// has and the name they carry, in the item's own share.
export function merchDraw(state, item) {
  const followers = Math.max(0, Number(state?.followers) || 0);
  const fame = Math.max(0, Number(state?.fame) || 0);
  return (followers * 0.012 + fame * 0.42) * (Number(item?.weight) || 0.5);
}

/// The limited edition of an item that is still on today: pieces are left
/// and its last day has not passed.
export function activeLimited(state, item) {
  const day = Math.max(1, Number(state?.day) || 1);
  const limited = merchRecord(state, item?.id).limited;
  if (!limited || limited.stock <= 0 || limited.endDay < day) return null;
  return limited;
}

/// The day sale of an item that is still on today: its last day has not
/// passed.
export function activeSale(state, item) {
  const day = Math.max(1, Number(state?.day) || 1);
  const sale = merchRecord(state, item?.id).sale;
  if (!sale || sale.endDay < day) return null;
  return sale;
}

/// What a limited edition of this item would be if it opened today: a set
/// count of pieces at a higher price, kept only a few days.
export function limitedOffer(state, item) {
  const it = item ?? MERCH_ITEMS[0];
  const day = Math.max(1, Number(state?.day) || 1);
  const draw = merchDraw(state, it);
  const stock = Math.min(
    LIMITED_STOCK_MAX,
    Math.max(LIMITED_STOCK_MIN, Math.round(draw * LIMITED_STOCK_DROPS))
  );
  return {
    item: it,
    stock,
    price: Math.max(1, Math.round(Number(it.price) * LIMITED_PRICE_MULT)),
    endDay: day + LIMITED_DAYS - 1,
    days: LIMITED_DAYS
  };
}

/// What a day sale of this item would be if it opened today: a few days at
/// a cut price.
export function saleOffer(state, item) {
  const it = item ?? MERCH_ITEMS[0];
  const day = Math.max(1, Number(state?.day) || 1);
  return {
    item: it,
    pct: SALE_PCT,
    price: Math.max(1, Math.round(Number(it.price) * (1 - SALE_PCT / 100))),
    endDay: day + SALE_DAYS - 1,
    days: SALE_DAYS
  };
}

/// What ordering one item would bring today: how fresh it is, how many the
/// fans would buy and what that puts into the wallet. A limited edition
/// sells its own pieces first at its own price and the rest goes at the
/// normal price; a day sale sells the item faster at its cut price. One
/// order a day.
export function merchPlan(state, item) {
  const it = item ?? MERCH_ITEMS[0];
  const day = Math.max(1, Number(state?.day) || 1);
  const fresh = freshnessFor(state, it);
  const draw = merchDraw(state, it);
  const base = Math.max(0, Math.round(draw * fresh));
  const ordered = Math.max(0, Math.round(Number(state?.lastMerchDay) || 0)) === day;
  const limited = activeLimited(state, it);
  const sale = activeSale(state, it);
  const price = Number(it.price) || 0;

  const offer = limitedOffer(state, it);
  const onSale = saleOffer(state, it);

  let sold = base;
  let gross = base * price;
  let normalSold = base;
  let normalMoney = base * price;
  let limitedSold = 0;
  let limitedMoney = 0;
  let saleSold = 0;
  let saleMoney = 0;

  if (limited) {
    limitedSold = Math.min(limited.stock, base);
    normalSold = base - limitedSold;
    limitedMoney = limitedSold * limited.price;
    normalMoney = normalSold * price;
    gross = limitedMoney + normalMoney;
  } else if (sale) {
    saleSold = Math.round(base * SALE_BOOST);
    const cut = Math.max(1, Math.round(price * (1 - sale.pct / 100)));
    saleMoney = saleSold * cut;
    sold = saleSold;
    gross = saleMoney;
    normalSold = 0;
    normalMoney = 0;
  }

  return {
    item: it,
    fresh,
    draw,
    sold,
    gross,
    ordered,
    limited,
    sale,
    busy: Boolean(limited || sale),
    normalSold,
    normalMoney,
    limitedSold,
    limitedMoney,
    saleSold,
    saleMoney,
    limitedStock: offer.stock,
    limitedPrice: offer.price,
    limitedEndDay: offer.endDay,
    limitedDays: offer.days,
    salePct: onSale.pct,
    salePrice: onSale.price,
    saleEndDay: onSale.endDay,
    saleDays: onSale.days
  };
}

/// The shop's best-selling item: the one the fans have bought most of.
export function bestSeller(state) {
  let best = null;
  for (const item of MERCH_ITEMS) {
    const record = merchRecord(state, item.id);
    if (record.sales <= 0) continue;
    if (!best || record.sales > best.sales) best = { item, sales: record.sales };
  }
  return best;
}

/// Opens a limited edition on one item: a set count of pieces at its own
/// higher price for a few days, which makes the item fresh again.
export function startLimited(state, itemId) {
  const item = merchItemById(itemId);
  if (!item) return { ok: false, reason: 'item' };
  const day = Math.max(1, Number(state.day) || 1);
  if (activeLimited(state, item) || activeSale(state, item)) {
    return { ok: false, reason: 'busy', item };
  }
  const before = merchRecord(state, item.id);
  const offer = limitedOffer(state, item);
  state.merch = state.merch ?? {};
  state.merch[item.id] = {
    ...before,
    dropDay: Math.max(0, day - REST_DAYS),
    limited: {
      stock: offer.stock,
      total: offer.stock,
      sold: 0,
      earned: 0,
      price: offer.price,
      endDay: offer.endDay
    }
  };
  state.save();
  return { ok: true, item, limited: offer };
}

/// Opens a day sale on one item: a cut price for a few days that sells it
/// faster, which makes the item fresh again.
export function startSale(state, itemId) {
  const item = merchItemById(itemId);
  if (!item) return { ok: false, reason: 'item' };
  const day = Math.max(1, Number(state.day) || 1);
  if (activeLimited(state, item) || activeSale(state, item)) {
    return { ok: false, reason: 'busy', item };
  }
  const before = merchRecord(state, item.id);
  const offer = saleOffer(state, item);
  state.merch = state.merch ?? {};
  state.merch[item.id] = {
    ...before,
    dropDay: Math.max(0, day - REST_DAYS),
    sale: {
      pct: offer.pct,
      sold: 0,
      earned: 0,
      endDay: offer.endDay
    }
  };
  state.save();
  return { ok: true, item, sale: offer };
}

/// One order for one item: the drop goes out today, the fans buy it by the
/// following, the name and how fresh the item is, the money goes into the
/// wallet and the sale count grows. A limited edition's own pieces and a
/// day sale's own sales are counted and paid apart from the normal stock.
/// The shop's best-selling item brings new fans with its drop. A second
/// order on the same day is refused.
export function orderMerch(state, itemId) {
  const item = merchItemById(itemId);
  if (!item) return { ok: false, reason: 'item' };
  const day = Math.max(1, Number(state.day) || 1);
  if (Math.max(0, Math.round(Number(state.lastMerchDay) || 0)) === day) {
    return { ok: false, reason: 'day', item };
  }

  const plan = merchPlan(state, item);
  if (plan.sold <= 0) return { ok: false, reason: 'fans', item, fresh: plan.fresh };

  const before = merchRecord(state, item.id);
  const limited = plan.limited ? { ...plan.limited } : before.limited;
  const sale = plan.sale ? { ...plan.sale } : before.sale;
  const normalSold = plan.normalSold;
  const normalMoney = plan.normalMoney;
  const limitedSold = plan.limitedSold;
  const limitedMoney = plan.limitedMoney;
  const saleSold = plan.saleSold;
  const saleMoney = plan.saleMoney;

  if (plan.limited) {
    limited.stock = Math.max(0, limited.stock - limitedSold);
    limited.sold += limitedSold;
    limited.earned += limitedMoney;
  } else if (plan.sale) {
    sale.sold += saleSold;
    sale.earned += saleMoney;
  }

  const sales = before.sales + plan.sold;
  state.merch = state.merch ?? {};
  state.merch[item.id] = {
    sales,
    earned: before.earned + plan.gross,
    dropDay: day,
    drops: before.drops + 1,
    limited,
    sale
  };
  state.lastMerchDay = day;

  // The normal stock's money and the money of the limited edition or the
  // day sale go into the wallet apart from each other.
  let wallet = Math.max(0, Math.round(Number(state.money) || 0));
  if (normalMoney > 0) wallet += normalMoney;
  const specialMoney = limitedMoney + saleMoney;
  if (specialMoney > 0) wallet += specialMoney;
  state.money = Math.max(0, Math.round(wallet));

  // The best-selling item is the one no other item outsold: its drop brings
  // new fans along with the money.
  const top = MERCH_ITEMS.every(
    (other) => other.id === item.id || sales >= merchRecord(state, other.id).sales
  );
  let gainFollowers = 0;
  if (top) {
    gainFollowers = Math.max(1, Math.round(plan.sold * 0.05));
    state.followers = Math.max(0, Math.round(Number(state.followers) || 0)) + gainFollowers;
    addFame(state, {
      popularity: gainFollowers / 24,
      fanbase: gainFollowers / 14,
      hype: gainFollowers / 20
    });
  }
  state.save();

  return {
    ok: true,
    item,
    sold: plan.sold,
    money: plan.gross,
    normalSold,
    normalMoney,
    limitedSold,
    limitedMoney,
    saleSold,
    saleMoney,
    limited: plan.limited,
    sale: plan.sale,
    soldOut: Boolean(plan.limited && limited.stock <= 0),
    fresh: plan.fresh,
    top,
    followers: gainFollowers
  };
}
