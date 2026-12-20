import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCsvContent,
  computeCategoryDashboard,
  computePeriodTotals,
  computePieWedges,
  computeSummaryStats,
  createSeedState,
  FIELD_LIMITS,
  filterEntries,
  formatBanglaDate,
  formatTaka,
  groupEntriesByDate,
  normalizeDigits,
  parseAmount,
  sanitizeCustomBazarItems,
  sanitizeEntry,
  toBanglaDigits,
} from './ledger';

test('numeral conversion and Taka formatting', () => {
  assert.equal(toBanglaDigits('1250'), '১২৫০');
  assert.equal(normalizeDigits('৳ ১,২৫০.৫'), '1250.5');
  assert.equal(parseAmount('৬৫০'), 650);
  assert.equal(parseAmount('abc'), 0);
  assert.equal(parseAmount(String(FIELD_LIMITS.maxAmount + 500)), FIELD_LIMITS.maxAmount);
  assert.equal(formatTaka(12500), '৳ ১২,৫০০');
  assert.equal(formatTaka(-450), '-৳ ৪৫০');
});

test('Bengali date formatting with today prefix', () => {
  assert.equal(formatBanglaDate('2026-12-19', '2026-12-19'), 'আজ, ১৯ ডিসেম্বর ২০২৬');
  assert.equal(formatBanglaDate('2026-11-05', '2026-12-19'), '৫ নভেম্বর ২০২৬');
});

test('daily, monthly, and yearly aggregations plus category dashboard', () => {
  const today = '2026-12-19';
  const seed = createSeedState(today);
  const all = [
    ...seed.entries,
    {
      id: 'rent_dec',
      type: 'EXPENSE' as const,
      categoryId: 'basha_vara',
      categoryName: 'বাসা ভাড়া',
      subcategory: '',
      emoji: '🏠',
      amount: 12000,
      note: 'ডিসেম্বর ভাড়া',
      date: '2026-12-01',
      time: 'সকাল ১০:০০',
      createdAtMs: 100,
    },
    {
      id: 'med_aug',
      type: 'EXPENSE' as const,
      categoryId: 'medicine',
      categoryName: 'ওষুধ (Medicine)',
      subcategory: '',
      emoji: '💊',
      amount: 3000,
      note: '',
      date: '2026-08-14',
      time: 'সন্ধ্যা ৬:০০',
      createdAtMs: 200,
    },
    {
      id: 'inc_dec',
      type: 'INCOME' as const,
      categoryId: 'inc_rahat',
      categoryName: 'রাহাত দিয়েছে',
      subcategory: '',
      emoji: '💵',
      amount: 20000,
      note: 'মাসিক জমা',
      date: today,
      time: 'সকাল ৮:০০',
      createdAtMs: 300,
    },
  ];

  const totals = computePeriodTotals(all, today);
  assert.equal(totals.dailyExp, 2550);
  assert.equal(totals.monthlyExp, 14550);
  assert.equal(totals.yearlyExp, 17550);
  assert.equal(totals.todayInc, 20000);
  assert.equal(totals.todayCount, 4);

  const summary = computeSummaryStats(all, 'MONTHLY', today);
  assert.equal(summary.balance, 5450);
  assert.equal(summary.sortedCats[0].name, 'বাসা ভাড়া');

  const dash = computeCategoryDashboard(all, today);
  assert.equal(dash.length, 12);
  const bazar = dash.find((row) => row.id === 'bazar');
  assert.equal(bazar?.dTotal, 1350);
  assert.equal(bazar?.count, 2);
});

test('filtering, grouping, sanitization, pie wedges, and CSV export', () => {
  const today = '2026-12-19';
  const entries = createSeedState(today).entries;

  assert.equal(filterEntries(entries, 'ALL', 'মাছ', today).length, 1);
  assert.equal(filterEntries(entries, 'DAILY', '১২০০', today).length, 1);

  const grouped = groupEntriesByDate(entries);
  assert.equal(grouped.length, 1);
  assert.equal(grouped[0].dayExpense, 2550);

  const longNote = Array.from({ length: 300 }, () => 'অ').join('');
  const clean = sanitizeEntry({
    id: 'bad id!',
    type: 'EXPENSE',
    categoryId: 'bazar',
    categoryName: 'বাজার',
    subcategory: 'মাছ',
    emoji: '🛒',
    amount: 500,
    note: longNote,
    date: 'not-a-date',
    time: 'সকাল ১০:০০',
  });
  assert.ok(clean);
  assert.equal(clean.note.length, FIELD_LIMITS.noteMax);
  assert.match(clean.id, FIELD_LIMITS.idPattern);
  assert.match(clean.date, FIELD_LIMITS.datePattern);

  assert.equal(
    sanitizeEntry({
      type: 'EXPENSE',
      categoryId: 'bazar',
      categoryName: 'বাজার',
      subcategory: '',
      emoji: '🛒',
      amount: 0,
      note: '',
      date: today,
      time: 'সকাল ১০:০০',
    }),
    null
  );

  const items = sanitizeCustomBazarItems(Array.from({ length: 65 }, (_, i) => `বস্তু_${i}`));
  assert.equal(items.length, FIELD_LIMITS.maxCustomBazarItems);

  const stats = computeSummaryStats(entries, 'DAILY', today);
  const wedges = computePieWedges(stats.sortedCats, stats.totalExp);
  assert.equal(wedges.length, 2);
  assert.ok(wedges[0].pathD.startsWith('M 90 90 L'));

  const csv = buildCsvContent(entries);
  assert.ok(csv.startsWith('\uFEFFতারিখ,সময়'));
  assert.ok(csv.includes('"বাজার"'));
});
