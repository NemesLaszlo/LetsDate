import { Page, test } from '@playwright/test';
import { join } from 'node:path';
import { accountPages, memberPages, ready, signedIn, useScenario } from './app';

const folder = process.env['SCREENSHOTS'] ?? 'test-results/screenshots';

async function shoot(page: Page, name: string, fullPage = true): Promise<void> {
  // The end of short animations.
  await page.waitForTimeout(400);
  const project = test.info().project.name;
  if (fullPage) {
    // A taller window instead of a stitched picture, which would show the navigation in the middle of the page.
    const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
    const needed = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.setViewportSize({ width, height: Math.max(height, needed) });
  }
  await page.screenshot({
    path: join(folder, `${name}-${project}.png`),
    animations: 'disabled',
  });
}

for (const theme of ['light', 'dark'] as const) {
  test.describe(theme, () => {
    test.use({ colorScheme: theme });

    for (const { name, path, heading, scenario } of accountPages) {
      test(name, async ({ page }) => {
        await useScenario(page, scenario);
        await page.goto(path);
        await ready(page, heading);
        await shoot(page, `${name}-${theme}`);
      });
    }

    for (const { name, path, heading } of memberPages) {
      test(name, async ({ page }) => {
        await useScenario(page, signedIn);
        await page.goto(path);
        await ready(page, heading);
        await shoot(page, `${name}-${theme}`, !path.startsWith('/messages'));
      });
    }

    test('states', async ({ page }) => {
      await useScenario(page, { ...signedIn, empty: true });
      await page.goto('/lists');
      await ready(page, 'Lists');
      await shoot(page, `state-empty-${theme}`);
      await page.goto('/messages');
      await ready(page, 'Messages');
      await shoot(page, `state-empty-messages-${theme}`);
    });
    test('loading', async ({ page }) => {
      await useScenario(page, { ...signedIn, hang: true });
      await page.goto('/members');
      await page.getByText('Loading').waitFor();
      await shoot(page, `state-loading-${theme}`);
    });
    test('error', async ({ page }) => {
      await useScenario(page, { ...signedIn, fail: 'server' });
      await page.goto('/members');
      await ready(page, 'Members');
      await shoot(page, `state-error-${theme}`);
    });
    test('offline', async ({ page, context }) => {
      await useScenario(page, { ...signedIn, fail: 'offline' });
      await page.goto('/members');
      await page.getByRole('heading', { name: 'No connection' }).waitFor();
      await context.setOffline(true);
      await shoot(page, `state-offline-${theme}`);
    });
    test('parts', async ({ page }) => {
      await useScenario(page, {});
      await page.goto('/register');
      await page.getByRole('button', { name: 'Create account' }).click();
      await shoot(page, `part-form-errors-${theme}`);
      await page.getByRole('button', { name: 'Open calendar' }).click();
      await shoot(page, `part-date-picker-${theme}`, false);
    });
    test('dialogs', async ({ page }) => {
      await useScenario(page, signedIn);
      await page.goto('/admin');
      await page.getByRole('button', { name: 'Edit roles of Mark' }).click();
      await shoot(page, `part-dialog-${theme}`, false);
      await page.getByRole('button', { name: 'Save roles' }).click();
      await shoot(page, `part-toast-${theme}`, false);
      await page.getByRole('button', { name: 'Menu of Anna' }).click();
      await shoot(page, `part-user-menu-${theme}`, false);
      await page.goto('/profile?tab=photos');
      await page.getByRole('button', { name: 'Delete photo 2' }).click();
      await shoot(page, `part-confirm-${theme}`, false);
      await page.goto('/account');
      await page.getByRole('button', { name: 'Delete account' }).click();
      await shoot(page, `part-delete-account-${theme}`, false);
    });
  });
}
