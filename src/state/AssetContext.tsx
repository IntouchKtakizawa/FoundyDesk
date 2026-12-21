import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { ExportedAsset, StoredAsset, WorkspaceDoc } from '../types/workspace';
import { ALLOWED_ASSET_TYPES, MAX_WALLPAPER_ASSET_BYTES } from '../lib/constants';
import { getAllAssets, saveAsset } from '../db/database';
import { newId } from '../lib/id';
import { blobToDataUrl, dataUrlToBlob, isAllowedDataUrl } from '../lib/url';

export type AssetResult = { ok: true; id: string } | { ok: false; error: string };

interface AssetContextValue {
  urls: Record<string, string>;
  ready: boolean;
  addImage: (file: File, maxBytes: number) => Promise<AssetResult>;
  importAssets: (assets: ExportedAsset[]) => Promise<number>;
  exportReferencedAssets: (doc: WorkspaceDoc) => Promise<ExportedAsset[]>;
}

const AssetContext = createContext<AssetContextValue | null>(null);

function isAllowedMime(type: string): boolean {
  return (ALLOWED_ASSET_TYPES as readonly string[]).includes(type);
}

/** Walk the workspace and collect every asset id that is actually displayed. */
export function collectReferencedAssetIds(doc: WorkspaceDoc): Set<string> {
  const ids = new Set<string>();
  const icon = (value: { type: string; assetId?: string }) => {
    if (value.type === 'image' && value.assetId) ids.add(value.assetId);
  };
  const bg = (value: WorkspaceDoc['settings']['background'] | null) => {
    if (value?.type === 'image') ids.add(value.assetId);
  };
  bg(doc.settings.background);
  for (const page of doc.pages) {
    bg(page.background);
    icon(page.icon);
    for (const element of page.elements) {
      if (element.kind === 'button') {
        icon(element.button.icon);
        if (element.button.appearance.background.type === 'image') ids.add(element.button.appearance.background.assetId);
      } else if (element.widgetType === 'quicklinks') {
        for (const link of element.config.links) icon(link.icon);
      }
    }
  }
  return ids;
}

export function AssetProvider({ children }: { children: ReactNode }) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(false);
  const urlsRef = useRef<Record<string, string>>({});
  urlsRef.current = urls;

  useEffect(() => {
    let cancelled = false;
    const created: string[] = [];
    (async () => {
      const stored = await getAllAssets();
      if (cancelled) return;
      const next: Record<string, string> = {};
      for (const asset of stored) {
        const url = URL.createObjectURL(asset.blob);
        created.push(url);
        next[asset.id] = url;
      }
      setUrls(next);
      setReady(true);
    })();
    return () => {
      cancelled = true;
      for (const url of created) URL.revokeObjectURL(url);
    };
  }, []);

  const addImage = useCallback(async (file: File, maxBytes: number): Promise<AssetResult> => {
    if (!isAllowedMime(file.type)) {
      return { ok: false, error: 'Choose a PNG, JPG, WebP, or GIF image. SVG and other file types are not accepted.' };
    }
    if (file.size === 0) return { ok: false, error: 'That image file is empty.' };
    if (file.size > maxBytes) {
      const mb = Math.round((maxBytes / (1024 * 1024)) * 10) / 10;
      return { ok: false, error: `That image is too large. The limit is ${mb} MB.` };
    }
    const id = newId('asset');
    const asset: StoredAsset = {
      id,
      name: file.name.slice(0, 120) || 'image',
      type: file.type,
      size: file.size,
      createdAt: Date.now(),
      blob: file,
    };
    try {
      await saveAsset(asset);
    } catch {
      return { ok: false, error: 'Could not save that image in this browser. Storage may be full or unavailable.' };
    }
    const url = URL.createObjectURL(file);
    setUrls((current) => ({ ...current, [id]: url }));
    return { ok: true, id };
  }, []);

  const importAssets = useCallback(async (assets: ExportedAsset[]): Promise<number> => {
    let imported = 0;
    for (const item of assets.slice(0, 100)) {
      if (!isAllowedDataUrl(item.dataUrl) || !isAllowedMime(item.type)) continue;
      const blob = dataUrlToBlob(item.dataUrl);
      if (blob.size > MAX_WALLPAPER_ASSET_BYTES || blob.size === 0) continue;
      const record: StoredAsset = {
        id: item.id,
        name: item.name.slice(0, 120),
        type: item.type,
        size: blob.size,
        createdAt: item.createdAt || Date.now(),
        blob,
      };
      try {
        await saveAsset(record);
        if (!urlsRef.current[item.id]) {
          const url = URL.createObjectURL(blob);
          setUrls((current) => ({ ...current, [item.id]: url }));
        }
        imported += 1;
      } catch {
        // Skip assets that cannot be stored rather than failing the whole import.
      }
    }
    return imported;
  }, []);

  const exportReferencedAssets = useCallback(async (doc: WorkspaceDoc): Promise<ExportedAsset[]> => {
    const referenced = collectReferencedAssetIds(doc);
    const stored = await getAllAssets();
    const exported: ExportedAsset[] = [];
    for (const asset of stored) {
      if (!referenced.has(asset.id)) continue;
      try {
        const dataUrl = await blobToDataUrl(asset.blob);
        if (!isAllowedDataUrl(dataUrl) || dataUrl.length > 12 * 1024 * 1024) continue;
        exported.push({
          id: asset.id,
          name: asset.name,
          type: asset.type,
          size: asset.size,
          createdAt: asset.createdAt,
          dataUrl,
        });
      } catch {
        // Ignore unreadable blobs; the workspace still imports without that asset.
      }
    }
    return exported;
  }, []);

  const value = useMemo<AssetContextValue>(
    () => ({ urls, ready, addImage, importAssets, exportReferencedAssets }),
    [urls, ready, addImage, importAssets, exportReferencedAssets],
  );

  return <AssetContext.Provider value={value}>{children}</AssetContext.Provider>;
}

export function useAssets(): AssetContextValue {
  const context = useContext(AssetContext);
  if (!context) throw new Error('useAssets must be used inside AssetProvider.');
  return context;
}

export function useAssetUrl(assetId: string | undefined): string | undefined {
  const { urls } = useAssets();
  return assetId ? urls[assetId] : undefined;
}
