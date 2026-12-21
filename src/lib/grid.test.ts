import { describe, expect, it } from 'vitest';
import {
  DEFAULT_GRID_METRICS,
  clampGroupDelta,
  columnWidthFor,
  findFreeSpot,
  overlaps,
  pixelDeltaToCells,
  rectToPixels,
  requiredRows,
  resizeRect,
} from './grid';
import { nextZ, restack } from './layers';
import type { DeskElement } from '../types/workspace';

function el(id: string, z: number, overrides: Partial<DeskElement> = {}): DeskElement {
  return {
    id,
    kind: 'button',
    x: 0,
    y: 0,
    w: 2,
    h: 1,
    z,
    locked: false,
    groupId: null,
    button: {} as never,
    ...overrides,
  } as DeskElement;
}

describe('grid math', () => {
  it('computes column width from the container and clamps tiny widths', () => {
    // 12 columns, gap 12: (container - 11 gaps) / 12
    expect(columnWidthFor(12 * 80 + 11 * 12)).toBeCloseTo(80);
    expect(columnWidthFor(0)).toBe(80);
    expect(columnWidthFor(10)).toBe(24);
  });

  it('converts cell rectangles to pixels', () => {
    expect(rectToPixels({ x: 1, y: 2, w: 2, h: 3 }, DEFAULT_GRID_METRICS)).toEqual({
      left: 92,
      top: 152,
      width: 172,
      height: 216,
    });
  });

  it('converts pixel deltas to whole cells with rounding', () => {
    expect(pixelDeltaToCells(92, 76)).toEqual({ dx: 1, dy: 1 });
    const back = pixelDeltaToCells(-140, -30);
    expect(back.dx).toBe(-2);
    expect(back.dy + 0).toBe(0);
  });

  it('detects overlap but treats touching edges as separate', () => {
    const a = { x: 0, y: 0, w: 2, h: 2 };
    expect(overlaps(a, { x: 1, y: 1, w: 2, h: 2 })).toBe(true);
    expect(overlaps(a, { x: 2, y: 0, w: 2, h: 2 })).toBe(false);
    expect(overlaps(a, { x: 0, y: 2, w: 2, h: 2 })).toBe(false);
  });

  it('clamps group moves so every element stays inside the grid', () => {
    const rects = [
      { x: 10, y: 2, w: 2, h: 2 },
      { x: 8, y: 5, w: 2, h: 2 },
    ];
    expect(clampGroupDelta(rects, 5, 3)).toEqual({ dx: 0, dy: 3 });
    expect(clampGroupDelta(rects, -20, -20)).toEqual({ dx: -8, dy: -2 });
    expect(clampGroupDelta(rects, -2, 1)).toEqual({ dx: -2, dy: 1 });
    expect(clampGroupDelta([], 3, 3)).toEqual({ dx: 0, dy: 0 });
  });

  it('resizes from the east, south, and corner handles with minimums and grid bounds', () => {
    const rect = { x: 8, y: 0, w: 2, h: 2 };
    expect(resizeRect(rect, 'e', 5, 5)).toEqual({ x: 8, y: 0, w: 4, h: 2 });
    expect(resizeRect(rect, 's', 5, -5)).toEqual({ x: 8, y: 0, w: 2, h: 1 });
    expect(resizeRect(rect, 'se', 1, 1)).toEqual({ x: 8, y: 0, w: 3, h: 3 });
    expect(resizeRect({ x: 0, y: 0, w: 2, h: 2 }, 'e', -10, 0)).toEqual({ x: 0, y: 0, w: 1, h: 2 });
  });

  it('finds the first free spot scanning left-to-right, top-to-bottom', () => {
    const existing = [
      { x: 0, y: 0, w: 4, h: 2 },
      { x: 4, y: 0, w: 4, h: 2 },
    ];
    expect(findFreeSpot(existing, 2, 2)).toEqual({ x: 8, y: 0 });
    expect(findFreeSpot([{ x: 0, y: 0, w: 12, h: 2 }], 3, 2)).toEqual({ x: 0, y: 2 });
    expect(findFreeSpot([], 2, 2)).toEqual({ x: 0, y: 0 });
  });

  it('keeps a minimum canvas height and adds breathing room below the lowest element', () => {
    expect(requiredRows([])).toBe(10);
    expect(requiredRows([{ x: 0, y: 0, w: 2, h: 2 }])).toBe(10);
    expect(requiredRows([{ x: 0, y: 12, w: 2, h: 4 }])).toBe(18);
  });
});

describe('layer ordering', () => {
  it('computes the next z above every element', () => {
    expect(nextZ([])).toBe(1);
    expect(nextZ([el('a', 3), el('b', 7)])).toBe(8);
  });

  it('brings one element forward one step and renumbers', () => {
    const list = [el('a', 1), el('b', 2), el('c', 3)];
    const result = restack(list, ['a'], 'forward');
    expect(result.map((item) => [item.id, item.z])).toEqual([
      ['b', 1],
      ['a', 2],
      ['c', 3],
    ]);
  });

  it('does not jump over other selected elements when moving a group forward', () => {
    const list = [el('a', 1), el('b', 2), el('c', 3), el('d', 4)];
    const result = restack(list, ['a', 'b'], 'forward');
    expect(result.map((item) => item.id)).toEqual(['c', 'a', 'b', 'd']);
  });

  it('sends elements to the front and back in their original relative order', () => {
    const list = [el('a', 1), el('b', 2), el('c', 3), el('d', 4)];
    expect(restack(list, ['c', 'a'], 'front').map((item) => item.id)).toEqual(['b', 'd', 'a', 'c']);
    expect(restack(list, ['c', 'a'], 'back').map((item) => item.id)).toEqual(['a', 'c', 'b', 'd']);
    expect(restack(list, ['d'], 'back').map((item) => [item.id, item.z])).toEqual([
      ['d', 1],
      ['a', 2],
      ['b', 3],
      ['c', 4],
    ]);
  });

  it('sends one element backward one step and ignores empty selections', () => {
    const list = [el('a', 1), el('b', 2), el('c', 3)];
    expect(restack(list, ['c'], 'backward').map((item) => item.id)).toEqual(['a', 'c', 'b']);
    expect(restack(list, [], 'front')).toBe(list);
  });
});
