# FoundyDesk architecture

This document explains how FoundyDesk is put together, where to look when changing something, and how to extend it. It describes the code as it exists at version **1.0.0**. For the user-facing guide see [`README.md`](README.md).

## 1. Design in one paragraph

FoundyDesk is a single-page React application with **no backend and no router**. The whole dashboard is one plain JSON-serialisable document (`WorkspaceDoc`) held in a reducer with undo/redo history, mirrored to IndexedDB by a debounced autosave. Every pixel on the canvas is derived from that document: pages own elements, elements are either a button (a typed action plus appearance) or a widget (a known widget type plus a typed config). User-facing operations go through a small set of mutation helpers and are applied as `commit` (undoable) or `amend` (silent, for live edits and page switching). Runtime UI state — edit mode, selection, open panels, editors, toasts, confirmation dialogs — lives in a separate context that never touches persisted data.

```
┌──────────────────────────────────────────────────────────────────────┐
│  WorkspaceProvider   history · autosave · hydration (IndexedDB)      │
│  └─ AssetProvider    uploaded images in memory + IndexedDB           │
│     └─ RuntimeProvider  edit mode · selection · panels · toasts ·    │
│                         confirm · editor target · action execution   │
│        └─ Shell      layout + global keyboard shortcuts              │
│           ├─ Sidebar · TopBar                                        │
│           ├─ Canvas (WallpaperLayer → DndContext → ElementView …)    │
│           └─ Panels, EditorHost, CommandPalette, ContextMenuHost,    │
│              ConfirmDialog, ToastHost, IconPicker                    │
└──────────────────────────────────────────────────────────────────────┘
```

## 2. Technology

| Concern | Choice |
| --- | --- |
| UI | React 19, function components and hooks only |
| Language | TypeScript 5.7, `strict` with `noUnusedLocals` / `noUnusedParameters` |
| Build | Vite 6 (`@vitejs/plugin-react`), `tsc -b` runs before `vite build` |
| Styling | Tailwind CSS v4 via `@tailwindcss/vite`; design tokens and component classes as CSS custom properties in `src/index.css` |
| Fonts | `@fontsource-variable/manrope` and `@fontsource-variable/jetbrains-mono`, bundled locally (no font CDN) |
| Icons | `lucide-react`; icons are referenced by *name* (`IconRef { type: 'lucide', name }`), not by component |
| Drag and drop | `@dnd-kit/core` for tile dragging (pointer + keyboard sensors); custom pointer-capture code for resizing |
| Persistence | IndexedDB through `idb` |
| Unit / integration tests | Vitest 2 + jsdom + Testing Library + `fake-indexeddb` |
| End-to-end tests | Playwright (Chromium, headless) against `vite preview` of the production build |

No state library, CSS-in-JS runtime, form library, or router is used. The dependency list is deliberately short so the production bundle stays small and the data model stays the single source of truth.

## 3. Directory layout

```
src/
  main.tsx                 React root; mounts <App/>
  App.tsx                  Provider composition + hydration gate + error boundary
  index.css                Tailwind import, design tokens, shared classes, animations
  types/workspace.ts       Every persisted type: elements, actions, widget configs, settings, history
  lib/                     Pure, framework-free logic (all unit-tested)
    constants.ts           Grid, storage, limits, fonts, event names
    url.ts                 sanitizeUrl, host helpers, search providers, favicon URL
    actions.ts             ACTION_DEFINITIONS registry: labels, describe, execute, defaults
    keyboard.ts            Shortcut normalisation, matching, reserved combinations
    grid.ts                Column maths, rect ↔ pixel conversion, layout helpers
    validation.ts          Runtime sanitisers for documents, backups and configs
    templates.ts           Starter workspaces (Home, Minimal, Student, Developer, Creator, Entertainment, Blank)
    buttonDefaults.ts      Button presets used by “Add button”
    wallpapers.ts          Gradient presets and CSS gradient builders
    apps.ts                DevFoundy app registry + resolveAppUrl
    layers.ts, color.ts, iconRegistry.ts, id.ts, cx.ts
  db/database.ts           IndexedDB open/upgrade + workspace/asset CRUD
  state/
    WorkspaceContext.tsx   Reducer store, history, debounced autosave, hydration, saveNow
    workspaceReducer.ts    commit / amend / undo / redo / replace / hydrate
    RuntimeContext.tsx     Volatile UI state + all user commands (runButton, addWidget, …)
    mutations.ts           Pure document transforms (setActivePage, updateElement, add/delete/duplicate pages, …)
    AssetContext.tsx       Asset URL map, addImage validation, backup asset import/export
    timerStore.ts          Tiny pub/sub bridging buttons to Timer widgets
  hooks/                   useOverlay (focus trap), useNow, useTimer
  widgets/catalog.ts       Widget metadata + defaults (sizes, icons, createConfig)
  components/
    shell/                 Shell, Sidebar, TopBar, CommandPalette, BrandMark, ToastHost, ConfirmDialog
    canvas/                Canvas, ElementView, ButtonView, WallpaperLayer
    widgets/               WidgetView (host/chrome) + one component per widget
    editor/                ButtonEditor, WidgetConfigEditor, IconPicker
    panels/                Add, Apps, Pages, Background, Settings, Layers, Help, Shortcuts
    ui/                    Sheet, ContextMenu, ContextMenuHost, primitives
  test/                    setup.ts (jsdom stubs) and helpers.tsx (renderApp, makeDoc)
e2e/smoke.spec.ts          Headless browser smoke suite
```

The rule of thumb: **`lib/` and `state/mutations.ts` never import React**; components never touch IndexedDB directly.

## 4. Data model

Defined in `src/types/workspace.ts`.

```ts
interface WorkspaceDoc {
  version: 1;
  pages: DashboardPage[];        // at least one; order = sidebar order
  activePageId: PageId;
  settings: WorkspaceSettings;
  updatedAt: number;             // stamped by every commit
}

interface DashboardPage {
  id: PageId;
  name: string;
  icon: IconRef;
  background: BackgroundConfig | null;  // null → inherit workspace wallpaper
  elements: DeskElement[];              // z-order is element.z, not array order
}

interface WorkspaceSettings {
  accent: string;                      // hex colour, default #FF7A00
  theme: 'dark' | 'light';
  background: BackgroundConfig;
  appUrls: Record<string, string>;     // DevFoundy app id → validated URL
  snapToGrid: boolean;                 // stored, not wired yet
  showGrid: boolean;
  showWidgetHeaders: boolean;          // stored, not wired yet
  reduceMotion: boolean;
}
```

**Backgrounds** (`BackgroundConfig`) are one of `preset` (an id from `wallpapers.ts`), `solid`, `gradient` (CSS angle + stops), or `image` (an asset id + blur, dim, fit).

**Elements** share `BaseElement`: `id`, `kind`, grid rect `x/y/w/h`, `z`, `locked`, optional `groupId`.

- `ButtonElement` adds `button: ButtonConfig` — `name`, `description`, `tooltip`, `icon: IconRef`, `appearance` (shape, size, background, colours, font, label visibility), `action`, `advanced` (`shortcut`, `hidden`, `confirm`, `confirmMessage`).
- `WidgetElement` is a discriminated union on `widgetType` (`'clock' | 'date' | 'search' | 'notes' | 'quicklinks' | 'todo' | 'timer' | 'bookmarks' | 'calendar' | 'focus' | 'taskSummary'`) whose `config` is the matching entry in `WidgetConfigMap`. Adding a widget type is therefore a compile-time-checked change.

**Icons** are references, never markup: `{ type: 'lucide', name }`, `{ type: 'emoji', value }`, `{ type: 'image', assetId }`, or a built-in `{ type: 'logo' }`. `IconGlyph` renders them and falls back to a default when a Lucide name is unknown.

**Actions** (`ButtonAction`) are a closed union of six typed shapes:

| `type` | Payload | Behaviour |
| --- | --- | --- |
| `open-url` | `url`, `target: 'new' \| 'self'` | Validates with `sanitizeUrl`, then `window.open(url, '_blank', 'noopener,noreferrer')` (or navigates for `self`) |
| `open-page` | `pageId` | Switches the active page (`amend`, not a history step) |
| `launch-app` | `appId` | Resolves a URL via `resolveAppUrl`; if missing, opens the Apps panel and explains what to configure |
| `copy-text` | `text`, optional `successMessage` | `navigator.clipboard.writeText` with a toast |
| `start-timer` | `minutes`, optional `widgetId` | Publishes to `timerStore`; targets one Timer widget or the first one on any page |
| `open-panel` | `panel: PanelId` | Opens Settings, Apps, Pages, Add, Layers, Background, Help, or Shortcuts |

**Backup format** (`WorkspaceBackup`): `{ format: 'foundydesk-backup', version: 1, exportedAt, workspace, assets: ExportedAsset[] }`, where each asset carries its bytes as a `dataUrl`. `createBackup` / `parseBackup` in `lib/validation.ts` handle export and import; images are capped (see §8) so a backup cannot be used to smuggle unbounded payloads.

## 5. State layers

### 5.1 WorkspaceContext — persisted document and history

- A `useReducer(historyReducer)` holds `{ past, present, future }`. `MAX_HISTORY = 60`.
- Actions (`state/workspaceReducer.ts`):
  - `commit(recipe)` — `present = recipe(present)` with `updatedAt = Date.now()`; pushes the previous document onto `past`, clears `future`. This is the only thing users undo.
  - `amend(recipe)` — updates `present` in place without a history entry (`updatedAt` untouched). Used for switching pages and for live widget edits such as typing in Notes or checking off a To-Do item, so continuous interactions do not flood history. Drag and resize keep their preview in component state and `commit` once on drop.
  - `undo` / `redo` — move documents between `past`, `present`, `future`.
  - `replace(doc)` (reset, import) and `hydrate(doc)` (initial load) reset history to a single entry.
- **Hydration:** on mount the provider loads the stored document (`loadWorkspace()`), runs `sanitizeWorkspace` over it (seeded/imported data is always re-validated), and dispatches `hydrate`. Until then the UI shows a lightweight loading state. A workspace that is missing or corrupt falls back to the default seeded workspace.
- **Autosave:** every change to `present` schedules `saveWorkspace(present)` after `AUTOSAVE_DELAY_MS` (450 ms); a newer change cancels the pending timer. `saveStatus` (`idle` → `saving` → `saved` / `error`) drives the top-bar indicator. `saveNow()` flushes immediately (used by `Ctrl/⌘ S` and before export), and the document is also flushed when the tab becomes hidden / unloads.
- Consumers get `doc`, `activePage`, `commit`, `amend`, `undo`, `redo`, `canUndo`, `canRedo`, `saveStatus`, `saveNow`.

### 5.2 AssetContext — uploaded images

Uploaded images never live in `WorkspaceDoc`. They are `StoredAsset` records `{ id, name, type, size, createdAt, dataUrl }` in the `assets` IndexedDB store, referenced by `assetId`. `AssetProvider` loads them after hydration, exposes a `urls` map (`assetId → data URL`) for rendering and for building CSS backgrounds, and `addImage(file, maxBytes)` which:

1. accepts only `image/png`, `image/jpeg`, `image/webp`, `image/gif` (no SVG),
2. rejects empty files and files over `maxBytes`,
3. reads the file as a data URL, stores it in IndexedDB, and updates the in-memory map.

Callers pass the limit explicitly: wallpapers and button background images use `MAX_WALLPAPER_ASSET_BYTES` (8 MB); the icon picker uses `MAX_ICON_ASSET_BYTES` (1.5 MB).

### 5.3 RuntimeContext — volatile UI state and commands

Nothing here is persisted. It owns: `editMode`, `selectedIds`, `activePanel` (one of the eight `PanelId`s), `editingElementId` (button being edited), `configuringElementId` (widget being configured), `commandOpen`, `pendingConfirm`, and `toasts`. The context menu and the icon picker use their own small stores/hosts.

It is also the **command layer**. Components call semantic functions instead of dispatching raw reducer actions:

| Command | History | Notes |
| --- | --- | --- |
| `runButton(elementId)` / `runAction(action)` | — | Executes a typed action (§7) and returns an outcome; toasts are shown for the user |
| `addButton(presetId?, at?)`, `addWidget(type, at?)` | `commit` | Places the element in the first free spot on the active page (`findSpotFrom`), or at the requested grid point |
| `duplicateElements(ids)` | `commit` | Copies with a small offset; assigns new ids |
| `deleteElements(ids)` | `commit` | Clears selection, closes editors pointing at removed elements, resets their timers |
| `toggleLock(ids)` | `commit` | Locks or unlocks the selection |
| `groupElements(ids)`, `ungroupElements(ids)` | `commit` | Group operations act on the whole selection |
| `copyElements(ids)` / `pasteElements(at?)` | — / `commit` | In-memory clipboard; paste offsets the copies and selects them |
| `selectElement(id, additive?)`, `selectAll()`, `setSelectedIds`, `setEditMode` | — | Selection is pruned when leaving edit mode or changing page |
| `openPanel`, `openEditor`, `openWidgetConfig`, `setCommandOpen`, `showToast`, `dismissToast`, `requestConfirm`, `resolveConfirm` | — | `requestConfirm` returns a promise resolved by `ConfirmDialog` |

Persisted edits that are not in the table (saving an editor, settings changes, page management) call `commit` / `amend` directly with the pure helpers from `state/mutations.ts` — for example `updateElement(doc, pageId, id, updater)` or `updatePageElements`.

### 5.4 timerStore

Buttons cannot reach widget component state directly, so `state/timerStore.ts` keeps timer state outside React, keyed by widget id (`ensure`, `get`, `subscribe`, `start`, `toggle`, `reset`, `remove`, `resetAll`). When a `start-timer` action runs, the runtime looks for the targeted Timer widget — or, when none is named, the **first Timer widget on the active page**. If one exists it calls `timerStore.ensure(id, defaultMinutes)` and `timerStore.start(id, minutes)`; if the active page has no Timer widget, a new one is added to that page and started. `TimerWidget` subscribes to its id, renders the remaining seconds, and toasts when the countdown completes.

### 5.5 Widget catalog

`src/widgets/catalog.ts` is the single registry for widgets. Each entry (`defineWidget`) declares: `type`, `name`, `description`, `icon`, `defaultSize { w, h, minW, minH }`, a `createConfig()` factory, and a short summary used by the Add panel and command palette. The Add panel, `addWidget`, `WidgetView`, `WidgetConfigEditor` and validation switch on `WidgetType`; TypeScript's exhaustive checks flag any place that forgets a new type.

## 6. Rendering pipeline

`App.tsx` composes `WorkspaceProvider → AssetProvider → RuntimeProvider → Shell`, rendering nothing but a loader until hydration completes.

`Shell` fills the viewport with the active page's wallpaper (`WallpaperLayer` → `BackgroundConfig` → CSS gradient or asset image with blur/dim), sets `data-theme`, `data-reduce-motion`, `data-edit-mode` and the accent CSS variables (`--accent`, `--accent-soft`, `--accent-strong` derived by `lib/color.ts`), and lays out **Sidebar** (desktop) + **TopBar** + **Canvas**. Below `lg` the sidebar collapses into a sheet opened from the top bar.

### Canvas and grid

- Grid constants: `GRID_COLUMNS = 12`, `GRID_ROW_HEIGHT = 64`, `GRID_GAP = 12`, `MIN_CANVAS_ROWS = 10`.
- Column width is computed from the measured container width by `columnWidthFor` and clamped to at least 24 px. A `ResizeObserver` feeds the measurement into state; all element rects are converted to pixels with `lib/grid.ts` (`rectToPixels`) and positioned absolutely. On narrow viewports the clamped grid can be wider than the screen, so the canvas scroller allows horizontal scrolling; the page itself never scrolls sideways.
- Row height switches to a compact value on small screens so tiles keep a usable aspect.
- **Drag:** `DndContext` from dnd-kit with `pointerWithin` collision detection. Each tile is a `useDraggable` item; the drag delta is converted to cell deltas, clamped so the moving group stays within the 12 columns (`clampGroupDelta`), applied to the whole selection (including group members), and shown as a preview. On drop, the moved elements are `commit`ted once. There is no "no room" rejection: if the drop lands on another tile (`event.over`), that tile — and its group, if any — is added to the moving set and shifted by the same delta. The keyboard sensor is enabled, so `Space` picks up a focused tile, arrows move it, and `Space`/`Enter` drops it.
- **Resize:** three pointer-capture handles (east, south, south-east) preview new `w`/`h` clamped to minimums, then commit on pointer-up.
- **Keyboard on the canvas:** arrow keys nudge the selection only when the event target is a focused tile (`[data-element-id]`); `Enter` opens the button editor or widget config in edit mode.
- **Rendering an element:** `ElementView` chooses `ButtonView` or `WidgetView` and passes `onRun` to `ButtonView` **only outside edit mode** — in edit mode a click selects (Shift/Ctrl/⌘ toggles) and double-click edits; outside edit mode the inner button runs its action. Widgets keep their inner controls interactive in both modes; widgets also get a Configure button in edit mode.
- **Context menus:** right-clicking a tile or the background dispatches a custom event; `ContextMenuHost` builds the item list from the current selection (Edit/Configure, Open/run, Duplicate, Copy, Paste, Lock, Group, Ungroup, Bring forward/backward/front/back, Delete; background: add button/clock/notes/to-do, paste, select all, change wallpaper, manage pages, edit mode toggle).

### Overlays

- `Sheet` is the shared panel shell (side sheet on desktop, bottom sheet on small screens) with a title, optional footer, Escape-to-close, backdrop click, and a focus trap.
- `useOverlay` maintains a module-level stack of open overlays. Only the topmost reacts to Escape and traps Tab; when it closes, focus returns to the element that opened it. Initial focus is applied in a `requestAnimationFrame` so it works after the opening animation paints. This is what lets the confirm dialog sit on top of an editor, and the command palette sit on top of a panel.
- Panels under `components/panels/` are thin and mostly controlled drafts over the workspace: **Add** (buttons/widgets/templates tabs; stays open after adding a widget so several can be added), **Apps**, **Pages**, **Background**, **Settings** (theme, accent, wallpaper shortcut, grid guides, reduced motion, backup/restore/reset), **Layers**, **Help**, **Shortcuts**.
- **Editors** (`ButtonEditor`, `WidgetConfigEditor`) edit a local *draft* copy and show it in a live preview card inside the editor; nothing on the canvas changes until Save. Save validates, sanitises, and `commit`s once, so one undo reverts the whole edit; Cancel simply discards the draft. Validation failures keep the editor open with an inline message and never lose the draft.
- **CommandPalette** indexes pages, buttons, widget quicklinks/bookmarks, DevFoundy apps, and app commands, fuzzy-filtering as you type; `Enter` runs the highlighted item, arrow keys/Home move, `Esc` closes.
- **Toasts** are announced with `role="status"`; the confirm dialog uses `role="alertdialog"` and focuses the confirm button.

## 7. Actions and the safety model

**No arbitrary code can run from data.** A button's action is a closed union; the editor renders fixed forms for those six types, and there is no script, HTML, or expression field anywhere. `lib/actions.ts` is the registry: each entry declares a `label`, a `describe(action, ctx)` summary, `createDefault()`, and `execute(action, ctx)` which receives the runtime command context. `runAction` switches over `ACTION_DEFINITIONS[action.type]`; unknown types (possible only in tampered data) are rejected during sanitisation before they reach execution.

**URLs.** `sanitizeUrl(input)` trims, prefixes bare hosts with `https://` (so `github.com/DevFoundy` works), parses with the URL API, and accepts only `http:` and `https:` protocols with a non-empty hostname. Everything else — `javascript:`, `data:`, `vbscript:`, `file:`, malformed hosts — returns `null`. `openSafeUrl` re-validates immediately before opening and always passes `noopener,noreferrer` for new tabs. The App-URL registry applies the same rule, and `resolveAppUrl` prefers the user-saved URL, then the build-time `VITE_*_URL`, then `null` (never a guessed deployment).

**Defence in depth for untrusted documents.** `sanitizeWorkspace` / `parseBackup` (in `lib/validation.ts`) re-validate everything read from IndexedDB, backups, or templates: unknown element kinds/widget types are dropped, action types are whitelisted and URLs normalised (a seeded `javascript:` action becomes `open-url` to `https://example.com/`), numbers are clamped (grid bounds, timer minutes 1–600, sizes, blur/dim), strings are trimmed and length-limited, arrays are capped, colours must be valid hex, shortcuts are normalised, and asset entries must be allowed image types with sane sizes. Hard caps include 50 pages, 400 elements per page, 40 quick links, 20 bookmark groups with 60 bookmarks each, 200 to-do items, 100 backup assets at no more than 8 MB each, and strings truncated to their field limits. Sanitisation runs on **every load**, not just import.

**Theming and CSS.** User-controlled colours are validated hex values injected as CSS custom properties; gradients from presets or validated stop lists are composed into `linear-gradient(...)` strings. No user string is ever passed to `innerHTML` or `dangerouslySetInnerHTML`.

**External requests.** The app itself makes none. The only outbound request a user can trigger is the optional favicon lookup (`icons.duckduckgo.com/ip3/<host>.ico`) from the icon picker, and search widgets simply navigate to the chosen provider's results page.

## 8. Keyboard handling

`lib/keyboard.ts` normalises `KeyboardEvent`s into a canonical string (`Mod+Shift+Z`, where `Mod` = Ctrl on Windows/Linux or Cmd on macOS, `Alt+…`, named keys like `Enter`, `Space`, single characters) via `shortcutFromEvent`. It also parses stored shortcut strings (`parseShortcut`, `normalizeShortcut`), matches events against them (`matchesShortcut`), validates that a shortcut includes a required modifier (`shortcutHasRequiredModifier`), detects when focus is in an editable field (`isEditableTarget`), and flags combinations reserved by the app in `isReservedShortcut` (`Mod+K`, `Mod+S`, `Mod+Shift+S`, `Mod+Z`, `Mod+Shift+Z`, `Mod+Y`).

`Shell` owns one `window` `keydown` listener. Its order of precedence:

1. `Mod+S` → flush save (ignored when a confirm dialog is open).
2. `Mod+K` → close the palette if open; otherwise open it unless another overlay is on top.
3. If the palette is open, stop here (the palette handles its own keys).
4. If focus is in an editable field, a confirm dialog/editor/panel is open, let the control handle the key.
5. `Mod+Z` / `Mod+Shift+Z` / `Mod+Y` → undo / redo.
6. `Esc` → clear the selection if anything is selected; otherwise leave edit mode (open overlays handle Escape through the overlay stack first).
7. In edit mode: `Delete`/`Backspace` removes the selection; `Mod+D` duplicates, `Mod+C` copies, `Mod+V` pastes, `Mod+A` selects all.
8. Button hotkeys: the first non-hidden button on the active page whose shortcut matches (`matchesShortcut`) runs; key repeats are ignored.

The button editor records shortcuts by listening on its recording field, rejects combinations without a modifier and reserved combinations, and refuses shortcuts already used by another button on the same page.

## 9. Accessibility

- Semantic buttons and labels throughout; icon-only controls have `aria-label`s; switch-like controls use `role="switch"` with `aria-checked`; segmented controls use radio semantics; the palette is a `combobox`/`listbox`.
- Overlays trap focus (`useOverlay`), restore focus on close, close on `Esc`, and declare themselves modal with `role="dialog"` / `role="alertdialog"` and `aria-modal="true"`.
- Every action available by drag or double-click has a keyboard or context-menu equivalent (keyboard drag sensor, `Enter` to edit, arrow nudging).
- Focus-visible rings use the accent colour; `data-reduce-motion` (Settings toggle or OS `prefers-reduced-motion`) disables transitions and animations.
- Colour is never the only signal for state (selected tiles also show handles and an edit control).

## 10. Testing strategy

**Unit tests** (`src/lib/*.test.ts`, `src/db/database.test.ts`, `src/state/*.test.ts`) cover the pure logic where mistakes are cheapest to make and hardest to see: URL normalisation and rejection, keyboard parsing/reserved keys, grid maths, action execution (with `window.open` and clipboard spies), reducer history invariants and the 60-step cap, sanitisation of hostile documents and backups, IndexedDB round-trips (with `fake-indexeddb`), and the timer bus.

**Integration tests** (`src/App.test.tsx`, `src/components/editor/ButtonEditor.test.tsx`, `WidgetConfigEditor.test.tsx`, `src/components/shell/CommandPalette.test.tsx`) render the real provider stack in jsdom and drive it through Testing Library as a user would: editing and saving buttons, validation errors keeping the editor open, undo/redo through the UI, adding and configuring widgets, command palette search/run, shortcut handling, and reload persistence. `src/test/setup.ts` installs the jsdom stubs (`ResizeObserver`, layout rects, `matchMedia`, clipboard) and `src/test/helpers.tsx` exposes `renderApp(seed?)`, `makeDoc`, `press`, `spyOpen` and element lookups.

**End-to-end tests** (`e2e/smoke.spec.ts`) run headless Chromium against the **production build** served by `vite preview` at `/FoundyDesk/`. The suite asserts the default workspace renders without console errors, the command palette opens with Ctrl+K and runs commands, a widget can be added and configured, a button edit persists across a reload, and the mobile layout (390×844) has no page-level horizontal overflow while the canvas remains scrollable so every tile is reachable.

Playwright configuration (`playwright.config.ts`) starts its own preview server via `webServer` with `BASE_PATH=/FoundyDesk/`, runs one worker with no retries locally, and keeps `reuseExistingServer` off in CI.

## 11. Build and deployment

- `vite.config.ts` sets `base = process.env.BASE_PATH ?? (command === 'build' ? '/FoundyDesk/' : '/')`: development is always served from `/`, production builds default to a GitHub Pages project-site prefix, and any `BASE_PATH` (for example `/` for a custom domain) overrides both. `vite preview` reads the same variable, so a build must be previewed under the same prefix it was built with.
- Vitest configuration lives in the same file (`environment: 'jsdom'`, `setupFiles: src/test/setup.ts`, CSS enabled, `fake-indexeddb` auto-loaded in tests).
- `.github/workflows/deploy.yml` runs on pushes to `main` and manual dispatch: install (`npm ci`), typecheck, unit tests, build with `BASE_PATH=/FoundyDesk/` (optionally passing repository `VITE_*_URL` variables), install Playwright Chromium, run the e2e smoke tests against that build, then upload `dist/` as a Pages artifact and deploy it with the official Pages actions. There is no client-side routing, so no 404 fallback is required.
- Everything is static: the build can equally be dropped on Netlify, Vercel, Cloudflare Pages, S3, or any web server.

## 12. Extension points

**Add an action type**

1. Extend the `ButtonAction` union in `src/types/workspace.ts`.
2. Add an entry to `ACTION_DEFINITIONS` in `src/lib/actions.ts` (`label`, `describe`, `execute`).
3. Add the matching case to the action switch in `sanitizeButtonConfig` (`src/lib/validation.ts`) and, if it needs a runtime command, extend the runtime passed to `execute` in `RuntimeContext.runAction`.
4. Add a case to the Action tab in `ButtonEditor.tsx` (form + `createActionOfType` default).
5. Add tests in `actions.test.ts` and `validation.test.ts`.

**Add a widget**

1. Add its config type to `WidgetConfigMap` and its key to the widget type list in `src/types/workspace.ts`.
2. Create `src/components/widgets/<Name>Widget.tsx` and register it in `WidgetView.tsx`.
3. Add a `defineWidget` entry in `src/widgets/catalog.ts` (size, defaults, icon, summary).
4. Add a config form to `WidgetConfigEditor.tsx` and a sanitiser in `lib/validation.ts`.
5. Register the component in `WidgetConfigEditor.test.tsx` and any summary logic (for example Task Summary counts To-Do widgets).

If the widget needs external data, prefer showing a clear “configuration required” state over fabricated values, and never ship an API key in the client.

**Add a DevFoundy app or template**

- Apps: append an entry to `DEVFOUNDY_APPS` in `src/lib/apps.ts` with an optional `VITE_*_URL` fallback; document the variable in `.env.example` and pass it through in the deploy workflow. Everything else (Apps panel, editor action, palette) picks it up automatically.
- Templates: append a `WorkspaceTemplate` in `src/lib/templates.ts`; the Add panel lists templates from that array.
- Wallpapers: append a preset in `src/lib/wallpapers.ts`; it appears in the Background panel and settings automatically.

## 13. Known limitations and deliberate omissions

- **Local-only storage.** No accounts, sync, or backend. Optional Firebase Auth/Firestore sync from the original roadmap is not implemented; backup files are the portability path. Data is per browser profile; clearing site data removes it.
- **Single-tab editing.** Two tabs open on the same profile both autosave to the same IndexedDB key; last write wins.
- **Free placement without reflow compaction.** Tiles are not pushed into the nearest gap; the canvas simply grows. Overlaps are allowed by design (z-order decides what is on top).
- **Mobile is usable, not optimised.** The 12-column grid was designed for desktop; on phones tiles are compact and the canvas may scroll sideways. Editing is possible but cramped.
- **New Tab replacement** requires a browser startup setting, pinned tab, or extension; browsers do not allow a site to take over the New Tab page.
- **`snapToGrid` and `showWidgetHeaders`** are persisted for forward compatibility but not wired to behaviour or exposed in Settings.
- **Task Summary** aggregates only FoundyDesk To-Do widgets; it does not call a FoundyTask deployment.
- **No weather/news/calendar-account widgets**, because they cannot show real data without an API key or OAuth connection.
- **Favicon lookup** depends on DuckDuckGo's public icon endpoint and fails gracefully offline.
