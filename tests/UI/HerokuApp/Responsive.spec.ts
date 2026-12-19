import { expect, Page, test } from '@playwright/test';

const URL = 'https://the-internet.herokuapp.com/responsive';
const DESKTOP = { width: 1280, height: 800 };
const MOBILE = { width: 375, height: 667 };
const MENU_ITEMS = ['Home', 'Products', 'Pricing', 'Contact'];

// The layout name is rendered by CSS ::after content, so read it from the computed style.
async function layoutName(page: Page) {
  return page
    .locator('#layout-name')
    .evaluate((el) => getComputedStyle(el, '::after').content.replace(/"/g, ''));
}

async function cardTops(page: Page) {
  return Promise.all(
    [1, 2, 3].map(async (i) => (await page.locator(`#card-${i}`).boundingBox())!.y),
  );
}

test.describe('desktop layout', () => {
  test.use({ viewport: DESKTOP });

  test.beforeEach(async ({ page }) => {
    await page.goto(URL);
  });

  test('page loads with heading and desktop layout', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Responsive Layout' })).toBeVisible();
    expect(await layoutName(page)).toBe('desktop');
  });

  test('nav links are visible and menu button is hidden', async ({ page }) => {
    await expect(page.locator('#menu-toggle')).toBeHidden();
    const nav = page.getByRole('navigation', { name: 'Example shop' });
    for (const item of MENU_ITEMS) {
      await expect(nav.getByRole('link', { name: item })).toBeVisible();
    }
  });

  test('cards are laid out in a single row', async ({ page }) => {
    const [a, b, c] = await cardTops(page);
    expect(b).toBe(a);
    expect(c).toBe(a);
  });

  test('clicking a nav link updates the result text', async ({ page }) => {
    await expect(page.locator('#nav-result')).toHaveText('No menu item clicked');
    await page.locator('#site-nav').getByRole('link', { name: 'Pricing' }).click();
    await expect(page.locator('#nav-result')).toHaveText('You clicked Pricing');
  });
});

test.describe('mobile layout', () => {
  test.use({ viewport: MOBILE });

  test.beforeEach(async ({ page }) => {
    await page.goto(URL);
  });

  test('shows mobile layout with collapsed menu', async ({ page }) => {
    expect(await layoutName(page)).toBe('mobile');
    const toggle = page.getByRole('button', { name: 'Menu' });
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#site-nav')).toBeHidden();
  });

  test('cards stack in one column', async ({ page }) => {
    const [a, b, c] = await cardTops(page);
    expect(b).toBeGreaterThan(a);
    expect(c).toBeGreaterThan(b);
  });

  test('menu button opens and closes the nav', async ({ page }) => {
    const toggle = page.getByRole('button', { name: 'Menu' });
    const nav = page.locator('#site-nav');

    await toggle.click();
    await expect(nav).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');

    await toggle.click();
    await expect(nav).toBeHidden();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  for (const item of MENU_ITEMS) {
    test(`clicking "${item}" updates result and closes the menu`, async ({ page }) => {
      const toggle = page.getByRole('button', { name: 'Menu' });
      await toggle.click();
      await page.locator('#site-nav').getByRole('link', { name: item }).click();

      await expect(page.locator('#nav-result')).toHaveText(`You clicked ${item}`);
      await expect(page.locator('#site-nav')).toBeHidden();
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    });
  }
});

test('layout switches when the viewport is resized', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.goto(URL);
  expect(await layoutName(page)).toBe('desktop');
  await expect(page.locator('#menu-toggle')).toBeHidden();

  await page.setViewportSize(MOBILE);
  await expect.poll(() => layoutName(page)).toBe('mobile');
  await expect(page.locator('#menu-toggle')).toBeVisible();

  await page.setViewportSize(DESKTOP);
  await expect.poll(() => layoutName(page)).toBe('desktop');
  await expect(page.locator('#site-nav').getByRole('link', { name: 'Home' })).toBeVisible();
});
