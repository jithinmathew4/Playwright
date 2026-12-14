import { expect, test } from '@playwright/test';

const URL = 'https://the-internet.herokuapp.com/network_console';

test.beforeEach(async ({ page }) => {
  await page.goto(URL);
});

test('page loads with heading and all buttons', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Network & Console' })).toBeVisible();
  for (const name of [
    'Fetch JSON',
    'Request that fails (500)',
    'Log to the console',
    'Throw a JavaScript error',
    'Cause a CSP violation',
  ]) {
    await expect(page.getByRole('button', { name })).toBeVisible();
  }
  await expect(page.locator('#event-log li')).toHaveCount(0);
});

test('Fetch JSON makes a successful network request', async ({ page }) => {
  const responsePromise = page.waitForResponse((res) => res.url().endsWith('/network_console/data'));
  await page.getByRole('button', { name: 'Fetch JSON' }).click();
  const response = await responsePromise;

  expect(response.status()).toBe(200);
  expect(response.request().method()).toBe('GET');
  const body = await response.json();
  await expect(page.locator('#event-log li.fetch-json')).toHaveText(`Fetched JSON: ${JSON.stringify(body)}`);
});

test('failing request returns status 500', async ({ page }) => {
  const responsePromise = page.waitForResponse((res) => res.url().endsWith('/status_codes/500'));
  await page.getByRole('button', { name: 'Request that fails (500)' }).click();
  const response = await responsePromise;

  expect(response.status()).toBe(500);
  expect(response.ok()).toBe(false);
  await expect(page.locator('#event-log li.fetch-error')).toHaveText('Request failed with status 500');
});

test('console messages are captured with correct types', async ({ page }) => {
  const messages: { type: string; text: string }[] = [];
  page.on('console', (msg) => messages.push({ type: msg.type(), text: msg.text() }));

  await page.getByRole('button', { name: 'Log to the console' }).click();
  await expect(page.locator('#event-log li.log-console')).toHaveText('Logged a message, a warning and an error');

  expect(messages).toEqual(
    expect.arrayContaining([
      { type: 'log', text: 'the-internet: a log message' },
      { type: 'warning', text: 'the-internet: a warning' },
      { type: 'error', text: 'the-internet: an error message' },
    ]),
  );
});

test('uncaught JavaScript error is captured as a page error', async ({ page }) => {
  const pageErrorPromise = page.waitForEvent('pageerror');
  await page.getByRole('button', { name: 'Throw a JavaScript error' }).click();
  const error = await pageErrorPromise;

  expect(error.message).toContain('the-internet: thrown on purpose');
  await expect(page.locator('#event-log li.throw-error')).toContainText('the-internet: thrown on purpose');
});

test('CSP violation is reported but image is not blocked', async ({ page }) => {
  await page.getByRole('button', { name: 'Cause a CSP violation' }).click();

  await expect(page.locator('#event-log li.csp-violation')).toContainText('CSP violation: img-src');
  await expect(page.locator('#event-log img')).toHaveCount(1);
});

test('page response carries the report-only CSP header', async ({ page }) => {
  const response = await page.goto(URL);
  expect(response?.headers()['content-security-policy-report-only']).toBe("img-src 'self'");
});
