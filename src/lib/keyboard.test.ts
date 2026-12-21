import { describe, expect, it } from 'vitest';
import {
  isEditableTarget,
  isReservedShortcut,
  matchesShortcut,
  normalizeShortcut,
  parseShortcut,
  shortcutFromEvent,
  shortcutHasRequiredModifier,
} from './keyboard';

function key(init: KeyboardEventInit & { code?: string }): KeyboardEvent {
  return new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
}

describe('parseShortcut', () => {
  it('parses modifiers and key names', () => {
    expect(parseShortcut('Mod+Shift+K')).toMatchObject({ mod: true, shift: true, key: 'K' });
    expect(parseShortcut('Ctrl+Alt+P')).toMatchObject({ ctrl: true, alt: true, key: 'P' });
    expect(parseShortcut('mod + space')).toMatchObject({ mod: true, key: 'Space' });
    expect(parseShortcut('Alt+ArrowUp')).toMatchObject({ alt: true, key: 'Arrowup' });
  });

  it('requires a non-shift modifier so plain typing is never hijacked', () => {
    expect(parseShortcut('K')).toBeNull();
    expect(parseShortcut('Shift+K')).toBeNull();
    expect(parseShortcut('Mod+')).toBeNull();
    expect(parseShortcut('Mod+K+J')).toBeNull();
    expect(shortcutHasRequiredModifier('Shift+A')).toBe(false);
    expect(shortcutHasRequiredModifier('Alt+A')).toBe(true);
  });
});

describe('matchesShortcut', () => {
  it('matches Mod against Ctrl or Cmd', () => {
    expect(matchesShortcut(key({ key: 'k', code: 'KeyK', ctrlKey: true }), 'Mod+K')).toBe(true);
    expect(matchesShortcut(key({ key: 'k', code: 'KeyK', metaKey: true }), 'Mod+K')).toBe(true);
    expect(matchesShortcut(key({ key: 'k', code: 'KeyK' }), 'Mod+K')).toBe(false);
  });

  it('is strict about extra modifiers', () => {
    expect(matchesShortcut(key({ key: 'K', code: 'KeyK', ctrlKey: true, shiftKey: true }), 'Mod+K')).toBe(false);
    expect(matchesShortcut(key({ key: 'K', code: 'KeyK', ctrlKey: true, shiftKey: true }), 'Mod+Shift+K')).toBe(true);
    expect(matchesShortcut(key({ key: 'K', code: 'KeyK', ctrlKey: true, altKey: true }), 'Mod+K')).toBe(false);
    expect(matchesShortcut(key({ key: 'k', code: 'KeyK', metaKey: true }), 'Ctrl+K')).toBe(false);
  });

  it('matches by physical key code so Shift and Alt symbols still work', () => {
    expect(matchesShortcut(key({ key: '!', code: 'Digit1', ctrlKey: true, shiftKey: true }), 'Mod+Shift+1')).toBe(true);
    expect(matchesShortcut(key({ key: 'Dead', code: 'KeyE', altKey: true }), 'Alt+E')).toBe(true);
  });

  it('ignores invalid shortcuts', () => {
    expect(matchesShortcut(key({ key: 'k', code: 'KeyK', ctrlKey: true }), 'K')).toBe(false);
    expect(matchesShortcut(key({ key: 'k', code: 'KeyK', ctrlKey: true }), '')).toBe(false);
  });
});

describe('shortcutFromEvent', () => {
  it('records Mod for Ctrl or Cmd and requires a real modifier', () => {
    expect(shortcutFromEvent(key({ key: 'j', code: 'KeyJ', ctrlKey: true }))).toBe('Mod+J');
    expect(shortcutFromEvent(key({ key: 'J', code: 'KeyJ', metaKey: true, shiftKey: true }))).toBe('Mod+Shift+J');
    expect(shortcutFromEvent(key({ key: ' ', code: 'Space', altKey: true }))).toBe('Alt+Space');
    expect(shortcutFromEvent(key({ key: 'j', code: 'KeyJ', shiftKey: true }))).toBeNull();
    expect(shortcutFromEvent(key({ key: 'Control', code: 'ControlLeft', ctrlKey: true }))).toBeNull();
  });
});

describe('reserved shortcuts', () => {
  it('protects the app-level shortcuts', () => {
    for (const shortcut of ['Mod+K', 'Mod+S', 'Mod+Shift+S', 'Mod+Z', 'Mod+Shift+Z', 'Mod+Y']) {
      expect(isReservedShortcut(shortcut)).toBe(true);
    }
    expect(isReservedShortcut('Mod+J')).toBe(false);
    expect(isReservedShortcut('Alt+Shift+Z')).toBe(false);
  });

  it('normalizes modifier order', () => {
    expect(normalizeShortcut('shift+mod+j')).toBe('Mod+Shift+J');
    expect(normalizeShortcut('cmd+alt+p')).toBe('Meta+Alt+P');
  });
});

describe('isEditableTarget', () => {
  it('detects text-entry elements', () => {
    const input = document.createElement('input');
    expect(isEditableTarget(input)).toBe(true);
    input.type = 'checkbox';
    expect(isEditableTarget(input)).toBe(false);
    expect(isEditableTarget(document.createElement('textarea'))).toBe(true);
    expect(isEditableTarget(document.createElement('select'))).toBe(true);
    expect(isEditableTarget(document.createElement('button'))).toBe(false);

    const editable = document.createElement('div');
    editable.contentEditable = 'true';
    // jsdom does not derive isContentEditable from the attribute, so stub it.
    Object.defineProperty(editable, 'isContentEditable', { value: true });
    expect(isEditableTarget(editable)).toBe(true);
    expect(isEditableTarget(null)).toBe(false);
    expect(isEditableTarget(document)).toBe(false);
  });
});
