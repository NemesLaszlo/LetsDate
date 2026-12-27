import { expect, test } from '@playwright/test';
import { signedIn, useScenario, withoutProfile } from './app';
import { testPages } from './pages';

testPages([
  { name: 'admin-users', path: '/admin/users', heading: 'Users' },
  {
    name: 'admin-without-profile',
    path: '/admin/users',
    heading: 'Users',
    scenario: withoutProfile,
  },
  {
    name: 'part-roles-dialog',
    path: '/admin/users',
    heading: 'Users',
    open: (page) => page.getByRole('button', { name: 'Edit roles of Mark' }).click(),
    fixed: true,
  },
  {
    name: 'part-toast',
    path: '/admin/users',
    heading: 'Users',
    open: async (page) => {
      await page.getByRole('button', { name: 'Edit roles of Mark' }).click();
      await page.getByRole('button', { name: 'Save roles' }).click();
      await page.getByText('Roles of Mark saved').waitFor();
    },
    fixed: true,
  },
]);

test('keeps the search and the page in the address', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/admin/users?page=2');
  const users = page.getByRole('button', { name: /^Edit roles/ });
  await expect(users).toHaveCount(8);
  const search = page.getByLabel('Search by name');
  await search.pressSequentially('ar', { delay: 400 });
  await expect(page).toHaveURL('/admin/users?search=ar');
  await expect(users).toHaveCount(3);
  await page.reload();
  await expect(search).toHaveValue('ar');
  await expect(users).toHaveCount(3);
});
