import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { Plus } from 'lucide-react';
import type { DeskElement } from '../../types/workspace';
import {
  clampGroupDelta,
  columnWidthFor,
  gridMetricsFor,
  pixelDeltaToCells,
  rectToPixels,
  requiredRows,
  resizeRect,
  type GridMetrics,
  type GridRect,
  type ResizeEdge,
} from '../../lib/grid';
import { GRID_COLUMNS, GRID_ROW_HEIGHT, MIN_CANVAS_ROWS } from '../../lib/constants';
import { WIDGET_CATALOG } from '../../widgets/catalog';
import { cx } from '../../lib/cx';
import { useWorkspace } from '../../state/WorkspaceContext';
import { useRuntime } from '../../state/RuntimeContext';
import { updatePageElements } from '../../state/mutations';
import { ElementView, LazyWidget } from './ElementView';
import { ButtonView } from './ButtonView';

interface DragPreview {
  /** Cell-space delta from each element's resting position. */
  dx: number;
  dy: number;
  /** Resting rectangles of every element moving in this gesture. */
  rects: Map<string, GridRect>;
}

interface ResizePreview {
  id: string;
  edge: ResizeEdge;
  startRect: GridRect;
  startX: number;
  startY: number;
  rect: GridRect;
}

const COMPACT_ROW_HEIGHT = 48;

/** The grid-based dashboard surface: wallpaper, elements, drag & resize, snapping. */
export function WorkspaceCanvas() {
  const { activePage, commit, settings } = useWorkspace();
  const showGridGuides = settings.showGrid;
  const {
    editMode,
    selectedIds,
    selectElement,
    setSelectedIds,
    openEditor,
    openWidgetConfig,
    runButton,
    openPanel,
    addWidget,
  } = useRuntime();

  const pageId = activePage.id;
  const elements = activePage.elements;

  const gridRef = useRef<HTMLDivElement>(null);
  const [gridWidth, setGridWidth] = useState(0);
  const [dragPreview, setDragPreview] = useState<DragPreview | null>(null);
  const [resizePreview, setResizePreview] = useState<ResizePreview | null>(null);

  const dragPreviewRef = useRef<DragPreview | null>(null);
  dragPreviewRef.current = dragPreview;
  const resizePreviewRef = useRef<ResizePreview | null>(null);
  resizePreviewRef.current = resizePreview;
  const elementsRef = useRef(elements);
  elementsRef.current = elements;
  const selectedRef = useRef(selectedIds);
  selectedRef.current = selectedIds;

  /* ---------------- Layout measurements ---------------- */

  useEffect(() => {
    const node = gridRef.current;
    if (!node) return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? node.clientWidth;
      setGridWidth(Math.round(width));
    });
    observer.observe(node);
    setGridWidth(Math.round(node.clientWidth));
    return () => observer.disconnect();
  }, []);

  const metrics: GridMetrics = useMemo(() => {
    const colWidth = columnWidthFor(gridWidth);
    // On narrow screens, grow the row height a little so tiles keep a usable shape.
    const rowHeight = gridWidth > 0 && gridWidth < 680 ? COMPACT_ROW_HEIGHT : GRID_ROW_HEIGHT;
    return { ...gridMetricsFor(gridWidth), colWidth, rowHeight };
  }, [gridWidth]);

  const rows = useMemo(() => {
    const previewRects = [
      ...(resizePreview ? [resizePreview.rect] : []),
      ...(dragPreview ? Array.from(dragPreview.rects.values()).map((rect) => ({ ...rect, x: rect.x + dragPreview.dx, y: rect.y + dragPreview.dy })) : []),
    ];
    const liveBottom = Math.max(0, ...previewRects.map((rect) => rect.y + rect.h));
    const restingRows = requiredRows(elements, MIN_CANVAS_ROWS);
    return Math.max(MIN_CANVAS_ROWS, restingRows, previewRects.length ? liveBottom + 2 : 0);
  }, [elements, dragPreview, resizePreview]);

  const gridMinHeight = rows * (metrics.rowHeight + metrics.gap) - metrics.gap;
  const isEmpty = elements.length === 0;
  // Phones get a reading-order flow instead of a scaled desktop canvas. Editing keeps the grid so drag and resize stay exact.
  const flowLayout = gridWidth > 0 && gridWidth < 560 && !editMode;
  const flowElements = useMemo(
    () => (flowLayout ? [...elements].filter((el) => !(el.kind === 'button' && el.button.advanced.hidden)).sort((a, b) => a.y - b.y || a.x - b.x) : []),
    [flowLayout, elements],
  );

  /* ---------------- Drag and drop ---------------- */

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { keyboardCodes: { start: ['Enter', ' '], cancel: ['Escape'], end: ['Enter', ' ', 'Escape'] } }),
  );

  // Only elements are droppable targets; pointerWithin lets tiles be dropped into open space.
  const collisionDetection = useCallback<CollisionDetection>((args) => pointerWithin(args), []);

  const onDragStart = useCallback(
    (event: DragStartEvent) => {
      const id = String(event.active.id);
      const active = elementsRef.current.find((element) => element.id === id);
      if (!active || active.locked) return;
      let ids: string[];
      if (active.groupId) {
        // A grouped element always moves with the rest of its group.
        ids = elementsRef.current.filter((element) => element.groupId === active.groupId && !element.locked).map((element) => element.id);
      } else if (selectedRef.current.includes(id)) {
        // Move the whole selection when the grabbed tile is part of it.
        ids = selectedRef.current.filter((selectedId) => {
          const element = elementsRef.current.find((item) => item.id === selectedId);
          return element && !element.locked && !element.groupId;
        });
      } else {
        ids = [id];
      }
      if (!ids.includes(id)) ids = [id];
      const rects = new Map<string, GridRect>();
      for (const element of elementsRef.current) {
        if (ids.includes(element.id)) rects.set(element.id, { x: element.x, y: element.y, w: element.w, h: element.h });
      }
      setSelectedIds(ids);
      const preview: DragPreview = { dx: 0, dy: 0, rects };
      dragPreviewRef.current = preview;
      setDragPreview(preview);
    },
    [setSelectedIds],
  );

  const onDragMove = useCallback((event: DragMoveEvent) => {
    const current = dragPreviewRef.current;
    if (!current) return;
    let { dx, dy } = pixelDeltaToCells(event.delta.x, event.delta.y);
    ({ dx, dy } = clampGroupDelta(Array.from(current.rects.values()), dx, dy, GRID_COLUMNS));
    if (dx !== current.dx || dy !== current.dy) {
      const next = { ...current, dx, dy };
      dragPreviewRef.current = next;
      setDragPreview(next);
    }
  }, []);

  const finishDrag = useCallback(
    (event: DragEndEvent) => {
      const current = dragPreviewRef.current;
      dragPreviewRef.current = null;
      setDragPreview(null);
      if (!current || (current.dx === 0 && current.dy === 0)) return;
      const { dx, dy, rects } = current;
      const moving = new Set(rects.keys());

      // Dropping on top of another element (e.g. a button) also brings that element along.
      const overId = event.over && event.over.id !== event.active.id ? String(event.over.id) : null;
      const overElement = overId ? elementsRef.current.find((element) => element.id === overId) : undefined;
      if (overElement && !moving.has(overElement.id)) {
        moving.add(overElement.id);
        if (overElement.groupId) {
          for (const element of elementsRef.current) {
            if (element.groupId === overElement.groupId && !element.locked) moving.add(element.id);
          }
        }
      }

      commit((doc) =>
        updatePageElements(doc, pageId, (list) =>
          list.map((element) => {
            if (!moving.has(element.id)) return element;
            const start = rects.get(element.id) ?? { x: element.x, y: element.y, w: element.w, h: element.h };
            return { ...element, x: start.x + dx, y: start.y + dy };
          }),
        ),
      );
    },
    [commit, pageId],
  );

  const onDragCancel = useCallback(() => {
    dragPreviewRef.current = null;
    setDragPreview(null);
  }, []);

  /* ---------------- Resize ---------------- */

  const onResizePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>, edge: ResizeEdge, element: DeskElement) => {
      if (!editMode || element.locked) return;
      event.preventDefault();
      event.stopPropagation();
      event.currentTarget.setPointerCapture(event.pointerId);
      const preview: ResizePreview = {
        id: element.id,
        edge,
        startRect: { x: element.x, y: element.y, w: element.w, h: element.h },
        startX: event.clientX,
        startY: event.clientY,
        rect: { x: element.x, y: element.y, w: element.w, h: element.h },
      };
      resizePreviewRef.current = preview;
      setResizePreview(preview);
    },
    [editMode],
  );

  const onResizePointerMove = useCallback((event: ReactPointerEvent<HTMLButtonElement>) => {
    const current = resizePreviewRef.current;
    if (!current) return;
    event.stopPropagation();
    const element = elementsRef.current.find((item) => item.id === current.id);
    const minW = element?.kind === 'widget' ? WIDGET_CATALOG[element.widgetType].minSize.w : 1;
    const minH = element?.kind === 'widget' ? WIDGET_CATALOG[element.widgetType].minSize.h : 1;
    const { dx, dy } = pixelDeltaToCells(event.clientX - current.startX, event.clientY - current.startY);
    const rect = resizeRect(current.startRect, current.edge, dx, dy, minW, minH, GRID_COLUMNS);
    if (rect.w !== current.rect.w || rect.h !== current.rect.h) {
      const next = { ...current, rect };
      resizePreviewRef.current = next;
      setResizePreview(next);
    }
  }, []);

  const finishResize = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      const current = resizePreviewRef.current;
      resizePreviewRef.current = null;
      setResizePreview(null);
      if (!current) return;
      const { rect, id } = current;
      const original = elementsRef.current.find((element) => element.id === id);
      if (!original || (original.w === rect.w && original.h === rect.h)) return;
      commit((doc) =>
        updatePageElements(doc, pageId, (list) => list.map((element) => (element.id === id ? { ...element, w: rect.w, h: rect.h } : element))),
      );
    },
    [commit, pageId],
  );

  /* ---------------- Keyboard nudging ---------------- */

  const nudge = useCallback(
    (ids: string[], dx: number, dy: number) => {
      if (ids.length === 0) return;
      const chosen = elementsRef.current.filter((element) => ids.includes(element.id) && !element.locked);
      if (chosen.length === 0) return;
      const clamped = clampGroupDelta(chosen.map(({ x, y, w, h }) => ({ x, y, w, h })), dx, dy, GRID_COLUMNS);
      if (clamped.dx === 0 && clamped.dy === 0) return;
      const set = new Set(ids);
      commit((doc) =>
        updatePageElements(doc, pageId, (list) =>
          list.map((element) =>
            set.has(element.id) && !element.locked ? { ...element, x: element.x + clamped.dx, y: element.y + clamped.dy } : element,
          ),
        ),
      );
    },
    [commit, pageId],
  );

  /* ---------------- Context menu & selection ---------------- */

  const onSelect = useCallback(
    (event: MouseEvent, element: DeskElement) => {
      event.stopPropagation();
      selectElement(element.id, event.shiftKey || event.metaKey || event.ctrlKey);
    },
    [selectElement],
  );

  const onContextMenu = useCallback(
    (event: MouseEvent, element: DeskElement) => {
      event.preventDefault();
      event.stopPropagation();
      if (!selectedRef.current.includes(element.id)) selectElement(element.id);
      window.dispatchEvent(
        new CustomEvent('foundydesk:open-context-menu', {
          detail: { x: event.clientX, y: event.clientY, target: { type: 'element', id: element.id } },
        }),
      );
    },
    [selectElement],
  );

  const onBackgroundContextMenu = useCallback((event: MouseEvent) => {
    event.preventDefault();
    window.dispatchEvent(
      new CustomEvent('foundydesk:open-context-menu', {
        detail: { x: event.clientX, y: event.clientY, target: { type: 'canvas' } },
      }),
    );
  }, []);

  const onElementDoubleClick = useCallback(
    (element: DeskElement) => {
      if (element.kind === 'button') {
        if (editMode) openEditor(element.id);
        else void runButton(element.id);
      } else if (editMode) {
        openWidgetConfig(element.id);
      }
    },
    [editMode, openEditor, openWidgetConfig, runButton],
  );

  const onRunElement = useCallback(
    (element: DeskElement) => {
      if (element.kind === 'button') void runButton(element.id);
    },
    [runButton],
  );

  /* ---------------- Derived rendering data ---------------- */

  const displayedRect = useCallback(
    (element: DeskElement): GridRect => {
      if (resizePreview && resizePreview.id === element.id) return resizePreview.rect;
      const resting = dragPreview?.rects.get(element.id);
      if (dragPreview && resting) {
        return { x: resting.x + dragPreview.dx, y: resting.y + dragPreview.dy, w: resting.w, h: resting.h };
      }
      return { x: element.x, y: element.y, w: element.w, h: element.h };
    },
    [dragPreview, resizePreview],
  );

  const onCanvasKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (!editMode) return;
      const ids = selectedRef.current;
      if (ids.length === 0) return;
      const arrows: Record<string, [number, number]> = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      };
      const target = event.target as HTMLElement;
      const elementId = target.getAttribute('data-element-id');
      if (!elementId) return; // Only react to keys pressed on a focused element tile.
      if (event.key in arrows) {
        event.preventDefault();
        event.stopPropagation();
        const [dx, dy] = arrows[event.key];
        nudge(ids, dx, dy);
      } else if (event.key === 'Enter' && !event.repeat) {
        // KeyboardSensor handles Space/Enter for moving; keep Enter for opening options only
        // when the element isn't draggable via keyboard activation (dnd-kit consumes it first).
        const element = elementsRef.current.find((item) => item.id === elementId);
        if (!element) return;
        event.preventDefault();
        if (element.kind === 'button') openEditor(element.id);
        else openWidgetConfig(element.id);
      }
    },
    [editMode, nudge, openEditor, openWidgetConfig],
  );

  return (
    <div className="relative h-full min-h-0">
      {/* On narrow screens the clamped 12-column grid can be wider than the viewport, so the canvas scrolls sideways to keep every tile reachable. */}
      <div
        className="scroll-slim relative h-full overflow-y-auto overflow-x-auto"
        data-testid="canvas-scroll"
        onContextMenu={onBackgroundContextMenu}
      >
        <DndContext
          sensors={sensors}
          collisionDetection={collisionDetection}
          onDragStart={onDragStart}
          onDragMove={onDragMove}
          onDragEnd={finishDrag}
          onDragCancel={onDragCancel}
        >
          <div className="relative mx-auto flex min-h-full w-full max-w-[1640px] flex-col px-4 pb-8 pt-4 sm:px-6 lg:px-8 lg:pt-6">
            {/* Page heading */}
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2 px-1 lg:mb-4">
              <div>
                <p className="text-xs font-medium text-muted">
                  {new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date())}
                </p>
                <h1 className="mt-0.5 text-xl font-semibold leading-tight tracking-[-0.02em] text-ink">
                  {editMode ? 'Editing layout' : greeting()}
                </h1>
              </div>
              {editMode ? (
                <p className="text-xs text-muted">
                  Drag to move · drag a corner to resize · right-click for options
                </p>
              ) : null}
            </div>

            {/* Grid */}
            <div
              ref={gridRef}
              className={cx(
                'relative w-full flex-1 rounded-xl outline-none',
                flowLayout && 'pb-16',
                editMode && 'ring-1 ring-ink/10',
                editMode && 'bg-black/10',
              )}
              style={{ minHeight: flowLayout ? 0 : Math.max(360, gridMinHeight) }}
              data-testid="workspace-grid"
              onKeyDown={onCanvasKeyDown}
              onClick={(event) => {
                if (event.target === event.currentTarget) setSelectedIds([]);
              }}
              onPointerDown={(event) => {
                if (event.target === event.currentTarget) setSelectedIds([]);
              }}
            >
              {/* Grid guidance in edit mode (can be turned off in Settings) */}
              {editMode && showGridGuides ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-xl"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, color-mix(in srgb, var(--ink) 6%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--ink) 6%, transparent) 1px, transparent 1px)',
                    backgroundSize: `${metrics.colWidth + metrics.gap}px ${metrics.rowHeight + metrics.gap}px`,
                  }}
                />
              ) : null}

              {flowLayout ? (
                <div className="grid grid-cols-2 gap-2.5" data-testid="flow-layout">
                  {flowElements.map((element) =>
                    element.kind === 'button' ? (
                      <div key={element.id} className="h-14 min-w-0" data-element-kind="button" data-element-id={element.id}>
                        <ButtonView
                          config={element.button}
                          width={Math.max(120, (gridWidth - 10) / 2)}
                          height={56}
                          onClick={(event) => {
                            event.stopPropagation();
                            onRunElement(element);
                          }}
                        />
                      </div>
                    ) : (
                      <div
                        key={element.id}
                        className="col-span-2 min-w-0"
                        style={{ height: Math.min(element.h, element.widgetType === 'clock' || element.widgetType === 'date' ? 2 : 5) * (GRID_ROW_HEIGHT + 12) - 12, minHeight: 88 }}
                        data-element-kind="widget"
                        data-element-id={element.id}
                      >
                        <LazyWidget element={element} editMode={false} />
                      </div>
                    ),
                  )}
                </div>
              ) : null}

              {(flowLayout ? [] : elements).map((element) => {
                const rect = displayedRect(element);
                const pixel = rectToPixels(rect, metrics);
                const selected = selectedIds.includes(element.id);
                return (
                  <ElementView
                    key={element.id}
                    element={element}
                    pixel={pixel}
                    editMode={editMode}
                    selected={selected}
                    dragging={Boolean(dragPreview?.rects.has(element.id))}
                    resizing={resizePreview?.id === element.id}
                    onSelect={onSelect}
                    onContextMenu={onContextMenu}
                    onDoubleClick={onElementDoubleClick}
                    onRun={onRunElement}
                  />
                );
              })}

              {/* Selection outline + resize handles (drawn above elements) */}
              {editMode
                ? elements.map((element) => {
                    if (!selectedIds.includes(element.id)) return null;
                    const rect = displayedRect(element);
                    const pixel = rectToPixels(rect, metrics);
                    const handleBase =
                      'absolute z-30 flex items-center justify-center rounded-full border border-accent bg-card text-accent shadow-[var(--shadow-1)] outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-accent';
                    return (
                      <div
                        key={`selection-${element.id}`}
                        className={cx(
                          'pointer-events-none absolute z-20 rounded-xl border-2',
                          element.locked ? 'border-dashed border-ink/40' : 'border-accent',
                        )}
                        style={{ left: pixel.left - 3, top: pixel.top - 3, width: pixel.width + 6, height: pixel.height + 6 }}
                      >
                        {!element.locked ? (
                          <div className="pointer-events-none absolute inset-0">
                            <button
                              type="button"
                              tabIndex={-1}
                              aria-label={`Resize ${getElementName(element)} wider`}
                              data-resize-handle="e"
                              onPointerDown={(event) => onResizePointerDown(event, 'e', element)}
                              onPointerMove={onResizePointerMove}
                              onPointerUp={finishResize}
                              onPointerCancel={finishResize}
                              className={cx(handleBase, 'pointer-events-auto right-[-11px] top-1/2 h-5 w-5 -translate-y-1/2 cursor-ew-resize')}
                              style={{ touchAction: 'none' }}
                            >
                              <span className="h-0.5 w-2 rounded-full bg-accent" />
                            </button>
                            <button
                              type="button"
                              tabIndex={-1}
                              aria-label={`Resize ${getElementName(element)} taller`}
                              data-resize-handle="s"
                              onPointerDown={(event) => onResizePointerDown(event, 's', element)}
                              onPointerMove={onResizePointerMove}
                              onPointerUp={finishResize}
                              onPointerCancel={finishResize}
                              className={cx(handleBase, 'pointer-events-auto bottom-[-11px] left-1/2 h-5 w-5 -translate-x-1/2 cursor-ns-resize')}
                              style={{ touchAction: 'none' }}
                            >
                              <span className="h-2 w-0.5 rounded-full bg-accent" />
                            </button>
                            <button
                              type="button"
                              tabIndex={-1}
                              aria-label={`Resize ${getElementName(element)}`}
                              data-resize-handle="se"
                              onPointerDown={(event) => onResizePointerDown(event, 'se', element)}
                              onPointerMove={onResizePointerMove}
                              onPointerUp={finishResize}
                              onPointerCancel={finishResize}
                              className={cx(handleBase, 'pointer-events-auto bottom-[-12px] right-[-12px] h-6 w-6 cursor-nwse-resize')}
                              style={{ touchAction: 'none' }}
                            >
                              <svg viewBox="0 0 10 10" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                                <path d="M2 8 L8 2" />
                                <path d="M5 8 L8 5" />
                              </svg>
                            </button>
                            <span className="absolute -bottom-[22px] left-0 rounded-md bg-card px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-accent">
                              {rect.w} × {rect.h}
                            </span>
                          </div>
                        ) : (
                          <span className="absolute -top-2.5 left-3 rounded-full border border-ink/20 bg-card px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-ink/70">
                            Locked
                          </span>
                        )}
                      </div>
                    );
                  })
                : null}

              {/* Empty state */}
              {isEmpty ? (
                <div className="absolute inset-0 z-10 flex items-center justify-center p-4">
                  <div className="flex max-w-md flex-col items-center rounded-xl border border-dashed border-ink/20 px-7 py-9 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent/15 text-accent">
                      <Plus className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <h2 className="mt-4 text-base font-semibold tracking-[-0.01em] text-ink">This page is a blank canvas</h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink/65">
                      Add a custom button, drop in a widget, or start from a ready-made layout.
                    </p>
                    <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => openPanel('add')}
                        className="h-10 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-fg transition-[filter,transform] hover:brightness-110 active:scale-95"
                      >
                        Add your first element
                      </button>
                      <button
                        type="button"
                        onClick={() => addWidget('clock')}
                        className="h-10 rounded-lg border border-ink/15 bg-ink/8 px-4 text-sm font-semibold text-ink transition-colors hover:bg-ink/14"
                      >
                        Add a clock
                      </button>
                    </div>
                    <p className="mt-4 text-[11.5px] text-ink/45">Tip: press ⌘K / Ctrl K to search everything, or right-click the canvas.</p>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="h-16 flex-none" aria-hidden="true" />
          </div>
        </DndContext>
      </div>

      {/* Screen reader announcements for drag & resize */}
      <div className="sr-only" aria-live="polite" role="status">
        {dragPreview ? `Moving ${dragPreview.rects.size} element${dragPreview.rects.size === 1 ? '' : 's'}.` : ''}
        {resizePreview ? `Resizing to ${resizePreview.rect.w} columns by ${resizePreview.rect.h} rows.` : ''}
      </div>

      <CanvasPager />
    </div>
  );
}

function getElementName(element: DeskElement): string {
  return element.kind === 'button' ? element.button.name : WIDGET_CATALOG[element.widgetType].name;
}

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 5) return 'Working late';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

/** Small floating page indicator at the bottom of the canvas. */
function CanvasPager() {
  const { pages, activePage, goToPage } = useWorkspace();
  if (pages.length <= 1) return null;
  return (
    <nav
      aria-label="Workspace pages"
      className="pointer-events-auto absolute bottom-4 left-1/2 lg:hidden z-20 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-full border border-line-strong bg-card p-1 shadow-[var(--shadow-2)]"
    >
      {pages.map((page) => {
        const active = page.id === activePage.id;
        return (
          <button
            key={page.id}
            type="button"
            onClick={() => goToPage(page.id)}
            aria-label={`Go to ${page.name}`}
            aria-current={active ? 'page' : undefined}
            title={page.name}
            className={cx(
              'relative flex h-7 flex-none items-center gap-1.5 rounded-full px-2 text-[11.5px] font-semibold transition-all duration-200',
              active ? 'bg-ink/12 px-3 text-ink' : 'text-ink/60 hover:bg-ink/10 hover:text-ink',
            )}
          >
            {active ? <span className="max-w-[110px] truncate">{page.name}</span> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
          </button>
        );
      })}
    </nav>
  );
}
