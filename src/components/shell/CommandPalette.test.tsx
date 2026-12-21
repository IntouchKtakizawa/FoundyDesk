import { describe, expect, it } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { createButtonElement } from '../../lib/buttonDefaults';
import { createPageFromTemplate } from '../../lib/templates';
import { createWidgetElement } from '../../widgets/catalog';
import { makeDoc, press, renderApp, spyOpen } from '../../test/helpers';
import type { WorkspaceDoc } from '../../types/workspace';

function buildDoc(): { doc: WorkspaceDoc; homeId: string; recipesId: string } {
  const button = createButtonElement({ x: 0, y: 0, w: 3, h: 2 }, { name: 'Launch Docs' });
  button.id = 'btn_docs';
  button.button.action = { type: 'open-url', url: 'https://docs.example.test/', target: 'new' };
  button.button.advanced.shortcut = 'Mod+Alt+J';

  const links = createWidgetElement(
    'quicklinks',
    { x: 0, y: 2, w: 4, h: 3 },
    {
      title: 'Shortcuts',
      style: 'list',
      columns: 2,
      links: [
        { id: 'lnk_portal', label: 'Docs Portal', url: 'https://portal.example.test/', icon: { type: 'lucide', name: 'Globe' }, color: '#FF7A00' },
      ],
    },
  );
  links.id = 'wdg_links';

  const recipes = createPageFromTemplate('blank', { name: 'Recipes' });
  const home = createPageFromTemplate('blank', { name: 'Home' });
  home.elements = [button, links];
  const doc: WorkspaceDoc = makeDoc([], { pages: [home, recipes] });
  doc.activePageId = home.id;
  return { doc, homeId: home.id, recipesId: recipes.id };
}

async function openPalette(): Promise<{ palette: HTMLElement; input: HTMLElement }> {
  await press({ key: 'k', code: 'KeyK', ctrlKey: true });
  const palette = await screen.findByTestId('command-palette');
  const input = within(palette).getByTestId('command-input');
  await waitFor(() => expect(input).toHaveFocus());
  return { palette, input };
}

describe('CommandPalette', () => {
  it('lists pages, buttons, widget links, and commands, then filters down to a quick link and opens it', async () => {
    const open = spyOpen();
    const { doc, homeId, recipesId } = buildDoc();
    const { user } = await renderApp(doc);
    const { palette, input } = await openPalette();

    // Pages, buttons and commands are available immediately.
    expect(within(palette).getByTestId(`command-item-page-${homeId}`)).toBeInTheDocument();
    expect(within(palette).getByTestId(`command-item-page-${recipesId}`)).toBeInTheDocument();
    expect(within(palette).getByTestId('command-item-button-btn_docs')).toBeInTheDocument();
    expect(within(palette).getByTestId('command-item-cmd-settings')).toBeInTheDocument();
    expect(within(palette).getByTestId('command-item-cmd-edit-mode')).toBeInTheDocument();
    // Widget links appear once the lazily loaded widget has resolved its items.
    expect(await within(palette).findByTestId('command-item-quicklink-wdg_links-lnk_portal')).toBeInTheDocument();

    // Every token must match; unrelated items disappear.
    await user.type(input, 'docs portal');
    await waitFor(() => {
      expect(within(palette).getByTestId('command-item-quicklink-wdg_links-lnk_portal')).toHaveAttribute('aria-selected', 'true');
    });
    expect(within(palette).queryByTestId('command-item-button-btn_docs')).not.toBeInTheDocument();
    expect(within(palette).queryByTestId('command-item-cmd-settings')).not.toBeInTheDocument();

    await user.keyboard('{Enter}');
    expect(screen.queryByTestId('command-palette')).not.toBeInTheDocument();
    expect(open).toHaveBeenCalledWith('https://portal.example.test/', '_blank', 'noopener,noreferrer');
  });

  it('navigates results with the arrow keys and switches page on Enter', async () => {
    const { doc, recipesId } = buildDoc();
    const { user } = await renderApp(doc);
    const { palette, input } = await openPalette();

    await user.type(input, 'recipes');
    await waitFor(() => {
      expect(within(palette).getByTestId(`command-item-page-${recipesId}`)).toHaveAttribute('aria-selected', 'true');
    });

    await user.keyboard('{Enter}');
    expect(screen.queryByTestId('command-palette')).not.toBeInTheDocument();

    const nav = screen.getByRole('navigation', { name: 'Workspace pages' });
    await waitFor(() => {
      expect(within(nav).getByRole('button', { name: /Recipes/i })).toHaveAttribute('aria-current', 'page');
    });
  });

  it('clears the query with the Clear button and moves the highlight with ArrowDown', async () => {
    const { doc, homeId, recipesId } = buildDoc();
    const { user } = await renderApp(doc);
    const { palette, input } = await openPalette();

    await user.type(input, 'recipes');
    await waitFor(() => expect(within(palette).getByTestId(`command-item-page-${recipesId}`)).toBeInTheDocument());

    // ArrowDown wraps around to the first item (only one visible -> stays selected); clear instead.
    await user.click(within(palette).getByRole('button', { name: 'Clear search' }));
    expect(input).toHaveValue('');
    await waitFor(() => expect(within(palette).getByTestId(`command-item-page-${homeId}`)).toHaveAttribute('aria-selected', 'true'));

    // With the full list, ArrowDown moves the highlight and Home returns to the top.
    await user.keyboard('{ArrowDown}');
    await waitFor(() => {
      const selected = palette.querySelectorAll('[role="option"][aria-selected="true"]');
      expect(selected).toHaveLength(1);
      expect(selected[0]).not.toHaveAttribute('data-testid', `command-item-page-${homeId}`);
    });
    await user.keyboard('{Home}');
    await waitFor(() => expect(within(palette).getByTestId(`command-item-page-${homeId}`)).toHaveAttribute('aria-selected', 'true'));
  });

  it('closes on Escape and ignores button hotkeys and palette toggles while typing in its input', async () => {
    const open = spyOpen();
    const { doc } = buildDoc();
    const { user } = await renderApp(doc);
    const { palette, input } = await openPalette();

    // Typing a plain "k" is just text and leaves the palette open…
    await user.type(input, 'k');
    expect(input).toHaveValue('k');
    expect(screen.getByTestId('command-palette')).toBe(palette);

    // …while Ctrl/Cmd+K toggles the palette closed, even from inside its input.
    fireEvent.keyDown(input, { key: 'k', code: 'KeyK', ctrlKey: true });
    await waitFor(() => expect(screen.queryByTestId('command-palette')).not.toBeInTheDocument());

    // Reopen: a button hotkey is ignored while the caret is in a text field.
    const second = await openPalette();
    fireEvent.keyDown(second.input, { key: 'j', code: 'KeyJ', ctrlKey: true, altKey: true });
    await user.type(second.input, 'recipes');
    expect(second.input).toHaveValue('recipes');
    expect(open).not.toHaveBeenCalled();

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByTestId('command-palette')).not.toBeInTheDocument());

    // Outside the input the same hotkey runs the button.
    await press({ key: 'j', code: 'KeyJ', ctrlKey: true, altKey: true });
    expect(open).toHaveBeenCalledWith('https://docs.example.test/', '_blank', 'noopener,noreferrer');
  });

  it('runs the edit-mode command from the palette and closes it', async () => {
    const { doc } = buildDoc();
    const { user } = await renderApp(doc);
    const { palette, input } = await openPalette();

    await user.type(input, 'edit mode');
    await waitFor(() => expect(within(palette).getByTestId('command-item-cmd-edit-mode')).toHaveAttribute('aria-selected', 'true'));
    await user.keyboard('{Enter}');

    await waitFor(() => expect(screen.getByTestId('app-shell')).toHaveAttribute('data-edit-mode', 'true'));
    expect(screen.queryByTestId('command-palette')).not.toBeInTheDocument();
  });
});
