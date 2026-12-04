import { expect, test } from '@playwright/test';

const URL = 'https://the-internet.herokuapp.com/live_updates';
const DONE = 'Done: the server sent all updates';

test('page loads in the not-connected state', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { name: 'Live Updates' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start updates' })).toBeEnabled();
  await expect(page.getByRole('status')).toHaveText('Not connected');
  await expect(page.locator('#updates .update')).toHaveCount(0);
});

test('default run streams 5 updates in order then reports done', async ({ page }) => {
  await page.goto(URL);
  const start = page.getByRole('button', { name: 'Start updates' });
  const updates = page.locator('#updates .update');

  await start.click();
  await expect(start).toBeDisabled();

  // Wait for the first update before the stream finishes.
  await expect(updates.first()).toHaveText('Update 1 of 5');

  await expect(page.getByRole('status')).toHaveText(DONE, { timeout: 20_000 });
  await expect(updates).toHaveText([1, 2, 3, 4, 5].map((n) => `Update ${n} of 5`));
  for (let i = 0; i < 5; i++) {
    await expect(updates.nth(i)).toHaveAttribute('data-id', String(i + 1));
  }
  await expect(start).toBeEnabled();
});

test('count and interval query params control the stream', async ({ page }) => {
  await page.goto(`${URL}?count=3&interval=200`);
  await page.getByRole('button', { name: 'Start updates' }).click();

  await expect(page.getByRole('status')).toHaveText(DONE);
  await expect(page.locator('#updates .update')).toHaveText([
    'Update 1 of 3',
    'Update 2 of 3',
    'Update 3 of 3',
  ]);
});

test('restarting clears previous updates', async ({ page }) => {
  await page.goto(`${URL}?count=2&interval=200`);
  const start = page.getByRole('button', { name: 'Start updates' });
  const updates = page.locator('#updates .update');

  await start.click();
  await expect(page.getByRole('status')).toHaveText(DONE);
  await expect(updates).toHaveCount(2);

  await start.click();
  await expect(start).toBeDisabled();
  await expect(page.getByRole('status')).toHaveText(DONE);
  await expect(updates).toHaveCount(2);
});

test('updates arrive as an SSE stream from the events endpoint', async ({ page }) => {
  await page.goto(`${URL}?count=1&interval=200`);
  const responsePromise = page.waitForResponse((r) => r.url().includes('/live_updates/events'));
  await page.getByRole('button', { name: 'Start updates' }).click();

  const response = await responsePromise;
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('text/event-stream');
  expect(response.url()).toContain('count=1');
  await expect(page.locator('#updates .update')).toHaveText(['Update 1 of 1']);
});
