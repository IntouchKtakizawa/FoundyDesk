import { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { cx } from '../../lib/cx';
import type { WidgetProps } from './types';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** Real monthly calendar with navigation and today highlighted. */
export function CalendarWidget({ config }: WidgetProps<'calendar'>) {
  const today = new Date();
  const [view, setView] = useState({ year: today.getFullYear(), month: today.getMonth() });

  const first = new Date(view.year, view.month, 1);
  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
  const leading = (first.getDay() - config.weekStartsOn + 7) % 7;
  const totalCells = Math.ceil((leading + daysInMonth) / 7) * 7;
  const weekdayLabels = Array.from({ length: 7 }, (_, index) => WEEKDAYS[(index + config.weekStartsOn) % 7]);
  const monthLabel = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(first);
  const todayStamp = startOfDay(today);

  const cells = Array.from({ length: totalCells }, (_, index) => {
    const dayNumber = index - leading + 1;
    const date = new Date(view.year, view.month, dayNumber);
    return { date, dayNumber, inMonth: dayNumber >= 1 && dayNumber <= daysInMonth };
  });

  const shift = (delta: number) => {
    setView((current) => {
      const next = new Date(current.year, current.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  const isTodayView = view.year === today.getFullYear() && view.month === today.getMonth();

  return (
    <div className="flex h-full w-full flex-col fd-card p-3.5">
      <div className="flex flex-none items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <CalendarDays className="h-4 w-4 flex-none text-muted" aria-hidden="true" />
          <h3 className="truncate text-[12.5px] font-medium text-ink" aria-live="polite">
            {monthLabel}
          </h3>
        </div>
        <div className="flex flex-none items-center gap-1" data-no-drag="true">
          {!isTodayView ? (
            <button
              type="button"
              onClick={() => setView({ year: today.getFullYear(), month: today.getMonth() })}
              className="h-7 rounded-md border border-ink/10 bg-ink/[0.06] px-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink/70 transition-colors hover:bg-ink/12 hover:text-ink"
            >
              Today
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => shift(-1)}
            aria-label="Previous month"
            className="flex h-7 w-7 items-center justify-center rounded-md text-ink/60 transition-colors hover:bg-ink/10 hover:text-ink"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => shift(1)}
            aria-label="Next month"
            className="flex h-7 w-7 items-center justify-center rounded-md text-ink/60 transition-colors hover:bg-ink/10 hover:text-ink"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-2.5 grid flex-none grid-cols-7 gap-0.5 text-center text-[10px] font-semibold uppercase tracking-[0.06em] text-ink/40" aria-hidden="true">
        {weekdayLabels.map((label) => (
          <span key={label} className="py-1">
            {label.slice(0, 2)}
          </span>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-7 content-start gap-0.5" role="grid" aria-label={monthLabel} data-no-drag="true">
        {cells.map(({ date, dayNumber, inMonth }, index) => {
          const stamp = startOfDay(date);
          const isToday = stamp === todayStamp;
          const isPast = stamp < todayStamp;
          return (
            <span
              key={index}
              role="gridcell"
              aria-current={isToday ? 'date' : undefined}
              aria-label={new Intl.DateTimeFormat(undefined, { dateStyle: 'full' }).format(date)}
              className={cx(
                'flex aspect-square max-h-9 items-center justify-center self-center justify-self-center rounded-full text-[12px] tabular-nums transition-colors',
                isToday
                  ? 'bg-accent font-semibold text-accent-fg'
                  : !inMonth
                    ? 'text-ink/20'
                    : isPast
                      ? 'text-ink/40'
                      : 'font-medium text-ink/85',
              )}
            >
              {inMonth ? dayNumber : new Date(view.year, view.month, dayNumber).getDate()}
            </span>
          );
        })}
      </div>
    </div>
  );
}
