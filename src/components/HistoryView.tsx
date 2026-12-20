import React, { useDeferredValue, useMemo, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import {
  computePeriodTotals,
  filterEntries,
  formatBanglaDate,
  formatTaka,
  groupEntriesByDate,
  LedgerEntry,
  PeriodFilter,
  ThemeId,
  toBanglaDigits,
  todayISO,
} from '../utils/ledger';
import { paginateItems } from '../utils/devicePerf';
import { ThemeDock } from './ThemeDock';

interface HistoryViewProps {
  entries: LedgerEntry[];
  activeTheme: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
  onEditEntry: (entry: LedgerEntry) => void;
  onDeleteEntry: (entry: LedgerEntry) => void;
  onGoToAdd: () => void;
}

const PERIOD_OPTIONS: Array<{ id: PeriodFilter; label: string }> = [
  { id: 'ALL', label: 'সব হিসাব' },
  { id: 'DAILY', label: 'আজকের' },
  { id: 'MONTHLY', label: 'এই মাসের' },
  { id: 'YEARLY', label: 'এই বছরের' },
];

const HISTORY_PAGE_SIZE = 30;

function handleSpecularMove(e: React.PointerEvent<HTMLElement>) {
  if (e.pointerType !== 'mouse') return;
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
}

export function HistoryView({
  entries,
  activeTheme,
  onChangeTheme,
  onEditEntry,
  onDeleteEntry,
  onGoToAdd,
}: HistoryViewProps) {
  const [period, setPeriod] = useState<PeriodFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [visibleLimit, setVisibleLimit] = useState<number>(HISTORY_PAGE_SIZE);

  const deferredQuery = useDeferredValue(searchQuery);
  const today = useMemo(() => todayISO(), []);
  const { dailyExp, monthlyExp, yearlyExp } = useMemo(
    () => computePeriodTotals(entries, today),
    [entries, today]
  );

  const filtered = useMemo(
    () => filterEntries(entries, period, deferredQuery, today),
    [entries, period, deferredQuery, today]
  );

  const { visible: pagedEntries, hasMore, remaining } = useMemo(
    () => paginateItems(filtered, visibleLimit),
    [filtered, visibleLimit]
  );

  const grouped = useMemo(() => groupEntriesByDate(pagedEntries), [pagedEntries]);

  const handleSelectPeriod = (next: PeriodFilter) => {
    setPeriod(next);
    setVisibleLimit(HISTORY_PAGE_SIZE);
  };

  return (
    <section aria-label="সব হিসাবের তালিকা" className="panel-in space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="text-[20px] md:text-[24px] font-bold tracking-tight">
          সব হিসাবের তালিকা
        </h1>
        <ThemeDock activeTheme={activeTheme} onChangeTheme={onChangeTheme} />
      </div>

      {/* 3 Interactive Period Summary Tiles */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
        {(
          [
            { key: 'DAILY', label: 'দৈনিক খরচ', val: dailyExp },
            { key: 'MONTHLY', label: 'মাসিক খরচ', val: monthlyExp },
            { key: 'YEARLY', label: 'বাৎসরিক খরচ', val: yearlyExp },
          ] as const
        ).map((tile) => {
          const isActive = period === tile.key;
          return (
            <button
              key={tile.key}
              type="button"
              onClick={() => handleSelectPeriod(isActive ? 'ALL' : tile.key)}
              aria-pressed={isActive}
              className="glass-primary rounded-[20px] py-3.5 px-2.5 text-center cursor-pointer transition-all active:scale-95"
              style={
                isActive
                  ? {
                      borderColor: 'var(--accent)',
                      background: 'var(--glass-tinted)',
                    }
                  : undefined
              }
            >
              <div className="text-[13px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                {tile.label}
              </div>
              <div
                className="text-[17px] sm:text-[20px] font-bold tabular-taka mt-1 truncate"
                style={{ color: 'var(--expense)' }}
              >
                {formatTaka(tile.val)}
              </div>
            </button>
          );
        })}
      </div>

      {/* Search & Filter Controls */}
      <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <div className="relative flex-1 max-w-xl">
          <Search
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: 'var(--text-tertiary)' }}
            aria-hidden="true"
          />
          <label htmlFor="history-search-input" className="sr-only">
            হিসাব খুঁজুন
          </label>
          <input
            id="history-search-input"
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setVisibleLimit(HISTORY_PAGE_SIZE);
            }}
            placeholder="খুঁজুন (যেমন: মাছ, চাল, কারেন্ট বিল, রাহাত)…"
            className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-[16px] text-[15.5px] outline-none"
            style={{
              background: 'var(--glass-solid)',
              border: '1.5px solid var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          />
        </div>

        <div className="flex gap-2 flex-wrap" role="group" aria-label="সময়ের ফিল্টার">
          {PERIOD_OPTIONS.map((opt) => {
            const isSel = period === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelectPeriod(opt.id)}
                aria-pressed={isSel}
                className="min-h-[42px] px-3.5 py-2 rounded-[14px] text-[14.5px] font-bold cursor-pointer whitespace-nowrap transition-all active:scale-95"
                style={
                  isSel
                    ? {
                        background: 'var(--accent-grad)',
                        color: '#fff',
                        border: '1.5px solid transparent',
                        boxShadow: '0 6px 14px var(--accent-soft)',
                      }
                    : {
                        background: 'var(--glass-solid)',
                        color: 'var(--text-primary)',
                        border: '1.5px solid var(--border-subtle)',
                      }
                }
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grouped Transaction List */}
      {grouped.length === 0 ? (
        <div className="glass-card rounded-[24px] py-10 px-6 text-center space-y-3">
          <div className="text-[18px] font-bold">এই সময়ে কোনো হিসাব পাওয়া যায়নি</div>
          <p className="text-[15px]" style={{ color: 'var(--text-secondary)' }}>
            নতুন হিসাব যোগ করতে নিচের বাটনে চাপ দিন অথবা সার্চ শব্দ পরিবর্তন করুন।
          </p>
          <button
            type="button"
            onClick={onGoToAdd}
            className="min-h-[44px] px-5 py-2.5 rounded-2xl text-[15px] font-bold text-white cursor-pointer"
            style={{ background: 'var(--accent-grad)' }}
          >
            নতুন হিসাব লিখুন
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {grouped.map((group) => (
            <div key={group.date} className="space-y-2.5">
              <div
                className="flex items-center justify-between px-1 text-[14.5px] font-bold"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span>{formatBanglaDate(group.date, today)}</span>
                <span className="tabular-taka" style={{ color: 'var(--expense)' }}>
                  দিনের খরচ: {formatTaka(group.dayExpense)}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 items-start">
                {group.items.map((item) => {
                  const isOpen = expandedId === item.id;
                  const title = item.subcategory
                    ? `${item.categoryName} — ${item.subcategory}`
                    : item.categoryName;
                  return (
                    <article
                      key={item.id}
                      onPointerMove={handleSpecularMove}
                      className="history-card glass-card specular rounded-[22px] p-4 transition-transform"
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedId(isOpen ? null : item.id)}
                        aria-expanded={isOpen}
                        aria-label={`${title}, ${formatTaka(item.amount)} — বিস্তারিত`}
                        className="w-full flex items-center gap-3 text-left cursor-pointer"
                      >
                        <span
                          className="w-12 h-12 rounded-[15px] grid place-items-center text-[22px] shrink-0"
                          style={{ background: 'var(--glass-tinted)' }}
                          aria-hidden="true"
                        >
                          {item.emoji || '📝'}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="text-[16px] font-bold truncate">{title}</div>
                          <div
                            className="text-[13.5px] mt-0.5 truncate"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {formatBanglaDate(item.date, today)} · {item.time}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className="text-[17.5px] font-bold tabular-taka"
                            style={{
                              color:
                                item.type === 'INCOME' ? 'var(--income)' : 'var(--expense)',
                            }}
                          >
                            {item.type === 'INCOME' ? '+' : '-'}
                            {formatTaka(item.amount)}
                          </span>
                          <ChevronDown
                            className="w-4 h-4 transition-transform duration-200"
                            style={{
                              color: 'var(--text-tertiary)',
                              transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                            }}
                            aria-hidden="true"
                          />
                        </div>
                      </button>

                      <div
                        className="accordion-wrap"
                        data-open={isOpen ? 'true' : 'false'}
                        aria-hidden={!isOpen}
                      >
                        <div className="overflow-hidden">
                          <div
                            className="mt-3 pt-3 flex items-center justify-between gap-3 flex-wrap"
                            style={{ borderTop: '1px solid var(--border-subtle)' }}
                          >
                            <div
                              className="text-[14px]"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {item.note ? `নোট: ${item.note}` : 'কোনো নোট নেই'}
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                tabIndex={isOpen ? 0 : -1}
                                onClick={() => onEditEntry(item)}
                                aria-label={`এডিট করুন: ${title}`}
                                className="min-h-[40px] px-3.5 py-1.5 rounded-[12px] text-[13.5px] font-bold cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
                                style={{
                                  background: 'var(--glass-solid)',
                                  border: '1.5px solid var(--border-subtle)',
                                  color: 'var(--text-primary)',
                                }}
                              >
                                এডিট
                              </button>
                              <button
                                type="button"
                                tabIndex={isOpen ? 0 : -1}
                                onClick={() => onDeleteEntry(item)}
                                aria-label={`মুছুন: ${title}`}
                                className="min-h-[40px] px-3.5 py-1.5 rounded-[12px] text-[13.5px] font-bold cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
                                style={{
                                  color: 'var(--expense)',
                                  border: '1.5px solid rgba(214, 48, 49, 0.28)',
                                  background: 'rgba(214, 48, 49, 0.10)',
                                }}
                              >
                                মুছুন
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ))}

          {hasMore && (
            <div className="pt-1 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + HISTORY_PAGE_SIZE)}
                className="glass-solid min-h-[44px] px-6 py-2.5 rounded-2xl text-[14.5px] font-bold cursor-pointer active:scale-95 transition-transform"
                style={{ color: 'var(--accent)' }}
              >
                আরও হিসাব দেখুন (বাকি {toBanglaDigits(remaining)}টি)
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
