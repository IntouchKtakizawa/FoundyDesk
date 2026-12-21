import type {
  ButtonAdvanced,
  ButtonAppearance,
  ButtonBackground,
  ButtonConfig,
  ButtonElement,
  IconRef,
} from '../types/workspace';
import { gradientForColor, normalizeHex } from './color';
import { newId } from './id';

export function createDefaultButtonConfig(): ButtonConfig {
  return {
    name: 'New button',
    description: '',
    tooltip: '',
    icon: { type: 'lucide', name: 'Rocket' },
    appearance: {
      iconColor: '#FFFFFF',
      textColor: '#FFFFFF',
      background: { type: 'gradient', from: '#FF9A3D', to: '#E05F00', angle: 135 },
      shape: 'rounded',
      size: 'cozy',
      radius: 20,
      font: 'Manrope',
      layout: 'stack',
      iconScale: 1,
      showLabel: true,
      border: true,
      shadow: true,
    },
    action: { type: 'open-url', url: 'https://example.com', target: 'new' },
    advanced: {
      shortcut: '',
      hidden: false,
      confirm: false,
      confirmMessage: 'Open this destination?',
    },
  };
}

export function createButtonElement(
  rect: { x: number; y: number; w: number; h: number },
  config: Partial<ButtonConfig> = {},
  base: { z?: number; locked?: boolean; groupId?: string | null } = {},
): ButtonElement {
  const defaults = createDefaultButtonConfig();
  const merged: ButtonConfig = {
    ...defaults,
    ...config,
    appearance: { ...defaults.appearance, ...(config.appearance ?? {}) },
    advanced: { ...defaults.advanced, ...(config.advanced ?? {}) },
    action: config.action ?? defaults.action,
  };
  return {
    id: newId('btn'),
    kind: 'button',
    x: rect.x,
    y: rect.y,
    w: rect.w,
    h: rect.h,
    z: base.z ?? 1,
    locked: base.locked ?? false,
    groupId: base.groupId ?? null,
    button: merged,
  };
}

export interface QuickButtonOptions {
  name: string;
  description?: string;
  icon: IconRef;
  color: string;
  action: ButtonConfig['action'];
  layout?: 'stack' | 'row';
  shape?: ButtonAppearance['shape'];
  shortcut?: string;
}

/** Compact helper for templates and "add button" presets. */
export function quickButtonConfig(options: QuickButtonOptions): Partial<ButtonConfig> {
  const color = normalizeHex(options.color);
  const gradient = gradientForColor(color);
  const background: ButtonBackground =
    options.layout === 'row'
      ? { type: 'gradient', from: gradient.from, to: gradient.to, angle: 135 }
      : { type: 'glass', tint: color };
  const appearance: Partial<ButtonAppearance> = {
    iconColor: options.layout === 'row' ? '#FFFFFF' : '#FFFFFF',
    textColor: '#FFFFFF',
    background,
    shape: options.shape ?? (options.layout === 'row' ? 'pill' : 'rounded'),
    size: options.layout === 'row' ? 'cozy' : 'cozy',
    layout: options.layout ?? 'stack',
    radius: 20,
    iconScale: 1,
  };
  const advanced: Partial<ButtonAdvanced> = {
    shortcut: options.shortcut ?? '',
  };
  return {
    name: options.name,
    description: options.description ?? '',
    tooltip: options.description ?? options.name,
    icon: options.icon,
    appearance: { ...createDefaultButtonConfig().appearance, ...appearance },
    action: options.action,
    advanced: { ...createDefaultButtonConfig().advanced, ...advanced },
  };
}

export const BUTTON_PRESETS: Array<{
  id: string;
  label: string;
  config: Partial<ButtonConfig>;
  size: { w: number; h: number };
}> = [
  {
    id: 'website',
    label: 'Website shortcut',
    size: { w: 2, h: 1 },
    config: {
      name: 'Website',
      description: 'Open a website in a new tab',
      icon: { type: 'lucide', name: 'Globe' },
      appearance: {
        ...createDefaultButtonConfig().appearance,
        background: { type: 'gradient', from: '#FF9A3D', to: '#E05F00', angle: 135 },
        layout: 'row',
        shape: 'rounded',
      },
      action: { type: 'open-url', url: 'https://example.com', target: 'new' },
    },
  },
  {
    id: 'tile',
    label: 'App tile',
    size: { w: 2, h: 2 },
    config: {
      name: 'App tile',
      description: 'A large, colourful shortcut tile',
      icon: { type: 'lucide', name: 'Sparkles' },
      appearance: {
        ...createDefaultButtonConfig().appearance,
        background: { type: 'gradient', from: '#8B5CF6', to: '#4C1D95', angle: 140 },
        layout: 'stack',
      },
      action: { type: 'open-url', url: 'https://example.com', target: 'new' },
    },
  },
  {
    id: 'copy',
    label: 'Copy text',
    size: { w: 2, h: 1 },
    config: {
      name: 'Copy snippet',
      description: 'Copy useful text to the clipboard',
      icon: { type: 'lucide', name: 'ClipboardList' },
      appearance: {
        ...createDefaultButtonConfig().appearance,
        background: { type: 'glass', tint: '#14B8A6' },
        layout: 'row',
      },
      action: { type: 'copy-text', text: 'Hello from FoundyDesk!', successMessage: 'Copied to clipboard' },
    },
  },
  {
    id: 'timer',
    label: 'Focus timer',
    size: { w: 2, h: 2 },
    config: {
      name: 'Start focus',
      description: 'Launch a 25 minute focus timer',
      icon: { type: 'lucide', name: 'Timer' },
      appearance: {
        ...createDefaultButtonConfig().appearance,
        background: { type: 'gradient', from: '#34D399', to: '#047857', angle: 140 },
        layout: 'stack',
      },
      action: { type: 'start-timer', minutes: 25 },
    },
  },
  {
    id: 'app',
    label: 'DevFoundy app',
    size: { w: 2, h: 2 },
    config: {
      name: 'FoundyTask',
      description: 'Launch a DevFoundy application',
      icon: { type: 'lucide', name: 'ListTodo' },
      appearance: {
        ...createDefaultButtonConfig().appearance,
        background: { type: 'gradient', from: '#60A5FA', to: '#1D4ED8', angle: 140 },
        layout: 'stack',
      },
      action: { type: 'launch-app', appId: 'foundytask' },
    },
  },
];
