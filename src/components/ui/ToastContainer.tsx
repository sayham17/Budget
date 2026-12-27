import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed right-4 top-4 z-[60] flex w-full max-w-sm flex-col gap-2"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const styles =
          toast.type === 'success'
            ? 'border-[#34D399]/40 bg-white text-[#111827] dark:bg-[#1E293B] dark:text-white'
            : toast.type === 'error'
              ? 'border-[#EF6461]/40 bg-white text-[#111827] dark:bg-[#1E293B] dark:text-white'
              : 'border-[#2563EB]/30 bg-white text-[#111827] dark:bg-[#1E293B] dark:text-white';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-3 rounded-xl border px-4 py-3 shadow-lg transition-all ${styles}`}
          >
            {toast.type === 'success' && (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#34D399]" />
            )}
            {toast.type === 'error' && (
              <AlertCircle className="h-5 w-5 shrink-0 text-[#EF6461]" />
            )}
            {toast.type === 'info' && <Info className="h-5 w-5 shrink-0 text-[#2563EB]" />}
            <p className="flex-1 text-sm font-medium">{toast.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="rounded p-1 text-[#64748B] hover:text-[#111827] dark:hover:text-white"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
