import { expect, Locator, Page, test } from '@playwright/test';

const URL = 'https://the-internet.herokuapp.com/tables';

type Row = { last: string; first: string; email: string; due: string; web: string };

const DATA: Row[] = [
  { last: 'Smith', first: 'John', email: 'jsmith@gmail.com', due: '$50.00', web: 'http://www.jsmith.com' },
  { last: 'Bach', first: 'Frank', email: 'fbach@yahoo.com', due: '$51.00', web: 'http://www.frank.com' },
  { last: 'Doe', first: 'Jason', email: 'jdoe@hotmail.com', due: '$100.00', web: 'http://www.jdoe.com' },
  { last: 'Conway', first: 'Tim', email: 'tconway@earthlink.net', due: '$50.00', web: 'http://www.timconway.com' },
];

const table1 = (page: Page) => page.locator('#table1');
const table2 = (page: Page) => page.locator('#table2');

/** Text of every cell in a column (1-based index), top to bottom. */
const column = (table: Locator, index: number) => table.locator(`tbody tr td:nth-child(${index})`);

const dollars = (s: string) => Number(s.replace(/[$,]/g, ''));

test.describe('Sortable Data Tables', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
  });

  test('both tables have the expected headers', async ({ page }) => {
    const headers = ['Last Name', 'First Name', 'Email', 'Due', 'Web Site', 'Action'];
    await expect(page.getByRole('heading', { name: 'Data Tables' })).toBeVisible();
    await expect(table1(page).locator('thead th')).toHaveText(headers);
    await expect(table2(page).locator('thead th')).toHaveText(headers);
  });

  test('table 1 contains the expected rows', async ({ page }) => {
    const rows = table1(page).locator('tbody tr');
    await expect(rows).toHaveCount(DATA.length);

    for (const [i, r] of DATA.entries()) {
      await expect(rows.nth(i).locator('td')).toHaveText([r.last, r.first, r.email, r.due, r.web, 'edit delete']);
    }
  });

  test('table 2 cells are addressable by class', async ({ page }) => {
    const row = table2(page).locator('tbody tr', { has: page.locator('.email', { hasText: 'jdoe@hotmail.com' }) });
    await expect(row.locator('.last-name')).toHaveText('Doe');
    await expect(row.locator('.first-name')).toHaveText('Jason');
    await expect(row.locator('.dues')).toHaveText('$100.00');
    await expect(row.locator('.web-site')).toHaveText('http://www.jdoe.com');
  });

  test('row with the highest dues', async ({ page }) => {
    const dues = (await column(table1(page), 4).allTextContents()).map(dollars);
    const max = Math.max(...dues);
    const lastNames = await column(table1(page), 1).allTextContents();
    expect(lastNames[dues.indexOf(max)]).toBe('Doe');
    expect(dues.reduce((a, b) => a + b, 0)).toBe(251);
  });

  test('sort by last name ascending then descending', async ({ page }) => {
    const header = table1(page).locator('thead th', { hasText: 'Last Name' });
    const sorted = DATA.map((r) => r.last).sort();

    await header.click();
    await expect(column(table1(page), 1)).toHaveText(sorted);

    await header.click();
    await expect(column(table1(page), 1)).toHaveText([...sorted].reverse());
  });

  test('sort by dues numerically (table 2)', async ({ page }) => {
    await table2(page).locator('thead .dues').click();

    const dues = (await table2(page).locator('tbody .dues').allTextContents()).map(dollars);
    expect(dues).toEqual([...dues].sort((a, b) => a - b));
    expect(dues.at(-1)).toBe(100);
  });

  test('sort by email keeps rows intact', async ({ page }) => {
    await table2(page).locator('thead .email').click();

    const emails = await table2(page).locator('tbody .email').allTextContents();
    expect(emails).toEqual([...emails].sort());

    const first = table2(page).locator('tbody tr').first();
    await expect(first.locator('.last-name')).toHaveText('Bach');
    await expect(first.locator('.first-name')).toHaveText('Frank');
  });

  test('edit and delete links update the URL hash', async ({ page }) => {
    const row = table1(page).locator('tbody tr', { hasText: 'Conway' });

    await row.getByRole('link', { name: 'edit' }).click();
    await expect(page).toHaveURL(/#edit$/);

    await row.getByRole('link', { name: 'delete' }).click();
    await expect(page).toHaveURL(/#delete$/);
  });
});
