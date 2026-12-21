import type { WidgetConfigMap, WidgetElement, WidgetType } from '../types/workspace';
import { newId } from '../lib/id';

export interface WidgetCatalogItem<K extends WidgetType = WidgetType> {
  type: K;
  name: string;
  description: string;
  icon: string;
  defaultSize: { w: number; h: number };
  minSize: { w: number; h: number };
  keywords: string;
  createConfig: () => WidgetConfigMap[K];
}

function defineWidget<K extends WidgetType>(item: WidgetCatalogItem<K>): WidgetCatalogItem<K> {
  return item;
}

export const WIDGET_CATALOG: { [K in WidgetType]: WidgetCatalogItem<K> } = {
  clock: defineWidget({
    type: 'clock',
    name: 'Clock',
    description: 'Digital or analogue clock with the current date.',
    icon: 'Clock',
    defaultSize: { w: 4, h: 4 },
    minSize: { w: 2, h: 2 },
    keywords: 'time watch analog digital',
    createConfig: () => ({ format: '24h', showSeconds: false, showDate: true, style: 'digital' }),
  }),
  date: defineWidget({
    type: 'date',
    name: 'Date',
    description: 'Today at a glance — weekday, day, month, and year.',
    icon: 'CalendarDays',
    defaultSize: { w: 2, h: 2 },
    minSize: { w: 2, h: 2 },
    keywords: 'today day calendar',
    createConfig: () => ({ showWeekday: true, showYear: true }),
  }),
  search: defineWidget({
    type: 'search',
    name: 'Search',
    description: 'Search the web with your favourite provider.',
    icon: 'Search',
    defaultSize: { w: 6, h: 1 },
    minSize: { w: 3, h: 1 },
    keywords: 'google web query find',
    createConfig: () => ({ provider: 'google', placeholder: 'Search the web…', newTab: true }),
  }),
  notes: defineWidget({
    type: 'notes',
    name: 'Notes',
    description: 'A colourful sticky note that edits in place.',
    icon: 'StickyNote',
    defaultSize: { w: 4, h: 4 },
    minSize: { w: 2, h: 2 },
    keywords: 'sticky memo notepad write',
    createConfig: () => ({ title: 'Quick notes', text: '', tone: 'amber' }),
  }),
  quicklinks: defineWidget({
    type: 'quicklinks',
    name: 'Quick Links',
    description: 'A tidy grid of your favourite website shortcuts.',
    icon: 'Link2',
    defaultSize: { w: 4, h: 3 },
    minSize: { w: 2, h: 2 },
    keywords: 'shortcuts favourites bookmarks links websites',
    createConfig: () => ({ title: 'Quick links', links: [], columns: 2, style: 'tiles' }),
  }),
  todo: defineWidget({
    type: 'todo',
    name: 'To-Do',
    description: 'A simple, satisfying task list with real progress.',
    icon: 'ListTodo',
    defaultSize: { w: 4, h: 4 },
    minSize: { w: 2, h: 3 },
    keywords: 'tasks checklist productivity',
    createConfig: () => ({ title: 'Today', tasks: [] }),
  }),
  timer: defineWidget({
    type: 'timer',
    name: 'Timer',
    description: 'Countdown timer with start, pause, and reset.',
    icon: 'Timer',
    defaultSize: { w: 2, h: 3 },
    minSize: { w: 2, h: 2 },
    keywords: 'countdown focus pomodoro stopwatch',
    createConfig: () => ({ title: 'Focus timer', defaultMinutes: 25 }),
  }),
  bookmarks: defineWidget({
    type: 'bookmarks',
    name: 'Bookmarks',
    description: 'Saved links organised into named groups.',
    icon: 'Bookmark',
    defaultSize: { w: 4, h: 4 },
    minSize: { w: 2, h: 3 },
    keywords: 'links groups saved resources',
    createConfig: () => ({ title: 'Bookmarks', groups: [] }),
  }),
  calendar: defineWidget({
    type: 'calendar',
    name: 'Calendar',
    description: 'A real monthly calendar with today highlighted.',
    icon: 'CalendarDays',
    defaultSize: { w: 4, h: 4 },
    minSize: { w: 3, h: 4 },
    keywords: 'month dates schedule',
    createConfig: () => ({ title: 'Calendar', weekStartsOn: 1 }),
  }),
  focus: defineWidget({
    type: 'focus',
    name: 'Focus',
    description: 'Quick launch into FoundyFocus for a deep work session.',
    icon: 'Timer',
    defaultSize: { w: 4, h: 3 },
    minSize: { w: 2, h: 2 },
    keywords: 'foundyfocus pomodoro productivity deep work',
    createConfig: () => ({ headline: 'Make room for deep work.' }),
  }),
  taskSummary: defineWidget({
    type: 'taskSummary',
    name: 'Task Summary',
    description: 'Live summary of your local to-do lists, with a FoundyTask launch link.',
    icon: 'ClipboardList',
    defaultSize: { w: 4, h: 3 },
    minSize: { w: 2, h: 2 },
    keywords: 'foundytask tasks progress overview',
    createConfig: () => ({ title: 'Task summary' }),
  }),
};

export const WIDGET_TYPES = Object.keys(WIDGET_CATALOG) as WidgetType[];

export function isWidgetType(value: unknown): value is WidgetType {
  return typeof value === 'string' && value in WIDGET_CATALOG;
}

export function createWidgetConfig<K extends WidgetType>(type: K): WidgetConfigMap[K] {
  return WIDGET_CATALOG[type].createConfig();
}

export function createWidgetElement<K extends WidgetType>(
  type: K,
  rect: { x: number; y: number; w: number; h: number },
  config: Partial<WidgetConfigMap[K]> = {},
  base: { z?: number; locked?: boolean; groupId?: string | null } = {},
): WidgetElement {
  const catalog = WIDGET_CATALOG[type];
  const element = {
    id: newId('wdg'),
    kind: 'widget' as const,
    widgetType: type,
    x: rect.x,
    y: rect.y,
    w: Math.max(rect.w, catalog.minSize.w),
    h: Math.max(rect.h, catalog.minSize.h),
    z: base.z ?? 1,
    locked: base.locked ?? false,
    groupId: base.groupId ?? null,
    config: { ...catalog.createConfig(), ...config },
  };
  return element as unknown as WidgetElement;
}
