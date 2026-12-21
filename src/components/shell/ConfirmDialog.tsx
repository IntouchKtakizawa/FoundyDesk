import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { TriangleAlert } from 'lucide-react';
import type { ConfirmOptions } from '../../state/RuntimeContext';
import { useRuntime } from '../../state/RuntimeContext';
import { useFocusTrap } from '../../hooks/useOverlay';
import { Button } from '../ui/primitives';

interface InnerProps extends ConfirmOptions {
  onResolve: (confirmed: boolean) => void;
}

function ConfirmInner({ title, message, confirmLabel, cancelLabel, tone = 'default', onResolve }: InnerProps) {
  const ref = useRef<HTMLDivElement>(null);
  // Escape and the initial focus both land on the safe option (Cancel).
  useFocusTrap('confirm-dialog', ref, { active: true, onEscape: () => onResolve(false), initialFocus: '[data-confirm-cancel]' });

  return createPortal(
    <div className="fixed inset-0 z-[75] flex items-center justify-center p-4">
      <div className="absolute inset-0 animate-fade-in bg-black/60 backdrop-blur-[3px]" onClick={() => onResolve(false)} aria-hidden="true" />
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
        tabIndex={-1}
        data-testid="confirm-dialog"
        className="glass-strong relative w-full max-w-[400px] animate-scale-in rounded-[26px] p-5 shadow-[0_30px_80px_-18px_rgba(0,0,0,0.75)] outline-none"
      >
        <div className="flex items-start gap-3.5">
          {tone === 'danger' ? (
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-2xl bg-[color-mix(in_srgb,var(--danger)_16%,transparent)] text-danger">
              <TriangleAlert className="h-5 w-5" aria-hidden="true" />
            </span>
          ) : null}
          <div className="min-w-0 flex-1">
            <h2 id="confirm-title" className="text-base font-bold tracking-[-0.01em] text-ink">
              {title}
            </h2>
            <p id="confirm-message" className="mt-1.5 text-[13px] leading-relaxed text-muted">
              {message}
            </p>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => onResolve(false)} data-confirm-cancel data-testid="confirm-cancel">
            {cancelLabel ?? 'Cancel'}
          </Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={() => onResolve(true)} data-testid="confirm-accept">
            {confirmLabel ?? 'Confirm'}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** Promise-based confirmation dialog driven by `requestConfirm`. */
export function ConfirmDialog() {
  const { pendingConfirm, resolveConfirm } = useRuntime();
  if (!pendingConfirm) return null;
  const { resolve, ...options } = pendingConfirm;
  return <ConfirmInner key={`${options.title}-${options.message}`} {...options} onResolve={(confirmed) => resolveConfirm(confirmed)} />;
}
