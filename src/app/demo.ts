import { AppData, DEFAULT_CATEGORIES, Expense } from './models';
import { addDays, daysInMonth, shiftMonth, ymd } from './util';

function rng(seed: number) { let s = seed; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }

export function sampleData(lang: 'ar' | 'en', today: string): AppData {
  const r = rng(42);
  const mk = today.slice(0, 7); const prev = shiftMonth(mk, -1);
  const cats = DEFAULT_CATEGORIES.map(c => ({ ...c }));
  cats.find(c => c.id === 'food')!.limit = 3500; cats.find(c => c.id === 'cafe')!.limit = 800;
  cats.find(c => c.id === 'transport')!.limit = 1200; cats.find(c => c.id === 'fun')!.limit = 1800; cats.find(c => c.id === 'shopping')!.limit = 1800;
  const xs: Expense[] = []; let n = 0;
  const add = (date: string, cat: string, amount: number, note: string, plan?: string) => xs.push({ id: 'd' + (n++), amount: Math.round(amount), cat, note, date, plan });
  const fill = (m: string, lastDay: number, scale: number) => {
    for (let d = 1; d <= lastDay; d++) {
      const date = `${m}-${String(d).padStart(2, '0')}`;
      const dow = new Date(date).getDay();
      add(date, 'food', (60 + r() * 90) * scale, lang === 'ar' ? 'غدا' : 'Lunch');
      if (r() > 0.35) add(date, 'cafe', (35 + r() * 40) * scale, lang === 'ar' ? 'قهوة' : 'Coffee');
      if (r() > 0.3) add(date, 'transport', (30 + r() * 60) * scale, lang === 'ar' ? 'مواصلات' : 'Ride');
      if (dow === 5 || dow === 4) { if (r() > 0.4) add(date, 'fun', (150 + r() * 250) * scale, lang === 'ar' ? 'خروجة' : 'Outing'); if (r() > 0.6) add(date, 'food', (250 + r() * 200) * scale, lang === 'ar' ? 'عشا بره' : 'Dinner out'); }
      if (r() > 0.88) add(date, 'shopping', (200 + r() * 450) * scale, lang === 'ar' ? 'ملابس' : 'Clothes');
      if (r() > 0.93) add(date, 'health', (80 + r() * 150) * scale, lang === 'ar' ? 'صيدلية' : 'Pharmacy');
    }
    add(`${m}-05`, 'bills', 420 * scale, lang === 'ar' ? 'فاتورة كهرباء' : 'Electricity bill');
    add(`${m}-08`, 'bills', 260 * scale, lang === 'ar' ? 'إنترنت' : 'Internet');
  };
  fill(prev, daysInMonth(prev), 0.9);
  const dayNow = Number(today.slice(8));
  fill(mk, dayNow, 1.0);
  const plans = [
    { id: 'p1', name: lang === 'ar' ? 'سماعات بلوتوث' : 'Bluetooth headphones', limit: 900, month: mk },
    { id: 'p2', name: lang === 'ar' ? 'حذاء رياضي' : 'Running shoes', limit: 1500, month: mk },
    { id: 'p3', name: lang === 'ar' ? 'هدية عيد ميلاد' : 'Birthday gift', limit: 600, month: mk },
  ];
  if (dayNow >= 3) add(`${mk}-02`, 'shopping', 850, lang === 'ar' ? 'سماعات بلوتوث' : 'Bluetooth headphones', 'p1');
  return { v: 1, settings: { lang, currency: 'EGP', budget: 14000, alertPct: 80, dark: false }, categories: cats, expenses: xs, plans };
}
