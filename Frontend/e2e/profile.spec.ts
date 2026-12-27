import { expect, test } from '@playwright/test';
import { mainNavigation, signedIn, useScenario } from './app';
import { testPages } from './pages';

testPages([
  { name: 'profile', path: '/profile', heading: 'Your profile' },
  { name: 'profile-photos', path: '/profile?tab=photos', heading: 'Your profile' },
  {
    name: 'part-confirm',
    path: '/profile?tab=photos',
    heading: 'Your profile',
    open: (page) => page.getByRole('button', { name: 'Delete photo 2' }).click(),
    fixed: true,
  },
]);

test('asks before unsaved changes are lost', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/profile');
  await page.getByLabel('City').fill('Pécs');
  await mainNavigation(page).getByRole('link', { name: 'Likes' }).click();
  const dialog = page.getByRole('alertdialog');
  await dialog.getByRole('button', { name: 'Keep editing' }).click();
  await expect(page).toHaveURL('/profile');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Profile saved')).toBeVisible();
  await mainNavigation(page).getByRole('link', { name: 'Likes' }).click();
  await expect(page).toHaveURL('/likes');
});

test('a new main photo keeps what was typed and appears in the bar', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/profile');
  await page.getByLabel('City').fill('Pécs');
  const picture = page.getByRole('banner').locator('app-avatar img');
  const before = await picture.getAttribute('src');
  await page.getByRole('tab', { name: 'Photos' }).click();
  await page.getByRole('button', { name: 'Make main' }).click();
  await expect(page.getByText('This is your main photo now')).toBeVisible();
  await expect(picture).not.toHaveAttribute('src', before ?? '');
  await page.getByRole('tab', { name: 'About you' }).click();
  await expect(page.getByLabel('City')).toHaveValue('Pécs');
});
