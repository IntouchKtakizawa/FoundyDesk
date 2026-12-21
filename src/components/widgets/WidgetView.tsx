import { useCallback } from 'react';
import { GripVertical, SlidersHorizontal } from 'lucide-react';
import type { AnyWidgetConfig, DeskElement, WidgetElement } from '../../types/workspace';
import { WIDGET_CATALOG } from '../../widgets/catalog';
import { useWorkspace } from '../../state/WorkspaceContext';
import { useRuntime } from '../../state/RuntimeContext';
import { cx } from '../../lib/cx';
import { ClockWidget } from './ClockWidget';
import { DateWidget } from './DateWidget';
import { SearchWidget } from './SearchWidget';
import { NotesWidget } from './NotesWidget';
import { QuickLinksWidget } from './QuickLinksWidget';
import { TodoWidget } from './TodoWidget';
import { TimerWidget } from './TimerWidget';
import { BookmarksWidget } from './BookmarksWidget';
import { CalendarWidget } from './CalendarWidget';
import { FocusWidget } from './FocusWidget';
import { TaskSummaryWidget } from './TaskSummaryWidget';

/** Widgets that rely on the shared glass card wrapper instead of drawing their own. */
const SHARED_CARD_WIDGETS = new Set(['clock', 'date']);

interface ContentProps {
  element: WidgetElement;
  editMode: boolean;
  updateConfig: (patch: Partial<AnyWidgetConfig>) => void;
}

function WidgetContent({ element, editMode, updateConfig }: ContentProps) {
  const common = { elementId: element.id, editMode };
  switch (element.widgetType) {
    case 'clock':
      return <ClockWidget {...common} config={element.config} updateConfig={(patch) => updateConfig(patch)} />;
    case 'date':
      return <DateWidget {...common} config={element.config} updateConfig={(patch) => updateConfig(patch)} />;
    case 'search':
      return <SearchWidget {...common} config={element.config} updateConfig={(patch) => updateConfig(patch)} />;
    case 'notes':
      return <NotesWidget {...common} config={element.config} updateConfig={(patch) => updateConfig(patch)} />;
    case 'quicklinks':
      return <QuickLinksWidget {...common} config={element.config} updateConfig={(patch) => updateConfig(patch)} />;
    case 'todo':
      return <TodoWidget {...common} config={element.config} updateConfig={(patch) => updateConfig(patch)} />;
    case 'timer':
      return <TimerWidget {...common} config={element.config} updateConfig={(patch) => updateConfig(patch)} />;
    case 'bookmarks':
      return <BookmarksWidget {...common} config={element.config} updateConfig={(patch) => updateConfig(patch)} />;
    case 'calendar':
      return <CalendarWidget {...common} config={element.config} updateConfig={(patch) => updateConfig(patch)} />;
    case 'focus':
      return <FocusWidget {...common} config={element.config} updateConfig={(patch) => updateConfig(patch)} />;
    case 'taskSummary':
      return <TaskSummaryWidget {...common} config={element.config} updateConfig={(patch) => updateConfig(patch)} />;
    default:
      return null;
  }
}

/**
 * Hosts a widget: applies live config updates, gives clock/date widgets a
 * shared glass card, and shows a compact configure control in edit mode.
 */
export function WidgetView({ element, editMode }: { element: WidgetElement; editMode: boolean }) {
  const { amend } = useWorkspace();
  const { openWidgetConfig } = useRuntime();
  const pageId = useWorkspace().activePage.id;
  const catalog = WIDGET_CATALOG[element.widgetType];
  const sharedCard = SHARED_CARD_WIDGETS.has(element.widgetType);

  // Widgets edit their own config frequently (typing notes, checking tasks), so
  // these use "amend": persisted immediately, but they don't flood undo history.
  const updateConfig = useCallback(
    (patch: Partial<AnyWidgetConfig>) => {
      amend((doc) => ({
        ...doc,
        pages: doc.pages.map((page) => {
          if (page.id !== pageId) return page;
          return {
            ...page,
            elements: page.elements.map((item) =>
              item.id === element.id && item.kind === 'widget'
                ? ({ ...item, config: { ...item.config, ...patch } } as DeskElement)
                : item,
            ),
          };
        }),
      }));
    },
    [amend, element.id, pageId],
  );

  return (
    <div className="relative h-full w-full" data-widget-type={element.widgetType}>
      <div
        className={cx(
          'h-full w-full overflow-hidden',
          sharedCard &&
            'fd-card',
        )}
        style={{ containerType: 'size' }}
      >
        <WidgetContent element={element} editMode={editMode} updateConfig={updateConfig} />
      </div>

      {editMode ? (
        <div className="absolute -top-2.5 right-2 z-20 flex items-center gap-0.5 rounded-md opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100 border border-line bg-[rgba(12,12,18,0.72)] p-0.5 text-ink/70 shadow-lg backdrop-blur-md">
          <span className="hidden h-6 w-5 items-center justify-center text-ink/35 sm:flex" title="Drag to move">
            <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <button
            type="button"
            data-no-drag="true"
            aria-label={`Configure ${catalog.name} widget`}
            title="Configure widget"
            onClick={(event) => {
              event.stopPropagation();
              openWidgetConfig(element.id);
            }}
            className="flex h-6 w-6 items-center justify-center rounded-md text-ink/70 transition-colors hover:bg-ink/12 hover:text-ink"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
