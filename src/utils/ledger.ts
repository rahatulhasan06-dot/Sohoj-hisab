export type ThemeId = 'ocean' | 'sage' | 'sand' | 'midnight';
export type EntryType = 'EXPENSE' | 'INCOME';
export type PeriodFilter = 'ALL' | 'DAILY' | 'MONTHLY' | 'YEARLY';
export type SummaryPeriod = 'DAILY' | 'MONTHLY' | 'YEARLY';
export type ChartMode = 'PIE' | 'DONUT';
export type TabId = 'add' | 'history' | 'summary';

export interface ThemeDef {
  id: ThemeId;
  label: string;
  swatch: string;
}

export interface CategoryDef {
  id: string;
  name: string;
  emoji: string;
  subcategories: string[];
}

export interface LedgerEntry {
  id: string;
  type: EntryType;
  categoryId: string;
  categoryName: string;
  subcategory: string;
  emoji: string;
  amount: number;
  note: string;
  date: string; // YYYY-MM-DD
  time: string;
  createdAtMs: number;
}

export interface LocalAppState {
  theme: ThemeId;
  customBazarItems: string[];
  entries: LedgerEntry[];
}

export interface CategoryTotal {
  id: string;
  name: string;
  emoji: string;
  total: number;
  count: number;
  percent: number;
  color: string;
}

export interface CategoryDashboardRow extends CategoryDef {
  dTotal: number;
  mTotal: number;
  yTotal: number;
  count: number;
  color: string;
}

export interface PieWedge {
  id: string;
  name: string;
  color: string;
  isFullCircle: boolean;
  pathD: string;
  share: number;
}

/**
 * Verbatim volumetric limits synchronized with firebase-blueprint.json & firestore.rules.
 */
export const FIELD_LIMITS = {
  idMax: 128,
  categoryIdMax: 40,
  categoryNameMax: 60,
  subcategoryMax: 60,
  emojiMax: 12,
  noteMax: 240,
  timeMax: 40,
  maxAmount: 100_000_000,
  maxCustomBazarItems: 50,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  datePattern: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
} as const;

export const STORAGE_KEY = 'sohoj_hisab_parents_v2';
export const LEGACY_STORAGE_KEY = 'sohoj_hisab_parents_v1';

export const THEMES: ThemeDef[] = [
  { id: 'ocean', label: 'সাগর', swatch: 'linear-gradient(135deg, #38bdf8, #006be6)' },
  { id: 'sage', label: 'সবুজ', swatch: 'linear-gradient(135deg, #34d399, #0d8a56)' },
  { id: 'sand', label: 'সন্ধ্যা', swatch: 'linear-gradient(135deg, #f59e0b, #c25816)' },
  { id: 'midnight', label: 'রাত', swatch: 'linear-gradient(135deg, #1e293b, #020617)' },
];

export const CAT_COLORS: Record<string, string> = {
  bazar: '#0ea5e9',
  vara: '#6366f1',
  basha_vara: '#8b5cf6',
  current_bill: '#f59e0b',
  bua_bill: '#ec4899',
  wifi_bill: '#14b8a6',
  medicine: '#ef4444',
  rahat: '#3b82f6',
  ratul: '#10b981',
  bank_loan: '#f97316',
  market: '#a855f7',
  other: '#64748b',
};

export const EXPENSE_CATEGORIES: CategoryDef[] = [
  {
    id: 'bazar',
    name: 'বাজার',
    emoji: '🛒',
    subcategories: [
      'চাল',
      'ডাল',
      'মাছ',
      'শাক',
      'শিম',
      'পেপে',
      'ফুলকপি',
      'সোসা',
      'লবণ',
      'মুরগি',
      'মুরগির পা',
      'মশল্লা',
      'আটা',
      'কয়েল',
      'অন্যান্য',
    ],
  },
  { id: 'vara', name: 'ভাড়া', emoji: '🚌', subcategories: [] },
  { id: 'basha_vara', name: 'বাসা ভাড়া', emoji: '🏠', subcategories: [] },
  { id: 'current_bill', name: 'কারেন্ট বিল', emoji: '💡', subcategories: [] },
  { id: 'bua_bill', name: 'কাজের বুয়া বিল', emoji: '🧹', subcategories: [] },
  { id: 'wifi_bill', name: 'WIFI বিল', emoji: '📶', subcategories: [] },
  { id: 'medicine', name: 'ওষুধ (Medicine)', emoji: '💊', subcategories: [] },
  { id: 'rahat', name: 'রাহাত (Rahat)', emoji: '👤', subcategories: [] },
  { id: 'ratul', name: 'রাতুল (Ratul)', emoji: '👤', subcategories: [] },
  { id: 'bank_loan', name: 'ব্যাংক লোন', emoji: '🏦', subcategories: [] },
  { id: 'market', name: 'মার্কেট (Market)', emoji: '🛍️', subcategories: [] },
  { id: 'other', name: 'অন্যান্য', emoji: '📝', subcategories: [] },
];

export const INCOME_CATEGORIES: CategoryDef[] = [
  { id: 'inc_rahat', name: 'রাহাত দিয়েছে', emoji: '💵', subcategories: [] },
  { id: 'inc_ratul', name: 'রাতুল দিয়েছে', emoji: '💵', subcategories: [] },
  { id: 'inc_vara', name: 'ভাড়া বাবদ আয়', emoji: '🏠', subcategories: [] },
  { id: 'inc_bank', name: 'ব্যাংক / পেনশন', emoji: '🏦', subcategories: [] },
  { id: 'inc_other', name: 'অন্যান্য জমা', emoji: '✨', subcategories: [] },
];

export const QUICK_AMOUNTS = [50, 100, 500, 1000] as const;

export const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const;
export const BN_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
] as const;

export function toBanglaDigits(str: string | number): string {
  return String(str).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

export function normalizeDigits(str: string | number): string {
  let out = String(str ?? '');
  BN_DIGITS.forEach((bn, idx) => {
    out = out.split(bn).join(String(idx));
  });
  return out.replace(/[^\d.]/g, '');
}

export function parseAmount(raw: string | number): number {
  const normalized = normalizeDigits(raw);
  if (!normalized) return 0;
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return Math.min(FIELD_LIMITS.maxAmount, Math.round(parsed));
}

export function formatTaka(amount: number): string {
  const rounded = Math.round(Number(amount) || 0);
  const formatted = new Intl.NumberFormat('en-IN').format(Math.abs(rounded));
  return `${rounded < 0 ? '-' : ''}৳ ${toBanglaDigits(formatted)}`;
}

export function todayISO(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function currentTimeBangla(now: Date = new Date()): string {
  let h = now.getHours();
  const min = String(now.getMinutes()).padStart(2, '0');
  const period = h < 12 ? 'সকাল' : h < 17 ? 'দুপুর' : h < 20 ? 'সন্ধ্যা' : 'রাত';
  h = h % 12 || 12;
  return `${period} ${toBanglaDigits(h)}:${toBanglaDigits(min)}`;
}

export function formatBanglaDate(isoDate: string, today: string = todayISO()): string {
  const parts = String(isoDate).split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return isoDate;
  const [y, m, d] = parts;
  const label = `${toBanglaDigits(d)} ${BN_MONTHS[(m - 1 + 12) % 12]} ${toBanglaDigits(y)}`;
  return isoDate === today ? `আজ, ${label}` : label;
}

export function isValidThemeId(val: unknown): val is ThemeId {
  return val === 'ocean' || val === 'sage' || val === 'sand' || val === 'midnight';
}

export function createEntryId(nowMs: number = Date.now()): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `ent_${nowMs}_${rand}`;
}

export function createSeedState(today: string = todayISO()): LocalAppState {
  const baseMs = Date.now();
  return {
    theme: 'ocean',
    customBazarItems: [],
    entries: [
      {
        id: 'seed_1',
        type: 'EXPENSE',
        categoryId: 'bazar',
        categoryName: 'বাজার',
        subcategory: 'চাল',
        emoji: '🛒',
        amount: 750,
        note: '১০ কেজি চাল',
        date: today,
        time: 'সকাল ৯:৩০',
        createdAtMs: baseMs - 10800_000,
      },
      {
        id: 'seed_2',
        type: 'EXPENSE',
        categoryId: 'bazar',
        categoryName: 'বাজার',
        subcategory: 'মাছ',
        emoji: '🛒',
        amount: 600,
        note: '',
        date: today,
        time: 'সকাল ৯:৪৫',
        createdAtMs: baseMs - 9900_000,
      },
      {
        id: 'seed_3',
        type: 'EXPENSE',
        categoryId: 'current_bill',
        categoryName: 'কারেন্ট বিল',
        subcategory: '',
        emoji: '💡',
        amount: 1200,
        note: 'এই মাসের বিল',
        date: today,
        time: 'দুপুর ১২:১০',
        createdAtMs: baseMs - 3600_000,
      },
    ],
  };
}

export function sanitizeEntry(input: {
  id?: string;
  type: EntryType;
  categoryId: string;
  categoryName: string;
  subcategory: string;
  emoji: string;
  amount: number;
  note: string;
  date: string;
  time: string;
  createdAtMs?: number;
}): LedgerEntry | null {
  const amount = parseAmount(input.amount);
  if (amount <= 0) return null;
  const safeId =
    input.id && FIELD_LIMITS.idPattern.test(input.id) && input.id.length <= FIELD_LIMITS.idMax
      ? input.id
      : createEntryId();
  const safeCategoryId = FIELD_LIMITS.idPattern.test(input.categoryId)
    ? input.categoryId.slice(0, FIELD_LIMITS.categoryIdMax)
    : 'other';
  const safeDate = FIELD_LIMITS.datePattern.test(input.date) ? input.date : todayISO();
  const safeCategoryName = (input.categoryName || 'অন্যান্য').trim().slice(0, FIELD_LIMITS.categoryNameMax);
  const safeSubcategory = (input.subcategory || '').trim().slice(0, FIELD_LIMITS.subcategoryMax);
  const safeEmoji = (input.emoji || '📝').slice(0, FIELD_LIMITS.emojiMax);
  const safeNote = (input.note || '').trim().slice(0, FIELD_LIMITS.noteMax);
  const safeTime = (input.time || currentTimeBangla()).trim().slice(0, FIELD_LIMITS.timeMax);

  return {
    id: safeId,
    type: input.type === 'INCOME' ? 'INCOME' : 'EXPENSE',
    categoryId: safeCategoryId,
    categoryName: safeCategoryName,
    subcategory: safeSubcategory,
    emoji: safeEmoji,
    amount,
    note: safeNote,
    date: safeDate,
    time: safeTime,
    createdAtMs: input.createdAtMs ?? Date.now(),
  };
}

export function sanitizeCustomBazarItems(items: string[]): string[] {
  const unique: string[] = [];
  for (const raw of items) {
    const trimmed = String(raw || '').trim().slice(0, FIELD_LIMITS.subcategoryMax);
    if (trimmed && !unique.includes(trimmed)) {
      unique.push(trimmed);
      if (unique.length >= FIELD_LIMITS.maxCustomBazarItems) break;
    }
  }
  return unique;
}

export function filterEntries(
  entries: LedgerEntry[],
  period: PeriodFilter,
  searchQuery: string,
  today: string = todayISO()
): LedgerEntry[] {
  const ym = today.slice(0, 7);
  const yr = today.slice(0, 4);
  const q = searchQuery.trim().toLowerCase();
  const qNormalized = normalizeDigits(q);

  return entries.filter((e) => {
    if (period === 'DAILY' && e.date !== today) return false;
    if (period === 'MONTHLY' && !e.date.startsWith(ym)) return false;
    if (period === 'YEARLY' && !e.date.startsWith(yr)) return false;

    if (q) {
      const hay = `${e.categoryName} ${e.subcategory} ${e.note} ${e.date} ${e.amount} ${toBanglaDigits(e.amount)}`.toLowerCase();
      if (!hay.includes(q) && (!qNormalized || !String(e.amount).includes(qNormalized))) {
        return false;
      }
    }
    return true;
  });
}

export function groupEntriesByDate(entries: LedgerEntry[]): Array<{
  date: string;
  items: LedgerEntry[];
  dayExpense: number;
  dayIncome: number;
}> {
  const map = new Map<string, LedgerEntry[]>();
  for (const e of entries) {
    const list = map.get(e.date);
    if (list) list.push(e);
    else map.set(e.date, [e]);
  }
  const result: Array<{ date: string; items: LedgerEntry[]; dayExpense: number; dayIncome: number }> = [];
  for (const [date, items] of map.entries()) {
    let dayExpense = 0;
    let dayIncome = 0;
    for (const item of items) {
      if (item.type === 'EXPENSE') dayExpense += item.amount;
      else dayIncome += item.amount;
    }
    result.push({ date, items, dayExpense, dayIncome });
  }
  result.sort((a, b) => b.date.localeCompare(a.date));
  return result;
}

export function computePeriodTotals(entries: LedgerEntry[], today: string = todayISO()) {
  const ym = today.slice(0, 7);
  const yr = today.slice(0, 4);

  let dailyExp = 0;
  let monthlyExp = 0;
  let yearlyExp = 0;
  let todayInc = 0;
  let todayCount = 0;

  for (const e of entries) {
    const isToday = e.date === today;
    if (isToday) todayCount += 1;
    if (e.type === 'EXPENSE') {
      if (isToday) dailyExp += e.amount;
      if (e.date.startsWith(ym)) monthlyExp += e.amount;
      if (e.date.startsWith(yr)) yearlyExp += e.amount;
    } else if (isToday) {
      todayInc += e.amount;
    }
  }

  return { dailyExp, monthlyExp, yearlyExp, todayInc, todayCount };
}

export function computeSummaryStats(
  entries: LedgerEntry[],
  period: SummaryPeriod,
  today: string = todayISO()
) {
  const ym = today.slice(0, 7);
  const yr = today.slice(0, 4);

  const periodEntries = entries.filter((e) => {
    if (period === 'DAILY') return e.date === today;
    if (period === 'MONTHLY') return e.date.startsWith(ym);
    return e.date.startsWith(yr);
  });

  let totalExp = 0;
  let totalInc = 0;
  const byCat = new Map<string, { id: string; name: string; emoji: string; total: number; count: number }>();

  for (const e of periodEntries) {
    if (e.type === 'EXPENSE') {
      totalExp += e.amount;
      const prev = byCat.get(e.categoryName) ?? {
        id: e.categoryId,
        name: e.categoryName,
        emoji: e.emoji,
        total: 0,
        count: 0,
      };
      prev.total += e.amount;
      prev.count += 1;
      byCat.set(e.categoryName, prev);
    } else {
      totalInc += e.amount;
    }
  }

  const sortedCats: CategoryTotal[] = Array.from(byCat.values())
    .sort((a, b) => b.total - a.total)
    .map((c) => ({
      ...c,
      percent: totalExp > 0 ? Math.round((c.total / totalExp) * 100) : 0,
      color: CAT_COLORS[c.id] || '#0ea5e9',
    }));

  return {
    periodEntries,
    totalExp,
    totalInc,
    balance: totalInc - totalExp,
    sortedCats,
  };
}

export function computeCategoryDashboard(
  entries: LedgerEntry[],
  today: string = todayISO()
): CategoryDashboardRow[] {
  const ym = today.slice(0, 7);
  const yr = today.slice(0, 4);

  return EXPENSE_CATEGORIES.map((cat) => {
    let dTotal = 0;
    let mTotal = 0;
    let yTotal = 0;
    let count = 0;

    for (const e of entries) {
      if (e.type !== 'EXPENSE') continue;
      if (e.categoryId !== cat.id && e.categoryName !== cat.name) continue;
      count += 1;
      if (e.date === today) dTotal += e.amount;
      if (e.date.startsWith(ym)) mTotal += e.amount;
      if (e.date.startsWith(yr)) yTotal += e.amount;
    }

    return {
      ...cat,
      dTotal,
      mTotal,
      yTotal,
      count,
      color: CAT_COLORS[cat.id] || '#0ea5e9',
    };
  });
}

export function computePieWedges(
  sortedCats: CategoryTotal[],
  totalExp: number,
  cx = 90,
  cy = 90,
  r = 76
): PieWedge[] {
  if (sortedCats.length === 0 || totalExp <= 0) return [];
  if (sortedCats.length === 1) {
    const c = sortedCats[0];
    return [
      {
        id: c.id,
        name: c.name,
        color: c.color,
        isFullCircle: true,
        pathD: '',
        share: 1,
      },
    ];
  }

  let startAngle = -Math.PI / 2;
  return sortedCats.map((c) => {
    const share = c.total / totalExp;
    const angle = share * Math.PI * 2;
    const endAngle = startAngle + angle;
    const x1 = cx + r * Math.cos(startAngle);
    const y1 = cy + r * Math.sin(startAngle);
    const x2 = cx + r * Math.cos(endAngle);
    const y2 = cy + r * Math.sin(endAngle);
    const largeArc = angle > Math.PI ? 1 : 0;
    const pathD = `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
    startAngle = endAngle;
    return {
      id: c.id,
      name: c.name,
      color: c.color,
      isFullCircle: false,
      pathD,
      share,
    };
  });
}

export function buildCsvContent(entries: LedgerEntry[]): string {
  const rows = ['তারিখ,সময়,ধরন,ক্যাটাগরি,আইটেম,টাকা,নোট'];
  for (const e of entries) {
    const safeNote = (e.note || '').replace(/"/g, '""');
    const safeCat = (e.categoryName || '').replace(/"/g, '""');
    const safeSub = (e.subcategory || '').replace(/"/g, '""');
    const safeTime = (e.time || '').replace(/"/g, '""');
    rows.push(
      [
        e.date,
        `"${safeTime}"`,
        e.type === 'INCOME' ? 'আয়' : 'খরচ',
        `"${safeCat}"`,
        `"${safeSub}"`,
        e.amount,
        `"${safeNote}"`,
      ].join(',')
    );
  }
  return '\uFEFF' + rows.join('\n');
}
