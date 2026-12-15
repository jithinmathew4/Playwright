import { expect, test } from '@playwright/test';

const URL = 'https://the-internet.herokuapp.com/notification_message_rendered';

const MESSAGES = /Action successful|Action unsuccesful, please try again|Action Unsuccessful/;

test.beforeEach(async ({ page }) => {
  await page.goto(URL);
});

test('page loads with heading, description and link', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Notification Message' })).toBeVisible();
  await expect(page.getByText('The message displayed above the heading is a notification message')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Click here' })).toBeVisible();
});

test('clicking the link shows one of the expected notifications', async ({ page }) => {
  await page.getByRole('link', { name: 'Click here' }).click();

  await expect(page).toHaveURL(/\/notification_message_rendered$/);
  const flash = page.locator('#flash');
  await expect(flash).toBeVisible();
  await expect(flash).toHaveText(MESSAGES);
});

test('notification can be dismissed with the close button', async ({ page }) => {
  await page.getByRole('link', { name: 'Click here' }).click();
  const flash = page.locator('#flash');
  await expect(flash).toBeVisible();

  await flash.locator('a.close').click();
  await expect(flash).toBeHidden();
});

test('repeated clicks always show a valid message', async ({ page }) => {
  const seen = new Set<string>();
  for (let i = 0; i < 10; i++) {
    await page.getByRole('link', { name: 'Click here' }).click();
    const text = (await page.locator('#flash').innerText()).replace('×', '').trim();
    expect(text).toMatch(MESSAGES);
    seen.add(text);
  }
  expect(seen.size).toBeGreaterThanOrEqual(1);
});
