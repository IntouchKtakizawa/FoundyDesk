import { useEffect, useState, type ReactNode } from 'react';
import {
  ArrowDownToLine,
  ArrowUpToLine,
  ChevronDown,
  ChevronUp,
  ClipboardCopy,
  ClipboardPaste,
  Clock,
  Copy,
  Files,
  Group,
  Image as ImageIcon,
  ListTodo,
  Lock,
  LockOpen,
  MousePointer2,
  Pencil,
  Plus,
  SlidersHorizontal,
  StickyNote,
  Trash2,
  Ungroup,
} from 'lucide-react';
import type { DeskElement } from '../../types/workspace';
import { WIDGET_CATALOG } from '../../widgets/catalog';
import { restack, type RestackMode } from '../../lib/layers';
import { updatePageElements } from '../../state/mutations';
import { useWorkspace } from '../../state/WorkspaceContext';
import { useRuntime } from '../../state/RuntimeContext';
import { ContextMenu, type MenuItem } from './ContextMenu';

type MenuTarget = { type: 'element'; id: string } | { type: 'canvas' };

interface MenuState {
  x: number;
  y: number;
  target: MenuTarget;
}

const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const KEY = {
  duplicate: IS_MAC ? '⌘D' : 'Ctrl+D',
  copy: IS_MAC ? '⌘C' : 'Ctrl+C',
  paste: IS_MAC ? '⌘V' : 'Ctrl+V',
  delete: IS_MAC ? '⌫' : 'Del',
  selectAll: IS_MAC ? '⌘A' : 'Ctrl+A',
};

function icon(node: ReactNode) {
  return <span className="flex h-4 w-4 items-center justify-center">{node}</span>;
}

/**
 * Single host for all right-click menus. The canvas dispatches
 * `foundydesk:open-context-menu` with coordinates and a target; this component
 * turns that into an element menu or a canvas menu.
 */
export function ContextMenuHost() {
  const [menu, setMenu] = useState<MenuState | null>(null);
  const { activePage, commit } = useWorkspace();
  const {
    editMode,
    setEditMode,
    selectedIds,
    setSelectedIds,
    openEditor,
    openWidgetConfig,
    openPanel,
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
    hasClipboard,
    selectAll,
    showToast,
  } = useRuntime();

  useEffect(() => {
    const onOpen = (event: Event) => {
      const detail = (event as CustomEvent<Partial<MenuState>>).detail;
      if (!detail || typeof detail.x !== 'number' || typeof detail.y !== 'number' || !detail.target) return;
      setMenu({ x: detail.x, y: detail.y, target: detail.target });
    };
    window.addEventListener('foundydesk:open-context-menu', onOpen);
    return () => window.removeEventListener('foundydesk:open-context-menu', onOpen);
  }, []);

  const close = () => setMenu(null);
  const pageId = activePage.id;
  const elements = activePage.elements;

  const applyRestack = (ids: string[], mode: RestackMode) => {
    commit((doc) => updatePageElements(doc, pageId, (list) => restack(list, ids, mode)));
    showToast(mode === 'forward' ? 'Brought forward' : mode === 'backward' ? 'Sent backward' : mode === 'front' ? 'Brought to front' : 'Sent to back', {
      tone: 'success',
    });
  };

  const buildElementItems = (element: DeskElement): MenuItem[] => {
    const targetIds = selectedIds.includes(element.id) ? selectedIds : [element.id];
    const chosen = elements.filter((item) => targetIds.includes(item.id));
    const anyLocked = chosen.some((item) => item.locked);
    const hasGroup = chosen.some((item) => Boolean(item.groupId));
    const isGroupMember = Boolean(element.groupId);
    const name = element.kind === 'button' ? element.button.name : WIDGET_CATALOG[element.widgetType].name;

    const items: MenuItem[] = [
      {
        id: 'edit',
        label: element.kind === 'button' ? 'Edit button' : `Configure ${name}`,
        icon: icon(element.kind === 'button' ? <Pencil className="h-4 w-4" /> : <SlidersHorizontal className="h-4 w-4" />),
        onSelect: () => (element.kind === 'button' ? openEditor(element.id) : openWidgetConfig(element.id)),
      },
    ];

    if (element.kind === 'button' && !editMode) {
      items.push({
        id: 'open',
        label: 'Open / run',
        icon: icon(<MousePointer2 className="h-4 w-4" />),
        onSelect: () => void runButton(element.id),
      });
    }

    items.push(
      {
        id: 'duplicate',
        label: 'Duplicate',
        hint: KEY.duplicate,
        icon: icon(<Copy className="h-4 w-4" />),
        onSelect: () => duplicateElements(targetIds),
      },
      {
        id: 'copy',
        label: 'Copy',
        hint: KEY.copy,
        icon: icon(<ClipboardCopy className="h-4 w-4" />),
        onSelect: () => copyElements(targetIds),
      },
      {
        id: 'paste',
        label: 'Paste',
        hint: KEY.paste,
        disabled: !hasClipboard,
        icon: icon(<ClipboardPaste className="h-4 w-4" />),
        onSelect: () => pasteElements(),
      },
      {
        id: 'lock',
        label: anyLocked ? 'Unlock' : 'Lock in place',
        icon: icon(anyLocked ? <LockOpen className="h-4 w-4" /> : <Lock className="h-4 w-4" />),
        onSelect: () => toggleLock(targetIds),
      },
    );

    if (targetIds.length >= 2) {
      items.push({
        id: 'group',
        label: 'Group selection',
        icon: icon(<Group className="h-4 w-4" />),
        onSelect: () => groupElements(targetIds),
      });
    }
    if (isGroupMember || hasGroup) {
      items.push({
        id: 'ungroup',
        label: 'Ungroup',
        icon: icon(<Ungroup className="h-4 w-4" />),
        onSelect: () => ungroupElements(targetIds),
      });
    }

    const lockedHint = anyLocked ? 'Unlock first' : undefined;
    items.push(
      {
        id: 'forward',
        label: 'Bring forward',
        icon: icon(<ChevronUp className="h-4 w-4" />),
        separatorBefore: true,
        onSelect: () => applyRestack(targetIds, 'forward'),
      },
      {
        id: 'backward',
        label: 'Send backward',
        icon: icon(<ChevronDown className="h-4 w-4" />),
        onSelect: () => applyRestack(targetIds, 'backward'),
      },
      {
        id: 'front',
        label: 'Bring to front',
        icon: icon(<ArrowUpToLine className="h-4 w-4" />),
        onSelect: () => applyRestack(targetIds, 'front'),
      },
      {
        id: 'back',
        label: 'Send to back',
        icon: icon(<ArrowDownToLine className="h-4 w-4" />),
        onSelect: () => applyRestack(targetIds, 'back'),
      },
      {
        id: 'delete',
        label: 'Delete',
        hint: lockedHint ?? KEY.delete,
        danger: true,
        separatorBefore: true,
        icon: icon(<Trash2 className="h-4 w-4" />),
        onSelect: () => deleteElements(targetIds),
      },
    );

    return items;
  };

  const buildCanvasItems = (): MenuItem[] => {
    const items: MenuItem[] = [
      {
        id: 'add-button',
        label: 'Add a custom button',
        icon: icon(<Plus className="h-4 w-4" />),
        onSelect: () => addButton('tile'),
      },
      {
        id: 'add-clock',
        label: 'Add a clock widget',
        icon: icon(<Clock className="h-4 w-4" />),
        onSelect: () => addWidget('clock'),
      },
      {
        id: 'add-notes',
        label: 'Add a notes widget',
        icon: icon(<StickyNote className="h-4 w-4" />),
        onSelect: () => addWidget('notes'),
      },
      {
        id: 'add-todo',
        label: 'Add a to-do widget',
        icon: icon(<ListTodo className="h-4 w-4" />),
        onSelect: () => addWidget('todo'),
      },
      {
        id: 'paste',
        label: 'Paste here',
        hint: KEY.paste,
        disabled: !hasClipboard,
        separatorBefore: true,
        icon: icon(<ClipboardPaste className="h-4 w-4" />),
        onSelect: () => pasteElements(),
      },
      {
        id: 'select-all',
        label: 'Select all elements',
        hint: KEY.selectAll,
        disabled: elements.length === 0,
        icon: icon(<MousePointer2 className="h-4 w-4" />),
        onSelect: () => {
          setEditMode(true);
          selectAll();
        },
      },
      {
        id: 'wallpaper',
        label: 'Change wallpaper…',
        separatorBefore: true,
        icon: icon(<ImageIcon className="h-4 w-4" />),
        onSelect: () => openPanel('background'),
      },
      {
        id: 'pages',
        label: 'Manage pages…',
        icon: icon(<Files className="h-4 w-4" />),
        onSelect: () => openPanel('pages'),
      },
    ];

    if (editMode) {
      items.push({
        id: 'exit-edit',
        label: 'Exit edit mode',
        separatorBefore: true,
        icon: icon(<Pencil className="h-4 w-4" />),
        onSelect: () => {
          setSelectedIds([]);
          setEditMode(false);
        },
      });
    }
    return items;
  };

  let items: MenuItem[] = [];
  let header: string | undefined;
  let label = 'Workspace options';

  if (menu) {
    const target = menu.target;
    const element = target.type === 'element' ? elements.find((item) => item.id === target.id) : undefined;
    if (element) {
      items = buildElementItems(element);
      header = element.kind === 'button' ? element.button.name : WIDGET_CATALOG[element.widgetType].name;
      label = `Options for ${header}`;
    } else {
      items = buildCanvasItems();
      header = undefined;
      label = 'Canvas options';
    }
  }

  return <ContextMenu open={menu !== null} x={menu?.x ?? 0} y={menu?.y ?? 0} items={items} onClose={close} label={label} header={header} />;
}
