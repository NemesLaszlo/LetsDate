import { expect, Page, test } from '@playwright/test';
import { changeScenario, signedIn, userMenu, useScenario, withoutProfile } from './app';
import { testPages } from './pages';

const openPermissions = (page: Page, name: string) =>
  page.getByRole('button', { name: `Permissions of ${name}`, exact: true }).click();
const save = (page: Page) => page.getByRole('button', { name: 'Save permissions' }).click();
const box = (page: Page, name: string) => page.getByRole('checkbox', { name, exact: true });

testPages([
  { name: 'admin-users', path: '/admin/users', heading: 'Users' },
  {
    name: 'admin-without-profile',
    path: '/admin/users',
    heading: 'Users',
    scenario: withoutProfile,
  },
  {
    name: 'admin-users-read-only',
    path: '/admin/users',
    heading: 'Users',
    scenario: { user: 'user.reader' },
  },
  {
    name: 'admin-forbidden',
    path: '/admin/users',
    heading: 'You may not open this',
    scenario: { user: 'operator' },
  },
  { name: 'admin-not-built', path: '/admin/questions', heading: 'Questions and interests' },
  {
    name: 'part-permissions-dialog',
    path: '/admin/users',
    heading: 'Users',
    open: async (page) => {
      await openPermissions(page, 'moderator');
      await box(page, 'Moderator').waitFor();
    },
    fixed: true,
  },
  {
    name: 'part-permissions-dialog-end',
    path: '/admin/users',
    heading: 'Users',
    open: async (page) => {
      await openPermissions(page, 'Anna');
      await box(page, 'Administrator').uncheck();
      await save(page);
      await page.getByText('This is the last administrator.').waitFor();
      await box(page, 'Questions and interests').scrollIntoViewIfNeeded();
    },
    fixed: true,
  },
  {
    name: 'part-toast',
    path: '/admin/users',
    heading: 'Users',
    open: async (page) => {
      await openPermissions(page, 'editor');
      await save(page);
      await page.getByText('Permissions of editor saved').waitFor();
    },
    fixed: true,
  },
]);

test('keeps the search and the page in the address', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/admin/users?page=3');
  const users = page.getByRole('button', { name: /^Permissions of/ });
  await expect(users).toHaveCount(7);
  const search = page.getByLabel('Search by name');
  await search.pressSequentially('ar', { delay: 400 });
  await expect(page).toHaveURL('/admin/users?search=ar');
  await expect(users).toHaveCount(3);
  await page.reload();
  await expect(search).toHaveValue('ar');
  await expect(users).toHaveCount(3);
});

test('gives permissions with the keyboard, and what they include', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/admin/users?search=mark');
  await openPermissions(page, 'Mark');
  await expect(box(page, 'Basic access')).toBeChecked();
  await box(page, 'Moderator').focus();
  await page.keyboard.press('Space');
  await expect(box(page, 'Approve photos')).toBeChecked();
  await page.keyboard.press('Shift+Tab');
  await expect(box(page, 'Approve photos')).toBeFocused();
  await page.keyboard.press('Space');
  await expect(box(page, 'Moderator')).not.toBeChecked();
  await page.keyboard.press('Space');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Permissions of Mark saved')).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'mark' })).toContainText(
    'Approve photos',
  );
});

test('changes the own menus at once', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/admin/users');
  await openPermissions(page, 'auditor');
  await box(page, 'Administrator').check();
  await save(page);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await openPermissions(page, 'Anna');
  await box(page, 'Log files').uncheck();
  await save(page);
  const pages = page.getByRole('navigation', { name: 'Administration' }).getByRole('link');
  await expect(pages).toHaveText([
    'Users',
    'Audit',
    'API errors',
    'Status',
    'Questions and interests',
  ]);
  await expect(page.getByRole('button', { name: /^Permissions of/ })).toHaveCount(0);
});

test('opens for each kind of work only its own pages', async ({ page }) => {
  await useScenario(page, {});
  await page.goto('/sign-in');
  for (const [user, area, title, ...more] of [
    ['support', 'Administration', 'Users'],
    ['user.reader', 'Administration', 'Users'],
    ['auditor', 'Administration', 'Audit'],
    ['error.reader', 'Administration', 'API errors'],
    ['log.reader', 'Administration', 'Log files'],
    ['operator', 'Administration', 'Status'],
    ['editor', 'Administration', 'Questions and interests'],
    ['photo.team', 'Moderation', 'Photos'],
    ['moderator', 'Moderation', 'Photos', 'Reports', 'Members'],
  ]) {
    await test.step(user, async () => {
      await changeScenario(page, { user });
      await page.goto('/');
      await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
      // With one page, there is nothing to choose from.
      await expect(page.getByRole('navigation', { name: area }).getByRole('link')).toHaveText(
        more.length > 0 ? [title, ...more] : [],
      );
      await userMenu(page).click();
      const areas = page.getByRole('menuitem', { name: /^(Administration|Moderation)/ });
      await expect(areas).toHaveCount(1);
      await expect(areas).toContainText(area);
    });
  }
});
