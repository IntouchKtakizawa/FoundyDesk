import { useRef, useState, type ChangeEvent } from 'react';
import { Image as ImageIcon, ImagePlus, Palette, RotateCcw, Wand2 } from 'lucide-react';
import type { BackgroundConfig } from '../../types/workspace';
import { MAX_WALLPAPER_ASSET_BYTES } from '../../lib/constants';
import { WALLPAPER_PRESETS } from '../../lib/wallpapers';
import { sanitizeBackground } from '../../lib/validation';
import { updatePage, updateSettings } from '../../state/mutations';
import { useWorkspace } from '../../state/WorkspaceContext';
import { useRuntime } from '../../state/RuntimeContext';
import { useAssets } from '../../state/AssetContext';
import { cx } from '../../lib/cx';
import { WallpaperLayer } from '../canvas/WallpaperLayer';
import { Sheet } from '../ui/Sheet';
import { Button, Segmented, Slider } from '../ui/primitives';

type Scope = 'workspace' | 'page';
type Kind = BackgroundConfig['type'];

const SOLID_COLORS = ['#0B0B0F', '#14141B', '#1E1B2E', '#2A1B12', '#0F2027', '#12261C', '#1F1424', '#2B1218'];

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function withKind(current: BackgroundConfig, kind: Kind): BackgroundConfig {
  switch (kind) {
    case 'preset':
      return current.type === 'preset' ? current : { type: 'preset', presetId: 'ember-dusk', blur: current.blur, dim: current.dim };
    case 'color':
      return current.type === 'color' ? current : { type: 'color', color: '#12121A', blur: current.blur, dim: current.dim };
    case 'gradient':
      return current.type === 'gradient'
        ? current
        : { type: 'gradient', from: '#FF9A3D', to: '#E05F00', angle: 135, blur: current.blur, dim: current.dim };
    case 'image':
      return current.type === 'image' ? current : { type: 'image', assetId: '', blur: 0, dim: 35, fit: 'cover' };
    default:
      return current;
  }
}

/** Wallpaper studio: presets, colours, gradients, and uploaded images, for the workspace or a single page. */
export function BackgroundPanel() {
  const { activePanel } = useRuntime();
  if (activePanel !== 'background') return null;
  return <BackgroundSheet />;
}

function BackgroundSheet() {
  const { activePage, settings, commit } = useWorkspace();
  const { openPanel, showToast } = useRuntime();
  const { addImage } = useAssets();
  const fileRef = useRef<HTMLInputElement>(null);

  const [scope, setScope] = useState<Scope>('workspace');
  const [draft, setDraft] = useState<BackgroundConfig>(() => clone(scope === 'workspace' ? settings.background : (activePage.background ?? settings.background)));
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);

  const close = () => openPanel(null);

  const changeScope = (next: Scope) => {
    setScope(next);
    setUploadError('');
    setDraft(clone(next === 'workspace' ? settings.background : (activePage.background ?? settings.background)));
  };

  const update = (patch: Record<string, unknown>) => setDraft((current) => ({ ...current, ...patch } as BackgroundConfig));

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploadError('');
    setUploading(true);
    const result = await addImage(file, MAX_WALLPAPER_ASSET_BYTES);
    setUploading(false);
    if (!result.ok) {
      setUploadError(result.error);
      return;
    }
    setDraft((current) => ({
      ...current,
      type: 'image',
      assetId: result.id,
      blur: Math.min(current.blur, 12),
      dim: Math.max(current.dim, 25),
      fit: 'cover',
    }));
  };

  const apply = () => {
    if (draft.type === 'image' && !draft.assetId) {
      setUploadError('Upload an image before applying this wallpaper.');
      return;
    }
    const next = sanitizeBackground(draft);
    if (scope === 'workspace') {
      commit((doc) => updateSettings(doc, { background: next }));
      showToast('Workspace wallpaper updated', { tone: 'success' });
    } else {
      commit((doc) => updatePage(doc, activePage.id, (page) => ({ ...page, background: next })));
      showToast(`Wallpaper applied to “${activePage.name}”`, { tone: 'success' });
    }
    close();
  };

  const inheritWorkspace = () => {
    commit((doc) => updatePage(doc, activePage.id, (page) => ({ ...page, background: null })));
    showToast(`“${activePage.name}” now follows the workspace wallpaper`, { tone: 'success' });
    close();
  };

  const hasPageOverride = activePage.background !== null;
  const currentImageAssetId = draft.type === 'image' ? draft.assetId : '';

  return (
    <Sheet
      open
      onClose={close}
      title="Wallpaper"
      subtitle="Make it yours. A preview updates as you choose."
      icon={<Palette className="h-5 w-5" aria-hidden="true" />}
      width="xl"
      testId="panel-background"
      footer={
        <div className="flex items-center justify-between gap-2">
          {scope === 'page' ? (
            <Button variant="ghost" size="sm" disabled={!hasPageOverride} onClick={inheritWorkspace} title="Remove this page’s own wallpaper">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Use workspace wallpaper
            </Button>
          ) : (
            <span className="hidden text-xs text-muted sm:inline">Changes preview live above.</span>
          )}
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button variant="primary" onClick={apply} data-testid="background-apply">
              <Wand2 className="h-4 w-4" aria-hidden="true" />
              {scope === 'workspace' ? 'Apply to workspace' : `Apply to “${activePage.name}”`}
            </Button>
          </div>
        </div>
      }
    >
      <div>
        <p className="field-label">Apply to</p>
        <Segmented<Scope>
          ariaLabel="Wallpaper scope"
          value={scope}
          onChange={changeScope}
          options={[
            { value: 'workspace', label: 'Whole workspace' },
            { value: 'page', label: `Only “${activePage.name}”` },
          ]}
        />
        {scope === 'page' ? (
          <p className="mt-2 text-xs leading-relaxed text-muted">
            {hasPageOverride
              ? 'This page has its own wallpaper. Other pages keep the workspace wallpaper.'
              : 'This page currently follows the workspace wallpaper. Applying a new background gives this page its own.'}
          </p>
        ) : null}
      </div>

      {/* Live preview */}
      <div className="relative mt-4 h-36 overflow-hidden rounded-2xl border border-line" data-testid="background-preview">
        <WallpaperLayer background={draft} />
        <div className="absolute inset-x-4 bottom-4 flex items-end gap-2">
          <span className="h-9 w-24 rounded-xl border border-white/25 bg-white/15 backdrop-blur-md" />
          <span className="h-9 w-9 rounded-xl border border-white/25 bg-[color-mix(in_srgb,var(--accent)_80%,transparent)]" />
          <span className="h-9 flex-1 rounded-xl border border-white/20 bg-white/10 backdrop-blur-md" />
        </div>
        <span className="absolute left-3 top-3 rounded-full border border-white/15 bg-black/35 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.12em] text-white/80 backdrop-blur-md">
          Preview
        </span>
      </div>

      <div className="mt-4 space-y-4">
        <div>
          <p className="field-label">Style</p>
          <Segmented<Kind>
            ariaLabel="Wallpaper style"
            value={draft.type}
            onChange={(kind) => {
              setUploadError('');
              setDraft((current) => withKind(current, kind));
            }}
            options={[
              { value: 'preset', label: 'Curated' },
              { value: 'color', label: 'Solid' },
              { value: 'gradient', label: 'Gradient' },
              { value: 'image', label: 'Image' },
            ]}
          />
        </div>

        {draft.type === 'preset' ? (
          <div>
            <p className="field-label">Curated wallpapers</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {WALLPAPER_PRESETS.map((preset) => {
                const active = draft.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => update({ presetId: preset.id })}
                    className={cx(
                      'group overflow-hidden rounded-2xl border-2 text-left transition-all duration-150',
                      active ? 'border-accent shadow-[0_8px_26px_-10px_color-mix(in_srgb,var(--accent)_80%,transparent)]' : 'border-transparent hover:border-line-strong',
                    )}
                  >
                    <span className="block h-16 w-full" style={{ background: preset.css }} aria-hidden="true" />
                    <span className="block bg-surface-2 px-2.5 py-1.5">
                      <span className="block truncate text-xs font-bold text-ink">{preset.name}</span>
                      <span className="block truncate text-[10.5px] text-muted">{preset.mood}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {draft.type === 'color' ? (
          <div>
            <p className="field-label">Colour</p>
            <div className="flex flex-wrap items-center gap-1.5">
              {SOLID_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Colour ${color}`}
                  aria-pressed={draft.color.toUpperCase() === color}
                  onClick={() => update({ color })}
                  style={{ backgroundColor: color }}
                  className={cx(
                    'h-8 w-8 rounded-xl border transition-transform hover:scale-110',
                    draft.color.toUpperCase() === color ? 'border-white ring-2 ring-accent' : 'border-white/15',
                  )}
                />
              ))}
              <input
                type="color"
                aria-label="Custom background colour"
                value={draft.color}
                onChange={(event) => update({ color: event.target.value })}
                className="h-8 w-10 cursor-pointer rounded-xl border border-line bg-transparent p-0.5"
              />
            </div>
          </div>
        ) : null}

        {draft.type === 'gradient' ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="field-label">From</p>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Gradient start colour"
                  value={draft.from}
                  onChange={(event) => update({ from: event.target.value })}
                  className="h-9 w-12 cursor-pointer rounded-xl border border-line bg-transparent p-0.5"
                />
                <span className="font-mono text-xs text-muted">{draft.from.toUpperCase()}</span>
              </div>
            </div>
            <div>
              <p className="field-label">To</p>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Gradient end colour"
                  value={draft.to}
                  onChange={(event) => update({ to: event.target.value })}
                  className="h-9 w-12 cursor-pointer rounded-xl border border-line bg-transparent p-0.5"
                />
                <span className="font-mono text-xs text-muted">{draft.to.toUpperCase()}</span>
              </div>
            </div>
            <div className="sm:col-span-2">
              <Slider label="Angle" value={draft.angle} min={0} max={360} step={5} suffix="°" onChange={(angle) => update({ angle })} />
            </div>
          </div>
        ) : null}

        {draft.type === 'image' ? (
          <div>
            <p className="field-label">Image</p>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="sr-only"
              data-testid="background-file"
              onChange={(event) => void onFile(event)}
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" onClick={() => fileRef.current?.click()} disabled={uploading}>
                <ImagePlus className="h-4 w-4" aria-hidden="true" />
                {uploading ? 'Uploading…' : currentImageAssetId ? 'Replace image' : 'Upload image'}
              </Button>
              <span className="text-xs text-muted">PNG, JPG, WebP, or GIF · up to 8 MB · stored only in this browser</span>
            </div>
            {uploadError ? (
              <p role="alert" className="mt-2 text-xs font-medium text-danger">
                {uploadError}
              </p>
            ) : null}
            {currentImageAssetId ? (
              <div className="mt-3">
                <p className="field-label">Image fit</p>
                <Segmented<'cover' | 'contain'>
                  ariaLabel="Image fit"
                  value={draft.fit}
                  onChange={(fit) => update({ fit })}
                  options={[
                    { value: 'cover', label: 'Fill the screen' },
                    { value: 'contain', label: 'Show the whole image' },
                  ]}
                />
              </div>
            ) : (
              <p className="mt-3 flex items-center gap-2 rounded-xl border border-dashed border-line-strong px-3 py-2.5 text-xs text-muted">
                <ImageIcon className="h-4 w-4 flex-none" aria-hidden="true" />
                No image chosen yet — upload one to preview it here.
              </p>
            )}
          </div>
        ) : null}

        <div className="grid gap-4 rounded-2xl border border-line bg-surface-3/40 p-3.5 sm:grid-cols-2">
          <Slider label="Blur" value={draft.blur} min={0} max={40} suffix="px" onChange={(blur) => update({ blur })} />
          <Slider label="Dim" value={draft.dim} min={0} max={85} suffix="%" onChange={(dim) => update({ dim })} />
        </div>
      </div>
    </Sheet>
  );
}
