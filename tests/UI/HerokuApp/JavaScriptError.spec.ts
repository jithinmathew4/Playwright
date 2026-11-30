import { expect, test } from '@playwright/test';

const URL = 'https://the-internet.herokuapp.com/javascript_error';

test('page shows the onload error message text', async ({ page }) => {
  await page.goto(URL);
  await expect(page.locator('body')).toContainText(
    'This page has a JavaScript error in the onload event.'
  );
});

test('onload throws an uncaught JavaScript error', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (err) => errors.push(err));

  await page.goto(URL);
  await expect.poll(() => errors.length).toBeGreaterThan(0);

  // Chromium: "Cannot read properties of undefined (reading 'xyz')"
  // Firefox/WebKit word it differently, but all mention "xyz".
  expect(errors[0].message).toContain('xyz');
});

test('error is captured via waitForEvent', async ({ page }) => {
  const [error] = await Promise.all([
    page.waitForEvent('pageerror'),
    page.goto(URL),
  ]);
  expect(error.message).toContain('xyz');
});
