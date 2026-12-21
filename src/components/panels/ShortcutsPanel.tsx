import { Keyboard } from 'lucide-react';
import { useWorkspace } from '../../state/WorkspaceContext';
import { useRuntime } from '../../state/RuntimeContext';
import { Kbd } from '../ui/primitives';
import { Sheet } from '../ui/Sheet';

const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

interface ShortcutRow {
  keys: string[];
  label: string;
  group: 'General' | 'Edit mode';
}

function keysFor(keys: string[]): string[] {
  return keys.map((key) => {
    if (key === 'Mod') return IS_MAC ? '⌘' : 'Ctrl';
    if (key === 'Alt') return IS_MAC ? '⌥' : 'Alt';
    if (key === 'Shift') return IS_MAC ? '⇧' : 'Shift';
    return key;
  });
}

const APP_SHORTCUTS: ShortcutRow[] = [
  { keys: ['Mod', 'K'], label: 'Open the command palette', group: 'General' },
  { keys: ['Mod', 'S'], label: 'Save the workspace right now', group: 'General' },
  { keys: ['Esc'], label: 'Close a panel, menu, or dialog — or clear the selection', group: 'General' },
  { keys: ['Mod', 'Z'], label: 'Undo', group: 'Edit mode' },
  { keys: ['Mod', 'Shift', 'Z'], label: 'Redo (Ctrl+Y also works)', group: 'Edit mode' },
  { keys: ['Mod', 'A'], label: 'Select every unlocked element on the page', group: 'Edit mode' },
  { keys: ['Mod', 'D'], label: 'Duplicate the selection', group: 'Edit mode' },
  { keys: ['Mod', 'C'], label: 'Copy the selection', group: 'Edit mode' },
  { keys: ['Mod', 'V'], label: 'Paste copied elements', group: 'Edit mode' },
  { keys: ['Delete'], label: 'Delete the selected elements (locked ones are kept)', group: 'Edit mode' },
  { keys: ['Arrows'], label: 'Nudge a selected, focused element by one cell', group: 'Edit mode' },
  { keys: ['Shift', '+ click'], label: 'Add or remove an element from the selection', group: 'Edit mode' },
  { keys: ['Enter'], label: 'On a focused element: open its editor or settings', group: 'Edit mode' },
];

function displayShortcut(shortcut: string): string[] {
  return shortcut
    .split('+')
    .map((part) => part.trim())
    .filter(Boolean)
    .flatMap((part) => {
      const lower = part.toLowerCase();
      if (lower === 'mod') return [IS_MAC ? '⌘' : 'Ctrl'];
      if (lower === 'ctrl' || lower === 'control') return ['Ctrl'];
      if (lower === 'meta' || lower === 'cmd' || lower === 'command') return [IS_MAC ? '⌘' : 'Meta'];
      if (lower === 'alt' || lower === 'option') return [IS_MAC ? '⌥' : 'Alt'];
      if (lower === 'shift') return [IS_MAC ? '⇧' : 'Shift'];
      return [part];
    });
}

function Row({ row }: { row: ShortcutRow }) {
  return (
    <li className="flex items-center justify-between gap-4 py-2">
      <span className="text-[13px] text-ink">{row.label}</span>
      <span className="flex flex-none items-center gap-1">
        {keysFor(row.keys).map((key, index) =>
          key === '+ click' ? (
            <span key={index} className="text-[11px] font-semibold text-muted">
              {key}
            </span>
          ) : (
            <Kbd key={index}>{key}</Kbd>
          ),
        )}
      </span>
    </li>
  );
}

/** Reference sheet for app shortcuts and the hotkeys assigned to buttons. */
export function ShortcutsPanel() {
  const { activePanel, openPanel } = useRuntime();
  const { activePage } = useWorkspace();

  const hotkeyButtons = activePage.elements.filter(
    (element) => element.kind === 'button' && element.button.advanced.shortcut && !element.button.advanced.hidden,
  );

  return (
    <Sheet
      open={activePanel === 'shortcuts'}
      onClose={() => openPanel(null)}
      title="Keyboard shortcuts"
      subtitle="Work at the speed of thought. Shortcuts never fire while you’re typing."
      icon={<Keyboard className="h-5 w-5" aria-hidden="true" />}
      width="lg"
      testId="panel-shortcuts"
    >
      <div className="space-y-5">
        {(['General', 'Edit mode'] as const).map((group) => (
          <div key={group}>
            <p className="section-label mb-1">{group}</p>
            <ul className="divide-y divide-line rounded-2xl border border-line bg-surface-3/40 px-4 py-1">
              {APP_SHORTCUTS.filter((row) => row.group === group).map((row) => (
                <Row key={row.label} row={row} />
              ))}
            </ul>
          </div>
        ))}

        <div>
          <p className="section-label mb-1">Button hotkeys on “{activePage.name}”</p>
          {hotkeyButtons.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-line-strong px-4 py-5 text-center text-[13px] leading-relaxed text-muted">
              No buttons on this page have a hotkey yet. Open a button in the editor, go to <span className="font-semibold text-ink">Advanced</span>, and
              record a shortcut such as <Kbd>Mod</Kbd> + <Kbd>Shift</Kbd> + <Kbd>1</Kbd>.
            </p>
          ) : (
            <ul className="divide-y divide-line rounded-2xl border border-line bg-surface-3/40 px-4 py-1">
              {hotkeyButtons.map((element) =>
                element.kind === 'button' ? (
                  <li key={element.id} className="flex items-center justify-between gap-4 py-2">
                    <span className="truncate text-[13px] text-ink">{element.button.name}</span>
                    <span className="flex flex-none items-center gap-1">
                      {displayShortcut(element.button.advanced.shortcut).map((key, index) => (
                        <Kbd key={index}>{key}</Kbd>
                      ))}
                    </span>
                  </li>
                ) : null,
              )}
            </ul>
          )}
          <p className="mt-2 px-1 text-[11.5px] leading-relaxed text-muted">
            Button hotkeys need a modifier key (Ctrl, ⌘, or Alt) so they never get in the way of typing. App shortcuts like Ctrl/⌘+K can’t be reassigned.
          </p>
        </div>
      </div>
    </Sheet>
  );
}
