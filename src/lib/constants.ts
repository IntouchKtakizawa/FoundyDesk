export const APP_NAME = 'FoundyDesk';
export const APP_VERSION = '1.0.0';
export const GITHUB_URL = 'https://github.com/IntouchKtakizawa/FoundyDesk';

export const GRID_COLUMNS = 12;
export const GRID_ROW_HEIGHT = 64;
export const GRID_GAP = 12;
/** Visual height of an empty page, in rows. */
export const MIN_CANVAS_ROWS = 10;

export const MIN_ELEMENT_W = 1;
export const MIN_ELEMENT_H = 1;
export const MAX_HISTORY = 60;

export const DEFAULT_ACCENT = '#FF7A00';
export const DB_NAME = 'foundydesk';
export const DB_VERSION = 1;
export const WORKSPACE_STORE = 'workspace';
export const ASSET_STORE = 'assets';
export const WORKSPACE_KEY = 'workspace';
export const AUTOSAVE_DELAY_MS = 450;

export const MAX_ICON_ASSET_BYTES = 1.5 * 1024 * 1024;
export const MAX_WALLPAPER_ASSET_BYTES = 8 * 1024 * 1024;
export const ALLOWED_ASSET_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] as const;

/** Custom event names used by the small timer bus. */
export const TIMER_EVENT = 'foundydesk:timer-command';
export const OPEN_PANEL_EVENT = 'foundydesk:open-panel';

export const FONT_STACKS: Record<string, string> = {
  Manrope: "'Manrope Variable', 'Manrope', system-ui, sans-serif",
  'JetBrains Mono': "'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, monospace",
  Georgia: "Georgia, 'Times New Roman', serif",
  'system-ui': 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
};
