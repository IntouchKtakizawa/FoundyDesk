import type { ButtonAction, ButtonActionType, DashboardPage, PanelId } from '../types/workspace';
import { DEVFOUNDY_APPS, getApp, resolveAppUrl } from './apps';
import { sanitizeUrl } from './url';

export interface ActionDefinition<T extends ButtonAction = ButtonAction> {
  type: T['type'];
  label: string;
  description: string;
  icon: string;
  createDefault: () => T;
}

export const ACTION_DEFINITIONS: { [K in ButtonActionType]: ActionDefinition<Extract<ButtonAction, { type: K }>> } = {
  'open-url': {
    type: 'open-url',
    label: 'Open website',
    description: 'Open any http(s) link in a new or the current tab.',
    icon: 'Globe',
    createDefault: () => ({ type: 'open-url', url: 'https://example.com', target: 'new' }),
  },
  'open-page': {
    type: 'open-page',
    label: 'Open FoundyDesk page',
    description: 'Jump to another page in this workspace.',
    icon: 'FolderOpen',
    createDefault: () => ({ type: 'open-page', pageId: null }),
  },
  'launch-app': {
    type: 'launch-app',
    label: 'Launch DevFoundy app',
    description: 'Open a registered DevFoundy application at its configured URL.',
    icon: 'Rocket',
    createDefault: () => ({ type: 'launch-app', appId: DEVFOUNDY_APPS[0].id }),
  },
  'copy-text': {
    type: 'copy-text',
    label: 'Copy text',
    description: 'Copy predefined text to the clipboard.',
    icon: 'ClipboardList',
    createDefault: () => ({ type: 'copy-text', text: '', successMessage: 'Copied to clipboard' }),
  },
  'start-timer': {
    type: 'start-timer',
    label: 'Start a timer',
    description: 'Start the Timer widget on this page (adds one if needed).',
    icon: 'Timer',
    createDefault: () => ({ type: 'start-timer', minutes: 25 }),
  },
  'open-panel': {
    type: 'open-panel',
    label: 'Open dashboard panel',
    description: 'Open a built-in FoundyDesk panel such as Settings or Apps.',
    icon: 'Layers',
    createDefault: () => ({ type: 'open-panel', panel: 'settings' }),
  },
};

export const ACTION_TYPES = Object.keys(ACTION_DEFINITIONS) as ButtonActionType[];

export const PANEL_LABELS: Record<PanelId, string> = {
  settings: 'Settings',
  apps: 'DevFoundy Apps',
  pages: 'Manage pages',
  add: 'Add to workspace',
  layers: 'Layers',
  background: 'Wallpaper',
  help: 'Help & browser tips',
  shortcuts: 'Keyboard shortcuts',
};

export const PANEL_OPTIONS: PanelId[] = ['settings', 'apps', 'pages', 'add', 'layers', 'background', 'help', 'shortcuts'];

export function createActionOfType(type: ButtonActionType): ButtonAction {
  return ACTION_DEFINITIONS[type].createDefault();
}

export function describeAction(
  action: ButtonAction,
  pages: DashboardPage[] = [],
  appUrls: Record<string, string> = {},
): string {
  switch (action.type) {
    case 'open-url': {
      const safe = sanitizeUrl(action.url);
      if (!safe) return 'Invalid website URL';
      const parsed = new URL(safe);
      const path = parsed.pathname === '/' ? '' : parsed.pathname;
      return `${action.target === 'new' ? 'Open in new tab' : 'Open in this tab'} · ${parsed.hostname}${path}`;
    }
    case 'open-page': {
      const page = pages.find((item) => item.id === action.pageId);
      return page ? `Go to page · ${page.name}` : 'Choose a page';
    }
    case 'launch-app': {
      const app = getApp(action.appId);
      if (!app) return 'Choose a DevFoundy app';
      const configured = resolveAppUrl(action.appId, appUrls);
      return configured ? `Launch ${app.name}` : `Launch ${app.name} · URL needed`;
    }
    case 'copy-text': {
      const preview = action.text.trim().replace(/\s+/g, ' ');
      if (!preview) return 'Copy text · nothing entered yet';
      return `Copy “${preview.length > 28 ? `${preview.slice(0, 28)}…` : preview}”`;
    }
    case 'start-timer':
      return `Start timer · ${action.minutes} min`;
    case 'open-panel':
      return `Open panel · ${PANEL_LABELS[action.panel]}`;
    default:
      return 'Action';
  }
}

export interface ActionRuntime {
  pages: DashboardPage[];
  appUrls: Record<string, string>;
  openPage: (pageId: string) => void;
  openPanel: (panel: PanelId) => void;
  startTimer: (minutes: number, widgetId?: string) => string;
}

export type ActionOutcome = { ok: true; message?: string } | { ok: false; message: string };

/** Helper so tests can spy on navigation in a jsdom environment. */
export function openSafeUrl(url: string, target: 'new' | 'self'): boolean {
  const safe = sanitizeUrl(url);
  if (!safe) return false;
  if (target === 'self') {
    window.location.assign(safe);
    return true;
  }
  // Triggered synchronously from a click/keydown handler so browsers treat it as user-initiated.
  window.open(safe, '_blank', 'noopener,noreferrer');
  return true;
}

async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Permission denied or insecure context: try the legacy fallback below.
    }
  }
  if (typeof document === 'undefined') return false;
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  textarea.style.pointerEvents = 'none';
  document.body.appendChild(textarea);
  textarea.select();
  try {
    const ok = document.execCommand('copy');
    return ok;
  } catch {
    return false;
  } finally {
    document.body.removeChild(textarea);
  }
}

/**
 * Execute one typed action. No user-supplied code is ever evaluated, injected,
 * or used as a URL scheme. Call from the originating user gesture.
 */
export async function executeAction(action: ButtonAction, runtime: ActionRuntime): Promise<ActionOutcome> {
  switch (action.type) {
    case 'open-url': {
      const safe = sanitizeUrl(action.url);
      if (!safe) return { ok: false, message: 'That website address isn’t valid. Use an http:// or https:// link.' };
      openSafeUrl(safe, action.target);
      return { ok: true };
    }
    case 'open-page': {
      const page = runtime.pages.find((item) => item.id === action.pageId);
      if (!page) return { ok: false, message: 'That page no longer exists. Edit the button to pick another page.' };
      runtime.openPage(page.id);
      return { ok: true, message: `Opened ${page.name}` };
    }
    case 'launch-app': {
      const app = getApp(action.appId);
      if (!app) return { ok: false, message: 'That DevFoundy app isn’t registered.' };
      const url = resolveAppUrl(action.appId, runtime.appUrls);
      if (!url) {
        runtime.openPanel('apps');
        return {
          ok: false,
          message: `${app.name} needs a destination URL. Add it in DevFoundy Apps, then try again.`,
        };
      }
      openSafeUrl(url, 'new');
      return { ok: true, message: `Opening ${app.name}…` };
    }
    case 'copy-text': {
      if (!action.text) return { ok: false, message: 'There is no text to copy yet. Edit the button first.' };
      const copied = await copyText(action.text);
      return copied
        ? { ok: true, message: action.successMessage || 'Copied to clipboard' }
        : { ok: false, message: 'Your browser blocked clipboard access. Select and copy the text manually.' };
    }
    case 'start-timer': {
      const message = runtime.startTimer(action.minutes, action.widgetId);
      return { ok: true, message };
    }
    case 'open-panel': {
      runtime.openPanel(action.panel);
      return { ok: true };
    }
    default:
      return { ok: false, message: 'Unsupported action.' };
  }
}
