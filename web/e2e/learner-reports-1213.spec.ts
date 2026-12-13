// Learner reports of 9–12 December 2026 (feedback/triage-2026-12-13.ru.md):
// the parts a learner sees in the browser.
import { test, expect, type Page } from '@playwright/test';
import { open } from './helpers';

const ru = (page: Page) => page.addInitScript(() => localStorage.setItem('dt.lang', 'ru'));

test('3. methodology.flow: the terminal that starts below the screen does not pull the page down', async ({ page }) => {
  await ru(page);
  await open(page, '#/lesson/methodology.flow');
  await expect(page.locator('.lab .xterm').first()).toBeAttached({ timeout: 30_000 });
  // give a late focus call time to happen
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  expect(await page.evaluate(() => document.activeElement?.closest('.xterm') ?? null)).toBeNull();
});

test('17. linux.manual: the documentation window keeps OPTIONS and puts the Russian description under it', async ({ page }) => {
  await ru(page);
  await open(page, '#/lesson/linux.manual');
  const sec = page.locator('#s-anatomy');
  await sec.scrollIntoViewIfNeeded();
  const item = sec.locator('.doc-map-item[data-section="OPTIONS"]');
  await expect(item.locator('.doc-map-name')).toHaveText('OPTIONS');
  await expect(item.locator('.doc-map-why')).toHaveText('флаги: короткая и длинная форма через запятую');
  await expect(sec.locator('section.doc-sec[data-section="OPTIONS"] h4')).toHaveText('OPTIONS');
  await expect(sec.locator('section.doc-sec[data-section="SYNOPSIS"] .doc-sec-why')).toContainText('как вызывать');
  await item.click();
  await expect(sec.locator('.lab-ok')).toBeVisible();
});
