import { APP_NAME } from '../../lib/constants';

/** FoundyDesk logotype: a flat 2×2 grid glyph in the accent colour. */
export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex h-6 w-6 flex-none items-center justify-center rounded-md bg-accent" aria-hidden="true">
        <span className="grid grid-cols-2 gap-[2px]">
          <span className="h-[5px] w-[5px] rounded-[1.5px] bg-accent-fg" />
          <span className="h-[5px] w-[5px] rounded-[1.5px] bg-accent-fg/45" />
          <span className="h-[5px] w-[5px] rounded-[1.5px] bg-accent-fg/45" />
          <span className="h-[5px] w-[5px] rounded-[1.5px] bg-accent-fg" />
        </span>
      </span>
      {!compact ? (
        <span className="text-[14px] font-semibold tracking-[-0.01em] text-ink">{APP_NAME}</span>
      ) : (
        <span className="sr-only">{APP_NAME}</span>
      )}
    </div>
  );
}
