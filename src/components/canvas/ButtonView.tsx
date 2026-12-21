import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react';
import type { ButtonConfig } from '../../types/workspace';
import { FONT_STACKS } from '../../lib/constants';
import { contrastText, gradientForColor, normalizeHex } from '../../lib/color';
import { useAssets } from '../../state/AssetContext';
import { cx } from '../../lib/cx';
import { IconGlyph } from '../IconGlyph';

interface ButtonViewProps {
  config: ButtonConfig;
  /** Pixel size of the box, used to scale the icon and label to the tile. */
  width: number;
  height: number;
  interactive?: boolean;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void;
  className?: string;
  title?: string;
}

/** Seeded white text means "use the theme ink" on tile surfaces so both themes stay legible. */
function isDefaultWhite(hex: string): boolean {
  return hex.trim().toLowerCase() === '#ffffff' || hex.trim().toLowerCase() === '#fff';
}

function resolveRadius(shape: ButtonConfig['appearance']['shape'], radius: number): number | string {
  if (shape === 'pill' || shape === 'circle') return 999;
  if (shape === 'square') return Math.min(6, radius);
  return radius;
}

export function buttonSurfaceStyle(config: ButtonConfig, imageUrl?: string): { style: CSSProperties; light: boolean } {
  const { appearance } = config;
  const bg = appearance.background;
  const base: CSSProperties = { color: bg.type === 'glass' && isDefaultWhite(appearance.textColor) ? 'var(--ink)' : appearance.textColor };

  if (bg.type === 'solid') {
    return { style: { ...base, backgroundColor: bg.color }, light: contrastText(bg.color) === '#0B0B0F' };
  }
  if (bg.type === 'gradient') {
    const from = normalizeHex(bg.from);
    const to = normalizeHex(bg.to);
    return { style: { ...base, backgroundImage: `linear-gradient(${bg.angle}deg, ${from}, ${to})` }, light: contrastText(from) === '#0B0B0F' };
  }
  if (bg.type === 'glass') {
    // "Tile" style: a flat, theme-aware surface with a faint brand tint.
    const tint = normalizeHex(bg.tint);
    return {
      style: { backgroundColor: `color-mix(in srgb, var(--card) 95%, ${tint} 5%)` },
      light: false,
    };
  }
  // Image background with overlay; falls back to an accent gradient if the asset is missing.
  if (!imageUrl) {
    const fallback = gradientForColor('#FF7A00');
    return { style: { ...base, backgroundImage: `linear-gradient(135deg, ${fallback.from}, ${fallback.to})` }, light: false };
  }
  return {
    style: {
      ...base,
      backgroundColor: '#111118',
      backgroundImage: `linear-gradient(rgba(0,0,0,${bg.overlay / 100}), rgba(0,0,0,${bg.overlay / 100})), url("${imageUrl}")`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    },
    light: false,
  };
}

/**
 * The visual representation of a custom button. In edit mode it renders as a
 * non-interactive tile so drag & resize gestures win; otherwise it is a real
 * button with accessible labelling and tooltip text.
 */
export function ButtonView({ config, width, height, interactive = true, onClick, onKeyDown, className, title }: ButtonViewProps) {
  const { urls } = useAssets();
  const { appearance } = config;
  const imageUrl = appearance.background.type === 'image' ? urls[appearance.background.assetId] : undefined;
  const { style, light } = buttonSurfaceStyle(config, imageUrl);
  const radius = resolveRadius(appearance.shape, appearance.radius);
  const glass = appearance.background.type === 'glass';
  const tint = glass ? normalizeHex((appearance.background as { tint: string }).tint) : '#FFFFFF';

  // Scale icon and type with the tile so buttons look right at every size.
  const row = appearance.layout === 'row';
  const sizeBoost = appearance.size === 'large' ? 1.12 : appearance.size === 'compact' ? 0.9 : 1;
  const iconBox = row
    ? Math.max(18, Math.min(height * 0.46, 34 * sizeBoost, width * 0.3)) * appearance.iconScale
    : Math.max(20, Math.min(height * 0.34, width * 0.36, 60 * sizeBoost)) * appearance.iconScale;
  const nameSize = row
    ? Math.max(11, Math.min(height * 0.25, width * 0.09, 17 * sizeBoost))
    : Math.max(10, Math.min(height * 0.105, width * 0.14, 16 * sizeBoost));
  const descSize = Math.max(9.5, nameSize * 0.72);
  const compactBox = Math.min(width, height) < 84;
  const showDescription = Boolean(config.description) && row && width >= 170 && height >= 58 && !compactBox;

  const surfaceStyle: CSSProperties = {
    ...style,
    borderRadius: radius,
    fontFamily: FONT_STACKS[appearance.font] ?? FONT_STACKS.Manrope,
    border: appearance.border
      ? `1px solid ${config.appearance.background.type === 'glass' ? 'var(--line-strong)' : light ? 'rgba(20,15,8,0.12)' : 'rgba(255,255,255,0.12)'}`
      : '1px solid transparent',
    boxShadow: appearance.shadow ? 'var(--shadow-1)' : 'none',
  };

  const gap = row ? Math.max(6, Math.min(height * 0.14, 14)) : Math.max(3, Math.min(height * 0.045, 10));
  const padding = row ? Math.max(8, Math.min(height * 0.2, 18)) : Math.max(6, Math.min(width, height) * 0.08);

  const inner = (
    <>
      <span
        className="relative flex flex-none items-center justify-center"
        style={{
          width: iconBox,
          height: iconBox,
          color: glass && isDefaultWhite(appearance.iconColor) ? tint : appearance.iconColor,
          ...(glass ? { borderRadius: Math.max(6, radius === 999 ? 999 : Math.min(radius as number, iconBox * 0.28)), backgroundColor: `color-mix(in srgb, ${tint} 14%, transparent)`, padding: iconBox * 0.2 } : null),
        }}
      >
        <IconGlyph icon={config.icon} className="h-full w-full" emojiClassName="text-[1em]" strokeWidth={1.75} />
      </span>
      {appearance.showLabel || showDescription ? (
        <span className={cx('relative flex min-w-0 flex-col', row ? 'items-start text-left' : 'items-center text-center')} style={{ gap: 1 }}>
          {appearance.showLabel ? (
            <span
              className="max-w-full truncate font-medium leading-tight tracking-[-0.005em]"
              style={{ fontSize: nameSize, color: 'inherit' }}
            >
              {config.name}
            </span>
          ) : null}
          {showDescription ? (
            <span
              className="line-clamp-2 max-w-full leading-snug opacity-80"
              style={{ fontSize: descSize, color: 'inherit' }}
            >
              {config.description}
            </span>
          ) : null}
        </span>
      ) : null}
    </>
  );

  const layoutStyle: CSSProperties = {
    gap,
    padding,
    flexDirection: row ? 'row' : 'column',
    alignItems: row ? 'center' : 'center',
    justifyContent: row ? 'flex-start' : 'center',
  };

  const classes = cx(
    'group/button relative flex h-full w-full select-none overflow-hidden text-left outline-none',
    interactive && 'transition-[filter,transform,background-color] duration-150 hover:brightness-110 active:scale-[0.98]',
    className,
  );

  if (!interactive) {
    return (
      <div className={classes} style={{ ...surfaceStyle, ...layoutStyle }} aria-hidden="true">
        {inner}
      </div>
    );
  }

  return (
    <button
      type="button"
      className={cx(classes, 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent')}
      style={{ ...surfaceStyle, ...layoutStyle }}
      onClick={onClick}
      onKeyDown={onKeyDown}
      aria-label={config.description ? `${config.name}. ${config.description}` : config.name}
      title={title ?? (config.tooltip || config.description || config.name)}
      data-button-name={config.name}
    >
      {inner}
    </button>
  );
}
