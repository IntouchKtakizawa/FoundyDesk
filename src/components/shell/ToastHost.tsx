import { createPortal } from 'react-dom';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useRuntime, type ToastTone } from '../../state/RuntimeContext';
import { cx } from '../../lib/cx';

const TONE_ICON: Record<ToastTone, React.ReactNode> = {
  info: <Info className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />,
  success: <CheckCircle2 className="h-4 w-4 text-[var(--success)]" aria-hidden="true" />,
  error: <AlertCircle className="h-4 w-4 text-danger" aria-hidden="true" />,
};

/** Bottom-corner notification stack for saves, creations, and errors. */
export function ToastHost() {
  const { toasts, dismissToast } = useRuntime();
  if (toasts.length === 0) return null;

  return createPortal(
    <div
      className="pointer-events-none fixed inset-x-0 bottom-5 z-[80] flex flex-col items-center gap-2 px-4 sm:items-end sm:px-6"
      role="region"
      aria-label="Notifications"
      data-testid="toast-host"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role={toast.tone === 'error' ? 'alert' : 'status'}
          aria-live={toast.tone === 'error' ? 'assertive' : 'polite'}
          data-testid={`toast-${toast.tone}`}
          className={cx(
            'glass-strong pointer-events-auto flex w-full max-w-sm animate-toast-in items-center gap-3 rounded-2xl py-2.5 pl-3.5 pr-2.5 shadow-[0_20px_50px_-16px_rgba(0,0,0,0.7)]',
            toast.tone === 'error' && 'border-[color-mix(in_srgb,var(--danger)_45%,transparent)]',
          )}
        >
          <span className="flex-none">{TONE_ICON[toast.tone]}</span>
          <p className="min-w-0 flex-1 py-0.5 text-[13px] font-medium leading-snug text-ink">{toast.message}</p>
          {toast.actionLabel && toast.onAction ? (
            <button
              type="button"
              onClick={() => {
                const action = toast.onAction;
                dismissToast(toast.id);
                action?.();
              }}
              className="flex h-7 flex-none items-center rounded-lg px-2.5 text-xs font-bold text-accent transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_14%,transparent)]"
            >
              {toast.actionLabel}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="flex h-7 w-7 flex-none items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-3 hover:text-ink"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>,
    document.body,
  );
}
