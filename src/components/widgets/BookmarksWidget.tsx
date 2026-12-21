import { Bookmark } from 'lucide-react';
import { hostnameOf, sanitizeUrl } from '../../lib/url';
import { IconGlyph } from '../IconGlyph';
import type { WidgetProps } from './types';

/** Saved links organised into named groups. Each link is a real anchor with safe rel attributes. */
export function BookmarksWidget({ config }: WidgetProps<'bookmarks'>) {
  const groups = config.groups
    .map((group) => ({
      ...group,
      links: group.links
        .map((link) => ({ ...link, safeUrl: sanitizeUrl(link.url) }))
        .filter((link): link is typeof link & { safeUrl: string } => Boolean(link.safeUrl)),
    }))
    .filter((group) => group.links.length > 0);

  return (
    <div className="flex h-full w-full flex-col gap-2 rounded-[22px] border border-white/10 bg-[rgba(14,14,20,0.52)] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_18px_40px_-24px_rgba(0,0,0,0.65)] backdrop-blur-xl">
      <div className="flex flex-none items-center gap-2">
        <Bookmark className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
        <h3 className="truncate text-[12px] font-bold uppercase tracking-[0.12em] text-white/70">{config.title || 'Bookmarks'}</h3>
      </div>

      {groups.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/12 px-3 py-2 text-center">
          <p className="text-[12.5px] font-semibold text-white/70">No bookmarks yet</p>
          <p className="text-[11.5px] leading-snug text-white/45">Open Configure to add groups and links.</p>
        </div>
      ) : (
        <div className="scroll-slim -mx-1 min-h-0 flex-1 space-y-3 overflow-y-auto px-1" data-no-drag="true">
          {groups.map((group) => (
            <section key={group.id} aria-label={group.name}>
              <h4 className="mb-1 px-1 text-[10.5px] font-bold uppercase tracking-[0.14em] text-white/40">{group.name}</h4>
              <ul className="space-y-0.5">
                {group.links.map((link) => {
                  const host = hostnameOf(link.url) ?? '';
                  return (
                    <li key={link.id}>
                      <a
                        href={link.safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={link.safeUrl}
                        className="group/bm flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-white/8"
                      >
                        <span className="flex h-6 w-6 flex-none items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] text-white">
                          <IconGlyph icon={{ type: 'favicon', hostname: host, fallback: 'Globe' }} className="h-3.5 w-3.5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[12.5px] font-semibold text-white/85 group-hover/bm:text-white">{link.title}</span>
                          <span className="block truncate text-[10.5px] text-white/40">{host.replace(/^www\./, '')}</span>
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
