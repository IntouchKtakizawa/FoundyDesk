import { APP_NAME } from '../../lib/constants';

/** FoundyDesk logotype: a 2×2 grid glyph with one highlighted tile. */
export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        className="relative flex h-9 w-9 flex-none items-center justify-center overflow-hidden rounded-[12px] shadow-[0_8px_20px_-8px_rgba(255,122,0,0.8)]"
        style={{ backgroundImage: 'linear-gradient(140deg, #FF9A3D 0%, #FF7A00 45%, #E05F00 100%)' }}
        aria-hidden="true"
      >
        <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.28),transparent_55%)]" />
        <span className="relative grid grid-cols-2 gap-[3px]">
          <span className="h-[7px] w-[7px] rounded-[2.5px] bg-[#140c06]" />
          <span className="h-[7px] w-[7px] rounded-[2.5px] bg-[#140c06]/45" />
          <span className="h-[7px] w-[7px] rounded-[2.5px] bg-[#140c06]" />
          <span className="h-[7px] w-[7px] rounded-[2.5px] bg-[#140c06]/45" />
        </span>
      </span>
      {!compact ? (
        <span className="flex flex-col leading-none">
          <span className="text-[16.5px] font-extrabold tracking-[-0.03em] text-ink">
            Foundy<span className="text-accent">Desk</span>
          </span>
          <span className="mt-4 text-[9.5px] font-bold uppercase tracking-[0.2em] text-muted/80">by DevFoundy</span>
        </span>
      ) : (
        <span className="sr-only">{APP_NAME}</span>
      )}
    </div>
  );
}
