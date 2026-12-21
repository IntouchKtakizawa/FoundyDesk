import { Check, LoaderCircle, Menu, Pencil, Plus, Redo2, Search, Undo2, CloudOff } from 'lucide-react';
import { useWorkspace } from '../../state/WorkspaceContext';
import { useRuntime } from '../../state/RuntimeContext';
import { cx } from '../../lib/cx';
import { Button, Kbd } from '../ui/primitives';
import { IconGlyph } from '../IconGlyph';

const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** Sticky top bar with the page identity, Edit Mode toggle, undo/redo, search, and add. */
export function TopBar({ onOpenNav }: { onOpenNav: () => void }) {
  const { activePage, canUndo, canRedo, undo, redo, saveStatus, saveNow } = useWorkspace();
  const { editMode, setEditMode, setCommandOpen, openPanel, selectedIds, showToast } = useRuntime();

  return (
    <header className="relative z-20 flex h-16 flex-none items-center gap-2 px-3 sm:gap-3 sm:px-5 lg:px-6">
      {/* Mobile navigation trigger */}
      <button
        type="button"
        onClick={onOpenNav}
        aria-label="Open navigation"
        className="glass flex h-10 w-10 flex-none items-center justify-center rounded-xl text-ink lg:hidden"
      >
        <Menu className="h-4.5 w-4.5" aria-hidden="true" />
      </button>

      {/* Current page */}
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-9 w-9 flex-none items-center justify-center rounded-xl border border-white/12 bg-[rgba(14,14,20,0.55)] text-white backdrop-blur-xl">
          <IconGlyph icon={activePage.icon} className="h-4.5 w-4.5" emojiClassName="text-[17px]" />
        </span>
        <div className="hidden min-w-0 sm:block">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/45">Workspace</p>
          <h1 className="truncate text-[15px] font-bold leading-tight tracking-[-0.01em] text-white">{activePage.name}</h1>
        </div>
      </div>

      <div className="flex-1" />

      {/* Edit mode toggle */}
      <button
        type="button"
        role="switch"
        aria-checked={editMode}
        aria-label="Edit mode"
        data-testid="edit-mode-toggle"
        onClick={() => setEditMode(!editMode)}
        title={editMode ? 'Turn off Edit mode (Esc clears selection)' : 'Turn on Edit mode to move, resize, and edit elements'}
        className={cx(
          'group relative flex h-10 flex-none items-center gap-2 rounded-2xl border px-2 text-[13px] font-bold transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-accent',
          editMode
            ? 'border-accent/70 bg-accent text-accent-fg shadow-[0_10px_28px_-10px_color-mix(in_srgb,var(--accent)_85%,transparent)]'
            : 'border-white/14 bg-[rgba(14,14,20,0.55)] text-white/80 backdrop-blur-xl hover:border-white/25 hover:text-white',
        )}
      >
        <span
          className={cx(
            'flex h-6 w-6 items-center justify-center rounded-lg transition-colors',
            editMode ? 'bg-black/15 text-accent-fg' : 'bg-white/10 text-white/80 group-hover:text-white',
          )}
          aria-hidden="true"
        >
          <Pencil className="h-3.5 w-3.5" />
        </span>
        <span className="hidden pr-1.5 md:inline">{editMode ? 'Editing' : 'Edit mode'}</span>
        <span
          aria-hidden="true"
          className={cx(
            'relative hidden h-5 w-9 rounded-full transition-colors md:block',
            editMode ? 'bg-black/25' : 'bg-white/15',
          )}
        >
          <span
            className={cx(
              'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200',
              editMode ? 'translate-x-[18px]' : 'translate-x-0.5',
            )}
          />
        </span>
        {editMode && selectedIds.length > 0 ? (
          <span className="ml-0.5 hidden rounded-md bg-black/20 px-1.5 py-0.5 text-[11px] font-bold tabular-nums lg:inline">
            {selectedIds.length}
          </span>
        ) : null}
      </button>

      {/* Undo / redo */}
      <div className="hidden items-center gap-0.5 rounded-2xl border border-white/12 bg-[rgba(14,14,20,0.55)] p-1 backdrop-blur-xl sm:flex">
        <button
          type="button"
          onClick={undo}
          disabled={!canUndo}
          aria-label={`Undo (${IS_MAC ? '⌘Z' : 'Ctrl+Z'})`}
          title={`Undo (${IS_MAC ? '⌘Z' : 'Ctrl+Z'})`}
          className="flex h-8 w-8 items-center justify-center rounded-xl text-white/75 transition-colors hover:bg-white/12 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
        >
          <Undo2 className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={!canRedo}
          aria-label={`Redo (${IS_MAC ? '⌘⇧Z' : 'Ctrl+Shift+Z'})`}
          title={`Redo (${IS_MAC ? '⌘⇧Z' : 'Ctrl+Shift+Z'})`}
          className="flex h-8 w-8 items-center justify-center rounded-xl text-white/75 transition-colors hover:bg-white/12 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
        >
          <Redo2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Command palette trigger */}
      <button
        type="button"
        onClick={() => setCommandOpen(true)}
        aria-label="Open command palette"
        aria-keyshortcuts={IS_MAC ? 'Meta+K' : 'Control+K'}
        data-testid="command-trigger"
        className="group hidden h-10 items-center gap-2 rounded-2xl border border-white/12 bg-[rgba(14,14,20,0.55)] px-3 text-[13px] text-white/55 backdrop-blur-xl transition-colors hover:border-white/25 hover:text-white md:flex"
      >
        <Search className="h-4 w-4" aria-hidden="true" />
        <span className="pr-6">Search or jump to…</span>
        <span className="flex items-center gap-0.5">
          <Kbd className="border-white/15 bg-white/10 text-white/70">{IS_MAC ? '⌘' : 'Ctrl'}</Kbd>
          <Kbd className="border-white/15 bg-white/10 text-white/70">K</Kbd>
        </span>
      </button>
      <button
        type="button"
        onClick={() => setCommandOpen(true)}
        aria-label="Open command palette"
        className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/12 bg-[rgba(14,14,20,0.55)] text-white/75 backdrop-blur-xl md:hidden"
      >
        <Search className="h-4.5 w-4.5" aria-hidden="true" />
      </button>

      {/* Add button */}
      <Button variant="primary" size="md" onClick={() => openPanel('add')} className="flex-none" aria-label="Add to workspace" data-testid="add-button">
        <Plus className="h-4 w-4" strokeWidth={2.6} aria-hidden="true" />
        <span className="hidden sm:inline">Add</span>
      </Button>

      {/* Save status */}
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
        className="hidden h-10 flex-none items-center gap-1.5 rounded-2xl px-2 text-[11.5px] font-semibold text-white/55 transition-colors hover:bg-white/8 hover:text-white xl:flex"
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
