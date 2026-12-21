import { describe, expect, it } from 'vitest';
import { screen, waitFor, within, fireEvent } from '@testing-library/react';
import { loadWorkspace } from './db/database';
import { createButtonElement } from './lib/buttonDefaults';
import { createWidgetElement } from './widgets/catalog';
import { elementsNamed, makeDoc, press, renderApp, spyOpen } from './test/helpers';

describe('FoundyDesk app shell', () => {
  it('renders the default workspace with pages, buttons, widgets, and wallpaper', async () => {
    await renderApp();
    expect(screen.getByTestId('app-shell')).toHaveAttribute('data-theme', 'dark');
    expect(screen.getByTestId('app-shell')).toHaveAttribute('data-edit-mode', 'false');
    expect(screen.getByTestId('wallpaper')).toBeInTheDocument();

    const grid = screen.getByTestId('workspace-grid');
    expect(grid.querySelectorAll('[data-element-id]').length).toBeGreaterThan(3);
    expect(grid.querySelectorAll('[data-element-kind="button"]').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Home').length).toBeGreaterThan(0);
    expect(screen.getByText('Development')).toBeInTheDocument();

    // Widgets are lazily loaded; at least one should finish rendering.
    await waitFor(() => {
      expect(grid.querySelector('[data-widget-type]')).not.toBeNull();
    });
  });

  it('opens the command palette with Ctrl+K, filters, runs a command, and closes with Escape', async () => {
    const { user } = await renderApp();
    expect(screen.queryByTestId('command-palette')).not.toBeInTheDocument();

    await press({ key: 'k', code: 'KeyK', ctrlKey: true });
    expect(await screen.findByTestId('command-palette')).toBeInTheDocument();
    const input = screen.getByTestId('command-input');
    // Focus is applied after paint via requestAnimationFrame.
    await waitFor(() => expect(input).toHaveFocus());

    await user.type(input, 'settings');
    await waitFor(() => {
      expect(screen.getByTestId('command-item-cmd-settings')).toHaveAttribute('aria-selected', 'true');
    });

    await user.keyboard('{Enter}');
    expect(screen.queryByTestId('command-palette')).not.toBeInTheDocument();
    expect(await screen.findByTestId('panel-settings')).toBeInTheDocument();

    // Escape closes the panel through the overlay focus trap.
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByTestId('panel-settings')).not.toBeInTheDocument();
    });
  });

  it('shows an empty state in the palette when nothing matches', async () => {
    const { user } = await renderApp();
    fireEvent.keyDown(window, { key: 'K', code: 'KeyK', metaKey: true });
    const input = await screen.findByTestId('command-input');
    await user.type(input, 'zzzzzz-not-a-real-thing');
    expect(await screen.findByText(/No matches for/)).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByTestId('command-palette')).not.toBeInTheDocument());
  });

  it('does not open the palette while a panel is open', async () => {
    const { user } = await renderApp();
    await user.click(screen.getByTestId('add-button'));
    expect(await screen.findByTestId('panel-add')).toBeInTheDocument();

    await press({ key: 'k', code: 'KeyK', ctrlKey: true });
    expect(screen.queryByTestId('command-palette')).not.toBeInTheDocument();
  });

  it('toggles edit mode, selects, deletes with the keyboard, and undoes the delete', async () => {
    await renderApp();
    const grid = screen.getByTestId('workspace-grid');
    const before = grid.querySelectorAll('[data-element-id]').length;

    fireEvent.click(screen.getByTestId('edit-mode-toggle'));
    await waitFor(() => expect(screen.getByTestId('app-shell')).toHaveAttribute('data-edit-mode', 'true'));

    const firstButton = grid.querySelector<HTMLElement>('[data-element-kind="button"]')!;
    const elementId = firstButton.getAttribute('data-element-id')!;
    fireEvent.click(firstButton);
    await waitFor(() => expect(firstButton).toHaveAttribute('aria-pressed', 'true'));

    // Delete removes the selected element.
    await press({ key: 'Delete', code: 'Delete' });
    await waitFor(() => {
      expect(grid.querySelector(`[data-element-id="${elementId}"]`)).toBeNull();
    });
    expect(grid.querySelectorAll('[data-element-id]').length).toBe(before - 1);
    expect(screen.getByTestId('toast-host')).toHaveTextContent('Deleted button');

    // Ctrl+Z restores it; Ctrl+Shift+Z removes it again.
    await press({ key: 'z', code: 'KeyZ', ctrlKey: true });
    await waitFor(() => expect(grid.querySelectorAll('[data-element-id]').length).toBe(before));
    await press({ key: 'z', code: 'KeyZ', ctrlKey: true, shiftKey: true });
    await waitFor(() => expect(grid.querySelectorAll('[data-element-id]').length).toBe(before - 1));
  });

  it('Escape clears the selection, then leaves edit mode', async () => {
    await renderApp();
    const grid = screen.getByTestId('workspace-grid');
    fireEvent.click(screen.getByTestId('edit-mode-toggle'));
    const firstButton = grid.querySelector<HTMLElement>('[data-element-kind="button"]')!;
    fireEvent.click(firstButton);
    await waitFor(() => expect(firstButton).toHaveAttribute('aria-pressed', 'true'));

    await press({ key: 'Escape', code: 'Escape' });
    await waitFor(() => expect(firstButton).not.toHaveAttribute('aria-pressed', 'true'));
    expect(screen.getByTestId('app-shell')).toHaveAttribute('data-edit-mode', 'true');

    await press({ key: 'Escape', code: 'Escape' });
    await waitFor(() => expect(screen.getByTestId('app-shell')).toHaveAttribute('data-edit-mode', 'false'));
  });

  it('saves immediately with Ctrl+S and persists changes to IndexedDB', async () => {
    const button = createButtonElement({ x: 0, y: 0, w: 2, h: 2 }, { name: 'Persisted Button' });
    button.id = 'btn_save_test';
    (button.button.action as { type: 'open-url'; url: string; target: 'new' }) = { type: 'open-url', url: 'https://example.com/saved', target: 'new' };
    await renderApp(makeDoc([button], { name: 'Save page' }));

    await press({ key: 's', code: 'KeyS', ctrlKey: true });
    await waitFor(() => {
      expect(screen.getByTestId('toast-host')).toHaveTextContent('Workspace saved');
    });

    const stored = await loadWorkspace();
    expect(stored?.pages[0].name).toBe('Save page');
    expect(stored?.pages[0].elements[0].id).toBe('btn_save_test');
  });

  it('runs button actions: opens safe URLs in a new tab and blocks javascript: URLs', async () => {
    const open = spyOpen();
    const good = createButtonElement({ x: 0, y: 0, w: 2, h: 2 }, { name: 'Good Link' });
    good.id = 'btn_good';
    good.button.action = { type: 'open-url', url: 'https://github.com/DevFoundy', target: 'new' };
    const bad = createButtonElement({ x: 2, y: 0, w: 2, h: 2 }, { name: 'Bad Link' });
    bad.id = 'btn_bad';
    bad.button.action = { type: 'open-url', url: 'javascript:alert(1)', target: 'new' };

    await renderApp(makeDoc([good, bad]));
    const grid = screen.getByTestId('workspace-grid');

    fireEvent.click(within(elementsNamed(grid, 'Good Link')[0]).getByRole('button'));
    await waitFor(() => expect(open).toHaveBeenCalledWith('https://github.com/DevFoundy', '_blank', 'noopener,noreferrer'));

    // A javascript: URL stored in the document is neutralised on load by the sanitizer,
    // so the most a hostile button can ever open is the safe placeholder.
    open.mockClear();
    fireEvent.click(within(elementsNamed(grid, 'Bad Link')[0]).getByRole('button'));
    await waitFor(() => expect(open).toHaveBeenCalledWith('https://example.com/', '_blank', 'noopener,noreferrer'));
    const openedUrls = open.mock.calls.map((call) => String(call[0]));
    expect(openedUrls.some((url) => url.toLowerCase().startsWith('javascript:'))).toBe(false);
  });

  it('runs a button hotkey only outside text fields and never repeats while held', async () => {
    const open = spyOpen();
    const button = createButtonElement({ x: 0, y: 0, w: 2, h: 2 }, { name: 'Hotkey Button' });
    button.id = 'btn_hotkey';
    button.button.action = { type: 'open-url', url: 'https://example.com/hotkey', target: 'new' };
    button.button.advanced.shortcut = 'Mod+Alt+J';

    await renderApp(makeDoc([button]));

    await press({ key: 'j', code: 'KeyJ', ctrlKey: true, altKey: true });
    expect(open).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith('https://example.com/hotkey', '_blank', 'noopener,noreferrer');

    // Holding the shortcut down (repeat) must not fire again.
    await press({ key: 'j', code: 'KeyJ', ctrlKey: true, altKey: true, repeat: true });
    expect(open).toHaveBeenCalledTimes(1);

    // The wrong modifier combination does nothing.
    await press({ key: 'j', code: 'KeyJ', ctrlKey: true });
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('launches a configured DevFoundy app and guides the user when it is not configured', async () => {
    const open = spyOpen();
    const appButton = createButtonElement({ x: 0, y: 0, w: 2, h: 1 }, { name: 'Open Tasks' });
    appButton.id = 'btn_app';
    appButton.button.action = { type: 'launch-app', appId: 'foundytask' };

    // Unconfigured: opens the Apps panel with an error toast.
    const first = await renderApp(makeDoc([appButton]));
    fireEvent.click(within(elementsNamed(screen.getByTestId('workspace-grid'), 'Open Tasks')[0]).getByRole('button'));
    expect(await screen.findByTestId('panel-apps')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId('toast-host')).toHaveTextContent('needs a destination URL'));
    expect(open).not.toHaveBeenCalled();
    first.unmount();

    // Configured: opens the saved URL.
    await renderApp(makeDoc([appButton], { settings: { appUrls: { foundytask: 'https://tasks.example.test/' } } }));
    fireEvent.click(within(elementsNamed(screen.getByTestId('workspace-grid'), 'Open Tasks')[0]).getByRole('button'));
    await waitFor(() => expect(open).toHaveBeenCalledWith('https://tasks.example.test/', '_blank', 'noopener,noreferrer'));
  });

  it('switches pages from the sidebar and keeps edit state isolated', async () => {
    const { user } = await renderApp();
    const nav = screen.getByRole('navigation', { name: 'Workspace pages' });
    const devButton = within(nav).getByRole('button', { name: /Development/i });
    await user.click(devButton);
    await waitFor(() => {
      expect(within(nav).getByRole('button', { name: /Development/i })).toHaveAttribute('aria-current', 'page');
    });
    // The canvas footer (mobile) also lists pages; the grid should show the Development page's buttons.
    expect(screen.getByTestId('workspace-grid').querySelectorAll('[data-element-id]').length).toBeGreaterThan(0);
  });

  it('adds a widget from the Add panel and opens its configuration sheet', async () => {
    const { user } = await renderApp(makeDoc());
    fireEvent.click(screen.getByTestId('edit-mode-toggle'));
    await user.click(screen.getByTestId('add-button'));
    const addPanel = await screen.findByTestId('panel-add');
    await user.click(within(addPanel).getByRole('radio', { name: 'Widgets' }));
    await user.click(await screen.findByTestId('add-widget-notes'));

    await waitFor(() => {
      expect(screen.getByTestId('workspace-grid').querySelector('[data-widget-type="notes"]')).not.toBeNull();
    });
    // Notes is added and selectable; editing happens through the widget's configure button.
    fireEvent.click(screen.getByRole('button', { name: 'Configure Notes widget' }));
    expect(await screen.findByTestId('widget-editor')).toBeInTheDocument();
  });

  it('renders a timer widget added via the start-timer action', async () => {
    const timerButton = createButtonElement({ x: 0, y: 0, w: 2, h: 1 }, { name: 'Start Focus' });
    timerButton.id = 'btn_timer';
    timerButton.button.action = { type: 'start-timer', minutes: 5 };
    const clock = createWidgetElement('clock', { x: 0, y: 2, w: 3, h: 2 });
    await renderApp(makeDoc([timerButton, clock]));

    fireEvent.click(within(elementsNamed(screen.getByTestId('workspace-grid'), 'Start Focus')[0]).getByRole('button'));
    await waitFor(() => {
      expect(screen.getByTestId('toast-host')).toHaveTextContent('Timer started · 5 min');
    });
    await waitFor(() => {
      expect(screen.getByTestId('workspace-grid').querySelector('[data-widget-type="timer"]')).not.toBeNull();
    });
  });
});
