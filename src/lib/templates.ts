import type {
  ButtonConfig,
  DashboardPage,
  DeskElement,
  IconRef,
  QuickLinkItem,
  WidgetConfigMap,
  WidgetElement,
  WidgetType,
} from '../types/workspace';
import { createButtonElement, quickButtonConfig, type QuickButtonOptions } from './buttonDefaults';
import { newId } from './id';
import { createWidgetElement } from '../widgets/catalog';

export type TemplateId = 'home' | 'minimal' | 'student' | 'developer' | 'creator' | 'entertainment' | 'blank';

export interface StarterTemplate {
  id: TemplateId;
  name: string;
  description: string;
  icon: string;
  accent: string;
  createElements: () => DeskElement[];
}

const lucide = (name: string): IconRef => ({ type: 'lucide', name });

function widget<K extends WidgetType>(
  type: K,
  rect: { x: number; y: number; w: number; h: number },
  config: Partial<WidgetConfigMap[K]> = {},
): WidgetElement {
  return createWidgetElement(type, rect, config);
}

function button(
  rect: { x: number; y: number; w: number; h: number },
  options: QuickButtonOptions,
): DeskElement {
  return createButtonElement(rect, quickButtonConfig(options) as Partial<ButtonConfig>);
}

function link(label: string, url: string, icon: string, color: string): QuickLinkItem {
  return { id: newId('lnk'), label, url, icon: lucide(icon), color };
}

function websiteButton(
  name: string,
  url: string,
  icon: string,
  color: string,
  extra: Partial<QuickButtonOptions> = {},
): QuickButtonOptions {
  return {
    name,
    icon: lucide(icon),
    color,
    action: { type: 'open-url', url, target: 'new' },
    layout: 'row',
    ...extra,
  };
}

function withLayers(elements: DeskElement[]): DeskElement[] {
  return elements.map((element, index) => ({ ...element, z: index + 1 }));
}

function homeElements(): DeskElement[] {
  return withLayers([
    widget('clock', { x: 0, y: 0, w: 4, h: 4 }, { showDate: true, format: '24h' }),
    widget('search', { x: 4, y: 0, w: 6, h: 1 }, { provider: 'google' }),
    button(
      { x: 10, y: 0, w: 2, h: 1 },
      {
        name: 'DevFoundy Academy',
        description: 'Open DevFoundy Academy',
        icon: lucide('GraduationCap'),
        color: '#FF7A00',
        layout: 'row',
        action: { type: 'launch-app', appId: 'devfoundy-academy' },
      },
    ),
    button(
      { x: 4, y: 1, w: 2, h: 1 },
      websiteButton('YouTube', 'https://www.youtube.com/', 'Youtube', '#FF0033'),
    ),
    button(
      { x: 6, y: 1, w: 2, h: 1 },
      websiteButton('Instagram', 'https://www.instagram.com/', 'Instagram', '#C13584'),
    ),
    button(
      { x: 8, y: 1, w: 2, h: 1 },
      websiteButton('GitHub', 'https://github.com/', 'Github', '#475569'),
    ),
    button(
      { x: 10, y: 1, w: 2, h: 1 },
      websiteButton('Gmail', 'https://mail.google.com/', 'Mail', '#EA4335'),
    ),
    widget(
      'quicklinks',
      { x: 4, y: 2, w: 4, h: 2 },
      {
        title: 'Explore',
        columns: 2,
        style: 'tiles',
        links: [
          link('Notion', 'https://www.notion.so/', 'Notebook', '#64748B'),
          link('Spotify', 'https://open.spotify.com/', 'Music2', '#1DB954'),
          link('Google Drive', 'https://drive.google.com/', 'HardDrive', '#4285F4'),
          link('X', 'https://x.com/', 'Twitter', '#0F172A'),
        ],
      },
    ),
    widget('date', { x: 8, y: 2, w: 2, h: 2 }, { showWeekday: true, showYear: true }),
    widget('timer', { x: 10, y: 2, w: 2, h: 2 }, { title: 'Focus timer', defaultMinutes: 25 }),
    widget(
      'todo',
      { x: 0, y: 4, w: 4, h: 4 },
      {
        title: 'Make it yours',
        tasks: [
          { id: newId('task'), text: 'Add a favourite website', done: false, createdAt: Date.now() },
          { id: newId('task'), text: 'Try Edit mode and drag a tile', done: false, createdAt: Date.now() },
          { id: newId('task'), text: 'Pick a wallpaper for this page', done: false, createdAt: Date.now() },
        ],
      },
    ),
    widget(
      'notes',
      { x: 4, y: 4, w: 4, h: 4 },
      {
        title: 'Quick notes',
        tone: 'amber',
        text: 'Welcome to FoundyDesk.\n\nRight-click any button to edit it. Toggle Edit mode to move, resize, and organise everything.\n\nYour changes save automatically.',
      },
    ),
    widget(
      'bookmarks',
      { x: 8, y: 4, w: 4, h: 4 },
      {
        title: 'Bookmarks',
        groups: [
          {
            id: newId('grp'),
            name: 'Build',
            links: [
              { id: newId('bmk'), title: 'FoundyDesk on GitHub', url: 'https://github.com/IntouchKtakizawa/FoundyDesk' },
              { id: newId('bmk'), title: 'MDN Web Docs', url: 'https://developer.mozilla.org/' },
            ],
          },
          {
            id: newId('grp'),
            name: 'Learn',
            links: [
              { id: newId('bmk'), title: 'freeCodeCamp', url: 'https://www.freecodecamp.org/' },
              { id: newId('bmk'), title: 'DevDocs', url: 'https://devdocs.io/' },
            ],
          },
        ],
      },
    ),
  ]);
}

function studentElements(): DeskElement[] {
  return withLayers([
    widget('clock', { x: 0, y: 0, w: 4, h: 3 }, { format: '24h', showDate: true }),
    widget('calendar', { x: 0, y: 3, w: 4, h: 4 }, { weekStartsOn: 1 }),
    widget(
      'todo',
      { x: 0, y: 7, w: 4, h: 4 },
      {
        title: 'Study plan',
        tasks: [
          { id: newId('task'), text: 'Review this week’s notes', done: false, createdAt: Date.now() },
          { id: newId('task'), text: 'Finish one practice paper', done: false, createdAt: Date.now() },
        ],
      },
    ),
    widget('search', { x: 4, y: 0, w: 8, h: 1 }, { provider: 'duckduckgo' }),
    button(
      { x: 4, y: 1, w: 2, h: 1 },
      websiteButton('Classroom', 'https://classroom.google.com/', 'School', '#0F9D58'),
    ),
    button(
      { x: 6, y: 1, w: 2, h: 1 },
      {
        name: 'DevFoundy Academy',
        icon: lucide('GraduationCap'),
        color: '#FF7A00',
        layout: 'row',
        action: { type: 'launch-app', appId: 'devfoundy-academy' },
      },
    ),
    button(
      { x: 8, y: 1, w: 2, h: 1 },
      websiteButton('Google Drive', 'https://drive.google.com/', 'HardDrive', '#4285F4'),
    ),
    button(
      { x: 10, y: 1, w: 2, h: 1 },
      websiteButton('Google Docs', 'https://docs.google.com/', 'FileText', '#2563EB'),
    ),
    widget(
      'quicklinks',
      { x: 4, y: 2, w: 8, h: 4 },
      {
        title: 'Revision tools',
        columns: 3,
        style: 'tiles',
        links: [
          link('Khan Academy', 'https://www.khanacademy.org/', 'BookOpen', '#14B8A6'),
          link('Quizlet', 'https://quizlet.com/', 'Layers3', '#4255FF'),
          link('Desmos', 'https://www.desmos.com/calculator', 'Calculator', '#7C3AED'),
          link('Wolfram Alpha', 'https://www.wolframalpha.com/', 'Activity', '#D97706'),
          link('BBC Bitesize', 'https://www.bbc.co.uk/bitesize', 'Newspaper', '#E11D48'),
          link('Wikipedia', 'https://www.wikipedia.org/', 'Globe', '#475569'),
        ],
      },
    ),
    widget(
      'notes',
      { x: 4, y: 6, w: 8, h: 3 },
      {
        title: 'Revision notes',
        tone: 'sky',
        text: 'Use this space for key formulas, essay plans, or anything you want to remember before the next lesson.',
      },
    ),
  ]);
}

function developerElements(): DeskElement[] {
  return withLayers([
    widget('clock', { x: 0, y: 0, w: 3, h: 3 }, { format: '24h', showDate: true }),
    widget('search', { x: 3, y: 0, w: 6, h: 1 }, { provider: 'duckduckgo' }),
    button(
      { x: 9, y: 0, w: 3, h: 1 },
      {
        name: 'Open FoundyOS',
        icon: lucide('Monitor'),
        color: '#06B6D4',
        layout: 'row',
        action: { type: 'launch-app', appId: 'foundyos' },
      },
    ),
    button(
      { x: 3, y: 1, w: 2, h: 1 },
      websiteButton('GitHub', 'https://github.com/', 'Github', '#475569'),
    ),
    button(
      { x: 5, y: 1, w: 2, h: 1 },
      websiteButton('MDN', 'https://developer.mozilla.org/', 'BookOpen', '#3B82F6'),
    ),
    button(
      { x: 7, y: 1, w: 2, h: 1 },
      websiteButton('Stack Overflow', 'https://stackoverflow.com/', 'Layers3', '#F48024'),
    ),
    button(
      { x: 9, y: 1, w: 3, h: 1 },
      websiteButton('DevDocs', 'https://devdocs.io/', 'FileCode2', '#0EA5E9'),
    ),
    widget(
      'notes',
      { x: 0, y: 3, w: 4, h: 4 },
      {
        title: 'Snippets & ideas',
        tone: 'emerald',
        text: 'Capture commands, API ideas, and small wins here. They save as you type.',
      },
    ),
    widget(
      'quicklinks',
      { x: 3, y: 2, w: 9, h: 3 },
      {
        title: 'Developer stack',
        columns: 3,
        style: 'tiles',
        links: [
          link('GitHub', 'https://github.com/', 'Github', '#475569'),
          link('MDN', 'https://developer.mozilla.org/', 'BookOpen', '#3B82F6'),
          link('Stack Overflow', 'https://stackoverflow.com/', 'Layers3', '#F48024'),
          link('DevDocs', 'https://devdocs.io/', 'FileCode2', '#0EA5E9'),
          link('npm', 'https://www.npmjs.com/', 'Package', '#CB3837'),
          link('Vite', 'https://vite.dev/', 'Zap', '#646CFF'),
          link('React', 'https://react.dev/', 'Component', '#0EA5E9'),
          link('Tailwind CSS', 'https://tailwindcss.com/', 'Palette', '#06B6D4'),
          link('TypeScript', 'https://www.typescriptlang.org/docs/', 'Braces', '#3178C6'),
        ],
      },
    ),
    widget('taskSummary', { x: 4, y: 5, w: 4, h: 3 }, { title: 'Sprint overview' }),
    widget('timer', { x: 8, y: 5, w: 4, h: 3 }, { title: 'Deep work timer', defaultMinutes: 50 }),
  ]);
}

function creatorElements(): DeskElement[] {
  return withLayers([
    widget('clock', { x: 0, y: 0, w: 4, h: 3 }, { format: '12h', showDate: true }),
    widget('timer', { x: 0, y: 3, w: 4, h: 3 }, { title: 'Creative sprint', defaultMinutes: 45 }),
    widget(
      'notes',
      { x: 0, y: 6, w: 4, h: 4 },
      { title: 'Content ideas', tone: 'rose', text: 'Drop hooks, titles, and half-formed ideas here before they disappear.' },
    ),
    widget('search', { x: 4, y: 0, w: 5, h: 1 }, { provider: 'google' }),
    button(
      { x: 9, y: 0, w: 3, h: 1 },
      {
        name: 'StageWrite Studio',
        icon: lucide('Clapperboard'),
        color: '#F43F5E',
        layout: 'row',
        action: { type: 'launch-app', appId: 'stagewrite-studio' },
      },
    ),
    button(
      { x: 4, y: 1, w: 2, h: 1 },
      websiteButton('Figma', 'https://www.figma.com/', 'Figma', '#A259FF'),
    ),
    button(
      { x: 6, y: 1, w: 2, h: 1 },
      websiteButton('Dribbble', 'https://dribbble.com/', 'Dribbble', '#EA4C89'),
    ),
    button(
      { x: 8, y: 1, w: 2, h: 1 },
      websiteButton('YouTube Studio', 'https://studio.youtube.com/', 'Youtube', '#FF0033'),
    ),
    button(
      { x: 10, y: 1, w: 2, h: 1 },
      websiteButton('Canva', 'https://www.canva.com/', 'Paintbrush', '#00C4CC'),
    ),
    widget(
      'quicklinks',
      { x: 4, y: 2, w: 8, h: 3 },
      {
        title: 'Creative library',
        columns: 3,
        style: 'tiles',
        links: [
          link('Unsplash', 'https://unsplash.com/', 'Camera', '#334155'),
          link('Pexels', 'https://www.pexels.com/', 'Image', '#059669'),
          link('Coolors', 'https://coolors.co/', 'Palette', '#6366F1'),
          link('Google Fonts', 'https://fonts.google.com/', 'Type', '#EA4335'),
          link('LottieFiles', 'https://lottiefiles.com/', 'Sparkles', '#00C4CC'),
          link('Pixabay', 'https://pixabay.com/', 'Aperture', '#2EC66D'),
        ],
      },
    ),
    widget(
      'notes',
      { x: 4, y: 5, w: 4, h: 4 },
      { title: 'Hooks & scripts', tone: 'violet', text: 'Start with the audience’s problem, then make the promise impossible to ignore.' },
    ),
    widget(
      'bookmarks',
      { x: 8, y: 5, w: 4, h: 4 },
      {
        title: 'Media & inspiration',
        groups: [
          {
            id: newId('grp'),
            name: 'Watch',
            links: [
              { id: newId('bmk'), title: 'YouTube Studio', url: 'https://studio.youtube.com/' },
              { id: newId('bmk'), title: 'Vimeo', url: 'https://vimeo.com/watch' },
            ],
          },
          {
            id: newId('grp'),
            name: 'Read',
            links: [
              { id: newId('bmk'), title: 'It’s Nice That', url: 'https://www.itsnicethat.com/' },
              { id: newId('bmk'), title: 'Creative Boom', url: 'https://www.creativeboom.com/' },
            ],
          },
        ],
      },
    ),
  ]);
}

function entertainmentElements(): DeskElement[] {
  return withLayers([
    widget('clock', { x: 0, y: 0, w: 4, h: 3 }, { format: '12h', showDate: true }),
    widget('notes', { x: 0, y: 3, w: 4, h: 4 }, { title: 'Watchlist', tone: 'violet', text: '' }),
    widget('search', { x: 4, y: 0, w: 8, h: 1 }, { provider: 'google' }),
    button(
      { x: 4, y: 1, w: 2, h: 1 },
      websiteButton('YouTube', 'https://www.youtube.com/', 'Youtube', '#FF0033'),
    ),
    button(
      { x: 6, y: 1, w: 2, h: 1 },
      websiteButton('Instagram', 'https://www.instagram.com/', 'Instagram', '#C13584'),
    ),
    button(
      { x: 8, y: 1, w: 2, h: 1 },
      websiteButton('Twitch', 'https://www.twitch.tv/', 'Twitch', '#9146FF'),
    ),
    button(
      { x: 10, y: 1, w: 2, h: 1 },
      websiteButton('X', 'https://x.com/', 'Twitter', '#0F172A'),
    ),
    widget(
      'quicklinks',
      { x: 4, y: 2, w: 8, h: 4 },
      {
        title: 'Stream & play',
        columns: 3,
        style: 'tiles',
        links: [
          link('Spotify', 'https://open.spotify.com/', 'Music2', '#1DB954'),
          link('Netflix', 'https://www.netflix.com/', 'Clapperboard', '#E50914'),
          link('Chess.com', 'https://www.chess.com/', 'Trophy', '#81B64C'),
          link('Lichess', 'https://lichess.org/', 'Target', '#475569'),
          link('IMDb', 'https://www.imdb.com/', 'Film', '#F5C518'),
          link('SoundCloud', 'https://soundcloud.com/', 'Headphones', '#FF5500'),
        ],
      },
    ),
  ]);
}

function minimalElements(): DeskElement[] {
  return withLayers([
    widget('clock', { x: 4, y: 1, w: 4, h: 4 }, { format: '24h', showDate: true }),
    widget('search', { x: 3, y: 5, w: 6, h: 1 }, { provider: 'duckduckgo', placeholder: 'Search DuckDuckGo…' }),
    widget(
      'quicklinks',
      { x: 3, y: 6, w: 6, h: 2 },
      {
        title: 'Favourites',
        columns: 4,
        style: 'tiles',
        links: [
          link('YouTube', 'https://www.youtube.com/', 'Youtube', '#FF0033'),
          link('GitHub', 'https://github.com/', 'Github', '#475569'),
          link('Gmail', 'https://mail.google.com/', 'Mail', '#EA4335'),
          link('Instagram', 'https://www.instagram.com/', 'Instagram', '#C13584'),
        ],
      },
    ),
  ]);
}

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    id: 'home',
    name: 'Home',
    description: 'Clock, search, favourite shortcuts, to-dos, notes, and bookmarks.',
    icon: 'Home',
    accent: '#FF7A00',
    createElements: homeElements,
  },
  {
    id: 'minimal',
    name: 'Minimal',
    description: 'Just a clock, search, and four favourite links.',
    icon: 'Sparkles',
    accent: '#94A3B8',
    createElements: minimalElements,
  },
  {
    id: 'student',
    name: 'Student',
    description: 'Calendar, study tasks, revision tools, and a notes space.',
    icon: 'GraduationCap',
    accent: '#38BDF8',
    createElements: studentElements,
  },
  {
    id: 'developer',
    name: 'Developer',
    description: 'GitHub, documentation, snippets, and a deep work timer.',
    icon: 'Code2',
    accent: '#22C55E',
    createElements: developerElements,
  },
  {
    id: 'creator',
    name: 'Creator',
    description: 'Creative tools, content notes, bookmarks, and sprint timers.',
    icon: 'Palette',
    accent: '#EC4899',
    createElements: creatorElements,
  },
  {
    id: 'entertainment',
    name: 'Entertainment',
    description: 'Video, music, games, and a watchlist.',
    icon: 'Gamepad2',
    accent: '#A855F7',
    createElements: entertainmentElements,
  },
  {
    id: 'blank',
    name: 'Blank',
    description: 'A completely empty canvas, ready for your ideas.',
    icon: 'LayoutGrid',
    accent: '#64748B',
    createElements: () => [],
  },
];

export function getTemplate(id: TemplateId): StarterTemplate {
  return STARTER_TEMPLATES.find((template) => template.id === id) ?? STARTER_TEMPLATES[0];
}

export function createPageFromTemplate(
  id: TemplateId,
  overrides: { name?: string; icon?: IconRef; background?: DashboardPage['background'] } = {},
): DashboardPage {
  const template = getTemplate(id);
  return {
    id: newId('page'),
    name: overrides.name ?? template.name,
    icon: overrides.icon ?? lucide(template.icon),
    background: overrides.background ?? null,
    elements: template.createElements(),
  };
}

export function defaultBackground() {
  return { type: 'preset' as const, presetId: 'ember-dusk', blur: 0, dim: 18 };
}

export function createDefaultWorkspace(): DashboardPage[] {
  return [
    createPageFromTemplate('home', { name: 'Home', icon: lucide('Home') }),
    createPageFromTemplate('student', { name: 'School', icon: lucide('GraduationCap') }),
    createPageFromTemplate('developer', { name: 'Development', icon: lucide('Code2') }),
    createPageFromTemplate('entertainment', { name: 'Entertainment', icon: lucide('Gamepad2') }),
  ];
}
