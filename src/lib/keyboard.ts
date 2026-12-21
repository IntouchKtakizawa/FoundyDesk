/** Keyboard shortcut parsing and matching for button-level hotkeys. */

export interface ParsedShortcut {
  mod: boolean;
  ctrl: boolean;
  meta: boolean;
  alt: boolean;
  shift: boolean;
  key: string;
}

const MODIFIER_KEYS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'OS', 'CapsLock']);

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const type = (target as HTMLInputElement).type;
    return !['button', 'checkbox', 'radio', 'range', 'color', 'file', 'submit', 'reset'].includes(type);
  }
  return false;
}

export function parseShortcut(input: string): ParsedShortcut | null {
  const parts = input
    .split('+')
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length < 2) return null;
  const parsed: ParsedShortcut = { mod: false, ctrl: false, meta: false, alt: false, shift: false, key: '' };
  for (const raw of parts) {
    const part = raw.toLowerCase();
    if (part === 'mod') parsed.mod = true;
    else if (part === 'ctrl' || part === 'control') parsed.ctrl = true;
    else if (part === 'meta' || part === 'cmd' || part === 'command') parsed.meta = true;
    else if (part === 'alt' || part === 'option') parsed.alt = true;
    else if (part === 'shift') parsed.shift = true;
    else if (!parsed.key) parsed.key = normalizeKeyName(raw);
    else return null;
  }
  if (!parsed.key) return null;
  // Require a non-shift modifier so shortcuts cannot hijack plain typing.
  if (!parsed.mod && !parsed.ctrl && !parsed.meta && !parsed.alt) return null;
  return parsed;
}

function normalizeKeyName(raw: string): string {
  const key = raw.trim();
  if (key === ' ' || key.toLowerCase() === 'space' || key.toLowerCase() === 'spacebar') return 'Space';
  if (key.length === 1) return key.toUpperCase();
  return key.charAt(0).toUpperCase() + key.slice(1).toLowerCase();
}

export function keyFromEvent(event: KeyboardEvent): string | null {
  if (MODIFIER_KEYS.has(event.key)) return null;
  const code = event.code || '';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code === 'Space') return 'Space';
  if (code === 'Comma') return ',';
  if (code === 'Period') return '.';
  if (code === 'Slash') return '/';
  if (code === 'Semicolon') return ';';
  if (code === 'BracketLeft') return '[';
  if (code === 'BracketRight') return ']';
  if (code === 'Minus') return '-';
  if (code === 'Equal') return '=';
  if (code === 'Backquote') return '`';
  if (code === 'Backslash') return '\\';
  const key = event.key;
  if (key.length === 1) return key.toUpperCase();
  return key;
}

/** Records a shortcut from a keydown event. Returns null for modifier-only presses. */
export function shortcutFromEvent(event: KeyboardEvent): string | null {
  const key = keyFromEvent(event);
  if (!key) return null;
  const parts: string[] = [];
  if (event.ctrlKey || event.metaKey) parts.push('Mod');
  if (event.altKey) parts.push('Alt');
  if (event.shiftKey) parts.push('Shift');
  // Require at least one non-shift modifier to avoid swallowing typed letters.
  if (!event.ctrlKey && !event.metaKey && !event.altKey) return null;
  parts.push(key);
  return parts.join('+');
}

export function matchesShortcut(event: KeyboardEvent, shortcut: string): boolean {
  const parsed = parseShortcut(shortcut);
  if (!parsed) return false;
  const key = keyFromEvent(event);
  if (!key || key.toLowerCase() !== parsed.key.toLowerCase()) return false;
  const modPressed = event.ctrlKey || event.metaKey;
  if (parsed.mod && !modPressed) return false;
  if (parsed.ctrl && !event.ctrlKey) return false;
  if (parsed.meta && !event.metaKey) return false;
  if (!parsed.mod && !parsed.ctrl && event.ctrlKey) return false;
  if (!parsed.mod && !parsed.meta && event.metaKey) return false;
  if (parsed.alt !== event.altKey) return false;
  if (parsed.shift !== event.shiftKey) return false;
  return true;
}

/** App-level shortcuts that cannot be assigned as button hotkeys. */
const RESERVED = new Set(['Mod+K', 'Mod+S', 'Mod+Shift+S', 'Mod+Z', 'Mod+Shift+Z', 'Mod+Y']);

export function normalizeShortcut(shortcut: string): string {
  const parsed = parseShortcut(shortcut);
  if (!parsed) return shortcut.trim();
  const parts: string[] = [];
  if (parsed.mod) parts.push('Mod');
  if (parsed.ctrl) parts.push('Ctrl');
  if (parsed.meta) parts.push('Meta');
  if (parsed.alt) parts.push('Alt');
  if (parsed.shift) parts.push('Shift');
  parts.push(parsed.key.length === 1 ? parsed.key.toUpperCase() : parsed.key);
  return parts.join('+');
}

export function isReservedShortcut(shortcut: string): boolean {
  return RESERVED.has(normalizeShortcut(shortcut));
}

export function shortcutHasRequiredModifier(shortcut: string): boolean {
  return parseShortcut(shortcut) !== null;
}
