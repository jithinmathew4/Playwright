import { expect, test } from '@playwright/test';

const URL = 'https://the-internet.herokuapp.com/readonly';

test.beforeEach(async ({ page }) => {
  await page.goto(URL);
});

test('page loads with heading and initial field states', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Read-only Inputs' })).toBeVisible();

  const checkbox = page.locator('#checkbox');
  const textfield = page.locator('#textfield');
  const alwaysReadonly = page.locator('#always-readonly');
  const disabled = page.locator('#disabled');

  await expect(checkbox).not.toBeChecked();
  await expect(textfield).toHaveValue('I am editable');
  await expect(textfield).toBeEditable();
  await expect(alwaysReadonly).toHaveValue('You cannot change me');
  await expect(alwaysReadonly).toHaveAttribute('readonly', '');
  await expect(disabled).toHaveValue('I am disabled');
  await expect(disabled).toBeDisabled();
});

test('editable text field accepts input', async ({ page }) => {
  const textfield = page.locator('#textfield');
  await textfield.fill('New value');
  await expect(textfield).toHaveValue('New value');
});

test('checking the checkbox makes the text field read-only', async ({ page }) => {
  const textfield = page.locator('#textfield');
  await page.locator('#checkbox').check();

  await expect(textfield).toHaveAttribute('readonly', '');
  await expect(textfield).not.toBeEditable();
  await expect(textfield).toHaveValue('You cannot change me');

  await textfield.pressSequentially('abc');
  await expect(textfield).toHaveValue('You cannot change me');
});

test('unchecking the checkbox makes the text field editable again', async ({ page }) => {
  const checkbox = page.locator('#checkbox');
  const textfield = page.locator('#textfield');

  await checkbox.check();
  await checkbox.uncheck();

  await expect(textfield).not.toHaveAttribute('readonly');
  await expect(textfield).toBeEditable();
  await expect(textfield).toHaveValue('I am editable');
});

test('always read-only field cannot be changed by typing', async ({ page }) => {
  const field = page.locator('#always-readonly');
  await expect(field).not.toBeEditable();

  await field.pressSequentially('xyz');
  await expect(field).toHaveValue('You cannot change me');
});

test('read-only field is focusable but disabled field is not editable or enabled', async ({ page }) => {
  const readonlyField = page.locator('#always-readonly');
  const disabled = page.locator('#disabled');

  await readonlyField.focus();
  await expect(readonlyField).toBeFocused();
  await expect(readonlyField).toBeEnabled();

  await expect(disabled).toBeDisabled();
  await expect(disabled).not.toBeEditable();
});
