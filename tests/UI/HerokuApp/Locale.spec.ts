import { expect, test } from '@playwright/test';

const URL = 'https://the-internet.herokuapp.com/locale';

const LANGUAGES = [
  { code: 'en', name: 'English', greeting: 'Hello!' },
  { code: 'es', name: 'Español', greeting: '¡Hola!' },
  { code: 'de', name: 'Deutsch', greeting: 'Hallo!' },
  { code: 'fr', name: 'Français', greeting: 'Bonjour !' },
  { code: 'ja', name: '日本語', greeting: 'こんにちは！' },
];

test.describe('default (en-US, UTC)', () => {
  test.use({ locale: 'en-US', timezoneId: 'UTC' });

  test.beforeEach(async ({ page }) => {
    await page.goto(URL);
  });

  test('page loads with heading and language links', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Locale & Time Zone' })).toBeVisible();
    await expect(page.locator('a.language-link')).toHaveText(LANGUAGES.map((l) => l.code));
  });

  test('server greets in English', async ({ page }) => {
    await expect(page.locator('#greeting')).toHaveText('Hello!');
    await expect(page.locator('#greeting')).toHaveAttribute('lang', 'en');
    await expect(page.locator('#server-language')).toHaveText('en');
  });

  test('browser values reflect en-US locale and UTC time zone', async ({ page }) => {
    await expect(page.locator('#browser-language')).toHaveText('en-US');
    await expect(page.locator('#browser-timezone')).toHaveText('UTC');
    await expect(page.locator('#formatted-date')).toHaveText(/Wednesday, April 15, 2026 at 12:00\sPM/);
    await expect(page.locator('#formatted-number')).toHaveText('1,234,567.891');
    await expect(page.locator('#formatted-price')).toHaveText('€1,234.50');
  });
});

test.describe('?lang= override', () => {
  for (const { code, name, greeting } of LANGUAGES) {
    test(`?lang=${code} shows "${greeting}"`, async ({ page }) => {
      await page.goto(`${URL}?lang=${code}`);

      await expect(page.locator('#greeting')).toHaveText(greeting);
      await expect(page.locator('#greeting')).toHaveAttribute('lang', code);
      await expect(page.locator('#server-language')).toHaveText(code);
      await expect(page.getByText(`(${name})`)).toBeVisible();
    });
  }

  test('unsupported language falls back to English', async ({ page }) => {
    await page.goto(`${URL}?lang=xx`);
    await expect(page.locator('#greeting')).toHaveText('Hello!');
    await expect(page.locator('#server-language')).toHaveText('en');
  });

  test('clicking a language link switches the greeting', async ({ page }) => {
    await page.goto(URL);
    await page.locator('a.language-link', { hasText: 'de' }).click();

    await expect(page).toHaveURL(/\?lang=de$/);
    await expect(page.locator('#greeting')).toHaveText('Hallo!');
  });
});

test.describe('German browser (de-DE, Europe/Berlin)', () => {
  test.use({ locale: 'de-DE', timezoneId: 'Europe/Berlin' });

  test('server picks German from Accept-Language', async ({ page }) => {
    await page.goto(URL);
    await expect(page.locator('#greeting')).toHaveText('Hallo!');
    await expect(page.locator('#server-language')).toHaveText('de');
  });

  test('browser formats values for de-DE and Berlin time', async ({ page }) => {
    await page.goto(URL);

    await expect(page.locator('#browser-language')).toHaveText('de-DE');
    await expect(page.locator('#browser-timezone')).toHaveText('Europe/Berlin');
    // 12:00 UTC is 14:00 in Berlin (CEST)
    await expect(page.locator('#formatted-date')).toHaveText(/Mittwoch, 15\. April 2026 um 14:00/);
    await expect(page.locator('#formatted-number')).toHaveText('1.234.567,891');
    await expect(page.locator('#formatted-price')).toHaveText(/^1\.234,50\s€$/);
  });
});

test.describe('Japanese browser (ja-JP, Asia/Tokyo)', () => {
  test.use({ locale: 'ja-JP', timezoneId: 'Asia/Tokyo' });

  test('server greets in Japanese and browser uses Tokyo time', async ({ page }) => {
    await page.goto(URL);

    await expect(page.locator('#greeting')).toHaveText('こんにちは！');
    await expect(page.locator('#browser-timezone')).toHaveText('Asia/Tokyo');
    // 12:00 UTC is 21:00 in Tokyo
    await expect(page.locator('#formatted-date')).toHaveText(/2026年4月15日水曜日 21:00/);
    await expect(page.locator('#formatted-price')).toHaveText(/€1,234\.50/);
  });
});
