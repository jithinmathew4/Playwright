import { expect, Page, test } from '@playwright/test';

const URL = 'https://the-internet.herokuapp.com/slow_api';
const API = '**/slow_api/data?*';

type Options = { delay?: number; fail?: number; status?: '500' | '503' | '429'; retry?: boolean };

const statusText = (page: Page) => page.locator('#status-text');
const attempts = (page: Page) => page.locator('#attempts li');
const callButton = (page: Page) => page.locator('#call-api');

async function callApi(page: Page, { delay = 0, fail = 0, status = '500', retry = true }: Options = {}) {
  await page.locator('#delay').fill(String(delay));
  await page.locator('#fail').fill(String(fail));
  await page.locator('#status').selectOption(status);
  await page.locator('#retry').setChecked(retry);
  await callButton(page).click();
}

test.describe('Slow & Failing API', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(URL);
  });

  test('initial state', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Slow & Failing API' })).toBeVisible();
    await expect(page.locator('#delay')).toHaveValue('1000');
    await expect(page.locator('#fail')).toHaveValue('0');
    await expect(page.locator('#status')).toHaveValue('500');
    await expect(page.locator('#retry')).toBeChecked();
    await expect(page.getByRole('status')).toHaveText('Not called yet');
    await expect(attempts(page)).toHaveCount(0);
  });

  test('slow success shows loading, disables button, then loads', async ({ page }) => {
    const response = page.waitForResponse(API);
    await callApi(page, { delay: 2000 });

    await expect(statusText(page)).toHaveText('Loading (attempt 1)...');
    await expect(callButton(page)).toBeDisabled();

    expect((await response).status()).toBe(200);
    await expect(statusText(page)).toHaveText('Data loaded on attempt 1');
    await expect(attempts(page)).toHaveText(['200: Data loaded on attempt 1']);
    await expect(callButton(page)).toBeEnabled();
  });

  test('request sends the chosen query parameters', async ({ page }) => {
    const request = page.waitForRequest(API);
    await callApi(page, { delay: 500, fail: 2, status: '429', retry: false });

    const params = new globalThis.URL((await request).url()).searchParams;
    expect(Object.fromEntries(params)).toEqual({ delay: '500', fail: '2', status: '429', attempt: '1' });
  });

  for (const status of ['500', '503', '429'] as const) {
    test(`recovers after failures with ${status} when retries are on`, async ({ page }) => {
      await callApi(page, { fail: 2, status });

      await expect(statusText(page)).toHaveText('Data loaded on attempt 3', { timeout: 15_000 });
      await expect(attempts(page)).toHaveText([
        `${status}: Attempt 1 failed with ${status}`,
        `${status}: Attempt 2 failed with ${status}`,
        '200: Data loaded on attempt 3',
      ]);
    });
  }

  test('shows retrying message between attempts', async ({ page }) => {
    await callApi(page, { fail: 1, status: '503' });
    await expect(statusText(page)).toHaveText('Failed with 503, retrying in 1 second...');
    await expect(statusText(page)).toHaveText('Data loaded on attempt 2', { timeout: 10_000 });
  });

  test('gives up after 4 attempts when every attempt fails', async ({ page }) => {
    await callApi(page, { fail: 5, status: '500' });

    await expect(statusText(page)).toHaveText('Gave up after 4 attempts (last status 500)', {
      timeout: 15_000,
    });
    await expect(attempts(page)).toHaveCount(4);
    await expect(callButton(page)).toBeEnabled();
  });

  test('no retry when retries are off', async ({ page }) => {
    await callApi(page, { fail: 1, status: '429', retry: false });

    await expect(statusText(page)).toHaveText('Gave up after 1 attempt (last status 429)');
    await expect(attempts(page)).toHaveText(['429: Attempt 1 failed with 429']);
  });

  test('a new call clears the previous attempts list', async ({ page }) => {
    await callApi(page, { fail: 1, retry: false });
    await expect(attempts(page)).toHaveCount(1);

    await callApi(page);
    await expect(statusText(page)).toHaveText('Data loaded on attempt 1');
    await expect(attempts(page)).toHaveText(['200: Data loaded on attempt 1']);
  });

  test('mocked API response is rendered', async ({ page }) => {
    await page.route(API, (route) =>
      route.fulfill({ status: 200, json: { message: 'Mocked data' } }),
    );
    await callApi(page);

    await expect(statusText(page)).toHaveText('Mocked data');
    await expect(attempts(page)).toHaveText(['200: Mocked data']);
  });
});
