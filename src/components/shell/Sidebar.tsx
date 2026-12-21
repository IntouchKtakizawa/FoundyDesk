import { useEffect, useRef, type ReactNode } from 'react';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ChevronRight,
  CircleHelp,
  GripVertical,
  LayoutGrid,
  Plus,
  Rocket,
  Settings,
  X,
} from 'lucide-react';
import type { DashboardPage } from '../../types/workspace';
import { useWorkspace } from '../../state/WorkspaceContext';
import { useRuntime } from '../../state/RuntimeContext';
import { reorderPages } from '../../state/mutations';
import { IconGlyph } from '../IconGlyph';
import { BrandMark } from './BrandMark';
import { cx } from '../../lib/cx';

function PageRow({ page, active, onSelect }: { page: DashboardPage; active: boolean; onSelect: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: page.id });
  const buttons = page.elements.filter((element) => element.kind === 'button').length;
  const widgets = page.elements.length - buttons;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cx('group/page relative', isDragging && 'z-10 opacity-90')}
    >
      <div
        className={cx(
          'flex items-center gap-1 rounded-xl pr-1 transition-colors duration-150',
          active ? 'bg-[color-mix(in_srgb,var(--accent)_16%,transparent)]' : 'hover:bg-surface-3',
        )}
      >
        <button
          type="button"
          onClick={onSelect}
          aria-current={active ? 'page' : undefined}
          className={cx(
            'flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13.5px] outline-none',
            active ? 'font-bold text-ink' : 'font-medium text-muted hover:text-ink',
          )}
        >
          <span
            className={cx(
              'relative flex h-7 w-7 flex-none items-center justify-center rounded-lg transition-colors',
              active ? 'bg-accent text-accent-fg' : 'bg-surface-3 text-muted group-hover/page:text-ink',
            )}
          >
            <IconGlyph icon={page.icon} className="h-4 w-4" emojiClassName="text-[15px]" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate">{page.name}</span>
            <span className={cx('block truncate text-[10.5px] font-medium', active ? 'text-ink/55' : 'text-muted/80')}>
              {page.elements.length === 0 ? 'Empty' : `${buttons} button${buttons === 1 ? '' : 's'} · ${widgets} widget${widgets === 1 ? '' : 's'}`}
            </span>
          </span>
        </button>
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Reorder ${page.name}`}
          title="Drag to reorder"
          className="flex h-8 w-6 flex-none cursor-grab touch-none items-center justify-center rounded-lg text-muted/50 opacity-100 outline-none transition-[opacity,color] hover:text-ink focus-visible:opacity-100 active:cursor-grabbing sm:opacity-0 sm:group-hover/page:opacity-100 sm:group-focus-within/page:opacity-100"
        >
          <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

/** Left navigation: brand, pages, panels, and the guest-mode account card. */
export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const { pages, activePage, goToPage, saveStatus, commit } = useWorkspace();
  const { openPanel, activePanel, editMode } = useRuntime();
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // On small screens the sidebar is an overlay drawer; close it on Escape.
  useEffect(() => {
    if (!mobileOpen) return;
    closeButtonRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseMobile();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileOpen, onCloseMobile]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    // Reordering persists immediately through the history-aware commit pipeline.
    commit((doc) => reorderPages(doc, String(active.id), String(over.id)));
  };

  const content = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 pb-4 pt-5">
        <BrandMark />
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="flex h-9 w-9 items-center justify-center rounded-xl text-muted hover:bg-surface-3 hover:text-ink lg:hidden"
        >
          <X className="h-4.5 w-4.5" aria-hidden="true" />
        </button>
      </div>

      <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        <div className="mb-2 flex items-center justify-between px-2">
          <p className="section-label">Pages</p>
          <button
            type="button"
            onClick={() => {
              openPanel('pages');
              onCloseMobile();
            }}
            className="flex h-7 items-center gap-1 rounded-lg px-2 text-[11.5px] font-semibold text-muted transition-colors hover:bg-surface-3 hover:text-ink"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New
          </button>
        </div>

        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd} modifiers={[restrictToVerticalAxis]}>
          <SortableContext items={pages.map((page) => page.id)} strategy={verticalListSortingStrategy}>
            <ul className="space-y-0.5">
              {pages.map((page) => (
                <PageRow
                  key={page.id}
                  page={page}
                  active={page.id === activePage.id}
                  onSelect={() => {
                    goToPage(page.id);
                    onCloseMobile();
                  }}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>

        <div className="my-4 h-px bg-line" />

        <p className="section-label mb-2 px-2">Workspace</p>
        <nav aria-label="Workspace panels" className="space-y-0.5">
          <SidebarButton icon={<LayoutGrid className="h-4 w-4" />} label="Add elements" onClick={() => openPanel('add')} active={activePanel === 'add'} />
          <SidebarButton icon={<Rocket className="h-4 w-4" />} label="DevFoundy Apps" onClick={() => openPanel('apps')} active={activePanel === 'apps'} />
          <SidebarButton icon={<Settings className="h-4 w-4" />} label="Settings" onClick={() => openPanel('settings')} active={activePanel === 'settings'} />
        </nav>
      </div>

      <div className="border-t border-line px-4 py-4">
        <div className="flex items-center gap-2.5 rounded-2xl border border-line bg-surface-2 px-3 py-2.5">
          <span className="flex h-8 w-8 flex-none items-center justify-center rounded-xl bg-[linear-gradient(140deg,#FF9A3D,#E05F00)] text-[13px] font-extrabold text-[#1a0d00]">
            G
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-bold text-ink">Guest workspace</p>
            <p className="truncate text-[11px] text-muted">
              {saveStatus === 'error' ? 'Autosave failed — see Settings' : saveStatus === 'saving' ? 'Saving…' : 'Saved in this browser'}
            </p>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between px-1">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-muted">
            <span className={cx('h-1.5 w-1.5 rounded-full', editMode ? 'bg-accent' : 'bg-[var(--success)]')} aria-hidden="true" />
            {editMode ? 'Edit mode on' : 'Edit mode off'}
          </span>
          <button
            type="button"
            onClick={() => openPanel('help')}
            className="flex items-center gap-1 rounded-lg px-1.5 py-1 text-[11px] font-semibold text-muted transition-colors hover:bg-surface-3 hover:text-ink"
          >
            <CircleHelp className="h-3.5 w-3.5" aria-hidden="true" />
            Help
            <ChevronRight className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop column */}
      <aside className="glass relative z-20 hidden w-[264px] flex-none rounded-none border-y-0 border-l-0 lg:block" aria-label="Workspace navigation">
        {content}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Workspace navigation">
          <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px] animate-fade-in" onClick={onCloseMobile} aria-hidden="true" />
          <aside className="glass-strong absolute inset-y-0 left-0 w-[286px] max-w-[86vw] animate-fade-in border-y-0 border-l-0 shadow-2xl">{content}</aside>
        </div>
      ) : null}
    </>
  );
}

function SidebarButton({ icon, label, onClick, active }: { icon: ReactNode; label: string; onClick: () => void; active?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        'flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13.5px] font-medium transition-colors duration-150',
        active ? 'bg-surface-3 text-ink' : 'text-muted hover:bg-surface-3 hover:text-ink',
      )}
    >
      <span className={cx('flex h-7 w-7 flex-none items-center justify-center rounded-lg', active ? 'bg-accent text-accent-fg' : 'text-muted')} aria-hidden="true">
        {icon}
      </span>
      {label}
    </button>
  );
}
