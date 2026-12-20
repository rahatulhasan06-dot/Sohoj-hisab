interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'var(--scrim)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="glass-solid w-full max-w-sm rounded-3xl p-6 space-y-4 panel-in"
      >
        <h2 id="confirm-dialog-title" className="text-lg font-bold">
          {title}
        </h2>
        <p className="text-[15px]" style={{ color: 'var(--text-secondary)' }}>
          {description}
        </p>
        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 min-h-[44px] px-4 py-2 rounded-2xl text-[14.5px] font-bold cursor-pointer whitespace-nowrap"
            style={{
              background: 'var(--glass-secondary)',
              border: '1.5px solid var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            বাতিল
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 min-h-[44px] px-4 py-2 rounded-2xl text-[14.5px] font-bold text-white cursor-pointer whitespace-nowrap"
            style={{ background: 'linear-gradient(135deg, #e53935 0%, #c62828 100%)' }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
