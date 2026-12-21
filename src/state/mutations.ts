import type {
  DashboardPage,
  DeskElement,
  DocUpdater,
  PageId,
  WorkspaceDoc,
  WorkspaceSettings,
} from '../types/workspace';
import { deepClone } from '../lib/id';

export function updatePage(doc: WorkspaceDoc, pageId: PageId, updater: (page: DashboardPage) => DashboardPage): WorkspaceDoc {
  return {
    ...doc,
    pages: doc.pages.map((page) => (page.id === pageId ? updater(page) : page)),
  };
}

export function updatePageElements(
  doc: WorkspaceDoc,
  pageId: PageId,
  updater: (elements: DeskElement[], page: DashboardPage) => DeskElement[],
): WorkspaceDoc {
  return updatePage(doc, pageId, (page) => ({ ...page, elements: updater(page.elements, page) }));
}

export function updateElement(
  doc: WorkspaceDoc,
  pageId: PageId,
  elementId: string,
  updater: (element: DeskElement) => DeskElement,
): WorkspaceDoc {
  return updatePageElements(doc, pageId, (elements) =>
    elements.map((element) => (element.id === elementId ? updater(element) : element)),
  );
}

export function removeElements(doc: WorkspaceDoc, pageId: PageId, ids: string[]): WorkspaceDoc {
  const remove = new Set(ids);
  return updatePageElements(doc, pageId, (elements) => elements.filter((element) => !remove.has(element.id)));
}

export function uniquePageName(pages: DashboardPage[], base: string): string {
  const names = new Set(pages.map((page) => page.name.toLowerCase()));
  if (!names.has(base.toLowerCase())) return base;
  let index = 2;
  while (names.has(`${base} ${index}`.toLowerCase())) index += 1;
  return `${base} ${index}`;
}

export function addPage(doc: WorkspaceDoc, page: DashboardPage, activate = true): WorkspaceDoc {
  const named = { ...page, name: uniquePageName(doc.pages, page.name) };
  return {
    ...doc,
    pages: [...doc.pages, named],
    activePageId: activate ? named.id : doc.activePageId,
  };
}

export function deletePage(doc: WorkspaceDoc, pageId: PageId): WorkspaceDoc {
  if (doc.pages.length <= 1) return doc;
  const index = doc.pages.findIndex((page) => page.id === pageId);
  if (index === -1) return doc;
  const pages = doc.pages.filter((page) => page.id !== pageId);
  let activePageId = doc.activePageId;
  if (activePageId === pageId) {
    activePageId = pages[Math.min(index, pages.length - 1)].id;
  }
  return { ...doc, pages, activePageId };
}

export function duplicatePage(doc: WorkspaceDoc, pageId: PageId, newPageId: string, newElementId: () => string): WorkspaceDoc {
  const index = doc.pages.findIndex((page) => page.id === pageId);
  if (index === -1) return doc;
  const original = doc.pages[index];
  const copy: DashboardPage = {
    ...deepClone(original),
    id: newPageId,
    name: uniquePageName(doc.pages, `${original.name} copy`),
    elements: original.elements.map((element) => ({ ...deepClone(element), id: newElementId() })),
  };
  const pages = [...doc.pages];
  pages.splice(index + 1, 0, copy);
  return { ...doc, pages, activePageId: copy.id };
}

export function reorderPages(doc: WorkspaceDoc, activeId: PageId, overId: PageId): WorkspaceDoc {
  const from = doc.pages.findIndex((page) => page.id === activeId);
  const to = doc.pages.findIndex((page) => page.id === overId);
  if (from === -1 || to === -1 || from === to) return doc;
  const pages = [...doc.pages];
  const [moved] = pages.splice(from, 1);
  pages.splice(to, 0, moved);
  return { ...doc, pages };
}

export function movePageBy(doc: WorkspaceDoc, pageId: PageId, direction: -1 | 1): WorkspaceDoc {
  const index = doc.pages.findIndex((page) => page.id === pageId);
  const target = index + direction;
  if (index === -1 || target < 0 || target >= doc.pages.length) return doc;
  const pages = [...doc.pages];
  [pages[index], pages[target]] = [pages[target], pages[index]];
  return { ...doc, pages };
}

export function updateSettings(doc: WorkspaceDoc, patch: Partial<WorkspaceSettings>): WorkspaceDoc {
  return { ...doc, settings: { ...doc.settings, ...patch } };
}

/** Clone an element with fresh ids (used by Duplicate). */
export function cloneElement(element: DeskElement, newElementId: string, z: number): DeskElement {
  return { ...deepClone(element), id: newElementId, z, groupId: null };
}

export function setActivePage(doc: WorkspaceDoc, pageId: PageId): WorkspaceDoc {
  if (doc.activePageId === pageId || !doc.pages.some((page) => page.id === pageId)) return doc;
  return { ...doc, activePageId: pageId };
}

export const identity: DocUpdater = (doc) => doc;
