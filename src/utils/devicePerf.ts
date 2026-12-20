export interface DevicePerfSignals {
  deviceMemoryGb?: number;
  hardwareConcurrency?: number;
  prefersReducedMotion?: boolean;
  isAndroidWebView?: boolean;
  isCompactTouch?: boolean;
}

/**
 * Determines whether to activate low-RAM / lightweight rendering mode
 * (disabling expensive GPU backdrop-filter passes and pointer specular overlays)
 * so 2GB–4GB RAM Android phones maintain smooth 60 FPS scrolling.
 */
export function shouldUseLiteGraphics(signals: DevicePerfSignals): boolean {
  if (signals.prefersReducedMotion) return true;
  if (signals.isAndroidWebView) return true;
  if (typeof signals.deviceMemoryGb === 'number' && signals.deviceMemoryGb <= 4) {
    return true;
  }
  if (
    typeof signals.hardwareConcurrency === 'number' &&
    signals.hardwareConcurrency > 0 &&
    signals.hardwareConcurrency <= 4
  ) {
    return true;
  }
  if (signals.isCompactTouch) return true;
  return false;
}

/**
 * Applies `data-perf="lite"` on `<html>` when running on a 4GB (or lower) RAM phone,
 * touch mobile device, or Android APK WebView.
 */
export function applyDevicePerfClass(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  const nav = navigator as Navigator & { deviceMemory?: number };
  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isCompactTouch =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(max-width: 768px), (hover: none)').matches;
  const isAndroidWebView = Boolean(
    (window as Window & { AndroidBridge?: unknown }).AndroidBridge
  );

  const lite = shouldUseLiteGraphics({
    deviceMemoryGb: nav.deviceMemory,
    hardwareConcurrency: nav.hardwareConcurrency,
    prefersReducedMotion,
    isAndroidWebView,
    isCompactTouch,
  });

  document.documentElement.setAttribute('data-perf', lite ? 'lite' : 'full');
  return lite;
}

/**
 * Pagination slice helper for keeping large ledger lists lightweight in DOM memory.
 */
export function paginateItems<T>(items: T[], limit: number): {
  visible: T[];
  hasMore: boolean;
  remaining: number;
} {
  const safeLimit = Math.max(1, Math.floor(limit));
  const visible = items.slice(0, safeLimit);
  const remaining = Math.max(0, items.length - visible.length);
  return {
    visible,
    hasMore: remaining > 0,
    remaining,
  };
}
