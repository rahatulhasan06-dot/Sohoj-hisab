import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  const isNativeAndroidApk =
    typeof window !== 'undefined' &&
    Boolean((window as Window & { AndroidBridge?: unknown }).AndroidBridge);

  if (isInstalled || isNativeAndroidApk) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="min-h-[44px] px-4 py-2 rounded-[14px] text-[14.5px] font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap active:scale-95 transition-transform"
        style={{
          background: 'var(--glass-solid)',
          border: '1.5px solid var(--accent)',
          color: 'var(--accent)',
        }}
      >
        <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{isInstallable ? 'ফোনে অ্যাপ ইনস্টল করুন' : 'অ্যাপ ইনস্টল গাইড'}</span>
      </button>

      {showGuide &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: 'var(--scrim)' }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowGuide(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="pwa-guide-title"
              className="glass-solid w-full max-w-md rounded-3xl p-6 space-y-4 panel-in"
            >
              <h2 id="pwa-guide-title" className="text-lg font-bold">
                {isIOS ? 'আইফোনে অ্যাপ ইনস্টল করুন' : 'অ্যান্ড্রয়েড ফোনে অ্যাপ ইনস্টল করুন'}
              </h2>

              {isIOS ? (
                <ol className="space-y-2 text-[15px] list-decimal list-inside" style={{ color: 'var(--text-secondary)' }}>
                  <li>Safari ব্রাউজারের নিচের <strong>Share</strong> বাটনে চাপ দিন।</li>
                  <li>নিচে স্ক্রল করে <strong>Add to Home Screen</strong> সিলেক্ট করুন।</li>
                  <li>উপরের <strong>Add</strong> বাটনে চাপ দিলেই অ্যাপ আইকন চলে আসবে।</li>
                </ol>
              ) : (
                <ol className="space-y-2 text-[15px] list-decimal list-inside" style={{ color: 'var(--text-secondary)' }}>
                  <li>অ্যাপটি শেয়ার করা লিংকে Android Chrome ব্রাউজারে খুলুন।</li>
                  <li>উপরের ডানদিকের মেনু (<strong>⋮</strong>) থেকে <strong>Install app</strong> অথবা <strong>Add to Home screen</strong> চাপুন।</li>
                  <li>ইনস্টল হয়ে গেলে এটি সাধারণ অ্যান্ড্রয়েড অ্যাপের মতো অফলাইনেও চলবে।</li>
                </ol>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full min-h-[44px] py-2.5 rounded-2xl text-[15px] font-bold text-white cursor-pointer"
                style={{ background: 'var(--accent-grad)' }}
              >
                বুঝেছি
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
