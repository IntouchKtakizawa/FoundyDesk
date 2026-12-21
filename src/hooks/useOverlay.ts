import { useEffect, useRef, type RefObject } from 'react';

/**
 * A tiny overlay stack so nested dialogs behave predictably: only the topmost
 * overlay reacts to Escape / Tab, and closing it restores focus to where the
 * user came from.
 */
const stack: string[] = [];

export function isTopOverlay(id: string): boolean {
  return stack[stack.length - 1] === id;
}

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]',
].join(',');

export function getFocusable(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (element) =>
      !element.hasAttribute('inert') &&
      element.getAttribute('aria-hidden') !== 'true' &&
      (element.offsetWidth > 0 || element.offsetHeight > 0 || element === document.activeElement),
  );
}

interface Options {
  active: boolean;
  onEscape?: () => void;
  /** Initial focus target selector; falls back to the container itself. */
  initialFocus?: string;
}

export function useFocusTrap(id: string, containerRef: RefObject<HTMLElement | null>, options: Options): void {
  const { active, onEscape, initialFocus } = options;
  const onEscapeRef = useRef(onEscape);
  onEscapeRef.current = onEscape;

  useEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    if (!container) return;

    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    stack.push(id);

    // Focus after paint so animations/layout have settled.
    const frame = window.requestAnimationFrame(() => {
      const target =
        (initialFocus ? container.querySelector<HTMLElement>(initialFocus) : null) ??
        getFocusable(container)[0] ??
        container;
      target.focus({ preventScroll: true });
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (!isTopOverlay(id)) return;
      if (event.key === 'Escape') {
        if (event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        onEscapeRef.current?.();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = getFocusable(container);
      if (focusable.length === 0) {
        event.preventDefault();
        container.focus({ preventScroll: true });
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const current = document.activeElement as HTMLElement | null;
      if (event.shiftKey) {
        if (current === first || current === container || !container.contains(current)) {
          event.preventDefault();
          last.focus();
        }
      } else if (current === last || !container.contains(current)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKeyDown, true);
      const index = stack.lastIndexOf(id);
      if (index !== -1) stack.splice(index, 1);
      if (previous && previous.isConnected) {
        previous.focus({ preventScroll: true });
      }
    };
  }, [active, containerRef, id, initialFocus]);
}
