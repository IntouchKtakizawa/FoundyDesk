import type { CSSProperties } from 'react';
import type { BackgroundConfig } from '../../types/workspace';
import { presetStyle } from '../../lib/wallpapers';
import { useAssets } from '../../state/AssetContext';
import { cx } from '../../lib/cx';

interface WallpaperLayerProps {
  background: BackgroundConfig;
  className?: string;
  /** Decorative layers are hidden from assistive tech. */
  decorative?: boolean;
}

function baseStyle(background: BackgroundConfig): CSSProperties {
  switch (background.type) {
    case 'preset':
      return presetStyle(background.presetId);
    case 'color':
      return { background: background.color };
    case 'gradient':
      return { background: `linear-gradient(${background.angle}deg, ${background.from}, ${background.to})` };
    case 'image':
      return { background: 'linear-gradient(150deg, #1c1c20 0%, #111114 56%, #0a0a0c 100%)' };
    default:
      return {};
  }
}

/** Full-bleed background renderer for presets, colours, gradients, and uploaded images. */
export function WallpaperLayer({ background, className, decorative = true }: WallpaperLayerProps) {
  const { urls } = useAssets();
  const blur = Math.max(0, Math.min(40, background.blur ?? 0));
  const dim = Math.max(0, Math.min(85, background.dim ?? 0));
  const imageUrl = background.type === 'image' ? urls[background.assetId] : undefined;
  const missingImage = background.type === 'image' && !imageUrl;

  const layerStyle: CSSProperties = missingImage ? presetStyle('graphite') : baseStyle(background);
  if (blur > 0) {
    const scale = background.type === 'image' ? 1.06 + blur / 90 : 1.04 + blur / 140;
    layerStyle.filter = `blur(${blur}px)`;
    layerStyle.transform = `scale(${scale})`;
  }
  if (background.type === 'image' && imageUrl) {
    layerStyle.backgroundImage = `url("${imageUrl}")`;
    layerStyle.backgroundSize = background.fit === 'contain' ? 'contain' : 'cover';
    layerStyle.backgroundPosition = 'center';
    layerStyle.backgroundRepeat = 'no-repeat';
  }

  return (
    <div
      className={cx('pointer-events-none absolute inset-0 overflow-hidden', className)}
      aria-hidden={decorative ? 'true' : undefined}
      data-testid="wallpaper"
    >
      <div className="absolute inset-0 will-change-transform" style={layerStyle} />
      {dim > 0 ? <div className="absolute inset-0 bg-black" style={{ opacity: dim / 100 }} /> : null}
      {/* Subtle vignette keeps foreground UI legible on bright wallpapers. */}
      <div
        className="absolute inset-0"
        style={{ background: 'radial-gradient(ellipse 120% 95% at 50% 40%, transparent 55%, rgba(0,0,0,0.28) 100%)' }}
      />
    </div>
  );
}
