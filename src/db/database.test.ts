import { beforeEach, describe, expect, it } from 'vitest';
import { clearDatabase, deleteAsset, getAllAssets, getAsset, loadWorkspace, saveAsset, saveWorkspace } from './database';
import { createInitialDoc } from '../state/WorkspaceContext';
import type { StoredAsset } from '../types/workspace';

const asset = (id: string): StoredAsset => ({
  id,
  name: `${id}.png`,
  type: 'image/png',
  size: 6,
  createdAt: 123,
  blob: new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' }),
});

describe('IndexedDB persistence', () => {
  beforeEach(async () => {
    await clearDatabase();
  });

  it('returns null when nothing has been saved yet', async () => {
    expect(await loadWorkspace()).toBeNull();
  });

  it('saves and reloads the full workspace document', async () => {
    const doc = createInitialDoc();
    doc.settings.accent = '#22C55E';
    await saveWorkspace(doc);
    const loaded = await loadWorkspace();
    expect(loaded).not.toBeNull();
    expect(loaded!.pages.map((page) => page.name)).toEqual(doc.pages.map((page) => page.name));
    expect(loaded!.settings.accent).toBe('#22C55E');
    expect(loaded!.pages[0].elements.length).toBeGreaterThan(0);
  });

  it('overwrites the single workspace record on subsequent saves', async () => {
    const doc = createInitialDoc();
    await saveWorkspace(doc);
    await saveWorkspace({ ...doc, settings: { ...doc.settings, theme: 'light' } });
    expect((await loadWorkspace())!.settings.theme).toBe('light');
  });

  it('stores, lists, and deletes assets', async () => {
    await saveAsset(asset('asset_a'));
    await saveAsset(asset('asset_b'));
    expect((await getAsset('asset_a'))?.name).toBe('asset_a.png');
    expect((await getAllAssets()).map((item) => item.id).sort()).toEqual(['asset_a', 'asset_b']);
    await deleteAsset('asset_a');
    expect(await getAsset('asset_a')).toBeUndefined();
    expect((await getAllAssets()).map((item) => item.id)).toEqual(['asset_b']);
  });

  it('clearDatabase removes both workspaces and assets', async () => {
    await saveWorkspace(createInitialDoc());
    await saveAsset(asset('asset_c'));
    await clearDatabase();
    expect(await loadWorkspace()).toBeNull();
    expect(await getAllAssets()).toEqual([]);
  });
});
