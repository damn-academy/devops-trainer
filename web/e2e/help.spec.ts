// The help page in a real browser. The «?» link of the top bar opens #/about,
// one page with all the help; its table of contents and the old part links
// (#/about/<part>) scroll to the right place under the sticky top bar, #/help
// lands on #/about, the page fits a phone without side scroll, and the lab
// section leads to #/local-lab. SHOTS=<dir> saves the page at 390 and 1440 px.

import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { open, watchErrors } from './helpers';

const SHOTS = process.env.SHOTS;

/** Whether the element's top sits just under the sticky top bar. */
async function underBar(page: Page, selector: string) {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return false;
    const top = document.querySelector('div.top')!.getBoundingClientRect().bottom;
    const r = el.getBoundingClientRect();
    return r.top >= top - 1 && r.top <= top + 40;
  }, selector);
}

test.describe('help page and local lab page', () => {
  test('the «?» link opens the help page and its contents scroll to a section', async ({ page }) => {
    const errors = watchErrors(page);
    await open(page, '#/courses');
    await page.locator('.lang-switch a', { hasText: 'RU' }).click();
    const help = page.locator('.top-tools a.help-btn');
    await expect(help).toHaveAttribute('aria-label', 'Справка');
    await expect(help).toHaveAttribute('title', 'Справка');
    await help.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/(?:ru|en)\/about$/);
    await expect(page.locator('main#main h1')).toHaveText('Справка');
    await expect(page.locator('.top-tools a.help-btn')).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('dialog')).toHaveCount(0);
    await page.locator('.ab-faq a[href$="/about/use/progress"]').click();
    await expect(page).toHaveURL(/\/(?:ru|en)\/about\/use\/progress$/);
    await expect.poll(() => underBar(page, '#ab-use-progress')).toBe(true);
    // The same link again only scrolls.
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator('.ab-faq a[href$="/about/use/progress"]').click();
    await expect.poll(() => underBar(page, '#ab-use-progress')).toBe(true);
    await page.locator('#ab-use-lab a[href$="/local-lab"]').click();
    await expect(page.locator('main#main h1')).toHaveText('Лаборатория на своём компьютере');
    await expect(page.locator('#ll-needs tbody tr')).toHaveCount(6);
    expect(errors).toEqual([]);
  });

  test('old part links and #/help land on the right place', async ({ page }) => {
    await open(page, '#/about/deploy');
    await expect.poll(() => underBar(page, '#ab-deploy')).toBe(true);
    await open(page, '#/help');
    await expect(page).toHaveURL(/\/(?:ru|en)\/about$/);
    await expect(page.locator('.ab-toc')).toBeVisible();
    await open(page, '#/courses');
    await page.locator('footer .foot-links a[href$="/about/contribute"]').click();
    await expect.poll(() => underBar(page, '#ab-contribute')).toBe(true);
  });

  test('works at phone width without horizontal scroll', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ['#/about', '#/local-lab']) {
      await open(page, route);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, route).toBeLessThanOrEqual(0);
    }
  });

  test('settings link to the lab page and the help', async ({ page }) => {
    await open(page, '#/settings');
    await expect(page.locator('section[data-id="about"] a[href$="/about"]')).toBeVisible();
    await page.locator('section[data-id="local-lab"] a[href$="/local-lab"]').click();
    await expect(page.locator('.local-lab')).toBeVisible();
  });

  test('screenshots of the help page', async ({ page }) => {
    test.skip(!SHOTS, 'SHOTS is not set');
    mkdirSync(SHOTS!, { recursive: true });
    for (const lang of ['ru', 'en'] as const)
      for (const scheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme: scheme });
        for (const w of [390, 1440]) {
          await page.setViewportSize({ width: w, height: w < 600 ? 844 : 900 });
          await open(page, '#/about');
          await page.evaluate((l) => localStorage.setItem('dt.lang', l), lang);
          await page.reload();
          await page.locator('.ab-toc').waitFor();
          await page.waitForTimeout(150);
          await page.screenshot({ path: join(SHOTS!, `help-${lang}-${w}-${scheme}.png`) });
          await page.goto('/#/about/use/progress');
          await page.waitForTimeout(400);
          await page.screenshot({ path: join(SHOTS!, `help-section-${lang}-${w}-${scheme}.png`) });
        }
      }
  });
});
