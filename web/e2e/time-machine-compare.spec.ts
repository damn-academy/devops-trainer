// The comparison of Kubernetes versions on the Time Machine functionality map,
// in a real browser on a desktop and a phone: the section page leads to it,
// ticking versions changes the columns and the address, "Differences only"
// hides equal rows, a replacement links PetSet and StatefulSet, a name opens
// the card, the version page's "Compare with" leads to the comparison, and
// the page itself never scrolls sideways. Screenshots go to SHOT_DIR.
import { expect, test, type Page } from '@playwright/test';
import { open, watchErrors } from './helpers';

const SHOTS = process.env.SHOT_DIR ?? '/tmp/tm-compare';

const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

for (const [label, width, height, lang] of [['desktop', 1440, 900, 'ru'], ['phone', 390, 844, 'ru'], ['desktop-en', 1440, 900, 'en']] as const) {
  test.describe(label, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((l) => localStorage.setItem('dt.lang', l), lang);
      await page.setViewportSize({ width, height });
    });

    test('pick versions, toggle differences only, follow a replacement', async ({ page }) => {
      const errors = watchErrors(page);
      await open(page, '#/time-machine');
      await page.locator('.tm-maps-links a[href*="/time-machine/compare"]').click();
      await expect(page).toHaveURL(/\/(?:ru|en)\/time-machine\/compare\?v=v0\.2,v1\.36/);
      const heads = page.locator('thead .tmc-vhead');
      await expect(heads).toHaveCount(2);

      // Swap v1.36 for v1.37 and back: untick one, tick another; the columns and the address follow.
      const all = page.locator('details.tmc-all');
      if (!(await all.evaluate((d) => (d as HTMLDetailsElement).open))) await all.locator('summary').click();
      await page.locator('label.tmc-vbox', { hasText: /^v1\.36$/ }).click();
      await expect(page.locator('.tmc-scroll')).toBeHidden();
      await page.locator('label.tmc-vbox', { hasText: /^v1\.37$/ }).click();
      await expect(page).toHaveURL(/compare\?v=v0\.2,v1\.37$/);
      await page.locator('label.tmc-vbox', { hasText: /^v1\.36$/ }).click();
      await expect(heads).toHaveCount(3);
      await page.locator('label.tmc-vbox', { hasText: /^v1\.37$/ }).click();
      await expect(heads).toHaveCount(2);
      await expect(page).toHaveURL(/compare\?v=v0\.2,v1\.36$/);
      await expect(page.locator('tr[data-feature="deployment"] .tmc-cell')).toHaveText([/ещё нет|not yet/, /GA/]);
      await expect(page.locator('.tmc-summary')).toContainText('v0.2');

      // Differences only: every row left is highlighted, fewer rows than before.
      await page.goto('./#/time-machine/compare?v=v1.30,v1.36');
      await expect(page.locator('thead .tmc-vhead')).toHaveCount(2);
      const before = await page.locator('tr.tmc-row').count();
      await page.locator('label.tmc-switch').click();
      await expect(page).toHaveURL(/diff=1/);
      const after = await page.locator('tr.tmc-row').count();
      expect(after).toBeLessThan(before);
      await expect(page.locator('tr.tmc-row:not(.is-diff)')).toHaveCount(0);
      await page.locator('label.tmc-switch').click();
      await expect(page.locator('tr.tmc-row')).toHaveCount(before);

      // v1.4 and v1.30: PetSet is gone, StatefulSet is there, and the two rows link to each other.
      await page.goto('./#/time-machine/compare?v=v1.4,v1.30&diff=1');
      await expect(page.locator('.tmc-swaps li[data-from="petset"][data-to="statefulset"]')).toBeVisible();
      await expect(page.locator('tr[data-feature="petset"] .tmc-cell').nth(1)).toHaveAttribute('data-stage', 'removed');
      await expect(page.locator('tr[data-feature="statefulset"] .tmc-cell').nth(1)).toHaveAttribute('data-stage', 'ga');
      await page.locator('tr[data-feature="petset"] [data-jump="statefulset"]').click();
      await expect(page.locator('tr[data-feature="statefulset"]')).toBeInViewport();

      // A name opens the card; its stages carry sources.
      await page.locator('tr[data-feature="statefulset"] .tmc-fname').click();
      const card = page.locator('.tmm-card');
      await expect(card).toBeVisible();
      await expect(card.locator('.tmm-stages li a[target="_blank"]').first()).toBeVisible();
      await expect(page).toHaveURL(/feature=statefulset/);
      await page.screenshot({ path: `${SHOTS}/${label}-compare-card.png` });
      await page.keyboard.press('Escape');
      await expect(card).toBeHidden();
      // Closing the card returns focus to the name it was opened from.
      await expect(page.locator('tr[data-feature="statefulset"] .tmc-fname')).toBeFocused();

      // The feature names stay in place when the columns scroll sideways.
      const scroll = page.locator('.tmc-scroll');
      const name = page.locator('tr[data-feature="statefulset"] th.tmc-name');
      const x0 = (await name.boundingBox())!.x;
      await scroll.evaluate((el) => { el.scrollLeft = 400; });
      expect(Math.abs((await name.boundingBox())!.x - x0)).toBeLessThan(2);

      expect(await overflow(page)).toBeLessThanOrEqual(0);
      await page.screenshot({ path: `${SHOTS}/${label}-compare.png`, fullPage: false });
      expect(errors).toEqual([]);
    });

    test('a version page and the map lead to the comparison', async ({ page }) => {
      await open(page, '#/time-machine/v1.4');
      await page.locator('select.tm-compare-sel').selectOption('v1.30');
      await page.locator('a.tm-compare-go').click();
      await expect(page).toHaveURL(/compare\?v=v1\.4,v1\.30$/);
      await expect(page.locator('thead .tmc-vhead')).toHaveCount(2);
      // From a column to the version page and to the map slice.
      await expect(page.locator('th[data-version="v1.30"] a[href$="/time-machine/map?v=v1.30"]')).toHaveCount(1);
      await open(page, '#/time-machine/map?v=v1.16');
      await page.locator('a[data-compare]').click();
      await expect(page).toHaveURL(/compare\?v=v1\.16,v1\.37$/);
      // An unknown version in the address shows the latest one, not the first.
      await open(page, '#/time-machine/map?v=v9.9');
      await expect(page.locator('.tmm-ver-out')).toContainText('v1.37');
      await open(page, '#/time-machine/compare?v=v9.9,foo');
      await expect(page).toHaveURL(/compare\?v=v0\.2,v1\.37$/);
      await open(page, '#/time-machine/map?v=v1.16');
      await page.locator('a[data-compare]').click();
      await expect(page).toHaveURL(/compare\?v=v1\.16,v1\.37$/);
    });
  });
}
