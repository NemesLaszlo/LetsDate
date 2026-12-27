import AxeBuilder from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';
import {
  accountPages,
  collectErrors,
  expectNoSidewaysScroll,
  memberPages,
  ready,
  signedIn,
  useScenario,
} from './app';

async function check(page: Page, skippedRules: string[] = []): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .disableRules(skippedRules)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  const found = violations.map(
    ({ id, nodes }) => `${id}: ${nodes.map((one) => one.target).join(' | ')}`,
  );
  expect(found).toEqual([]);
}

/** Makes the window as tall as the page, so that nothing is below the edge or behind the navigation during the check. */
async function showEverything(page: Page): Promise<void> {
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  const needed = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({ width, height: Math.max(height, needed) });
}

/** Every page: its heading, nothing wider than the screen, no error in the console, and accessible. */
for (const theme of ['light', 'dark'] as const) {
  test.describe(theme, () => {
    test.use({ colorScheme: theme });

    const all = [
      ...accountPages,
      ...memberPages.map((one) => ({ ...one, scenario: signedIn })),
      {
        name: 'empty',
        path: '/lists',
        heading: 'Lists',
        scenario: { ...signedIn, empty: true },
      },
      {
        name: 'failed',
        path: '/members',
        heading: 'Members',
        scenario: { ...signedIn, fail: 'server' as const },
      },
    ];
    for (const { name, path, heading, scenario } of all) {
      test(name, async ({ page }) => {
        const errors = collectErrors(page);
        await useScenario(page, scenario);
        await page.goto(path);
        await ready(page, heading);
        await expectNoSidewaysScroll(page);
        await showEverything(page);
        await check(page);
        expect(errors).toEqual([]);
      });
    }

    test('a dialog and a menu', async ({ page }) => {
      await useScenario(page, signedIn);
      await page.goto('/admin');
      await page.getByRole('button', { name: 'Edit roles of Mark' }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.waitForTimeout(300);
      await check(page);
      await page.keyboard.press('Escape');
      await page.getByRole('button', { name: 'Menu of Anna' }).click();
      await expect(page.getByRole('menu')).toBeVisible();
      await page.waitForTimeout(300);
      // Menus open at the end of the document, outside of every landmark. That is a rule of good practice, not of WCAG.
      await check(page, ['region']);
    });

    test('the calendar', async ({ page }) => {
      await useScenario(page, {});
      await page.goto('/register');
      await page.getByRole('button', { name: 'Open calendar' }).click();
      await expect(page.locator('mat-calendar')).toBeVisible();
      await page.waitForTimeout(300);
      await check(page);
    });
  });
}
