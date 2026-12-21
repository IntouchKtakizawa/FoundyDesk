import { openDB, deleteDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { StoredAsset, WorkspaceDoc } from '../types/workspace';
import { ASSET_STORE, DB_NAME, DB_VERSION, WORKSPACE_KEY, WORKSPACE_STORE } from '../lib/constants';

interface FoundyDeskDB extends DBSchema {
  workspace: {
    key: string;
    value: WorkspaceDoc;
  };
  assets: {
    key: string;
    value: StoredAsset;
  };
}

let dbPromise: Promise<IDBPDatabase<FoundyDeskDB>> | null = null;

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

export function getDatabase(): Promise<IDBPDatabase<FoundyDeskDB>> {
  if (!hasIndexedDb()) return Promise.reject(new Error('IndexedDB is not available in this browser.'));
  if (!dbPromise) {
    dbPromise = openDB<FoundyDeskDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(WORKSPACE_STORE)) db.createObjectStore(WORKSPACE_STORE);
        if (!db.objectStoreNames.contains(ASSET_STORE)) db.createObjectStore(ASSET_STORE, { keyPath: 'id' });
      },
      blocked() {
        console.warn('FoundyDesk: another tab is holding an older database version.');
      },
    }).catch((error) => {
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}

export async function loadWorkspace(): Promise<WorkspaceDoc | null> {
  try {
    const db = await getDatabase();
    return (await db.get(WORKSPACE_STORE, WORKSPACE_KEY)) ?? null;
  } catch (error) {
    console.warn('FoundyDesk: could not read saved workspace.', error);
    return null;
  }
}

export async function saveWorkspace(doc: WorkspaceDoc): Promise<void> {
  const db = await getDatabase();
  await db.put(WORKSPACE_STORE, doc, WORKSPACE_KEY);
}

export async function saveAsset(asset: StoredAsset): Promise<void> {
  const db = await getDatabase();
  await db.put(ASSET_STORE, asset);
}

export async function getAsset(id: string): Promise<StoredAsset | undefined> {
  try {
    const db = await getDatabase();
    return await db.get(ASSET_STORE, id);
  } catch (error) {
    console.warn('FoundyDesk: could not read asset.', error);
    return undefined;
  }
}

export async function getAllAssets(): Promise<StoredAsset[]> {
  try {
    const db = await getDatabase();
    return await db.getAll(ASSET_STORE);
  } catch (error) {
    console.warn('FoundyDesk: could not list assets.', error);
    return [];
  }
}

export async function deleteAsset(id: string): Promise<void> {
  try {
    const db = await getDatabase();
    await db.delete(ASSET_STORE, id);
  } catch (error) {
    console.warn('FoundyDesk: could not delete asset.', error);
  }
}

/** Used by tests and the "reset everything" flow. */
export async function clearDatabase(): Promise<void> {
  if (!hasIndexedDb()) return;
  try {
    const db = await getDatabase();
    await Promise.all([db.clear(WORKSPACE_STORE), db.clear(ASSET_STORE)]);
  } catch (error) {
    console.warn('FoundyDesk: could not clear database.', error);
  }
}

export async function closeAndDeleteDatabase(): Promise<void> {
  if (!hasIndexedDb()) return;
  try {
    if (dbPromise) {
      const db = await dbPromise;
      db.close();
    }
  } catch {
    // ignore
  }
  dbPromise = null;
  await deleteDB(DB_NAME);
}
