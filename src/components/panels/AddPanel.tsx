import { useState, type ReactNode } from 'react';
import { LayoutGrid, Plus } from 'lucide-react';
import type { IconRef } from '../../types/workspace';
import { ACTION_DEFINITIONS } from '../../lib/actions';
import { BUTTON_PRESETS } from '../../lib/buttonDefaults';
import { WIDGET_CATALOG, WIDGET_TYPES } from '../../widgets/catalog';
import { STARTER_TEMPLATES, createPageFromTemplate } from '../../lib/templates';
import { addPage } from '../../state/mutations';
import { useWorkspace } from '../../state/WorkspaceContext';
import { useRuntime } from '../../state/RuntimeContext';
import { cx } from '../../lib/cx';
import { IconGlyph } from '../IconGlyph';
import { Sheet } from '../ui/Sheet';
import { Segmented } from '../ui/primitives';

type AddTab = 'buttons' | 'widgets' | 'templates';

const FALLBACK_ICON: IconRef = { type: 'lucide', name: 'Sparkles' };

function CardButton({ onClick, testId, children }: { onClick: () => void; testId?: string; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      className={cx(
        'group flex w-full items-center gap-3 rounded-2xl border border-line bg-surface-3/40 p-3 text-left transition-all duration-150',
        'hover:-translate-y-0.5 hover:border-accent/60 hover:bg-surface-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
      )}
    >
      {children}
    </button>
  );
}

/** "Add to workspace" sheet: custom buttons, widgets, and starter templates. */
export function AddPanel() {
  const { activePanel, openPanel, addButton, addWidget, showToast } = useRuntime();
  const { commit } = useWorkspace();
  const [tab, setTab] = useState<AddTab>('buttons');

  const addTemplate = (templateId: string) => {
    const template = STARTER_TEMPLATES.find((item) => item.id === templateId);
    if (!template) return;
    const page = createPageFromTemplate(template.id);
    commit((doc) => addPage(doc, page, true));
    showToast(`New page created from the ${template.name} template`, { tone: 'success' });
    openPanel(null);
  };

  return (
    <Sheet
      open={activePanel === 'add'}
      onClose={() => openPanel(null)}
      title="Add to workspace"
      subtitle="Buttons, widgets, and ready-made pages for your desk."
      icon={<Plus className="h-5 w-5" aria-hidden="true" />}
      width="lg"
      testId="panel-add"
    >
      <Segmented<AddTab>
        ariaLabel="What to add"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'buttons', label: 'Buttons' },
          { value: 'widgets', label: 'Widgets' },
          { value: 'templates', label: 'Templates' },
        ]}
      />

      {tab === 'buttons' ? (
        <div className="mt-4">
          <p className="mb-3 text-xs leading-relaxed text-muted">
            Every button is fully customisable — icon, colour, shape, and what it does. Pick a starting point and the editor opens right away.
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {BUTTON_PRESETS.map((preset) => {
              const icon = preset.config.icon ?? FALLBACK_ICON;
              const actionLabel = preset.config.action ? ACTION_DEFINITIONS[preset.config.action.type].label : 'Action';
              return (
                <CardButton key={preset.id} onClick={() => addButton(preset.id)} testId={`add-button-preset-${preset.id}`}>
                  <span className="flex h-11 w-11 flex-none items-center justify-center rounded-2xl bg-[color-mix(in_srgb,var(--accent)_18%,transparent)] text-accent">
                    <IconGlyph icon={icon} className="h-5 w-5" emojiClassName="text-[22px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-ink">{preset.label}</span>
                    <span className="mt-0.5 block truncate text-xs text-muted">
                      {preset.config.description || actionLabel} · {preset.size.w}×{preset.size.h}
                    </span>
                  </span>
                  <Plus className="h-4 w-4 flex-none text-muted transition-colors group-hover:text-accent" aria-hidden="true" />
                </CardButton>
              );
            })}
          </div>
        </div>
      ) : null}

      {tab === 'widgets' ? (
        <div className="mt-4">
          <p className="mb-3 text-xs leading-relaxed text-muted">Widgets show live information or quick controls. Drag them anywhere once they’re on the canvas.</p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {WIDGET_TYPES.map((type) => {
              const item = WIDGET_CATALOG[type];
              return (
                <CardButton key={type} onClick={() => addWidget(type)} testId={`add-widget-${type}`}>
                  <span className="flex h-11 w-11 flex-none items-center justify-center rounded-2xl bg-surface-3 text-ink">
                    <IconGlyph icon={{ type: 'lucide', name: item.icon }} className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-ink">{item.name}</span>
                    <span className="mt-0.5 line-clamp-2 block text-xs leading-snug text-muted">{item.description}</span>
                  </span>
                  <Plus className="h-4 w-4 flex-none text-muted transition-colors group-hover:text-accent" aria-hidden="true" />
                </CardButton>
              );
            })}
          </div>
        </div>
      ) : null}

      {tab === 'templates' ? (
        <div className="mt-4">
          <p className="mb-3 text-xs leading-relaxed text-muted">
            Templates add a brand-new page to your workspace. Your existing pages are never touched.
          </p>
          <div className="space-y-2.5">
            {STARTER_TEMPLATES.map((template) => (
              <CardButton key={template.id} onClick={() => addTemplate(template.id)} testId={`add-template-${template.id}`}>
                <span
                  className="flex h-11 w-11 flex-none items-center justify-center rounded-2xl text-white"
                  style={{ background: `linear-gradient(140deg, ${template.accent}, color-mix(in srgb, ${template.accent} 55%, #000))` }}
                >
                  <IconGlyph icon={{ type: 'lucide', name: template.icon }} className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-ink">{template.name}</span>
                  <span className="mt-0.5 line-clamp-2 block text-xs leading-snug text-muted">{template.description}</span>
                </span>
                <LayoutGrid className="h-4 w-4 flex-none text-muted transition-colors group-hover:text-accent" aria-hidden="true" />
              </CardButton>
            ))}
          </div>
        </div>
      ) : null}
    </Sheet>
  );
}
