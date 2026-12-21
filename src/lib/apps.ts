import { sanitizeUrl } from './url';

export interface DevFoundyApp {
  id: string;
  name: string;
  tagline: string;
  icon: string;
  /** Tailwind-friendly gradient stops. */
  from: string;
  to: string;
  /** Build-time optional default. Left empty in source so no deployment is assumed. */
  envUrl?: string;
  docsHint: string;
}

/**
 * Central, extensible registry of DevFoundy applications. Add new entries here
 * and they automatically appear in the button editor, apps panel, and command
 * palette. Destinations come from workspace settings or build-time env vars.
 */
export const DEVFOUNDY_APPS: DevFoundyApp[] = [
  {
    id: 'foundytask',
    name: 'FoundyTask',
    tagline: 'Plan, organise, and finish your tasks.',
    icon: 'ListTodo',
    from: '#3B82F6',
    to: '#1D4ED8',
    envUrl: import.meta.env.VITE_FOUNDYTASK_URL,
    docsHint: 'Paste the deployed FoundyTask URL in Apps settings.',
  },
  {
    id: 'foundyfocus',
    name: 'FoundyFocus',
    tagline: 'Focused work sessions and timers.',
    icon: 'Timer',
    from: '#22C55E',
    to: '#047857',
    envUrl: import.meta.env.VITE_FOUNDYFOCUS_URL,
    docsHint: 'Paste the deployed FoundyFocus URL in Apps settings.',
  },
  {
    id: 'foundyflow',
    name: 'FoundyFlow',
    tagline: 'Visual workflows and connected thinking.',
    icon: 'Workflow',
    from: '#A855F7',
    to: '#6D28D9',
    envUrl: import.meta.env.VITE_FOUNDYFLOW_URL,
    docsHint: 'Paste the deployed FoundyFlow URL in Apps settings.',
  },
  {
    id: 'foundycanvas',
    name: 'FoundyCanvas',
    tagline: 'A flexible canvas for ideas and visuals.',
    icon: 'Shapes',
    from: '#EC4899',
    to: '#BE185D',
    envUrl: import.meta.env.VITE_FOUNDYCANVAS_URL,
    docsHint: 'Paste the deployed FoundyCanvas URL in Apps settings.',
  },
  {
    id: 'devfoundy-academy',
    name: 'DevFoundy Academy',
    tagline: 'Courses, revision, and learning paths.',
    icon: 'GraduationCap',
    from: '#FF9A3D',
    to: '#E05F00',
    envUrl: import.meta.env.VITE_DEVFOUNDY_ACADEMY_URL,
    docsHint: 'Paste the deployed DevFoundy Academy URL in Apps settings.',
  },
  {
    id: 'stagewrite-studio',
    name: 'StageWrite Studio',
    tagline: 'Write, stage, and shape stories.',
    icon: 'Clapperboard',
    from: '#F43F5E',
    to: '#9F1239',
    envUrl: import.meta.env.VITE_STAGEWRITE_STUDIO_URL,
    docsHint: 'Paste the deployed StageWrite Studio URL in Apps settings.',
  },
  {
    id: 'foundyos',
    name: 'FoundyOS',
    tagline: 'The connected DevFoundy workspace.',
    icon: 'Monitor',
    from: '#06B6D4',
    to: '#0E7490',
    envUrl: import.meta.env.VITE_FOUNDYOS_URL,
    docsHint: 'Paste the deployed FoundyOS URL in Apps settings.',
  },
];

export function getApp(appId: string): DevFoundyApp | undefined {
  return DEVFOUNDY_APPS.find((app) => app.id === appId);
}

/** Resolution order: user-configured URL, then build-time env, then app registry. */
export function resolveAppUrl(appId: string, appUrls: Record<string, string>): string | null {
  const app = getApp(appId);
  if (!app) return null;
  const configured = appUrls[appId];
  if (configured && configured.trim()) return sanitizeUrl(configured);
  if (app.envUrl) return sanitizeUrl(app.envUrl);
  return null;
}
