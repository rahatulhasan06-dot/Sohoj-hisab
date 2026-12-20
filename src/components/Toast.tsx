interface ToastProps {
  visible: boolean;
  message: string;
  canUndo: boolean;
  onUndo: () => void;
}

export function Toast({ visible, message, canUndo, onUndo }: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="glass-primary fixed top-4 left-1/2 z-50 px-4 py-3 rounded-2xl flex items-center gap-3 text-[15px] font-bold transition-all duration-200 max-w-[92vw]"
      style={{
        transform: visible ? 'translate(-50%, 0)' : 'translate(-50%, -96px)',
        opacity: visible ? 1 : 0,
        pointerEvents: visible ? 'auto' : 'none',
      }}
    >
      <span className="truncate">{message}</span>
      {canUndo && (
        <button
          type="button"
          onClick={onUndo}
          className="px-3 py-1.5 rounded-xl text-[13.5px] font-bold text-white cursor-pointer whitespace-nowrap shrink-0 active:scale-95 transition-transform"
          style={{ background: 'var(--accent-grad)' }}
        >
          ফেরত আনুন
        </button>
      )}
    </div>
  );
}
