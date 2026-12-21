import { ArrowDownToLine, ArrowUpToLine, ChevronDown, ChevronUp, Copy, Layers, Lock, LockOpen, Pencil, SlidersHorizontal, Trash2 } from 'lucide-react';
import type { DeskElement } from '../../types/workspace';
import { WIDGET_CATALOG } from '../../widgets/catalog';
import { restack, type RestackMode } from '../../lib/layers';
import { updatePageElements } from '../../state/mutations';
import { useWorkspace } from '../../state/WorkspaceContext';
import { useRuntime } from '../../state/RuntimeContext';
import { cx } from '../../lib/cx';
import { IconGlyph } from '../IconGlyph';
import { Sheet } from '../ui/Sheet';
import { Button, EmptyState } from '../ui/primitives';

function elementName(element: DeskElement): string {
  return element.kind === 'button' ? element.button.name : WIDGET_CATALOG[element.widgetType].name;
}

function elementIcon(element: DeskElement) {
  if (element.kind === 'button') return element.button.icon;
  return { type: 'lucide' as const, name: WIDGET_CATALOG[element.widgetType].icon };
}

const RESTACK_ACTIONS: { mode: RestackMode; label: string; icon: React.ReactNode }[] = [
  { mode: 'forward', label: 'Bring forward', icon: <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> },
  { mode: 'backward', label: 'Send backward', icon: <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" /> },
  { mode: 'front', label: 'Bring to front', icon: <ArrowUpToLine className="h-3.5 w-3.5" aria-hidden="true" /> },
  { mode: 'back', label: 'Send to back', icon: <ArrowDownToLine className="h-3.5 w-3.5" aria-hidden="true" /> },
];

/** Layer list for the current page: ordering, locking, and quick actions. */
export function LayersPanel() {
  const {
    activePanel,
    openPanel,
    selectedIds,
    selectElement,
    setEditMode,
    openEditor,
    openWidgetConfig,
    toggleLock,
    duplicateElements,
    deleteElements,
    showToast,
  } = useRuntime();
  const { activePage, commit } = useWorkspace();
  const open = activePanel === 'layers';
  const pageId = activePage.id;

  // Top-most layer first so the list matches what you see on the canvas.
  const elements = [...activePage.elements].sort((a, b) => b.z - a.z || a.id.localeCompare(b.id));
  const selectedSet = new Set(selectedIds);

  const applyRestack = (mode: RestackMode) => {
    if (selectedIds.length === 0) return;
    commit((doc) => updatePageElements(doc, pageId, (list) => restack(list, selectedIds, mode)));
    const label = RESTACK_ACTIONS.find((action) => action.mode === mode)?.label ?? 'Reordered';
    showToast(label, { tone: 'success' });
  };

  return (
    <Sheet
      open={open}
      onClose={() => openPanel(null)}
      title="Layers"
      subtitle={`${elements.length} element${elements.length === 1 ? '' : 's'} on “${activePage.name}”, top-most first`}
      icon={<Layers className="h-5 w-5" aria-hidden="true" />}
      width="lg"
      testId="panel-layers"
      footer={
        <div>
          <p className="mb-2 text-xs font-semibold text-muted">
            {selectedIds.length === 0 ? 'Select an element (or several with Shift) to change its layer order.' : `${selectedIds.length} selected · change order`}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {RESTACK_ACTIONS.map((action) => (
              <Button
                key={action.mode}
                variant="secondary"
                size="sm"
                disabled={selectedIds.length === 0}
                onClick={() => applyRestack(action.mode)}
                data-testid={`restack-${action.mode}`}
              >
                {action.icon}
                {action.label}
              </Button>
            ))}
          </div>
        </div>
      }
    >
      {elements.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-5 w-5" aria-hidden="true" />}
          title="Nothing on this page yet"
          description="Add a button or widget and it will show up here, ready to reorder or lock."
        />
      ) : (
        <ul className="space-y-1.5">
          {elements.map((element) => {
            const selected = selectedSet.has(element.id);
            const name = elementName(element);
            return (
              <li
                key={element.id}
                data-testid={`layer-row-${element.id}`}
                className={cx(
                  'flex items-center gap-1.5 rounded-2xl border p-1.5 pl-2 transition-colors',
                  selected ? 'border-accent/60 bg-[color-mix(in_srgb,var(--accent)_10%,transparent)]' : 'border-line bg-surface-3/30 hover:bg-surface-3/60',
                )}
              >
                <button
                  type="button"
                  onClick={() => {
                    setEditMode(true);
                    selectElement(element.id);
                  }}
                  aria-pressed={selected}
                  className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-1 py-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-surface-2 text-ink">
                    <IconGlyph icon={elementIcon(element)} className="h-4 w-4" emojiClassName="text-[16px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-ink">{name}</span>
                    <span className="block truncate text-[11px] text-muted">
                      {element.kind === 'button' ? 'Button' : `Widget · ${WIDGET_CATALOG[element.widgetType].name}`} · {element.w}×{element.h} · z {element.z}
                      {element.groupId ? ' · grouped' : ''}
                    </span>
                  </span>
                </button>

                {element.kind === 'button' ? (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => openEditor(element.id)}
                    aria-label={`Edit ${name}`}
                    title="Edit button"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                ) : (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => openWidgetConfig(element.id)}
                    aria-label={`Configure ${name}`}
                    title="Configure widget"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => toggleLock([element.id])}
                  aria-label={element.locked ? `Unlock ${name}` : `Lock ${name}`}
                  aria-pressed={element.locked}
                  title={element.locked ? 'Unlock' : 'Lock in place'}
                  className={cx(element.locked && 'text-accent')}
                >
                  {element.locked ? <Lock className="h-3.5 w-3.5" aria-hidden="true" /> : <LockOpen className="h-3.5 w-3.5" aria-hidden="true" />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => duplicateElements([element.id])}
                  aria-label={`Duplicate ${name}`}
                  title="Duplicate"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={element.locked}
                  onClick={() => deleteElements([element.id])}
                  aria-label={`Delete ${name}`}
                  title={element.locked ? 'Unlock first to delete' : 'Delete'}
                  className="hover:bg-[color-mix(in_srgb,var(--danger)_15%,transparent)] hover:text-danger"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </Sheet>
  );
}
