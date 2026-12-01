import { Category } from './models';
import { addDays, ymd } from './util';

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩', FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
export function normDigits(s: string): string {
  return s.replace(/[٠-٩۰-۹]/g, ch => { const i = AR_DIGITS.indexOf(ch); return String(i >= 0 ? i : FA_DIGITS.indexOf(ch)); }).replace(/٫/g, '.').replace(/٬/g, '');
}
const UNITS: Record<string, number> = { واحد: 1, اتنين: 2, اثنين: 2, تلاتة: 3, ثلاثة: 3, تلاته: 3, اربعة: 4, أربعة: 4, اربعه: 4, خمسة: 5, خمسه: 5, ستة: 6, سته: 6, سبعة: 7, سبعه: 7, تمانية: 8, ثمانية: 8, تمنية: 8, تسعة: 9, تسعه: 9, عشرة: 10, عشره: 10, حداشر: 11, اتناشر: 12, تلتاشر: 13, اربعتاشر: 14, خمستاشر: 15, ستاشر: 16, سبعتاشر: 17, تمنتاشر: 18, تسعتاشر: 19 };
const TENS: Record<string, number> = { عشرين: 20, تلاتين: 30, ثلاثين: 30, اربعين: 40, أربعين: 40, خمسين: 50, ستين: 60, سبعين: 70, تمانين: 80, ثمانين: 80, تسعين: 90 };
const HUNDREDS: Record<string, number> = { مية: 100, ميه: 100, مئة: 100, مائة: 100, ميتين: 200, مئتين: 200, تلتمية: 300, تلاتمية: 300, ثلاثمائة: 300, ربعمية: 400, اربعمية: 400, خمسمية: 500, خمسمائة: 500, ستمية: 600, سبعمية: 700, تمنمية: 800, تسعمية: 900 };
const THOUSANDS: Record<string, number> = { الف: 1000, ألف: 1000, الفين: 2000, ألفين: 2000, آلاف: 1000, الاف: 1000 };
const DATE_WORDS = ['امبارح', 'إمبارح', 'أمس', 'امس', 'yesterday', 'النهارده', 'النهاردة', 'اليوم', 'today'];
const FILLERS = ['جنيه', 'جنية', 'جنيها', 'ج', 'egp', 'pounds', 'pound', 'riyal', 'ريال', 'دولار', 'دينار', 'درهم', 'dollars', 'dollar', 'صرفت', 'دفعت', 'على', 'في', 'ب', 'بـ', 'paid', 'spent', 'on', 'for', 'for'];

export interface Parsed { amount: number | null; note: string; cat: string | null; date: string; plan?: string; }

function wordsToNumber(tokens: string[]): { value: number; used: Set<number> } | null {
  let total = 0, cur = 0, found = false; const used = new Set<number>();
  tokens.forEach((raw, i) => {
    const w = raw.replace(/^و(?=[^\s])/, '');
    const cand = [raw, w];
    for (const c of cand) {
      if (c in HUNDREDS) { cur += HUNDREDS[c]; found = true; used.add(i); return; }
      if (c in THOUSANDS) { const v = THOUSANDS[c]; if (v === 1000) { cur = (cur || 1) * 1000; } else { cur += v; } total += cur; cur = 0; found = true; used.add(i); return; }
      if (c in TENS) { cur += TENS[c]; found = true; used.add(i); return; }
      if (c in UNITS) { cur += UNITS[c]; found = true; used.add(i); return; }
    }
  });
  if (!found) return null;
  return { value: total + cur, used };
}

export function parseEntry(textIn: string, cats: Category[], plans: { id: string; name: string }[], today: string): Parsed {
  let text = normDigits(textIn || '').trim();
  const lower = text.toLowerCase();
  let date = today;
  if (/امبارح|إمبارح|أمس|امس|yesterday/.test(lower)) date = addDays(today, -1);
  let tokens = text.split(/\s+/).filter(Boolean);
  let amount: number | null = null; const drop = new Set<number>();
  tokens.forEach((tk, i) => {
    if (amount !== null) return;
    const m = tk.match(/^(\d+(?:[.,]\d+)?)(?:[^\d\s]*)$/) || tk.match(/^[^\d\s]*?(\d+(?:[.,]\d+)?)/);
    if (m) { amount = parseFloat(m[1].replace(',', '.')); drop.add(i); }
  });
  if (amount === null) { const w = wordsToNumber(tokens); if (w && w.value > 0) { amount = w.value; w.used.forEach(i => drop.add(i)); } }
  const noteTokens = tokens.filter((tk, i) => !drop.has(i) && !DATE_WORDS.includes(tk.toLowerCase()) && !FILLERS.includes(tk.toLowerCase()));
  const note = noteTokens.join(' ').trim();
  let cat: string | null = null;
  const hay = ' ' + lower + ' ';
  outer: for (const c of cats) {
    for (const k of [...(c.kw || []), c.ar, c.en]) { const kk = k.toLowerCase(); if (kk.length >= 2 && hay.includes(kk.length > 3 || /[a-z]/.test(kk) ? kk : ' ' + kk)) { cat = c.id; break outer; } }
  }
  let plan: string | undefined;
  for (const p of plans) { if (p.name.length >= 2 && lower.includes(p.name.toLowerCase())) { plan = p.id; break; } }
  return { amount, note, cat, date, plan };
}
