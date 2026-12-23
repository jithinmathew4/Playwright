import { expect, test } from '@playwright/test';
import fs from 'fs';

const URL = 'https://the-internet.herokuapp.com/download_secure';
const CREDENTIALS = { username: 'admin', password: 'admin' };

test.describe('Secure File Download', () => {
  test.describe('with valid credentials', () => {
    test.use({ httpCredentials: CREDENTIALS, acceptDownloads: true });

    test.beforeEach(async ({ page }) => {
      await page.goto(URL, { waitUntil: 'domcontentloaded' });
    });

    test('page loads and lists downloadable files', async ({ page }) => {
      await expect(page.getByRole('heading', { name: 'Secure File Downloader' })).toBeVisible();

      const links = page.locator('.example a');
      await expect(links.first()).toBeVisible();
      expect(await links.count()).toBeGreaterThan(0);

      // Every link points to a file under /download_secure/ and its text matches the file name.
      for (const link of await links.all()) {
        const href = await link.getAttribute('href');
        expect(href).toMatch(/^download_secure\/.+/);
        expect(decodeURIComponent(href!.split('/').pop()!)).toBe((await link.innerText()).trim());
      }
    });

    test('clicking a file downloads it with the right name and content', async ({ page }) => {
      // The file list is shared with other users' uploads, so pick whatever is first.
      const link = page.locator('.example a').first();
      const fileName = (await link.innerText()).trim();

      const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);

      expect(download.suggestedFilename()).toBe(fileName);
      const filePath = await download.path();
      expect(fs.existsSync(filePath)).toBeTruthy();
      expect(fs.statSync(filePath).size).toBeGreaterThan(0);

      await download.saveAs(test.info().outputPath(download.suggestedFilename()));
    });

    test('file can be fetched through the API with basic auth', async ({ page, request }) => {
      const href = await page.locator('.example a').first().getAttribute('href');
      const response = await request.get(`https://the-internet.herokuapp.com/${href}`, {
        headers: {
          Authorization: `Basic ${Buffer.from(`${CREDENTIALS.username}:${CREDENTIALS.password}`).toString('base64')}`,
        },
      });

      expect(response.status()).toBe(200);
      expect((await response.body()).length).toBeGreaterThan(0);
    });
  });

  test.describe('without valid credentials', () => {
    test('no credentials returns 401', async ({ request }) => {
      const response = await request.get(URL);
      expect(response.status()).toBe(401);
      expect(response.headers()['www-authenticate']).toContain('Basic');
    });

    test('wrong credentials are rejected', async ({ browser }) => {
      const context = await browser.newContext({
        httpCredentials: { username: 'admin', password: 'wrong' },
      });
      const page = await context.newPage();

      const response = await page.goto(URL);
      expect(response?.status()).toBe(401);
      await expect(page.getByRole('heading', { name: 'Secure File Downloader' })).toHaveCount(0);

      await context.close();
    });

    test('credentials embedded in the URL grant access', async ({ page }) => {
      const response = await page.goto('https://admin:admin@the-internet.herokuapp.com/download_secure');
      expect(response?.status()).toBe(200);
      await expect(page.getByRole('heading', { name: 'Secure File Downloader' })).toBeVisible();
    });
  });
});
