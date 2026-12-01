export type Lang = 'ar' | 'en';
export interface Category { id: string; ar: string; en: string; icon: string; color: string; limit: number; kw?: string[]; }
export interface Expense { id: string; amount: number; cat: string; note: string; date: string; plan?: string; }
export interface Plan { id: string; name: string; limit: number; month: string; done?: boolean; }
export interface Settings { lang: Lang; currency: string; budget: number; alertPct: number; dark: boolean; }
export interface AppData { v: 1; settings: Settings; categories: Category[]; expenses: Expense[]; plans: Plan[]; }

export const CURRENCIES: Record<string, { ar: string; en: string }> = {
  EGP: { ar: 'ج.م', en: 'EGP' }, SAR: { ar: 'ر.س', en: 'SAR' }, AED: { ar: 'د.إ', en: 'AED' },
  KWD: { ar: 'د.ك', en: 'KWD' }, USD: { ar: '$', en: '$' }, EUR: { ar: '€', en: '€' },
};

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'food', ar: 'أكل وشرب', en: 'Food', icon: 'restaurant', color: '#f97316', limit: 0, kw: ['اكل', 'أكل', 'غدا', 'غداء', 'عشا', 'عشاء', 'فطار', 'فطور', 'مطعم', 'سوبرماركت', 'بقالة', 'خضار', 'فاكهة', 'لحمة', 'فراخ', 'عيش', 'food', 'lunch', 'dinner', 'breakfast', 'restaurant', 'grocery', 'groceries'] },
  { id: 'cafe', ar: 'قهوة وكافيهات', en: 'Cafes', icon: 'cafe', color: '#a16207', limit: 0, kw: ['قهوة', 'قهوه', 'كافيه', 'كافية', 'شاي', 'نسكافيه', 'كابتشينو', 'coffee', 'cafe', 'tea', 'latte'] },
  { id: 'transport', ar: 'مواصلات', en: 'Transport', icon: 'car', color: '#0ea5e9', limit: 0, kw: ['مواصلات', 'تاكسي', 'اوبر', 'أوبر', 'كريم', 'بنزين', 'وقود', 'ميكروباص', 'مترو', 'اتوبيس', 'أتوبيس', 'موقف', 'uber', 'taxi', 'fuel', 'petrol', 'gas', 'metro', 'bus'] },
  { id: 'bills', ar: 'فواتير واشتراكات', en: 'Bills', icon: 'flash', color: '#6366f1', limit: 0, kw: ['فاتورة', 'فواتير', 'كهرباء', 'نور', 'مياه', 'غاز', 'نت', 'انترنت', 'إنترنت', 'موبايل', 'رصيد', 'شحن', 'اشتراك', 'نتفلكس', 'bill', 'bills', 'electricity', 'internet', 'subscription', 'phone'] },
  { id: 'home', ar: 'البيت', en: 'Home', icon: 'home', color: '#14b8a6', limit: 0, kw: ['ايجار', 'إيجار', 'بيت', 'اثاث', 'أثاث', 'منظفات', 'مطبخ', 'rent', 'home', 'furniture', 'cleaning'] },
  { id: 'health', ar: 'صحة', en: 'Health', icon: 'medkit', color: '#ef4444', limit: 0, kw: ['دواء', 'ادوية', 'أدوية', 'صيدلية', 'دكتور', 'علاج', 'كشف', 'تحاليل', 'جيم', 'pharmacy', 'doctor', 'medicine', 'gym', 'health'] },
  { id: 'shopping', ar: 'تسوق وملابس', en: 'Shopping', icon: 'bag', color: '#ec4899', limit: 0, kw: ['ملابس', 'هدوم', 'حذاء', 'جزمة', 'قميص', 'بنطلون', 'تسوق', 'شنطة', 'shopping', 'clothes', 'shoes', 'shirt'] },
  { id: 'fun', ar: 'ترفيه وخروجات', en: 'Fun', icon: 'game-controller', color: '#8b5cf6', limit: 0, kw: ['سينما', 'خروجة', 'خروجات', 'لعبة', 'العاب', 'ألعاب', 'ترفيه', 'رحلة', 'movie', 'cinema', 'game', 'games', 'trip', 'outing'] },
  { id: 'edu', ar: 'تعليم وكورسات', en: 'Education', icon: 'school', color: '#0d9488', limit: 0, kw: ['كورس', 'كتاب', 'كتب', 'تعليم', 'دروس', 'course', 'book', 'books', 'tuition', 'udemy'] },
  { id: 'gifts', ar: 'هدايا وصدقات', en: 'Gifts & charity', icon: 'gift', color: '#d946ef', limit: 0, kw: ['هدية', 'هديه', 'عيدية', 'صدقة', 'صدقه', 'زكاة', 'تبرع', 'مناسبة', 'gift', 'charity', 'donation'] },
  { id: 'other', ar: 'أخرى', en: 'Other', icon: 'ellipsis-horizontal-circle', color: '#64748b', limit: 0, kw: [] },
];
