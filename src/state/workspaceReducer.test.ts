import { describe, expect, it } from 'vitest';
import { createHistory, historyReducer } from './workspaceReducer';
import {
  addPage,
  deletePage,
  duplicatePage,
  movePageBy,
  removeElements,
  reorderPages,
  uniquePageName,
  updateElement,
  updatePageElements,
  updateSettings,
} from './mutations';
import { createButtonElement } from '../lib/buttonDefaults';
import { createPageFromTemplate } from '../lib/templates';
import { MAX_HISTORY } from '../lib/constants';
import type { WorkspaceDoc } from '../types/workspace';

function doc(): WorkspaceDoc {
  const page = createPageFromTemplate('blank', { name: 'Home' });
  return {
    version: 1,
    pages: [page],
    activePageId: page.id,
    settings: {
      accent: '#FF7A00',
      theme: 'dark',
      background: { type: 'preset', presetId: 'ember-dusk', blur: 0, dim: 18 },
      appUrls: {},
      snapToGrid: true,
      showGrid: true,
      showWidgetHeaders: true,
      reduceMotion: false,
    },
    updatedAt: 1000,
  };
}

describe('historyReducer', () => {
  it('commits snapshots, clears redo, and preserves document immutability', () => {
    const start = doc();
    let state = createHistory(start);
    state = historyReducer(state, { type: 'commit', recipe: (d) => updateSettings(d, { accent: '#22C55E' }) });
    expect(state.present.settings.accent).toBe('#22C55E');
    expect(start.settings.accent).toBe('#FF7A00');
    expect(state.past).toHaveLength(1);
    expect(state.future).toHaveLength(0);

    state = historyReducer(state, { type: 'commit', recipe: (d) => updateSettings(d, { accent: '#3B82F6' }) });
    state = historyReducer(state, { type: 'undo' });
    expect(state.present.settings.accent).toBe('#22C55E');
    expect(state.future).toHaveLength(1);

    state = historyReducer(state, { type: 'commit', recipe: (d) => updateSettings(d, { accent: '#EC4899' }) });
    expect(state.future).toHaveLength(0);
    expect(state.present.settings.accent).toBe('#EC4899');
  });

  it('ignores recipes that return the same document', () => {
    const state = createHistory(doc());
    expect(historyReducer(state, { type: 'commit', recipe: (d) => d })).toBe(state);
    expect(historyReducer(state, { type: 'amend', recipe: (d) => d })).toBe(state);
  });

  it('amends without pushing history and stamps updatedAt', () => {
    const state = historyReducer(createHistory(doc()), { type: 'amend', recipe: (d) => updateSettings(d, { accent: '#22C55E' }) });
    expect(state.past).toHaveLength(0);
    expect(state.future).toHaveLength(0);
    expect(state.present.settings.accent).toBe('#22C55E');
    expect(state.present.updatedAt).toBeGreaterThanOrEqual(1000);
  });

  it('undoes and redoes repeatedly and safely at the boundaries', () => {
    let state = createHistory(doc());
    state = historyReducer(state, { type: 'commit', recipe: (d) => updateSettings(d, { accent: '#111111' }) });
    state = historyReducer(state, { type: 'commit', recipe: (d) => updateSettings(d, { accent: '#222222' }) });

    const fresh = createHistory(doc());
    expect(historyReducer(fresh, { type: 'undo' })).toBe(fresh);

    let undone = historyReducer(state, { type: 'undo' });
    undone = historyReducer(undone, { type: 'undo' });
    expect(undone.present.settings.accent).toBe('#FF7A00');
    expect(historyReducer(undone, { type: 'undo' })).toBe(undone);

    let redone = historyReducer(undone, { type: 'redo' });
    redone = historyReducer(redone, { type: 'redo' });
    expect(redone.present.settings.accent).toBe('#222222');
    expect(historyReducer(redone, { type: 'redo' })).toBe(redone);
  });

  it('caps the undo stack at MAX_HISTORY', () => {
    let state = createHistory(doc());
    for (let i = 0; i < MAX_HISTORY + 15; i += 1) {
      state = historyReducer(state, { type: 'commit', recipe: (d) => updateSettings(d, { accent: i % 2 === 0 ? '#101010' : '#202020' }) });
    }
    expect(state.past).toHaveLength(MAX_HISTORY);
  });

  it('replace resets history entirely', () => {
    let state = createHistory(doc());
    state = historyReducer(state, { type: 'commit', recipe: (d) => updateSettings(d, { accent: '#111111' }) });
    const replacement = { ...doc(), updatedAt: 5 };
    state = historyReducer(state, { type: 'replace', doc: replacement });
    expect(state).toEqual({ past: [], present: replacement, future: [] });
  });
});

describe('mutations', () => {
  it('updates and removes elements on the right page only', () => {
    const button = createButtonElement({ x: 0, y: 0, w: 2, h: 2 });
    const d0 = doc();
    const pageId = d0.activePageId;
    let d = updatePageElements(d0, pageId, () => [button]);
    d = updateElement(d, pageId, button.id, (el) => (el.kind === 'button' ? { ...el, button: { ...el.button, name: 'Renamed' } } : el));
    expect(d.pages[0].elements[0].kind === 'button' && d.pages[0].elements[0].button.name).toBe('Renamed');
    d = updateElement(d, 'other-page', button.id, () => {
      throw new Error('should not run for a missing page');
    });
    expect(removeElements(d, pageId, [button.id]).pages[0].elements).toHaveLength(0);
  });

  it('adds pages with unique names and activates them when asked', () => {
    const d0 = doc();
    const d1 = addPage(d0, createPageFromTemplate('blank', { name: 'Home' }));
    const d2 = addPage(d1, createPageFromTemplate('blank', { name: 'Home' }), false);
    expect(d2.pages.map((page) => page.name)).toEqual(['Home', 'Home 2', 'Home 3']);
    expect(d2.activePageId).toBe(d1.activePageId);
    expect(uniquePageName(d2.pages, 'home')).toBe('home 4');
    expect(uniquePageName(d2.pages, 'Work')).toBe('Work');
  });

  it('deletes pages but never the last one, picking a sensible next active page', () => {
    let d = doc();
    expect(deletePage(d, d.activePageId)).toBe(d);

    d = addPage(d, createPageFromTemplate('blank', { name: 'Second' }));
    d = addPage(d, createPageFromTemplate('blank', { name: 'Third' }));
    const [home, second, third] = d.pages;
    d = { ...d, activePageId: second.id };
    const afterDelete = deletePage(d, second.id);
    expect(afterDelete.pages.map((page) => page.id)).toEqual([home.id, third.id]);
    expect(afterDelete.activePageId).toBe(third.id);
    expect(deletePage(afterDelete, third.id).activePageId).toBe(home.id);
  });

  it('duplicates a page with fresh element ids right after the original', () => {
    const d0 = doc();
    const withButton = updatePageElements(d0, d0.activePageId, () => [createButtonElement({ x: 0, y: 0, w: 2, h: 2 })]);
    let counter = 0;
    const duplicated = duplicatePage(withButton, withButton.activePageId, 'page_copy', () => `el_${++counter}`);
    expect(duplicated.pages).toHaveLength(2);
    expect(duplicated.pages[1].id).toBe('page_copy');
    expect(duplicated.pages[1].name).toBe('Home copy');
    expect(duplicated.pages[1].elements[0].id).toBe('el_1');
    expect(duplicated.pages[1].elements[0].id).not.toBe(withButton.pages[0].elements[0].id);
    expect(duplicated.activePageId).toBe('page_copy');
    expect(duplicatePage(withButton, 'nope', 'x', () => 'y')).toBe(withButton);
  });

  it('reorders and moves pages within bounds', () => {
    let d = doc();
    d = addPage(d, createPageFromTemplate('blank', { name: 'B' }));
    d = addPage(d, createPageFromTemplate('blank', { name: 'C' }));
    const [a, b, c] = d.pages;
    expect(reorderPages(d, c.id, a.id).pages.map((page) => page.name)).toEqual(['C', 'Home', 'B']);
    expect(reorderPages(d, a.id, a.id)).toBe(d);
    expect(movePageBy(d, b.id, -1).pages.map((page) => page.name)).toEqual(['B', 'Home', 'C']);
    expect(movePageBy(d, b.id, 1).pages.map((page) => page.name)).toEqual(['Home', 'C', 'B']);
    expect(movePageBy(d, a.id, -1)).toBe(d);
    expect(movePageBy(d, c.id, 1)).toBe(d);
  });

  it('updates settings immutably', () => {
    const d = doc();
    const next = updateSettings(d, { theme: 'light', reduceMotion: true });
    expect(next.settings.theme).toBe('light');
    expect(next.settings.reduceMotion).toBe(true);
    expect(d.settings.theme).toBe('dark');
    expect(d.settings.reduceMotion).toBe(false);
  });
});
