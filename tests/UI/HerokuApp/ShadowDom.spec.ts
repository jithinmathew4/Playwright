import { expect, test } from '@playwright/test';

const URL = 'https://the-internet.herokuapp.com/shadowdom';

test.beforeEach(async ({ page }) => {
  await page.goto(URL);
});

test('page loads with heading and two custom elements', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Simple template' })).toBeVisible();
  await expect(page.locator('my-paragraph')).toHaveCount(2);
});

test('each custom element has an open shadow root', async ({ page }) => {
  const hasShadowRoots = await page
    .locator('my-paragraph')
    .evaluateAll((els) => els.map((el) => el.shadowRoot !== null));
  expect(hasShadowRoots).toEqual([true, true]);
});

test('shadow DOM contains the default slot text', async ({ page }) => {
  // Playwright CSS locators pierce open shadow roots automatically
  const shadowSpans = page.locator('my-paragraph p');
  await expect(shadowSpans).toHaveCount(2);

  const defaultText = await page
    .locator('my-paragraph')
    .first()
    .evaluate((el) => el.shadowRoot!.querySelector('slot')!.textContent);
  expect(defaultText).toBe('My default text');
});

test('first element projects slotted span text', async ({ page }) => {
  const slotted = page.locator('my-paragraph').first().locator('[slot="my-text"]');
  await expect(slotted).toHaveText("Let's have some different text!");
  await expect(slotted).toBeVisible();
});

test('second element projects slotted list items', async ({ page }) => {
  const items = page.locator('my-paragraph').nth(1).locator('ul[slot="my-text"] li');
  await expect(items).toHaveText(["Let's have some different text!", 'In a list!']);
});

test('slotted content is assigned to the shadow slot', async ({ page }) => {
  const assignedTags = await page.locator('my-paragraph').evaluateAll((els) =>
    els.map((el) =>
      (el.shadowRoot!.querySelector('slot[name="my-text"]') as HTMLSlotElement)
        .assignedElements()
        .map((n) => n.tagName),
    ),
  );
  expect(assignedTags).toEqual([['SPAN'], ['UL']]);
});
