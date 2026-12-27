import { expect, test } from '@playwright/test';
import { signedIn, useScenario } from './app';
import { testPages } from './pages';

testPages([
  { name: 'likes', path: '/likes', heading: 'Likes' },
  { name: 'likes-mutual', path: '/likes?tab=mutual', heading: 'Likes' },
  { name: 'likes-empty', path: '/likes', heading: 'Likes', scenario: { ...signedIn, empty: true } },
]);

test('has three lists, each with an address', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/likes');
  const names = page.getByRole('tabpanel').getByRole('heading', { level: 2 });
  await expect(names).toHaveText(['Mark, 34', 'Nora, 27', 'Samuel, 30']);
  await page.getByRole('tab', { name: 'They like you' }).click();
  await expect(page).toHaveURL('/likes?tab=liked-by');
  await expect(names).toHaveText(['Mark, 34', 'Nora, 27', 'Adam, 26', 'Gabriel, 35']);
  await page.getByRole('tab', { name: 'Mutual' }).click();
  await expect(page).toHaveURL('/likes?tab=mutual');
  await expect(names).toHaveText(['Mark, 34', 'Nora, 27']);
});
