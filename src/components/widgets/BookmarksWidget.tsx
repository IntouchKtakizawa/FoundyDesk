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
    <div className="flex h-full w-full flex-col gap-2 fd-card p-3.5">
      <div className="flex flex-none items-center gap-2">
        <Bookmark className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
        <h3 className="truncate text-[12.5px] font-medium text-ink">{config.title || 'Bookmarks'}</h3>
      </div>

      {groups.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-ink/12 px-3 py-2 text-center">
          <p className="text-[12.5px] font-semibold text-ink/70">No bookmarks yet</p>
          <p className="text-[11.5px] leading-snug text-ink/45">Open Configure to add groups and links.</p>
        </div>
      ) : (
        <div className="scroll-slim -mx-1 min-h-0 flex-1 space-y-3 overflow-y-auto px-1" data-no-drag="true">
          {groups.map((group) => (
            <section key={group.id} aria-label={group.name}>
              <h4 className="mb-1 px-1 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-ink/40">{group.name}</h4>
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
                        className="group/bm flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-ink/8"
                      >
                        <span className="flex h-6 w-6 flex-none items-center justify-center rounded-md border border-ink/10 bg-ink/[0.06] text-ink">
                          <IconGlyph icon={{ type: 'favicon', hostname: host, fallback: 'Globe' }} className="h-3.5 w-3.5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[12.5px] font-semibold text-ink/85 group-hover/bm:text-ink">{link.title}</span>
                          <span className="block truncate text-[10.5px] text-ink/40">{host.replace(/^www\./, '')}</span>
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
