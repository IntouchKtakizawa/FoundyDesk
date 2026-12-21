import { useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cx } from '../../lib/cx';
import { useFocusTrap } from '../../hooks/useOverlay';
import { Button } from './primitives';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  children: ReactNode;
  width?: 'md' | 'lg' | 'xl';
  testId?: string;
  /** Optional sticky footer (e.g. Save/Cancel). */
  footer?: ReactNode;
}

const WIDTH_CLASSES = { md: 'sm:max-w-[420px]', lg: 'sm:max-w-[480px]', xl: 'sm:max-w-[580px]' } as const;

/**
 * Right-hand sheet used by every configuration panel. Full-screen on small
 * screens, floating glass panel on larger screens.
 */
export function Sheet({ open, onClose, title, subtitle, icon, children, width = 'md', testId, footer }: SheetProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  useFocusTrap(`sheet-${testId ?? title}`, panelRef, { active: open, onEscape: onClose });

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end" role="presentation">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px] animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
        data-testid="sheet-backdrop"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        data-testid={testId}
        className={cx(
          'relative flex h-full w-full flex-col outline-none sm:m-3 sm:h-[calc(100%-1.5rem)] sm:rounded-[26px]',
          'glass-strong border-line shadow-[0_30px_80px_-20px_rgba(0,0,0,0.65)] animate-slide-in',
          WIDTH_CLASSES[width],
        )}
      >
        <header className="flex items-start gap-3 border-b border-line px-5 py-4 sm:px-6">
          {icon ? (
            <div className="mt-0.5 flex h-10 w-10 flex-none items-center justify-center rounded-2xl bg-[color-mix(in_srgb,var(--accent)_16%,transparent)] text-accent">
              {icon}
            </div>
          ) : null}
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-base font-bold tracking-[-0.01em] text-ink">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-xs leading-relaxed text-muted">{subtitle}</p> : null}
          </div>
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close panel" className="-mr-1 -mt-1">
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </header>
        <div className="scroll-slim min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">{children}</div>
        {footer ? <footer className="border-t border-line px-5 py-4 sm:px-6">{footer}</footer> : null}
      </div>
    </div>
  );
}
