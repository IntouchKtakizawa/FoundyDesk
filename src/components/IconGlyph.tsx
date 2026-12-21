import { useEffect, useState } from 'react';
import { Globe, Image as ImageIcon } from 'lucide-react';
import type { IconRef } from '../types/workspace';
import { getIconDefinition } from '../lib/iconRegistry';
import { faviconUrlFor } from '../lib/url';
import { useAssets } from '../state/AssetContext';
import { cx } from '../lib/cx';

interface IconGlyphProps {
  icon: IconRef;
  /** Classes for size/colour when rendering Lucide icons. */
  className?: string;
  /** Text size for emoji. */
  emojiClassName?: string;
  strokeWidth?: number;
  /** Optional override for favicon URLs (e.g. Google's service in the picker). */
  faviconOverride?: string | null;
}

/**
 * Renders any IconRef type with graceful fallbacks:
 * Lucide → Globe, uploaded image → placeholder, favicon → Lucide fallback.
 */
export function IconGlyph({ icon, className, emojiClassName, strokeWidth = 1.9, faviconOverride }: IconGlyphProps) {
  const { urls } = useAssets();

  if (icon.type === 'lucide') {
    const definition = getIconDefinition(icon.name);
    const Icon = definition?.Icon ?? Globe;
    return <Icon className={cx('h-5 w-5', className)} strokeWidth={strokeWidth} aria-hidden="true" />;
  }

  if (icon.type === 'emoji') {
    return (
      <span className={cx('inline-flex select-none items-center justify-center leading-none', emojiClassName ?? 'text-[1.4em]', className)} aria-hidden="true">
        {icon.value}
      </span>
    );
  }

  if (icon.type === 'image') {
    const url = urls[icon.assetId];
    if (!url) {
      return <ImageIcon className={cx('h-5 w-5 opacity-50', className)} aria-hidden="true" />;
    }
    return <img src={url} alt="" draggable={false} className={cx('h-full w-full object-contain', className)} />;
  }

  // Favicon with graceful fallback.
  return <FaviconGlyph hostname={icon.hostname} fallback={icon.fallback} className={className} emojiClassName={emojiClassName} src={faviconOverride} />;
}

function FaviconGlyph({
  hostname,
  fallback,
  className,
  emojiClassName,
  src,
}: {
  hostname: string;
  fallback?: string;
  className?: string;
  emojiClassName?: string;
  src?: string | null;
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [hostname, src]);

  if (failed || src === null) {
    if (fallback) {
      const definition = getIconDefinition(fallback);
      const Icon = definition?.Icon ?? Globe;
      return <Icon className={cx('h-5 w-5', className)} strokeWidth={1.9} aria-hidden="true" />;
    }
    return <Globe className={cx('h-5 w-5', className)} strokeWidth={1.9} aria-hidden="true" />;
  }

  const url = src ?? faviconUrlFor(hostname);
  return (
    <span className={cx('relative inline-flex items-center justify-center', className)} aria-hidden="true">
      {!loaded ? <Globe className="absolute inset-0 m-auto h-[70%] w-[70%] opacity-60" strokeWidth={1.8} /> : null}
      <img
        src={url}
        alt=""
        draggable={false}
        referrerPolicy="no-referrer"
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={cx('h-full w-full object-contain transition-opacity', loaded ? 'opacity-100' : 'opacity-0', emojiClassName)}
      />
    </span>
  );
}
