import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Cloud } from 'lucide-react';
import { buildApkAuthCallbackUrl } from '../utils/apkAuth';

interface ApkAuthBridgeProps {
  authState: string;
}

export function ApkAuthBridge({ authState }: ApkAuthBridgeProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [callbackUrl, setCallbackUrl] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setError(null);
    try {
      const mod = await import('../services/cloudSession');
      const tokens = await mod.signInWithGoogleForApk();
      if (!tokens.idToken && !tokens.accessToken) {
        setError('গুগল টোকেন পাওয়া যায়নি। আবার চেষ্টা করুন।');
        return;
      }
      const nextUrl = buildApkAuthCallbackUrl({
        state: authState,
        idToken: tokens.idToken,
        accessToken: tokens.accessToken,
      });
      setCallbackUrl(nextUrl);
      window.location.replace(nextUrl);
    } catch {
      setError('গুগল সাইন-ইন সম্পন্ন হয়নি। পপ-আপ অনুমতি দিয়ে আবার চেষ্টা করুন।');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4">
      <div className="ambient-backdrop fixed inset-0 pointer-events-none z-0" aria-hidden="true" />
      <main className="relative z-10 glass-solid w-full max-w-md rounded-[28px] p-6 space-y-5 text-center">
        <div
          className="w-14 h-14 mx-auto rounded-[18px] grid place-items-center text-white text-2xl font-bold"
          style={{
            background: 'var(--accent-grad)',
            boxShadow: '0 8px 22px var(--accent-soft)',
          }}
          aria-hidden="true"
        >
          ৳
        </div>

        <div className="space-y-1.5">
          <h1 className="text-[22px] font-bold tracking-tight">সহজ হিসাব — APK ক্লাউড লগইন</h1>
          <p className="text-[14.5px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            আপনার Google অ্যাকাউন্ট দিয়ে সাইন-ইন করলে অ্যান্ড্রয়েড অ্যাপে স্বয়ংক্রিয়ভাবে ক্লাউড সিঙ্ক চালু হবে।
          </p>
        </div>

        {callbackUrl ? (
          <div className="space-y-3 pt-1">
            <div
              className="flex items-center justify-center gap-2 text-[15px] font-bold"
              style={{ color: 'var(--income)' }}
            >
              <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>সাইন-ইন সফল হয়েছে! অ্যাপে ফিরে যাওয়া হচ্ছে…</span>
            </div>
            <a
              href={callbackUrl}
              className="w-full min-h-[50px] px-5 py-3 rounded-[18px] text-[16px] font-bold text-white inline-flex items-center justify-center gap-2"
              style={{ background: 'var(--save-grad)' }}
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>সহজ হিসাব অ্যাপে ফিরে যান</span>
            </a>
          </div>
        ) : (
          <div className="space-y-3 pt-1">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={busy}
              className="w-full min-h-[52px] px-5 py-3 rounded-[18px] text-[16px] font-bold text-white inline-flex items-center justify-center gap-2.5 cursor-pointer active:scale-[0.98] transition-transform disabled:opacity-60"
              style={{
                background: 'var(--accent-grad)',
                boxShadow: '0 8px 20px var(--accent-soft)',
              }}
            >
              <Cloud className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{busy ? 'গুগলের সাথে যুক্ত হচ্ছে…' : 'Google অ্যাকাউন্ট দিয়ে সাইন-ইন করুন'}</span>
            </button>

            {error && (
              <p
                role="alert"
                className="text-[14px] font-semibold"
                style={{ color: 'var(--expense)' }}
              >
                {error}
              </p>
            )}

            <a
              href="sohojhisab://auth-callback#cancelled=1"
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-1.5 text-[14px] font-bold"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span>বাতিল করে অ্যাপে ফিরুন</span>
            </a>
          </div>
        )}
      </main>
    </div>
  );
}
