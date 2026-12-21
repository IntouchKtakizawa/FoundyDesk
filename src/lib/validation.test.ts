import { describe, expect, it } from 'vitest';
import {
  createBackup,
  parseBackup,
  sanitizeBackground,
  sanitizeButtonConfig,
  sanitizeWidgetConfig,
  sanitizeWorkspace,
} from './validation';
import { createButtonElement } from './buttonDefaults';
import { createPageFromTemplate } from './templates';
import { createWidgetElement } from '../widgets/catalog';
import type { WorkspaceDoc } from '../types/workspace';

function sampleDoc(): WorkspaceDoc {
  const page = createPageFromTemplate('home', { name: 'Home' });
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

describe('sanitizeButtonConfig', () => {
  it('fills safe defaults for missing or hostile input', () => {
    const config = sanitizeButtonConfig({ name: '  ', appearance: 'nope', action: { type: 'run-script', code: 'alert(1)' } });
    expect(config.name).toBe('New button');
    expect(config.action).toEqual({ type: 'open-url', url: 'https://example.com', target: 'new' });
    expect(config.appearance.layout).toBe('stack');
  });

  it('clamps numbers, normalises colours, and normalises shortcuts', () => {
    const config = sanitizeButtonConfig({
      name: 'Inbox',
      appearance: { radius: 999, iconScale: 10, shape: 'hexagon', background: { type: 'solid', color: 'red' } },
      advanced: { shortcut: 'shift+mod+j' },
    });
    expect(config.name).toBe('Inbox');
    expect(config.appearance.radius).toBe(48);
    expect(config.appearance.iconScale).toBe(1.8);
    expect(config.appearance.shape).toBe('rounded');
    expect(config.appearance.background).toEqual({ type: 'solid', color: '#FF7A00' });
    expect(config.advanced.shortcut).toBe('Mod+Shift+J');
  });

  it('replaces dangerous open-url actions with a safe placeholder', () => {
    const config = sanitizeButtonConfig({ action: { type: 'open-url', url: 'javascript:alert(1)', target: 'new' } });
    expect(config.action).toEqual({ type: 'open-url', url: 'https://example.com', target: 'new' });
  });

  it('keeps typed actions and sanitises their fields', () => {
    expect(sanitizeButtonConfig({ action: { type: 'copy-text', text: 'hello', successMessage: 'Copied!' } }).action).toEqual({
      type: 'copy-text',
      text: 'hello',
      successMessage: 'Copied!',
    });
    expect(sanitizeButtonConfig({ action: { type: 'start-timer', minutes: 9999 } }).action).toEqual({ type: 'start-timer', minutes: 600 });
    expect(sanitizeButtonConfig({ action: { type: 'open-panel', panel: 'settings' } }).action).toEqual({ type: 'open-panel', panel: 'settings' });
    expect(sanitizeButtonConfig({ action: { type: 'open-panel', panel: '../../etc' } }).action).toEqual({ type: 'open-panel', panel: 'settings' });
    expect(sanitizeButtonConfig({ action: { type: 'launch-app', appId: 'foundytask' } }).action).toEqual({ type: 'launch-app', appId: 'foundytask' });
    expect(sanitizeButtonConfig({ action: { type: 'launch-app', appId: 'evil' } }).action).toEqual({ type: 'launch-app', appId: 'foundytask' });
  });

  it('sanitises icons and rejects non-emoji strings', () => {
    expect(sanitizeButtonConfig({ icon: { type: 'emoji', value: '🚀' } }).icon).toEqual({ type: 'emoji', value: '🚀' });
    expect(sanitizeButtonConfig({ icon: { type: 'emoji', value: '<script>' } }).icon.type).toBe('lucide');
    expect(sanitizeButtonConfig({ icon: { type: 'favicon', hostname: 'github.com' } }).icon).toEqual({ type: 'favicon', hostname: 'github.com' });
    expect(sanitizeButtonConfig({ icon: { type: 'favicon', hostname: 'bad host/../' } }).icon.type).toBe('lucide');
  });
});

describe('sanitizeWidgetConfig', () => {
  it('drops quick links with invalid or dangerous URLs and keeps good ones', () => {
    const config = sanitizeWidgetConfig('quicklinks', {
      title: 'Favourites',
      links: [
        { id: 'lnk_one', label: 'GitHub', url: 'https://github.com', icon: { type: 'lucide', name: 'Github' }, color: '#FFFFFF' },
        { id: 'lnk_two', label: 'Evil', url: 'javascript:alert(1)', icon: { type: 'lucide', name: 'Globe' }, color: '#FFFFFF' },
        { id: 'lnk_three', label: '', url: 'https://example.com', icon: { type: 'lucide', name: 'Globe' }, color: '#FFFFFF' },
      ],
    });
    expect(config.title).toBe('Favourites');
    expect(config.links.map((link) => link.label)).toEqual(['GitHub']);
    expect(config.links[0].url).toBe('https://github.com/');
  });

  it('drops unsafe bookmarks and normalises groups', () => {
    const config = sanitizeWidgetConfig('bookmarks', {
      groups: [
        { name: 'Reading', links: [{ title: 'Docs', url: 'https://developer.mozilla.org' }, { title: 'Bad', url: 'data:text/html,x' }] },
        { name: '', links: [] },
      ],
    });
    expect(config.groups).toHaveLength(2);
    expect(config.groups[0].name).toBe('Reading');
    expect(config.groups[0].links.map((link) => link.title)).toEqual(['Docs']);
    expect(config.groups[1].name).toBe('Group');
  });

  it('cleans to-do tasks and clamps timer minutes', () => {
    const todo = sanitizeWidgetConfig('todo', { tasks: [{ text: '  Ship it  ', done: true }, { text: '   ' }, { nope: 1 }] });
    expect(todo.tasks).toHaveLength(1);
    expect(todo.tasks[0]).toMatchObject({ text: 'Ship it', done: true });

    expect(sanitizeWidgetConfig('timer', { defaultMinutes: 0 }).defaultMinutes).toBe(1);
    expect(sanitizeWidgetConfig('timer', { defaultMinutes: 5000 }).defaultMinutes).toBe(600);
  });

  it('falls back for unknown enum values', () => {
    expect(sanitizeWidgetConfig('search', { provider: 'evil-search' }).provider).toBe('google');
    expect(sanitizeWidgetConfig('notes', { tone: 'neon' }).tone).toBe('amber');
    expect(sanitizeWidgetConfig('clock', { style: 'sundial', format: '99h' })).toMatchObject({ style: 'digital', format: '24h' });
  });
});

describe('sanitizeBackground', () => {
  it('accepts presets, colours, gradients, and images with clamped values', () => {
    expect(sanitizeBackground({ type: 'preset', presetId: 'midnight-aurora', blur: 100, dim: -5 })).toEqual({ type: 'preset', presetId: 'midnight-aurora', blur: 40, dim: 0 });
    expect(sanitizeBackground({ type: 'preset', presetId: 'does-not-exist' })).toMatchObject({ type: 'preset', presetId: 'ember-dusk' });
    expect(sanitizeBackground({ type: 'image', assetId: 'asset_1', fit: 'stretch' })).toMatchObject({ type: 'image', assetId: 'asset_1', fit: 'cover' });
    expect(sanitizeBackground({ type: 'image', assetId: '' }).type).toBe('preset');
    expect(sanitizeBackground('nope').type).toBe('preset');
  });
});

describe('sanitizeWorkspace', () => {
  it('rejects non-objects and workspaces without pages', () => {
    expect(sanitizeWorkspace(null)).toBeNull();
    expect(sanitizeWorkspace({ pages: [] })).toBeNull();
    expect(sanitizeWorkspace({ pages: 'nope' })).toBeNull();
  });

  it('keeps valid pages, removes malformed elements, and deduplicates ids', () => {
    const button = createButtonElement({ x: 0, y: 0, w: 2, h: 2 });
    const widget = createWidgetElement('clock', { x: 2, y: 0, w: 3, h: 2 });
    const doc = sanitizeWorkspace({
      activePageId: 'missing',
      pages: [
        {
          id: 'page_one',
          name: '  Home  ',
          elements: [
            button,
            widget,
            { ...widget, id: button.id },
            { id: 'bad kind should drop', kind: 'script' },
            'garbage',
          ],
        },
      ],
      settings: { accent: 'not-a-colour', theme: 'neon', appUrls: { foundytask: 'https://ok.example', bad: 'javascript:alert(1)', 'UPPER': 'https://x.example' } },
    });
    expect(doc).not.toBeNull();
    const page = doc!.pages[0];
    expect(page.id).toBe('page_one');
    expect(page.name).toBe('Home');
    expect(page.elements).toHaveLength(3);
    const ids = page.elements.map((element) => element.id);
    expect(new Set(ids).size).toBe(3);
    expect(doc!.activePageId).toBe('page_one');
    expect(doc!.settings.accent).toBe('#FF7A00');
    expect(doc!.settings.theme).toBe('dark');
    expect(doc!.settings.appUrls).toEqual({ foundytask: 'https://ok.example/', bad: '' });
  });

  it('clamps element geometry inside the 12-column grid', () => {
    const doc = sanitizeWorkspace({
      pages: [
        {
          id: 'page_one',
          elements: [{ id: 'btn_1', kind: 'button', x: 11, y: -4, w: 12, h: 999 }],
        },
      ],
    });
    const el = doc!.pages[0].elements[0];
    expect(el.x).toBe(11);
    expect(el.y).toBe(0);
    expect(el.w).toBe(1);
    expect(el.h).toBe(40);
  });
});

describe('backup round-trip', () => {
  it('exports and re-imports a workspace with allowed assets', () => {
    const doc = sampleDoc();
    const asset = {
      id: 'asset_one',
      name: 'wallpaper.png',
      type: 'image/png',
      size: 9,
      createdAt: 1,
      dataUrl: 'data:image/png;base64,iVBORw0KGgo=',
    };
    const backup = createBackup(doc, [asset]);
    expect(backup.format).toBe('foundydesk-backup');

    const parsed = parseBackup(JSON.stringify(backup));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.data.workspace.pages).toHaveLength(1);
    expect(parsed.data.workspace.pages[0].name).toBe('Home');
    expect(parsed.data.assets).toEqual([asset]);
  });

  it('rejects invalid JSON and foreign files with helpful errors', () => {
    expect(parseBackup('{ not json')).toMatchObject({ ok: false, error: 'This file is not valid JSON.' });
    expect(parseBackup('[]')).toMatchObject({ ok: false, error: 'This file is not a FoundyDesk backup.' });
    expect(parseBackup({ format: 'something-else', version: 1 })).toMatchObject({ ok: false, error: 'This file is not a FoundyDesk backup.' });
    expect(parseBackup({ format: 'foundydesk-backup', version: 99 })).toMatchObject({ ok: false });
  });

  it('sanitises hostile backup contents: strips SVG/data assets, unsafe URLs, and script actions', () => {
    const parsed = parseBackup({
      format: 'foundydesk-backup',
      version: 1,
      workspace: {
        pages: [
          {
            id: 'page_one',
            name: 'Imported',
            elements: [
              { id: 'btn_1', kind: 'button', x: 0, y: 0, w: 2, h: 2, button: { name: 'XSS', action: { type: 'open-url', url: 'javascript:alert(document.cookie)' } } },
              { id: 'wdg_1', kind: 'widget', widgetType: 'quicklinks', x: 2, y: 0, w: 4, h: 4, config: { links: [{ label: 'bad', url: 'data:text/html,<script>' }] } },
            ],
          },
        ],
      },
      assets: [
        { id: 'asset_ok', name: 'ok.png', dataUrl: 'data:image/png;base64,iVBORw0KGgo=' },
        { id: 'asset_svg', name: 'evil.svg', dataUrl: 'data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+' },
        { id: 'asset_html', name: 'evil.html', dataUrl: 'data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==' },
        { id: '../escape', name: 'bad-id.png', dataUrl: 'data:image/png;base64,iVBORw0KGgo=' },
      ],
    });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const elements = parsed.data.workspace.pages[0].elements;
    const button = elements[0];
    expect(button.kind === 'button' && button.button.action).toEqual({ type: 'open-url', url: 'https://example.com', target: 'new' });
    const links = elements[1].kind === 'widget' && elements[1].widgetType === 'quicklinks' ? elements[1].config.links : [];
    expect(links).toHaveLength(0);
    expect(parsed.data.assets.map((item) => item.id)).toEqual(['asset_ok']);
  });
});
