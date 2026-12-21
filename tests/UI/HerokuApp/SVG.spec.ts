import { expect, Page, test } from '@playwright/test';

const URL = 'https://the-internet.herokuapp.com/svg';

const BLUE = '#334bc3';
const ORANGE = '#f55524';
const GREEN = '#abe082';
const RED = '#961001';

const BARS = [
  { id: 'bar-apples', label: 'Apples', value: 120 },
  { id: 'bar-bananas', label: 'Bananas', value: 180 },
  { id: 'bar-cherries', label: 'Cherries', value: 60 },
] as const;

const chart = (page: Page) => page.locator('svg#chart');
const bars = (page: Page) => chart(page).locator('rect.bar');
const circle = (page: Page) => page.locator('#toggle-circle');
const result = (page: Page) => page.locator('#result');

test.describe('SVG', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(URL);
  });

  test('chart renders with accessible title and initial state', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'SVG' })).toBeVisible();
    await expect(page.getByRole('img', { name: 'Fruit sales' })).toBeVisible();
    await expect(bars(page)).toHaveCount(3);
    for (let i = 0; i < BARS.length; i++) {
      await expect(bars(page).nth(i)).toHaveAttribute('fill', BLUE);
    }
    await expect(circle(page)).toHaveAttribute('fill', GREEN);
    await expect(page.locator('#circle-label')).toHaveText('Click me');
    await expect(result(page)).toHaveText('Nothing selected');
  });

  test('bar data attributes and axis labels match', async ({ page }) => {
    for (const bar of BARS) {
      const rect = page.locator(`#${bar.id}`);
      await expect(rect).toHaveAttribute('data-label', bar.label);
      await expect(rect).toHaveAttribute('data-value', String(bar.value));
      await expect(rect).toHaveAttribute('height', String(bar.value));
      await expect(page.locator('#bars text', { hasText: bar.label })).toBeVisible();
    }
  });

  test('XPath needs local-name() for SVG elements', async ({ page }) => {
    const rects = page.locator("xpath=//*[local-name()='svg']//*[local-name()='rect']");
    await expect(rects).toHaveCount(3);
    await expect(page.locator("xpath=//*[local-name()='circle']")).toHaveCount(1);
  });

  for (const bar of BARS) {
    test(`clicking ${bar.label} selects only that bar`, async ({ page }) => {
      await page.locator(`#${bar.id}`).click();

      await expect(result(page)).toHaveText(`Selected ${bar.label}: ${bar.value}`);
      for (const other of BARS) {
        await expect(page.locator(`#${other.id}`)).toHaveAttribute(
          'fill',
          other.id === bar.id ? ORANGE : BLUE,
        );
      }
    });
  }

  test('selecting another bar moves the highlight', async ({ page }) => {
    await page.locator('#bar-apples').click();
    await page.locator('#bar-cherries').click();

    await expect(page.locator('#bar-apples')).toHaveAttribute('fill', BLUE);
    await expect(page.locator('#bar-cherries')).toHaveAttribute('fill', ORANGE);
    await expect(result(page)).toHaveText('Selected Cherries: 60');
  });

  test('clicking the circle toggles red and green', async ({ page }) => {
    await circle(page).click();
    await expect(circle(page)).toHaveAttribute('fill', RED);
    await expect(page.locator('#circle-label')).toHaveText('Clicked');
    await expect(result(page)).toHaveText('Circle is red');

    await circle(page).click();
    await expect(circle(page)).toHaveAttribute('fill', GREEN);
    await expect(page.locator('#circle-label')).toHaveText('Click me');
    await expect(result(page)).toHaveText('Circle is green');
  });

  test('circle label does not block clicks', async ({ page }) => {
    await expect(page.locator('#circle-label')).toHaveAttribute('pointer-events', 'none');
    // Click right on the label text; the circle beneath must receive it.
    await page.locator('#circle-label').click({ force: true });
    await expect(circle(page)).toHaveAttribute('fill', RED);
  });

  test('clicking a bar keeps the circle colour', async ({ page }) => {
    await circle(page).click();
    await page.locator('#bar-bananas').click();
    await expect(circle(page)).toHaveAttribute('fill', RED);
    await expect(result(page)).toHaveText('Selected Bananas: 180');
  });
});
