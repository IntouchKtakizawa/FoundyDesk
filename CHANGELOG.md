# Changelog

All notable changes to FoundyDesk are documented in this file. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed — UI/UX redesign

- **Design tokens.** `src/index.css` now defines semantic neutral surfaces (`--card`, `--raised`, `--overlay`), text levels (`--ink`, `--ink-2`, `--muted`), a four-step radius scale and two elevation levels. Dark and light themes share the same names. Blur is reserved for overlays (palette, sheets, dialogs); cards are flat.
- **Light theme works everywhere.** Hard-coded `white/NN` colours in components were moved onto the `ink` token, so widgets, panels and the shell follow the theme. The neutral default wallpaper follows the theme at render time (`graphite` ↔ `paper`); saved wallpapers are never rewritten.
- **Shell.** Compact 48 px top bar (search trigger, undo/redo, Edit, Add), quiet sidebar with a subtle active state and a collapsible icon rail (preference stored in `localStorage`, not in the workspace document).
- **Buttons.** Tile style with a faint tinted surface, a coloured icon chip and theme-aware text. `glass` backgrounds now render this way; `solid`, `gradient` and `image` backgrounds still render as saved. New buttons and the starter workspaces use tiles instead of saturated gradients; existing workspaces are not migrated.
- **Widgets.** All widgets share one card, one title style and neutral controls. Orange is limited to focus, selection and the primary action. Notes tones are a subtle tint.
- **Edit mode.** Widget controls appear on hover (always visible on touch), the heading becomes "Editing layout", handles and guides use theme tokens.
- **Command palette.** Compact Raycast-style rows with a quiet active state and inline hints.
- **Button editor.** Neutral tabs; Tooltip moved into a collapsible "More options" group.
- **Phones.** Below 560 px the page renders as a reading-order flow (buttons two per row, widgets full width) instead of a scaled grid. Edit mode keeps the grid.
- **Default look.** Neutral graphite wallpaper, smaller time-based greeting.

## [1.0.0] — 2026-12-21

The first complete release of FoundyDesk: a local-first, fully customizable browser workspace and application launcher.

### Added

#### Workspace and canvas

- Free-placement 12-column grid canvas with drag-to-move, pointer-handle resizing (bottom, right, corner), keyboard nudging, and automatic canvas growth.
- Edit mode with single-click selection, Shift / Ctrl / ⌘ additive selection, box-free multi-select via `Ctrl/⌘ A`, grouping and ungrouping.
- Drag groups move together; dropping a tile onto another tile brings the tile under it (and its group) along instead of refusing the drop.
- Keyboard drag-and-drop: focus a tile in edit mode and press `Space`, move with the arrow keys, drop with `Space` or `Enter`, cancel with `Esc`.
- Top bar with the edit-mode toggle, undo / redo, command palette button, add button, and a save-status indicator that flushes on click.
- Rich right-click context menus for tiles (edit / configure, open, duplicate, copy, paste, lock, group, ungroup, bring forward / send backward / bring to front / send to back, delete) and for the canvas background.
- Full undo / redo history of up to 60 steps for committed changes, plus immediate autosave (debounced 450 ms) and `Ctrl/⌘ S` to flush.
- Horizontal canvas scrolling on narrow screens so right-hand columns stay reachable on phones, while the page itself never scrolls sideways.

#### Buttons and the button editor

- Four-tab button editor — **General**, **Appearance**, **Action**, **Advanced** — that edits a draft with a live preview card and commits only on **Save** (undoable); **Cancel** discards.
- Icons from Lucide or emoji, or a custom image upload, or “Use this website’s icon” favicon lookup.
- Shapes (rounded, pill, square, circle), sizes (compact, cozy, large), solid / gradient / glass / image backgrounds, text colours, label visibility, and tooltips.
- Button presets (website, tile, copy, timer, DevFoundy app) used when adding new buttons.
- Optional per-button keyboard shortcut recording with modifier validation, reserved-combination rejection, per-page duplicate detection, and Backspace to clear.
- Optional confirmation prompt (“Ask for confirmation” with a custom message) and “Hide from workspace” (hidden buttons are skipped by hotkeys and overlays).

#### Typed actions and safety

- Closed registry of six typed actions — open website, open FoundyDesk page, launch DevFoundy app, copy text, start timer, open dashboard panel — with no script or HTML field anywhere.
- Strict URL policy: only `http:` and `https:` are accepted; bare domains such as `github.com/DevFoundy` normalise to `https://`; `javascript:`, `data:`, `vbscript:`, `file:` and malformed URLs are rejected with a clear message.
- External links always open with `window.open(url, '_blank', 'noopener,noreferrer')`.
- Runtime sanitisers for the whole workspace, every widget config, and imported backups: unknown kinds/types are dropped, numbers clamped, strings length-limited, arrays capped, and colours/URLs/shortcuts validated. Sanitisation runs on every load, not only on import.

#### Widgets

- Eleven working widgets that show only real data: Clock, Date, Web Search (Google, DuckDuckGo, Bing, Brave, YouTube, Wikipedia), Notes, Quick Links, To-Do, Timer, Bookmarks, Calendar, Focus, and Task Summary.
- Widget configuration editor with per-type forms, inline validation, preview-before-save (undoable), and Cancel to discard.
- Notes and To-Do edit directly on the widget and save as you type without flooding undo history.
- Timer bus so a button action can start a Timer widget on the active page (or create one if none exists).
- Task Summary aggregates live open / done counts across the workspace’s To-Do widgets.

#### Pages, templates, wallpapers, apps

- Multiple pages with add, rename, icon picker, duplicate, reorder, and delete (with confirmation when elements would be lost).
- Seven starter templates: Home, Minimal, Student, Developer, Creator, Entertainment, and Blank.
- Eight built-in gradient wallpapers, solid colours, custom gradients, or uploaded images, with blur and dim controls; per-page override or workspace-wide scope.
- Eight DevFoundy apps registered by name and icon with **no hard-coded deployment URLs**: FoundyTask, FoundyFocus, FoundyFlow, FoundyCanvas, DevFoundy Academy, StageWrite Studio, and FoundyOS. URLs come from the Apps panel (saved, validated) or optional build-time `VITE_*_URL` variables; launching an unconfigured app opens the Apps panel and explains what to add.
- Settings for accent colour, dark / light theme, grid guides, reduced motion, backup export, backup import, and workspace reset.
- Backup export / import as a single JSON file including uploaded images, with full validation of the imported file.

#### Shell and navigation

- Dark, glassmorphic default design with the orange `#FF7A00` accent, bundled Manrope and JetBrains Mono fonts, responsive layout, and a sidebar that becomes a sheet on small screens.
- Command palette (`Ctrl/⌘ K`) searching pages, buttons, widget links, DevFoundy apps, and commands, with keyboard navigation and an edit-mode command.
- Panels: Add (buttons / widgets / templates), DevFoundy Apps, Pages, Layers, Background, Settings, Help, and Keyboard Shortcuts.
- Global keyboard shortcuts: `Ctrl/⌘ K`, `Ctrl/⌘ S`, `Ctrl/⌘ Z`, `Ctrl/⌘ ⇧ Z` / `Ctrl/⌘ Y`, `Esc`, `Delete` / `Backspace`, `Ctrl/⌘ D/C/V/A` in edit mode, and per-button hotkeys — all suppressed while typing or when an overlay is open.
- Toasts and accessible confirmation dialogs; focus-trapped overlays that restore focus on close; `role="switch"` toggles and reduced-motion support.
- Online / offline-independent operation: the production build makes no network requests of its own (favicon lookup is optional and user-triggered).

#### Persistence

- IndexedDB storage (`foundydesk` database) with a `workspace` store for the document and an `assets` store for uploaded images, loaded and sanitised on startup with a seeded default workspace fallback.
- Upload limits enforced before storage: PNG, JPEG, WebP, or GIF only; up to 8 MB for wallpapers and button background images and 1.5 MB in the icon picker. SVG is refused.

#### Tooling, tests, and docs

- Vitest + Testing Library + `fake-indexeddb` test suite: 12 files, 119 tests covering URL handling, keyboard shortcuts, grid maths, actions, validation and sanitisation, the workspace reducer, IndexedDB round-trips, the timer store, app-level flows, both editors, and the command palette.
- Headless Playwright end-to-end smoke suite (5 tests) against the production preview: default workspace rendering without console errors, command palette flow, adding and configuring a widget, editing a button with reload persistence, and the mobile layout including canvas reachability.
- GitHub Actions workflow that type-checks, tests, builds, runs the e2e suite, and deploys `dist/` to GitHub Pages.
- Documentation: `README.md` (user and deployment guide), `ARCHITECTURE.md` (internals and extension points), `CHANGELOG.md`, `.env.example`, and screenshots in `docs/screenshots/`.

### Fixed

- **Canvas buttons could not be run outside edit mode** — `ElementView` now forwards a run handler to `ButtonView` only when edit mode is off; outside edit mode a click (or double-click) runs the button, while in edit mode clicks select and double-click opens the editor.
- **Right-hand canvas columns were unreachable on phones** — the canvas scroller no longer clips horizontally (`overflow-x-auto`), and an end-to-end test asserts every tile can be scrolled into view on a 390 × 844 viewport.

### Security

- No arbitrary JavaScript execution from buttons, imports, or templates; action types are whitelisted on load.
- Open-redirect and script-scheme URL injection blocked by the `http(s)`-only policy applied both when saving and immediately before opening.
- Imported backups are treated as untrusted input and fully re-sanitised; oversized or disallowed assets are rejected.

### Known limitations

- Local-first only: no cloud sync, accounts, or Firebase integration yet; use backup files to move between browsers.
- Task Summary reads FoundyDesk To-Do widgets only; it is not connected to a FoundyTask deployment.
- `snapToGrid` and `showWidgetHeaders` are stored in the data model but not wired to behaviour.
- Replacing the browser’s New Tab page requires a browser setting or extension.
- The 12-column canvas is designed for desktop; mobile works but is dense and may scroll sideways.

[Unreleased]: https://github.com/IntouchKtakizawa/FoundyDesk/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/IntouchKtakizawa/FoundyDesk/releases/tag/v1.0.0
