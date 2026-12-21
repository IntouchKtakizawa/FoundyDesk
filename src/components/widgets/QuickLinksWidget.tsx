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
    <div className="flex h-full w-full flex-col gap-2.5 rounded-[22px] border border-white/10 bg-[rgba(14,14,20,0.52)] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_18px_40px_-24px_rgba(0,0,0,0.65)] backdrop-blur-xl">
      {config.title ? (
        <div className="flex flex-none items-center gap-2">
          <Link2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          <h3 className="truncate text-[12px] font-bold uppercase tracking-[0.12em] text-white/70">{config.title}</h3>
        </div>
      ) : null}

      {links.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/12 px-3 py-2 text-center">
          <p className="text-[12.5px] font-semibold text-white/70">No links yet</p>
          <p className="text-[11.5px] leading-snug text-white/45">Open Configure to add your favourite sites.</p>
        </div>
      ) : config.style === 'list' ? (
        <ul className="scroll-slim -mx-1 min-h-0 flex-1 space-y-0.5 overflow-y-auto px-1" data-no-drag="true">
          {links.map((link) => (
            <li key={link.id}>
              <a
                href={link.safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-[13px] font-medium text-white/85 transition-colors hover:bg-white/8 hover:text-white"
              >
                <span className="flex h-6 w-6 flex-none items-center justify-center rounded-lg" style={{ backgroundColor: rgba(link.color, 0.24), color: '#fff' }}>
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
              className="group/link flex min-w-0 items-center gap-2 rounded-xl border border-white/8 bg-white/[0.045] px-2 py-1.5 transition-[background-color,transform,border-color] duration-150 hover:-translate-y-px hover:border-white/18 hover:bg-white/[0.09]"
            >
              <span
                className={cx('flex h-6 w-6 flex-none items-center justify-center rounded-lg')}
                style={{ backgroundColor: rgba(link.color, 0.26), boxShadow: `inset 0 0 0 1px ${rgba(link.color, 0.35)}` }}
              >
                <IconGlyph icon={link.icon} className="h-3.5 w-3.5 text-white" emojiClassName="text-[13px]" />
              </span>
              <span className="truncate text-[12.5px] font-semibold text-white/85 group-hover/link:text-white">{link.label}</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
