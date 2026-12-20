import { Cloud, LogOut, PencilLine, ClipboardList, PieChart } from 'lucide-react';
import type { CloudUserSummary } from '../services/cloudSession';
import { TabId } from '../utils/ledger';

interface HeaderBarProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  user: CloudUserSummary | null;
  authBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: typeof PencilLine }> = [
  { id: 'add', label: 'হিসাব লিখুন', icon: PencilLine },
  { id: 'history', label: 'তালিকা', icon: ClipboardList },
  { id: 'summary', label: 'মোট হিসাব', icon: PieChart },
];

export function HeaderBar({
  activeTab,
  onSelectTab,
  user,
  authBusy,
  onSignIn,
  onSignOut,
}: HeaderBarProps) {
  const activeIdx = NAV_ITEMS.findIndex((item) => item.id === activeTab);

  return (
    <>
      {/* Desktop & Mobile Top Bar (Clean 3-Zone Contract on Desktop) */}
      <header className="relative z-20 max-w-6xl mx-auto px-4 md:px-6 pt-4 pb-2 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Brand wordmark (single line) */}
        <button
          type="button"
          onClick={() => onSelectTab('add')}
          className="flex items-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0 text-left"
        >
          <span
            className="w-10 h-10 rounded-[13px] grid place-items-center text-white text-xl font-bold shrink-0"
            style={{
              background: 'var(--accent-grad)',
              boxShadow: '0 8px 20px var(--accent-soft)',
            }}
            aria-hidden="true"
          >
            ৳
          </span>
          <span className="text-[21px] font-bold tracking-tight whitespace-nowrap">
            সহজ হিসাব
          </span>
        </button>

        {/* Zone 2: Desktop Navigation Tabs */}
        <nav
          aria-label="মূল মেনু"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className="relative py-2 text-[15.5px] font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                style={{
                  color: isActive ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 bottom-0 h-[2.5px] rounded-full transition-transform duration-200 origin-center"
                  style={{
                    background: 'var(--accent)',
                    transform: isActive ? 'scaleX(1)' : 'scaleX(0)',
                  }}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Account / Cloud Sync Action */}
        <div className="flex items-center shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              disabled={authBusy}
              aria-label="সাইন আউট করুন"
              title={user.displayName || user.email || 'ক্লাউড অ্যাকাউন্ট'}
              className="glass-card min-h-[42px] px-3.5 py-2 rounded-2xl inline-flex items-center gap-2 text-[14px] font-bold cursor-pointer whitespace-nowrap shrink-0 active:scale-95 transition-transform"
              style={{ color: 'var(--text-primary)' }}
            >
              <span className="max-w-[110px] sm:max-w-[150px] truncate">
                {user.displayName?.split(' ')[0] || 'ক্লাউড'}
              </span>
              <LogOut className="w-4 h-4 shrink-0" style={{ color: 'var(--text-secondary)' }} />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="min-h-[42px] px-4 py-2 rounded-2xl inline-flex items-center gap-2 text-[14px] font-bold text-white cursor-pointer whitespace-nowrap shrink-0 active:scale-95 transition-transform"
              style={{
                background: 'var(--accent-grad)',
                boxShadow: '0 6px 18px var(--accent-soft)',
              }}
            >
              <Cloud className="w-4 h-4 shrink-0" />
              <span>{authBusy ? 'যুক্ত হচ্ছে...' : 'ক্লাউড সিঙ্ক'}</span>
            </button>
          )}
        </div>
      </header>

      {/* Mobile Floating Liquid Glass Bottom Navigation (<= 66px height, well below 15% sticky cap) */}
      <div className="md:hidden fixed left-0 right-0 bottom-0 z-40 px-3.5 pt-2 pb-[calc(10px+env(safe-area-inset-bottom))] flex justify-center pointer-events-none">
        <nav
          aria-label="মোবাইল মূল মেনু"
          className="glass-primary pointer-events-auto w-full max-w-[500px] p-1.5 rounded-[26px] relative grid grid-cols-3"
        >
          <div
            aria-hidden="true"
            className="absolute top-1.5 bottom-1.5 left-1.5 rounded-[20px] pointer-events-none transition-transform duration-250"
            style={{
              width: 'calc((100% - 12px) / 3)',
              background: 'var(--glass-tinted)',
              border: '1.5px solid var(--accent-soft)',
              transform: `translateX(${activeIdx * 100}%)`,
            }}
          />
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className="relative z-10 min-h-[50px] py-1.5 px-2 flex flex-col items-center justify-center gap-1 text-[13px] font-bold cursor-pointer whitespace-nowrap transition-colors active:scale-95"
                style={{
                  color: isActive ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </>
  );
}
