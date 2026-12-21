import { ArrowUpRight, Timer } from 'lucide-react';
import { resolveAppUrl } from '../../lib/apps';
import { useRuntime } from '../../state/RuntimeContext';
import { useWorkspace } from '../../state/WorkspaceContext';
import type { WidgetProps } from './types';

/** Quick launch into FoundyFocus. Shows clearly when the destination needs configuring. */
export function FocusWidget({ config }: WidgetProps<'focus'>) {
  const { runAction } = useRuntime();
  const { settings } = useWorkspace();
  const configuredUrl = resolveAppUrl('foundyfocus', settings.appUrls);

  return (
    <div className="relative flex h-full w-full flex-col justify-between gap-3 overflow-hidden fd-card p-4">
      <div className="relative flex min-w-0 items-start gap-3">
        <div className="flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-[color-mix(in_srgb,#10B981_16%,transparent)] text-[#10B981]">
          <Timer className="h-4.5 w-4.5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted">FoundyFocus</p>
          <h3 className="mt-0.5 text-[14px] font-medium leading-snug tracking-[-0.01em] text-ink">{config.headline || 'Make room for deep work.'}</h3>
        </div>
      </div>

      <div className="relative flex flex-wrap items-center gap-2" data-no-drag="true">
        <button
          type="button"
          onClick={() => void runAction({ type: 'launch-app', appId: 'foundyfocus' })}
          className="flex h-9 items-center gap-1.5 rounded-md bg-ink/10 px-3 text-[12.5px] font-medium text-ink transition-[background-color,transform] duration-150 hover:bg-ink/15 active:scale-95"
        >
          {configuredUrl ? 'Launch FoundyFocus' : 'Set up FoundyFocus'}
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <span className="text-[11px] font-medium text-ink/45">
          {configuredUrl ? 'Opens in a new tab' : 'Needs a destination URL'}
        </span>
      </div>
    </div>
  );
}
