import { Injectable, computed, effect, signal } from '@angular/core';
import { AppData, CURRENCIES, Category, DEFAULT_CATEGORIES, Expense, Plan, Settings } from './models';
import { DICT } from './i18n';
import { sampleData } from './demo';
import * as A from './analytics';
import { addDays, daysInMonth, monthKey, shiftMonth, uid, ymd } from './util';

const KEY = 'masrofi.v1';

function defaults(): AppData {
  const lang = 'ar';
  return { v: 1, settings: { lang, currency: 'EGP', budget: 0, alertPct: 80, dark: false }, categories: DEFAULT_CATEGORIES.map(c => ({ ...c })), expenses: [], plans: [] };
}
function load(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaults();
    const d = JSON.parse(raw) as AppData;
    if (!d || d.v !== 1) return defaults();
    return { ...defaults(), ...d, settings: { ...defaults().settings, ...d.settings } };
  } catch { return defaults(); }
}

export interface Alert { level: 'near' | 'over' | 'info'; text: string; }
export interface Suggestion { icon: string; text: string; save: number; }

@Injectable({ providedIn: 'root' })
export class Store {
  private data = signal<AppData>(load());
  readonly settings = computed(() => this.data().settings);
  readonly categories = computed(() => this.data().categories);
  readonly expenses = computed(() => this.data().expenses);
  readonly plans = computed(() => this.data().plans);
  readonly today = signal(ymd(new Date()));
  readonly month = computed(() => monthKey(this.today()));
  readonly lang = computed(() => this.settings().lang);
  readonly isRtl = computed(() => this.lang() === 'ar');
  readonly saveError = signal('');
  // UI state
  readonly sheet = signal<{ kind: 'expense' | 'plan' | 'cat'; id?: string; plan?: string } | null>(null);
  readonly toast = signal<{ text: string; undo?: () => void } | null>(null);

  constructor() {
    effect(() => {
      const d = this.data();
      try { localStorage.setItem(KEY, JSON.stringify(d)); this.saveError.set(''); } catch { this.saveError.set('storage'); }
    });
    effect(() => {
      const s = this.settings();
      document.documentElement.lang = s.lang; document.documentElement.dir = s.lang === 'ar' ? 'rtl' : 'ltr';
      document.body.classList.toggle('dark', s.dark);
      document.title = s.lang === 'ar' ? 'مصروفي' : 'Masrofi';
      const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', s.dark ? '#0b1220' : '#0f766e');
    });
    setInterval(() => { const t = ymd(new Date()); if (t !== this.today()) this.today.set(t); }, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.today.set(ymd(new Date())); });
  }

  // ---- i18n / format
  t(key: string, params?: Record<string, string | number>): string {
    const e = DICT[key]; let s = e ? e[this.lang()] : key;
    if (params) for (const k of Object.keys(params)) s = s.replace(new RegExp('\\{' + k + '\\}', 'g'), String(params[k]));
    return s;
  }
  num(n: number, d = 0): string { return (Math.round(n * 10 ** d) / 10 ** d).toLocaleString('en-US', { maximumFractionDigits: d }); }
  cur(): string { const c = CURRENCIES[this.settings().currency] || CURRENCIES['EGP']; return c[this.lang()]; }
  money(n: number): string { const sym = this.cur(); const v = this.num(n, Math.abs(n) < 10 && n % 1 !== 0 ? 1 : 0); return /^[$€]$/.test(sym) ? sym + v : v + ' ' + sym; }
  catName(id: string | null | undefined): string { const c = this.categories().find(x => x.id === id); return c ? c[this.lang()] : (this.lang() === 'ar' ? 'أخرى' : 'Other'); }
  catOf(id: string | null | undefined): Category { return this.categories().find(x => x.id === id) || this.categories().find(x => x.id === 'other') || this.categories()[0]; }
  dayLabel(date: string): string {
    const d = new Date(date + 'T00:00:00');
    if (date === this.today()) return this.t('today');
    if (date === addDays(this.today(), -1)) return this.lang() === 'ar' ? 'امبارح' : 'Yesterday';
    return d.toLocaleDateString(this.lang() === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
  }
  monthLabel(mk: string): string { const [y, m] = mk.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString(this.lang() === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { month: 'long', year: 'numeric' }); }
  wd(i: number): string { return this.t('weekday' + i); }

  // ---- mutations
  private patch(fn: (d: AppData) => AppData) { this.data.update(fn); }
  setSettings(p: Partial<Settings>) { this.patch(d => ({ ...d, settings: { ...d.settings, ...p } })); }
  saveExpense(e: Omit<Expense, 'id'> & { id?: string }): string[] {
    const before = this.catSnapshot();
    const id = e.id || uid();
    const full: Expense = { id, amount: e.amount, cat: e.cat, note: e.note, date: e.date, plan: e.plan || undefined };
    this.patch(d => ({ ...d, expenses: d.expenses.some(x => x.id === id) ? d.expenses.map(x => x.id === id ? full : x) : [...d.expenses, full] }));
    return this.crossed(before, full);
  }
  private catSnapshot() { const mk = this.month(); return A.catStats(A.inMonth(this.expenses(), mk), this.categories(), this.settings().alertPct); }
  private crossed(before: A.CatStat[], e: Expense): string[] {
    if (monthKey(e.date) !== this.month()) return [];
    const after = this.catSnapshot(); const out: string[] = [];
    const rank = { none: 0, ok: 0, near: 1, over: 2 } as const;
    for (const a of after) { const b = before.find(x => x.cat.id === a.cat.id); if (b && rank[a.state] > rank[b.state] && a.cat.id === e.cat) out.push(a.state === 'over' ? `${this.t('toast_over')} ${a.cat[this.lang()]}` : `${this.t('toast_near')} ${Math.round(a.pct)}% ${this.lang() === 'ar' ? 'من حد' : 'of'} ${a.cat[this.lang()]}`); }
    return out;
  }
  deleteExpense(id: string) {
    const old = this.expenses().find(e => e.id === id); if (!old) return;
    this.patch(d => ({ ...d, expenses: d.expenses.filter(e => e.id !== id) }));
    this.showToast(this.t('deleted'), () => this.patch(d => ({ ...d, expenses: [...d.expenses, old] })));
  }
  savePlan(p: Omit<Plan, 'id'> & { id?: string }) { const id = p.id || uid(); const full = { ...p, id } as Plan; this.patch(d => ({ ...d, plans: d.plans.some(x => x.id === id) ? d.plans.map(x => x.id === id ? full : x) : [...d.plans, full] })); }
  togglePlan(id: string) { this.patch(d => ({ ...d, plans: d.plans.map(p => p.id === id ? { ...p, done: !p.done } : p) })); }
  deletePlan(id: string) { const old = this.plans().find(p => p.id === id); this.patch(d => ({ ...d, plans: d.plans.filter(p => p.id !== id), expenses: d.expenses.map(e => e.plan === id ? { ...e, plan: undefined } : e) })); if (old) this.showToast(this.t('deleted'), () => this.patch(d => ({ ...d, plans: [...d.plans, old] }))); }
  saveCat(c: Omit<Category, 'color'> & { color?: string }) {
    const palette = ['#f97316', '#0ea5e9', '#8b5cf6', '#ec4899', '#14b8a6', '#eab308', '#ef4444', '#22c55e'];
    this.patch(d => {
      const exists = d.categories.find(x => x.id === c.id);
      if (exists) return { ...d, categories: d.categories.map(x => x.id === c.id ? { ...x, ...c, color: x.color } : x) };
      return { ...d, categories: [...d.categories.filter(x => x.id !== 'other'), { ...c, color: c.color || palette[d.categories.length % palette.length], kw: [] } as Category, ...d.categories.filter(x => x.id === 'other')] };
    });
  }
  deleteCat(id: string) { if (id === 'other') return; this.patch(d => ({ ...d, categories: d.categories.filter(c => c.id !== id), expenses: d.expenses.map(e => e.cat === id ? { ...e, cat: 'other' } : e) })); }
  loadSample() { const d = sampleData(this.lang(), this.today()); this.data.set({ ...d, settings: { ...d.settings, dark: this.settings().dark } }); }
  wipe() { const s = this.settings(); this.data.set({ ...defaults(), settings: { ...s, budget: 0 } }); }
  importJson(txt: string): boolean {
    try { const d = JSON.parse(txt) as AppData; if (!d || d.v !== 1 || !Array.isArray(d.expenses) || !Array.isArray(d.categories)) return false; this.data.set({ ...defaults(), ...d, settings: { ...defaults().settings, ...d.settings }, plans: d.plans || [] }); return true; } catch { return false; }
  }
  exportJson(): string { return JSON.stringify(this.data(), null, 2); }
  exportCsv(): string {
    const esc = (s: string) => /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    const rows = [['date', 'amount', 'category', 'note', 'plan_item']];
    [...this.expenses()].sort((a, b) => a.date.localeCompare(b.date)).forEach(e => rows.push([e.date, String(e.amount), this.catOf(e.cat).en, e.note, this.plans().find(p => p.id === e.plan)?.name || '']));
    return '\ufeff' + rows.map(r => r.map(esc).join(',')).join('\n');
  }
  showToast(text: string, undo?: () => void) { this.toast.set({ text, undo }); setTimeout(() => { if (this.toast()?.text === text) this.toast.set(null); }, undo ? 5000 : 2600); }

  // ---- derived analytics (current month)
  readonly monthExpenses = computed(() => A.inMonth(this.expenses(), this.month()));
  readonly monthTotal = computed(() => A.sum(this.monthExpenses()));
  readonly todayTotal = computed(() => A.sum(this.expenses().filter(e => e.date === this.today())));
  readonly weekStart = computed(() => A.weekStartSat(this.today()));
  readonly weekTotal = computed(() => A.sum(A.inRange(this.expenses(), this.weekStart(), this.today())));
  readonly dayOfMonth = computed(() => Number(this.today().slice(8)));
  readonly daysTotal = computed(() => daysInMonth(this.month()));
  readonly daysLeft = computed(() => this.daysTotal() - this.dayOfMonth());
  readonly dailyAvg = computed(() => this.monthTotal() / Math.max(1, this.dayOfMonth()));
  readonly projection = computed(() => this.dailyAvg() * this.daysTotal());
  readonly budget = computed(() => this.settings().budget || 0);
  readonly remaining = computed(() => this.budget() - this.monthTotal());
  readonly allowance = computed(() => this.budget() > 0 ? Math.max(0, this.remaining()) / Math.max(1, this.daysLeft() + 1) : 0);
  readonly rows = computed(() => A.dailyRows(this.monthExpenses(), this.month(), this.today()));
  readonly stats = computed(() => A.catStats(this.monthExpenses(), this.categories(), this.settings().alertPct));
  readonly monthPlans = computed(() => this.plans().filter(p => p.month === this.month()));
  readonly planRemaining = computed(() => this.monthPlans().filter(p => !p.done).reduce((a, p) => a + Math.max(0, p.limit - A.planSpent(p, this.expenses())), 0));

  readonly alerts = computed<Alert[]>(() => {
    const out: Alert[] = []; const b = this.budget();
    if (b > 0) {
      const pct = this.monthTotal() / b * 100;
      if (pct >= 100) out.push({ level: 'over', text: `${this.t('alert_budget_over')} (${this.money(this.monthTotal() - b)})` });
      else if (pct >= this.settings().alertPct) out.push({ level: 'near', text: `${this.t('alert_budget_near')} (${Math.round(pct)}%)` });
      else if (this.dayOfMonth() >= 5 && this.projection() > b * 1.05) out.push({ level: 'near', text: `${this.t('alert_pace')} ${this.money(this.projection() - b)}` });
      if (this.monthPlans().length && this.planRemaining() > Math.max(0, this.remaining()) && this.planRemaining() > 0) out.push({ level: 'near', text: `${this.t('alert_plans_over')} ${this.money(this.planRemaining() - Math.max(0, this.remaining()))}` });
    }
    this.stats().filter(s => s.state === 'over').forEach(s => out.push({ level: 'over', text: `${this.t('alert_over')} ${s.cat[this.lang()]} (${Math.round(s.pct)}%)` }));
    this.stats().filter(s => s.state === 'near').forEach(s => out.push({ level: 'near', text: `${this.t('alert_near')} ${s.cat[this.lang()]} (${Math.round(s.pct)}%)` }));
    return out;
  });

  // ---- weekly report
  readonly week = computed(() => {
    const t = this.today(); const from = addDays(t, -6); const pFrom = addDays(t, -13); const pTo = addDays(t, -7);
    const cur = A.inRange(this.expenses(), from, t); const prev = A.inRange(this.expenses(), pFrom, pTo);
    const days = Array.from({ length: 7 }, (_, i) => { const d = addDays(from, i); return { date: d, total: A.sum(cur.filter(e => e.date === d)) }; });
    const ct = A.catTotals(cur); const pt = A.catTotals(prev);
    const topCat = Object.entries(ct).sort((a, b) => b[1] - a[1])[0];
    const topDay = [...days].sort((a, b) => b.total - a.total)[0];
    return { from, to: t, cur, prev, total: A.sum(cur), prevTotal: A.sum(prev), days, ct, pt, topCat, topDay };
  });

  readonly suggestions = computed<Suggestion[]>(() => {
    const w = this.week(); const out: Suggestion[] = []; const L = this.lang();
    if (w.cur.length < 3) return out;
    const R = (n: number) => this.money(n);
    if (w.topCat && w.total > 0) {
      const share = w.topCat[1] / w.total * 100;
      if (share >= 30 && w.topCat[0] !== 'bills') { const save = w.topCat[1] * 0.15; out.push({ icon: 'locate', save, text: this.t('sg_top_cat', { c: this.catName(w.topCat[0]), p: Math.round(share), a: R(save), m: R(save * 4.3) }) }); }
    }
    this.stats().filter(s => s.state === 'over').slice(0, 1).forEach(s => out.push({ icon: 'alert-circle', save: 0, text: this.t('sg_limit_over', { c: s.cat[L] }) }));
    const spendDays = w.days.filter(d => d.total > 0); const avg = spendDays.length ? w.total / spendDays.length : 0;
    if (w.topDay && avg > 0 && w.topDay.total > avg * 1.5) {
      const cap = Math.round(avg * 1.2 / 10) * 10; const save = (w.topDay.total - cap) * 0.5;
      out.push({ icon: 'calendar', save, text: this.t('sg_high_day', { d: this.dayLabel(w.topDay.date), a: R(w.topDay.total), x: (w.topDay.total / avg).toFixed(1), cap: R(cap) }) });
    }
    if (w.prevTotal > 0) {
      const ch = (w.total - w.prevTotal) / w.prevTotal * 100;
      if (ch > 10) { const diffs = Object.keys(w.ct).map(k => [k, (w.ct[k] || 0) - (w.pt[k] || 0)] as [string, number]).sort((a, b) => b[1] - a[1])[0]; out.push({ icon: 'trending-up', save: 0, text: this.t('sg_rise', { p: Math.round(ch), c: this.catName(diffs?.[0]) }) }); }
      else if (ch < -10) out.push({ icon: 'thumbs-up', save: 0, text: this.t('sg_drop', { p: Math.round(-ch) }) });
    }
    if (this.budget() > 0) {
      if (this.projection() > this.budget() && this.daysLeft() > 0 && this.remaining() > 0) out.push({ icon: 'calculator', save: 0, text: this.t('sg_pace', { a: R(this.allowance()) }) });
    } else out.push({ icon: 'bulb', save: 0, text: this.t('sg_budget_missing') });
    const small = Object.keys(w.ct).map(k => { const es = w.cur.filter(e => e.cat === k && e.amount <= 80); return { k, n: es.length, s: A.sum(es) }; }).filter(x => x.n >= 4).sort((a, b) => b.s - a.s)[0];
    if (small) out.push({ icon: 'cafe', save: small.s * 0.3, text: this.t('sg_small', { n: small.n, c: this.catName(small.k), a: R(small.s), s: R(small.s * 0.3) }) });
    const wa = A.weekdayAvg(this.expenses().filter(e => e.date >= addDays(this.today(), -60)));
    const valid = wa.filter(x => x.days >= 2); if (valid.length >= 5) { const m = valid.reduce((a, b) => b.avg > a.avg ? b : a); const rest = valid.filter(x => x !== m).reduce((a, b) => a + b.avg, 0) / (valid.length - 1); if (m.avg > rest * 1.4) out.push({ icon: 'calendar-number', save: 0, text: this.t('sg_weekday', { d: this.wd(m.wd) }) }); }
    if (this.monthPlans().length && this.planRemaining() > Math.max(0, this.remaining()) && this.budget() > 0) out.push({ icon: 'cart', save: 0, text: this.t('sg_plan', { a: R(this.planRemaining()) }) });
    return out;
  });
  readonly potentialSaving = computed(() => Math.round(this.suggestions().reduce((a, s) => a + s.save, 0)));

  // ---- month compare
  readonly compare = computed(() => {
    const mk = this.month(); const pm = shiftMonth(mk, -1); const d = this.dayOfMonth();
    const cur = this.monthExpenses(); const prevAll = A.inMonth(this.expenses(), pm);
    const prevTo = A.inRange(prevAll, `${pm}-01`, `${pm}-${String(Math.min(d, daysInMonth(pm))).padStart(2, '0')}`);
    const ct = A.catTotals(cur), pt = A.catTotals(prevTo);
    const ids = Array.from(new Set([...Object.keys(ct), ...Object.keys(pt)]));
    const byCat = ids.map(id => ({ id, cur: ct[id] || 0, prev: pt[id] || 0 })).sort((a, b) => Math.max(b.cur, b.prev) - Math.max(a.cur, a.prev));
    return { pm, cur: A.sum(cur), prevTo: A.sum(prevTo), prevAll: A.sum(prevAll), hasPrev: prevAll.length > 0, byCat };
  });
}
