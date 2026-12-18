import { useEffect, useState } from 'react';
import { Lock, ShieldAlert, X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="animate-fade-in w-full max-w-md rounded-xl border border-[#E6E0D8] bg-white p-6 shadow-[0_24px_60px_rgba(30,30,30,0.16)]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            {destructive && (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-700">
                <ShieldAlert className="h-5 w-5" />
              </div>
            )}
            <h3
              id="confirm-modal-title"
              className="font-display text-xl font-semibold text-[#1E1E1E]"
            >
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="text-[#8C7A6B] hover:text-[#1E1E1E] p-1 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#5C5752]">{description}</p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-[#E6E0D8] bg-white px-4 py-2.5 text-sm font-medium text-[#1E1E1E] hover:bg-[#FAF9F6] transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-lg px-4 py-2.5 text-sm font-medium text-white transition-colors cursor-pointer ${
              destructive
                ? 'bg-red-700 hover:bg-red-800'
                : 'bg-[#1E1E1E] hover:bg-[#35312D]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

interface PinModalProps {
  open: boolean;
  expectedPin: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export function PinModal({ open, expectedPin, onSuccess, onCancel }: PinModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setPin('');
      setError('');
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.trim() === expectedPin.trim()) {
      onSuccess();
    } else {
      setError('Incorrect Admin PIN. Please try again.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-title"
    >
      <div className="animate-fade-in w-full max-w-sm rounded-xl border border-[#E6E0D8] bg-white p-6 shadow-[0_24px_60px_rgba(30,30,30,0.16)]">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFEAE4] text-[#1E1E1E]">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <h3 id="pin-modal-title" className="font-display text-xl font-semibold text-[#1E1E1E]">
                Owner Hub Access
              </h3>
              <p className="text-xs text-[#6E6257]">Enter your salon Admin PIN</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close PIN modal"
            className="text-[#8C7A6B] hover:text-[#1E1E1E] p-1 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="admin-pin-input" className="block text-xs font-medium text-[#5C5752] mb-1.5">
              4-digit Admin PIN
            </label>
            <input
              id="admin-pin-input"
              type="password"
              inputMode="numeric"
              autoFocus
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                if (error) setError('');
              }}
              placeholder="••••"
              className={`w-full rounded-lg border px-3.5 py-2.5 text-center text-lg tracking-[0.4em] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#D4C5B9] ${
                error ? 'border-red-400 bg-red-50/40' : 'border-[#E6E0D8] bg-[#FAF9F6]'
              }`}
            />
            {error && <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p>}
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-[#E6E0D8] px-4 py-2 text-sm font-medium text-[#1E1E1E] hover:bg-[#FAF9F6] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!pin.trim()}
              className="rounded-lg bg-[#1E1E1E] px-4 py-2 text-sm font-medium text-white hover:bg-[#35312D] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              Unlock Hub
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
