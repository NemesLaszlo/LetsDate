import { expect, test } from '@playwright/test';
import { signedIn, userMenu, useScenario } from './app';
import { testPages } from './pages';

testPages([
  { name: 'moderation-photos', path: '/moderation/photos', heading: 'Photos' },
  {
    name: 'part-reject-dialog',
    path: '/moderation/photos',
    heading: 'Photos',
    open: async (page) => {
      await page.getByRole('button', { name: 'Reject photo of Mark' }).click();
      await expect(page.getByRole('dialog', { name: 'Reject this photo?' })).toBeVisible();
    },
    fixed: true,
  },
  { name: 'moderation-reports', path: '/moderation/reports', heading: 'Reports' },
]);

test('reviews a photo, and the mark at the own picture counts down', async ({ page }) => {
  await useScenario(page, { ...signedIn, permissions: ['Moderator'] });
  await page.goto('/moderation');
  await expect(page).toHaveURL('/moderation/photos');
  await expect(userMenu(page)).toHaveAccessibleName('Menu of Anna, 5 to review');
  await page.getByRole('button', { name: 'Approve photo of Mark' }).click();
  await expect(page.getByText('Photo approved')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Approve photo of Mark' })).toHaveCount(0);
  await expect(userMenu(page)).toHaveAccessibleName('Menu of Anna, 4 to review');

  await page.getByRole('button', { name: 'Reject photo of Julia' }).click();
  const dialog = page.getByRole('dialog', { name: 'Reject this photo?' });
  await dialog.getByRole('button', { name: 'Reject photo' }).click();
  await expect(dialog).toContainText('Write why this photo is not approved.');
  await dialog.getByLabel('Reason').fill('Your face cannot be seen.');
  await dialog.getByRole('button', { name: 'Reject photo' }).click();
  await expect(page.getByText('Photo rejected')).toBeVisible();
  await expect(userMenu(page)).toHaveAccessibleName('Menu of Anna, 3 to review');

  const pages = page.getByRole('navigation', { name: 'Moderation' });
  await pages.getByRole('link', { name: 'Reports' }).click();
  await expect(page).toHaveURL('/moderation/reports');
  await expect(page.getByRole('heading', { level: 1, name: 'Reports' })).toBeFocused();
});
