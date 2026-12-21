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
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-[22px] border border-white/10 bg-[rgba(14,14,20,0.54)] px-3 py-3 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_18px_40px_-24px_rgba(0,0,0,0.65)] backdrop-blur-xl">
      <div className="flex flex-none items-center gap-1.5 text-white/60">
        <TimerIcon className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
        <span className="max-w-[160px] truncate text-[11px] font-bold uppercase tracking-[0.14em]">{config.title || 'Timer'}</span>
      </div>

      <div className="relative flex min-h-0 w-full flex-1 items-center justify-center">
        <svg viewBox="0 0 100 100" className="h-full max-h-[150px] w-auto max-w-full -rotate-90" aria-hidden="true">
          <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="4" />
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
            className={cx('font-mono text-[clamp(22px,26cqw,40px)] font-semibold leading-none tabular-nums tracking-[-0.04em]', completed ? 'text-accent' : 'text-white')}
            role="timer"
            aria-label={`${Math.floor(timer.remainingSeconds / 60)} minutes ${timer.remainingSeconds % 60} seconds remaining`}
          >
            {formatTimer(timer.remainingSeconds)}
          </span>
          <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/45" aria-live="polite">
            {completed ? 'Complete' : timer.running ? 'Focusing' : timer.remainingSeconds < timer.durationSeconds ? 'Paused' : `${config.defaultMinutes} min`}
          </span>
        </div>
      </div>

      <div className="flex flex-none items-center gap-2" data-no-drag="true">
        <button
          type="button"
          onClick={() => timer.toggle()}
          aria-label={timer.running ? 'Pause timer' : 'Start timer'}
          className="flex h-9 items-center gap-1.5 rounded-xl bg-accent px-3.5 text-[12.5px] font-bold text-accent-fg transition-[filter,transform] duration-150 hover:brightness-110 active:scale-95"
        >
          {timer.running ? <Pause className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true" />}
          {timer.running ? 'Pause' : completed ? 'Again' : 'Start'}
        </button>
        <button
          type="button"
          onClick={() => timer.reset()}
          aria-label="Reset timer"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/12 bg-white/[0.06] text-white/75 transition-colors hover:bg-white/12 hover:text-white active:scale-95"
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
