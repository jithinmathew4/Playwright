import { expect, test } from '@playwright/test';

const BASE = 'https://the-internet.herokuapp.com/shifting_content';
const MENU_ITEMS = ['Home', 'About', 'Contact Us', 'Portfolio', 'Gallery'];

test.describe('Shifting Content - landing page', () => {
  test('shows heading and links to the three examples', async ({ page }) => {
    await page.goto(BASE);
    await expect(page.getByRole('heading', { name: 'Shifting Content' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Example 1: Menu Element' })).toHaveAttribute(
      'href',
      '/shifting_content/menu',
    );
    await expect(page.getByRole('link', { name: 'Example 2: An image' })).toHaveAttribute(
      'href',
      '/shifting_content/image',
    );
    await expect(page.getByRole('link', { name: 'Example 3: List' })).toHaveAttribute(
      'href',
      '/shifting_content/list',
    );
  });

  test('navigates to the menu example', async ({ page }) => {
    await page.goto(BASE);
    await page.getByRole('link', { name: 'Example 1: Menu Element' }).click();
    await expect(page).toHaveURL(/\/shifting_content\/menu$/);
  });
});

test.describe('Shifting Content - Example 1: Menu', () => {
  const menuLinks = (page: import('@playwright/test').Page) => page.locator('ul li a');

  test('renders the five menu items in order', async ({ page }) => {
    await page.goto(`${BASE}/menu`);
    await expect(menuLinks(page)).toHaveText(MENU_ITEMS);
  });

  test('pixel_shift moves the Gallery item by the given offset', async ({ page }) => {
    await page.goto(`${BASE}/menu`);
    const before = await menuLinks(page).last().boundingBox();

    await page.goto(`${BASE}/menu?mode=random&pixel_shift=100`);
    // random mode only shifts on some loads; reload until it moves (bounded)
    let after = await menuLinks(page).last().boundingBox();
    for (let i = 0; i < 10 && after!.x === before!.x; i++) {
      await page.reload();
      after = await menuLinks(page).last().boundingBox();
    }

    await expect(menuLinks(page)).toHaveText(MENU_ITEMS);
    // the page applies pixel_shift as a left offset
    expect(Math.round(before!.x - after!.x)).toBe(100);
  });
});

test.describe('Shifting Content - Example 2: Image', () => {
  test('displays a loaded image', async ({ page }) => {
    await page.goto(`${BASE}/image`);
    const img = page.locator('img.shift');
    await expect(img).toBeVisible();
    const loaded = await img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0);
    expect(loaded).toBe(true);
  });

  test('pixel_shift moves the image horizontally', async ({ page }) => {
    await page.goto(`${BASE}/image`);
    const before = await page.locator('img.shift').boundingBox();

    await page.goto(`${BASE}/image?pixel_shift=100`);
    const after = await page.locator('img.shift').boundingBox();

    // the page applies pixel_shift as a left offset
    expect(Math.round(before!.x - after!.x)).toBe(100);
  });
});

test.describe('Shifting Content - Example 3: List', () => {
  const listText = async (page: import('@playwright/test').Page) =>
    (await page.locator('#content .large-6.columns.large-centered').innerText())
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

  test('renders a non-empty list of items', async ({ page }) => {
    await page.goto(`${BASE}/list`);
    const items = await listText(page);
    expect(items.length).toBeGreaterThan(0);
  });

  test('content shifts between page loads', async ({ page }) => {
    await page.goto(`${BASE}/list`);
    const first = await listText(page);

    let changed = false;
    for (let i = 0; i < 10 && !changed; i++) {
      await page.reload();
      changed = (await listText(page)).join('|') !== first.join('|');
    }
    expect(changed).toBe(true);
  });
});
