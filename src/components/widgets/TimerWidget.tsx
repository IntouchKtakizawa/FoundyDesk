import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Timer as TimerIcon } from 'lucide-react';
import { useTimer } from '../../hooks/useTimer';
import { formatTimer } from '../../state/timerStore';
import { cx } from '../../lib/cx';
import type { WidgetProps } from './types';

/** Countdown timer with start, pause, and reset. Keeps running across page switches. */
export function TimerWidget({ config, elementId }: WidgetProps<'timer'>) {
  const timer = useTimer(elementId, config.defaultMinutes);
  const [announce, setAnnounce] = useState('');
  const lastCompleted = useRef<number | null>(timer.completedAt);

  // Announce completion to screen readers when a run reaches zero.
  useEffect(() => {
    if (timer.completedAt && timer.completedAt !== lastCompleted.current) {
      setAnnounce('Timer complete');
    }
    lastCompleted.current = timer.completedAt;
  }, [timer.completedAt]);

  const completed = Boolean(timer.completedAt) && !timer.running && timer.remainingSeconds === 0;
  const progress = timer.durationSeconds > 0 ? 1 - timer.remainingSeconds / timer.durationSeconds : 0;
  const circumference = 2 * Math.PI * 46;

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 fd-card px-3 py-3 text-center">
      <div className="flex flex-none items-center gap-1.5 text-ink/60">
        <TimerIcon className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
        <span className="max-w-[160px] truncate text-[12px] font-medium">{config.title || 'Timer'}</span>
      </div>

      <div className="relative flex min-h-0 w-full flex-1 items-center justify-center">
        <svg viewBox="0 0 100 100" className="h-full max-h-[150px] w-auto max-w-full -rotate-90" aria-hidden="true">
          <circle cx="50" cy="50" r="46" fill="none" stroke="var(--line-strong)" strokeWidth="4" />
          <circle
            cx="50"
            cy="50"
            r="46"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - Math.max(0, Math.min(1, progress)))}
            className="transition-[stroke-dashoffset] duration-300 ease-linear"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5">
          <span
            className={cx(' text-[clamp(18px,20cqw,30px)] font-medium leading-none tabular-nums tracking-[-0.04em]', completed ? 'text-accent' : 'text-ink')}
            role="timer"
            aria-label={`${Math.floor(timer.remainingSeconds / 60)} minutes ${timer.remainingSeconds % 60} seconds remaining`}
          >
            {formatTimer(timer.remainingSeconds)}
          </span>
          <span className="hidden text-[10.5px] font-medium text-ink/45 [@container(min-height:190px)]:block" aria-live="polite">
            {completed ? 'Complete' : timer.running ? 'Focusing' : timer.remainingSeconds < timer.durationSeconds ? 'Paused' : `${config.defaultMinutes} min`}
          </span>
        </div>
      </div>

      <div className="flex flex-none items-center gap-2" data-no-drag="true">
        <button
          type="button"
          onClick={() => timer.toggle()}
          aria-label={timer.running ? 'Pause timer' : 'Start timer'}
          className="flex h-9 items-center gap-1.5 rounded-md bg-ink/10 px-3 text-[12.5px] font-medium text-ink transition-[background-color,transform] duration-150 hover:bg-ink/15 active:scale-95"
        >
          {timer.running ? <Pause className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true" />}
          {timer.running ? 'Pause' : completed ? 'Again' : 'Start'}
        </button>
        <button
          type="button"
          onClick={() => timer.reset()}
          aria-label="Reset timer"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink/12 bg-ink/[0.06] text-ink/75 transition-colors hover:bg-ink/12 hover:text-ink active:scale-95"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
      <span className="sr-only" aria-live="assertive">
        {announce}
      </span>
    </div>
  );
}
