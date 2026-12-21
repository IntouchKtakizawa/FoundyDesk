/** Core data model for FoundyDesk. Everything persisted in IndexedDB uses these types. */

export type ElementId = string;
export type PageId = string;
export type AssetId = string;

/* ------------------------------------------------------------------ */
/* Icons                                                               */
/* ------------------------------------------------------------------ */

export type IconRef =
  | { type: 'lucide'; name: string }
  | { type: 'emoji'; value: string }
  | { type: 'image'; assetId: AssetId }
  | { type: 'favicon'; hostname: string; fallback?: string };

/* ------------------------------------------------------------------ */
/* Backgrounds                                                         */
/* ------------------------------------------------------------------ */

export type BackgroundConfig =
  | { type: 'preset'; presetId: string; blur: number; dim: number }
  | { type: 'color'; color: string; blur: number; dim: number }
  | { type: 'gradient'; from: string; to: string; angle: number; blur: number; dim: number }
  | { type: 'image'; assetId: AssetId; blur: number; dim: number; fit: 'cover' | 'contain' };

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */

export type ButtonAction =
  | { type: 'open-url'; url: string; target: 'new' | 'self' }
  | { type: 'open-page'; pageId: PageId | null }
  | { type: 'launch-app'; appId: string }
  | { type: 'copy-text'; text: string; successMessage?: string }
  | { type: 'start-timer'; minutes: number; widgetId?: ElementId }
  | { type: 'open-panel'; panel: PanelId };

export type ButtonActionType = ButtonAction['type'];
export type PanelId =
  | 'settings'
  | 'apps'
  | 'pages'
  | 'add'
  | 'layers'
  | 'background'
  | 'help'
  | 'shortcuts';

export type ButtonShape = 'rounded' | 'pill' | 'square' | 'circle';
export type ButtonSize = 'compact' | 'cozy' | 'large';
export type ButtonFont = 'Manrope' | 'JetBrains Mono' | 'Georgia' | 'system-ui';

export type ButtonBackground =
  | { type: 'solid'; color: string }
  | { type: 'gradient'; from: string; to: string; angle: number }
  | { type: 'glass'; tint: string }
  | { type: 'image'; assetId: AssetId; overlay: number };

export interface ButtonAppearance {
  iconColor: string;
  textColor: string;
  background: ButtonBackground;
  shape: ButtonShape;
  size: ButtonSize;
  radius: number;
  font: ButtonFont;
  layout: 'stack' | 'row';
  iconScale: number;
  showLabel: boolean;
  border: boolean;
  shadow: boolean;
}

export interface ButtonAdvanced {
  shortcut: string;
  hidden: boolean;
  confirm: boolean;
  confirmMessage: string;
}

export interface ButtonConfig {
  name: string;
  description: string;
  tooltip: string;
  icon: IconRef;
  appearance: ButtonAppearance;
  action: ButtonAction;
  advanced: ButtonAdvanced;
}

/* ------------------------------------------------------------------ */
/* Widgets                                                             */
/* ------------------------------------------------------------------ */

export interface QuickLinkItem {
  id: string;
  label: string;
  url: string;
  icon: IconRef;
  color: string;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
}

export interface BookmarkGroup {
  id: string;
  name: string;
  links: BookmarkItem[];
}

export interface TodoItem {
  id: string;
  text: string;
  done: boolean;
  createdAt: number;
}

export interface WidgetConfigMap {
  clock: {
    format: '12h' | '24h';
    showSeconds: boolean;
    showDate: boolean;
    style: 'digital' | 'analog' | 'both';
  };
  date: {
    showWeekday: boolean;
    showYear: boolean;
  };
  search: {
    provider: 'google' | 'duckduckgo' | 'bing' | 'brave' | 'youtube' | 'wikipedia';
    placeholder: string;
    newTab: boolean;
  };
  notes: {
    title: string;
    text: string;
    tone: 'amber' | 'rose' | 'sky' | 'emerald' | 'violet' | 'slate';
  };
  quicklinks: {
    title: string;
    links: QuickLinkItem[];
    columns: 2 | 3 | 4;
    style: 'tiles' | 'list';
  };
  todo: {
    title: string;
    tasks: TodoItem[];
  };
  timer: {
    title: string;
    defaultMinutes: number;
  };
  bookmarks: {
    title: string;
    groups: BookmarkGroup[];
  };
  calendar: {
    title: string;
    weekStartsOn: 0 | 1;
  };
  focus: {
    headline: string;
  };
  taskSummary: {
    title: string;
  };
}

export type WidgetType = keyof WidgetConfigMap;
export type AnyWidgetConfig = WidgetConfigMap[WidgetType];

/* ------------------------------------------------------------------ */
/* Elements                                                            */
/* ------------------------------------------------------------------ */

export type ElementKind = 'button' | 'widget';

export interface BaseElement {
  id: ElementId;
  kind: ElementKind;
  /** Grid units: x/w in 12-column grid, y/h in fixed-height rows. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Higher z renders on top. */
  z: number;
  locked: boolean;
  groupId?: string | null;
}

export interface ButtonElement extends BaseElement {
  kind: 'button';
  button: ButtonConfig;
}

export type WidgetElement = {
  [K in WidgetType]: BaseElement & {
    kind: 'widget';
    widgetType: K;
    config: WidgetConfigMap[K];
  };
}[WidgetType];

export type DeskElement = ButtonElement | WidgetElement;

/* ------------------------------------------------------------------ */
/* Pages, settings, workspace                                          */
/* ------------------------------------------------------------------ */

export interface DashboardPage {
  id: PageId;
  name: string;
  icon: IconRef;
  /** null inherits the workspace wallpaper. */
  background: BackgroundConfig | null;
  elements: DeskElement[];
}

export interface WorkspaceSettings {
  accent: string;
  theme: 'dark' | 'light';
  background: BackgroundConfig;
  /** Configurable destination URLs for DevFoundy apps. Never hardcoded. */
  appUrls: Record<string, string>;
  snapToGrid: boolean;
  showGrid: boolean;
  showWidgetHeaders: boolean;
  reduceMotion: boolean;
}

export interface WorkspaceDoc {
  version: 1;
  pages: DashboardPage[];
  activePageId: PageId;
  settings: WorkspaceSettings;
  updatedAt: number;
}

export interface ExportedAsset {
  id: AssetId;
  name: string;
  type: string;
  size: number;
  createdAt: number;
  dataUrl: string;
}

export interface WorkspaceBackup {
  format: 'foundydesk-backup';
  version: 1;
  exportedAt: string;
  workspace: WorkspaceDoc;
  assets: ExportedAsset[];
}

export interface StoredAsset {
  id: AssetId;
  name: string;
  type: string;
  size: number;
  createdAt: number;
  blob: Blob;
}

/* ------------------------------------------------------------------ */
/* History                                                             */
/* ------------------------------------------------------------------ */

export interface HistoryState {
  past: WorkspaceDoc[];
  present: WorkspaceDoc;
  future: WorkspaceDoc[];
}

export type DocUpdater = (doc: WorkspaceDoc) => WorkspaceDoc;
