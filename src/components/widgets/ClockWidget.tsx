import { useNow } from '../../hooks/useNow';
import type { WidgetProps } from './types';

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function AnalogClock({ now }: { now: Date }) {
  const seconds = now.getSeconds();
  const minutes = now.getMinutes() + seconds / 60;
  const hours = (now.getHours() % 12) + minutes / 60;
  const secondAngle = seconds * 6;
  const minuteAngle = minutes * 6;
  const hourAngle = hours * 30;
  const ticks = Array.from({ length: 12 }, (_, index) => index);

  return (
    <svg
      viewBox="0 0 200 200"
      className="h-full w-full max-h-full"
      role="img"
      aria-label={`Analogue clock showing ${pad(now.getHours())}:${pad(now.getMinutes())}`}
    >
      <circle cx="100" cy="100" r="95" fill="none" stroke="var(--line-strong)" strokeWidth="1.5" />
      {ticks.map((tick) => {
        const major = tick % 3 === 0;
        return (
          <line
            key={tick}
            x1="100"
            y1={major ? 18 : 22}
            x2="100"
            y2={major ? 30 : 27}
            stroke="currentColor"
            strokeOpacity={major ? 0.85 : 0.35}
            strokeWidth={major ? 3 : 1.6}
            strokeLinecap="round"
            transform={`rotate(${tick * 30} 100 100)`}
          />
        );
      })}
      <line
        x1="100"
        y1="106"
        x2="100"
        y2="58"
        stroke="currentColor"
        strokeWidth="5.5"
        strokeLinecap="round"
        transform={`rotate(${hourAngle} 100 100)`}
      />
      <line
        x1="100"
        y1="108"
        x2="100"
        y2="38"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        transform={`rotate(${minuteAngle} 100 100)`}
      />
      <line
        x1="100"
        y1="114"
        x2="100"
        y2="30"
        stroke="var(--accent)"
        strokeWidth="1.8"
        strokeLinecap="round"
        transform={`rotate(${secondAngle} 100 100)`}
      />
      <circle cx="100" cy="100" r="6" fill="var(--accent)" />
      <circle cx="100" cy="100" r="2.4" fill="var(--card)" />
    </svg>
  );
}

/** Digital and/or analogue clock showing the real local time. */
export function ClockWidget({ config }: WidgetProps<'clock'>) {
  const now = useNow(1000);
  const { format, showSeconds, showDate, style } = config;

  let hours = now.getHours();
  const suffix = hours >= 12 ? 'PM' : 'AM';
  if (format === '12h') hours = hours % 12 || 12;

  const timeText = `${format === '12h' ? hours : pad(hours)}:${pad(now.getMinutes())}`;
  const secondsText = pad(now.getSeconds());
  const dateText = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(now);
  const ariaLabel = `${timeText}${showSeconds ? `:${secondsText}` : ''} ${format === '12h' ? suffix : ''}${showDate ? `, ${dateText}` : ''}`.trim();

  const digital = (
    <div className="flex flex-col items-center justify-center leading-none" role="timer" aria-label={ariaLabel}>
      <div className="flex items-baseline justify-center gap-[0.06em] font-sans font-light tracking-[-0.045em] text-ink" style={{ fontSize: 'clamp(20px, min(24cqw, 46cqh), 110px)' }}>
        <span className="tabular-nums">{timeText}</span>
        {showSeconds ? (
          <span className="tabular-nums font-medium" style={{ fontSize: '0.42em', color: 'var(--muted)', letterSpacing: '-0.02em' }}>
            {secondsText}
          </span>
        ) : null}
        {format === '12h' ? (
          <span className="font-sans font-medium uppercase tracking-[0.1em] text-ink/50" style={{ fontSize: '0.21em' }}>
            {suffix}
          </span>
        ) : null}
      </div>
      {showDate ? (
        <p className="mt-[0.5em] text-center font-medium text-ink/65" style={{ fontSize: 'clamp(10px, 3.2cqw, 15px)' }}>
          {dateText}
        </p>
      ) : null}
    </div>
  );

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-3 py-2">
      {style === 'analog' || style === 'both' ? (
        <div
          className="flex min-h-0 w-full flex-1 items-center justify-center text-ink"
          style={style === 'analog' ? { maxHeight: '100%' } : { maxHeight: '62%' }}
        >
          <div className={style === 'analog' ? 'aspect-square h-full max-h-full max-w-full' : 'aspect-square min-h-0 max-w-full'} style={{ flex: '1 1 0' }}>
            <AnalogClock now={now} />
          </div>
        </div>
      ) : null}
      {style === 'digital' ? digital : null}
      {style === 'both' ? (
        <div className="flex w-full flex-none flex-col items-center gap-0.5">
          <span className="font-sans font-medium tracking-[-0.02em] text-ink" style={{ fontSize: 'clamp(12px, 6.5cqh, 22px)' }}>
            {timeText}
            {showSeconds ? <span className="text-muted">:{secondsText}</span> : null}
          </span>
          {showDate ? (
            <span className="font-medium text-ink/60" style={{ fontSize: 'clamp(9px, 4cqh, 12px)' }}>
              {dateText}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
