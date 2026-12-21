import { useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Files, Plus, Trash2 } from 'lucide-react';
import type { IconRef } from '../../types/workspace';
import { newId } from '../../lib/id';
import { STARTER_TEMPLATES, createPageFromTemplate, type TemplateId } from '../../lib/templates';
import { addPage, deletePage, duplicatePage, movePageBy, updatePage, uniquePageName } from '../../state/mutations';
import { useWorkspace } from '../../state/WorkspaceContext';
import { useRuntime } from '../../state/RuntimeContext';
import { cx } from '../../lib/cx';
import { IconGlyph } from '../IconGlyph';
import { IconPicker } from '../editor/IconPicker';
import { Sheet } from '../ui/Sheet';
import { Button, Field, Input, Select } from '../ui/primitives';

const DEFAULT_PAGE_ICON: IconRef = { type: 'lucide', name: 'LayoutGrid' };

/** Create, rename, reorder, duplicate, and delete workspace pages. */
export function PagesPanel() {
  const { activePanel } = useRuntime();
  if (activePanel !== 'pages') return null;
  return <PagesSheet />;
}

function PagesSheet() {
  const { pages, activePage, commit, goToPage } = useWorkspace();
  const { openPanel, showToast, requestConfirm } = useRuntime();

  const [name, setName] = useState('');
  const [template, setTemplate] = useState<TemplateId>('blank');
  const [icon, setIcon] = useState<IconRef>(DEFAULT_PAGE_ICON);
  const [newIconOpen, setNewIconOpen] = useState(false);
  const [renames, setRenames] = useState<Record<string, string>>({});
  const [iconTarget, setIconTarget] = useState<string | null>(null);

  const close = () => openPanel(null);
  const iconTargetPage = iconTarget ? pages.find((page) => page.id === iconTarget) : undefined;

  const create = () => {
    const wanted = name.trim().slice(0, 40);
    const page = createPageFromTemplate(template, { name: wanted || undefined, icon });
    const finalName = wanted ? uniquePageName(pages, wanted) : undefined;
    commit((current) => addPage(current, page, true));
    showToast(`Page “${finalName ?? page.name}” created`, { tone: 'success' });
    setName('');
    setIcon(DEFAULT_PAGE_ICON);
    setTemplate('blank');
  };

  const commitRename = (pageId: string, original: string) => {
    const pending = renames[pageId];
    if (pending === undefined) return;
    const cleaned = pending.trim().slice(0, 40);
    setRenames((current) => {
      const next = { ...current };
      delete next[pageId];
      return next;
    });
    if (!cleaned || cleaned === original) return;
    const finalName = uniquePageName(
      pages.filter((page) => page.id !== pageId),
      cleaned,
    );
    commit((current) => updatePage(current, pageId, (page) => ({ ...page, name: finalName })));
  };

  const duplicate = (pageId: string) => {
    commit((current) => duplicatePage(current, pageId, newId('page'), () => newId('el')));
    showToast('Page duplicated', { tone: 'success' });
  };

  const remove = async (pageId: string, pageName: string, count: number) => {
    if (pages.length <= 1) return;
    const confirmed = await requestConfirm({
      title: `Delete “${pageName}”?`,
      message:
        count > 0
          ? `This removes the page and its ${count} element${count === 1 ? '' : 's'}. You can undo this with Ctrl/⌘+Z.`
          : 'This empty page will be removed. You can undo this with Ctrl/⌘+Z.',
      confirmLabel: 'Delete page',
      tone: 'danger',
    });
    if (!confirmed) return;
    commit((current) => deletePage(current, pageId));
    showToast(`Deleted “${pageName}”`, { tone: 'success' });
  };

  return (
    <>
      <Sheet
        open
        onClose={close}
        title="Manage pages"
        subtitle={`${pages.length} page${pages.length === 1 ? '' : 's'} in this workspace`}
        icon={<Files className="h-5 w-5" aria-hidden="true" />}
        width="xl"
        testId="panel-pages"
      >
        {/* Create */}
        <section className="rounded-xl border border-line bg-surface-3/40 p-3.5">
          <h3 className="text-sm font-semibold text-ink">New page</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
            <Field label="Page name" htmlFor="new-page-name">
              <Input
                id="new-page-name"
                value={name}
                maxLength={40}
                placeholder="e.g. Projects"
                onChange={(event) => setName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') create();
                }}
              />
            </Field>
            <Field label="Start from" htmlFor="new-page-template">
              <Select id="new-page-template" value={template} onChange={(event) => setTemplate(event.target.value as TemplateId)}>
                {STARTER_TEMPLATES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} template
                  </option>
                ))}
              </Select>
            </Field>
            <div>
              <p className="field-label">Icon</p>
              <button
                type="button"
                onClick={() => setNewIconOpen(true)}
                aria-label="Choose icon for the new page"
                className="flex h-10 w-12 items-center justify-center rounded-lg border border-line bg-surface-2 text-ink transition-colors hover:border-accent"
              >
                <IconGlyph icon={icon} className="h-5 w-5" emojiClassName="text-[20px]" />
              </button>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-xs leading-relaxed text-muted">
              {STARTER_TEMPLATES.find((item) => item.id === template)?.description}
            </p>
            <Button variant="primary" onClick={create} data-testid="create-page">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create page
            </Button>
          </div>
        </section>

        {/* List */}
        <ul className="mt-4 space-y-2">
          {pages.map((page, index) => {
            const buttons = page.elements.filter((element) => element.kind === 'button').length;
            const widgets = page.elements.length - buttons;
            const current = page.id === activePage.id;
            return (
              <li
                key={page.id}
                data-testid={`page-row-${page.id}`}
                className={cx(
                  'flex items-center gap-2 rounded-xl border p-2 transition-colors',
                  current ? 'border-accent/60 bg-[color-mix(in_srgb,var(--accent)_10%,transparent)]' : 'border-line bg-surface-3/30',
                )}
              >
                <button
                  type="button"
                  onClick={() => setIconTarget(page.id)}
                  aria-label={`Change icon for ${page.name}`}
                  title="Change icon"
                  className="flex h-10 w-10 flex-none items-center justify-center rounded-lg border border-line bg-surface-2 text-ink transition-colors hover:border-accent"
                >
                  <IconGlyph icon={page.icon} className="h-4.5 w-4.5" emojiClassName="text-[19px]" />
                </button>

                <div className="min-w-0 flex-1">
                  <label className="sr-only" htmlFor={`rename-${page.id}`}>
                    Rename {page.name}
                  </label>
                  <Input
                    id={`rename-${page.id}`}
                    value={renames[page.id] ?? page.name}
                    maxLength={40}
                    onChange={(event) => setRenames((currentMap) => ({ ...currentMap, [page.id]: event.target.value }))}
                    onBlur={() => commitRename(page.id, page.name)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        event.currentTarget.blur();
                      } else if (event.key === 'Escape') {
                        event.stopPropagation();
                        setRenames((currentMap) => {
                          const next = { ...currentMap };
                          delete next[page.id];
                          return next;
                        });
                      }
                    }}
                    className="h-9 font-semibold"
                  />
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 px-0.5 text-[11px] text-muted">
                    <span>
                      {page.elements.length === 0 ? 'Empty' : `${buttons} button${buttons === 1 ? '' : 's'} · ${widgets} widget${widgets === 1 ? '' : 's'}`}
                    </span>
                    {current ? <span className="font-semibold text-accent">Current page</span> : null}
                    {page.background ? <span>· Custom wallpaper</span> : null}
                  </p>
                </div>

                <div className="flex flex-none flex-col items-center gap-0.5 sm:flex-row">
                  {!current ? (
                    <Button variant="ghost" size="sm" onClick={() => goToPage(page.id)} aria-label={`Open ${page.name}`} title="Open page">
                      Open
                    </Button>
                  ) : null}
                  <div className="flex items-center">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      disabled={index === 0}
                      onClick={() => commit((currentDoc) => movePageBy(currentDoc, page.id, -1))}
                      aria-label={`Move ${page.name} up`}
                      title="Move up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      disabled={index === pages.length - 1}
                      onClick={() => commit((currentDoc) => movePageBy(currentDoc, page.id, 1))}
                      aria-label={`Move ${page.name} down`}
                      title="Move down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => duplicate(page.id)}
                      aria-label={`Duplicate ${page.name}`}
                      title="Duplicate page"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      disabled={pages.length <= 1}
                      onClick={() => void remove(page.id, page.name, page.elements.length)}
                      aria-label={`Delete ${page.name}`}
                      title={pages.length <= 1 ? 'A workspace needs at least one page' : 'Delete page'}
                      className="hover:bg-[color-mix(in_srgb,var(--danger)_15%,transparent)] hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 px-1 text-[11.5px] leading-relaxed text-muted">
          Tip: you can also drag pages by the handle in the sidebar to reorder them. Renaming saves when you press Enter or click away.
        </p>
      </Sheet>

      <IconPicker open={newIconOpen} value={icon} onChange={setIcon} onClose={() => setNewIconOpen(false)} />
      <IconPicker
        open={Boolean(iconTargetPage)}
        value={iconTargetPage?.icon ?? DEFAULT_PAGE_ICON}
        onChange={(next) => {
          if (iconTarget) commit((current) => updatePage(current, iconTarget, (page) => ({ ...page, icon: next })));
        }}
        onClose={() => setIconTarget(null)}
      />
    </>
  );
}
