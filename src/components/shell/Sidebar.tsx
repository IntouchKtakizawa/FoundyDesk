import { useEffect, useRef, type ReactNode } from 'react';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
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

function PageRow({ page, active, collapsed, onSelect }: { page: DashboardPage; active: boolean; collapsed: boolean; onSelect: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: page.id });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cx('group/page relative', isDragging && 'z-10 opacity-90')}
    >
      <div
        className={cx(
          'relative flex items-center rounded-md transition-colors duration-150',
          active ? 'bg-ink/[0.08]' : 'hover:bg-ink/[0.05]',
        )}
      >
        {active && !collapsed ? <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-accent" aria-hidden="true" /> : null}
        <button
          type="button"
          onClick={onSelect}
          aria-current={active ? 'page' : undefined}
          title={collapsed ? page.name : undefined}
          className={cx(
            'flex h-8 min-w-0 flex-1 items-center gap-2.5 rounded-md text-left text-[13px] outline-none',
            collapsed ? 'justify-center px-0' : 'px-2.5',
            active ? 'font-medium text-ink' : 'text-ink-2 hover:text-ink',
          )}
        >
          <IconGlyph icon={page.icon} className={cx('h-4 w-4 flex-none', active ? 'text-ink' : 'text-muted group-hover/page:text-ink')} emojiClassName="text-[15px]" />
          {collapsed ? <span className="sr-only">{page.name}</span> : <span className="min-w-0 flex-1 truncate">{page.name}</span>}
        </button>
        {!collapsed ? (
          <button
            type="button"
            {...attributes}
            {...listeners}
            aria-label={`Reorder ${page.name}`}
            title="Drag to reorder"
            className="flex h-8 w-6 flex-none cursor-grab touch-none items-center justify-center rounded-md text-muted/50 outline-none transition-[opacity,color] hover:text-ink focus-visible:opacity-100 active:cursor-grabbing sm:opacity-0 sm:group-hover/page:opacity-100 sm:group-focus-within/page:opacity-100"
          >
            <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </li>
  );
}

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
  collapsed: boolean;
}

/** Left navigation: brand, pages, panels, and the guest-mode account card. */
export function Sidebar({ mobileOpen, onCloseMobile, collapsed: collapsedProp }: SidebarProps) {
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

  const renderContent = (collapsed: boolean) => (
    <div className="flex h-full flex-col">
      <div className={cx('flex h-12 flex-none items-center', collapsed ? 'justify-center px-2' : 'justify-between px-4')}>
        <BrandMark compact={collapsed} />
        <button
          ref={collapsed ? undefined : closeButtonRef}
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-ink/[0.07] hover:text-ink lg:hidden"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className={cx('scroll-slim min-h-0 flex-1 overflow-y-auto pb-3 pt-1', collapsed ? 'px-2' : 'px-2.5')}>
        {!collapsed ? (
          <div className="mb-1 flex items-center justify-between px-2.5">
            <p className="section-label">Pages</p>
            <button
              type="button"
              onClick={() => {
                openPanel('pages');
                onCloseMobile();
              }}
              aria-label="New page"
              title="New page"
              className="flex h-6 w-6 items-center justify-center rounded-md text-muted transition-colors hover:bg-ink/[0.07] hover:text-ink"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd} modifiers={[restrictToVerticalAxis]}>
          <SortableContext items={pages.map((page) => page.id)} strategy={verticalListSortingStrategy}>
            <ul className="space-y-0.5">
              {pages.map((page) => (
                <PageRow
                  key={page.id}
                  page={page}
                  collapsed={collapsed}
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

        <div className="my-3 h-px bg-line" />

        <nav aria-label="Workspace panels" className="space-y-0.5">
          <SidebarButton collapsed={collapsed} icon={<LayoutGrid className="h-4 w-4" />} label="Add elements" onClick={() => openPanel('add')} active={activePanel === 'add'} />
          <SidebarButton collapsed={collapsed} icon={<Rocket className="h-4 w-4" />} label="DevFoundy Apps" onClick={() => openPanel('apps')} active={activePanel === 'apps'} />
          <SidebarButton collapsed={collapsed} icon={<Settings className="h-4 w-4" />} label="Settings" onClick={() => openPanel('settings')} active={activePanel === 'settings'} />
        </nav>
      </div>

      <div className={cx('flex-none border-t border-line py-2', collapsed ? 'px-2' : 'px-2.5')}>
        <SidebarButton collapsed={collapsed} icon={<CircleHelp className="h-4 w-4" />} label="Help" onClick={() => openPanel('help')} active={activePanel === 'help'} />
        {!collapsed ? (
          <p className="mt-1 flex items-center gap-1.5 px-2.5 py-1 text-[11px] text-muted" aria-live="polite">
            <span
              className={cx('h-1.5 w-1.5 rounded-full', saveStatus === 'error' ? 'bg-danger' : editMode ? 'bg-accent' : 'bg-[var(--success)]')}
              aria-hidden="true"
            />
            {saveStatus === 'error' ? 'Autosave failed. See Settings' : saveStatus === 'saving' ? 'Saving…' : editMode ? 'Editing · saved in this browser' : 'Saved in this browser'}
          </p>
        ) : null}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop column */}
      <aside
        className={cx(
          'relative z-20 hidden flex-none border-r border-line bg-card transition-[width] duration-200 lg:block',
          collapsedProp ? 'w-[52px]' : 'w-[220px]',
        )}
        aria-label="Workspace navigation"
      >
        {renderContent(collapsedProp)}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Workspace navigation">
          <div className="absolute inset-0 bg-black/50 animate-fade-in" onClick={onCloseMobile} aria-hidden="true" />
          <aside className="absolute inset-y-0 left-0 w-[264px] max-w-[86vw] animate-fade-in border-r border-line bg-card shadow-2xl">{renderContent(false)}</aside>
        </div>
      ) : null}
    </>
  );
}

function SidebarButton({ icon, label, onClick, active, collapsed }: { icon: ReactNode; label: string; onClick: () => void; active?: boolean; collapsed?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title={collapsed ? label : undefined}
      className={cx(
        'flex h-8 w-full items-center rounded-md text-left text-[13px] transition-colors duration-150',
        collapsed ? 'justify-center' : 'gap-2.5 px-2.5',
        active ? 'bg-ink/[0.08] font-medium text-ink' : 'text-ink-2 hover:bg-ink/[0.05] hover:text-ink',
      )}
    >
      <span className={cx('flex h-4 w-4 flex-none items-center justify-center', active ? 'text-ink' : 'text-muted')} aria-hidden="true">
        {icon}
      </span>
      {collapsed ? <span className="sr-only">{label}</span> : label}
    </button>
  );
}
