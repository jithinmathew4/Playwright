import { expect, test, type Page } from '@playwright/test';

const URL = 'https://the-internet.herokuapp.com/large_form';

const submittedValue = (page: Page, field: string) =>
  page
    .locator('#submitted-data tbody tr')
    .filter({ has: page.locator('td').first().getByText(field, { exact: true }) })
    .locator('td')
    .nth(1);

test.beforeEach(async ({ page }) => {
  await page.goto(URL);
});

test('page loads with heading, sections and default values', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Large Form' })).toBeVisible();
  for (const legend of ['Account', 'Details', 'Preferences', 'Terms']) {
    await expect(page.locator('legend', { hasText: legend })).toBeVisible();
  }
  await expect(page.getByLabel('First name')).toHaveValue('');
  await expect(page.locator('#country')).toHaveValue('');
  await expect(page.locator('input[name="contact"][value="email"]')).toBeChecked();
  await expect(page.locator('.interest:checked')).toHaveCount(0);
  await expect(page.locator('#experience')).toHaveValue('5');
  await expect(page.locator('#experience-value')).toHaveText('5');
  await expect(page.locator('input[name="color"]')).toHaveValue('#e2231a');
  await expect(page.locator('#terms')).not.toBeChecked();
});

test('fields located by label, name and placeholder accept input', async ({ page }) => {
  await page.getByLabel('First name').fill('Jane');
  await page.getByLabel('Last name').fill('Doe');
  await page.locator('input[name="email"]').fill('jane@example.com');
  await page.locator('input[name="password"]').fill('Secret123');
  await page.getByPlaceholder('Nickname (optional)').fill('JD');

  await expect(page.getByLabel('First name')).toHaveValue('Jane');
  await expect(page.getByLabel('Last name')).toHaveValue('Doe');
  await expect(page.locator('input[name="email"]')).toHaveValue('jane@example.com');
  await expect(page.locator('input[name="password"]')).toHaveAttribute('type', 'password');
  await expect(page.getByPlaceholder('Nickname (optional)')).toHaveValue('JD');
});

test('country dropdown and multi-select languages', async ({ page }) => {
  await page.getByLabel('Country').selectOption({ label: 'India' });
  await expect(page.locator('#country')).toHaveValue('in');

  const languages = page.locator('select[name="languages[]"]');
  await languages.selectOption(['English', 'Spanish']);
  await expect(languages).toHaveValues(['English', 'Spanish']);
});

test('contact radios are mutually exclusive', async ({ page }) => {
  const phone = page.locator('input[name="contact"][value="phone"]');
  const none = page.locator('input[name="contact"][value="none"]');
  await phone.check();
  await expect(phone).toBeChecked();
  await expect(page.locator('input[name="contact"][value="email"]')).not.toBeChecked();
  await none.check();
  await expect(none).toBeChecked();
  await expect(phone).not.toBeChecked();
});

test('interest checkboxes can be checked and unchecked', async ({ page }) => {
  const interests = page.locator('.interest');
  await expect(interests).toHaveCount(3);
  await interests.nth(0).check();
  await interests.nth(2).check();
  await expect(page.locator('.interest:checked')).toHaveCount(2);
  await interests.nth(0).uncheck();
  await expect(page.locator('.interest:checked')).toHaveCount(1);
});

test('moving the experience slider updates the displayed value', async ({ page }) => {
  await page.locator('#experience').fill('20');
  await expect(page.locator('#experience')).toHaveValue('20');
  await expect(page.locator('#experience-value')).toHaveText('20');
});

test('date, number, textarea and color fields accept input', async ({ page }) => {
  await page.getByLabel('Birthday').fill('1990-05-15');
  await page.locator('input[name="age"]').fill('34');
  await page.getByLabel('About you').fill('QA engineer');
  await page.locator('input[name="color"]').fill('#00ff00');

  await expect(page.getByLabel('Birthday')).toHaveValue('1990-05-15');
  await expect(page.locator('input[name="age"]')).toHaveValue('34');
  await expect(page.getByLabel('About you')).toHaveValue('QA engineer');
  await expect(page.locator('input[name="color"]')).toHaveValue('#00ff00');
});

test('reset restores all defaults', async ({ page }) => {
  await page.getByLabel('First name').fill('Jane');
  await page.getByLabel('Country').selectOption('de');
  await page.locator('input[name="contact"][value="phone"]').check();
  await page.locator('.interest').first().check();
  await page.locator('#terms').check();

  await page.getByRole('button', { name: 'Reset' }).click();

  await expect(page.getByLabel('First name')).toHaveValue('');
  await expect(page.locator('#country')).toHaveValue('');
  await expect(page.locator('input[name="contact"][value="email"]')).toBeChecked();
  await expect(page.locator('.interest:checked')).toHaveCount(0);
  await expect(page.locator('#terms')).not.toBeChecked();
});

test('submitting the filled form shows all submitted values', async ({ page }) => {
  await page.getByLabel('First name').fill('Jane');
  await page.getByLabel('Last name').fill('Doe');
  await page.locator('input[name="email"]').fill('jane@example.com');
  await page.getByPlaceholder('Nickname (optional)').fill('JD');
  await page.getByLabel('Birthday').fill('1990-05-15');
  await page.locator('input[name="age"]').fill('34');
  await page.getByLabel('Country').selectOption('us');
  await page.locator('select[name="languages[]"]').selectOption(['English', 'Hindi']);
  await page.getByLabel('About you').fill('QA engineer');
  await page.locator('input[name="contact"][value="phone"]').check();
  await page.locator('.interest[value="testing"]').check();
  await page.locator('.interest[value="automation"]').check();
  await page.locator('#experience').fill('12');
  await page.getByLabel('I accept the terms').check();

  await page.getByRole('button', { name: 'Submit' }).click();

  await expect(page.getByRole('heading', { name: 'Form Submitted' })).toBeVisible();
  const expected: Record<string, string> = {
    first_name: 'Jane',
    last_name: 'Doe',
    email: 'jane@example.com',
    nickname: 'JD',
    birthday: '1990-05-15',
    age: '34',
    country: 'us',
    languages: 'English, Hindi',
    bio: 'QA engineer',
    contact: 'phone',
    interests: 'testing, automation',
    experience: '12',
    color: '#e2231a',
    terms: 'accepted',
    form_id: 'large-form',
  };
  for (const [field, value] of Object.entries(expected)) {
    await expect(submittedValue(page, field), field).toHaveText(value);
  }
});

test('unchecked terms is not submitted and back link returns to the form', async ({ page }) => {
  await page.getByLabel('First name').fill('Jane');
  await page.getByRole('button', { name: 'Submit' }).click();

  await expect(page.getByRole('heading', { name: 'Form Submitted' })).toBeVisible();
  await expect(submittedValue(page, 'first_name')).toHaveText('Jane');
  await expect(submittedValue(page, 'contact')).toHaveText('email');
  await expect(submittedValue(page, 'terms')).toHaveCount(0);

  await page.getByRole('link', { name: 'Back to the form' }).click();
  await expect(page).toHaveURL(URL);
  await expect(page.getByRole('heading', { name: 'Large Form' })).toBeVisible();
});
