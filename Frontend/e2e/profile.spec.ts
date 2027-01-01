import { expect, Page, test } from '@playwright/test';
import { mainNavigation, signedIn, userMenu, useScenario } from './app';
import { testPages } from './pages';

/** Changes the city, after a moderator has cleared the texts of the profile. */
async function saveAfterClearing(page: Page): Promise<void> {
  await page.getByLabel('City').fill('Pécs');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('The moderators have cleared the texts')).toBeFocused();
}

testPages([
  { name: 'profile', path: '/profile', heading: 'Your profile' },
  { name: 'profile-photos', path: '/profile?tab=photos', heading: 'Your profile' },
  {
    name: 'profile-photo-rejected',
    path: '/profile?tab=photos',
    heading: 'Your profile',
    scenario: { ...signedIn, ownPhoto: 'Rejected' },
  },
  {
    name: 'profile-texts-cleared',
    path: '/profile',
    heading: 'Your profile',
    scenario: { ...signedIn, textsCleared: true },
    open: saveAfterClearing,
  },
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

test('texts that a moderator cleared do not come back', async ({ page }) => {
  await useScenario(page, { ...signedIn, textsCleared: true });
  await page.goto('/profile');
  await saveAfterClearing(page);
  await expect(page.getByLabel('City')).toHaveValue('');
  await expect(page.getByRole('textbox', { name: 'About you' })).toHaveValue('');
  await expect(userMenu(page)).toHaveAccessibleName(/^Menu of Member/);
  await page.getByLabel('Name others see').fill('Anna');
  await page.getByLabel('City').fill('Szeged');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Profile saved')).toBeVisible();
  await expect(page.getByText('The moderators have cleared the texts')).toHaveCount(0);
});

test('has room for six lines about the user from the start', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/profile');
  const text = page.getByRole('textbox', { name: 'About you' });
  const linesOf = () =>
    text.evaluate((field) => field.clientHeight / parseFloat(getComputedStyle(field).lineHeight));
  await text.fill('');
  await expect.poll(linesOf).toBe(6);
  await text.fill('One line\n'.repeat(9));
  await expect.poll(linesOf).toBe(10);
  await text.fill('One line\n'.repeat(40));
  await expect.poll(linesOf).toBe(16);
});

test('a new name is also in the bar', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/profile');
  await page.getByLabel('Name others see').fill('Annie');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(userMenu(page)).toHaveAccessibleName(/^Menu of Annie/);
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
