import { expect, test } from '@playwright/test';

const URL = 'https://the-internet.herokuapp.com/redirector';

test.beforeEach(async ({ page }) => {
  await page.goto(URL);
});

test('page loads with heading and redirect link', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Redirection' })).toBeVisible();

  const link = page.locator('#redirect');
  await expect(link).toBeVisible();
  await expect(link).toHaveText('here');
  await expect(link).toHaveAttribute('href', 'redirect');
});

test('clicking the link redirects to the Status Codes page', async ({ page }) => {
  await page.locator('#redirect').click();

  await expect(page).toHaveURL(/\/status_codes$/);
  await expect(page.getByRole('heading', { name: 'Status Codes' })).toBeVisible();
});

test('/redirect responds with a 302 to /status_codes', async ({ request }) => {
  const response = await request.get('https://the-internet.herokuapp.com/redirect', {
    maxRedirects: 0,
  });

  expect(response.status()).toBe(302);
  expect(response.headers()['location']).toMatch(/\/status_codes$/);
});

test('redirect chain is recorded on the final request', async ({ page }) => {
  const [response] = await Promise.all([
    page.waitForResponse((res) => res.url().endsWith('/status_codes')),
    page.locator('#redirect').click(),
  ]);

  expect(response.status()).toBe(200);
  const redirectedFrom = response.request().redirectedFrom();
  expect(redirectedFrom?.url()).toMatch(/\/redirect$/);
});

for (const code of ['200', '301', '404', '500']) {
  test(`status code ${code} page is reachable after redirect`, async ({ page }) => {
    await page.locator('#redirect').click();
    await expect(page).toHaveURL(/\/status_codes$/);

    await page.getByRole('link', { name: code, exact: true }).click();

    await expect(page).toHaveURL(new RegExp(`/status_codes/${code}$`));
    await expect(page.getByText(`This page returned a ${code} status code.`)).toBeVisible();
  });
}
