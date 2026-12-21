import { describe, expect, it } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { createWidgetElement } from '../../widgets/catalog';
import { makeDoc, press, renderApp } from '../../test/helpers';
import type { DeskElement } from '../../types/workspace';

function quickLinksWidget(): DeskElement {
  const widget = createWidgetElement(
    'quicklinks',
    { x: 0, y: 0, w: 5, h: 4 },
    {
      title: 'Quick links',
      style: 'tiles',
      columns: 2,
      links: [
        { id: 'lnk_1', label: 'Docs', url: 'https://docs.example.test/', icon: { type: 'lucide', name: 'Globe' }, color: '#FF7A00' },
        { id: 'lnk_2', label: 'Status', url: 'https://status.example.test/', icon: { type: 'lucide', name: 'Activity' }, color: '#38BDF8' },
      ],
    },
  );
  widget.id = 'wdg_quicklinks';
  return widget;
}

function bookmarksWidget(): DeskElement {
  const widget = createWidgetElement(
    'bookmarks',
    { x: 0, y: 0, w: 5, h: 4 },
    {
      title: 'Bookmarks',
      groups: [
        {
          id: 'grp_work',
          name: 'Work',
          links: [{ id: 'bmk_1', title: 'Wiki', url: 'https://wiki.example.test/' }],
        },
      ],
    },
  );
  widget.id = 'wdg_bookmarks';
  return widget;
}

function notesWidget(): DeskElement {
  const widget = createWidgetElement('notes', { x: 0, y: 0, w: 4, h: 4 }, { title: 'Scratchpad', text: 'Hello', tone: 'amber' });
  widget.id = 'wdg_notes';
  return widget;
}

async function openWidgetEditor(elementName: string): Promise<HTMLElement> {
  fireEvent.click(screen.getByTestId('edit-mode-toggle'));
  await waitFor(() => expect(screen.getByTestId('app-shell')).toHaveAttribute('data-edit-mode', 'true'));
  // Widgets mount lazily inside Suspense, so the configure control appears asynchronously.
  const configure = await screen.findByRole('button', { name: `Configure ${elementName} widget` });
  fireEvent.click(configure);
  return await screen.findByTestId('widget-editor');
}

describe('WidgetConfigEditor', () => {
  it('rejects unsafe quick links, accepts a bare domain on Save, shows a toast, and undo restores the old links', async () => {
    await renderApp(makeDoc([quickLinksWidget()]));
    const sheet = await openWidgetEditor('Quick Links');

    const urlInput = within(sheet).getByLabelText('Link 1 address') as HTMLInputElement;
    expect(urlInput.value).toBe('https://docs.example.test/');

    // A javascript: URL is refused and the editor stays open with nothing committed.
    fireEvent.change(urlInput, { target: { value: 'javascript:alert(1)' } });
    fireEvent.click(within(sheet).getByTestId('widget-save'));
    expect(await within(sheet).findByRole('alert')).toHaveTextContent('Link 1 needs a name and a valid http(s) address.');
    expect(screen.getByTestId('widget-editor')).toBeInTheDocument();

    // A row without a name is refused as well.
    fireEvent.change(urlInput, { target: { value: 'docs.example.test/guide' } });
    fireEvent.change(within(sheet).getByLabelText('Link 1 name'), { target: { value: '   ' } });
    fireEvent.click(within(sheet).getByTestId('widget-save'));
    expect(await within(sheet).findByRole('alert')).toHaveTextContent('Link 1 needs a name and a valid http(s) address.');
    expect(screen.getByTestId('widget-editor')).toBeInTheDocument();

    // Fix both: a bare host gets normalised to https:// by the sanitizer.
    fireEvent.change(within(sheet).getByLabelText('Link 1 name'), { target: { value: 'Docs Portal' } });
    fireEvent.change(urlInput, { target: { value: 'docs.example.test/guide' } });
    fireEvent.click(within(sheet).getByTestId('widget-save'));

    await waitFor(() => expect(screen.queryByTestId('widget-editor')).not.toBeInTheDocument());
    expect(screen.getByTestId('toast-host')).toHaveTextContent('Quick Links updated');

    const grid = screen.getByTestId('workspace-grid');
    await waitFor(() => expect(within(grid).getByText('Docs Portal')).toBeInTheDocument());

    // The committed config holds the normalised URL.
    fireEvent.click(within(grid).getByRole('button', { name: 'Configure Quick Links widget' }));
    const reopened = await screen.findByTestId('widget-editor');
    expect((within(reopened).getByLabelText('Link 1 address') as HTMLInputElement).value).toBe('https://docs.example.test/guide');
    fireEvent.click(within(reopened).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByTestId('widget-editor')).not.toBeInTheDocument());

    // Undo reverts the widget to its previous configuration.
    await press({ key: 'z', code: 'KeyZ', ctrlKey: true });
    await waitFor(() => expect(within(grid).getByText('Docs')).toBeInTheDocument());
    expect(within(grid).queryByText('Docs Portal')).not.toBeInTheDocument();
  });

  it('validates bookmark rows per group and reports which group is wrong', async () => {
    await renderApp(makeDoc([bookmarksWidget()]));
    const sheet = await openWidgetEditor('Bookmarks');

    const titleInput = within(sheet).getByLabelText('Bookmark title');
    const urlInput = within(sheet).getByLabelText('Bookmark address');

    fireEvent.change(urlInput, { target: { value: 'data:text/html,<script>alert(1)</script>' } });
    fireEvent.click(within(sheet).getByTestId('widget-save'));
    expect(await within(sheet).findByRole('alert')).toHaveTextContent(
      'Bookmark 1 in “Work” needs a title and a valid http(s) address.',
    );
    expect(screen.getByTestId('widget-editor')).toBeInTheDocument();

    fireEvent.change(titleInput, { target: { value: '' } });
    fireEvent.change(urlInput, { target: { value: 'https://wiki.example.test/' } });
    fireEvent.click(within(sheet).getByTestId('widget-save'));
    expect(await within(sheet).findByRole('alert')).toHaveTextContent(
      'Bookmark 1 in “Work” needs a title and a valid http(s) address.',
    );

    // A new group starts with a new bookmark; removing it leaves a valid (empty) group.
    fireEvent.change(titleInput, { target: { value: 'Team Wiki' } });
    fireEvent.click(within(sheet).getByTestId('widget-save'));
    await waitFor(() => expect(screen.queryByTestId('widget-editor')).not.toBeInTheDocument());
    expect(screen.getByTestId('toast-host')).toHaveTextContent('Bookmarks updated');
    await waitFor(() => expect(within(screen.getByTestId('workspace-grid')).getByText('Team Wiki')).toBeInTheDocument());
  });

  it('discards draft changes on Cancel without touching the canvas', async () => {
    await renderApp(makeDoc([quickLinksWidget()]));
    const sheet = await openWidgetEditor('Quick Links');

    fireEvent.change(within(sheet).getByLabelText('Widget title'), { target: { value: 'Renamed Links' } });
    fireEvent.change(within(sheet).getByLabelText('Link 1 name'), { target: { value: 'Should Not Save' } });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(screen.queryByTestId('widget-editor')).not.toBeInTheDocument());
    const grid = screen.getByTestId('workspace-grid');
    expect(within(grid).getByText('Quick links')).toBeInTheDocument();
    expect(within(grid).getByText('Docs')).toBeInTheDocument();
    expect(within(grid).queryByText('Renamed Links')).not.toBeInTheDocument();
    expect(within(grid).queryByText('Should Not Save')).not.toBeInTheDocument();
  });

  it('edits a notes widget title and tone on Save and reports each changed widget by name', async () => {
    await renderApp(makeDoc([notesWidget()]));
    const sheet = await openWidgetEditor('Notes');

    fireEvent.change(within(sheet).getByLabelText('Title'), { target: { value: 'Brain dump' } });
    fireEvent.click(within(sheet).getByRole('radio', { name: 'Emerald' }));
    fireEvent.click(within(sheet).getByTestId('widget-save'));

    await waitFor(() => expect(screen.queryByTestId('widget-editor')).not.toBeInTheDocument());
    expect(screen.getByTestId('toast-host')).toHaveTextContent('Notes updated');
    await waitFor(() => expect(within(screen.getByTestId('workspace-grid')).getByText('Brain dump')).toBeInTheDocument());
  });
});
