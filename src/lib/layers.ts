import type { DeskElement } from '../types/workspace';

export function nextZ(elements: DeskElement[]): number {
  return elements.reduce((max, element) => Math.max(max, element.z), 0) + 1;
}

export type RestackMode = 'forward' | 'backward' | 'front' | 'back';

/** Reorder layers deterministically and renumber z values 1..n. */
export function restack(elements: DeskElement[], ids: string[], mode: RestackMode): DeskElement[] {
  if (ids.length === 0) return elements;
  const selected = new Set(ids);
  const sorted = [...elements].sort((a, b) => a.z - b.z || a.id.localeCompare(b.id));
  if (mode === 'front' || mode === 'back') {
    const chosen = sorted.filter((element) => selected.has(element.id));
    const rest = sorted.filter((element) => !selected.has(element.id));
    const ordered = mode === 'front' ? [...rest, ...chosen] : [...chosen, ...rest];
    return ordered.map((element, index) => ({ ...element, z: index + 1 }));
  }
  if (mode === 'forward') {
    for (let i = sorted.length - 2; i >= 0; i -= 1) {
      if (selected.has(sorted[i].id) && !selected.has(sorted[i + 1].id)) {
        [sorted[i], sorted[i + 1]] = [sorted[i + 1], sorted[i]];
      }
    }
  } else {
    for (let i = 1; i < sorted.length; i += 1) {
      if (selected.has(sorted[i].id) && !selected.has(sorted[i - 1].id)) {
        [sorted[i], sorted[i - 1]] = [sorted[i - 1], sorted[i]];
      }
    }
  }
  return sorted.map((element, index) => ({ ...element, z: index + 1 }));
}
