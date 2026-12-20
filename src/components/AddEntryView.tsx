import React, { useMemo, useRef, useState } from 'react';
import { Check, Minus, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  computePeriodTotals,
  EntryType,
  EXPENSE_CATEGORIES,
  formatBanglaDate,
  formatTaka,
  INCOME_CATEGORIES,
  LedgerEntry,
  normalizeDigits,
  parseAmount,
  QUICK_AMOUNTS,
  ThemeId,
  toBanglaDigits,
  todayISO,
} from '../utils/ledger';
import { ThemeDock } from './ThemeDock';

interface AddEntryViewProps {
  entries: LedgerEntry[];
  customBazarItems: string[];
  activeTheme: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
  onAddEntry: (payload: {
    type: EntryType;
    categoryId: string;
    categoryName: string;
    subcategory: string;
    emoji: string;
    amount: number;
    note: string;
  }) => void;
  onAddCustomBazarItem: (item: string) => void;
  onEditEntry: (entry: LedgerEntry) => void;
  onDeleteEntry: (entry: LedgerEntry) => void;
  onViewAllHistory: () => void;
  onNotify: (msg: string) => void;
}

function handleSpecularMove(e: React.PointerEvent<HTMLElement>) {
  if (e.pointerType !== 'mouse') return;
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
}

export function AddEntryView({
  entries,
  customBazarItems,
  activeTheme,
  onChangeTheme,
  onAddEntry,
  onAddCustomBazarItem,
  onEditEntry,
  onDeleteEntry,
  onViewAllHistory,
  onNotify,
}: AddEntryViewProps) {
  const [entryType, setEntryType] = useState<EntryType>('EXPENSE');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('bazar');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('চাল');
  const [otherSubText, setOtherSubText] = useState<string>('');
  const [customSubInput, setCustomSubInput] = useState<string>('');
  const [amountRaw, setAmountRaw] = useState<string>('');
  const [noteRaw, setNoteRaw] = useState<string>('');
  const amountInputRef = useRef<HTMLInputElement | null>(null);

  const today = todayISO();
  const categories = entryType === 'EXPENSE' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  const activeCat = categories.find((c) => c.id === selectedCategoryId) || categories[0];

  const allBazarSubs = useMemo(() => {
    if (activeCat.id !== 'bazar') return [];
    const defaults = activeCat.subcategories.filter((s) => s !== 'অন্যান্য');
    const merged = [...defaults];
    for (const item of customBazarItems) {
      if (!merged.includes(item) && item !== 'অন্যান্য') merged.push(item);
    }
    merged.push('অন্যান্য');
    return merged;
  }, [activeCat, customBazarItems]);

  const { dailyExp, monthlyExp, todayInc, todayCount } = useMemo(
    () => computePeriodTotals(entries, today),
    [entries, today]
  );

  const todayEntries = useMemo(
    () => entries.filter((e) => e.date === today),
    [entries, today]
  );

  const activeSubLabel =
    selectedSubcategory === 'অন্যান্য' && otherSubText.trim()
      ? otherSubText.trim()
      : selectedSubcategory;

  const handleSwitchType = (nextType: EntryType) => {
    setEntryType(nextType);
    if (nextType === 'EXPENSE') {
      setSelectedCategoryId('bazar');
      setSelectedSubcategory('চাল');
    } else {
      setSelectedCategoryId('inc_rahat');
      setSelectedSubcategory('');
    }
  };

  const handleSelectCategory = (catId: string) => {
    setSelectedCategoryId(catId);
    setSelectedSubcategory(catId === 'bazar' ? 'চাল' : '');
  };

  const handleQuickAdd = (addVal: number) => {
    const cur = Number(normalizeDigits(amountRaw)) || 0;
    setAmountRaw(String(Math.round(cur + addVal)));
  };

  const handleAddCustomSub = () => {
    const val = customSubInput.trim();
    if (!val) return;
    onAddCustomBazarItem(val);
    setSelectedSubcategory(val);
    setCustomSubInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseAmount(amountRaw);
    if (parsed <= 0) {
      onNotify('আগে টাকার পরিমাণ লিখুন');
      amountInputRef.current?.focus();
      return;
    }

    const finalSubcategory =
      activeCat.id === 'bazar'
        ? selectedSubcategory === 'অন্যান্য'
          ? otherSubText.trim() || 'অন্যান্য'
          : selectedSubcategory
        : '';

    onAddEntry({
      type: entryType,
      categoryId: activeCat.id,
      categoryName: activeCat.name,
      subcategory: finalSubcategory,
      emoji: activeCat.emoji,
      amount: parsed,
      note: noteRaw.trim(),
    });

    setAmountRaw('');
    setNoteRaw('');
    setOtherSubText('');
  };

  return (
    <section aria-label="হিসাব লিখুন" className="panel-in">
      {/* Sub-header toolbar: Today's date + Theme switcher */}
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="min-w-0">
          <h1 className="text-[19px] sm:text-[22px] md:text-[24px] font-bold tracking-tight leading-snug truncate">
            দৈনিক হিসাব লিখুন
          </h1>
          <p className="text-[13px] sm:text-[13.5px] font-semibold truncate" style={{ color: 'var(--text-secondary)' }}>
            {formatBanglaDate(today)} · আজ {toBanglaDigits(todayCount)}টি হিসাব
          </p>
        </div>
        <ThemeDock activeTheme={activeTheme} onChangeTheme={onChangeTheme} />
      </div>

      {/* Responsive 2-Column Desktop Workspace / Single-Column Mobile Flow */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (7 cols on lg): Interactive Entry Composer */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-4">
          {/* Mobile Hero Strip (shown on < lg; desktop shows richer KPI panel in right column) */}
          <div
            className="lg:hidden glass-primary specular rounded-[24px] px-5 py-4 flex items-center justify-between gap-3"
            onPointerMove={handleSpecularMove}
          >
            <div>
              <div className="text-[13.5px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                আজকের মোট খরচ
              </div>
              <div
                className="text-[28px] font-bold tracking-tight tabular-taka mt-0.5"
                style={{ color: 'var(--expense)' }}
              >
                {formatTaka(dailyExp)}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[13px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                আজকের হিসাব
              </div>
              <div className="text-[15.5px] font-bold tabular-taka" style={{ color: 'var(--accent)' }}>
                {toBanglaDigits(todayCount)}টি এন্ট্রি
              </div>
            </div>
          </div>

          {/* Big Expense / Income Segmented Switcher */}
          <div
            className="glass-card p-1.5 rounded-[20px] grid grid-cols-2 gap-1.5"
            role="group"
            aria-label="হিসাবের ধরন"
          >
            <button
              type="button"
              onClick={() => handleSwitchType('EXPENSE')}
              aria-pressed={entryType === 'EXPENSE'}
              className="min-h-[48px] py-2.5 px-3 rounded-[14px] text-[16px] font-bold cursor-pointer inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] whitespace-nowrap"
              style={
                entryType === 'EXPENSE'
                  ? {
                      background: 'linear-gradient(135deg, #e53935 0%, #c62828 100%)',
                      color: '#fff',
                      boxShadow: '0 6px 18px rgba(214, 48, 49, 0.28)',
                    }
                  : { color: 'var(--text-secondary)' }
              }
            >
              <Minus className="w-4 h-4 stroke-[2.75] shrink-0" aria-hidden="true" />
              <span>খরচ</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchType('INCOME')}
              aria-pressed={entryType === 'INCOME'}
              className="min-h-[48px] py-2.5 px-3 rounded-[14px] text-[16px] font-bold cursor-pointer inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] whitespace-nowrap"
              style={
                entryType === 'INCOME'
                  ? {
                      background: 'var(--save-grad)',
                      color: '#fff',
                      boxShadow: '0 6px 18px rgba(15, 138, 75, 0.28)',
                    }
                  : { color: 'var(--text-secondary)' }
              }
            >
              <Plus className="w-4 h-4 stroke-[2.75] shrink-0" aria-hidden="true" />
              <span>আয় / জমা</span>
            </button>
          </div>

          {/* Step 1: Category Grid */}
          <div>
            <div className="flex items-center gap-2 text-[16px] font-bold mb-2.5">
              <span
                className="w-[26px] h-[26px] rounded-[9px] text-white inline-grid place-items-center text-[14px] font-bold shrink-0"
                style={{
                  background: 'var(--accent-grad)',
                  boxShadow: '0 4px 10px var(--accent-soft)',
                }}
              >
                ১
              </span>
              <span>কী বাবদ {entryType === 'EXPENSE' ? 'খরচ' : 'জমা'}? বেছে নিন</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {categories.map((cat) => {
                const isSelected = cat.id === activeCat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleSelectCategory(cat.id)}
                    onPointerMove={handleSpecularMove}
                    aria-pressed={isSelected}
                    className="specular min-h-[84px] py-3 px-2 rounded-[20px] flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer transition-all hover:-translate-y-0.5 active:scale-95"
                    style={{
                      background: isSelected ? 'var(--glass-tinted)' : 'var(--glass-secondary)',
                      border: isSelected
                        ? '1.5px solid var(--accent)'
                        : '1.5px solid var(--border-subtle)',
                      boxShadow: isSelected
                        ? 'inset 0 1px 0 var(--border-top), 0 0 0 3px var(--accent-soft), var(--shadow-card)'
                        : 'inset 0 1px 0 var(--border-top), var(--shadow-card)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <span className="text-[26px] leading-none" aria-hidden="true">
                      {cat.emoji}
                    </span>
                    <span className="text-[14px] font-bold leading-snug">{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Bazar Subcategories */}
          {allBazarSubs.length > 0 && (
            <div className="glass-card rounded-[22px] p-4 space-y-3">
              <div className="flex items-center gap-2 text-[16px] font-bold">
                <span
                  className="w-[26px] h-[26px] rounded-[9px] text-white inline-grid place-items-center text-[14px] font-bold shrink-0"
                  style={{
                    background: 'var(--accent-grad)',
                    boxShadow: '0 4px 10px var(--accent-soft)',
                  }}
                >
                  ২
                </span>
                <span>বাজারের কোন জিনিস?</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {allBazarSubs.map((sub) => {
                  const isSel = selectedSubcategory === sub;
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => setSelectedSubcategory(sub)}
                      aria-pressed={isSel}
                      className="min-h-[42px] px-3.5 py-2 rounded-[14px] text-[15px] font-semibold cursor-pointer transition-all active:scale-95 whitespace-nowrap"
                      style={
                        isSel
                          ? {
                              background: 'var(--accent-grad)',
                              color: '#fff',
                              border: '1.5px solid transparent',
                              boxShadow: '0 6px 16px var(--accent-soft)',
                            }
                          : {
                              background: 'var(--glass-solid)',
                              color: 'var(--text-primary)',
                              border: '1.5px solid var(--border-subtle)',
                            }
                      }
                    >
                      {sub}
                    </button>
                  );
                })}
              </div>

              {selectedSubcategory === 'অন্যান্য' && (
                <div>
                  <label htmlFor="other-sub-input" className="sr-only">
                    অন্যান্য জিনিসের নাম
                  </label>
                  <input
                    id="other-sub-input"
                    type="text"
                    maxLength={60}
                    value={otherSubText}
                    onChange={(e) => setOtherSubText(e.target.value)}
                    placeholder="এখানে জিনিসের নাম লিখুন (যেমন: আলু, তেল, পেঁয়াজ)"
                    className="w-full px-3.5 py-3 rounded-[14px] text-[15.5px] outline-none"
                    style={{
                      background: 'var(--glass-solid)',
                      border: '1.5px solid var(--accent)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              )}

              <div className="flex gap-2">
                <label htmlFor="custom-sub-input" className="sr-only">
                  স্থায়ী তালিকায় নতুন বাজারের জিনিস যোগ করুন
                </label>
                <input
                  id="custom-sub-input"
                  type="text"
                  maxLength={60}
                  value={customSubInput}
                  onChange={(e) => setCustomSubInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomSub();
                    }
                  }}
                  placeholder="স্থায়ী তালিকায় নতুন জিনিস যোগ করুন"
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-[14px] text-[15px] outline-none"
                  style={{
                    background: 'var(--glass-solid)',
                    border: '1.5px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
                <button
                  type="button"
                  onClick={handleAddCustomSub}
                  className="min-h-[44px] px-4 py-2 rounded-[14px] text-[14.5px] font-bold cursor-pointer whitespace-nowrap shrink-0 active:scale-95 transition-transform"
                  style={{
                    background: 'var(--glass-solid)',
                    border: '1.5px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  + যোগ
                </button>
              </div>
            </div>
          )}

          {/* Step 2 / 3: Amount & Note Card */}
          <div
            className="glass-primary specular rounded-[24px] p-4 sm:p-5 space-y-3"
            onPointerMove={handleSpecularMove}
          >
            <div className="flex items-center gap-2 text-[16px] font-bold">
              <span
                className="w-[26px] h-[26px] rounded-[9px] text-white inline-grid place-items-center text-[14px] font-bold shrink-0"
                style={{
                  background: 'var(--accent-grad)',
                  boxShadow: '0 4px 10px var(--accent-soft)',
                }}
              >
                {allBazarSubs.length > 0 ? '৩' : '২'}
              </span>
              <label htmlFor="amount-field">কত টাকা? (বাংলা বা ইংরেজি সংখ্যা)</label>
            </div>

            <div
              className="flex items-center gap-2.5 rounded-[18px] px-3.5 py-1.5 transition-shadow"
              style={{
                background: 'var(--glass-solid)',
                border: '2px solid var(--border-subtle)',
              }}
            >
              <span
                className="text-[30px] font-bold select-none"
                style={{ color: 'var(--accent)' }}
                aria-hidden="true"
              >
                ৳
              </span>
              <input
                ref={amountInputRef}
                id="amount-field"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="০"
                value={amountRaw}
                onChange={(e) => setAmountRaw(e.target.value)}
                className="w-full bg-transparent border-0 outline-none text-[32px] font-bold py-1.5 tabular-taka"
                style={{ color: 'var(--text-primary)' }}
              />
              {amountRaw && (
                <button
                  type="button"
                  onClick={() => setAmountRaw('')}
                  aria-label="টাকার ঘর মুছুন"
                  className="w-9 h-9 rounded-xl grid place-items-center cursor-pointer shrink-0 active:scale-90 transition-transform"
                  style={{
                    background: 'var(--glass-tinted)',
                    color: 'var(--accent)',
                  }}
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-4 gap-2">
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleQuickAdd(val)}
                  className="min-h-[44px] py-2.5 px-1.5 rounded-[13px] text-[15px] font-bold tabular-taka cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
                  style={{
                    background: 'var(--glass-solid)',
                    border: '1.5px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  +৳{toBanglaDigits(val)}
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="note-field" className="sr-only">
                নোট (ঐচ্ছিক)
              </label>
              <input
                id="note-field"
                type="text"
                maxLength={240}
                value={noteRaw}
                onChange={(e) => setNoteRaw(e.target.value)}
                placeholder="কিছু লিখতে চাইলে লিখুন (না লিখলেও চলবে)"
                className="w-full px-3.5 py-3 rounded-[14px] text-[15.5px] outline-none"
                style={{
                  background: 'var(--glass-solid)',
                  border: '1.5px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div
              className="flex items-center gap-1.5 text-[13.5px] font-semibold"
              style={{ color: 'var(--income)' }}
            >
              <Check className="w-4 h-4 shrink-0" />
              <span>তারিখ ও সময় অটোমেটিক সেভ হবে ({formatBanglaDate(today)})</span>
            </div>
          </div>

          {/* Primary Save CTA */}
          <button
            type="submit"
            className="w-full min-h-[58px] py-4 px-5 rounded-[22px] text-[18.5px] font-bold text-white cursor-pointer flex items-center justify-center gap-2 transition-all hover:brightness-105 active:scale-[0.98]"
            style={{
              background: 'var(--save-grad)',
              boxShadow:
                'inset 0 1px 0 rgba(255,255,255,0.35), 0 12px 26px rgba(15, 138, 75, 0.28)',
            }}
          >
            <Check className="w-5 h-5 shrink-0" />
            <span className="truncate">
              সেভ করুন — {activeCat.name}
              {allBazarSubs.length > 0 && activeSubLabel ? ` (${activeSubLabel})` : ''}
            </span>
          </button>
        </form>

        {/* RIGHT COLUMN (5 cols on lg): Live Today Summary + Recent Entries Feed */}
        <aside className="lg:col-span-5 space-y-4">
          <div
            className="hidden lg:block glass-primary specular rounded-[26px] p-5 space-y-4"
            onPointerMove={handleSpecularMove}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[13.5px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  আজকের মোট খরচ
                </div>
                <div
                  className="text-[32px] font-bold tracking-tight tabular-taka mt-1"
                  style={{ color: 'var(--expense)' }}
                >
                  {formatTaka(dailyExp)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[13.5px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  আজকের আয় / জমা
                </div>
                <div
                  className="text-[22px] font-bold tabular-taka mt-1"
                  style={{ color: 'var(--income)' }}
                >
                  {formatTaka(todayInc)}
                </div>
              </div>
            </div>

            <div
              className="pt-3.5 flex items-center justify-between text-[14.5px] font-semibold"
              style={{ borderTop: '1px solid var(--border-subtle)' }}
            >
              <span style={{ color: 'var(--text-secondary)' }}>এই মাসের মোট খরচ</span>
              <span className="font-bold tabular-taka" style={{ color: 'var(--text-primary)' }}>
                {formatTaka(monthlyExp)}
              </span>
            </div>
          </div>

          <div className="glass-card rounded-[24px] p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[16.5px] font-bold">আজকের হিসাব ({toBanglaDigits(todayEntries.length)})</h2>
              <button
                type="button"
                onClick={onViewAllHistory}
                className="text-[14px] font-bold cursor-pointer whitespace-nowrap hover:underline"
                style={{ color: 'var(--accent)' }}
              >
                সব তালিকা দেখুন
              </button>
            </div>

            {todayEntries.length === 0 ? (
              <p className="text-[14.5px] py-4 text-center" style={{ color: 'var(--text-secondary)' }}>
                আজ এখনও কোনো হিসাব লেখা হয়নি। বাম দিক থেকে প্রথম হিসাবটি যোগ করুন।
              </p>
            ) : (
              <ul className="glass-divider-list">
                {todayEntries.slice(0, 6).map((item) => {
                  const title = item.subcategory
                    ? `${item.categoryName} — ${item.subcategory}`
                    : item.categoryName;
                  return (
                    <li
                      key={item.id}
                      className="py-3 first:pt-1 last:pb-1 flex items-center gap-3"
                    >
                      <span
                        className="w-11 h-11 rounded-[14px] grid place-items-center text-[20px] shrink-0"
                        style={{ background: 'var(--glass-tinted)' }}
                        aria-hidden="true"
                      >
                        {item.emoji || '📝'}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="text-[15.5px] font-bold truncate">{title}</div>
                        <div className="text-[13px] truncate" style={{ color: 'var(--text-secondary)' }}>
                          {item.time}
                          {item.note ? ` · ${item.note}` : ''}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div
                          className="text-[16px] font-bold tabular-taka"
                          style={{
                            color: item.type === 'INCOME' ? 'var(--income)' : 'var(--expense)',
                          }}
                        >
                          {item.type === 'INCOME' ? '+' : '-'}
                          {formatTaka(item.amount)}
                        </div>
                        <div className="flex items-center justify-end gap-1 mt-1">
                          <button
                            type="button"
                            onClick={() => onEditEntry(item)}
                            aria-label={`এডিট করুন: ${title}`}
                            className="p-1.5 rounded-lg cursor-pointer hover:opacity-80"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEntry(item)}
                            aria-label={`মুছুন: ${title}`}
                            className="p-1.5 rounded-lg cursor-pointer hover:opacity-80"
                            style={{ color: 'var(--expense)' }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
