import { expect, test, type Page } from '@playwright/test';
import { runInTerminal, watchErrors } from './helpers';

// The lesson terminal grows with a large window, its handle resizes it and
// the height survives a reload; a phone keeps the old box (engine/terminal/resize.ts).
// A chunk that never arrives ends in the network notice (app/network-notice.ts).

const SHOTS = process.env.SHOTS_DIR;

/** The window as the learner sees it, with the bottom of the terminal at the bottom of the window. */
async function shot(page: Page, lab: ReturnType<Page['locator']>, name: string) {
  await lab.locator('.lab-term-box').evaluate((el) => el.scrollIntoView({ block: 'end' }));
  await page.screenshot({ path: `${SHOTS}/${name}` });
}

async function flowLab(page: Page) {
  await page.goto('/#/lesson/methodology.bottleneck');
  const lab = page.locator('.lab').filter({ hasText: 'flow next 4' }).first();
  await lab.scrollIntoViewIfNeeded();
  await expect(lab.locator('.xterm')).toBeVisible({ timeout: 30_000 });
  return lab;
}

test('the terminal takes half of a large window and keeps the dragged height', async ({ page }) => {
  await page.setViewportSize({ width: 2585, height: 1429 });
  const errors = watchErrors(page);
  const lab = await flowLab(page);
  const box = lab.locator('.lab-term-box');
  expect(Math.round((await box.boundingBox())!.height)).toBe(786);
  await runInTerminal(page, lab, 'flow next 4');
  await runInTerminal(page, lab, 'flow status');
  await expect(lab.locator('.xterm-rows')).toContainText('capacity today');
  if (SHOTS) await shot(page, lab, 'terminal-desktop-2585x1429.png');

  const handle = lab.locator('.term-resize');
  await expect(handle).toHaveAttribute('role', 'separator');
  await handle.focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(handle).toHaveAttribute('aria-valuenow', '866');
  await handle.scrollIntoViewIfNeeded();
  const hb = (await handle.boundingBox())!;
  await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
  await page.mouse.down();
  await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2 - 266, { steps: 5 });
  await page.mouse.up();
  await expect(handle).toHaveAttribute('aria-valuenow', '600');
  await page.reload();
  const again = await flowLab(page);
  expect(Math.round((await again.locator('.lab-term-box').boundingBox())!.height)).toBe(600);
  expect(errors).toEqual([]);
});

test('a phone keeps the old terminal box without the handle', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const lab = await flowLab(page);
  await expect(lab.locator('.term-resize')).toBeHidden();
  const h = (await lab.locator('.lab-term-box').boundingBox())!.height;
  expect(h).toBeGreaterThanOrEqual(260);
  expect(h).toBeLessThan(330);
  await runInTerminal(page, lab, 'flow next 4');
  await runInTerminal(page, lab, 'flow status');
  if (SHOTS) await shot(page, lab, 'terminal-phone-390x844.png');
});

test('a chunk that never arrives ends in the network notice without the mirror hint off the main host', async ({ page }) => {
  await page.route('**/src/engine/ai/context.ts*', (r) => r.abort('connectionreset'));
  await page.goto('/#/lesson/methodology.bottleneck');
  const notice = page.locator('.net-notice');
  await expect(notice).toBeVisible({ timeout: 30_000 });
  await expect(notice).toContainText(/network|сет/i);
  await expect(notice).not.toContainText('damn-academy.ru');
  if (SHOTS) await notice.screenshot({ path: `${SHOTS}/network-notice.png` });
});
