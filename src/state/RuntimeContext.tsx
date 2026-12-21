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
import type {
  ButtonAction,
  ButtonElement,
  DashboardPage,
  DeskElement,
  PanelId,
  WidgetType,
} from '../types/workspace';
import { GRID_COLUMNS } from '../lib/constants';
import { deepClone, newId } from '../lib/id';
import { executeAction, type ActionOutcome } from '../lib/actions';
import { BUTTON_PRESETS, createButtonElement } from '../lib/buttonDefaults';
import { cloneElement, removeElements, updatePageElements } from './mutations';
import { findFreeSpot } from '../lib/grid';
import { nextZ } from '../lib/layers';
import { createWidgetElement, WIDGET_CATALOG, isWidgetType } from '../widgets/catalog';
import { timerStore } from './timerStore';
import { useWorkspace } from './WorkspaceContext';

export type ToastTone = 'info' | 'success' | 'error';

export interface Toast {
  id: string;
  message: string;
  tone: ToastTone;
  actionLabel?: string;
  onAction?: () => void;
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger';
}

interface PendingConfirm extends ConfirmOptions {
  resolve: (confirmed: boolean) => void;
}

export interface ToastOptions {
  tone?: ToastTone;
  actionLabel?: string;
  onAction?: () => void;
  duration?: number;
}

export interface GridPoint {
  x: number;
  y: number;
}

interface RuntimeValue {
  editMode: boolean;
  setEditMode: (on: boolean) => void;
  selectedIds: string[];
  setSelectedIds: (ids: string[]) => void;
  selectElement: (id: string | null, additive?: boolean) => void;
  selectAll: () => void;
  activePanel: PanelId | null;
  openPanel: (panel: PanelId | null) => void;
  editingElementId: string | null;
  openEditor: (id: string | null) => void;
  configuringElementId: string | null;
  openWidgetConfig: (id: string | null) => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  toasts: Toast[];
  showToast: (message: string, options?: ToastOptions) => void;
  dismissToast: (id: string) => void;
  pendingConfirm: PendingConfirm | null;
  requestConfirm: (options: ConfirmOptions) => Promise<boolean>;
  resolveConfirm: (confirmed: boolean) => void;
  runAction: (action: ButtonAction) => Promise<ActionOutcome>;
  runButton: (elementId: string) => Promise<ActionOutcome>;
  addButton: (presetId?: string, at?: GridPoint) => void;
  addWidget: (type: WidgetType, at?: GridPoint) => void;
  duplicateElements: (ids: string[]) => void;
  deleteElements: (ids: string[]) => void;
  toggleLock: (ids: string[]) => void;
  groupElements: (ids: string[]) => void;
  ungroupElements: (ids: string[]) => void;
  copyElements: (ids: string[]) => void;
  pasteElements: (at?: GridPoint) => void;
  hasClipboard: boolean;
}

const RuntimeContext = createContext<RuntimeValue | null>(null);

function rectsOf(elements: DeskElement[]) {
  return elements.map(({ x, y, w, h }) => ({ x, y, w, h }));
}

/** Find a free cell starting at (startX, startY) and scanning right/down. */
export function findSpotFrom(elements: DeskElement[], w: number, h: number, start?: GridPoint): { x: number; y: number; w: number; h: number } {
  const width = Math.min(w, GRID_COLUMNS);
  if (!start) {
    const spot = findFreeSpot(rectsOf(elements), width, h);
    return { ...spot, w: width, h };
  }
  const sx = Math.max(0, Math.min(GRID_COLUMNS - width, start.x));
  const sy = Math.max(0, start.y);
  const bottom = Math.max(24, ...elements.map((el) => el.y + el.h + 2));
  const rects = rectsOf(elements);
  for (let y = sy; y < Math.max(bottom, sy + 24); y += 1) {
    const xStart = y === sy ? sx : 0;
    for (let x = xStart; x <= GRID_COLUMNS - width; x += 1) {
      const candidate = { x, y, w: width, h };
      const clash = rects.some(
        (r) => candidate.x < r.x + r.w && candidate.x + candidate.w > r.x && candidate.y < r.y + r.h && candidate.y + candidate.h > r.y,
      );
      if (!clash) return { x, y, w: width, h };
    }
  }
  return { x: 0, y: bottom, w: width, h };
}

export function RuntimeProvider({ children }: { children: ReactNode }) {
  const { doc, activePage, commit, undo, goToPage } = useWorkspace();
  const [editMode, setEditModeState] = useState(false);
  const [selectedIds, setSelectedIdsState] = useState<string[]>([]);
  const [activePanel, setActivePanel] = useState<PanelId | null>(null);
  const [editingElementId, setEditingElementId] = useState<string | null>(null);
  const [configuringElementId, setConfiguringElementId] = useState<string | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const [clipboard, setClipboard] = useState<DeskElement[] | null>(null);

  const docRef = useRef(doc);
  docRef.current = doc;
  const activePageRef = useRef(activePage);
  activePageRef.current = activePage;
  const selectedRef = useRef(selectedIds);
  selectedRef.current = selectedIds;

  const dismissToast = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, options: ToastOptions = {}) => {
      const id = newId('toast');
      setToasts((current) => [
        ...current.slice(-2),
        { id, message, tone: options.tone ?? 'info', actionLabel: options.actionLabel, onAction: options.onAction },
      ]);
      window.setTimeout(() => dismissToast(id), options.duration ?? (options.actionLabel ? 6000 : 3600));
    },
    [dismissToast],
  );

  const requestConfirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        setPendingConfirm({ ...options, resolve });
      }),
    [],
  );

  const resolveConfirm = useCallback(
    (confirmed: boolean) => {
      setPendingConfirm((current) => {
        current?.resolve(confirmed);
        return null;
      });
    },
    [],
  );

  // Clear transient editing state when switching pages.
  useEffect(() => {
    setSelectedIdsState([]);
    setEditingElementId(null);
    setConfiguringElementId(null);
  }, [activePage.id]);

  const setEditMode = useCallback(
    (on: boolean) => {
      setEditModeState(on);
      if (!on) {
        setSelectedIdsState([]);
        setEditingElementId(null);
        setConfiguringElementId(null);
      }
    },
    [],
  );

  const setSelectedIds = useCallback((ids: string[]) => {
    setSelectedIdsState(Array.from(new Set(ids)));
  }, []);

  const selectElement = useCallback((id: string | null, additive = false) => {
    if (id === null) {
      if (!additive) setSelectedIdsState([]);
      return;
    }
    const elements = activePageRef.current?.elements ?? [];
    const target = elements.find((element) => element.id === id);
    if (!target) return;
    const groupIds = target.groupId ? elements.filter((el) => el.groupId === target.groupId).map((el) => el.id) : [target.id];
    setSelectedIdsState((current) => {
      if (!additive) return Array.from(new Set(groupIds));
      const next = new Set(current);
      const allSelected = groupIds.every((gid) => next.has(gid));
      for (const gid of groupIds) {
        if (allSelected) next.delete(gid);
        else next.add(gid);
      }
      return Array.from(next);
    });
  }, []);

  const selectAll = useCallback(() => {
    const elements = activePageRef.current?.elements ?? [];
    setSelectedIdsState(elements.filter((element) => !element.locked).map((element) => element.id));
  }, []);

  const openPanel = useCallback((panel: PanelId | null) => {
    setActivePanel(panel);
    if (panel) setCommandOpen(false);
  }, []);

  const openEditor = useCallback((id: string | null) => {
    setEditingElementId(id);
    if (id) {
      setActivePanel(null);
      setCommandOpen(false);
    }
  }, []);

  const openWidgetConfig = useCallback((id: string | null) => {
    setConfiguringElementId(id);
    if (id) {
      setActivePanel(null);
      setCommandOpen(false);
    }
  }, []);

  const runAction = useCallback(
    async (action: ButtonAction): Promise<ActionOutcome> => {
      const runtime = {
        pages: docRef.current.pages,
        appUrls: docRef.current.settings.appUrls,
        openPage: (pageId: string) => goToPage(pageId),
        openPanel: (panel: PanelId) => {
          setActivePanel(panel);
          setCommandOpen(false);
        },
        startTimer: (minutes: number, widgetId?: string): string => {
          const page = activePageRef.current;
          const timers = page.elements.filter(
            (element): element is Extract<DeskElement, { kind: 'widget'; widgetType: 'timer' }> =>
              element.kind === 'widget' && element.widgetType === 'timer',
          );
          const preferred = widgetId ? timers.find((timer) => timer.id === widgetId) : undefined;
          const existing = preferred ?? timers[0];
          if (existing) {
            timerStore.ensure(existing.id, existing.config.defaultMinutes);
            timerStore.start(existing.id, minutes);
            return `Timer started · ${minutes} min`;
          }
          const createdId = newId('wdg');
          const pageId = page.id;
          commit((current) =>
            updatePageElements(current, pageId, (elements) => {
              const spot = findFreeSpot(rectsOf(elements), 2, 2);
              const rect = { ...spot, w: 2, h: 2 };
              const element = createWidgetElement('timer', rect, { title: 'Timer', defaultMinutes: minutes }, { z: nextZ(elements) });
              element.id = createdId;
              return [...elements, element];
            }),
          );
          // The timer store is independent of React, so it can start right away.
          timerStore.start(createdId, minutes);
          return `Timer started · ${minutes} min`;
        },
      };
      const outcome = await executeAction(action, runtime);
      if (outcome.ok) {
        if (outcome.message) showToast(outcome.message, { tone: 'success' });
      } else {
        showToast(outcome.message, { tone: 'error' });
      }
      return outcome;
    },
    [commit, goToPage, showToast],
  );

  const runButton = useCallback(
    async (elementId: string): Promise<ActionOutcome> => {
      const current = docRef.current;
      let button: ButtonElement | undefined;
      for (const page of current.pages) {
        const found = page.elements.find((element) => element.id === elementId);
        if (found && found.kind === 'button') {
          button = found;
          break;
        }
      }
      if (!button) return { ok: false, message: 'That button no longer exists.' };
      const config = button.button;
      if (config.advanced.confirm) {
        const confirmed = await requestConfirm({
          title: config.name,
          message: config.advanced.confirmMessage || 'Are you sure you want to continue?',
          confirmLabel: 'Continue',
        });
        if (!confirmed) return { ok: true };
      }
      return runAction(config.action);
    },
    [requestConfirm, runAction],
  );

  const addButton = useCallback(
    (presetId = 'tile', at?: GridPoint) => {
      const preset = BUTTON_PRESETS.find((item) => item.id === presetId) ?? BUTTON_PRESETS[1];
      const pageId = activePageRef.current.id;
      const id = newId('btn');
      commit((current) => {
        const page = current.pages.find((p) => p.id === pageId);
        if (!page) return current;
        return updatePageElements(current, pageId, (elements) => {
          const rect = findSpotFrom(elements, preset.size.w, preset.size.h, at);
          const element = createButtonElement(rect, preset.config, { z: nextZ(elements) });
          element.id = id;
          return [...elements, element];
        });
      });
      setSelectedIdsState([id]);
      setEditModeState(true);
      setEditingElementId(id);
      setActivePanel(null);
    },
    [commit],
  );

  const addWidget = useCallback(
    (type: WidgetType, at?: GridPoint) => {
      if (!isWidgetType(type)) return;
      const catalog = WIDGET_CATALOG[type];
      const pageId = activePageRef.current.id;
      const id = newId('wdg');
      commit((current) => {
        const page = current.pages.find((p) => p.id === pageId);
        if (!page) return current;
        return updatePageElements(current, pageId, (elements) => {
          const rect = findSpotFrom(elements, catalog.defaultSize.w, catalog.defaultSize.h, at);
          const element = createWidgetElement(type, rect, {}, { z: nextZ(elements) });
          element.id = id;
          return [...elements, element];
        });
      });
      setSelectedIdsState([id]);
      setEditModeState(true);
      showToast(`${catalog.name} added`, {
        tone: 'success',
        actionLabel: 'Configure',
        onAction: () => setConfiguringElementId(id),
      });
    },
    [commit, showToast],
  );

  const duplicateElements = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const pageId = activePageRef.current.id;
      const idMap = new Map<string, string>();
      for (const id of ids) idMap.set(id, newId('el'));
      const newIds = ids.map((id) => idMap.get(id) as string);
      commit((current) => {
        const page = current.pages.find((p) => p.id === pageId);
        if (!page) return current;
        return updatePageElements(current, pageId, (elements) => {
          const next = [...elements];
          for (const id of ids) {
            const original = elements.find((element) => element.id === id);
            const freshId = idMap.get(id);
            if (!original || !freshId) continue;
            const rect = findSpotFrom(next, original.w, original.h, {
              x: Math.min(GRID_COLUMNS - original.w, original.x + 1),
              y: original.y + 1,
            });
            const copy = cloneElement(original, freshId, nextZ(next));
            copy.x = rect.x;
            copy.y = rect.y;
            copy.locked = false;
            next.push(copy);
          }
          return next;
        });
      });
      setSelectedIdsState(newIds);
      showToast(newIds.length === 1 ? 'Duplicated' : `Duplicated ${newIds.length} elements`, { tone: 'success' });
    },
    [commit, showToast],
  );

  const deleteElements = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const pageId = activePageRef.current.id;
      const elements = activePageRef.current.elements;
      const targets = elements.filter((element) => ids.includes(element.id));
      const deletable = targets.filter((element) => !element.locked);
      const skipped = targets.length - deletable.length;
      if (deletable.length === 0) {
        showToast(skipped > 0 ? 'Locked elements can’t be deleted. Unlock them first.' : 'Nothing to delete.');
        return;
      }
      const deleteIds = deletable.map((element) => element.id);
      for (const element of deletable) if (element.kind === 'widget' && element.widgetType === 'timer') timerStore.remove(element.id);
      commit((current) => removeElements(current, pageId, deleteIds));
      const remaining = selectedRef.current.filter((id) => !deleteIds.includes(id));
      setSelectedIdsState(remaining);
      const noun = deleteIds.length === 1 ? deletable[0].kind : `${deleteIds.length} elements`;
      showToast(skipped > 0 ? `Deleted ${noun}. Locked elements were kept.` : `Deleted ${noun}`, {
        actionLabel: 'Undo',
        onAction: undo,
      });
    },
    [commit, showToast, undo],
  );

  const toggleLock = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const pageId = activePageRef.current.id;
      const target = new Set(ids);
      const elements = activePageRef.current.elements;
      const chosen = elements.filter((element) => target.has(element.id));
      if (chosen.length === 0) return;
      const lock = !chosen.every((element) => element.locked);
      commit((current) =>
        updatePageElements(current, pageId, (list) => list.map((element) => (target.has(element.id) ? { ...element, locked: lock } : element))),
      );
      if (lock) {
        setSelectedIdsState((current) => current.filter((id) => !target.has(id)));
      }
      showToast(lock ? (chosen.length === 1 ? 'Locked in place' : `${chosen.length} elements locked`) : 'Unlocked', { tone: 'success' });
    },
    [commit, showToast],
  );

  const groupElements = useCallback(
    (ids: string[]) => {
      if (ids.length < 2) {
        showToast('Select two or more elements to group them. Hold Shift while clicking.');
        return;
      }
      const pageId = activePageRef.current.id;
      const target = new Set(ids);
      const groupId = newId('grp');
      commit((current) =>
        updatePageElements(current, pageId, (list) => list.map((element) => (target.has(element.id) ? { ...element, groupId } : element))),
      );
      showToast(`Grouped ${ids.length} elements`, { tone: 'success' });
    },
    [commit, showToast],
  );

  const ungroupElements = useCallback(
    (ids: string[]) => {
      const pageId = activePageRef.current.id;
      const elements = activePageRef.current.elements;
      const groupIds = new Set(elements.filter((element) => ids.includes(element.id) && element.groupId).map((element) => element.groupId as string));
      if (groupIds.size === 0) return;
      commit((current) =>
        updatePageElements(current, pageId, (list) =>
          list.map((element) => (element.groupId && groupIds.has(element.groupId) ? { ...element, groupId: null } : element)),
        ),
      );
      showToast('Group removed', { tone: 'success' });
    },
    [commit, showToast],
  );

  const copyElements = useCallback(
    (ids: string[]) => {
      const elements = activePageRef.current.elements.filter((element) => ids.includes(element.id));
      if (elements.length === 0) return;
      setClipboard(deepClone(elements));
      showToast(elements.length === 1 ? `Copied ${elements[0].kind}` : `Copied ${elements.length} elements`);
    },
    [showToast],
  );

  const pasteElements = useCallback(
    (at?: GridPoint) => {
      if (!clipboard || clipboard.length === 0) return;
      const pageId = activePageRef.current.id;
      const source = clipboard;
      const idMap = source.map(() => newId('el'));
      const newIds = [...idMap];
      commit((current) => {
        const page = current.pages.find((p) => p.id === pageId);
        if (!page) return current;
        return updatePageElements(current, pageId, (elements) => {
          const next = [...elements];
          const anchor = source[0];
          const baseStart = at ? at : { x: Math.min(GRID_COLUMNS - anchor.w, anchor.x + 1), y: anchor.y + 1 };
          const placedFirst = findSpotFrom(next, anchor.w, anchor.h, baseStart);
          const groupId = source.length > 1 ? newId('grp') : null;
          source.forEach((original, index) => {
            const offsetX = original.x - anchor.x;
            const offsetY = original.y - anchor.y;
            const wanted = { x: Math.min(GRID_COLUMNS - original.w, Math.max(0, placedFirst.x + offsetX)), y: Math.max(0, placedFirst.y + offsetY) };
            const rect = index === 0 ? placedFirst : findSpotFrom(next, original.w, original.h, wanted);
            const copy = cloneElement(original, idMap[index], nextZ(next));
            copy.x = rect.x;
            copy.y = rect.y;
            copy.locked = false;
            copy.groupId = groupId;
            next.push(copy);
          });
          return next;
        });
      });
      setSelectedIdsState(newIds);
      showToast(newIds.length === 1 ? 'Pasted' : `Pasted ${newIds.length} elements`, { tone: 'success' });
    },
    [clipboard, commit, showToast],
  );

  const value = useMemo<RuntimeValue>(
    () => ({
      editMode,
      setEditMode,
      selectedIds,
      setSelectedIds,
      selectElement,
      selectAll,
      activePanel,
      openPanel,
      editingElementId,
      openEditor,
      configuringElementId,
      openWidgetConfig,
      commandOpen,
      setCommandOpen,
      toasts,
      showToast,
      dismissToast,
      pendingConfirm,
      requestConfirm,
      resolveConfirm,
      runAction,
      runButton,
      addButton,
      addWidget,
      duplicateElements,
      deleteElements,
      toggleLock,
      groupElements,
      ungroupElements,
      copyElements,
      pasteElements,
      hasClipboard: clipboard !== null,
    }),
    [
      editMode,
      setEditMode,
      selectedIds,
      setSelectedIds,
      selectElement,
      selectAll,
      activePanel,
      openPanel,
      editingElementId,
      openEditor,
      configuringElementId,
      openWidgetConfig,
      commandOpen,
      toasts,
      showToast,
      dismissToast,
      pendingConfirm,
      requestConfirm,
      resolveConfirm,
      runAction,
      runButton,
      addButton,
      addWidget,
      duplicateElements,
      deleteElements,
      toggleLock,
      groupElements,
      ungroupElements,
      copyElements,
      pasteElements,
      clipboard,
    ],
  );

  return <RuntimeContext.Provider value={value}>{children}</RuntimeContext.Provider>;
}

export function useRuntime(): RuntimeValue {
  const context = useContext(RuntimeContext);
  if (!context) throw new Error('useRuntime must be used inside RuntimeProvider.');
  return context;
}

export type { DashboardPage };
