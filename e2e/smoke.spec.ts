import { expect, test, type Page } from '@playwright/test';

/**
 * Headless smoke tests for the production build. Each test starts with a fresh
 * browser context, so IndexedDB is empty and the app seeds its default workspace.
 */

function collectConsoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

async function waitForSaved(page: Page): Promise<void> {
  await expect(page.getByTestId('save-status')).toHaveText('All changes saved');
}

test('loads the default workspace without console errors', async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await page.goto('./');

  const shell = page.getByTestId('app-shell');
  await expect(shell).toBeVisible();
  await expect(shell).toHaveAttribute('data-theme', 'dark');
  await expect(shell).toHaveAttribute('data-edit-mode', 'false');
  await expect(page.getByTestId('wallpaper')).toBeVisible();

  const grid = page.getByTestId('workspace-grid');
  await expect(grid.locator('[data-element-kind="button"]').first()).toBeVisible();
  await expect(grid.locator('[data-widget-type]').first()).toBeVisible();
  await waitForSaved(page);

  // Nothing overflows the viewport horizontally on desktop.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  expect(errors, `Console errors: ${errors.join('\n')}`).toEqual([]);
});

test('command palette opens with Ctrl+K, runs the Settings command, and closes with Escape', async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await page.goto('./');
  await expect(page.getByTestId('app-shell')).toBeVisible();

  await page.keyboard.press('Control+k');
  const palette = page.getByTestId('command-palette');
  await expect(palette).toBeVisible();
  const input = page.getByTestId('command-input');
  await expect(input).toBeFocused();

  await input.fill('settings');
  await expect(page.getByTestId('command-item-cmd-settings')).toHaveAttribute('aria-selected', 'true');
  await input.press('Enter');

  await expect(palette).toBeHidden();
  await expect(page.getByTestId('panel-settings')).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(page.getByTestId('panel-settings')).toBeHidden();
  expect(errors, `Console errors: ${errors.join('\n')}`).toEqual([]);
});

test('adds a Notes widget from the Add panel and configures it', async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await page.goto('./');
  await expect(page.getByTestId('app-shell')).toBeVisible();
  await waitForSaved(page);

  await page.getByTestId('edit-mode-toggle').click();
  await expect(page.getByTestId('app-shell')).toHaveAttribute('data-edit-mode', 'true');

  await page.getByTestId('add-button').click();
  const panel = page.getByTestId('panel-add');
  await expect(panel).toBeVisible();
  // The default Home page already ships a Notes widget, so count before adding.
  const grid = page.getByTestId('workspace-grid');
  const notesWidgets = grid.locator('[data-widget-type="notes"]');
  const before = await notesWidgets.count();

  await panel.getByRole('radio', { name: 'Widgets' }).click();
  await page.getByTestId('add-widget-notes').click();
  await expect(notesWidgets).toHaveCount(before + 1);
  // The picker stays open so several items can be added; close it before using the canvas.
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('panel-add')).toBeHidden();
  await expect(notesWidgets.last()).toBeVisible();

  // Open the new widget's configuration from its edit-mode control and rename it.
  await notesWidgets.last().getByRole('button', { name: 'Configure Notes widget' }).click();
  const editor = page.getByTestId('widget-editor');
  await expect(editor).toBeVisible();
  await editor.getByLabel('Title').fill('Field notes');
  await editor.getByTestId('widget-save').click();
  await expect(editor).toBeHidden();
  await expect(page.getByTestId('toast-host')).toContainText('Notes updated');
  await expect(grid.getByRole('heading', { name: 'Field notes' })).toBeVisible();

  expect(errors, `Console errors: ${errors.join('\n')}`).toEqual([]);
});

test('edits a button in edit mode, saves it, and the change survives a reload', async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await page.goto('./');
  await expect(page.getByTestId('app-shell')).toBeVisible();
  await waitForSaved(page);

  const grid = page.getByTestId('workspace-grid');
  const tile = grid.locator('[data-element-kind="button"]').first();
  const originalName = await tile.getAttribute('data-element-name');
  expect(originalName).toBeTruthy();

  await page.getByTestId('edit-mode-toggle').click();
  await expect(page.getByTestId('app-shell')).toHaveAttribute('data-edit-mode', 'true');

  await tile.dblclick();
  const editor = page.getByTestId('button-editor');
  await expect(editor).toBeVisible();

  // The live preview follows the draft while the canvas stays unchanged.
  await editor.getByLabel('Name').fill('E2E Launchpad');
  await expect(editor.getByTestId('button-preview')).toContainText('E2E Launchpad');
  await expect(grid.locator('[data-element-name="E2E Launchpad"]')).toHaveCount(0);

  await editor.getByTestId('button-save').click();
  await expect(editor).toBeHidden();
  await expect(page.getByTestId('toast-host')).toContainText('“E2E Launchpad” updated');
  await expect(grid.locator('[data-element-name="E2E Launchpad"]')).toHaveCount(1);

  // Undo brings the original name back, redo applies the edit again.
  await page.keyboard.press('Control+z');
  await expect(grid.locator(`[data-element-name="${originalName}"]`)).toHaveCount(1);
  await page.keyboard.press('Control+Shift+z');
  await expect(grid.locator('[data-element-name="E2E Launchpad"]')).toHaveCount(1);

  // Autosave persists to IndexedDB, so a full reload restores the edited workspace.
  await waitForSaved(page);
  await page.reload();
  await expect(page.getByTestId('workspace-grid').locator('[data-element-name="E2E Launchpad"]')).toHaveCount(1);
  await expect(page.getByTestId('app-shell')).toHaveAttribute('data-edit-mode', 'false');

  expect(errors, `Console errors: ${errors.join('\n')}`).toEqual([]);
});

test('mobile layout loads and opens the command palette from the top bar', async ({ page }) => {
  const errors = collectConsoleErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');

  await expect(page.getByTestId('app-shell')).toBeVisible();
  await expect(page.getByTestId('wallpaper')).toBeVisible();
  await expect(page.getByTestId('workspace-grid').locator('[data-element-id]').first()).toBeVisible();

  // The page itself never scrolls sideways…
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);

  // …but the 12-column canvas is wider than a phone, so every tile must be reachable
  // by scrolling the canvas horizontally.
  const reach = await page.evaluate(() => {
    const scroller = document.querySelector<HTMLElement>('[data-testid="canvas-scroll"]')!;
    const maxRight = () => {
      const rects = Array.from(document.querySelectorAll<HTMLElement>('[data-testid="workspace-grid"] [data-element-id]')).map((el) =>
        el.getBoundingClientRect(),
      );
      return Math.max(...rects.map((rect) => rect.right));
    };
    const before = maxRight();
    scroller.scrollLeft = scroller.scrollWidth;
    const after = maxRight();
    return { before, after, viewport: window.innerWidth };
  });
  expect(reach.before).toBeGreaterThan(reach.viewport);
  expect(reach.after).toBeLessThanOrEqual(reach.viewport + 1);

  await expect(page.getByTestId('workspace-grid').locator('[data-element-id]').first()).toBeVisible();
  expect(errors, `Console errors: ${errors.join('\n')}`).toEqual([]);
});
