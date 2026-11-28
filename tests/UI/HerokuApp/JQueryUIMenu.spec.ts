import { expect, test } from '@playwright/test';

const URL = 'https://the-internet.herokuapp.com/jqueryui/menu';

test.describe('jQuery UI Menu', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(URL);
    await expect(page.getByRole('heading', { name: 'JQueryUI - Menu' })).toBeVisible();
  });

  test('shows enabled and disabled root menu items', async ({ page }) => {
    await expect(page.getByRole('menuitem', { name: 'Disabled', exact: true })).toBeDisabled();
    await expect(page.getByRole('menuitem', { name: 'Enabled', exact: true })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'Should not see this' })).toBeHidden();
  });

  test('hovering Enabled reveals Downloads and the JQuery UI link', async ({ page }) => {
    await page.getByRole('menuitem', { name: 'Enabled', exact: true }).hover();

    await expect(page.getByRole('menuitem', { name: 'Downloads', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Back to JQuery UI' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'PDF' })).toBeHidden();
  });

  test('hovering Downloads reveals the file links', async ({ page }) => {
    await page.getByRole('menuitem', { name: 'Enabled', exact: true }).hover();
    await page.getByRole('menuitem', { name: 'Downloads', exact: true }).hover();

    for (const [name, path] of [
      ['PDF', '/download/jqueryui/menu/menu.pdf'],
      ['CSV', '/download/jqueryui/menu/menu.csv'],
      ['Excel', '/download/jqueryui/menu/menu.xls'],
    ]) {
      await expect(page.getByRole('link', { name, exact: true })).toHaveAttribute('href', path);
    }
  });
});
