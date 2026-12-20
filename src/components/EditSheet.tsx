import { useEffect, useState } from 'react';
import { LedgerEntry, parseAmount } from '../utils/ledger';

interface EditSheetProps {
  entry: LedgerEntry | null;
  onClose: () => void;
  onSave: (entry: LedgerEntry, newAmount: number, newNote: string) => void;
  onInvalid: (msg: string) => void;
}

export function EditSheet({ entry, onClose, onSave, onInvalid }: EditSheetProps) {
  const [amountText, setAmountText] = useState('');
  const [noteText, setNoteText] = useState('');

  useEffect(() => {
    if (entry) {
      setAmountText(String(entry.amount));
      setNoteText(entry.note || '');
    }
  }, [entry]);

  useEffect(() => {
    if (!entry) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [entry, onClose]);

  if (!entry) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseAmount(amountText);
    if (parsed <= 0) {
      onInvalid('সঠিক টাকা লিখুন');
      return;
    }
    onSave(entry, parsed, noteText.trim());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4"
      style={{ background: 'var(--scrim)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-sheet-title"
        className="glass-solid w-full max-w-lg rounded-t-[28px] md:rounded-[28px] px-5 pt-3.5 pb-7 panel-in"
      >
        <div
          className="w-10 h-1 rounded-full mx-auto mb-3.5 md:hidden"
          style={{ background: 'rgba(100, 116, 139, 0.42)' }}
          aria-hidden="true"
        />
        <h2 id="edit-sheet-title" className="text-[19px] font-bold mb-4">
          হিসাব এডিট করুন — {entry.categoryName}
          {entry.subcategory ? ` (${entry.subcategory})` : ''}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="edit-amount-input"
              className="block text-[14px] font-semibold mb-1.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              টাকার পরিমাণ (৳)
            </label>
            <input
              id="edit-amount-input"
              type="text"
              inputMode="decimal"
              value={amountText}
              onChange={(e) => setAmountText(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl text-2xl font-bold tabular-taka outline-none"
              style={{
                background: 'var(--glass-solid)',
                border: '1.5px solid var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
              autoFocus
            />
          </div>

          <div>
            <label
              htmlFor="edit-note-input"
              className="block text-[14px] font-semibold mb-1.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              নোট
            </label>
            <input
              id="edit-note-input"
              type="text"
              maxLength={240}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="নোট লিখুন"
              className="w-full px-4 py-3 rounded-2xl text-[15.5px] outline-none"
              style={{
                background: 'var(--glass-solid)',
                border: '1.5px solid var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[46px] px-4 py-2.5 rounded-2xl text-[15px] font-bold cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
              style={{
                background: 'var(--glass-secondary)',
                border: '1.5px solid var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              বাতিল
            </button>
            <button
              type="submit"
              className="flex-[1.4] min-h-[46px] px-4 py-2.5 rounded-2xl text-[15px] font-bold text-white cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
              style={{ background: 'var(--accent-grad)' }}
            >
              পরিবর্তন সেভ করুন
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
