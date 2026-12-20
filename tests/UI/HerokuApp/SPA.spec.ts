import { expect, Page, test } from '@playwright/test';

const BASE = 'https://the-internet.herokuapp.com';

const VIEWS = {
  home: { path: '/spa', title: 'Home', text: 'Welcome to the single-page app.' },
  about: { path: '/spa/about', title: 'About', text: 'This view was drawn by JavaScript.' },
  contact: { path: '/spa/contact', title: 'Contact', text: 'Write to us at contact@example.com.' },
} as const;

type ViewName = keyof typeof VIEWS;

const nav = (page: Page) => page.getByRole('navigation', { name: 'SPA' });
const loads = (page: Page) => page.locator('#page-loads');

async function expectView(page: Page, name: ViewName) {
  const view = VIEWS[name];
  await expect(page).toHaveURL(BASE + view.path);
  await expect(page.locator('#view-title')).toHaveText(view.title);
  await expect(page.locator('#view-text')).toHaveText(view.text);
  for (const other of Object.values(VIEWS)) {
    const link = nav(page).getByRole('link', { name: other.title });
    if (other.title === view.title) await expect(link).toHaveAttribute('aria-current', 'page');
    else await expect(link).not.toHaveAttribute('aria-current', /.*/);
  }
}

async function expectNavigations(page: Page, count: number) {
  await expect(loads(page)).toHaveText(
    `Page loaded once; views shown without a reload: ${count}`,
  );
}

// Marker on window that disappears if the page does a full reload.
async function markWindow(page: Page) {
  await page.evaluate(() => ((window as any).__spaMarker = true));
}
async function expectNoReload(page: Page) {
  expect(await page.evaluate(() => (window as any).__spaMarker)).toBe(true);
}

test.describe('SPA Routing', () => {
  test('home view renders on load', async ({ page }) => {
    await page.goto(BASE + '/spa');
    await expect(page.getByRole('heading', { name: 'SPA Routing' })).toBeVisible();
    await expectView(page, 'home');
    await expectNavigations(page, 0);
  });

  for (const name of ['about', 'contact'] as const) {
    test(`clicking "${VIEWS[name].title}" swaps view without reload`, async ({ page }) => {
      await page.goto(BASE + '/spa');
      await markWindow(page);

      await nav(page).getByRole('link', { name: VIEWS[name].title }).click();

      await expectView(page, name);
      await expectNavigations(page, 1);
      await expectNoReload(page);
    });
  }

  for (const name of Object.keys(VIEWS) as ViewName[]) {
    test(`deep link ${VIEWS[name].path} opens the ${name} view`, async ({ page }) => {
      await page.goto(BASE + VIEWS[name].path);
      await expectView(page, name);
      await expectNavigations(page, 0);
    });
  }

  test('clicking the current link does nothing', async ({ page }) => {
    await page.goto(BASE + '/spa');
    await nav(page).getByRole('link', { name: 'Home' }).click();
    await expectView(page, 'home');
    await expectNavigations(page, 0);
  });

  test('back and forward move between views without reload', async ({ page }) => {
    await page.goto(BASE + '/spa');
    await markWindow(page);

    await nav(page).getByRole('link', { name: 'About' }).click();
    await expectView(page, 'about');
    await nav(page).getByRole('link', { name: 'Contact' }).click();
    await expectView(page, 'contact');
    await expectNavigations(page, 2);

    await page.goBack();
    await expectView(page, 'about');
    await expectNavigations(page, 3);

    await page.goBack();
    await expectView(page, 'home');
    await expectNavigations(page, 4);

    await page.goForward();
    await expectView(page, 'about');
    await expectNavigations(page, 5);

    await expectNoReload(page);
  });

  test('reloading a deep link keeps the view and resets the counter', async ({ page }) => {
    await page.goto(BASE + '/spa');
    await nav(page).getByRole('link', { name: 'Contact' }).click();
    await expectNavigations(page, 1);

    await page.reload();
    await expectView(page, 'contact');
    await expectNavigations(page, 0);
  });

  test('view content is announced via aria-live region', async ({ page }) => {
    await page.goto(BASE + '/spa');
    await expect(page.locator('#spa-view')).toHaveAttribute('aria-live', 'polite');
  });
});
