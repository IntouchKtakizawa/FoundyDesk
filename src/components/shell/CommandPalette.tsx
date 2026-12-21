import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  CornerDownLeft,
  Files,
  Image as ImageIcon,
  Keyboard,
  Layers,
  Pencil,
  Redo2,
  Rocket,
  Search,
  Settings,
  Undo2,
  X,
} from 'lucide-react';
import { WIDGET_CATALOG } from '../../widgets/catalog';
import { DEVFOUNDY_APPS, resolveAppUrl } from '../../lib/apps';
import { useFocusTrap } from '../../hooks/useOverlay';
import { useWorkspace } from '../../state/WorkspaceContext';
import { useRuntime } from '../../state/RuntimeContext';
import { cx } from '../../lib/cx';
import { IconGlyph } from '../IconGlyph';
import { Kbd } from '../ui/primitives';

interface PaletteItem {
  id: string;
  group: string;
  label: string;
  hint?: string;
  keywords?: string;
  icon: ReactNode;
  run: () => void;
}

const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/**
 * Command palette (Ctrl/⌘+K): fuzzy-ish search across pages, buttons, widgets,
 * quick links, bookmarks, DevFoundy apps, and workspace commands.
 */
export function CommandPalette() {
  const { commandOpen, setCommandOpen, runButton, runAction, openPanel, openWidgetConfig, editMode, setEditMode } = useRuntime();
  const { pages, activePage, doc, goToPage, undo, redo, canUndo, canRedo } = useWorkspace();

  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  // Reset the search every time the palette opens.
  useEffect(() => {
    if (commandOpen) {
      setQuery('');
      setActiveIndex(0);
    }
  }, [commandOpen]);

  const close = () => setCommandOpen(false);
  useFocusTrap('command-palette', panelRef, { active: commandOpen, onEscape: close });

  const items = useMemo<PaletteItem[]>(() => {
    const list: PaletteItem[] = [];
    const settings = doc.settings;

    // Pages
    for (const page of pages) {
      list.push({
        id: `page-${page.id}`,
        group: 'Pages',
        label: `Go to ${page.name}`,
        hint: page.id === activePage.id ? 'Current page' : undefined,
        keywords: `page open switch ${page.name}`,
        icon: <IconGlyph icon={page.icon} className="h-4 w-4" emojiClassName="text-[15px]" />,
        run: () => goToPage(page.id),
      });
    }

    // Elements on the current page
    for (const element of activePage.elements) {
      if (element.kind === 'button') {
        if (element.button.advanced.hidden) continue;
        list.push({
          id: `button-${element.id}`,
          group: `On “${activePage.name}”`,
          label: `Run ${element.button.name}`,
          hint: element.button.description || undefined,
          keywords: `button run open ${element.button.name} ${element.button.description}`,
          icon: <IconGlyph icon={element.button.icon} className="h-4 w-4" emojiClassName="text-[15px]" />,
          run: () => void runButton(element.id),
        });
      }
    }
    for (const element of activePage.elements) {
      if (element.kind !== 'widget') continue;
      const catalog = WIDGET_CATALOG[element.widgetType];
      list.push({
        id: `widget-${element.id}`,
        group: `On “${activePage.name}”`,
        label: `Configure ${catalog.name}${element.widgetType === 'notes' ? `: ${element.config.title}` : ''}`,
        keywords: `widget configure edit ${catalog.name} ${catalog.keywords}`,
        icon: <IconGlyph icon={{ type: 'lucide', name: catalog.icon }} className="h-4 w-4" />,
        run: () => openWidgetConfig(element.id),
      });
      if (element.widgetType === 'quicklinks') {
        for (const link of element.config.links) {
          const url = link.url;
          list.push({
            id: `quicklink-${element.id}-${link.id}`,
            group: 'Quick links & bookmarks',
            label: `Open ${link.label}`,
            hint: url.replace(/^https?:\/\//, '').slice(0, 40),
            keywords: `link quick link ${link.label} ${url}`,
            icon: <IconGlyph icon={link.icon} className="h-4 w-4" emojiClassName="text-[15px]" />,
            run: () => void runAction({ type: 'open-url', url, target: 'new' }),
          });
        }
      } else if (element.widgetType === 'bookmarks') {
        for (const group of element.config.groups) {
          for (const bookmark of group.links) {
            const url = bookmark.url;
            list.push({
              id: `bookmark-${element.id}-${bookmark.id}`,
              group: 'Quick links & bookmarks',
              label: `Open ${bookmark.title}`,
              hint: url.replace(/^https?:\/\//, '').slice(0, 40),
              keywords: `bookmark ${group.name} ${bookmark.title} ${url}`,
              icon: <IconGlyph icon={{ type: 'lucide', name: 'Bookmark' }} className="h-4 w-4" />,
              run: () => void runAction({ type: 'open-url', url, target: 'new' }),
            });
          }
        }
      }
    }

    // DevFoundy apps
    for (const app of DEVFOUNDY_APPS) {
      const configured = Boolean(resolveAppUrl(app.id, settings.appUrls));
      list.push({
        id: `app-${app.id}`,
        group: 'DevFoundy apps',
        label: `Launch ${app.name}`,
        hint: configured ? undefined : 'Needs URL',
        keywords: `app devfoundy launch ${app.name} ${app.tagline}`,
        icon: <IconGlyph icon={{ type: 'lucide', name: app.icon }} className="h-4 w-4" />,
        run: () => void runAction({ type: 'launch-app', appId: app.id }),
      });
    }

    // Commands
    const commands: PaletteItem[] = [
      {
        id: 'cmd-edit-mode',
        group: 'Commands',
        label: editMode ? 'Exit edit mode' : 'Turn on edit mode',
        keywords: 'edit mode customize arrange drag',
        icon: <Pencil className="h-4 w-4" aria-hidden="true" />,
        run: () => setEditMode(!editMode),
      },
      {
        id: 'cmd-add',
        group: 'Commands',
        label: 'Add a button, widget, or template page',
        keywords: 'add new create button widget template',
        icon: <Layers className="h-4 w-4" aria-hidden="true" />,
        run: () => openPanel('add'),
      },
      {
        id: 'cmd-wallpaper',
        group: 'Commands',
        label: 'Change wallpaper',
        keywords: 'background wallpaper image gradient colour',
        icon: <ImageIcon className="h-4 w-4" aria-hidden="true" />,
        run: () => openPanel('background'),
      },
      {
        id: 'cmd-pages',
        group: 'Commands',
        label: 'Manage pages',
        keywords: 'pages create rename duplicate delete',
        icon: <Files className="h-4 w-4" aria-hidden="true" />,
        run: () => openPanel('pages'),
      },
      {
        id: 'cmd-apps',
        group: 'Commands',
        label: 'Configure DevFoundy apps',
        keywords: 'apps devfoundy urls destinations',
        icon: <Rocket className="h-4 w-4" aria-hidden="true" />,
        run: () => openPanel('apps'),
      },
      {
        id: 'cmd-settings',
        group: 'Commands',
        label: 'Open settings',
        keywords: 'settings accent theme backup export import reset',
        icon: <Settings className="h-4 w-4" aria-hidden="true" />,
        run: () => openPanel('settings'),
      },
      {
        id: 'cmd-shortcuts',
        group: 'Commands',
        label: 'View keyboard shortcuts',
        keywords: 'keyboard shortcuts hotkeys keys',
        icon: <Keyboard className="h-4 w-4" aria-hidden="true" />,
        run: () => openPanel('shortcuts'),
      },
      {
        id: 'cmd-undo',
        group: 'Commands',
        label: 'Undo last change',
        hint: IS_MAC ? '⌘Z' : 'Ctrl+Z',
        keywords: 'undo revert',
        icon: <Undo2 className="h-4 w-4" aria-hidden="true" />,
        run: () => undo(),
      },
      {
        id: 'cmd-redo',
        group: 'Commands',
        label: 'Redo last change',
        hint: IS_MAC ? '⇧⌘Z' : 'Ctrl+Shift+Z',
        keywords: 'redo',
        icon: <Redo2 className="h-4 w-4" aria-hidden="true" />,
        run: () => redo(),
      },
    ];
    if (!canUndo) commands[commands.length - 2].hint = 'Nothing to undo';
    if (!canRedo) commands[commands.length - 1].hint = 'Nothing to redo';
    list.push(...commands);

    return list;
  }, [pages, activePage, doc.settings, editMode, canUndo, canRedo, goToPage, runButton, runAction, openPanel, openWidgetConfig, setEditMode]);

  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const results = useMemo(() => {
    if (tokens.length === 0) return items;
    return items.filter((item) => {
      const haystack = `${item.label} ${item.group} ${item.keywords ?? ''}`.toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    });
  }, [items, tokens]);

  const visible = results.slice(0, 60);
  const boundedIndex = visible.length === 0 ? -1 : Math.min(activeIndex, visible.length - 1);

  // Keep the highlighted row in view as the user arrows through results.
  useEffect(() => {
    if (boundedIndex < 0) return;
    const node = panelRef.current?.querySelector<HTMLElement>(`[data-palette-index="${boundedIndex}"]`);
    node?.scrollIntoView({ block: 'nearest' });
  }, [boundedIndex]);

  if (!commandOpen) return null;

  const choose = (item: PaletteItem | undefined) => {
    if (!item) return;
    // Close first so the follow-up action (panel, editor, navigation) gets clean focus.
    close();
    item.run();
  };

  const move = (direction: 1 | -1) => {
    if (visible.length === 0) return;
    setActiveIndex((current) => {
      const start = Math.min(current, visible.length - 1);
      return (start + direction + visible.length) % visible.length;
    });
  };

  let lastGroup = '';

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-start justify-center px-3 pt-[10vh] sm:px-6" role="presentation">
      <div className="absolute inset-0 bg-black/55 backdrop-blur-[3px] animate-fade-in" onClick={close} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        tabIndex={-1}
        data-testid="command-palette"
        className="glass-strong relative flex max-h-[72vh] w-full max-w-[640px] animate-scale-in flex-col overflow-hidden rounded-[24px] shadow-[0_36px_90px_-18px_rgba(0,0,0,0.75)] outline-none"
      >
        {/* Search field */}
        <div className="flex flex-none items-center gap-3 border-b border-line px-4 py-3.5 sm:px-5">
          <Search className="h-4.5 w-4.5 flex-none text-muted" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="command-results"
            aria-autocomplete="list"
            aria-label="Search pages, buttons, links, apps, and commands"
            aria-activedescendant={boundedIndex >= 0 ? `command-item-${boundedIndex}` : undefined}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                move(1);
              } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                move(-1);
              } else if (event.key === 'Home') {
                event.preventDefault();
                setActiveIndex(0);
              } else if (event.key === 'End') {
                event.preventDefault();
                setActiveIndex(Math.max(0, visible.length - 1));
              } else if (event.key === 'Enter') {
                event.preventDefault();
                choose(visible[boundedIndex]);
              }
            }}
            placeholder="Search pages, buttons, links, apps, and commands…"
            autoComplete="off"
            spellCheck={false}
            data-testid="command-input"
            className="h-7 min-w-0 flex-1 bg-transparent text-[15px] font-medium text-ink outline-none placeholder:text-muted placeholder:font-normal"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="flex h-7 w-7 flex-none items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-3 hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <Kbd className="hidden flex-none sm:inline-flex">Esc</Kbd>
          )}
        </div>

        {/* Results */}
        <div id="command-results" role="listbox" aria-label="Results" className="scroll-slim min-h-0 flex-1 overflow-y-auto p-2">
          {visible.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="text-sm font-semibold text-ink">No matches for “{query.trim()}”</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">Try a page name, a button label, a website, or “settings”.</p>
            </div>
          ) : (
            visible.map((item, index) => {
              const showGroup = item.group !== lastGroup;
              lastGroup = item.group;
              const active = index === boundedIndex;
              return (
                <div key={item.id}>
                  {showGroup ? <p className="px-3 pb-1 pt-2.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted">{item.group}</p> : null}
                  <div
                    id={`command-item-${index}`}
                    role="option"
                    aria-selected={active}
                    data-palette-index={index}
                    data-testid={`command-item-${item.id}`}
                    onMouseMove={() => {
                      if (boundedIndex !== index) setActiveIndex(index);
                    }}
                    onClick={() => choose(item)}
                    className={cx(
                      'flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors duration-100',
                      active ? 'bg-[color-mix(in_srgb,var(--accent)_18%,transparent)] text-ink' : 'text-ink/85 hover:bg-surface-3',
                    )}
                  >
                    <span
                      className={cx(
                        'flex h-8 w-8 flex-none items-center justify-center rounded-lg',
                        active ? 'bg-accent text-accent-fg' : 'bg-surface-3 text-muted',
                      )}
                    >
                      {item.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-semibold">{item.label}</span>
                      {item.hint ? <span className="block truncate text-[11.5px] text-muted">{item.hint}</span> : null}
                    </span>
                    {active ? <CornerDownLeft className="h-3.5 w-3.5 flex-none text-muted" aria-hidden="true" /> : null}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer hints */}
        <div className="flex flex-none items-center justify-between gap-3 border-t border-line px-4 py-2.5 text-[11px] text-muted sm:px-5">
          <span className="flex items-center gap-1.5">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd>
            to navigate
            <Kbd className="ml-1.5">Enter</Kbd>
            to select
            <Kbd className="ml-1.5">Esc</Kbd>
            to close
          </span>
          <span className="hidden tabular-nums sm:inline">
            {visible.length} result{visible.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
