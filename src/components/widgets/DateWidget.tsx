import { useNow } from '../../hooks/useNow';
import type { WidgetProps } from './types';

/** Today's date — weekday, day number, month, and optional year. */
export function DateWidget({ config }: WidgetProps<'date'>) {
  const now = useNow(30000);
  const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(now);
  const month = new Intl.DateTimeFormat(undefined, { month: 'long' }).format(now);
  const day = now.getDate();
  const year = now.getFullYear();
  const full = new Intl.DateTimeFormat(undefined, { dateStyle: 'full' }).format(now);

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-1 px-3 py-2 text-center" aria-label={full}>
      {config.showWeekday ? (
        <p className="uppercase tracking-[0.07em] text-ink/55" style={{ fontSize: 'clamp(9px, 8cqh, 12px)', fontWeight: 600 }}>
          {weekday}
        </p>
      ) : null}
      <p
        className="font-light leading-none tracking-[-0.05em] text-ink"
        style={{ fontSize: 'clamp(34px, 44cqh, 84px)', fontVariantNumeric: 'tabular-nums' }}
      >
        {day}
      </p>
      <p className="font-medium text-ink/75" style={{ fontSize: 'clamp(11px, 10cqh, 15px)' }}>
        {month}
        {config.showYear ? ` ${year}` : ''}
      </p>
      
    </div>
  );
}
