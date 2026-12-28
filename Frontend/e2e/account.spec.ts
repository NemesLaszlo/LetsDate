import { expect, Page, test } from '@playwright/test';
import { collectErrors, mainNavigation, signedIn, userMenu, useScenario } from './app';
import { testPages } from './pages';

testPages([
  { name: 'sign-in', path: '/sign-in', heading: 'Sign in', scenario: {} },
  { name: 'register', path: '/register', heading: 'Create an account', scenario: {} },
  {
    name: 'setup',
    path: '/sign-in',
    heading: 'Set up LetsDate',
    scenario: { options: { setupNeeded: true } },
  },
  {
    name: 'complete-profile',
    path: '/complete-profile',
    heading: 'Complete your profile',
    scenario: { user: 'anna', incomplete: true, permissions: [] },
  },
  { name: 'account', path: '/account', heading: 'Your account' },
  {
    name: 'part-form-errors',
    path: '/register',
    heading: 'Create an account',
    scenario: {},
    open: (page) => page.getByRole('button', { name: 'Create account' }).click(),
  },
  {
    name: 'part-date-picker',
    path: '/register',
    heading: 'Create an account',
    scenario: {},
    open: async (page) => {
      await page.getByRole('button', { name: 'Open calendar' }).click();
      await expect(page.locator('mat-calendar')).toBeVisible();
    },
    fixed: true,
  },
  {
    name: 'part-country-list',
    path: '/complete-profile',
    heading: 'Complete your profile',
    scenario: { user: 'anna', incomplete: true, permissions: [] },
    open: async (page) => {
      await page.getByRole('combobox', { name: 'Country' }).pressSequentially('un');
      await expect(page.getByRole('option')).toHaveCount(3);
    },
    fixed: true,
  },
  {
    name: 'part-delete-account',
    path: '/account',
    heading: 'Your account',
    open: (page) => page.getByRole('button', { name: 'Delete account' }).click(),
    fixed: true,
  },
]);

async function fillDetails(page: Page): Promise<void> {
  await page.getByLabel('Name others see').fill('Vera');
  await page.getByLabel('Date of birth').fill('4/23/1990');
  await page.getByRole('combobox', { name: 'Gender' }).click();
  await page.getByRole('option', { name: 'Female', exact: true }).click();
  await page.getByLabel('City').fill('Eger');
  const country = page.getByRole('combobox', { name: 'Country' });
  await country.pressSequentially('hung');
  await expect(page.getByRole('option', { name: 'Hungary' })).toBeVisible();
  // The one that was searched for, without an arrow key
  await country.press('Enter');
  await expect(country).toHaveValue('Hungary');
}

test('signs in and returns to the page that was asked for', async ({ page }) => {
  const errors = collectErrors(page);
  await useScenario(page, {});
  await page.goto('/messages/c2');
  await expect(page).toHaveURL(/\/sign-in\?returnUrl/);

  await page.getByLabel('User name').fill('anna');
  await page.getByLabel('Password', { exact: true }).fill('wrong');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('The user name or the password is wrong.');

  await page.getByLabel('Password', { exact: true }).fill('something else');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL('/messages/c2');
  expect(errors).toEqual([]);
});

test('a prepared link does not lead to another site', async ({ page }) => {
  await useScenario(page, {});
  await page.goto('/server-error?returnUrl=/.//evil.example');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page).toHaveURL('/sign-in');
});

test('shows only the sign-in methods that the server offers', async ({ page }) => {
  await useScenario(page, { options: { methods: ['local', 'google'], registrationOpen: false } });
  await page.goto('/sign-in');
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await expect(page.getByLabel('User name')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in with Microsoft' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Create an account' })).toHaveCount(0);
});

test('a login with a provider leads to the missing profile fields', async ({ page }) => {
  await useScenario(page, {});
  await page.goto('/sign-in');
  await page.getByRole('button', { name: 'Sign in with Google' }).click();
  await expect(page).toHaveURL('/complete-profile');
  await fillDetails(page);
  await page.getByRole('button', { name: 'Save and continue' }).click();
  await expect(page).toHaveURL('/discover');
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
  await expect(page).toHaveURL('/discover');
});

test('the first administrator gets to the administration, without a profile', async ({ page }) => {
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
  await expect(page).toHaveURL('/admin/users');
  await expect(userMenu(page)).toBeVisible();
  await page.getByRole('link', { name: 'Complete your profile' }).click();
  await expect(page).toHaveURL('/complete-profile');
  await fillDetails(page);
  await page.getByRole('button', { name: 'Save and continue' }).click();
  await expect(page).toHaveURL('/discover');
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
  // Escape at any moment, also while the dialog closes, neither cancels it nor loses its result.
  await page.evaluate(() => {
    setInterval(() => {
      const init = { key: 'Escape', keyCode: 27, bubbles: true };
      if (document.querySelector('.mdc-dialog--closing')) {
        document.body.dispatchEvent(new KeyboardEvent('keydown', init));
      }
    }, 5);
  });
  await confirm.click();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL('/sign-in');
  await expect(page.getByText('Your account was deleted')).toBeVisible();
  await page.goto('/members');
  await expect(page).toHaveURL(/\/sign-in/);
});

for (const [password, says] of [
  ['the right one', 'Your account was deleted'],
  ['wrong', 'This password is wrong.'],
]) {
  test(`"${says}" is said also after the back button`, async ({ page }) => {
    await useScenario(page, signedIn);
    await page.goto('/account');
    await mainNavigation(page).getByRole('link', { name: 'Likes' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Likes' })).toBeVisible();
    await page.goBack();
    await page.getByRole('button', { name: 'Delete account' }).click();
    const dialog = page.getByRole('dialog', { name: 'Delete your account?' });
    await dialog.getByLabel('Password', { exact: true }).fill(password);
    // Forward is the same for the page as back, and leads to another page of the application here.
    await dialog.getByRole('button', { name: 'Delete account' }).evaluate((button: HTMLElement) => {
      button.click();
      history.forward();
    });
    await expect(page.getByText(says)).toBeVisible();
  });
}
