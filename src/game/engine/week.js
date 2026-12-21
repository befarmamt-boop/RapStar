// The week in review: seven days of the career added up and set beside the
// week before — the streams, the fans who came, the income and what the
// platforms settled; the best day and the best track, the biggest move on the
// chart and the viral moments, and what each of the seven days streamed.

const MIN_DAY = 1;

/// Only the four figures of a week, clamped, so a stored week can be compared
/// with the one after it.
export function totalsOf(summary) {
  const t = summary?.totals ?? {};
  return {
    streams: Math.max(0, Math.round(Number(t.streams) || 0)),
    followers: Math.max(0, Math.round(Number(t.followers) || 0)),
    income: Math.max(0, Math.round(Number(t.income) || 0)),
    settled: Math.max(0, Math.round(Number(t.settled) || 0))
  };
}

export function cleanTotals(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return totalsOf({ totals: raw });
}

/// Where the artist's own tracks stand on the top chart today, kept so the
/// week can say which way they moved.
export function chartRanks(charts) {
  const out = {};
  for (const entry of charts?.top ?? []) {
    if (!entry?.mine) continue;
    out[entry.key] = {
      rank: Math.max(1, Math.round(Number(entry.rank) || 1)),
      title: entry.title ?? ''
    };
  }
  return out;
}

function change(now, before) {
  if (before === null || before === undefined) return null;
  const delta = now - before;
  const pct = before > 0 ? Math.round((delta / before) * 100) : null;
  return { delta, pct };
}

/// The move the week made on the chart: the biggest climb, else a new entry,
/// else the hardest fall, else a track that dropped off; nothing when the
/// chart stood still.
function moveOf(before, after) {
  const wasMap = before ?? {};
  const nowMap = after ?? {};
  const keys = new Set([...Object.keys(wasMap), ...Object.keys(nowMap)]);
  let up = null;
  let down = null;
  let fresh = null;
  let gone = null;

  for (const key of keys) {
    const was = wasMap[key] ?? null;
    const now = nowMap[key] ?? null;
    const title = now?.title || was?.title || 'ترک بی‌نام';
    if (was && now) {
      const delta = was.rank - now.rank;
      if (delta > 0 && (!up || delta > up.delta)) {
        up = { kind: 'up', key, title, from: was.rank, to: now.rank, delta };
      } else if (delta < 0 && (!down || delta < down.delta)) {
        down = { kind: 'down', key, title, from: was.rank, to: now.rank, delta };
      }
    } else if (!was && now) {
      if (!fresh || now.rank < fresh.to) {
        fresh = { kind: 'new', key, title, from: null, to: now.rank, delta: 0 };
      }
    } else if (was && !now) {
      if (!gone || was.rank < gone.from) {
        gone = { kind: 'out', key, title, from: was.rank, to: null, delta: 0 };
      }
    }
  }

  return up ?? fresh ?? down ?? gone ?? null;
}

/// Adds up one week from its seven reports: the totals and how they sit
/// beside the week before, the stream of every day, the best day and track,
/// the chart move and the viral moments.
export function summarizeWeek(state, reports, { beforeCharts = {}, prevTotals = null } = {}) {
  const list = Array.isArray(reports) ? reports : [];
  const totals = { streams: 0, followers: 0, income: 0, settled: 0 };
  const days = [];
  const trackStreams = new Map();
  const viral = [];
  let bestDay = null;

  for (const report of list) {
    const day = Math.max(MIN_DAY, Math.round(Number(report?.day) || MIN_DAY));
    const streams = Math.max(0, Math.round(Number(report?.streams) || 0));
    const followers = Math.max(0, Math.round(Number(report?.gained) || 0));
    const income = Math.max(0, Math.round(Number(report?.earnings) || 0));
    const settled = Math.max(0, Math.round(Number(report?.paid) || 0));

    totals.streams += streams;
    totals.followers += followers;
    totals.income += income;
    totals.settled += settled;
    days.push({ day, streams });
    if (!bestDay || streams > bestDay.streams) bestDay = { day, streams };

    for (const [id, record] of Object.entries(report?.tracks ?? {})) {
      const plays = Math.max(0, Math.round(Number(record?.streams) || 0));
      const key = String(id);
      trackStreams.set(key, (trackStreams.get(key) ?? 0) + plays);
    }

    for (const event of report?.viral ?? []) {
      if (event && typeof event === 'object') viral.push({ ...event });
    }
  }

  let bestTrack = null;
  for (const [id, streams] of trackStreams.entries()) {
    if (streams <= 0) continue;
    if (bestTrack && streams <= bestTrack.streams) continue;
    const track = (state?.tracks ?? []).find((t) => String(t.id) === id) ?? null;
    bestTrack = { id, title: track?.title || 'ترک بی‌نام', streams };
  }

  days.sort((a, b) => a.day - b.day);
  const fallbackDay = Math.max(MIN_DAY, Math.round(Number(state?.day) || MIN_DAY));
  const startDay = days.length ? days[0].day : Math.max(MIN_DAY, fallbackDay - 6);
  const endDay = days.length ? days[days.length - 1].day : fallbackDay;
  const weekNo = Math.max(1, Math.floor((endDay - 1) / 7) + 1);

  const prev = prevTotals && typeof prevTotals === 'object' ? cleanTotals(prevTotals) : null;

  return {
    week: weekNo,
    startDay,
    endDay,
    totals,
    changes: prev
      ? {
          streams: change(totals.streams, prev.streams),
          followers: change(totals.followers, prev.followers),
          income: change(totals.income, prev.income),
          settled: change(totals.settled, prev.settled)
        }
      : null,
    days,
    bestDay,
    bestTrack,
    chartMove: moveOf(beforeCharts, chartRanks(state?.charts)),
    viral
  };
}
