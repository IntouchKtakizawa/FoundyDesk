import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { DashboardPage, DocUpdater, WorkspaceDoc } from '../types/workspace';
import { AUTOSAVE_DELAY_MS, DEFAULT_ACCENT } from '../lib/constants';
import { defaultBackground, createDefaultWorkspace } from '../lib/templates';
import { sanitizeWorkspace } from '../lib/validation';
import { loadWorkspace, saveWorkspace } from '../db/database';
import { createHistory, historyReducer } from './workspaceReducer';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export function createInitialDoc(): WorkspaceDoc {
  const pages = createDefaultWorkspace();
  return {
    version: 1,
    pages,
    activePageId: pages[0].id,
    settings: {
      accent: DEFAULT_ACCENT,
      theme: 'dark',
      background: defaultBackground(),
      appUrls: {},
      snapToGrid: true,
      showGrid: true,
      showWidgetHeaders: true,
      reduceMotion: false,
    },
    updatedAt: Date.now(),
  };
}

interface WorkspaceContextValue {
  doc: WorkspaceDoc;
  pages: DashboardPage[];
  activePage: DashboardPage;
  settings: WorkspaceDoc['settings'];
  hydrated: boolean;
  saveStatus: SaveStatus;
  lastSavedAt: number | null;
  canUndo: boolean;
  canRedo: boolean;
  commit: (recipe: DocUpdater) => void;
  amend: (recipe: DocUpdater) => void;
  undo: () => void;
  redo: () => void;
  replaceDoc: (doc: WorkspaceDoc) => void;
  goToPage: (pageId: string) => void;
  saveNow: () => Promise<boolean>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [history, dispatch] = useReducer(historyReducer, undefined, () => createHistory(createInitialDoc()));
  const [hydrated, setHydrated] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const presentRef = useRef(history.present);
  presentRef.current = history.present;
  const saveSeq = useRef(0);

  // Load the saved workspace once on startup.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const stored = await loadWorkspace();
      if (cancelled) return;
      const sanitized = stored ? sanitizeWorkspace(stored) : null;
      if (sanitized) dispatch({ type: 'replace', doc: sanitized });
      setHydrated(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const persist = useCallback(async (doc: WorkspaceDoc, seq: number) => {
    try {
      await saveWorkspace(doc);
      if (seq === saveSeq.current) {
        setSaveStatus('saved');
        setLastSavedAt(Date.now());
      }
      return true;
    } catch (error) {
      console.warn('FoundyDesk: autosave failed.', error);
      if (seq === saveSeq.current) setSaveStatus('error');
      return false;
    }
  }, []);

  // Debounced autosave whenever the workspace changes.
  useEffect(() => {
    if (!hydrated) return;
    const seq = ++saveSeq.current;
    setSaveStatus('saving');
    const timer = window.setTimeout(() => {
      void persist(presentRef.current, seq);
    }, AUTOSAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [history.present, hydrated, persist]);

  // Last-chance flush when the tab is hidden or closed.
  useEffect(() => {
    if (!hydrated) return;
    const flush = () => {
      void saveWorkspace(presentRef.current).catch(() => undefined);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [hydrated]);

  const commit = useCallback((recipe: DocUpdater) => dispatch({ type: 'commit', recipe }), []);
  const amend = useCallback((recipe: DocUpdater) => dispatch({ type: 'amend', recipe }), []);
  const undo = useCallback(() => dispatch({ type: 'undo' }), []);
  const redo = useCallback(() => dispatch({ type: 'redo' }), []);
  const replaceDoc = useCallback((doc: WorkspaceDoc) => dispatch({ type: 'replace', doc }), []);

  const goToPage = useCallback(
    (pageId: string) => {
      dispatch({
        type: 'amend',
        recipe: (doc) => (doc.activePageId === pageId || !doc.pages.some((p) => p.id === pageId) ? doc : { ...doc, activePageId: pageId }),
      });
    },
    [],
  );

  const saveNow = useCallback(async (): Promise<boolean> => {
    const seq = ++saveSeq.current;
    setSaveStatus('saving');
    return persist(presentRef.current, seq);
  }, [persist]);

  const activePage = useMemo(
    () => history.present.pages.find((page) => page.id === history.present.activePageId) ?? history.present.pages[0],
    [history.present],
  );

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      doc: history.present,
      pages: history.present.pages,
      activePage,
      settings: history.present.settings,
      hydrated,
      saveStatus,
      lastSavedAt,
      canUndo: history.past.length > 0,
      canRedo: history.future.length > 0,
      commit,
      amend,
      undo,
      redo,
      replaceDoc,
      goToPage,
      saveNow,
    }),
    [
      history.present,
      history.past.length,
      history.future.length,
      activePage,
      hydrated,
      saveStatus,
      lastSavedAt,
      commit,
      amend,
      undo,
      redo,
      replaceDoc,
      goToPage,
      saveNow,
    ],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error('useWorkspace must be used inside WorkspaceProvider.');
  return context;
}
