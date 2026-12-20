import { ThemeId, THEMES } from '../utils/ledger';

interface ThemeDockProps {
  activeTheme: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
}

export function ThemeDock({ activeTheme, onChangeTheme }: ThemeDockProps) {
  return (
    <div
      className="glass-card inline-flex items-center gap-1.5 px-2 py-1.5 rounded-full shrink-0"
      role="group"
      aria-label="থিম রঙ পরিবর্তন করুন"
    >
      {THEMES.map((t) => {
        const isActive = activeTheme === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onChangeTheme(t.id)}
            aria-label={`${t.label} থিম`}
            aria-pressed={isActive}
            title={t.label}
            className="w-6 h-6 sm:w-7 sm:h-7 rounded-full cursor-pointer transition-transform active:scale-90 shrink-0"
            style={{
              background: t.swatch,
              border: isActive ? '2.5px solid var(--text-primary)' : '2px solid transparent',
              transform: isActive ? 'scale(1.1)' : 'scale(1)',
              boxShadow: isActive ? '0 3px 10px rgba(0,0,0,0.22)' : 'none',
            }}
          />
        );
      })}
    </div>
  );
}
