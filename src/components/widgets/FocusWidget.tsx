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
    <div className="relative flex h-full w-full flex-col justify-between gap-3 overflow-hidden rounded-[22px] border border-white/10 bg-[rgba(14,14,20,0.55)] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_18px_40px_-24px_rgba(0,0,0,0.65)] backdrop-blur-xl">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full opacity-50 blur-2xl"
        style={{ background: 'radial-gradient(circle, rgba(34,197,94,0.55), transparent 70%)' }}
      />
      <div className="relative flex min-w-0 items-start gap-3">
        <div className="flex h-10 w-10 flex-none items-center justify-center rounded-2xl bg-[linear-gradient(140deg,#34D399,#047857)] text-white shadow-lg">
          <Timer className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-white/45">FoundyFocus</p>
          <h3 className="mt-0.5 text-[15px] font-bold leading-snug tracking-[-0.01em] text-white">{config.headline || 'Make room for deep work.'}</h3>
        </div>
      </div>

      <div className="relative flex flex-wrap items-center gap-2" data-no-drag="true">
        <button
          type="button"
          onClick={() => void runAction({ type: 'launch-app', appId: 'foundyfocus' })}
          className="flex h-9 items-center gap-1.5 rounded-xl bg-accent px-3.5 text-[12.5px] font-bold text-accent-fg transition-[filter,transform] duration-150 hover:brightness-110 active:scale-95"
        >
          {configuredUrl ? 'Launch FoundyFocus' : 'Set up FoundyFocus'}
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <span className="text-[11px] font-medium text-white/45">
          {configuredUrl ? 'Opens in a new tab' : 'Needs a destination URL'}
        </span>
      </div>
    </div>
  );
}
