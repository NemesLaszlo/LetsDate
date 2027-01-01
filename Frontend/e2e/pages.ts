import AxeBuilder from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';
import { join } from 'node:path';
import type { Scenario } from '../src/app/api/demo/scenario';
import { collectErrors, ready, settled, signedIn, useScenario } from './app';

export interface TestedPage {
  /** Also the name of the picture. */
  name: string;
  path: string;
  heading: string;
  /** Without it, "Anna" is signed in. */
  scenario?: Scenario;
  /** Opens something on the page first, such as a menu or a dialog. */
  open?: (page: Page) => Promise<void>;
  /** The page fills the window and scrolls inside, or something lies above it, so the window keeps its size. */
  fixed?: boolean;
  /** Rules of axe that do not count here. Say why. */
  skippedRules?: string[];
}

/**
 * Checks every page in both themes: its heading, nothing wider than the screen or cut off, no error in the console,
 * accessible (axe), and large enough for a finger on the sizes with touch. `npm run screenshots` takes the pictures of the
 * same pages.
 */
export function testPages(pages: readonly TestedPage[]): void {
  for (const theme of ['light', 'dark'] as const) {
    test.describe(theme, () => {
      test.use({ colorScheme: theme });

      for (const tested of pages) {
        test(tested.name, async ({ page }) => {
          const errors = collectErrors(page);
          await show(page, tested);
          await expectNoSidewaysScroll(page);
          await expectNothingCutOff(page);
          await expectAccessible(page, tested.skippedRules);
          if (test.info().project.use.hasTouch) await expectTouchTargets(page);
          // The colors make no difference for the width.
          if (theme === 'light') await expectRoomForWiderText(page);
          expect(errors).toEqual([]);
        });

        test(`picture of ${tested.name}`, { tag: '@picture' }, async ({ page }) => {
          await show(page, tested);
          await photosLoaded(page);
          const folder = process.env['SCREENSHOTS'] ?? 'test-results/screenshots';
          await page.screenshot({
            path: join(folder, `${tested.name}-${theme}-${test.info().project.name}.png`),
            animations: 'disabled',
          });
        });
      }
    });
  }
}

async function show(page: Page, { path, heading, scenario, open, fixed }: TestedPage) {
  await useScenario(page, scenario ?? signedIn);
  await page.goto(path);
  if (!scenario?.hang) await ready(page, heading);
  if (open) {
    await open(page);
    await settled(page);
  }
  if (!fixed) await showEverything(page);
}

/** Those below the edge of the window, and those in a hidden part, only load when somebody gets there. */
async function photosLoaded(page: Page): Promise<void> {
  const missing = () =>
    page.evaluate(
      () =>
        [...document.images].filter(
          (image) =>
            !image.complete &&
            image.checkVisibility() &&
            image.getBoundingClientRect().top < innerHeight,
        ).length,
    );
  await expect.poll(missing).toBe(0);
}

/** Makes the window as tall as the page, so that nothing is below the edge or behind the navigation. */
async function showEverything(page: Page): Promise<void> {
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  let shown = height;
  // More than once, because a field that grows with its text takes a moment to notice the new window.
  await expect(async () => {
    const needed = await page.evaluate(() => document.documentElement.scrollHeight);
    if (needed <= shown) return;
    await page.setViewportSize({ width, height: needed });
    shown = needed;
    throw new Error('The page may still grow.');
  }).toPass({ timeout: 5000 });
}

async function expectNoSidewaysScroll(page: Page): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    )
    .toBe(0);
}

/** A text that does not fit ends with "…". Anything else that is wider than its frame is cut off by mistake. */
async function expectNothingCutOff(page: Page): Promise<void> {
  const cutOff = () =>
    page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('app-root *, .cdk-overlay-container *')]
        .filter((element) => {
          const { overflowX, textOverflow } = getComputedStyle(element);
          return (
            ['hidden', 'clip'].includes(overflowX) &&
            textOverflow !== 'ellipsis' &&
            element.scrollWidth > element.clientWidth + 1 &&
            !element.closest(
              '.visually-hidden, .cdk-visually-hidden, .mat-ripple, mat-progress-spinner',
            )
          );
        })
        .map((element) => `${element.tagName}.${element.className}`),
    );
  // A slow computer may still be at the layout of the last change.
  await expect.poll(cutOff).toEqual([]);
}

/**
 * Every computer has its own system font, and people can choose more space between the letters. The layout has to hold with the
 * widest of the usual fonts (DejaVu Sans on Linux; Verdana has the same widths) and the spacing that WCAG names (1.4.12).
 */
async function expectRoomForWiderText(page: Page): Promise<void> {
  await page.evaluate(() => {
    // Not a <style> element, which the Content-Security-Policy of the page does not allow.
    const wider = new CSSStyleSheet();
    wider.replaceSync(`* {
      font-family: 'DejaVu Sans', Verdana, sans-serif !important;
      letter-spacing: 0.12em !important;
      word-spacing: 0.16em !important;
    }`);
    document.adoptedStyleSheets.push(wider);
  });
  await expectNoSidewaysScroll(page);
  await expectNothingCutOff(page);
  const spilled = () =>
    page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('button, a, li, label, [role="option"]')]
        .filter((element) => element.checkVisibility() && element.clientWidth > 0)
        .filter((element) => {
          const { right } = element.getBoundingClientRect();
          const text = document.createRange();
          // Marks at a corner stand over the edge on purpose.
          const words = [...element.querySelectorAll('*'), element].flatMap((part) =>
            part.closest('app-badge, .visually-hidden, .cdk-visually-hidden')
              ? []
              : [...part.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE),
          );
          return words.some((node) => {
            text.selectNode(node);
            const isCut =
              getComputedStyle(node.parentElement ?? element).textOverflow === 'ellipsis';
            return !isCut && text.getBoundingClientRect().right > right + 1;
          });
        })
        .map(
          (element) => `${element.tagName}.${element.className} "${element.textContent?.trim()}"`,
        ),
    );
  await expect.poll(spilled).toEqual([]);
}

async function expectAccessible(page: Page, skippedRules: string[] = []): Promise<void> {
  const { violations } = await new AxeBuilder({ page })
    .disableRules(skippedRules)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  const found = violations.map(
    ({ id, nodes }) => `${id}: ${nodes.map((one) => one.target).join(' | ')}`,
  );
  expect(found).toEqual([]);
}

/**
 * Measures everything that can be pressed through its middle: 44 x 44 pixels have to belong to it. That is not its box, but
 * what a finger really meets there. Links inside a sentence are as high as the line, which WCAG allows.
 */
async function expectTouchTargets(page: Page): Promise<void> {
  const tooSmall = () =>
    page.evaluate(() => {
      const needed = 44;
      const pressable = 'a[href], button, input, textarea, [role="combobox"], [role="option"]';
      const meets = (element: Element, x: number, y: number) => {
        const hit = document.elementFromPoint(x, y);
        if (!hit) return false;
        // Something that lies above the page for a moment, such as a toast
        const [above, own] = [hit, element].map((one) => one.closest('.cdk-overlay-container'));
        if (above && !own) return true;
        const field = element.closest('mat-form-field, mat-checkbox');
        return element.contains(hit) || (field?.contains(hit) ?? false);
      };
      /** How many pixels belong to the element on the line through this point. */
      const wide = (element: Element, x: number, y: number, stepX: number, stepY: number) => {
        const reach = (sign: number) => {
          let steps = 0;
          while (
            steps < needed &&
            meets(element, x + sign * steps * stepX, y + sign * steps * stepY)
          ) {
            steps++;
          }
          return steps;
        };
        // The middle counts twice, which makes up for the half pixels at the edges.
        return reach(1) + reach(-1);
      };
      return [...document.querySelectorAll<HTMLElement>(pressable)]
        .filter((element) => {
          if (!element.checkVisibility() || element.closest('p, .visually-hidden, .skip'))
            return false;
          // Away from the edges, where a bar or the end of a scrolling area would cover a part of it
          element.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
          const box = element.getBoundingClientRect();
          const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
          // Outside of the window, or behind a dialog
          if (box.top < 0 || box.bottom > innerHeight || !meets(element, x, y)) return false;
          return wide(element, x, y, 1, 0) < needed || wide(element, x, y, 0, 1) < needed;
        })
        .map((element) => {
          const { width, height } = element.getBoundingClientRect();
          const name = element.getAttribute('aria-label') ?? element.textContent?.trim();
          return `${element.tagName} "${name}" ${Math.round(width)}x${Math.round(height)}`;
        });
    });
  await expect.poll(tooSmall).toEqual([]);
}

/**
 * For a page with an open menu. `region`: Material puts menus at the end of the document, outside of every landmark; that is
 * a rule of good practice, not of WCAG. `target-size`: it measures the half covered buttons behind the menu, which nobody
 * can press; the size of the entries is checked by `expectTouchTargets`.
 */
export const inMenu = { fixed: true, skippedRules: ['region', 'target-size'] };
