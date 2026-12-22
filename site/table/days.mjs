// Dates and streaks for the daily table. Pure functions: the page imports them
// and so do the tests. days is { 'y-m-d': { done: { right, calls } } }.

// Noon, so stepping back a day never trips over a clock change.
export const noon = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
export const back = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - n, 12);
export const keyOf = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

const played = (days, d) => !!days[keyOf(d)]?.done;

// Days in a row up to d, or up to the day before if d hasn't been played yet.
export function streak(days, d) {
  let n = 0, b = played(days, d) ? 0 : 1;
  while (played(days, back(d, b))) { n++; b++; }
  return n;
}

export function stats(days) {
  const done = Object.entries(days).filter(([, v]) => v.done);
  const at = done.map(([k]) => { const [y, m, d] = k.split('-'); return Date.UTC(y, m - 1, d) / 864e5; }).sort((a, b) => a - b);
  let best = 0, run = 0;
  at.forEach((d, i) => { run = i && d === at[i - 1] + 1 ? run + 1 : 1; best = Math.max(best, run); });
  const right = done.reduce((a, [, v]) => a + v.done.right, 0), calls = done.reduce((a, [, v]) => a + v.done.calls, 0);
  return { days: done.length, best, pct: calls ? Math.round((100 * right) / calls) : 0 };
}

// Adds this table's progress to what's saved now, which another tab may have
// changed since. A finished day is never replaced by one still being played.
export function record(days, key, entry) {
  return days[key]?.done && !entry.done ? days : { ...days, [key]: entry };
}
