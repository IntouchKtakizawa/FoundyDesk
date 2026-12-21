import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cx } from '../../lib/cx';
import { isTopOverlay, useFocusTrap } from '../../hooks/useOverlay';

export interface MenuItem {
  id: string;
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  danger?: boolean;
  disabled?: boolean;
  separatorBefore?: boolean;
  hint?: string;
}

interface ContextMenuProps {
  open: boolean;
  x: number;
  y: number;
  items: MenuItem[];
  onClose: () => void;
  label: string;
  header?: string;
}

/** Elegant, keyboard-accessible right-click menu rendered in a portal. */
export function ContextMenu({ open, x, y, items, onClose, label, header }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ left: x, top: y });
  const [activeIndex, setActiveIndex] = useState(-1);
  useFocusTrap('context-menu', menuRef, { active: open, onEscape: onClose });

  // Reset highlight whenever the menu reopens.
  useEffect(() => {
    if (open) setActiveIndex(-1);
  }, [open, x, y]);

  useLayoutEffect(() => {
    if (!open) return;
    const menu = menuRef.current;
    if (!menu) return;
    const rect = menu.getBoundingClientRect();
    const margin = 8;
    const left = Math.max(margin, Math.min(x, window.innerWidth - rect.width - margin));
    const top = Math.max(margin, Math.min(y, window.innerHeight - rect.height - margin));
    setPosition({ left, top });
  }, [open, x, y, items.length]);

  // Close when the user clicks/touches elsewhere or scrolls the workspace.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) onClose();
    };
    const onScroll = (event: Event) => {
      if (!menuRef.current?.contains(event.target as Node)) onClose();
    };
    const onResize = () => onClose();
    document.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
    };
  }, [open, onClose]);

  if (!open) return null;

  const enabledIndexes = items.map((item, index) => ({ item, index })).filter(({ item }) => !item.disabled).map(({ index }) => index);

  const focusItem = (index: number) => {
    setActiveIndex(index);
    const node = menuRef.current?.querySelector<HTMLButtonElement>(`[data-menu-index="${index}"]`);
    node?.focus({ preventScroll: true });
  };

  const move = (direction: 1 | -1) => {
    if (enabledIndexes.length === 0) return;
    const current = enabledIndexes.indexOf(activeIndex);
    const next = current === -1 ? (direction === 1 ? 0 : enabledIndexes.length - 1) : (current + direction + enabledIndexes.length) % enabledIndexes.length;
    focusItem(enabledIndexes[next]);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!isTopOverlay('context-menu')) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      move(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      move(-1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      if (enabledIndexes.length) focusItem(enabledIndexes[0]);
    } else if (event.key === 'End') {
      event.preventDefault();
      if (enabledIndexes.length) focusItem(enabledIndexes[enabledIndexes.length - 1]);
    } else if (event.key === 'Tab') {
      event.preventDefault();
      onClose();
    }
  };

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      aria-label={label}
      tabIndex={-1}
      data-testid="context-menu"
      onKeyDown={handleKeyDown}
      onContextMenu={(event) => event.preventDefault()}
      style={{ left: position.left, top: position.top }}
      className="glass-strong fixed z-[70] w-64 origin-top-left animate-scale-in rounded-xl p-1.5 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.7)] outline-none"
    >
      {header ? (
        <p className="truncate px-2.5 pb-1.5 pt-1.5 text-[11px] font-semibold uppercase tracking-[0.07em] text-muted">{header}</p>
      ) : null}
      {items.map((item, index) => (
        <div key={item.id}>
          {item.separatorBefore ? <div className="mx-1.5 my-1 h-px bg-line" role="separator" /> : null}
          <button
            type="button"
            role="menuitem"
            data-menu-index={index}
            disabled={item.disabled}
            tabIndex={-1}
            onClick={() => {
              onClose();
              item.onSelect();
            }}
            onPointerMove={() => {
              if (!item.disabled) setActiveIndex(index);
            }}
            className={cx(
              'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition-colors duration-100 outline-none disabled:opacity-40',
              item.danger
                ? 'text-danger hover:bg-[color-mix(in_srgb,var(--danger)_15%,transparent)] focus-visible:bg-[color-mix(in_srgb,var(--danger)_15%,transparent)]'
                : 'text-ink hover:bg-surface-3 focus-visible:bg-surface-3',
              activeIndex === index && !item.disabled && (item.danger ? 'bg-[color-mix(in_srgb,var(--danger)_15%,transparent)]' : 'bg-surface-3'),
            )}
          >
            <span className={cx('flex h-4 w-4 flex-none items-center justify-center', item.danger ? 'text-danger' : 'text-muted')} aria-hidden="true">
              {item.icon}
            </span>
            <span className="min-w-0 flex-1 truncate">{item.label}</span>
            {item.hint ? <span className="font-mono text-[10px] text-muted">{item.hint}</span> : null}
          </button>
        </div>
      ))}
    </div>,
    document.body,
  );
}
