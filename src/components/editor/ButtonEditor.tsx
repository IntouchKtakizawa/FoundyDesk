import { useEffect, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import {
  AlertTriangle,
  Check,
  ClipboardList,
  Globe,
  Image as ImageIcon,
  Keyboard,
  Layers,
  Palette,
  Rocket,
  Save,
  Settings2,
  Timer,
  Upload,
} from 'lucide-react';
import type { ButtonBackground, ButtonConfig, ButtonElement, ButtonFont, ButtonShape, ButtonSize, IconRef, PanelId } from '../../types/workspace';
import {
  ACTION_DEFINITIONS,
  ACTION_TYPES,
  PANEL_LABELS,
  PANEL_OPTIONS,
  createActionOfType,
  describeAction,
} from '../../lib/actions';
import { DEVFOUNDY_APPS, getApp, resolveAppUrl } from '../../lib/apps';
import { COLOR_SWATCHES, gradientForColor, normalizeHex } from '../../lib/color';
import { FONT_STACKS, MAX_WALLPAPER_ASSET_BYTES } from '../../lib/constants';
import {
  isReservedShortcut,
  normalizeShortcut,
  shortcutFromEvent,
  shortcutHasRequiredModifier,
} from '../../lib/keyboard';
import { sanitizeButtonConfig } from '../../lib/validation';
import { sanitizeUrl } from '../../lib/url';
import { useWorkspace } from '../../state/WorkspaceContext';
import { useRuntime } from '../../state/RuntimeContext';
import { updateElement } from '../../state/mutations';
import { useAssets } from '../../state/AssetContext';
import { cx } from '../../lib/cx';
import { ButtonView } from '../canvas/ButtonView';
import { IconGlyph } from '../IconGlyph';
import { Sheet } from '../ui/Sheet';
import { Button, Field, Input, Segmented, Select, Slider, Switch, Textarea } from '../ui/primitives';
import { IconPicker } from './IconPicker';

type Section = 'general' | 'appearance' | 'action' | 'advanced';

const SECTIONS: { id: Section; label: string; icon: ReactNode }[] = [
  { id: 'general', label: 'General', icon: <Settings2 className="h-3.5 w-3.5" /> },
  { id: 'appearance', label: 'Appearance', icon: <Palette className="h-3.5 w-3.5" /> },
  { id: 'action', label: 'Action', icon: <Rocket className="h-3.5 w-3.5" /> },
  { id: 'advanced', label: 'Advanced', icon: <Keyboard className="h-3.5 w-3.5" /> },
];

function iconLabel(icon: IconRef): string {
  if (icon.type === 'lucide') return `${icon.name} (Lucide)`;
  if (icon.type === 'emoji') return `Emoji ${icon.value}`;
  if (icon.type === 'favicon') return `Favicon · ${icon.hostname}`;
  return 'Uploaded image';
}

/** A row of colour swatches plus a native colour picker. */
function ColorRow({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const safe = /^#[0-9a-fA-F]{6}$/.test(value) ? value : normalizeHex(value);
  return (
    <div>
      <p className="field-label">{label}</p>
      <div className="flex flex-wrap items-center gap-1.5">
        {COLOR_SWATCHES.slice(0, 12).map((color) => (
          <button
            key={color}
            type="button"
            aria-label={`${label}: ${color}`}
            aria-pressed={safe.toUpperCase() === color.toUpperCase()}
            onClick={() => onChange(color)}
            style={{ backgroundColor: color }}
            className={cx(
              'h-6.5 w-6.5 rounded-md border transition-transform duration-150 hover:scale-110',
              safe.toUpperCase() === color.toUpperCase() ? 'border-white ring-2 ring-accent' : 'border-ink/15',
              color === '#FFFFFF' && 'border-ink/40',
            )}
          >
            {safe.toUpperCase() === color.toUpperCase() ? (
              <Check className={cx('mx-auto h-3.5 w-3.5', color === '#FFFFFF' || color === '#EAB308' || color === '#84CC16' ? 'text-black' : 'text-ink')} strokeWidth={3} aria-hidden="true" />
            ) : null}
          </button>
        ))}
        <label className="ml-0.5 inline-flex items-center gap-2 rounded-lg border border-line bg-surface-3/60 py-1 pl-1.5 pr-2.5 text-xs font-medium text-muted">
          <input type="color" className="swatch !h-6.5 !w-6.5 !rounded-md" value={safe} onChange={(event) => onChange(event.target.value.toUpperCase())} aria-label={`${label} custom colour`} />
          <span className="font-mono text-[11px] text-ink">{safe.toUpperCase()}</span>
        </label>
      </div>
    </div>
  );
}

/**
 * Visual button editor. Edits happen on a draft with a live preview; Save
 * validates, commits to the page, updates the button instantly, and is undoable.
 */
export function ButtonEditor() {
  const { editingElementId, openEditor, showToast, openPanel } = useRuntime();
  const { doc, activePage, commit } = useWorkspace();
  const { addImage, urls } = useAssets();

  const element = useMemo(() => {
    if (!editingElementId) return null;
    for (const page of doc.pages) {
      const found = page.elements.find((item) => item.id === editingElementId);
      if (found && found.kind === 'button') return { pageId: page.id, element: found as ButtonElement };
    }
    return null;
  }, [doc.pages, editingElementId]);

  const [draft, setDraft] = useState<ButtonConfig | null>(null);
  const [section, setSection] = useState<Section>('general');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [shortcutError, setShortcutError] = useState('');
  const [urlError, setUrlError] = useState('');
  const [bgError, setBgError] = useState('');
  const [bgUploading, setBgUploading] = useState(false);
  const [lastElementId, setLastElementId] = useState<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const source = element?.element ?? null;

  // Load a fresh draft whenever a different button opens in the editor.
  useEffect(() => {
    if (source && source.id !== lastElementId) {
      setDraft(structuredCloneSafe(source.button));
      setLastElementId(source.id);
      setSection('general');
      setUrlError('');
      setShortcutError('');
      setBgError('');
      setRecording(false);
    }
    if (!source && lastElementId !== null) {
      setDraft(null);
      setLastElementId(null);
    }
  }, [source, lastElementId]);

  const close = () => {
    setPickerOpen(false);
    setRecording(false);
    openEditor(null);
  };

  if (!source || !draft || !element) return null;

  const patch = (partial: Partial<ButtonConfig>) => setDraft((current) => (current ? { ...current, ...partial } : current));
  const patchAppearance = (partial: Partial<ButtonConfig['appearance']>) =>
    setDraft((current) => (current ? { ...current, appearance: { ...current.appearance, ...partial } } : current));
  const patchAdvanced = (partial: Partial<ButtonConfig['advanced']>) =>
    setDraft((current) => (current ? { ...current, advanced: { ...current.advanced, ...partial } } : current));
  const patchAction = (patchValue: Partial<ButtonConfig['action']>) =>
    setDraft((current) => (current ? { ...current, action: { ...current.action, ...patchValue } as ButtonConfig['action'] } : current));

  const setBackground = (background: ButtonBackground) => patchAppearance({ background });

  const changeBackgroundType = (type: ButtonBackground['type']) => {
    const current = draft.appearance.background;
    if (current.type === type) return;
    if (type === 'solid') setBackground({ type: 'solid', color: current.type === 'gradient' ? current.from : current.type === 'glass' ? current.tint : '#FF7A00' });
    else if (type === 'gradient') {
      const base = current.type === 'solid' ? current.color : current.type === 'glass' ? current.tint : '#FF7A00';
      const gradient = gradientForColor(base);
      setBackground({ type: 'gradient', from: gradient.from, to: gradient.to, angle: 135 });
    } else if (type === 'glass') setBackground({ type: 'glass', tint: current.type === 'solid' ? current.color : current.type === 'gradient' ? current.from : '#FF7A00' });
    else if (type === 'image') {
      if (current.type === 'image') return;
      setBackground({ type: 'image', assetId: '', overlay: 45 });
    }
    setBgError('');
  };

  const onBackgroundUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBgError('');
    setBgUploading(true);
    const result = await addImage(file, MAX_WALLPAPER_ASSET_BYTES);
    setBgUploading(false);
    if (result.ok) setBackground({ type: 'image', assetId: result.id, overlay: 45 });
    else setBgError(result.error);
  };

  const changeActionType = (type: ButtonConfig['action']['type']) => {
    if (type === draft.action.type) return;
    patch({ action: createActionOfType(type) });
    setUrlError('');
  };

  const recordShortcut = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Escape') {
      setRecording(false);
      return;
    }
    if (event.key === 'Backspace' || event.key === 'Delete') {
      patchAdvanced({ shortcut: '' });
      setShortcutError('');
      setRecording(false);
      return;
    }
    const captured = shortcutFromEvent(event.nativeEvent);
    if (!captured) {
      setShortcutError('Hold Ctrl, Cmd, or Alt together with a letter, number, or symbol key.');
      return;
    }
    const normalized = normalizeShortcut(captured);
    if (isReservedShortcut(normalized)) {
      setShortcutError('That shortcut is reserved by FoundyDesk (⌘K, ⌘S, ⌘Z, ⌘⇧Z). Choose another combination.');
      return;
    }
    const clash = activePage.elements.find(
      (item) => item.kind === 'button' && item.id !== source.id && item.button.advanced.shortcut && normalizeShortcut(item.button.advanced.shortcut) === normalized,
    );
    if (clash && clash.kind === 'button') {
      setShortcutError(`Already used by “${clash.button.name}” on this page.`);
      return;
    }
    setShortcutError('');
    patchAdvanced({ shortcut: normalized });
    setRecording(false);
  };

  const save = () => {
    let action = draft.action;
    if (action.type === 'open-url') {
      const safe = sanitizeUrl(action.url);
      if (!safe) {
        setSection('action');
        setUrlError('Enter a valid http:// or https:// website address. Other link types are not allowed for safety.');
        return;
      }
      action = { ...action, url: safe };
    }
    const cleaned = sanitizeButtonConfig({ ...draft, action });
    commit((current) => updateElement(current, element.pageId, source.id, (item) => (item.kind === 'button' ? { ...item, button: cleaned } : item)));
    showToast(`“${cleaned.name}” updated`, { tone: 'success' });
    close();
  };

  const rowLayout = draft.appearance.layout === 'row';
  const previewBox = rowLayout ? { width: 276, height: 68 } : { width: 168, height: 150 };
  const actionSummary = describeAction(draft.action, doc.pages, doc.settings.appUrls);
  const timerWidgets = activePage.elements.filter((item) => item.kind === 'widget' && item.widgetType === 'timer');

  return (
    <>
      <Sheet
        open
        onClose={close}
        title="Edit button"
        subtitle="Changes preview live. Save to update it on your workspace."
        icon={<IconGlyph icon={draft.icon} className="h-5 w-5" emojiClassName="text-[20px]" />}
        width="xl"
        testId="button-editor"
        footer={
          <div className="flex items-center justify-between gap-3">
            <p className="hidden min-w-0 truncate text-xs text-muted sm:block">{actionSummary}</p>
            <div className="flex flex-none items-center gap-2">
              <Button variant="ghost" onClick={close}>
                Cancel
              </Button>
              <Button variant="primary" onClick={save} data-testid="button-save" className="min-w-[112px]">
                <Save className="h-4 w-4" aria-hidden="true" />
                Save button
              </Button>
            </div>
          </div>
        }
      >
        {/* Live preview */}
        <div className="mb-5">
          <div
            className="dev-noise relative flex min-h-[188px] items-center justify-center overflow-hidden rounded-xl border border-line bg-[#0d0d13] px-4 py-6"
            data-testid="button-preview"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-70"
              style={{ background: 'radial-gradient(ellipse 60% 70% at 50% 50%, rgba(255,122,0,0.12), transparent 70%)' }}
            />
            <div className="relative" style={{ width: previewBox.width, height: previewBox.height }}>
              <ButtonView config={{ ...draft, advanced: { ...draft.advanced, shortcut: '' } }} width={previewBox.width} height={previewBox.height} interactive={false} />
            </div>
            <span className="absolute left-3 top-3 rounded-full border border-line bg-black/35 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.07em] text-ink/55">
              Live preview
            </span>
          </div>
          <p className="mt-2 px-1 text-center text-xs text-muted">{describeAction(draft.action, doc.pages, doc.settings.appUrls)}</p>
        </div>

        {/* Section tabs */}
        <div role="tablist" aria-label="Button editor sections" className="mb-4 grid grid-cols-4 gap-1 rounded-lg border border-line bg-ink/[0.04] p-0.5">
          {SECTIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`editor-tab-${item.id}`}
              aria-selected={section === item.id}
              aria-controls={`editor-panel-${item.id}`}
              onClick={() => setSection(item.id)}
              className={cx(
                'flex h-8 items-center justify-center gap-1.5 rounded-md text-[12.5px] font-medium transition-colors duration-150',
                section === item.id ? 'bg-ink/[0.12] text-ink shadow-[var(--shadow-1)]' : 'text-muted hover:text-ink',
              )}
            >
              <span aria-hidden="true">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>

        <div role="tabpanel" id={`editor-panel-${section}`} aria-labelledby={`editor-tab-${section}`} className="space-y-4">
          {/* ------------------------------ GENERAL ------------------------------ */}
          {section === 'general' ? (
            <>
              <Field label="Name" htmlFor="button-name">
                <Input
                  ref={nameInputRef}
                  id="button-name"
                  value={draft.name}
                  maxLength={60}
                  onChange={(event) => patch({ name: event.target.value })}
                  placeholder="Instagram"
                  autoComplete="off"
                />
              </Field>
              <Field label="Description" htmlFor="button-description" hint="Optional. Shown on wide buttons and read by screen readers.">
                <Textarea
                  id="button-description"
                  value={draft.description}
                  maxLength={280}
                  rows={2}
                  onChange={(event) => patch({ description: event.target.value })}
                  placeholder="Open my Instagram feed"
                />
              </Field>
              <details className="group/more rounded-lg border border-line px-3 py-2 [&_summary::-webkit-details-marker]:hidden" open={Boolean(draft.tooltip)}>
                <summary className="flex cursor-pointer list-none items-center justify-between text-[13px] font-medium text-ink-2 hover:text-ink">
                  More options
                  <span className="text-muted transition-transform group-open/more:rotate-90" aria-hidden="true">›</span>
                </summary>
                <div className="mt-3">
              <Field label="Tooltip" htmlFor="button-tooltip" hint="Optional hover text. Defaults to the description or name.">
                    <Input
                      id="button-tooltip"
                      value={draft.tooltip}
                      maxLength={160}
                      onChange={(event) => patch({ tooltip: event.target.value })}
                      placeholder="Open Instagram in a new tab"
                      autoComplete="off"
                    />
                  </Field>
                </div>
              </details>
            </>
          ) : null}

          {/* ----------------------------- APPEARANCE ---------------------------- */}
          {section === 'appearance' ? (
            <>
              {/* Icon */}
              <div>
                <p className="field-label">Icon</p>
                <div className="flex items-center gap-3 rounded-xl border border-line bg-surface-3/45 p-3">
                  <span
                    className="flex h-12 w-12 flex-none items-center justify-center rounded-xl border border-line bg-[#111118]"
                    style={{ color: draft.appearance.iconColor }}
                  >
                    <IconGlyph icon={draft.icon} className="h-6 w-6" emojiClassName="text-[26px]" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{iconLabel(draft.icon)}</p>
                    <p className="text-xs text-muted">Use a gradient so the accent icon colour always looks right.</p>
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => setPickerOpen(true)}>
                    Change icon
                  </Button>
                </div>
              </div>

              {/* Layout & shape */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="field-label">Layout</p>
                  <Segmented
                    ariaLabel="Button layout"
                    value={draft.appearance.layout}
                    onChange={(layout) => patchAppearance({ layout })}
                    options={[
                      { value: 'stack', label: 'Tile (icon above)' },
                      { value: 'row', label: 'Row (icon beside)' },
                    ]}
                  />
                </div>
                <Field label="Shape" htmlFor="button-shape">
                  <Select id="button-shape" value={draft.appearance.shape} onChange={(event) => patchAppearance({ shape: event.target.value as ButtonShape })}>
                    <option value="rounded">Rounded</option>
                    <option value="pill">Pill</option>
                    <option value="circle">Circle</option>
                    <option value="square">Square</option>
                  </Select>
                </Field>
                <Field label="Size" htmlFor="button-size">
                  <Select id="button-size" value={draft.appearance.size} onChange={(event) => patchAppearance({ size: event.target.value as ButtonSize })}>
                    <option value="compact">Compact</option>
                    <option value="cozy">Cozy</option>
                    <option value="large">Large</option>
                  </Select>
                </Field>
                <Field label="Font" htmlFor="button-font">
                  <Select id="button-font" value={draft.appearance.font} onChange={(event) => patchAppearance({ font: event.target.value as ButtonFont })}>
                    {Object.keys(FONT_STACKS).map((font) => (
                      <option key={font} value={font}>
                        {font === 'system-ui' ? 'System UI' : font}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Slider
                  label="Corner radius"
                  value={draft.appearance.radius}
                  min={0}
                  max={48}
                  suffix="px"
                  onChange={(radius) => patchAppearance({ radius })}
                />
                <Slider
                  label="Icon scale"
                  value={Math.round(draft.appearance.iconScale * 100)}
                  min={60}
                  max={180}
                  step={5}
                  suffix="%"
                  onChange={(value) => patchAppearance({ iconScale: value / 100 })}
                />
              </div>

              {/* Background */}
              <div className="rounded-xl border border-line bg-surface-3/40 p-3.5">
                <p className="field-label">Background</p>
                <Segmented
                  ariaLabel="Background type"
                  size="sm"
                  value={draft.appearance.background.type}
                  onChange={changeBackgroundType}
                  options={[
                    { value: 'gradient', label: 'Gradient' },
                    { value: 'solid', label: 'Solid' },
                    { value: 'glass', label: 'Glass' },
                    { value: 'image', label: 'Image' },
                  ]}
                />
                <div className="mt-3.5 space-y-3.5">
                  {draft.appearance.background.type === 'solid' ? (
                    <ColorRow label="Colour" value={draft.appearance.background.color} onChange={(color) => setBackground({ type: 'solid', color })} />
                  ) : null}

                  {draft.appearance.background.type === 'gradient' ? (
                    <>
                      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Gradient presets">
                        {['#FF7A00', '#F43F5E', '#D946EF', '#8B5CF6', '#6366F1', '#3B82F6', '#0EA5E9', '#14B8A6', '#22C55E', '#64748B'].map((base) => {
                          const g = gradientForColor(base);
                          const active = draft.appearance.background.type === 'gradient' && draft.appearance.background.from.toUpperCase() === g.from.toUpperCase() && draft.appearance.background.to.toUpperCase() === g.to.toUpperCase();
                          return (
                            <button
                              key={base}
                              type="button"
                              aria-label={`Gradient preset ${base}`}
                              aria-pressed={active}
                              onClick={() => {
                                const angle = draft.appearance.background.type === 'gradient' ? draft.appearance.background.angle : 135;
                                setBackground({ type: 'gradient', from: g.from, to: g.to, angle });
                              }}
                              className={cx('h-8 w-12 rounded-lg border transition-transform hover:scale-105', active ? 'border-white ring-2 ring-accent' : 'border-ink/15')}
                              style={{ backgroundImage: `linear-gradient(135deg, ${g.from}, ${g.to})` }}
                            />
                          );
                        })}
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <ColorRow label="From" value={draft.appearance.background.from} onChange={(from) => draft.appearance.background.type === 'gradient' && setBackground({ ...draft.appearance.background, from })} />
                        <ColorRow label="To" value={draft.appearance.background.to} onChange={(to) => draft.appearance.background.type === 'gradient' && setBackground({ ...draft.appearance.background, to })} />
                      </div>
                      <Slider label="Gradient angle" value={draft.appearance.background.angle} min={0} max={360} suffix="°" onChange={(angle) => draft.appearance.background.type === 'gradient' && setBackground({ ...draft.appearance.background, angle })} />
                    </>
                  ) : null}

                  {draft.appearance.background.type === 'glass' ? (
                    <ColorRow label="Tint colour" value={draft.appearance.background.tint} onChange={(tint) => setBackground({ type: 'glass', tint })} />
                  ) : null}

                  {draft.appearance.background.type === 'image' ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-12 w-16 flex-none items-center justify-center overflow-hidden rounded-lg border border-line bg-[#111118]">
                          {draft.appearance.background.assetId && urls[draft.appearance.background.assetId] ? (
                            <img src={urls[draft.appearance.background.assetId]} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <ImageIcon className="h-5 w-5 text-muted" aria-hidden="true" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1 text-xs leading-relaxed text-muted">
                          {draft.appearance.background.assetId ? 'Image stored locally in this browser.' : 'Upload a PNG, JPG, WebP, or GIF (up to 8 MB).'}
                        </div>
                        <label className={cx('inline-flex h-8 flex-none cursor-pointer items-center gap-1.5 rounded-md bg-accent px-3 text-xs font-semibold text-accent-fg transition-[filter] hover:brightness-110', bgUploading && 'pointer-events-none opacity-60')}>
                          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                          {bgUploading ? 'Saving…' : draft.appearance.background.assetId ? 'Replace' : 'Upload'}
                          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" onChange={(event) => void onBackgroundUpload(event)} aria-label="Upload button background image" />
                        </label>
                      </div>
                      {bgError ? (
                        <p className="text-xs font-medium text-danger" role="alert">
                          {bgError}
                        </p>
                      ) : null}
                      {draft.appearance.background.assetId ? (
                        <Slider
                          label="Dark overlay"
                          value={draft.appearance.background.overlay}
                          min={0}
                          max={90}
                          suffix="%"
                          onChange={(overlay) => draft.appearance.background.type === 'image' && setBackground({ ...draft.appearance.background, overlay })}
                        />
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>

              {/* Foreground colours */}
              <div className="space-y-3.5">
                <ColorRow label="Icon colour" value={draft.appearance.iconColor} onChange={(iconColor) => patchAppearance({ iconColor })} />
                <ColorRow label="Text colour" value={draft.appearance.textColor} onChange={(textColor) => patchAppearance({ textColor })} />
              </div>

              <div className="grid gap-3 rounded-xl border border-line bg-surface-3/40 p-3.5 sm:grid-cols-3">
                <Switch label="Show label" checked={draft.appearance.showLabel} onChange={(showLabel) => patchAppearance({ showLabel })} />
                <Switch label="Border" checked={draft.appearance.border} onChange={(border) => patchAppearance({ border })} />
                <Switch label="Shadow" checked={draft.appearance.shadow} onChange={(shadow) => patchAppearance({ shadow })} />
              </div>
            </>
          ) : null}

          {/* ------------------------------- ACTION ------------------------------ */}
          {section === 'action' ? (
            <>
              <div>
                <p className="field-label">What should happen when this button is clicked?</p>
                <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Action type">
                  {ACTION_TYPES.map((type) => {
                    const definition = ACTION_DEFINITIONS[type];
                    const active = draft.action.type === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => changeActionType(type)}
                        className={cx(
                          'flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all duration-150',
                          active ? 'border-accent bg-[color-mix(in_srgb,var(--accent)_13%,transparent)]' : 'border-line bg-surface-3/40 hover:border-line-strong hover:bg-surface-3/70',
                        )}
                      >
                        <span className={cx('mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-md', active ? 'bg-ink/15 text-ink' : 'bg-ink/[0.06] text-muted')}>
                          {type === 'open-url' ? <Globe className="h-3.5 w-3.5" aria-hidden="true" /> : type === 'open-page' ? <Layers className="h-3.5 w-3.5" aria-hidden="true" /> : type === 'launch-app' ? <Rocket className="h-3.5 w-3.5" aria-hidden="true" /> : type === 'copy-text' ? <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" /> : type === 'start-timer' ? <Timer className="h-3.5 w-3.5" aria-hidden="true" /> : <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[13px] font-semibold text-ink">{definition.label}</span>
                          <span className="mt-0.5 block text-[11.5px] leading-snug text-muted">{definition.description}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-line bg-surface-3/40 p-4">
                {draft.action.type === 'open-url' ? (
                  <div className="space-y-4">
                    <Field
                      label="Website address"
                      htmlFor="button-url"
                      error={urlError || undefined}
                      hint="Only http:// and https:// links are allowed. javascript:, data:, and file: links are rejected."
                    >
                      <Input
                        id="button-url"
                        value={draft.action.url}
                        onChange={(event) => {
                          patchAction({ url: event.target.value });
                          if (urlError) setUrlError('');
                        }}
                        placeholder="https://www.instagram.com/"
                        inputMode="url"
                        autoComplete="off"
                        spellCheck={false}
                        aria-invalid={Boolean(urlError)}
                      />
                    </Field>
                    <div>
                      <p className="field-label">Opening behaviour</p>
                      <Segmented
                        ariaLabel="Opening behaviour"
                        value={draft.action.target}
                        onChange={(target) => patchAction({ target })}
                        options={[
                          { value: 'new', label: 'New tab' },
                          { value: 'self', label: 'Current tab' },
                        ]}
                      />
                      <p className="mt-2 text-xs leading-relaxed text-muted">
                        {draft.action.target === 'new'
                          ? 'Opens in a standard browser tab using window.open with noopener and noreferrer. Pop-up blockers may ask for permission.'
                          : 'Navigates this tab away from FoundyDesk. Your workspace is saved first, so you can come back any time.'}
                      </p>
                    </div>
                  </div>
                ) : null}

                {draft.action.type === 'open-page' ? (
                  <Field label="Destination page" htmlFor="button-page" hint="Switches to this FoundyDesk page in the same tab.">
                    <Select
                      id="button-page"
                      value={draft.action.pageId ?? ''}
                      onChange={(event) => patchAction({ pageId: event.target.value || null })}
                    >
                      <option value="">Choose a page…</option>
                      {doc.pages.map((page) => (
                        <option key={page.id} value={page.id}>
                          {page.name}
                          {page.id === activePage.id ? ' (current)' : ''}
                        </option>
                      ))}
                    </Select>
                  </Field>
                ) : null}

                {draft.action.type === 'launch-app' ? (
                  <div className="space-y-3">
                    <Field label="DevFoundy application" htmlFor="button-app">
                      <Select id="button-app" value={draft.action.appId} onChange={(event) => patchAction({ appId: event.target.value })}>
                        {DEVFOUNDY_APPS.map((app) => (
                          <option key={app.id} value={app.id}>
                            {app.name}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    {(() => {
                      const app = getApp(draft.action.type === 'launch-app' ? draft.action.appId : '');
                      const configured = draft.action.type === 'launch-app' ? resolveAppUrl(draft.action.appId, doc.settings.appUrls) : null;
                      return (
                        <div className={cx('flex items-start gap-2.5 rounded-lg border p-3 text-xs leading-relaxed', configured ? 'border-line bg-surface-2 text-muted' : 'border-[color-mix(in_srgb,var(--warning_rgb,245_158_11)_45%,transparent)] bg-[rgba(245,158,11,0.1)] text-ink')}>
                          {configured ? <Check className="mt-0.5 h-3.5 w-3.5 flex-none text-[var(--success)]" aria-hidden="true" /> : <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-none text-[#F59E0B]" aria-hidden="true" />}
                          <div className="min-w-0 flex-1">
                            <p>{configured ? <>Opens <span className="font-mono break-all text-ink">{configured}</span> in a new tab.</> : <>{app?.name ?? 'This app'} has no destination URL yet. Add one so the button can launch it.</>}</p>
                            {!configured ? (
                              <button
                                type="button"
                                onClick={() => openPanel('apps')}
                                className="mt-1.5 font-semibold text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
                              >
                                Configure app URLs
                              </button>
                            ) : null}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                ) : null}

                {draft.action.type === 'copy-text' ? (
                  <div className="space-y-4">
                    <Field label="Text to copy" htmlFor="button-copy-text" hint="Copied to the clipboard when clicked. Use it for emails, addresses, commands, or snippets.">
                      <Textarea
                        id="button-copy-text"
                        value={draft.action.text}
                        maxLength={5000}
                        rows={4}
                        onChange={(event) => patchAction({ text: event.target.value })}
                        placeholder="hello@example.com"
                      />
                    </Field>
                    <Field label="Success message" htmlFor="button-copy-message" hint="Shown briefly after copying. Leave blank to use “Copied to clipboard”.">
                      <Input
                        id="button-copy-message"
                        value={draft.action.successMessage ?? ''}
                        maxLength={80}
                        onChange={(event) => patchAction({ successMessage: event.target.value })}
                        placeholder="Copied to clipboard"
                        autoComplete="off"
                      />
                    </Field>
                  </div>
                ) : null}

                {draft.action.type === 'start-timer' ? (
                  <div className="space-y-4">
                    <Field label="Duration (minutes)" htmlFor="button-timer-minutes" hint="Between 1 and 600 minutes. Starting a timer restarts it from the full duration.">
                      <Input
                        id="button-timer-minutes"
                        type="number"
                        min={1}
                        max={600}
                        value={draft.action.minutes}
                        onChange={(event) => {
                          const value = Math.max(1, Math.min(600, Math.round(Number(event.target.value) || 1)));
                          patchAction({ minutes: value });
                        }}
                        className="max-w-[140px]"
                      />
                    </Field>
                    <Field label="Timer widget to use" htmlFor="button-timer-widget" hint="If this page has no timer, clicking adds one automatically.">
                      <Select
                        id="button-timer-widget"
                        value={draft.action.widgetId ?? ''}
                        onChange={(event) => {
                          const value = event.target.value;
                          setDraft((current) => {
                            if (!current || current.action.type !== 'start-timer') return current;
                            const { widgetId: _removed, ...rest } = current.action;
                            return { ...current, action: value ? { ...rest, widgetId: value } : rest };
                          });
                        }}
                      >
                        <option value="">First timer on this page</option>
                        {timerWidgets.map((widget) => (
                          <option key={widget.id} value={widget.id}>
                            {widget.kind === 'widget' && widget.widgetType === 'timer' ? widget.config.title || 'Timer' : 'Timer'} ({widget.w}×{widget.h})
                          </option>
                        ))}
                      </Select>
                    </Field>
                  </div>
                ) : null}

                {draft.action.type === 'open-panel' ? (
                  <Field label="Panel" htmlFor="button-panel" hint="Opens a built-in FoundyDesk panel in this workspace.">
                    <Select id="button-panel" value={draft.action.panel} onChange={(event) => patchAction({ panel: event.target.value as PanelId })}>
                      {PANEL_OPTIONS.map((panel) => (
                        <option key={panel} value={panel}>
                          {PANEL_LABELS[panel]}
                        </option>
                      ))}
                    </Select>
                  </Field>
                ) : null}
              </div>
            </>
          ) : null}

          {/* ------------------------------ ADVANCED ----------------------------- */}
          {section === 'advanced' ? (
            <>
              <Field
                label="Keyboard shortcut"
                htmlFor="button-shortcut"
                error={shortcutError || undefined}
                hint="Optional. Click the field and press a combination with Ctrl, Cmd, or Alt. Press Backspace to clear, Escape to stop recording."
              >
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Keyboard className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                    <Input
                      id="button-shortcut"
                      readOnly
                      value={recording ? 'Press keys now…' : draft.advanced.shortcut || ''}
                      placeholder="Click to record a shortcut"
                      onFocus={() => {
                        setRecording(true);
                        setShortcutError('');
                      }}
                      onBlur={() => setRecording(false)}
                      onClick={() => setRecording(true)}
                      onKeyDown={recordShortcut}
                      className={cx('cursor-pointer pl-9 font-mono', recording && 'border-accent')}
                      aria-invalid={Boolean(shortcutError)}
                      aria-describedby="button-shortcut-hint"
                    />
                  </div>
                  {draft.advanced.shortcut ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        patchAdvanced({ shortcut: '' });
                        setShortcutError('');
                      }}
                    >
                      Clear
                    </Button>
                  ) : null}
                </div>
              </Field>
              {draft.advanced.shortcut && !shortcutHasRequiredModifier(draft.advanced.shortcut) ? (
                <p className="text-xs font-medium text-danger">Shortcuts need a modifier (Ctrl, Cmd, or Alt).</p>
              ) : null}

              <div className="space-y-4 rounded-xl border border-line bg-surface-3/40 p-3.5">
                <Switch
                  label="Hide from workspace"
                  description="Keeps the button in this page’s data and exports, but hides it from the canvas and command palette."
                  checked={draft.advanced.hidden}
                  onChange={(hidden) => patchAdvanced({ hidden })}
                />
                <div className="h-px bg-line" />
                <Switch
                  label="Ask for confirmation"
                  description="Shows a confirmation dialog before running the action."
                  checked={draft.advanced.confirm}
                  onChange={(confirm) => patchAdvanced({ confirm })}
                />
                {draft.advanced.confirm ? (
                  <Field label="Confirmation message" htmlFor="button-confirm-message">
                    <Input
                      id="button-confirm-message"
                      value={draft.advanced.confirmMessage}
                      maxLength={160}
                      onChange={(event) => patchAdvanced({ confirmMessage: event.target.value })}
                      placeholder="Open this destination?"
                      autoComplete="off"
                    />
                  </Field>
                ) : null}
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-line bg-surface-3/30 p-3.5 text-xs leading-relaxed text-muted">
                <AlertTriangle className="mt-0.5 h-4 w-4 flex-none text-accent" aria-hidden="true" />
                <p>
                  FoundyDesk buttons only run built-in, typed actions. Custom scripts, <span className="font-mono">javascript:</span> URLs, and remote code are never executed.
                  {draft.advanced.hidden ? ' This button is currently hidden from the workspace.' : ''}
                </p>
              </div>
            </>
          ) : null}
        </div>
      </Sheet>

      <IconPicker
        open={pickerOpen}
        value={draft.icon}
        onChange={(icon) => patch({ icon })}
        onClose={() => setPickerOpen(false)}
      />
    </>
  );
}

function structuredCloneSafe<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
