import { describe, expect, it } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { createButtonElement } from '../../lib/buttonDefaults';
import { elementsNamed, makeDoc, renderApp, spyOpen } from '../../test/helpers';
import type { WorkspaceDoc } from '../../types/workspace';

function seeded(overrides: Partial<Parameters<typeof createButtonElement>[1]> = {}, second = false): { doc: WorkspaceDoc; id: string } {
  const button = createButtonElement({ x: 0, y: 0, w: 2, h: 2 }, { name: 'My Button', ...overrides });
  button.id = 'btn_under_test';
  const elements = [button];
  if (second) {
    const other = createButtonElement({ x: 3, y: 0, w: 2, h: 2 }, { name: 'Other Button' });
    other.id = 'btn_other';
    elements.push(other);
  }
  return { doc: makeDoc(elements), id: button.id };
}

async function openEditor(): Promise<HTMLElement> {
  // Double-clicking a tile opens its editor only in edit mode (outside edit mode it runs the button).
  if (screen.getByTestId('app-shell').getAttribute('data-edit-mode') !== 'true') {
    fireEvent.click(screen.getByTestId('edit-mode-toggle'));
    await waitFor(() => expect(screen.getByTestId('app-shell')).toHaveAttribute('data-edit-mode', 'true'));
  }
  const grid = screen.getByTestId('workspace-grid');
  const tile = elementsNamed(grid, 'My Button')[0];
  fireEvent.doubleClick(tile);
  return await screen.findByTestId('button-editor');
}

async function exitEditMode(): Promise<void> {
  if (screen.getByTestId('app-shell').getAttribute('data-edit-mode') === 'true') {
    fireEvent.click(screen.getByTestId('edit-mode-toggle'));
    await waitFor(() => expect(screen.getByTestId('app-shell')).toHaveAttribute('data-edit-mode', 'false'));
  }
}

describe('ButtonEditor', () => {
  it('edits a button on a draft, updates it live in the preview, and commits on Save', async () => {
    const { doc } = seeded();
    const { user } = await renderApp(doc);
    const sheet = await openEditor();

    const nameInput = within(sheet).getByLabelText('Name');
    await user.clear(nameInput);
    await user.type(nameInput, 'Launchpad');

    // Live preview reflects the draft before saving.
    expect(within(sheet).getByTestId('button-preview')).toHaveTextContent('Launchpad');
    // The canvas itself is not updated until Save.
    expect(elementsNamed(screen.getByTestId('workspace-grid'), 'Launchpad')).toHaveLength(0);

    await user.click(within(sheet).getByTestId('button-save'));

    await waitFor(() => expect(screen.queryByTestId('button-editor')).not.toBeInTheDocument());
    expect(screen.getByTestId('toast-host')).toHaveTextContent('“Launchpad” updated');
    expect(elementsNamed(screen.getByTestId('workspace-grid'), 'Launchpad')).toHaveLength(1);
  });

  it('discards changes on Cancel', async () => {
    const { doc } = seeded();
    const { user } = await renderApp(doc);
    const sheet = await openEditor();

    const nameInput = within(sheet).getByLabelText('Name');
    await user.clear(nameInput);
    await user.type(nameInput, 'Should Not Save');
    await user.click(within(sheet).getByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(screen.queryByTestId('button-editor')).not.toBeInTheDocument());
    const grid = screen.getByTestId('workspace-grid');
    expect(elementsNamed(grid, 'My Button')).toHaveLength(1);
    expect(elementsNamed(grid, 'Should Not Save')).toHaveLength(0);
  });

  it('rejects dangerous website addresses and keeps the editor open, then accepts a bare domain', async () => {
    const open = spyOpen();
    const { doc } = seeded();
    const { user } = await renderApp(doc);
    const sheet = await openEditor();

    await user.click(within(sheet).getByRole('tab', { name: /Action/i }));
    const urlInput = within(sheet).getByLabelText('Website address');
    await user.clear(urlInput);
    await user.type(urlInput, 'javascript:alert(1)');
    await user.click(within(sheet).getByTestId('button-save'));

    expect(await within(sheet).findByText(/Enter a valid http:\/\/ or https:\/\/ website address/)).toBeInTheDocument();
    // Still open and nothing was committed.
    expect(screen.getByTestId('button-editor')).toBeInTheDocument();
    expect(elementsNamed(screen.getByTestId('workspace-grid'), 'My Button')).toHaveLength(1);

    // A bare domain is normalised to https:// on save.
    await user.clear(urlInput);
    await user.type(urlInput, 'github.com/DevFoundy');
    await user.click(within(sheet).getByTestId('button-save'));
    await waitFor(() => expect(screen.queryByTestId('button-editor')).not.toBeInTheDocument());
    await exitEditMode();

    fireEvent.click(within(elementsNamed(screen.getByTestId('workspace-grid'), 'My Button')[0]).getByRole('button'));
    await waitFor(() => expect(open).toHaveBeenCalledWith('https://github.com/DevFoundy', '_blank', 'noopener,noreferrer'));
  });

  it('changes the action type to copy text and runs it after saving', async () => {
    const { doc } = seeded();
    const { user } = await renderApp(doc);
    // userEvent installs its own clipboard stub during setup(), so spy on it after render.
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    const sheet = await openEditor();

    await user.click(within(sheet).getByRole('tab', { name: /Action/i }));
    await user.click(within(sheet).getByRole('radio', { name: /Copy text/i }));
    const textArea = within(sheet).getByLabelText('Text to copy');
    await user.type(textArea, 'hello@devfoundy.test');
    await user.click(within(sheet).getByTestId('button-save'));
    await waitFor(() => expect(screen.queryByTestId('button-editor')).not.toBeInTheDocument());
    await exitEditMode();

    fireEvent.click(within(elementsNamed(screen.getByTestId('workspace-grid'), 'My Button')[0]).getByRole('button'));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('hello@devfoundy.test'));
    expect(screen.getByTestId('toast-host')).toHaveTextContent('Copied to clipboard');
  });

  it('changes icon through the icon picker in the Appearance tab', async () => {
    const { doc } = seeded();
    const { user } = await renderApp(doc);
    const sheet = await openEditor();

    await user.click(within(sheet).getByRole('tab', { name: /Appearance/i }));
    await user.click(within(sheet).getByRole('button', { name: 'Change icon' }));
    const picker = await screen.findByTestId('icon-picker');

    await user.click(within(picker).getByRole('button', { name: 'Rocket' }));
    expect(within(sheet).getByText('Rocket (Lucide)')).toBeInTheDocument();
    await user.click(within(picker).getByRole('button', { name: 'Close icon picker' }));

    await user.click(within(sheet).getByTestId('button-save'));
    await waitFor(() => expect(screen.queryByTestId('button-editor')).not.toBeInTheDocument());
  });

  it('records a safe hotkey, rejects reserved ones, and the hotkey works after saving', async () => {
    const open = spyOpen();
    const { doc } = seeded({}, true);
    const { user } = await renderApp(doc);
    const sheet = await openEditor();

    await user.click(within(sheet).getByRole('tab', { name: /Advanced/i }));
    const field = within(sheet).getByLabelText('Keyboard shortcut');
    fireEvent.focus(field);
    expect(field).toHaveValue('Press keys now…');

    // Reserved app shortcut (Mod+K) is refused with an explanation.
    fireEvent.keyDown(field, { key: 'k', code: 'KeyK', ctrlKey: true });
    expect(await within(sheet).findByText(/reserved by FoundyDesk/)).toBeInTheDocument();
    expect(field).toHaveValue('Press keys now…');

    // Plain letters without a modifier are refused too.
    fireEvent.keyDown(field, { key: 'j', code: 'KeyJ' });
    expect(await within(sheet).findByText(/Hold Ctrl, Cmd, or Alt/)).toBeInTheDocument();

    // A free, modified combination is recorded.
    fireEvent.keyDown(field, { key: 'j', code: 'KeyJ', ctrlKey: true, altKey: true });
    await waitFor(() => expect(field).toHaveValue('Mod+Alt+J'));

    await user.click(within(sheet).getByTestId('button-save'));
    await waitFor(() => expect(screen.queryByTestId('button-editor')).not.toBeInTheDocument());

    // Leave edit mode so the hotkey can run the button.
    fireEvent.click(screen.getByTestId('edit-mode-toggle'));
    await waitFor(() => expect(screen.getByTestId('app-shell')).toHaveAttribute('data-edit-mode', 'false'));

    fireEvent.keyDown(window, { key: 'j', code: 'KeyJ', ctrlKey: true, altKey: true, bubbles: true, cancelable: true });
    await waitFor(() => expect(open).toHaveBeenCalledWith('https://example.com/', '_blank', 'noopener,noreferrer'));
  });

  it('refuses a hotkey already used by another button on the same page', async () => {
    const { doc } = seeded({}, true);
    const other = doc.pages[0].elements[1];
    if (other.kind === 'button') other.button.advanced.shortcut = 'Mod+Alt+J';
    const { user } = await renderApp(doc);
    const sheet = await openEditor();

    await user.click(within(sheet).getByRole('tab', { name: /Advanced/i }));
    const field = within(sheet).getByLabelText('Keyboard shortcut');
    fireEvent.focus(field);
    fireEvent.keyDown(field, { key: 'j', code: 'KeyJ', ctrlKey: true, altKey: true });
    expect(await within(sheet).findByText('Already used by “Other Button” on this page.')).toBeInTheDocument();
  });
});
