import { useState } from 'react';
import { CheckCircle2, ExternalLink, Rocket, Save, TriangleAlert } from 'lucide-react';
import { DEVFOUNDY_APPS, resolveAppUrl } from '../../lib/apps';
import { sanitizeUrl } from '../../lib/url';
import { updateSettings } from '../../state/mutations';
import { useWorkspace } from '../../state/WorkspaceContext';
import { useRuntime } from '../../state/RuntimeContext';
import { cx } from '../../lib/cx';
import { IconGlyph } from '../IconGlyph';
import { Sheet } from '../ui/Sheet';
import { Button, Field, Input } from '../ui/primitives';

/**
 * DevFoundy apps hub. Destinations are never hardcoded: each app needs a URL
 * configured here (or supplied at build time), and unconfigured apps explain
 * exactly what to do.
 */
export function AppsPanel() {
  const { activePanel } = useRuntime();
  if (activePanel !== 'apps') return null;
  return <AppsSheet />;
}

function AppsSheet() {
  const { openPanel, runAction, showToast } = useRuntime();
  const { settings, commit } = useWorkspace();
  const [draft, setDraft] = useState<Record<string, string>>(() => ({ ...settings.appUrls }));
  const [errors, setErrors] = useState<Record<string, string>>({});

  const close = () => openPanel(null);

  const setUrl = (appId: string, value: string) => {
    setDraft((current) => ({ ...current, [appId]: value }));
    if (errors[appId]) {
      setErrors((current) => {
        const next = { ...current };
        delete next[appId];
        return next;
      });
    }
  };

  const save = () => {
    const nextErrors: Record<string, string> = {};
    const cleaned: Record<string, string> = {};
    for (const app of DEVFOUNDY_APPS) {
      const raw = (draft[app.id] ?? '').trim();
      if (!raw) {
        cleaned[app.id] = '';
        continue;
      }
      const safe = sanitizeUrl(raw);
      if (!safe) nextErrors[app.id] = 'Enter a full http:// or https:// address.';
      else cleaned[app.id] = safe;
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    commit((doc) => updateSettings(doc, { appUrls: { ...doc.settings.appUrls, ...cleaned } }));
    showToast('App destinations saved', { tone: 'success' });
    close();
  };

  return (
    <Sheet
      open
      onClose={close}
      title="DevFoundy Apps"
      subtitle="Connect each app by pasting its deployed address. Nothing is hardcoded."
      icon={<Rocket className="h-5 w-5" aria-hidden="true" />}
      width="xl"
      testId="panel-apps"
      footer={
        <div className="flex items-center justify-between gap-2">
          <p className="hidden text-xs text-muted sm:block">Leave an app blank if you don’t use it.</p>
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button variant="primary" onClick={save} data-testid="apps-save">
              <Save className="h-4 w-4" aria-hidden="true" />
              Save destinations
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-3">
        {DEVFOUNDY_APPS.map((app) => {
          const savedUrl = resolveAppUrl(app.id, settings.appUrls);
          const draftUrl = (draft[app.id] ?? '').trim();
          const dirty = draftUrl !== (settings.appUrls[app.id] ?? '');
          const error = errors[app.id];
          return (
            <section key={app.id} className="rounded-xl border border-line bg-surface-3/40 p-3.5" data-testid={`app-card-${app.id}`}>
              <div className="flex items-start gap-3">
                <span
                  className="flex h-11 w-11 flex-none items-center justify-center rounded-xl text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]"
                  style={{ background: `linear-gradient(140deg, ${app.from}, ${app.to})` }}
                >
                  <IconGlyph icon={{ type: 'lucide', name: app.icon }} className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <h3 className="text-sm font-semibold text-ink">{app.name}</h3>
                    {savedUrl ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--success)_16%,transparent)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--success)]">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Configured
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-surface-3 px-2 py-0.5 text-[10.5px] font-semibold text-muted">
                        <TriangleAlert className="h-3 w-3" aria-hidden="true" />
                        Needs URL
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">{app.tagline}</p>
                </div>
              </div>

              <div className="mt-3 flex items-end gap-2">
                <Field
                  className="min-w-0 flex-1"
                  label={`${app.name} URL`}
                  htmlFor={`app-url-${app.id}`}
                  error={error}
                  hint={!savedUrl && !dirty && !error ? app.docsHint : undefined}
                >
                  <Input
                    id={`app-url-${app.id}`}
                    value={draft[app.id] ?? ''}
                    placeholder="https://your-deployment.example"
                    inputMode="url"
                    spellCheck={false}
                    autoComplete="off"
                    aria-invalid={Boolean(error)}
                    onChange={(event) => setUrl(app.id, event.target.value)}
                  />
                </Field>
                <Button
                  variant="secondary"
                  disabled={!savedUrl}
                  onClick={() => void runAction({ type: 'launch-app', appId: app.id })}
                  title={savedUrl ? `Open ${app.name}` : 'Save a URL first'}
                  aria-label={`Launch ${app.name}`}
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  Launch
                </Button>
              </div>
              {savedUrl && dirty ? (
                <p className={cx('mt-1.5 text-xs font-medium text-muted')}>Save to apply the new address — Launch uses the saved one.</p>
              ) : null}
            </section>
          );
        })}
      </div>
    </Sheet>
  );
}
