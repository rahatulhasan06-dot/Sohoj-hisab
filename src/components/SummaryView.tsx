import React, { useMemo, useState } from 'react';
import { CloudUpload, Download, Trash2 } from 'lucide-react';
import {
  ChartMode,
  computeCategoryDashboard,
  computePeriodTotals,
  computePieWedges,
  computeSummaryStats,
  formatBanglaDate,
  formatTaka,
  LedgerEntry,
  SummaryPeriod,
  ThemeId,
  THEMES,
  toBanglaDigits,
  todayISO,
} from '../utils/ledger';
import { ThemeDock } from './ThemeDock';
import { PWAInstallButton } from './PWAInstallButton';

interface SummaryViewProps {
  entries: LedgerEntry[];
  activeTheme: ThemeId;
  isSignedIn: boolean;
  localBackupCount: number;
  onChangeTheme: (theme: ThemeId) => void;
  onExportCsv: () => void;
  onRequestClearAll: () => void;
  onMigrateLocalToCloud: () => void;
}

function handleSpecularMove(e: React.PointerEvent<HTMLElement>) {
  if (e.pointerType !== 'mouse') return;
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
}

export function SummaryView({
  entries,
  activeTheme,
  isSignedIn,
  localBackupCount,
  onChangeTheme,
  onExportCsv,
  onRequestClearAll,
  onMigrateLocalToCloud,
}: SummaryViewProps) {
  const [summaryPeriod, setSummaryPeriod] = useState<SummaryPeriod>('MONTHLY');
  const [chartMode, setChartMode] = useState<ChartMode>('PIE');
  const [drillCategoryName, setDrillCategoryName] = useState<string | null>(null);

  const today = todayISO();
  const { dailyExp, monthlyExp, yearlyExp } = useMemo(
    () => computePeriodTotals(entries, today),
    [entries, today]
  );

  const { periodEntries, totalExp, totalInc, balance, sortedCats } = useMemo(
    () => computeSummaryStats(entries, summaryPeriod, today),
    [entries, summaryPeriod, today]
  );

  const allCatDashboard = useMemo(
    () => computeCategoryDashboard(entries, today),
    [entries, today]
  );

  const wedges = useMemo(
    () => computePieWedges(sortedCats, totalExp, 90, 90, 76),
    [sortedCats, totalExp]
  );

  const donutRadius = 64;
  const donutCirc = 2 * Math.PI * donutRadius;
  const donutArcs = useMemo(() => {
    let offset = 0;
    return sortedCats.map((c) => {
      const share = totalExp > 0 ? c.total / totalExp : 0;
      const dash = Math.max(3, share * donutCirc - 3);
      const item = {
        ...c,
        dash,
        offset,
      };
      offset += share * donutCirc;
      return item;
    });
  }, [sortedCats, totalExp, donutCirc]);

  const drillList = useMemo(() => {
    if (!drillCategoryName) return [];
    return periodEntries.filter(
      (e) => e.type === 'EXPENSE' && e.categoryName === drillCategoryName
    );
  }, [periodEntries, drillCategoryName]);

  const periodTitle =
    summaryPeriod === 'DAILY'
      ? 'আজকের (দৈনিক)'
      : summaryPeriod === 'MONTHLY'
      ? 'এই মাসের (মাসিক)'
      : 'এই বছরের (বাৎসরিক)';

  const toggleDrill = (name: string) => {
    setDrillCategoryName((prev) => (prev === name ? null : name));
  };

  return (
    <section aria-label="মোট হিসাব ও ড্যাশবোর্ড" className="panel-in space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="text-[20px] md:text-[24px] font-bold tracking-tight">
          মোট হিসাব ও ড্যাশবোর্ড
        </h1>
        <ThemeDock activeTheme={activeTheme} onChangeTheme={onChangeTheme} />
      </div>

      {/* Period Selector Tiles */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
        {(
          [
            { key: 'DAILY', label: 'দৈনিক খরচ', val: dailyExp },
            { key: 'MONTHLY', label: 'মাসিক খরচ', val: monthlyExp },
            { key: 'YEARLY', label: 'বাৎসরিক খরচ', val: yearlyExp },
          ] as const
        ).map((tile) => {
          const isActive = summaryPeriod === tile.key;
          return (
            <button
              key={tile.key}
              type="button"
              onClick={() => {
                setSummaryPeriod(tile.key);
                setDrillCategoryName(null);
              }}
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

      {/* Period Overview Balance Banner */}
      <div
        className="glass-primary specular rounded-[26px] p-5"
        onPointerMove={handleSpecularMove}
      >
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <div className="text-[13.5px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
              {periodTitle} মোট খরচ
            </div>
            <div
              className="text-[28px] sm:text-[32px] font-bold tabular-taka mt-0.5"
              style={{ color: 'var(--expense)' }}
            >
              {formatTaka(totalExp)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[13.5px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
              {periodTitle} আয় / জমা
            </div>
            <div
              className="text-[22px] sm:text-[24px] font-bold tabular-taka mt-0.5"
              style={{ color: 'var(--income)' }}
            >
              {formatTaka(totalInc)}
            </div>
          </div>
        </div>
        <div
          className="mt-3.5 pt-3.5 flex items-center justify-between text-[15.5px] font-bold"
          style={{ borderTop: '1px solid var(--border-subtle)' }}
        >
          <span>হাতে আছে / ব্যালেন্স</span>
          <span
            className="tabular-taka"
            style={{ color: balance >= 0 ? 'var(--income)' : 'var(--expense)' }}
          >
            {formatTaka(balance)}
          </span>
        </div>
      </div>

      {/* 2-Column Responsive Split on Desktop: Left = Chart + Drilldown + Settings, Right = All 12 Categories Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 space-y-4">
          {/* Interactive Pie / Donut Chart Card */}
          <div className="glass-card rounded-[24px] p-5">
            <div className="flex items-center justify-between gap-2 flex-wrap mb-4">
              <h2 className="text-[17px] font-bold">
                {periodTitle} — {chartMode === 'PIE' ? 'পাই চার্ট' : 'ডোনাট চার্ট'}
              </h2>
              <div className="flex gap-1.5" role="group" aria-label="চার্টের ধরন">
                <button
                  type="button"
                  onClick={() => setChartMode('PIE')}
                  aria-pressed={chartMode === 'PIE'}
                  className="min-h-[38px] px-3 py-1.5 rounded-[12px] text-[13.5px] font-bold cursor-pointer whitespace-nowrap"
                  style={
                    chartMode === 'PIE'
                      ? { background: 'var(--accent-grad)', color: '#fff' }
                      : {
                          background: 'var(--glass-solid)',
                          border: '1.5px solid var(--border-subtle)',
                          color: 'var(--text-primary)',
                        }
                  }
                >
                  পাই চার্ট
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode('DONUT')}
                  aria-pressed={chartMode === 'DONUT'}
                  className="min-h-[38px] px-3 py-1.5 rounded-[12px] text-[13.5px] font-bold cursor-pointer whitespace-nowrap"
                  style={
                    chartMode === 'DONUT'
                      ? { background: 'var(--accent-grad)', color: '#fff' }
                      : {
                          background: 'var(--glass-solid)',
                          border: '1.5px solid var(--border-subtle)',
                          color: 'var(--text-primary)',
                        }
                  }
                >
                  ডোনাট
                </button>
              </div>
            </div>

            {sortedCats.length === 0 ? (
              <p className="text-[15px] py-6 text-center" style={{ color: 'var(--text-secondary)' }}>
                এই সময়ে এখনও কোনো খরচ লেখা হয়নি।
              </p>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row items-center gap-5">
                  <div className="relative w-[180px] h-[180px] shrink-0">
                    <svg
                      width="180"
                      height="180"
                      viewBox="0 0 180 180"
                      role="img"
                      aria-label={`${periodTitle} খরচের চার্ট`}
                    >
                      {chartMode === 'PIE'
                        ? wedges.map((w) =>
                            w.isFullCircle ? (
                              <circle
                                key={w.id}
                                className="pie-wedge"
                                data-selected={drillCategoryName === w.name ? 'true' : 'false'}
                                cx="90"
                                cy="90"
                                r="76"
                                fill={w.color}
                                stroke="var(--glass-solid)"
                                strokeWidth="2"
                                onClick={() => toggleDrill(w.name)}
                              />
                            ) : (
                              <path
                                key={w.id}
                                className="pie-wedge"
                                data-selected={drillCategoryName === w.name ? 'true' : 'false'}
                                d={w.pathD}
                                fill={w.color}
                                stroke="var(--glass-solid)"
                                strokeWidth="2"
                                onClick={() => toggleDrill(w.name)}
                              />
                            )
                          )
                        : (
                          <g transform="rotate(-90 90 90)">
                            <circle
                              cx="90"
                              cy="90"
                              r={donutRadius}
                              fill="none"
                              stroke="rgba(148, 163, 184, 0.18)"
                              strokeWidth="20"
                            />
                            {donutArcs.map((arc) => {
                              const isSel = drillCategoryName === arc.name;
                              return (
                                <circle
                                  key={arc.id}
                                  className="donut-arc"
                                  cx="90"
                                  cy="90"
                                  r={donutRadius}
                                  fill="none"
                                  stroke={arc.color}
                                  strokeWidth={isSel ? 25 : 20}
                                  strokeDasharray={`${arc.dash} ${donutCirc}`}
                                  strokeDashoffset={-arc.offset}
                                  onClick={() => toggleDrill(arc.name)}
                                />
                              );
                            })}
                          </g>
                        )}
                    </svg>
                    {chartMode === 'DONUT' && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-3">
                        <span className="text-[12px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                          মোট খরচ
                        </span>
                        <span className="text-[15.5px] font-bold tabular-taka">
                          {formatTaka(totalExp)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 w-full space-y-2">
                    {sortedCats.map((cat) => {
                      const isSel = drillCategoryName === cat.name;
                      return (
                        <button
                          key={cat.name}
                          type="button"
                          onClick={() => toggleDrill(cat.name)}
                          aria-pressed={isSel}
                          className="w-full text-left p-2 rounded-[13px] cursor-pointer transition-colors"
                          style={{
                            background: isSel ? 'var(--glass-tinted)' : 'transparent',
                          }}
                        >
                          <div className="flex items-center justify-between gap-2 text-[14.5px] font-bold">
                            <span className="truncate flex items-center gap-1.5">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ background: cat.color }}
                                aria-hidden="true"
                              />
                              <span className="truncate">
                                {cat.emoji} {cat.name} ({toBanglaDigits(cat.percent)}%)
                              </span>
                            </span>
                            <span className="tabular-taka shrink-0" style={{ color: 'var(--expense)' }}>
                              {formatTaka(cat.total)}
                            </span>
                          </div>
                          <div
                            className="w-full h-2 rounded-full overflow-hidden mt-1.5"
                            style={{ background: 'rgba(100, 116, 139, 0.18)' }}
                          >
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{ width: `${cat.percent}%`, background: cat.color }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Category Drilldown List */}
                {drillCategoryName && (
                  <div
                    className="mt-4 pt-3.5 space-y-2"
                    style={{ borderTop: '1px solid var(--border-subtle)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[15px] font-bold">
                        {drillCategoryName} — বিস্তারিত ({toBanglaDigits(drillList.length)}টি)
                      </h3>
                      <button
                        type="button"
                        onClick={() => setDrillCategoryName(null)}
                        className="min-h-[34px] px-3 py-1 rounded-xl text-[13px] font-bold cursor-pointer"
                        style={{
                          background: 'var(--glass-solid)',
                          border: '1.5px solid var(--border-subtle)',
                        }}
                      >
                        বন্ধ
                      </button>
                    </div>
                    {drillList.length === 0 ? (
                      <p className="text-[14px]" style={{ color: 'var(--text-secondary)' }}>
                        এই সময়ে {drillCategoryName} খাতে কোনো খরচ নেই।
                      </p>
                    ) : (
                      <ul className="glass-divider-list">
                        {drillList.map((d) => (
                          <li
                            key={d.id}
                            className="py-2 flex items-center justify-between gap-2 text-[14.5px]"
                          >
                            <span className="truncate">
                              {d.subcategory || d.categoryName} ·{' '}
                              <span style={{ color: 'var(--text-secondary)' }}>
                                {formatBanglaDate(d.date, today)}
                              </span>
                            </span>
                            <strong className="tabular-taka shrink-0" style={{ color: 'var(--expense)' }}>
                              {formatTaka(d.amount)}
                            </strong>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Theme & Backup Controls Card */}
          <div className="glass-card rounded-[24px] p-5 space-y-3.5">
            <h2 className="text-[16.5px] font-bold">থিম রঙ ও ব্যাকআপ</h2>
            <div className="flex gap-2 flex-wrap" role="group" aria-label="থিম বাছাই">
              {THEMES.map((t) => {
                const isSel = activeTheme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onChangeTheme(t.id)}
                    aria-pressed={isSel}
                    className="min-h-[42px] px-3.5 py-2 rounded-[14px] text-[14.5px] font-bold cursor-pointer whitespace-nowrap active:scale-95 transition-transform"
                    style={
                      isSel
                        ? {
                            background: 'var(--accent-grad)',
                            color: '#fff',
                            border: '1.5px solid transparent',
                          }
                        : {
                            background: 'var(--glass-solid)',
                            color: 'var(--text-primary)',
                            border: '1.5px solid var(--border-subtle)',
                          }
                    }
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="flex gap-2.5 flex-wrap pt-1">
              <PWAInstallButton />

              <button
                type="button"
                onClick={onExportCsv}
                className="min-h-[44px] px-4 py-2 rounded-[14px] text-[14.5px] font-bold text-white inline-flex items-center gap-2 cursor-pointer whitespace-nowrap active:scale-95 transition-transform"
                style={{ background: 'var(--accent-grad)' }}
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>এক্সেল (CSV) ডাউনলোড</span>
              </button>

              {isSignedIn && localBackupCount > 0 && (
                <button
                  type="button"
                  onClick={onMigrateLocalToCloud}
                  className="min-h-[44px] px-4 py-2 rounded-[14px] text-[14.5px] font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap active:scale-95 transition-transform"
                  style={{
                    background: 'var(--glass-solid)',
                    border: '1.5px solid var(--accent)',
                    color: 'var(--accent)',
                  }}
                >
                  <CloudUpload className="w-4 h-4 shrink-0" />
                  <span>লোকাল হিসাব ক্লাউডে তুলুন ({toBanglaDigits(localBackupCount)})</span>
                </button>
              )}

              <button
                type="button"
                onClick={onRequestClearAll}
                className="min-h-[44px] px-4 py-2 rounded-[14px] text-[14.5px] font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap active:scale-95 transition-transform"
                style={{
                  color: 'var(--expense)',
                  border: '1.5px solid rgba(214, 48, 49, 0.28)',
                  background: 'rgba(214, 48, 49, 0.10)',
                }}
              >
                <Trash2 className="w-4 h-4 shrink-0" />
                <span>সব হিসাব মুছুন</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column (6 cols on lg): Every-Category Daily / Monthly / Yearly Dashboard */}
        <div className="lg:col-span-6 glass-card rounded-[24px] p-5 space-y-3.5">
          <div>
            <h2 className="text-[17px] font-bold">প্রতিটি ক্যাটাগরির ড্যাশবোর্ড</h2>
            <p className="text-[13.5px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              দৈনিক, মাসিক ও বাৎসরিক খরচের সম্পূর্ণ হিসাব (বিস্তারিত দেখতে চাপ দিন)
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2.5">
            {allCatDashboard.map((cat) => {
              const isSel = drillCategoryName === cat.name;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleDrill(cat.name)}
                  onPointerMove={handleSpecularMove}
                  aria-pressed={isSel}
                  className="specular text-left rounded-[18px] p-3.5 cursor-pointer transition-all active:scale-[0.98]"
                  style={{
                    background: isSel ? 'var(--glass-tinted)' : 'var(--glass-solid)',
                    border: isSel
                      ? '1.5px solid var(--accent)'
                      : '1.5px solid var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-[15.5px] font-bold truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ background: cat.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        {cat.emoji} {cat.name}
                      </span>
                    </span>
                    <span
                      className="text-[12.5px] font-semibold shrink-0"
                      style={{ color: 'var(--text-tertiary)' }}
                    >
                      {toBanglaDigits(cat.count)} বার
                    </span>
                  </div>

                  <div
                    className="grid grid-cols-3 gap-2 mt-2.5 pt-2.5 text-center"
                    style={{ borderTop: '1px solid var(--border-subtle)' }}
                  >
                    <div>
                      <div className="text-[11.5px] font-semibold" style={{ color: 'var(--text-tertiary)' }}>
                        দৈনিক
                      </div>
                      <div
                        className="text-[14px] font-bold tabular-taka mt-0.5 truncate"
                        style={{ color: cat.dTotal > 0 ? 'var(--expense)' : 'var(--text-primary)' }}
                      >
                        {formatTaka(cat.dTotal)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11.5px] font-semibold" style={{ color: 'var(--text-tertiary)' }}>
                        মাসিক
                      </div>
                      <div
                        className="text-[14px] font-bold tabular-taka mt-0.5 truncate"
                        style={{ color: cat.mTotal > 0 ? 'var(--expense)' : 'var(--text-primary)' }}
                      >
                        {formatTaka(cat.mTotal)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11.5px] font-semibold" style={{ color: 'var(--text-tertiary)' }}>
                        বাৎসরিক
                      </div>
                      <div
                        className="text-[14px] font-bold tabular-taka mt-0.5 truncate"
                        style={{ color: cat.yTotal > 0 ? 'var(--expense)' : 'var(--text-primary)' }}
                      >
                        {formatTaka(cat.yTotal)}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
