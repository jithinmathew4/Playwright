import { expect, test, type Download } from '@playwright/test';
import { readFile } from 'fs/promises';

const URL = 'https://the-internet.herokuapp.com/download_modern';

async function readDownload(download: Download): Promise<string> {
  return readFile(await download.path(), 'utf-8');
}

test.beforeEach(async ({ page }) => {
  await page.goto(URL);
});

test('page loads with headings and initial status', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Modern File Download' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Made in the browser' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Content-Disposition from the server' })).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('Nothing downloaded yet');
  await expect(page.locator('#disposition-links a')).toHaveText([
    'inline.txt',
    'résumé.txt',
    'my report 2026.txt',
    'no name',
  ]);
});

test.describe('made in the browser', () => {
  test('Blob button downloads a CSV', async ({ page }) => {
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#blob-download').click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe('report.csv');
    expect(await readDownload(download)).toBe('name,count\napple,3\nbanana,5\n');
    await expect(page.getByRole('status')).toHaveText('Saved report.csv (28 bytes, text/csv)');
  });

  test('Fetch button saves JSON using the server file name', async ({ page }) => {
    const downloadPromise = page.waitForEvent('download');
    await page.locator('#fetch-download').click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe('report.json');
    expect(JSON.parse(await readDownload(download))).toEqual({ fruit: 'apple', count: 3 });
    await expect(page.getByRole('status')).toHaveText(/^Saved report\.json \(\d+ bytes, application\/json/);
  });

  test('data URL link downloads hello.txt', async ({ page }) => {
    const link = page.locator('#data-url-download');
    await expect(link).toHaveAttribute('download', 'hello.txt');

    const downloadPromise = page.waitForEvent('download');
    await link.click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe('hello.txt');
    expect(await readDownload(download)).toBe('Hello from a data URL\n');
    await expect(page.getByRole('status')).toHaveText('Saved hello.txt from a data URL');
  });
});

test.describe('Content-Disposition from the server', () => {
  test('inline file opens in the browser instead of downloading', async ({ page }) => {
    let downloaded = false;
    page.on('download', () => (downloaded = true));

    await page.getByRole('link', { name: 'inline.txt' }).click();

    await expect(page).toHaveURL(/\/download_modern\/file\/inline$/);
    await expect(page.locator('body')).toHaveText('This file opens in the browser instead of downloading.');
    expect(downloaded).toBe(false);
  });

  test('UTF-8 file name from filename* is used', async ({ page }) => {
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('link', { name: 'résumé.txt' }).click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe('résumé.txt');
    expect(await readDownload(download)).toContain('résumé.txt');
  });

  test('file name with spaces is preserved', async ({ page }) => {
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('link', { name: 'my report 2026.txt' }).click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe('my report 2026.txt');
    expect(await readDownload(download)).toContain('A file whose name has spaces.');
  });

  test('attachment without a file name falls back to the URL', async ({ page }) => {
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('link', { name: 'no name' }).click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toMatch(/^no_name/);
    expect(await readDownload(download)).toContain('A file without a name');
  });

  test('server headers are correct', async ({ request }) => {
    const cases = [
      { path: 'inline', disposition: 'inline; filename="inline.txt"' },
      { path: 'utf8', disposition: `attachment; filename="resume.txt"; filename*=UTF-8''r%C3%A9sum%C3%A9.txt` },
      { path: 'spaces', disposition: 'attachment; filename="my report 2026.txt"' },
      { path: 'no_name', disposition: 'attachment' },
    ];
    for (const { path, disposition } of cases) {
      const res = await request.get(`${URL}/file/${path}`);
      expect(res.ok()).toBe(true);
      expect(res.headers()['content-disposition']).toBe(disposition);
      expect(res.headers()['content-type']).toContain('text/plain');
    }
  });
});
