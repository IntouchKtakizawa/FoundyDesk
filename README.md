# FoundyDesk

**Your workspace, your way.** FoundyDesk is a fully customizable browser workspace, dashboard, and application launcher from the DevFoundy ecosystem. It ships as a dark, glassy, orange-accented start page you can reshape without touching code: drag-and-drop buttons, configurable widgets, multiple pages, templates, custom wallpapers, and a command palette — all stored locally in your browser.

![FoundyDesk home page](docs/screenshots/home.png)

| Edit mode and button editor | Command palette |
| --- | --- |
| ![Editing a button with a live preview](docs/screenshots/button-editor.png) | ![Command palette filtering commands](docs/screenshots/command-palette.png) |

<p align="center">
  <img src="docs/screenshots/mobile-home.png" alt="FoundyDesk on a phone-sized viewport" width="260" />
</p>

---

## Highlights

- **Custom buttons, the heart of FoundyDesk** — pick an icon from Lucide or an emoji (or fetch a site favicon), set a label and description, shape, size, solid / gradient / glass / image background, text colour, and hover tooltip. Edit on a **draft** with a live preview card, then **Save** to apply (undoable) or **Cancel** to discard.
- **Typed actions only** — a button can open a website, jump to another page, launch a DevFoundy app, copy text, start a focus timer, or open a panel. There is no script field and no way to run arbitrary JavaScript.
- **Free-placement grid canvas** — 12 columns, drag to move (groups and multi-selections move together), pull orange handles to resize, arrow-key nudging, z-order layers, lock, duplicate, copy / paste, and full undo / redo.
- **Editable pages and templates** — start from Home, Minimal, Student, Developer, Creator, Entertainment, or Blank templates; add, rename, duplicate, reorder, and delete pages.
- **Eleven working widgets** — Clock, Date, Web Search, Notes, Quick Links, To-Do, Timer, Bookmarks, Calendar, Focus, and Task Summary. Every widget shows real, local data; nothing pretends to be connected to a service.
- **DevFoundy Apps launcher** — FoundyTask, FoundyFocus, FoundyFlow, FoundyCanvas, DevFoundy Academy, StageWrite Studio, and FoundyOS are registered by name and icon, but **no deployment URL is hard-coded**. You paste the address of the deployment you use; until then, FoundyDesk tells you exactly what is missing.
- **Command palette** (`Ctrl/⌘ K`) that searches pages, buttons, widget links, apps, and commands.
- **Wallpapers and themes** — eight built-in gradient presets, solid colours, custom gradients, or your own image upload per page, with blur and dim controls, plus accent colour, dark / light theme, grid guides, and reduced motion.
- **Yours and offline** — everything is saved automatically to IndexedDB. No account, no backend, no telemetry. Export a backup file to move to another browser.

## Quick start

Requires **Node.js 20 or newer** (Node 22 LTS recommended) and npm.

```bash
npm install
npm run dev          # http://localhost:5173/
```

Production build and local preview:

```bash
npm run build                    # outputs dist/ built for /FoundyDesk/
npm run preview                  # note: see "Base path" below
```

### Base path (important for preview and hosting)

`vite build` defaults to the GitHub Pages project-site base of `/FoundyDesk/`. `vite dev` always uses `/`. `vite preview` reads the `BASE_PATH` environment variable, so serve a production build under the same prefix it was built with:

```bash
BASE_PATH=/FoundyDesk/ npm run preview      # http://localhost:4173/FoundyDesk/
# or build for a custom domain / user site:
BASE_PATH=/ npm run build && npm run preview
```

On PowerShell: `$env:BASE_PATH='/FoundyDesk/'; npm run preview`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server with hot reload |
| `npm run build` | Type-check (`tsc -b`) and build the production bundle into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | TypeScript only, no emit |
| `npm run test` | Unit and integration tests (Vitest + Testing Library, jsdom) |
| `npm run test:watch` | Same tests in watch mode |
| `npm run test:e2e` | Build, then run headless Playwright smoke tests against the production preview |
| `npm run check` | `typecheck` + `test` + `build` — the quickest full health check |

The end-to-end suite needs Playwright's Chromium once: `npx playwright install chromium`.

## Using FoundyDesk

### Buttons and the button editor

- Click a button to run it. Toggle **Edit mode** (top bar) to arrange things.
- In edit mode, **double-click** a button — or right-click it and choose **Edit** — to open the editor. Outside edit mode a double-click simply runs the button.
- The editor has four tabs: **General** (name, description, tooltip), **Appearance** (icon, shape, background, colours, label visibility), **Action**, and **Advanced** (keyboard shortcut, “Hide from workspace”, and an optional “Ask for confirmation” prompt).
- Website actions accept bare domains such as `github.com/DevFoundy` and normalise them to `https://`. Only `http://` and `https://` destinations are accepted; anything else (for example `javascript:` or `data:`) is rejected with a clear message, and the editor stays open so nothing is lost.
- Keyboard shortcuts recorded in the editor must include Ctrl, Cmd, or Alt. Combinations reserved by FoundyDesk itself (⌘/Ctrl K, S, ⇧S, Z, ⇧Z) and shortcuts already used by another button on the same page are refused with an explanation. Press Backspace in the field to clear it.

### Canvas gestures (edit mode)

| Gesture | Result |
| --- | --- |
| Drag a tile | Move it on the grid (snapped to cells) |
| Drag the orange handles | Resize from the bottom, right, or corner |
| Arrow keys (edit mode, with the tile focused) | Nudge the selection by one cell |
| Shift-click, Ctrl-click, or ⌘-click | Add to or remove from the selection |
| Right-click | Context menu: edit, duplicate, bring forward / send backward, group, lock, copy, delete |
| `Space` on a focused tile | Pick it up with the keyboard, arrows to move, `Space` / `Enter` to drop, `Esc` to cancel |
| `Enter` on a focused tile | Open the button editor or widget configuration (edit mode) |

In edit mode, widgets show a **Configure** button in their top-right corner; a button editor opens by double-clicking, pressing `Enter` on the focused tile, or right-click → **Edit button**. Elements are placed freely: dropping a tile onto another one drags that tile along instead of blocking the drop, so you never hit a "no room" wall.

### Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl/⌘ K` | Open or close the command palette |
| `Ctrl/⌘ S` | Save immediately (everything also autosaves) |
| `Ctrl/⌘ Z` / `Ctrl/⌘ ⇧ Z` (or `Ctrl/⌘ Y`) | Undo / redo (up to 60 steps) |
| `Esc` | Close the top panel or dialog; on the canvas, clear selection first, then leave edit mode |
| `Delete` / `Backspace` | Remove selected elements (edit mode only) |
| `Ctrl/⌘ D` / `Ctrl/⌘ C` / `Ctrl/⌘ V` | Duplicate / copy / paste selected elements (edit mode) |
| `Ctrl/⌘ A` | Select everything on the page (edit mode) |
| `Space` | Start keyboard drag on the focused tile (edit mode) |
| Your button hotkeys | Run the matching button on the active page (ignored while typing) |

App shortcuts never fire while you are typing in a field or a dialog is open, and held keys do not repeat button actions.

### Widgets

| Widget | What it shows | Configuration |
| --- | --- | --- |
| **Clock** | Live local time (digital, analog, or both; 12/24h; seconds and date toggles) | Style, format, toggles |
| **Date** | Today's date with optional weekday and year | Toggles |
| **Search** | A search box that opens results with your chosen provider (Google, DuckDuckGo, Bing, Brave, YouTube, Wikipedia) | Provider, placeholder, new-tab behaviour |
| **Notes** | A free-text pad with paper tones | Title, tone; text edits directly on the widget |
| **Quick Links** | A grid or list of website shortcuts with icons and colours | Title, layout, columns, links |
| **To-Do** | A checklist with live progress | Title; tasks edit on the widget |
| **Timer** | A real countdown with start, pause, and reset | Title and default duration (1–600 min); buttons can also start it |
| **Bookmarks** | Grouped links with titles and URLs | Title, groups, bookmarks |
| **Calendar** | This month's grid with today highlighted | Title, week start |
| **Focus** | A calm headline card for deep-work sessions | Headline |
| **Task Summary** | Live open / done counts across the To-Do widgets on your pages | Title |

Widget drafts preview on the canvas as you edit and are committed when you press **Save widget** (undoable); **Cancel** discards them. Notes and To-Do items are edited on the widget itself and save as you type.

### DevFoundy Apps

Open **DevFoundy Apps** in the sidebar and paste the URL of the deployment you actually use for each app. Saved URLs are validated `http(s)` addresses and are stored only in your workspace. A button that launches an unconfigured app opens the Apps panel and explains what to add instead of guessing a link.

For deployments that want sensible defaults baked in, set any of these build-time variables (see [`.env.example`](.env.example)) — a value saved in the Apps panel always takes precedence:

| Variable | App |
| --- | --- |
| `VITE_FOUNDYTASK_URL` | FoundyTask |
| `VITE_FOUNDYFOCUS_URL` | FoundyFocus |
| `VITE_FOUNDYFLOW_URL` | FoundyFlow |
| `VITE_FOUNDYCANVAS_URL` | FoundyCanvas |
| `VITE_FOUNDY_ACADEMY_URL` | DevFoundy Academy |
| `VITE_STAGEWRITE_STUDIO_URL` | StageWrite Studio |
| `VITE_FOUNDYOS_URL` | FoundyOS |

### Backup, restore, and reset

**Settings → Backup & restore** exports your pages, buttons, widgets, settings, and uploaded images as a single JSON file and imports it back after validation. Importing or resetting replaces the current workspace and asks for confirmation first; resetting keeps uploaded images in browser storage but stops referencing them. Imported files are sanitised: unknown element kinds, invalid URLs, oversized data, and unexpected fields are dropped.

## Security and privacy

- **No arbitrary code.** Buttons only ever map to the six typed actions in [`src/lib/actions.ts`](src/lib/actions.ts). Imported workspaces are re-validated on every load, so a tampered backup cannot introduce a new action type.
- **Strict URL policy.** Only `http:` and `https:` URLs are opened. `javascript:`, `data:`, `vbscript:`, `file:` and similar schemes are stripped or rejected. Every external link opens with `window.open(url, '_blank', 'noopener,noreferrer')`.
- **Upload limits.** Wallpapers and button background images accept PNG, JPEG, WebP, or GIF up to 8 MB; images chosen in the icon picker are limited to 1.5 MB. SVG and other file types are refused, and the type and size are checked before anything is stored.
- **No tracking, no backend.** The production build makes no network requests of its own. The only third-party request is optional: pressing “Use this website’s icon” in the icon picker asks DuckDuckGo’s icon service for that site’s favicon.
- **Local-only data.** Your workspace lives in this browser profile's IndexedDB. Clearing site data removes it, and it does not follow you to another device unless you export a backup.

## Deployment

The included workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) runs on every push to `main` (and manually from the Actions tab): it installs dependencies, type-checks, runs the unit / integration tests, builds with `BASE_PATH=/FoundyDesk/`, runs the headless Playwright smoke tests against that build, and publishes `dist/` to GitHub Pages.

To enable it on your fork or repository:

1. Push the project to GitHub with `main` as the default branch.
2. In **Settings → Pages**, set **Source** to **GitHub Actions**. This one-time step needs a repository admin, so the workflow cannot do it with its default token — until Pages is enabled, the **Configure GitHub Pages** step fails with `Resource not accessible by integration`. Once enabled, re-run the workflow and it deploys.
3. Optionally add repository **Variables** named like the `VITE_*_URL` entries above to bake in DevFoundy app defaults.
4. For a custom domain or a user site (`you.github.io`), set `BASE_PATH=/` in the workflow's build step (and point the domain at Pages as usual).

No client-side router is used, so no SPA 404 fallback is needed.

## Browser support and limitations

- **Browsers:** current Chrome, Edge, Firefox, and Safari. FoundyDesk relies on IndexedDB, CSS container queries, and `color-mix()` for some accent tints.
- **Making it your new-tab page:** browsers do not let a website replace the New Tab page directly. Use your browser's "open a specific page" startup setting, a pinned tab, or an extension that redirects the new tab to your deployed FoundyDesk URL.
- **Phones:** the layout adapts (collapsed sidebar, compact row height, horizontally scrollable canvas), but the 12-column grid was designed for desktop-sized screens, so tiles on a phone are small and dense pages need sideways scrolling to reach the right-hand columns.
- **Cloud sync is not implemented.** The roadmap mentions optional Firebase Auth / Firestore sync; today FoundyDesk is deliberately local-first and moves between devices via backup files.
- **FoundyTask sync is not connected.** The Task Summary widget aggregates the To-Do widgets inside FoundyDesk only; it does not read data from a FoundyTask deployment.
- **`snapToGrid` and `showWidgetHeaders`** exist in the workspace data model for forward compatibility but are not wired to any behaviour or exposed in Settings today. `showGrid` and `reduceMotion` are live.
- **Widget data sources:** search and favicon lookups reach the public internet when you use them; everything else is computed locally. There are no weather, news, or calendar-account widgets because none can show real data without an API key or account connection, and FoundyDesk will not fake them.

## Project structure

```
src/
  components/
    canvas/      Canvas (grid, drag/resize, context menus), ElementView, ButtonView, WallpaperLayer
    editor/      ButtonEditor, WidgetConfigEditor, IconPicker
    panels/      Add, Apps, Pages, Background, Settings, Layers, Help, Shortcuts
    shell/       Shell (layout + global shortcuts), Sidebar, TopBar, CommandPalette, ConfirmDialog, ToastHost
    ui/          Sheet, ContextMenu, shared primitives
    widgets/     One component per widget + WidgetView host
  db/            IndexedDB access (idb)
  hooks/         useOverlay (focus trap), useNow, useTimer
  lib/           actions, apps, buttonDefaults, grid, layers, keyboard, url, validation, templates, wallpapers, color, iconRegistry
  state/         WorkspaceContext (history + persistence), RuntimeContext, AssetContext, timerStore, mutations, workspaceReducer
  types/         Workspace data model
  widgets/       Widget catalog (sizes, defaults, metadata)
e2e/             Headless Playwright smoke tests
docs/            Architecture notes and screenshots
```

See [`ARCHITECTURE.md`](ARCHITECTURE.md) for how the pieces fit together and how to extend them, and [`CHANGELOG.md`](CHANGELOG.md) for release notes.

## Contributing

Issues and pull requests are welcome. Before opening a pull request, run `npm run check` and `npm run test:e2e`, and describe any user-visible change in `CHANGELOG.md` under an "Unreleased" heading.

## About DevFoundy

FoundyDesk is part of the DevFoundy ecosystem of apps. It is built with React, TypeScript, Vite, Tailwind CSS v4, Lucide icons, dnd-kit, and `idb`.
