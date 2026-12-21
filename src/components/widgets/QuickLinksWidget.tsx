import { Link2 } from 'lucide-react';
import { rgba } from '../../lib/color';
import { sanitizeUrl } from '../../lib/url';
import { IconGlyph } from '../IconGlyph';
import { cx } from '../../lib/cx';
import type { WidgetProps } from './types';

/** A tidy, configurable grid of website shortcuts. */
export function QuickLinksWidget({ config }: WidgetProps<'quicklinks'>) {
  const links = config.links
    .map((link) => ({ ...link, safeUrl: sanitizeUrl(link.url) }))
    .filter((link): link is typeof link & { safeUrl: string } => Boolean(link.safeUrl));

  return (
    <div className="flex h-full w-full flex-col gap-2.5 fd-card p-3.5">
      {config.title ? (
        <div className="flex flex-none items-center gap-2">
          <Link2 className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
          <h3 className="truncate text-[12.5px] font-medium text-ink">{config.title}</h3>
        </div>
      ) : null}

      {links.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-ink/12 px-3 py-2 text-center">
          <p className="text-[12.5px] font-semibold text-ink/70">No links yet</p>
          <p className="text-[11.5px] leading-snug text-ink/45">Open Configure to add your favourite sites.</p>
        </div>
      ) : config.style === 'list' ? (
        <ul className="scroll-slim -mx-1 min-h-0 flex-1 space-y-0.5 overflow-y-auto px-1" data-no-drag="true">
          {links.map((link) => (
            <li key={link.id}>
              <a
                href={link.safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px] font-medium text-ink/85 transition-colors hover:bg-ink/8 hover:text-ink"
              >
                <span className="flex h-6 w-6 flex-none items-center justify-center rounded-md" style={{ backgroundColor: rgba(link.color, 0.24), color: 'var(--ink)' }}>
                  <IconGlyph icon={link.icon} className="h-3.5 w-3.5" emojiClassName="text-[13px]" />
                </span>
                <span className="truncate">{link.label}</span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <div
          className="scroll-slim grid min-h-0 flex-1 content-start gap-2 overflow-y-auto"
          style={{ gridTemplateColumns: `repeat(${config.columns}, minmax(0, 1fr))` }}
          data-no-drag="true"
        >
          {links.map((link) => (
            <a
              key={link.id}
              href={link.safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={link.safeUrl}
              className="group/link flex min-w-0 items-center gap-2 rounded-lg border border-ink/8 bg-ink/[0.045] px-2 py-1.5 transition-[background-color,transform,border-color] duration-150 hover:-translate-y-px hover:border-ink/18 hover:bg-ink/[0.09]"
            >
              <span
                className={cx('flex h-6 w-6 flex-none items-center justify-center rounded-md')}
                style={{ backgroundColor: rgba(link.color, 0.26) }}
              >
                <IconGlyph icon={link.icon} className="h-3.5 w-3.5 text-ink" emojiClassName="text-[13px]" />
              </span>
              <span className="truncate text-[12.5px] font-semibold text-ink/85 group-hover/link:text-ink">{link.label}</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
