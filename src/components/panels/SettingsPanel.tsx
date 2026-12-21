import { useRef, useState, type ChangeEvent } from 'react';
import {
  Check,
  Database,
  Download,
  ExternalLink,
  LoaderCircle,
  Monitor,
  Palette,
  RotateCcw,
  Settings,
  TriangleAlert,
  Upload,
} from 'lucide-react';
import type { WorkspaceSettings } from '../../types/workspace';
import { APP_NAME, APP_VERSION, GITHUB_URL } from '../../lib/constants';
import { COLOR_SWATCHES, normalizeHex } from '../../lib/color';
import { createBackup, parseBackup } from '../../lib/validation';
import { updateSettings } from '../../state/mutations';
import { createInitialDoc, useWorkspace } from '../../state/WorkspaceContext';
import { useRuntime } from '../../state/RuntimeContext';
import { useAssets } from '../../state/AssetContext';
import { cx } from '../../lib/cx';
import { Sheet } from '../ui/Sheet';
import { Button, Segmented, Switch } from '../ui/primitives';

type Busy = '' | 'export' | 'import' | 'reset';

function formatTime(timestamp: number | null): string {
  if (!timestamp) return 'Not saved yet';
  return new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date(timestamp));
}

/** Workspace settings: appearance, canvas, backup/restore, and storage info. */
export function SettingsPanel() {
  const { activePanel, openPanel, showToast, requestConfirm } = useRuntime();
  const {
    doc,
    settings,
    commit,
    replaceDoc,
    saveNow,
    saveStatus,
    lastSavedAt,
    canUndo,
    canRedo,
    hydrated,
  } = useWorkspace();
  const { exportReferencedAssets, importAssets, urls: assetUrls } = useAssets();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<Busy>('');

  const open = activePanel === 'settings';
  const close = () => openPanel(null);

  const setSetting = <K extends keyof WorkspaceSettings>(key: K, value: WorkspaceSettings[K]) => {
    commit((current) => updateSettings(current, { [key]: value } as Partial<WorkspaceSettings>));
  };

  /* ------------------------------ Backup ------------------------------ */

  const exportBackup = async () => {
    if (busy) return;
    setBusy('export');
    try {
      const assets = await exportReferencedAssets(doc);
      const backup = createBackup(doc, assets);
      const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `foundydesk-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast(
        `Backup exported${assets.length > 0 ? ` with ${assets.length} image${assets.length === 1 ? '' : 's'}` : ''}`,
        { tone: 'success' },
      );
    } catch {
      showToast('Could not create the backup. Browser storage may be unavailable.', { tone: 'error' });
    } finally {
      setBusy('');
    }
  };

  const onImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || busy) return;
    if (file.size > 60 * 1024 * 1024) {
      showToast('That backup is too large (limit 60 MB).', { tone: 'error' });
      return;
    }
    setBusy('import');
    try {
      const text = await file.text();
      const parsed = parseBackup(text);
      if (!parsed.ok) {
        showToast(parsed.error, { tone: 'error' });
        return;
      }
      const { workspace, assets } = parsed.data;
      const confirmed = await requestConfirm({
        title: 'Replace this workspace?',
        message: `Importing “${file.name}” replaces your current pages, buttons, widgets, and settings with the backup${
          assets.length > 0 ? ` and restores ${assets.length} image${assets.length === 1 ? '' : 's'}` : ''
        }. Export a backup first if you might want to come back.`,
        confirmLabel: 'Import backup',
        tone: 'danger',
      });
      if (!confirmed) return;
      const imported = await importAssets(assets);
      replaceDoc(workspace);
      close();
      showToast(
        `Backup imported — ${workspace.pages.length} page${workspace.pages.length === 1 ? '' : 's'}${
          imported > 0 ? ` and ${imported} image${imported === 1 ? '' : 's'}` : ''
        }`,
        { tone: 'success' },
      );
    } catch {
      showToast('Could not read that file.', { tone: 'error' });
    } finally {
      setBusy('');
    }
  };

  const resetWorkspace = async () => {
    if (busy) return;
    const confirmed = await requestConfirm({
      title: 'Reset the whole workspace?',
      message:
        'Every page, button, widget, and setting will be replaced with the starter workspace. Uploaded images stay in browser storage but are no longer referenced. Export a backup first if you may want to restore your work.',
      confirmLabel: 'Reset workspace',
      tone: 'danger',
    });
    if (!confirmed) return;
    setBusy('reset');
    try {
      replaceDoc(createInitialDoc());
      close();
      showToast('Workspace reset to the starter pages', { tone: 'success' });
    } finally {
      setBusy('');
    }
  };

  const accent = normalizeHex(settings.accent);
  const elementCount = doc.pages.reduce((sum, page) => sum + page.elements.length, 0);
  const assetCount = Object.keys(assetUrls).length;

  return (
    <Sheet
      open={open}
      onClose={close}
      title="Settings"
      subtitle="Appearance, canvas behaviour, and your data."
      icon={<Settings className="h-5 w-5" aria-hidden="true" />}
      width="xl"
      testId="panel-settings"
    >
      <div className="space-y-6">
        {/* Appearance */}
        <section>
          <h3 className="section-label mb-2 flex items-center gap-1.5">
            <Palette className="h-3.5 w-3.5" aria-hidden="true" />
            Appearance
          </h3>
          <div className="space-y-4 rounded-2xl border border-line bg-surface-3/40 p-4">
            <div>
              <p className="field-label">Accent colour</p>
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Accent colour">
                {COLOR_SWATCHES.map((color) => {
                  const active = accent === color;
                  return (
                    <button
                      key={color}
                      type="button"
                      aria-label={`Accent ${color}`}
                      aria-pressed={active}
                      onClick={() => setSetting('accent', color)}
                      style={{ backgroundColor: color }}
                      className={cx(
                        'flex h-7 w-7 items-center justify-center rounded-lg border transition-transform hover:scale-110',
                        active ? 'border-white ring-2 ring-accent' : 'border-white/15',
                      )}
                    >
                      {active ? <Check className="h-3.5 w-3.5 text-white mix-blend-difference" aria-hidden="true" /> : null}
                    </button>
                  );
                })}
                <label className="ml-1 inline-flex items-center gap-2 text-xs font-medium text-muted">
                  <input
                    type="color"
                    aria-label="Custom accent colour"
                    value={accent}
                    onChange={(event) => setSetting('accent', normalizeHex(event.target.value, accent))}
                    className="h-8 w-10 cursor-pointer rounded-lg border border-line bg-transparent p-0.5"
                  />
                  <span className="font-mono">{accent}</span>
                </label>
              </div>
            </div>
            <div>
              <p className="field-label">Theme</p>
              <Segmented<'dark' | 'light'>
                ariaLabel="Theme"
                value={settings.theme}
                onChange={(theme) => setSetting('theme', theme)}
                options={[
                  { value: 'dark', label: 'Dark' },
                  { value: 'light', label: 'Light' },
                ]}
              />
              <p className="mt-2 text-xs leading-relaxed text-muted">
                The theme applies to panels and menus. Wallpapers stay as you chose them, so pick a darker wallpaper if text is hard to read in light
                mode.
              </p>
            </div>
          </div>
        </section>

        {/* Canvas */}
        <section>
          <h3 className="section-label mb-2 flex items-center gap-1.5">
            <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
            Canvas & motion
          </h3>
          <div className="space-y-4 rounded-2xl border border-line bg-surface-3/40 p-4">
            <Switch
              label="Show grid guides in edit mode"
              description="A subtle grid that lines up with where elements snap when you drag them."
              checked={settings.showGrid}
              onChange={(value) => setSetting('showGrid', value)}
            />
            <div className="h-px bg-line" />
            <Switch
              label="Reduce motion"
              description="Turns off fades, slides, and animations across the interface."
              checked={settings.reduceMotion}
              onChange={(value) => setSetting('reduceMotion', value)}
            />
          </div>
        </section>

        {/* Data */}
        <section>
          <h3 className="section-label mb-2 flex items-center gap-1.5">
            <Database className="h-3.5 w-3.5" aria-hidden="true" />
            Backup & restore
          </h3>
          <div className="space-y-3 rounded-2xl border border-line bg-surface-3/40 p-4">
            <p className="text-xs leading-relaxed text-muted">
              Everything lives in this browser only. Export a backup file to move your workspace to another browser or device, or to keep a safe copy
              before clearing site data.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => void exportBackup()} disabled={busy !== ''} data-testid="export-backup">
                {busy === 'export' ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Download className="h-4 w-4" aria-hidden="true" />}
                Export backup
              </Button>
              <Button variant="secondary" onClick={() => fileRef.current?.click()} disabled={busy !== ''} data-testid="import-backup">
                {busy === 'import' ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Upload className="h-4 w-4" aria-hidden="true" />}
                Import backup
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="sr-only"
                data-testid="import-backup-file"
                onChange={(event) => void onImportFile(event)}
              />
            </div>
            <div className="h-px bg-line" />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink">Reset workspace</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">Start fresh with the four starter pages. You’ll be asked to confirm first.</p>
              </div>
              <Button variant="danger" size="sm" onClick={() => void resetWorkspace()} disabled={busy !== ''} data-testid="reset-workspace">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset…
              </Button>
            </div>
          </div>
        </section>

        {/* Storage status */}
        <section>
          <h3 className="section-label mb-2">Storage</h3>
          <dl className="grid gap-2 rounded-2xl border border-line bg-surface-3/40 p-4 text-[13px] sm:grid-cols-2">
            <div className="flex items-center justify-between gap-3 sm:col-span-2">
              <dt className="text-muted">Autosave</dt>
              <dd className="flex items-center gap-1.5 font-semibold">
                {!hydrated ? (
                  <>
                    <LoaderCircle className="h-3.5 w-3.5 animate-spin text-muted" aria-hidden="true" />
                    <span className="text-muted">Loading workspace…</span>
                  </>
                ) : saveStatus === 'saving' ? (
                  <>
                    <LoaderCircle className="h-3.5 w-3.5 animate-spin text-muted" aria-hidden="true" />
                    <span className="text-muted">Saving…</span>
                  </>
                ) : saveStatus === 'error' ? (
                  <>
                    <TriangleAlert className="h-3.5 w-3.5 text-danger" aria-hidden="true" />
                    <span className="text-danger">Last save failed — storage may be full</span>
                  </>
                ) : (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />
                    <span className="text-ink">{saveStatus === 'saved' ? `Saved at ${formatTime(lastSavedAt)}` : 'Autosave is on'}</span>
                  </>
                )}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Workspace</dt>
              <dd className="font-semibold text-ink">
                {doc.pages.length} page{doc.pages.length === 1 ? '' : 's'} · {elementCount} element{elementCount === 1 ? '' : 's'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Stored images</dt>
              <dd className="font-semibold text-ink">{assetCount}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Undo history</dt>
              <dd className="font-semibold text-ink">
                {canUndo ? 'Can undo' : 'Nothing to undo'} · {canRedo ? 'can redo' : 'nothing to redo'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Storage</dt>
              <dd className="font-semibold text-ink">This browser only (IndexedDB)</dd>
            </div>
            <div className="sm:col-span-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={saveStatus === 'saving'}
                onClick={() => {
                  void saveNow().then((ok) =>
                    showToast(ok ? 'Workspace saved' : 'Could not save. Browser storage may be full or unavailable.', {
                      tone: ok ? 'success' : 'error',
                    }),
                  );
                }}
              >
                Save now
              </Button>
            </div>
          </dl>
        </section>

        {/* About */}
        <section className="flex flex-wrap items-center justify-between gap-2 px-1 pb-1 text-xs text-muted">
          <span>
            {APP_NAME} <span className="font-mono">v{APP_VERSION}</span> · part of the DevFoundy ecosystem
          </span>
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-accent hover:underline">
            Source on GitHub
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </section>
      </div>
    </Sheet>
  );
}
