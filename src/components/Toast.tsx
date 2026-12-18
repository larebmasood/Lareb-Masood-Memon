import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import type { ToastMessage } from '../types/salon';

interface ToastStackProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="no-print fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)]"
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const icon =
          toast.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
          ) : toast.tone === 'warning' ? (
            <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
          ) : toast.tone === 'error' ? (
            <XCircle className="h-4 w-4 text-red-700 shrink-0" />
          ) : (
            <Info className="h-4 w-4 text-[#8C7A6B] shrink-0" />
          );

        const borderClass =
          toast.tone === 'success'
            ? 'border-emerald-200'
            : toast.tone === 'warning'
            ? 'border-amber-200'
            : toast.tone === 'error'
            ? 'border-red-200'
            : 'border-[#E6E0D8]';

        return (
          <div
            key={toast.id}
            className={`animate-fade-in flex items-center justify-between gap-3 rounded-lg border ${borderClass} bg-white px-4 py-3 text-sm text-[#1E1E1E] shadow-[0_10px_28px_rgba(30,30,30,0.08)]`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {icon}
              <span className="truncate font-medium">{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="text-[#8C7A6B] hover:text-[#1E1E1E] transition-colors shrink-0 p-0.5 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
