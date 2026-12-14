import { daysInMonth, emptyDayView, fmt1, iso, monthWeeks } from './statsHelpers.js';

export { fmt1 };

// Valoarea unui obicei într-o zi: număr (0 = nefăcut).
export function habitValue(habit, day) {
  const v = day?.v?.[habit.id];
  if (v === undefined || v === null || v === false) return 0;
  if (v === true) return 1;
  return Number(v) || 0;
}

export function isDone(habit, day) {
  const v = habitValue(habit, day);
  return habit.kind === 'rating5' ? v >= 3 : v > 0;
}

// Scorul zilei: obiceiurile zilnice contează mereu,
// cele fără program sau de N ori pe săptămână doar când sunt făcute.
export function dayScore(habits, day) {
  let total = 0;
  let done = 0;
  for (const h of habits) {
    const d = isDone(h, day);
    if (h.freq === 'daily') { total++; if (d) done++; }
    else if (d) { total++; done++; }
  }
  return { total, done, pct: total ? Math.round((done * 100) / total) : 0 };
}

// Zilele lunii care au trecut (până azi) și în care obiceiul exista.
export function monthContext(y, m, today) {
  const n = daysInMonth(y, m);
  const dates = [];
  for (let d = 1; d <= n; d++) dates.push(iso(new Date(y, m, d)));
  const elapsed = dates.filter((s) => s <= today);
  return { n, dates, elapsed, weeks: monthWeeks(y, m) };
}

export function habitMonth(habit, ctx, days) {
  const active = ctx.elapsed.filter((s) => !habit.start || s >= habit.start);
  const values = active.map((s) => habitValue(habit, days[s] || emptyDayView));
  const doneDays = active.filter((s) => isDone(habit, days[s] || emptyDayView)).length;
  const sum = values.reduce((a, b) => a + b, 0);
  const rated = values.filter((v) => v > 0);
  return {
    active,
    count: doneDays,
    pct: active.length ? Math.round((doneDays * 100) / active.length) : 0,
    sum,
    avg: rated.length ? rated.reduce((a, b) => a + b, 0) / rated.length : 0,
    rated,
  };
}

export function numberSeries(ctx, days, pick) {
  return ctx.elapsed
    .map((s) => ({ date: s, v: pick(days[s] || emptyDayView) }))
    .filter((x) => x.v !== null && x.v !== undefined && x.v !== '');
}

export function avg(arr) {
  return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
}
