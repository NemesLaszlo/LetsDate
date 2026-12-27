import { expect, Page, test } from '@playwright/test';
import { collectErrors, useScenario } from './app';

async function fillDetails(page: Page): Promise<void> {
  await page.getByLabel('Name others see').fill('Vera');
  await page.getByLabel('Date of birth').fill('4/23/1990');
  await page.getByRole('combobox', { name: 'Gender' }).click();
  await page.getByRole('option', { name: 'Female', exact: true }).click();
  await page.getByLabel('City').fill('Eger');
  await page.getByLabel('Country').fill('Hungary');
}

test('signs in and returns to the page that was asked for', async ({ page }) => {
  const errors = collectErrors(page);
  await useScenario(page, {});
  await page.goto('/messages/c2');
  await expect(page).toHaveURL(/\/sign-in\?returnUrl/);

  await page.getByLabel('User name').fill('anna');
  await page.getByLabel('Password', { exact: true }).fill('wrong');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toHaveText('The user name or the password is wrong.');

  await page.getByLabel('Password', { exact: true }).fill('something else');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/messages/c2');
  expect(errors).toEqual([]);
});

test('shows only the sign-in methods that the server offers', async ({ page }) => {
  await useScenario(page, { options: { methods: ['local', 'google'], registrationOpen: false } });
  await page.goto('/sign-in');
  await expect(page.getByRole('button', { name: 'Google' })).toBeVisible();
  await expect(page.getByLabel('User name')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Microsoft' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Create an account' })).toHaveCount(0);
});

test('a login with a provider leads to the missing profile fields', async ({ page }) => {
  await useScenario(page, {});
  await page.goto('/sign-in');
  await page.getByRole('button', { name: 'Google' }).click();
  await expect(page).toHaveURL('/complete-profile');
  await fillDetails(page);
  await page.getByRole('button', { name: 'Save and continue' }).click();
  await expect(page).toHaveURL('/members');
});

test('registers, after the errors are corrected', async ({ page }) => {
  await useScenario(page, {});
  await page.goto('/register');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Enter a user name.')).toBeVisible();
  await expect(page.getByLabel('User name')).toBeFocused();
  await page.getByLabel('Date of birth').fill('4/23/2020');
  await page.getByLabel('Date of birth').blur();
  await expect(page.getByText('You must be at least 18 years old.')).toBeVisible();

  await page.getByLabel('User name').fill('mark');
  await page.getByLabel('Email').fill('vera@example.com');
  await page.getByLabel('Password', { exact: true }).fill('long enough');
  await fillDetails(page);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('This user name is taken.')).toBeVisible();

  await page.getByLabel('User name').fill('vera');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL('/members');
});

test('a new installation asks for the first administrator instead of a login', async ({ page }) => {
  await useScenario(page, { options: { setupNeeded: true } });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Set up LetsDate' })).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveCount(4);
  await expect(page.getByRole('button', { name: 'Google' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Create an account' })).toHaveCount(0);

  await page.getByLabel('User name').fill('anna');
  await page.getByLabel('Email').fill('anna@example.com');
  await page.getByLabel('Password', { exact: true }).fill('long enough');
  await page.getByLabel('Repeat password').fill('something else');
  await page.getByRole('button', { name: 'Create administrator' }).click();
  await expect(page.getByText('The passwords are not the same.')).toBeVisible();

  await page.getByLabel('Repeat password').fill('long enough');
  await page.getByRole('button', { name: 'Create administrator' }).click();
  await expect(page).toHaveURL('/members');
  await expect(page.getByRole('button', { name: 'Menu of Anna' })).toBeVisible();
});

test('registration is closed while there is no administrator', async ({ page }) => {
  await useScenario(page, { options: { setupNeeded: true } });
  await page.goto('/register');
  await expect(page).toHaveURL('/sign-in');
  await expect(page.getByRole('heading', { level: 1, name: 'Set up LetsDate' })).toBeVisible();
});

test('deletes the own account after the password', async ({ page }) => {
  await useScenario(page, { user: 'anna' });
  await page.goto('/account');
  await page.getByRole('button', { name: 'Delete account' }).click();
  const dialog = page.getByRole('dialog', { name: 'Delete your account?' });
  const confirm = dialog.getByRole('button', { name: 'Delete account' });
  await confirm.click();
  await expect(dialog.getByText('Enter your password.')).toBeVisible();
  await dialog.getByLabel('Password', { exact: true }).fill('wrong');
  await confirm.click();
  await expect(dialog.getByText('This password is wrong.')).toBeVisible();
  await dialog.getByLabel('Password', { exact: true }).fill('the right one');
  await confirm.click();
  await expect(page).toHaveURL('/sign-in');
  await expect(page.getByText('Your account was deleted')).toBeVisible();
  await page.goto('/members');
  await expect(page).toHaveURL(/\/sign-in/);
});
