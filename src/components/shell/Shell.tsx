import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { BackgroundConfig } from '../../types/workspace';
import { useWorkspace } from '../../state/WorkspaceContext';
import { useRuntime } from '../../state/RuntimeContext';
import { isEditableTarget, matchesShortcut } from '../../lib/keyboard';
import { contrastText, normalizeHex } from '../../lib/color';
import { WallpaperLayer } from '../canvas/WallpaperLayer';
import { WorkspaceCanvas } from '../canvas/Canvas';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { CommandPalette } from './CommandPalette';
import { ToastHost } from './ToastHost';
import { ConfirmDialog } from './ConfirmDialog';
import { ButtonEditor } from '../editor/ButtonEditor';
import { WidgetConfigEditor } from '../editor/WidgetConfigEditor';
import { AddPanel } from '../panels/AddPanel';
import { AppsPanel } from '../panels/AppsPanel';
import { PagesPanel } from '../panels/PagesPanel';
import { BackgroundPanel } from '../panels/BackgroundPanel';
import { SettingsPanel } from '../panels/SettingsPanel';
import { LayersPanel } from '../panels/LayersPanel';
import { HelpPanel } from '../panels/HelpPanel';
import { ShortcutsPanel } from '../panels/ShortcutsPanel';
import { ContextMenuHost } from '../ui/ContextMenuHost';

/**
 * App frame: wallpaper, navigation, top bar, canvas, and every overlay.
 * Also owns the global keyboard shortcuts (palette, save, undo/redo, edit-mode
 * commands, and per-button hotkeys).
 */
export function Shell() {
  const workspace = useWorkspace();
  const runtime = useRuntime();
  const { activePage, settings } = workspace;
  const [mobileNav, setMobileNav] = useState(false);
  // UI preference only: kept outside the workspace document so it never affects backups or undo.
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem('foundydesk.sidebar-collapsed') === '1';
    } catch {
      return false;
    }
  });
  const toggleSidebar = () =>
    setSidebarCollapsed((value) => {
      try {
        window.localStorage.setItem('foundydesk.sidebar-collapsed', value ? '0' : '1');
      } catch {
        /* storage unavailable: preference lasts for this session only */
      }
      return !value;
    });

  // The key handler is registered once; it reads fresh state through this ref.
  const latest = useRef({ workspace, runtime, activePage });
  latest.current = { workspace, runtime, activePage };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing) return;
      const { workspace: ws, runtime: rt, activePage: page } = latest.current;
      const mod = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();
      const editable = isEditableTarget(event.target);

      const editorOpen = rt.editingElementId !== null || rt.configuringElementId !== null;
      const confirmOpen = rt.pendingConfirm !== null;
      const panelOpen = rt.activePanel !== null;
      const paletteOpen = rt.commandOpen;

      // Ctrl/⌘+S — save immediately (even while typing, except behind a confirm dialog).
      if (mod && !event.altKey && !event.shiftKey && key === 's') {
        if (confirmOpen) return;
        event.preventDefault();
        void ws.saveNow().then((ok) =>
          rt.showToast(ok ? 'Workspace saved' : 'Could not save. Browser storage may be full or unavailable.', {
            tone: ok ? 'success' : 'error',
          }),
        );
        return;
      }

      // Ctrl/⌘+K — toggle the command palette, unless another overlay is on top.
      if (mod && !event.altKey && !event.shiftKey && key === 'k') {
        if (confirmOpen) return;
        if (paletteOpen) {
          event.preventDefault();
          rt.setCommandOpen(false);
          return;
        }
        if (editorOpen || panelOpen) return;
        event.preventDefault();
        rt.setCommandOpen(true);
        return;
      }

      // The palette owns its own keyboard handling (arrows, Enter, Escape).
      if (paletteOpen) return;

      // Text fields keep their native editing shortcuts; overlays trap their own keys.
      if (editable || confirmOpen || editorOpen || panelOpen) return;

      // Undo / redo
      if (mod && !event.altKey && key === 'z') {
        event.preventDefault();
        if (event.shiftKey) ws.redo();
        else ws.undo();
        return;
      }
      if (mod && !event.altKey && !event.shiftKey && key === 'y') {
        event.preventDefault();
        ws.redo();
        return;
      }

      // Escape clears the selection first, then leaves edit mode.
      if (event.key === 'Escape') {
        if (rt.selectedIds.length > 0) {
          event.preventDefault();
          rt.setSelectedIds([]);
        } else if (rt.editMode) {
          rt.setEditMode(false);
        }
        return;
      }

      if (rt.editMode) {
        if ((event.key === 'Delete' || event.key === 'Backspace') && rt.selectedIds.length > 0) {
          event.preventDefault();
          rt.deleteElements(rt.selectedIds);
          return;
        }
        if (mod && !event.altKey && key === 'd' && rt.selectedIds.length > 0) {
          event.preventDefault();
          rt.duplicateElements(rt.selectedIds);
          return;
        }
        if (mod && !event.altKey && key === 'c' && rt.selectedIds.length > 0) {
          event.preventDefault();
          rt.copyElements(rt.selectedIds);
          return;
        }
        if (mod && !event.altKey && key === 'v' && rt.hasClipboard) {
          event.preventDefault();
          rt.pasteElements();
          return;
        }
        if (mod && !event.altKey && key === 'a' && page.elements.length > 0) {
          event.preventDefault();
          rt.selectAll();
          return;
        }
      }

      // Per-button hotkeys on the active page (always require a modifier, enforced by the editor).
      for (const element of page.elements) {
        if (element.kind !== 'button') continue;
        const { shortcut, hidden } = element.button.advanced;
        if (!shortcut || hidden) continue;
        if (matchesShortcut(event, shortcut)) {
          event.preventDefault();
          if (!event.repeat) void rt.runButton(element.id);
          return;
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const accent = normalizeHex(settings.accent);
  const themeVars = { '--accent': accent, '--accent-fg': contrastText(accent) } as CSSProperties;

  return (
    <div
      className="relative flex h-dvh w-full overflow-hidden font-sans text-ink antialiased"
      style={themeVars}
      data-theme={settings.theme}
      data-reduce-motion={settings.reduceMotion ? 'true' : 'false'}
      data-edit-mode={runtime.editMode ? 'true' : 'false'}
      data-testid="app-shell"
    >
      <WallpaperLayer background={themedBackground(activePage.background ?? settings.background, settings.theme)} />

      <Sidebar mobileOpen={mobileNav} onCloseMobile={() => setMobileNav(false)} collapsed={sidebarCollapsed} />

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <TopBar onOpenNav={() => setMobileNav(true)} sidebarCollapsed={sidebarCollapsed} onToggleSidebar={toggleSidebar} />
        <main className="relative min-h-0 flex-1" aria-label={`${activePage.name} workspace`}>
          <WorkspaceCanvas />
        </main>
      </div>

      {/* Editors and panels */}
      <ButtonEditor />
      <WidgetConfigEditor />
      <AddPanel />
      <AppsPanel />
      <PagesPanel />
      <BackgroundPanel />
      <SettingsPanel />
      <LayersPanel />
      <HelpPanel />
      <ShortcutsPanel />

      {/* Global overlays */}
      <CommandPalette />
      <ContextMenuHost />
      <ConfirmDialog />
      <ToastHost />
    </div>
  );
}

/**
 * The neutral default wallpapers follow the theme (render-only, nothing is saved), so switching to
 * light does not leave light panels on a dark backdrop. Any other wallpaper is left exactly as chosen.
 */
function themedBackground(background: BackgroundConfig, theme: 'dark' | 'light'): BackgroundConfig {
  if (background.type !== 'preset') return background;
  if (theme === 'light' && background.presetId === 'graphite') return { ...background, presetId: 'paper' };
  if (theme === 'dark' && background.presetId === 'paper') return { ...background, presetId: 'graphite' };
  return background;
}
