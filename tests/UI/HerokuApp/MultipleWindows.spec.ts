import { expect, test } from '@playwright/test';

const URL = 'https://the-internet.herokuapp.com/windows';

test.beforeEach(async ({ page }) => {
  await page.goto(URL);
});

test('page loads with heading and link', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Opening a new window' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Click Here' })).toHaveAttribute('target', '_blank');
});

test('clicking the link opens a new window', async ({ page, context }) => {
  const newPagePromise = context.waitForEvent('page');
  await page.getByRole('link', { name: 'Click Here' }).click();
  const newPage = await newPagePromise;
  await newPage.waitForLoadState();

  await expect(newPage).toHaveURL(/\/windows\/new$/);
  await expect(newPage).toHaveTitle('New Window');
  await expect(newPage.getByRole('heading', { name: 'New Window' })).toBeVisible();
  expect(context.pages()).toHaveLength(2);
});

test('can switch between windows and close the new one', async ({ page, context }) => {
  const newPagePromise = page.waitForEvent('popup');
  await page.getByRole('link', { name: 'Click Here' }).click();
  const newPage = await newPagePromise;

  await newPage.bringToFront();
  await expect(newPage.getByRole('heading', { name: 'New Window' })).toBeVisible();

  await page.bringToFront();
  await expect(page).toHaveTitle('The Internet');
  await expect(page.getByRole('heading', { name: 'Opening a new window' })).toBeVisible();

  await newPage.close();
  expect(newPage.isClosed()).toBe(true);
  expect(context.pages()).toHaveLength(1);
  await expect(page).toHaveURL(URL);
});

test('clicking the link multiple times opens multiple windows', async ({ page, context }) => {
  for (let i = 0; i < 3; i++) {
    const popupPromise = page.waitForEvent('popup');
    await page.getByRole('link', { name: 'Click Here' }).click();
    const popup = await popupPromise;
    await expect(popup).toHaveURL(/\/windows\/new$/);
  }
  expect(context.pages()).toHaveLength(4);
});

test('new window URL can be opened directly', async ({ page }) => {
  await page.goto(`${URL}/new`);
  await expect(page).toHaveTitle('New Window');
  await expect(page.getByRole('heading', { name: 'New Window' })).toBeVisible();
});
