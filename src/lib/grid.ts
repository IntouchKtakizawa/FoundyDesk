import { GRID_COLUMNS, GRID_GAP, GRID_ROW_HEIGHT, MIN_ELEMENT_H, MIN_ELEMENT_W } from './constants';

export interface GridRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface GridMetrics {
  colWidth: number;
  rowHeight: number;
  gap: number;
  columns: number;
}

export const DEFAULT_GRID_METRICS: GridMetrics = {
  colWidth: 80,
  rowHeight: GRID_ROW_HEIGHT,
  gap: GRID_GAP,
  columns: GRID_COLUMNS,
};

export function columnWidthFor(containerWidth: number, columns = GRID_COLUMNS, gap = GRID_GAP): number {
  if (containerWidth <= 0) return 80;
  return Math.max(24, (containerWidth - gap * (columns - 1)) / columns);
}

export function gridMetricsFor(containerWidth: number): GridMetrics {
  return { ...DEFAULT_GRID_METRICS, colWidth: columnWidthFor(containerWidth) };
}

export function rectToPixels(rect: GridRect, metrics: GridMetrics = DEFAULT_GRID_METRICS) {
  const { colWidth, rowHeight, gap } = metrics;
  return {
    left: rect.x * (colWidth + gap),
    top: rect.y * (rowHeight + gap),
    width: rect.w * colWidth + (rect.w - 1) * gap,
    height: rect.h * rowHeight + (rect.h - 1) * gap,
  };
}

export function pixelDeltaToCells(dx: number, dy: number, metrics: GridMetrics = DEFAULT_GRID_METRICS) {
  return {
    dx: Math.round(dx / (metrics.colWidth + metrics.gap)),
    dy: Math.round(dy / (metrics.rowHeight + metrics.gap)),
  };
}

export function overlaps(a: GridRect, b: GridRect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function rectsOverlapAny(rect: GridRect, others: GridRect[]): boolean {
  return others.some((other) => overlaps(rect, other));
}

/**
 * Clamp a group move so every rectangle stays inside the grid. The delta is
 * shared, so the relative arrangement of grouped elements never changes.
 */
export function clampGroupDelta(rects: GridRect[], dx: number, dy: number, columns = GRID_COLUMNS) {
  if (rects.length === 0) return { dx: 0, dy: 0 };
  const minX = Math.min(...rects.map((r) => r.x));
  const minY = Math.min(...rects.map((r) => r.y));
  const maxRight = Math.max(...rects.map((r) => r.x + r.w));
  const clampedDx = Math.max(-minX, Math.min(columns - maxRight, dx));
  const clampedDy = Math.max(-minY, dy);
  return { dx: clampedDx, dy: clampedDy };
}

export type ResizeEdge = 'e' | 's' | 'se';

export function resizeRect(
  rect: GridRect,
  edge: ResizeEdge,
  dx: number,
  dy: number,
  minW = MIN_ELEMENT_W,
  minH = MIN_ELEMENT_H,
  columns = GRID_COLUMNS,
): GridRect {
  let w = rect.w;
  let h = rect.h;
  if (edge === 'e' || edge === 'se') {
    w = Math.max(minW, Math.min(columns - rect.x, rect.w + dx));
  }
  if (edge === 's' || edge === 'se') {
    h = Math.max(minH, rect.h + dy);
  }
  return { ...rect, w, h };
}

/** First free top-left position for a new element, scanning left-to-right and top-to-bottom. */
export function findFreeSpot(
  elements: GridRect[],
  w: number,
  h: number,
  columns = GRID_COLUMNS,
): { x: number; y: number } {
  const width = Math.min(w, columns);
  const maxRow = Math.max(24, ...elements.map((e) => e.y + e.h + 2));
  for (let y = 0; y < maxRow; y += 1) {
    for (let x = 0; x <= columns - width; x += 1) {
      const candidate = { x, y, w: width, h };
      if (!rectsOverlapAny(candidate, elements)) return { x, y };
    }
  }
  return { x: 0, y: maxRow };
}

/** Row count needed to display elements with a little breathing room underneath. */
export function requiredRows(elements: GridRect[], minimum = 10): number {
  const bottom = elements.reduce((max, el) => Math.max(max, el.y + el.h), 0);
  return Math.max(minimum, bottom + 2);
}

export function cellMetricsMatch(a: GridMetrics, b: GridMetrics): boolean {
  return a.colWidth === b.colWidth && a.rowHeight === b.rowHeight && a.gap === b.gap;
}
