import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import App from '../App';
import { clearDatabase, saveWorkspace } from '../db/database';
import { createPageFromTemplate } from '../lib/templates';
import type { DashboardPage, DeskElement, WorkspaceDoc, WorkspaceSettings } from '../types/workspace';

export const BASE_SETTINGS: WorkspaceSettings = {
  accent: '#FF7A00',
  theme: 'dark',
  background: { type: 'preset', presetId: 'ember-dusk', blur: 0, dim: 18 },
  appUrls: {},
  snapToGrid: true,
  showGrid: true,
  showWidgetHeaders: true,
  reduceMotion: false,
};

export function makeDoc(
  elements: DeskElement[] = [],
  options: { name?: string; settings?: Partial<WorkspaceSettings>; pages?: DashboardPage[] } = {},
): WorkspaceDoc {
  const page = createPageFromTemplate('blank', { name: options.name ?? 'Test page' });
  page.elements = elements;
  const pages = options.pages ?? [page];
  return {
    version: 1,
    pages,
    activePageId: pages[0].id,
    settings: { ...BASE_SETTINGS, ...(options.settings ?? {}) },
    updatedAt: Date.now(),
  };
}

/**
 * Render the full FoundyDesk app inside fake IndexedDB, optionally seeding a
 * workspace document first, and wait until hydration + the first autosave settle.
 */
export async function renderApp(seed?: WorkspaceDoc) {
  await clearDatabase();
  if (seed) await saveWorkspace(seed);
  const user = userEvent.setup();
  const result = render(<App />);
  await screen.findByTestId('app-shell');

  // Let the load effect resolve, then wait for the autosave status to reach "saved".
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  await waitFor(
    () => {
      expect(screen.getByTestId('save-status')).toHaveTextContent('All changes saved');
    },
    { timeout: 4000 },
  );
  return { user, ...result };
}

/** Press a keyboard shortcut on window (Shell listens there) and let React flush. */
export async function press(init: KeyboardEventInit & { code?: string }) {
  await act(async () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
  });
}

/** Spy on window.open and return the spy. */
export function spyOpen() {
  return vi.spyOn(window, 'open').mockImplementation(() => null);
}

export function elementsNamed(container: HTMLElement, name: string): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(`[data-element-name="${name}"]`));
}
