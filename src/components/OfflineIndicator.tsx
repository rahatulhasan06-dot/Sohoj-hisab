import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-4 left-4 z-50 px-3.5 py-2 rounded-2xl text-[13.5px] font-bold text-white flex items-center gap-2 shadow-lg"
      style={{ background: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)' }}
    >
      <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>অফলাইন মোড — আপনার হিসাব ডিভাইসে সংরক্ষিত থাকছে</span>
    </div>
  );
}
