import { expect, test } from '@playwright/test';

const URL = 'https://the-internet.herokuapp.com/key_presses';

test.beforeEach(async ({ page }) => {
  await page.goto(URL);
});

test('page loads with heading, empty input and no result', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Key Presses' })).toBeVisible();
  await expect(page.locator('#target')).toHaveValue('');
  await expect(page.locator('#result')).toHaveText('');
});

// Enter is not covered here: pressed in the input, it submits the form and reloads the page.
const keys = [
  { key: 'a', expected: 'A' },
  { key: 'Z', expected: 'Z' },
  { key: '5', expected: '5' },
  { key: 'Space', expected: 'SPACE' },
  { key: 'Tab', expected: 'TAB' },
  { key: 'Escape', expected: 'ESCAPE' },
  { key: 'Backspace', expected: 'BACK_SPACE' },
  { key: 'Delete', expected: 'DELETE' },
  { key: 'Shift', expected: 'SHIFT' },
  { key: 'Control', expected: 'CONTROL' },
  { key: 'Alt', expected: 'ALT' },
  { key: 'ArrowLeft', expected: 'LEFT' },
  { key: 'ArrowUp', expected: 'UP' },
  { key: 'ArrowRight', expected: 'RIGHT' },
  { key: 'ArrowDown', expected: 'DOWN' },
  { key: 'Home', expected: 'HOME' },
  { key: 'End', expected: 'END' },
  { key: 'PageUp', expected: 'PAGE_UP' },
  { key: 'PageDown', expected: 'PAGE_DOWN' },
  { key: 'F2', expected: 'F2' },
];

for (const { key, expected } of keys) {
  test(`pressing ${key} in the input shows ${expected}`, async ({ page }) => {
    await page.locator('#target').press(key);
    await expect(page.locator('#result')).toHaveText(`You entered: ${expected}`);
  });
}

test('key presses are detected without focusing the input', async ({ page }) => {
  await expect(page.locator('#target')).not.toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#result')).toHaveText('You entered: ESCAPE');
});

test('result shows only the last key while the input keeps all the text', async ({ page }) => {
  await page.locator('#target').pressSequentially('abc');
  await expect(page.locator('#target')).toHaveValue('abc');
  await expect(page.locator('#result')).toHaveText('You entered: C');
});

test('a key combination reports the last key pressed', async ({ page }) => {
  await page.locator('#target').press('Shift+B');
  await expect(page.locator('#target')).toHaveValue('B');
  await expect(page.locator('#result')).toHaveText('You entered: B');
});
