import { ArrowUpRight, CheckCircle2, Circle, ClipboardList } from 'lucide-react';
import { resolveAppUrl } from '../../lib/apps';
import { useRuntime } from '../../state/RuntimeContext';
import { useWorkspace } from '../../state/WorkspaceContext';
import type { WidgetProps } from './types';

interface OpenTask {
  id: string;
  text: string;
  pageName: string;
}

/** Live summary of local to-do widgets, plus a clearly-labelled FoundyTask launch button. */
export function TaskSummaryWidget({ config }: WidgetProps<'taskSummary'>) {
  const { pages, settings } = useWorkspace();
  const { runAction } = useRuntime();

  let total = 0;
  let done = 0;
  const openTasks: OpenTask[] = [];
  for (const page of pages) {
    for (const element of page.elements) {
      if (element.kind !== 'widget' || element.widgetType !== 'todo') continue;
      for (const task of element.config.tasks) {
        total += 1;
        if (task.done) done += 1;
        else openTasks.push({ id: task.id, text: task.text, pageName: page.name });
      }
    }
  }
  const open = total - done;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  const hasFoundyTask = Boolean(resolveAppUrl('foundytask', settings.appUrls));

  return (
    <div className="flex h-full w-full flex-col gap-2.5 rounded-[22px] border border-white/10 bg-[rgba(14,14,20,0.52)] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_18px_40px_-24px_rgba(0,0,0,0.65)] backdrop-blur-xl">
      <div className="flex flex-none items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <ClipboardList className="h-4 w-4 flex-none text-accent" aria-hidden="true" />
          <h3 className="truncate text-[13px] font-bold tracking-[-0.01em] text-white">{config.title || 'Task summary'}</h3>
        </div>
        <span className="flex-none rounded-md bg-white/8 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.1em] text-white/50">Local</span>
      </div>

      <div className="grid flex-none grid-cols-3 gap-1.5">
        <div className="rounded-xl border border-white/8 bg-white/[0.045] px-2.5 py-2">
          <p className="font-mono text-[19px] font-semibold leading-none tabular-nums text-white">{open}</p>
          <p className="mt-1 truncate text-[10.5px] font-semibold uppercase tracking-[0.08em] text-white/45">Open</p>
        </div>
        <div className="rounded-xl border border-white/8 bg-white/[0.045] px-2.5 py-2">
          <p className="font-mono text-[19px] font-semibold leading-none tabular-nums text-white">{done}</p>
          <p className="mt-1 truncate text-[10.5px] font-semibold uppercase tracking-[0.08em] text-white/45">Done</p>
        </div>
        <div className="rounded-xl border border-white/8 bg-white/[0.045] px-2.5 py-2">
          <p className="font-mono text-[19px] font-semibold leading-none tabular-nums text-accent">{percent}%</p>
          <p className="mt-1 truncate text-[10.5px] font-semibold uppercase tracking-[0.08em] text-white/45">Complete</p>
        </div>
      </div>

      <div className="h-1 flex-none overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label="Overall task completion">
        <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${percent}%` }} />
      </div>

      <div className="scroll-slim -mx-1 min-h-0 flex-1 overflow-y-auto px-1">
        {openTasks.length === 0 ? (
          <p className="flex h-full min-h-[34px] items-center justify-center rounded-xl border border-dashed border-white/12 px-3 text-center text-[11.5px] leading-snug text-white/45">
            {total === 0 ? 'No to-dos yet. Add a To-Do widget to start planning.' : (
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />Everything is done. Nice work.</span>
            )}
          </p>
        ) : (
          <ul className="space-y-1">
            {openTasks.slice(0, 6).map((task) => (
              <li key={`${task.pageName}-${task.id}`} className="flex items-center gap-2 px-1 text-[12px] text-white/80">
                <Circle className="h-2.5 w-2.5 flex-none text-white/35" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{task.text}</span>
                <span className="flex-none rounded-md bg-white/8 px-1.5 py-0.5 text-[9.5px] font-semibold text-white/45">{task.pageName}</span>
              </li>
            ))}
            {openTasks.length > 6 ? <li className="px-1 pt-0.5 text-[11px] text-white/40">+{openTasks.length - 6} more open tasks</li> : null}
          </ul>
        )}
      </div>

      <div className="flex flex-none items-center justify-between gap-2 border-t border-white/8 pt-2.5" data-no-drag="true">
        <span className="min-w-0 truncate text-[10.5px] leading-tight text-white/40">
          {hasFoundyTask ? 'FoundyTask is ready to launch.' : 'FoundyTask sync needs a URL.'}
        </span>
        <button
          type="button"
          onClick={() => void runAction({ type: 'launch-app', appId: 'foundytask' })}
          className="flex h-7.5 flex-none items-center gap-1 rounded-lg border border-white/12 bg-white/[0.07] px-2.5 text-[11.5px] font-bold text-white transition-colors hover:bg-white/14"
        >
          {hasFoundyTask ? 'Open FoundyTask' : 'Connect'}
          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
