import { lazy, memo, Suspense, type CSSProperties, type MouseEvent } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { Lock } from 'lucide-react';
import type { DeskElement, WidgetElement } from '../../types/workspace';
import { WIDGET_CATALOG } from '../../widgets/catalog';
import { cx } from '../../lib/cx';
import { ButtonView } from './ButtonView';

interface ElementViewProps {
  element: DeskElement;
  /** Pixel box (includes any live drag/resize preview). */
  pixel: { left: number; top: number; width: number; height: number };
  editMode: boolean;
  selected: boolean;
  /** True while this element is part of the active drag gesture. */
  dragging: boolean;
  /** True while this element is being resized. */
  resizing: boolean;
  onSelect: (event: MouseEvent, element: DeskElement) => void;
  onContextMenu: (event: MouseEvent, element: DeskElement) => void;
  onDoubleClick: (element: DeskElement) => void;
  /** Run a button's action (only called outside edit mode). */
  onRun: (element: DeskElement) => void;
}

export function elementDisplayName(element: DeskElement): string {
  return element.kind === 'button' ? element.button.name : WIDGET_CATALOG[element.widgetType].name;
}

/**
 * One absolutely-positioned workspace element. In edit mode it becomes a
 * draggable handle; outside edit mode buttons stay fully interactive.
 */
export const ElementView = memo(function ElementView({
  element,
  pixel,
  editMode,
  selected,
  dragging,
  resizing,
  onSelect,
  onContextMenu,
  onDoubleClick,
  onRun,
}: ElementViewProps) {
  const canDrag = editMode && !element.locked && !resizing;
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: element.id,
    disabled: !canDrag,
    data: { kind: 'element' },
  });

  const label = elementDisplayName(element);
  const lifted = dragging || isDragging;

  const style: CSSProperties = {
    left: pixel.left,
    top: pixel.top,
    width: pixel.width,
    height: pixel.height,
    zIndex: lifted ? 100000 : element.z,
    touchAction: canDrag ? 'none' : undefined,
  };

  // dnd-kit contributes role/tabIndex and drag instructions; keep an explicit accessible name.
  const editProps = editMode
    ? {
        ...attributes,
        role: 'button' as const,
        tabIndex: element.locked ? 0 : (attributes.tabIndex ?? 0),
        'aria-label': element.locked
          ? `${label}, locked. Unlock it from the right-click menu or Layers panel.`
          : `${label}. Drag to move, arrow keys to nudge, Enter for options, right-click for more.`,
        'aria-pressed': selected,
      }
    : {};

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-element-id={element.id}
      data-element-kind={element.kind}
      data-element-name={label}
      data-selected={selected || undefined}
      data-locked={element.locked || undefined}
      {...editProps}
      {...(canDrag ? listeners : {})}
      onClick={(event) => {
        if (!editMode) return;
        event.stopPropagation();
        // dnd-kit suppresses click after a drag, so this only fires for taps/clicks.
        onSelect(event, element);
      }}
      onContextMenu={(event) => onContextMenu(event, element)}
      onDoubleClick={(event) => {
        event.stopPropagation();
        onDoubleClick(element);
      }}
      className={cx(
        'group absolute select-none outline-none',
        editMode && canDrag && 'cursor-grab active:cursor-grabbing',
        editMode && element.locked && 'cursor-not-allowed',
        editMode && 'rounded-[22px] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-accent',
        (resizing || lifted) && 'pointer-events-none',
      )}
    >
      <div
        className={cx(
          'h-full w-full rounded-[22px] transition-[box-shadow,filter,transform] duration-150',
          lifted && 'brightness-110 drop-shadow-[0_28px_36px_rgba(0,0,0,0.6)]',
          selected && editMode && 'ring-offset-0',
        )}
      >
        {element.kind === 'button' ? (
          <ButtonView
            config={element.button}
            width={pixel.width}
            height={pixel.height}
            interactive={!editMode}
            onClick={
              editMode
                ? undefined
                : (event) => {
                    event.stopPropagation();
                    onRun(element);
                  }
            }
          />
        ) : (
          <LazyWidget element={element} editMode={editMode} />
        )}
      </div>

      {editMode && element.locked ? (
        <span className="pointer-events-none absolute right-2 top-2 z-20 flex h-6 w-6 items-center justify-center rounded-lg border border-white/15 bg-[rgba(12,12,18,0.75)] text-white/70 backdrop-blur-md">
          <Lock className="h-3 w-3" aria-hidden="true" />
        </span>
      ) : null}
    </div>
  );
});

// Widgets are code-split from the canvas shell and loaded on first paint.
const WidgetView = lazy(async () => {
  const module = await import('../widgets/WidgetView');
  return { default: module.WidgetView };
});

function WidgetFallback() {
  return <div className="h-full w-full animate-pulse-soft rounded-[22px] border border-white/10 bg-[rgba(15,15,22,0.5)]" aria-hidden="true" />;
}

function LazyWidget({ element, editMode }: { element: WidgetElement; editMode: boolean }) {
  return (
    <Suspense fallback={<WidgetFallback />}>
      <WidgetView element={element} editMode={editMode} />
    </Suspense>
  );
}
