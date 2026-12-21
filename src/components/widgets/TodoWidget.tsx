import { useId, useState, type FormEvent } from 'react';
import { Check, ListTodo, Plus, X } from 'lucide-react';
import { newId } from '../../lib/id';
import { cx } from '../../lib/cx';
import type { WidgetProps } from './types';

/** Simple task list with real completion progress. */
export function TodoWidget({ config, updateConfig }: WidgetProps<'todo'>) {
  const [draft, setDraft] = useState('');
  const inputId = useId();
  const tasks = config.tasks;
  const done = tasks.filter((task) => task.done).length;
  const progress = tasks.length === 0 ? 0 : Math.round((done / tasks.length) * 100);

  const addTask = (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    updateConfig({ tasks: [...tasks, { id: newId('task'), text: text.slice(0, 200), done: false, createdAt: Date.now() }] });
    setDraft('');
  };

  const toggle = (id: string) => {
    updateConfig({ tasks: tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task)) });
  };

  const remove = (id: string) => {
    updateConfig({ tasks: tasks.filter((task) => task.id !== id) });
  };

  return (
    <div className="flex h-full w-full flex-col fd-card p-3.5">
      <div className="flex flex-none items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <ListTodo className="h-4 w-4 flex-none text-muted" aria-hidden="true" />
          <h3 className="truncate text-[12.5px] font-medium text-ink">{config.title || 'To-do'}</h3>
        </div>
        <span className="flex-none text-[11px] tabular-nums text-ink/50" aria-label={`${done} of ${tasks.length} tasks complete`}>
          {done}/{tasks.length}
        </span>
      </div>

      <div className="mt-2 h-1 flex-none overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label="Task progress">
        <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${progress}%` }} />
      </div>

      <div className="scroll-slim -mx-1 mt-2.5 min-h-0 flex-1 overflow-y-auto px-1" data-no-drag="true">
        {tasks.length === 0 ? (
          <p className="flex h-full min-h-[48px] items-center justify-center rounded-lg border border-dashed border-ink/12 px-3 text-center text-[12px] leading-snug text-ink/45">
            No tasks yet — add your first one below.
          </p>
        ) : (
          <ul className="space-y-1">
            {tasks.map((task) => (
              <li key={task.id} className="group/task flex items-center gap-2 rounded-md px-1 py-1 transition-colors hover:bg-ink/5">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={task.done}
                  aria-label={task.done ? `Mark “${task.text}” as not done` : `Mark “${task.text}” as done`}
                  onClick={() => toggle(task.id)}
                  className={cx(
                    'flex h-4.5 w-4.5 flex-none items-center justify-center rounded-[6px] border transition-colors duration-150',
                    task.done ? 'border-accent bg-accent text-accent-fg' : 'border-ink/25 bg-ink/5 text-transparent hover:border-accent',
                  )}
                >
                  <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                </button>
                <span className={cx('min-w-0 flex-1 break-words text-[12.5px] leading-snug', task.done ? 'text-ink/40 line-through' : 'text-ink/85')}>
                  {task.text}
                </span>
                <button
                  type="button"
                  aria-label={`Delete task “${task.text}”`}
                  onClick={() => remove(task.id)}
                  className="flex h-6 w-6 flex-none items-center justify-center rounded-md text-ink/35 opacity-0 transition-[opacity,color,background-color] hover:bg-ink/10 hover:text-ink focus-visible:opacity-100 group-hover/task:opacity-100"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <form onSubmit={addTask} className="mt-2 flex flex-none items-center gap-1.5" data-no-drag="true">
        <label htmlFor={inputId} className="sr-only">
          Add a task
        </label>
        <input
          id={inputId}
          value={draft}
          onChange={(event) => setDraft(event.target.value.slice(0, 200))}
          placeholder="Add a task…"
          autoComplete="off"
          className="h-8 min-w-0 flex-1 rounded-md border border-ink/10 bg-ink/[0.06] px-2.5 text-[12.5px] text-ink outline-none transition-colors placeholder:text-ink/35 focus:border-accent/70"
        />
        <button
          type="submit"
          aria-label="Add task"
          disabled={!draft.trim()}
          className="flex h-8 w-8 flex-none items-center justify-center rounded-md bg-ink/10 text-ink hover:bg-ink/15 transition-[filter,transform] hover:brightness-110 active:scale-95 disabled:opacity-40"
        >
          <Plus className="h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}
