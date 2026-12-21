import { useEffect, useMemo, useState } from 'react';
import { GripVertical, Link2, Plus, Save, Trash2 } from 'lucide-react';
import type {
  AnyWidgetConfig,
  BookmarkGroup,
  DeskElement,
  QuickLinkItem,
  WidgetConfigMap,
  WidgetElement,
  WidgetType,
} from '../../types/workspace';
import { WIDGET_CATALOG } from '../../widgets/catalog';
import { COLOR_SWATCHES, normalizeHex } from '../../lib/color';
import { newId } from '../../lib/id';
import { SEARCH_PROVIDERS, sanitizeUrl } from '../../lib/url';
import { sanitizeWidgetConfig } from '../../lib/validation';
import { useWorkspace } from '../../state/WorkspaceContext';
import { useRuntime } from '../../state/RuntimeContext';
import { updateElement } from '../../state/mutations';
import { cx } from '../../lib/cx';
import { IconGlyph } from '../IconGlyph';
import { Sheet } from '../ui/Sheet';
import { Button, EmptyState, Field, Input, Segmented, Select, Switch } from '../ui/primitives';
import { IconPicker } from './IconPicker';

const NOTE_TONES: { value: WidgetConfigMap['notes']['tone']; label: string; color: string }[] = [
  { value: 'amber', label: 'Amber', color: '#F59E0B' },
  { value: 'rose', label: 'Rose', color: '#F43F5E' },
  { value: 'sky', label: 'Sky', color: '#0EA5E9' },
  { value: 'emerald', label: 'Emerald', color: '#10B981' },
  { value: 'violet', label: 'Violet', color: '#8B5CF6' },
  { value: 'slate', label: 'Slate', color: '#64748B' },
];

const SEARCH_PROVIDER_KEYS = Object.keys(SEARCH_PROVIDERS) as Array<WidgetConfigMap['search']['provider']>;

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

type WidgetOf<K extends WidgetType> = Extract<WidgetElement, { widgetType: K }>;

/**
 * Configuration sheet for a single widget. The draft is edited locally and
 * committed on Save (undoable), matching the button editor's behaviour.
 */
export function WidgetConfigEditor() {
  const { configuringElementId, openWidgetConfig, showToast } = useRuntime();
  const { doc, commit } = useWorkspace();

  const source = useMemo(() => {
    if (!configuringElementId) return null;
    for (const page of doc.pages) {
      const found = page.elements.find((element) => element.id === configuringElementId);
      if (found && found.kind === 'widget') return { pageId: page.id, element: found as WidgetElement };
    }
    return null;
  }, [doc.pages, configuringElementId]);

  const [draft, setDraft] = useState<AnyWidgetConfig | null>(null);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [pickerIndex, setPickerIndex] = useState<number | null>(null);

  useEffect(() => {
    if (source && source.element.id !== loadedId) {
      setDraft(clone(source.element.config) as AnyWidgetConfig);
      setLoadedId(source.element.id);
      setError('');
      setPickerIndex(null);
    }
    if (!source && loadedId !== null) {
      setDraft(null);
      setLoadedId(null);
    }
  }, [source, loadedId]);

  if (!source || !draft) return null;

  const { element, pageId } = source;
  const type = element.widgetType;
  const catalog = WIDGET_CATALOG[type];
  const close = () => {
    setPickerIndex(null);
    openWidgetConfig(null);
  };

  const patch = (partial: Record<string, unknown>) => {
    setDraft((current) => (current ? ({ ...current, ...partial } as AnyWidgetConfig) : current));
    if (error) setError('');
  };

  const save = () => {
    // Validate URL-bearing collections before the sanitizer silently drops bad rows.
    if (type === 'quicklinks') {
      const links = (draft as WidgetConfigMap['quicklinks']).links;
      const bad = links.findIndex((link) => !link.label.trim() || !sanitizeUrl(link.url));
      if (bad !== -1) {
        setError(`Link ${bad + 1} needs a name and a valid http(s) address.`);
        return;
      }
    }
    if (type === 'bookmarks') {
      const groups = (draft as WidgetConfigMap['bookmarks']).groups;
      for (let g = 0; g < groups.length; g += 1) {
        const bad = groups[g].links.findIndex((link) => !link.title.trim() || !sanitizeUrl(link.url));
        if (bad !== -1) {
          setError(`Bookmark ${bad + 1} in “${groups[g].name || `Group ${g + 1}`}” needs a title and a valid http(s) address.`);
          return;
        }
      }
    }
    const cleaned = sanitizeWidgetConfig(type, draft);
    commit((current) =>
      updateElement(current, pageId, element.id, (item) =>
        item.kind === 'widget' && item.widgetType === type ? ({ ...item, config: cleaned } as DeskElement) : item,
      ),
    );
    showToast(`${catalog.name} updated`, { tone: 'success' });
    close();
  };

  /* ----------------------------- Per-type helpers ----------------------------- */

  const quicklinks = draft as WidgetConfigMap['quicklinks'];
  const updateLink = (index: number, partial: Partial<QuickLinkItem>) =>
    patch({ links: quicklinks.links.map((link, i) => (i === index ? { ...link, ...partial } : link)) });
  const addLink = () =>
    patch({
      links: [
        ...quicklinks.links,
        { id: newId('lnk'), label: 'New link', url: 'https://example.com/', icon: { type: 'lucide', name: 'Globe' }, color: '#FF7A00' } satisfies QuickLinkItem,
      ],
    });
  const removeLink = (index: number) => patch({ links: quicklinks.links.filter((_, i) => i !== index) });

  const bookmarks = draft as WidgetConfigMap['bookmarks'];
  const updateGroup = (groupIndex: number, partial: Partial<BookmarkGroup>) =>
    patch({ groups: bookmarks.groups.map((group, i) => (i === groupIndex ? { ...group, ...partial } : group)) });
  const addGroup = () => patch({ groups: [...bookmarks.groups, { id: newId('grp'), name: 'New group', links: [] }] });
  const removeGroup = (groupIndex: number) => patch({ groups: bookmarks.groups.filter((_, i) => i !== groupIndex) });
  const addBookmark = (groupIndex: number) => {
    const group = bookmarks.groups[groupIndex];
    updateGroup(groupIndex, { links: [...group.links, { id: newId('bmk'), title: 'New bookmark', url: 'https://example.com/' }] });
  };
  const updateBookmark = (groupIndex: number, linkIndex: number, partial: { title?: string; url?: string }) => {
    const group = bookmarks.groups[groupIndex];
    updateGroup(groupIndex, { links: group.links.map((link, i) => (i === linkIndex ? { ...link, ...partial } : link)) });
  };
  const removeBookmark = (groupIndex: number, linkIndex: number) => {
    const group = bookmarks.groups[groupIndex];
    updateGroup(groupIndex, { links: group.links.filter((_, i) => i !== linkIndex) });
  };

  const pickerLink = pickerIndex !== null ? quicklinks.links[pickerIndex] : undefined;

  return (
    <>
      <Sheet
        open
        onClose={close}
        title={`Configure ${catalog.name}`}
        subtitle={catalog.description}
        icon={<IconGlyph icon={{ type: 'lucide', name: catalog.icon }} className="h-5 w-5" />}
        testId="widget-editor"
        width="lg"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button variant="primary" onClick={save} data-testid="widget-save">
              <Save className="h-4 w-4" aria-hidden="true" />
              Save widget
            </Button>
          </div>
        }
      >
        <div className="space-y-5">
          {error ? (
            <p
              role="alert"
              className="rounded-xl border border-[color-mix(in_srgb,var(--danger)_40%,transparent)] bg-[color-mix(in_srgb,var(--danger)_12%,transparent)] px-3.5 py-2.5 text-xs font-medium text-danger"
            >
              {error}
            </p>
          ) : null}

          {/* Title fields shared by most widgets */}
          {type === 'notes' ? (
            <Field label="Title" htmlFor="widget-title">
              <Input id="widget-title" value={(draft as WidgetConfigMap['notes']).title} maxLength={60} onChange={(event) => patch({ title: event.target.value })} />
            </Field>
          ) : null}

          {type === 'notes' ? (
            <div>
              <p className="field-label">Paper tone</p>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Note tone">
                {NOTE_TONES.map((tone) => {
                  const current = draft as WidgetConfigMap['notes'];
                  const active = current.tone === tone.value;
                  return (
                    <button
                      key={tone.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => patch({ tone: tone.value })}
                      className={cx(
                        'flex h-9 items-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-all',
                        active ? 'border-accent bg-surface-3 text-ink' : 'border-line text-muted hover:border-line-strong hover:text-ink',
                      )}
                    >
                      <span className="h-3.5 w-3.5 rounded-full" style={{ background: tone.color }} aria-hidden="true" />
                      {tone.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted">The note text itself is edited directly on the widget.</p>
            </div>
          ) : null}

          {type === 'clock'
            ? (() => {
                const c = draft as WidgetConfigMap['clock'];
                return (
                  <>
                    <div>
                      <p className="field-label">Style</p>
                      <Segmented
                        ariaLabel="Clock style"
                        value={c.style}
                        onChange={(style) => patch({ style })}
                        options={[
                          { value: 'digital', label: 'Digital' },
                          { value: 'analog', label: 'Analog' },
                          { value: 'both', label: 'Both' },
                        ]}
                      />
                    </div>
                    <div>
                      <p className="field-label">Time format</p>
                      <Segmented
                        ariaLabel="Time format"
                        value={c.format}
                        onChange={(format) => patch({ format })}
                        options={[
                          { value: '24h', label: '24-hour' },
                          { value: '12h', label: '12-hour' },
                        ]}
                      />
                    </div>
                    <div className="space-y-4 rounded-2xl border border-line bg-surface-3/40 p-3.5">
                      <Switch label="Show seconds" checked={c.showSeconds} onChange={(showSeconds) => patch({ showSeconds })} />
                      <div className="h-px bg-line" />
                      <Switch label="Show the date" checked={c.showDate} onChange={(showDate) => patch({ showDate })} />
                    </div>
                  </>
                );
              })()
            : null}

          {type === 'date'
            ? (() => {
                const c = draft as WidgetConfigMap['date'];
                return (
                  <div className="space-y-4 rounded-2xl border border-line bg-surface-3/40 p-3.5">
                    <Switch label="Show weekday" checked={c.showWeekday} onChange={(showWeekday) => patch({ showWeekday })} />
                    <div className="h-px bg-line" />
                    <Switch label="Show year" checked={c.showYear} onChange={(showYear) => patch({ showYear })} />
                  </div>
                );
              })()
            : null}

          {type === 'search'
            ? (() => {
                const c = draft as WidgetConfigMap['search'];
                return (
                  <>
                    <Field label="Search provider" htmlFor="widget-provider">
                      <Select
                        id="widget-provider"
                        value={c.provider}
                        onChange={(event) => patch({ provider: event.target.value as WidgetConfigMap['search']['provider'] })}
                      >
                        {SEARCH_PROVIDER_KEYS.map((key) => (
                          <option key={key} value={key}>
                            {SEARCH_PROVIDERS[key].label}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Placeholder text" htmlFor="widget-placeholder">
                      <Input
                        id="widget-placeholder"
                        value={c.placeholder}
                        maxLength={60}
                        onChange={(event) => patch({ placeholder: event.target.value })}
                      />
                    </Field>
                    <div className="rounded-2xl border border-line bg-surface-3/40 p-3.5">
                      <Switch
                        label="Open results in a new tab"
                        description="When off, results open in the current tab."
                        checked={c.newTab}
                        onChange={(newTab) => patch({ newTab })}
                      />
                    </div>
                  </>
                );
              })()
            : null}

          {type === 'quicklinks' ? (
            <>
              <Field label="Widget title" htmlFor="widget-title">
                <Input id="widget-title" value={quicklinks.title} maxLength={60} onChange={(event) => patch({ title: event.target.value })} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="field-label">Layout</p>
                  <Segmented
                    ariaLabel="Quick links layout"
                    value={quicklinks.style}
                    onChange={(style) => patch({ style })}
                    options={[
                      { value: 'tiles', label: 'Tiles' },
                      { value: 'list', label: 'List' },
                    ]}
                  />
                </div>
                <div>
                  <p className="field-label">Columns</p>
                  <Segmented
                    ariaLabel="Quick links columns"
                    value={String(quicklinks.columns)}
                    onChange={(value) => patch({ columns: Number(value) as 2 | 3 | 4 })}
                    options={[
                      { value: '2', label: '2' },
                      { value: '3', label: '3' },
                      { value: '4', label: '4' },
                    ]}
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="field-label !mb-0">Links ({quicklinks.links.length})</p>
                  <Button variant="secondary" size="sm" onClick={addLink}>
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add link
                  </Button>
                </div>
                {quicklinks.links.length === 0 ? (
                  <EmptyState
                    icon={<Link2 className="h-5 w-5" aria-hidden="true" />}
                    title="No links yet"
                    description="Add a few favourite destinations and they’ll appear as shortcuts on the widget."
                    action={
                      <Button variant="primary" size="sm" onClick={addLink}>
                        Add your first link
                      </Button>
                    }
                  />
                ) : (
                  <ul className="space-y-2.5">
                    {quicklinks.links.map((link, index) => (
                      <li key={link.id} className="rounded-2xl border border-line bg-surface-3/40 p-2.5">
                        <div className="flex items-start gap-2">
                          <button
                            type="button"
                            onClick={() => setPickerIndex(index)}
                            aria-label={`Change icon for ${link.label || `link ${index + 1}`}`}
                            className="flex h-10 w-10 flex-none items-center justify-center rounded-xl border border-line bg-[#111118] transition-colors hover:border-accent"
                            style={{ color: link.color }}
                          >
                            <IconGlyph icon={link.icon} className="h-5 w-5" emojiClassName="text-[20px]" />
                          </button>
                          <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
                            <label className="sr-only" htmlFor={`link-label-${index}`}>
                              Link {index + 1} name
                            </label>
                            <Input
                              id={`link-label-${index}`}
                              value={link.label}
                              maxLength={40}
                              placeholder="Name"
                              onChange={(event) => updateLink(index, { label: event.target.value })}
                            />
                            <label className="sr-only" htmlFor={`link-url-${index}`}>
                              Link {index + 1} address
                            </label>
                            <Input
                              id={`link-url-${index}`}
                              value={link.url}
                              placeholder="https://…"
                              inputMode="url"
                              spellCheck={false}
                              aria-invalid={Boolean(link.url.trim()) && !sanitizeUrl(link.url)}
                              onChange={(event) => updateLink(index, { url: event.target.value })}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => removeLink(index)}
                            aria-label={`Remove ${link.label || `link ${index + 1}`}`}
                            className="flex h-10 w-9 flex-none items-center justify-center rounded-xl text-muted transition-colors hover:bg-[color-mix(in_srgb,var(--danger)_15%,transparent)] hover:text-danger"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-0.5">
                          {COLOR_SWATCHES.slice(0, 12).map((color) => (
                            <button
                              key={color}
                              type="button"
                              aria-label={`Icon colour ${color} for ${link.label || `link ${index + 1}`}`}
                              aria-pressed={normalizeHex(link.color).toUpperCase() === color}
                              onClick={() => updateLink(index, { color })}
                              style={{ backgroundColor: color }}
                              className={cx(
                                'h-5 w-5 rounded-md border transition-transform hover:scale-110',
                                normalizeHex(link.color).toUpperCase() === color ? 'border-white ring-2 ring-accent' : 'border-white/15',
                              )}
                            />
                          ))}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          ) : null}

          {type === 'bookmarks' ? (
            <>
              <Field label="Widget title" htmlFor="widget-title">
                <Input id="widget-title" value={bookmarks.title} maxLength={60} onChange={(event) => patch({ title: event.target.value })} />
              </Field>
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="field-label !mb-0">Groups ({bookmarks.groups.length})</p>
                  <Button variant="secondary" size="sm" onClick={addGroup}>
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add group
                  </Button>
                </div>
                {bookmarks.groups.length === 0 ? (
                  <EmptyState
                    icon={<GripVertical className="h-5 w-5" aria-hidden="true" />}
                    title="No bookmark groups"
                    description="Group links by topic or project so they’re quick to find."
                    action={
                      <Button variant="primary" size="sm" onClick={addGroup}>
                        Add a group
                      </Button>
                    }
                  />
                ) : (
                  <div className="space-y-3">
                    {bookmarks.groups.map((group, groupIndex) => (
                      <div key={group.id} className="rounded-2xl border border-line bg-surface-3/40 p-3">
                        <div className="flex items-center gap-2">
                          <label className="sr-only" htmlFor={`group-name-${groupIndex}`}>
                            Group {groupIndex + 1} name
                          </label>
                          <Input
                            id={`group-name-${groupIndex}`}
                            value={group.name}
                            maxLength={40}
                            placeholder="Group name"
                            onChange={(event) => updateGroup(groupIndex, { name: event.target.value })}
                            className="font-semibold"
                          />
                          <button
                            type="button"
                            onClick={() => removeGroup(groupIndex)}
                            aria-label={`Remove group ${group.name || groupIndex + 1}`}
                            className="flex h-9 w-9 flex-none items-center justify-center rounded-xl text-muted transition-colors hover:bg-[color-mix(in_srgb,var(--danger)_15%,transparent)] hover:text-danger"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                        <ul className="mt-2.5 space-y-2">
                          {group.links.map((link, linkIndex) => (
                            <li key={link.id} className="flex items-center gap-2">
                              <label className="sr-only" htmlFor={`bmk-title-${groupIndex}-${linkIndex}`}>
                                Bookmark title
                              </label>
                              <Input
                                id={`bmk-title-${groupIndex}-${linkIndex}`}
                                value={link.title}
                                maxLength={60}
                                placeholder="Title"
                                onChange={(event) => updateBookmark(groupIndex, linkIndex, { title: event.target.value })}
                                className="sm:max-w-[38%]"
                              />
                              <label className="sr-only" htmlFor={`bmk-url-${groupIndex}-${linkIndex}`}>
                                Bookmark address
                              </label>
                              <Input
                                id={`bmk-url-${groupIndex}-${linkIndex}`}
                                value={link.url}
                                placeholder="https://…"
                                inputMode="url"
                                spellCheck={false}
                                aria-invalid={Boolean(link.url.trim()) && !sanitizeUrl(link.url)}
                                onChange={(event) => updateBookmark(groupIndex, linkIndex, { url: event.target.value })}
                              />
                              <button
                                type="button"
                                onClick={() => removeBookmark(groupIndex, linkIndex)}
                                aria-label={`Remove bookmark ${link.title || linkIndex + 1}`}
                                className="flex h-9 w-9 flex-none items-center justify-center rounded-xl text-muted transition-colors hover:bg-[color-mix(in_srgb,var(--danger)_15%,transparent)] hover:text-danger"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </li>
                          ))}
                        </ul>
                        <button
                          type="button"
                          onClick={() => addBookmark(groupIndex)}
                          className="mt-2.5 flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-accent transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_12%,transparent)]"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          Add bookmark
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : null}

          {type === 'todo'
            ? (() => {
                const c = draft as WidgetConfigMap['todo'];
                const done = c.tasks.filter((task) => task.done).length;
                return (
                  <>
                    <Field label="Widget title" htmlFor="widget-title">
                      <Input id="widget-title" value={c.title} maxLength={60} onChange={(event) => patch({ title: event.target.value })} />
                    </Field>
                    <div className="rounded-2xl border border-line bg-surface-3/40 p-3.5">
                      <p className="text-sm font-semibold text-ink">
                        {c.tasks.length} task{c.tasks.length === 1 ? '' : 's'} · {done} done
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-muted">Add, check off, and remove tasks directly on the widget.</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button variant="secondary" size="sm" disabled={done === 0} onClick={() => patch({ tasks: c.tasks.filter((task) => !task.done) })}>
                          Clear completed
                        </Button>
                        <Button variant="danger" size="sm" disabled={c.tasks.length === 0} onClick={() => patch({ tasks: [] })}>
                          Remove all tasks
                        </Button>
                      </div>
                    </div>
                  </>
                );
              })()
            : null}

          {type === 'timer'
            ? (() => {
                const c = draft as WidgetConfigMap['timer'];
                return (
                  <>
                    <Field label="Widget title" htmlFor="widget-title">
                      <Input id="widget-title" value={c.title} maxLength={60} onChange={(event) => patch({ title: event.target.value })} />
                    </Field>
                    <Field label="Default duration (minutes)" htmlFor="widget-minutes" hint="Between 1 and 600 minutes. Used when the timer is reset.">
                      <Input
                        id="widget-minutes"
                        type="number"
                        min={1}
                        max={600}
                        value={c.defaultMinutes}
                        onChange={(event) => patch({ defaultMinutes: Math.max(1, Math.min(600, Math.round(Number(event.target.value) || 1))) })}
                        className="max-w-[140px]"
                      />
                    </Field>
                    <div className="flex flex-wrap gap-2">
                      {[5, 15, 25, 45, 60].map((minutes) => (
                        <button
                          key={minutes}
                          type="button"
                          onClick={() => patch({ defaultMinutes: minutes })}
                          className={cx(
                            'h-8 rounded-lg border px-3 text-xs font-semibold transition-colors',
                            c.defaultMinutes === minutes ? 'border-accent bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] text-ink' : 'border-line text-muted hover:text-ink',
                          )}
                        >
                          {minutes} min
                        </button>
                      ))}
                    </div>
                  </>
                );
              })()
            : null}

          {type === 'calendar'
            ? (() => {
                const c = draft as WidgetConfigMap['calendar'];
                return (
                  <>
                    <Field label="Widget title" htmlFor="widget-title">
                      <Input id="widget-title" value={c.title} maxLength={60} onChange={(event) => patch({ title: event.target.value })} />
                    </Field>
                    <div>
                      <p className="field-label">Week starts on</p>
                      <Segmented
                        ariaLabel="Week starts on"
                        value={String(c.weekStartsOn)}
                        onChange={(value) => patch({ weekStartsOn: value === '0' ? 0 : 1 })}
                        options={[
                          { value: '1', label: 'Monday' },
                          { value: '0', label: 'Sunday' },
                        ]}
                      />
                    </div>
                  </>
                );
              })()
            : null}

          {type === 'focus'
            ? (() => {
                const c = draft as WidgetConfigMap['focus'];
                return (
                  <Field label="Headline" htmlFor="widget-headline" hint="A short line shown at the top of the focus card.">
                    <Input
                      id="widget-headline"
                      value={c.headline}
                      maxLength={100}
                      onChange={(event) => patch({ headline: event.target.value })}
                      placeholder="Make room for deep work."
                    />
                  </Field>
                );
              })()
            : null}

          {type === 'taskSummary'
            ? (() => {
                const c = draft as WidgetConfigMap['taskSummary'];
                return (
                  <Field label="Widget title" htmlFor="widget-title" hint="Shows live counts from the To-Do widgets on your pages.">
                    <Input id="widget-title" value={c.title} maxLength={60} onChange={(event) => patch({ title: event.target.value })} />
                  </Field>
                );
              })()
            : null}

          {/* A small reminder about live saving vs. explicit Save */}
          <p className="rounded-xl border border-line bg-surface-3/30 px-3.5 py-2.5 text-xs leading-relaxed text-muted">
            Changes preview on the canvas as you edit and are saved when you press <span className="font-semibold text-ink">Save widget</span>. Cancel
            discards them.
          </p>
        </div>
      </Sheet>

      <IconPicker
        open={pickerIndex !== null && Boolean(pickerLink)}
        value={pickerLink?.icon ?? { type: 'lucide', name: 'Globe' }}
        onChange={(icon) => {
          if (pickerIndex !== null) updateLink(pickerIndex, { icon });
        }}
        onClose={() => setPickerIndex(null)}
      />
    </>
  );
}

/** Re-exported for tests that need a typed widget element without importing the union. */
export type { WidgetOf };
