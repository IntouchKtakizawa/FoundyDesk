import type {
  AnyWidgetConfig,
  BackgroundConfig,
  BookmarkGroup,
  ButtonAction,
  ButtonConfig,
  ButtonElement,
  DashboardPage,
  DeskElement,
  ExportedAsset,
  IconRef,
  PanelId,
  QuickLinkItem,
  WidgetConfigMap,
  WidgetElement,
  WidgetType,
  WorkspaceBackup,
  WorkspaceDoc,
  WorkspaceSettings,
} from '../types/workspace';
import {
  ALLOWED_ASSET_TYPES,
  DEFAULT_ACCENT,
  GRID_COLUMNS,
  MAX_WALLPAPER_ASSET_BYTES,
} from './constants';
import { createDefaultButtonConfig } from './buttonDefaults';
import { isHexColor, normalizeHex } from './color';
import { newId, isRecord, clamp } from './id';
import { normalizeShortcut } from './keyboard';
import { isAllowedDataUrl, sanitizeUrl } from './url';
import { createWidgetConfig, isWidgetType, WIDGET_CATALOG } from '../widgets/catalog';
import { getApp } from './apps';
import { defaultBackground } from './templates';
import { PRESET_IDS } from './wallpapers';

const PANEL_IDS: PanelId[] = ['settings', 'apps', 'pages', 'add', 'layers', 'background', 'help', 'shortcuts'];
const EMOJI_PATTERN = /^(?:\p{Extended_Pictographic}|\p{Emoji_Component})[\p{Extended_Pictographic}\p{Emoji_Component}\uFE0F\u200D]{0,7}$/u;

function str(value: unknown, fallback: string, max = 500): string {
  return typeof value === 'string' ? value.slice(0, max) : fallback;
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function num(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function int(value: unknown, fallback: number, min: number, max: number): number {
  return clamp(Math.round(num(value, fallback)), min, max);
}

function idString(value: unknown, prefix: string): string {
  if (typeof value === 'string' && /^[a-zA-Z0-9_-]{3,80}$/.test(value)) return value;
  return newId(prefix);
}

function color(value: unknown, fallback: string): string {
  return isHexColor(value) ? normalizeHex(value) : fallback;
}

export function sanitizeIcon(raw: unknown, fallback: IconRef = { type: 'lucide', name: 'Globe' }): IconRef {
  if (!isRecord(raw)) return fallback;
  switch (raw.type) {
    case 'lucide':
      return { type: 'lucide', name: typeof raw.name === 'string' ? raw.name.slice(0, 60) : fallback.type === 'lucide' ? fallback.name : 'Globe' };
    case 'emoji': {
      const value = typeof raw.value === 'string' ? raw.value.slice(0, 16) : '';
      return value && EMOJI_PATTERN.test(value) ? { type: 'emoji', value } : fallback;
    }
    case 'image': {
      const assetId = typeof raw.assetId === 'string' ? raw.assetId.slice(0, 80) : '';
      return assetId ? { type: 'image', assetId } : fallback;
    }
    case 'favicon': {
      const hostname = typeof raw.hostname === 'string' ? raw.hostname.toLowerCase().slice(0, 253) : '';
      if (!/^[a-z0-9.-]+$/.test(hostname) || hostname.includes('..')) return fallback;
      return { type: 'favicon', hostname };
    }
    default:
      return fallback;
  }
}

export function sanitizeBackground(raw: unknown): BackgroundConfig {
  const fallback = defaultBackground();
  if (!isRecord(raw)) return fallback;
  const blur = clamp(num(raw.blur, 0), 0, 40);
  const dim = clamp(num(raw.dim, 18), 0, 85);
  switch (raw.type) {
    case 'preset': {
      const presetId = typeof raw.presetId === 'string' && PRESET_IDS.has(raw.presetId) ? raw.presetId : 'ember-dusk';
      return { type: 'preset', presetId, blur, dim };
    }
    case 'color':
      return { type: 'color', color: color(raw.color, '#101015'), blur, dim };
    case 'gradient':
      return {
        type: 'gradient',
        from: color(raw.from, '#1A1A24'),
        to: color(raw.to, '#0B0B0F'),
        angle: int(raw.angle, 135, 0, 360),
        blur,
        dim,
      };
    case 'image': {
      const assetId = typeof raw.assetId === 'string' ? raw.assetId.slice(0, 80) : '';
      if (!assetId) return fallback;
      return { type: 'image', assetId, blur, dim, fit: raw.fit === 'contain' ? 'contain' : 'cover' };
    }
    default:
      return fallback;
  }
}

function sanitizeAction(raw: unknown, fallback: ButtonAction): ButtonAction {
  if (!isRecord(raw)) return fallback;
  switch (raw.type) {
    case 'open-url': {
      const url = typeof raw.url === 'string' ? sanitizeUrl(raw.url) : null;
      return { type: 'open-url', url: url ?? 'https://example.com', target: raw.target === 'self' ? 'self' : 'new' };
    }
    case 'open-page':
      return { type: 'open-page', pageId: typeof raw.pageId === 'string' ? raw.pageId.slice(0, 80) : null };
    case 'launch-app': {
      const appId = typeof raw.appId === 'string' && getApp(raw.appId) ? raw.appId : 'foundytask';
      return { type: 'launch-app', appId };
    }
    case 'copy-text':
      return {
        type: 'copy-text',
        text: str(raw.text, '', 5000),
        successMessage: raw.successMessage ? str(raw.successMessage, 'Copied to clipboard', 80) : undefined,
      };
    case 'start-timer':
      return {
        type: 'start-timer',
        minutes: int(raw.minutes, 25, 1, 600),
        ...(typeof raw.widgetId === 'string' ? { widgetId: raw.widgetId.slice(0, 80) } : {}),
      };
    case 'open-panel': {
      const panel = PANEL_IDS.includes(raw.panel as PanelId) ? (raw.panel as PanelId) : 'settings';
      return { type: 'open-panel', panel };
    }
    default:
      return fallback;
  }
}

export function sanitizeButtonConfig(raw: unknown): ButtonConfig {
  const defaults = createDefaultButtonConfig();
  const r = isRecord(raw) ? raw : {};
  const a = isRecord(r.appearance) ? r.appearance : {};
  const adv = isRecord(r.advanced) ? r.advanced : {};
  const bgRaw = isRecord(a.background) ? a.background : defaults.appearance.background;

  let background: ButtonConfig['appearance']['background'];
  if (bgRaw.type === 'solid') background = { type: 'solid', color: color(bgRaw.color, '#FF7A00') };
  else if (bgRaw.type === 'gradient') {
    background = {
      type: 'gradient',
      from: color(bgRaw.from, '#FF9A3D'),
      to: color(bgRaw.to, '#E05F00'),
      angle: int(bgRaw.angle, 135, 0, 360),
    };
  } else if (bgRaw.type === 'glass') background = { type: 'glass', tint: color(bgRaw.tint, '#FF7A00') };
  else if (bgRaw.type === 'image' && typeof bgRaw.assetId === 'string') {
    background = {
      type: 'image',
      assetId: bgRaw.assetId.slice(0, 80),
      overlay: clamp(num(bgRaw.overlay, 45), 0, 90),
    };
  } else background = defaults.appearance.background;

  const shapes = ['rounded', 'pill', 'square', 'circle'] as const;
  const sizes = ['compact', 'cozy', 'large'] as const;
  const fonts = ['Manrope', 'JetBrains Mono', 'Georgia', 'system-ui'] as const;
  const shapeValue = shapes.find((s) => s === a.shape) ?? defaults.appearance.shape;
  const sizeValue = sizes.find((s) => s === a.size) ?? defaults.appearance.size;
  const fontValue = fonts.find((f) => f === a.font) ?? defaults.appearance.font;
  const shortcut = typeof adv.shortcut === 'string' && adv.shortcut.trim() ? normalizeShortcut(adv.shortcut) : '';

  return {
    name: str(r.name, defaults.name, 60).trim() || defaults.name,
    description: str(r.description, '', 280),
    tooltip: str(r.tooltip, '', 160),
    icon: sanitizeIcon(r.icon, defaults.icon),
    appearance: {
      iconColor: color(a.iconColor, defaults.appearance.iconColor),
      textColor: color(a.textColor, defaults.appearance.textColor),
      background,
      shape: shapeValue,
      size: sizeValue,
      radius: int(a.radius, defaults.appearance.radius, 0, 48),
      font: fontValue,
      layout: a.layout === 'row' ? 'row' : 'stack',
      iconScale: clamp(num(a.iconScale, 1), 0.6, 1.8),
      showLabel: bool(a.showLabel, true),
      border: bool(a.border, true),
      shadow: bool(a.shadow, true),
    },
    action: sanitizeAction(r.action, defaults.action),
    advanced: {
      shortcut,
      hidden: bool(adv.hidden, false),
      confirm: bool(adv.confirm, false),
      confirmMessage: str(adv.confirmMessage, defaults.advanced.confirmMessage, 160),
    },
  };
}

function sanitizeQuickLinks(raw: unknown, defaults: WidgetConfigMap['quicklinks']): WidgetConfigMap['quicklinks'] {
  const r = isRecord(raw) ? raw : {};
  const linksRaw = Array.isArray(r.links) ? r.links.slice(0, 40) : defaults.links;
  const links: QuickLinkItem[] = [];
  for (const item of linksRaw) {
    if (!isRecord(item)) continue;
    const url = typeof item.url === 'string' ? sanitizeUrl(item.url) : null;
    const label = str(item.label, '', 40).trim();
    if (!url || !label) continue;
    links.push({
      id: idString(item.id, 'lnk'),
      label,
      url,
      icon: sanitizeIcon(item.icon, { type: 'lucide', name: 'Globe' }),
      color: color(item.color, '#FF7A00'),
    });
  }
  return {
    title: str(r.title, defaults.title, 60),
    links,
    columns: r.columns === 4 ? 4 : r.columns === 3 ? 3 : 2,
    style: r.style === 'list' ? 'list' : 'tiles',
  };
}

function sanitizeBookmarks(raw: unknown, defaults: WidgetConfigMap['bookmarks']): WidgetConfigMap['bookmarks'] {
  const r = isRecord(raw) ? raw : {};
  const groupsRaw = Array.isArray(r.groups) ? r.groups.slice(0, 20) : [];
  const groups: BookmarkGroup[] = [];
  for (const group of groupsRaw) {
    if (!isRecord(group)) continue;
    const linksRaw = Array.isArray(group.links) ? group.links.slice(0, 60) : [];
    const links = [];
    for (const item of linksRaw) {
      if (!isRecord(item)) continue;
      const url = typeof item.url === 'string' ? sanitizeUrl(item.url) : null;
      const title = str(item.title, '', 60).trim();
      if (url && title) links.push({ id: idString(item.id, 'bmk'), title, url });
    }
    groups.push({ id: idString(group.id, 'grp'), name: str(group.name, 'Group', 40).trim() || 'Group', links });
  }
  return { title: str(r.title, defaults.title, 60), groups };
}

export function sanitizeWidgetConfig<K extends WidgetType>(type: K, raw: unknown): WidgetConfigMap[K] {
  const defaults = createWidgetConfig(type);
  const r = isRecord(raw) ? raw : {};
  let result: WidgetConfigMap[K];
  switch (type) {
    case 'clock':
      result = {
        format: r.format === '12h' ? '12h' : '24h',
        showSeconds: bool(r.showSeconds, true),
        showDate: bool(r.showDate, true),
        style: r.style === 'analog' || r.style === 'both' ? r.style : 'digital',
      } as WidgetConfigMap[K];
      break;
    case 'date':
      result = {
        showWeekday: bool(r.showWeekday, true),
        showYear: bool(r.showYear, true),
      } as WidgetConfigMap[K];
      break;
    case 'search': {
      const providers = ['google', 'duckduckgo', 'bing', 'brave', 'youtube', 'wikipedia'] as const;
      const provider = providers.find((p) => p === r.provider) ?? 'google';
      result = {
        provider,
        placeholder: str(r.placeholder, 'Search the web…', 60) || 'Search the web…',
        newTab: bool(r.newTab, true),
      } as WidgetConfigMap[K];
      break;
    }
    case 'notes': {
      const tones = ['amber', 'rose', 'sky', 'emerald', 'violet', 'slate'] as const;
      result = {
        title: str(r.title, 'Quick notes', 60),
        text: str(r.text, '', 20000),
        tone: tones.find((t) => t === r.tone) ?? 'amber',
      } as WidgetConfigMap[K];
      break;
    }
    case 'quicklinks': {
      result = sanitizeQuickLinks(r, defaults as WidgetConfigMap['quicklinks']) as WidgetConfigMap[K];
      break;
    }
    case 'todo': {
      const tasksRaw = Array.isArray(r.tasks) ? r.tasks.slice(0, 200) : [];
      const tasks = [];
      for (const task of tasksRaw) {
        if (!isRecord(task)) continue;
        const text = str(task.text, '', 200).trim();
        if (!text) continue;
        tasks.push({
          id: idString(task.id, 'task'),
          text,
          done: bool(task.done, false),
          createdAt: Math.round(num(task.createdAt, Date.now())),
        });
      }
      result = { title: str(r.title, 'Today', 60), tasks } as WidgetConfigMap[K];
      break;
    }
    case 'timer':
      result = {
        title: str(r.title, 'Focus timer', 60),
        defaultMinutes: int(r.defaultMinutes, 25, 1, 600),
      } as WidgetConfigMap[K];
      break;
    case 'bookmarks':
      result = sanitizeBookmarks(r, defaults as WidgetConfigMap['bookmarks']) as WidgetConfigMap[K];
      break;
    case 'calendar':
      result = {
        title: str(r.title, 'Calendar', 60),
        weekStartsOn: r.weekStartsOn === 0 ? 0 : 1,
      } as WidgetConfigMap[K];
      break;
    case 'focus':
      result = { headline: str(r.headline, 'Make room for deep work.', 100) } as WidgetConfigMap[K];
      break;
    case 'taskSummary':
      result = { title: str(r.title, 'Task summary', 60) } as WidgetConfigMap[K];
      break;
    default:
      result = defaults;
  }
  return result;
}

function sanitizeElement(raw: unknown, index: number, usedIds: Set<string>): DeskElement | null {
  if (!isRecord(raw)) return null;
  const kind = raw.kind;
  if (kind !== 'button' && kind !== 'widget') return null;
  let id = idString(raw.id, kind === 'button' ? 'btn' : 'wdg');
  if (usedIds.has(id)) id = newId(kind === 'button' ? 'btn' : 'wdg');
  usedIds.add(id);

  const base = {
    id,
    x: int(raw.x, 0, 0, GRID_COLUMNS - 1),
    y: int(raw.y, 0, 0, 500),
    w: int(raw.w, 2, 1, GRID_COLUMNS),
    h: int(raw.h, 2, 1, 40),
    z: int(raw.z, index + 1, 0, 100000),
    locked: bool(raw.locked, false),
    groupId: typeof raw.groupId === 'string' && raw.groupId.trim() ? raw.groupId.slice(0, 80) : null,
  };
  base.w = Math.min(base.w, GRID_COLUMNS - base.x);

  if (kind === 'button') {
    const element: ButtonElement = { ...base, kind: 'button', button: sanitizeButtonConfig(raw.button) };
    return element;
  }

  const widgetType = isWidgetType(raw.widgetType) ? raw.widgetType : 'clock';
  const catalog = WIDGET_CATALOG[widgetType];
  const w = Math.max(base.w, catalog.minSize.w);
  const h = Math.max(base.h, catalog.minSize.h);
  return {
    ...base,
    w: Math.min(w, GRID_COLUMNS - base.x),
    h,
    kind: 'widget',
    widgetType,
    config: sanitizeWidgetConfig(widgetType, raw.config),
  } as WidgetElement;
}

export function sanitizeSettings(raw: unknown): WorkspaceSettings {
  const r = isRecord(raw) ? raw : {};
  const appUrlsRaw = isRecord(r.appUrls) ? r.appUrls : {};
  const appUrls: Record<string, string> = {};
  for (const [key, value] of Object.entries(appUrlsRaw)) {
    if (!/^[a-z0-9-]{1,60}$/.test(key)) continue;
    appUrls[key] = typeof value === 'string' ? (value.trim() ? (sanitizeUrl(value) ?? '') : '') : '';
  }
  return {
    accent: color(r.accent, DEFAULT_ACCENT),
    theme: r.theme === 'light' ? 'light' : 'dark',
    background: sanitizeBackground(r.background),
    appUrls,
    snapToGrid: bool(r.snapToGrid, true),
    showGrid: bool(r.showGrid, true),
    showWidgetHeaders: bool(r.showWidgetHeaders, true),
    reduceMotion: bool(r.reduceMotion, false),
  };
}

function sanitizePage(raw: unknown, index: number, usedPageIds: Set<string>, usedElementIds: Set<string>): DashboardPage | null {
  if (!isRecord(raw)) return null;
  let id = idString(raw.id, 'page');
  if (usedPageIds.has(id)) id = newId('page');
  usedPageIds.add(id);
  const rawElements = Array.isArray(raw.elements) ? raw.elements.slice(0, 400) : [];
  const elements = rawElements
    .map((element, i) => sanitizeElement(element, i, usedElementIds))
    .filter((element): element is DeskElement => element !== null);
  const name = str(raw.name, `Page ${index + 1}`, 40).trim() || `Page ${index + 1}`;
  return {
    id,
    name,
    icon: sanitizeIcon(raw.icon, { type: 'lucide', name: 'LayoutGrid' }),
    background: raw.background ? sanitizeBackground(raw.background) : null,
    elements,
  };
}

/** Validate and normalize any unknown value into a safe WorkspaceDoc. */
export function sanitizeWorkspace(raw: unknown): WorkspaceDoc | null {
  if (!isRecord(raw)) return null;
  const rawPages = Array.isArray(raw.pages) ? raw.pages.slice(0, 50) : [];
  const usedPageIds = new Set<string>();
  const usedElementIds = new Set<string>();
  const pages = rawPages
    .map((page, index) => sanitizePage(page, index, usedPageIds, usedElementIds))
    .filter((page): page is DashboardPage => page !== null);
  if (pages.length === 0) return null;
  const activePageId =
    typeof raw.activePageId === 'string' && pages.some((page) => page.id === raw.activePageId)
      ? raw.activePageId
      : pages[0].id;
  return {
    version: 1,
    pages,
    activePageId,
    settings: sanitizeSettings(raw.settings),
    updatedAt: Math.round(num(raw.updatedAt, Date.now())),
  };
}

export interface ParsedBackup {
  workspace: WorkspaceDoc;
  assets: ExportedAsset[];
}

export function parseBackup(input: unknown): { ok: true; data: ParsedBackup } | { ok: false; error: string } {
  let raw: unknown = input;
  if (typeof input === 'string') {
    if (input.length > 60 * 1024 * 1024) return { ok: false, error: 'That backup is too large (limit 60 MB).' };
    try {
      raw = JSON.parse(input);
    } catch {
      return { ok: false, error: 'This file is not valid JSON.' };
    }
  }
  if (!isRecord(raw)) return { ok: false, error: 'This file is not a FoundyDesk backup.' };
  if (raw.format !== 'foundydesk-backup') return { ok: false, error: 'This file is not a FoundyDesk backup.' };
  if (raw.version !== 1) return { ok: false, error: 'This backup was created by an unsupported FoundyDesk version.' };

  const workspace = sanitizeWorkspace(raw.workspace);
  if (!workspace) return { ok: false, error: 'The backup does not contain a valid workspace.' };

  const assets: ExportedAsset[] = [];
  const seen = new Set<string>();
  if (Array.isArray(raw.assets)) {
    for (const item of raw.assets.slice(0, 100)) {
      if (!isRecord(item) || !isAllowedDataUrl(item.dataUrl)) continue;
      if (typeof item.id !== 'string' || !/^[a-zA-Z0-9_-]{3,80}$/.test(item.id) || seen.has(item.id)) continue;
      const mime = /^data:([^;]+);/.exec(item.dataUrl)?.[1] ?? '';
      if (!ALLOWED_ASSET_TYPES.includes(mime as (typeof ALLOWED_ASSET_TYPES)[number])) continue;
      const size = Math.floor((item.dataUrl.length - item.dataUrl.indexOf(',') - 1) * 0.75);
      if (size > MAX_WALLPAPER_ASSET_BYTES) continue;
      seen.add(item.id);
      assets.push({
        id: item.id,
        name: str(item.name, 'image', 120),
        type: mime,
        size,
        createdAt: Math.round(num(item.createdAt, Date.now())),
        dataUrl: item.dataUrl,
      });
    }
  }
  return { ok: true, data: { workspace, assets } };
}

export function createBackup(workspace: WorkspaceDoc, assets: ExportedAsset[]): WorkspaceBackup {
  return {
    format: 'foundydesk-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    workspace,
    assets,
  };
}

export function configWithDefaults(type: WidgetType, config: AnyWidgetConfig): AnyWidgetConfig {
  return { ...createWidgetConfig(type), ...(config as object) } as AnyWidgetConfig;
}
