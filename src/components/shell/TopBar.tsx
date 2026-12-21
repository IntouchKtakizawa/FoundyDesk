import { Check, CloudOff, LoaderCircle, Menu, PanelLeft, Pencil, Plus, Redo2, Search, Undo2 } from 'lucide-react';
import { useWorkspace } from '../../state/WorkspaceContext';
import { useRuntime } from '../../state/RuntimeContext';
import { cx } from '../../lib/cx';
import { Button, Kbd } from '../ui/primitives';
import { IconGlyph } from '../IconGlyph';

const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

interface TopBarProps {
  onOpenNav: () => void;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
}

const ICON_BTN =
  'flex h-8 w-8 flex-none items-center justify-center rounded-md text-muted transition-colors hover:bg-ink/[0.07] hover:text-ink disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent';

/** Compact top bar: page identity, search trigger, undo/redo, edit toggle and Add. */
export function TopBar({ onOpenNav, sidebarCollapsed, onToggleSidebar }: TopBarProps) {
  const { activePage, canUndo, canRedo, undo, redo, saveStatus, saveNow } = useWorkspace();
  const { editMode, setEditMode, setCommandOpen, openPanel, selectedIds, showToast } = useRuntime();
  const mod = IS_MAC ? '⌘' : 'Ctrl';

  return (
    <header className="relative z-20 flex h-12 flex-none items-center gap-1.5 border-b border-line px-3 sm:px-4">
      {/* Navigation: sheet on small screens, collapse toggle on desktop */}
      <button type="button" onClick={onOpenNav} aria-label="Open navigation" className={cx(ICON_BTN, 'lg:hidden')}>
        <Menu className="h-4 w-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onToggleSidebar}
        aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-pressed={sidebarCollapsed}
        title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        className={cx(ICON_BTN, 'hidden lg:flex')}
      >
        <PanelLeft className="h-4 w-4" aria-hidden="true" />
      </button>

      <div className="flex min-w-0 items-center gap-2 pl-1">
        <IconGlyph icon={activePage.icon} className="h-4 w-4 flex-none text-muted" emojiClassName="text-[15px]" />
        <h1 className="truncate text-[13px] font-medium text-ink">{activePage.name}</h1>
      </div>

      <div className="flex-1" />

      {/* Command palette trigger */}
      <button
        type="button"
        onClick={() => setCommandOpen(true)}
        aria-label="Open command palette"
        aria-keyshortcuts={IS_MAC ? 'Meta+K' : 'Control+K'}
        data-testid="command-trigger"
        className="group hidden h-8 w-64 items-center gap-2 rounded-md border border-line bg-ink/[0.03] px-2.5 text-[13px] text-muted transition-colors hover:border-line-strong hover:text-ink md:flex"
      >
        <Search className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="flex-1 text-left">Search or jump to…</span>
        <span className="flex items-center gap-0.5">
          <Kbd>{mod}</Kbd>
          <Kbd>K</Kbd>
        </span>
      </button>
      <button type="button" onClick={() => setCommandOpen(true)} aria-label="Open command palette" className={cx(ICON_BTN, 'md:hidden')}>
        <Search className="h-4 w-4" aria-hidden="true" />
      </button>

      <div className="mx-1 hidden h-4 w-px bg-line-strong sm:block" aria-hidden="true" />

      <button
        type="button"
        onClick={undo}
        disabled={!canUndo}
        aria-label={`Undo (${IS_MAC ? '⌘Z' : 'Ctrl+Z'})`}
        title={`Undo (${IS_MAC ? '⌘Z' : 'Ctrl+Z'})`}
        className={cx(ICON_BTN, 'hidden sm:flex')}
      >
        <Undo2 className="h-4 w-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={redo}
        disabled={!canRedo}
        aria-label={`Redo (${IS_MAC ? '⌘⇧Z' : 'Ctrl+Shift+Z'})`}
        title={`Redo (${IS_MAC ? '⌘⇧Z' : 'Ctrl+Shift+Z'})`}
        className={cx(ICON_BTN, 'hidden sm:flex')}
      >
        <Redo2 className="h-4 w-4" aria-hidden="true" />
      </button>

      {/* Edit mode toggle */}
      <button
        type="button"
        role="switch"
        aria-checked={editMode}
        aria-label="Edit mode"
        data-testid="edit-mode-toggle"
        onClick={() => setEditMode(!editMode)}
        title={editMode ? 'Finish editing (Esc clears selection)' : 'Edit layout: move, resize and edit elements'}
        className={cx(
          'flex h-8 flex-none items-center gap-1.5 rounded-md border px-2.5 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent',
          editMode
            ? 'border-accent/50 bg-accent/12 text-accent'
            : 'border-line text-ink-2 hover:border-line-strong hover:bg-ink/[0.05] hover:text-ink',
        )}
      >
        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden md:inline">{editMode ? 'Editing' : 'Edit'}</span>
        {editMode && selectedIds.length > 0 ? (
          <span className="rounded bg-accent/20 px-1.5 text-[11px] font-semibold tabular-nums">{selectedIds.length}</span>
        ) : null}
      </button>

      <Button variant="primary" size="md" onClick={() => openPanel('add')} className="flex-none" aria-label="Add to workspace" data-testid="add-button">
        <Plus className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
        <span className="hidden sm:inline">Add</span>
      </Button>

      {/* Save status: a quiet indicator, not a control that competes for attention */}
      <button
        type="button"
        onClick={() => {
          void saveNow().then((ok) =>
            showToast(ok ? 'Workspace saved' : 'Could not save. Browser storage may be full or unavailable.', {
              tone: ok ? 'success' : 'error',
            }),
          );
        }}
        title="Changes save automatically. Click to save now."
        aria-live="polite"
        data-testid="save-status"
        className="hidden h-8 flex-none items-center gap-1.5 rounded-md px-2 text-[11.5px] text-muted transition-colors hover:bg-ink/[0.06] hover:text-ink xl:flex"
      >
        {saveStatus === 'saving' ? (
          <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        ) : saveStatus === 'error' ? (
          <CloudOff className="h-3.5 w-3.5 text-danger" aria-hidden="true" />
        ) : (
          <Check className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
        )}
        {saveStatus === 'saving' ? 'Saving…' : saveStatus === 'error' ? 'Not saved' : 'All changes saved'}
      </button>
    </header>
  );
}
