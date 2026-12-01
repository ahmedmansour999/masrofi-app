import { Category, Expense, Plan, Settings } from './models';
import { addDays, daysInMonth, monthKey, parseYmd } from './util';

export const sum = (xs: Expense[]) => xs.reduce((a, e) => a + e.amount, 0);
export const inMonth = (xs: Expense[], mk: string) => xs.filter(e => monthKey(e.date) === mk);
export const inRange = (xs: Expense[], from: string, to: string) => xs.filter(e => e.date >= from && e.date <= to);

export function weekStartSat(date: string): string { const d = parseYmd(date); const back = (d.getDay() + 1) % 7; return addDays(date, -back); }

export interface DayRow { date: string; day: number; total: number; topCat: string | null; high: boolean; count: number; }
export function dailyRows(xs: Expense[], mk: string, upTo: string): DayRow[] {
  const n = daysInMonth(mk); const rows: DayRow[] = [];
  const spendDays: number[] = [];
  for (let d = 1; d <= n; d++) {
    const date = `${mk}-${String(d).padStart(2, '0')}`;
    if (date > upTo) { rows.push({ date, day: d, total: 0, topCat: null, high: false, count: 0 }); continue; }
    const es = xs.filter(e => e.date === date);
    const by: Record<string, number> = {}; es.forEach(e => by[e.cat] = (by[e.cat] || 0) + e.amount);
    const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0];
    const total = sum(es); if (total > 0) spendDays.push(total);
    rows.push({ date, day: d, total, topCat: top ? top[0] : null, high: false, count: es.length });
  }
  const avg = spendDays.length ? spendDays.reduce((a, b) => a + b, 0) / spendDays.length : 0;
  const thr = avg * 1.5;
  if (spendDays.length >= 4) rows.forEach(r => { r.high = r.total > thr && r.total > 0; });
  return rows;
}

export function catTotals(xs: Expense[]): Record<string, number> { const o: Record<string, number> = {}; xs.forEach(e => o[e.cat] = (o[e.cat] || 0) + e.amount); return o; }

export interface CatStat { cat: Category; spent: number; limit: number; pct: number; state: 'none' | 'ok' | 'near' | 'over'; }
export function catStats(xs: Expense[], cats: Category[], alertPct: number): CatStat[] {
  const t = catTotals(xs);
  return cats.map(cat => {
    const spent = t[cat.id] || 0; const limit = cat.limit || 0; const pct = limit > 0 ? spent / limit * 100 : 0;
    const state = limit <= 0 ? 'none' : pct >= 100 ? 'over' : pct >= alertPct ? 'near' : 'ok';
    return { cat, spent, limit, pct, state } as CatStat;
  }).sort((a, b) => b.spent - a.spent);
}

export function weekdayAvg(xs: Expense[]): { wd: number; avg: number; days: number }[] {
  const byDate: Record<string, number> = {}; xs.forEach(e => byDate[e.date] = (byDate[e.date] || 0) + e.amount);
  const acc = Array.from({ length: 7 }, () => ({ s: 0, n: 0 }));
  Object.entries(byDate).forEach(([d, v]) => { const w = parseYmd(d).getDay(); acc[w].s += v; acc[w].n++; });
  const order = [6, 0, 1, 2, 3, 4, 5];
  return order.map(wd => ({ wd, avg: acc[wd].n ? acc[wd].s / acc[wd].n : 0, days: acc[wd].n }));
}

export function planSpent(plan: Plan, xs: Expense[]): number { return sum(xs.filter(e => e.plan === plan.id)); }
