// Helpers of the module 20–22 specs of csintro: errors to ignore, the two
// widths, screenshots into a folder named by CSINTRO_SHOTS, code input, the
// prediction bar of the scenes, overflow, and opening folded sections.

import { expect, type Locator, type Page } from '@playwright/test';

export const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
export const SIZES = [{ name: 'desktop', width: 1280, height: 900 }, { name: 'phone', width: 390, height: 844 }];
const shots = process.env.CSINTRO_SHOTS;

export async function shot(target: Locator, name: string): Promise<void> {
  if (shots) await target.screenshot({ path: `${shots}/${name}.png` });
}

export async function setCode(page: Page, scope: Locator, src: string): Promise<void> {
  await scope.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(src);
}

export const skipAsk = async (page: Page) => {
  const b = page.getByRole('button', { name: 'Skip prediction' }).first();
  await b.waitFor({ timeout: 1000 }).then(() => b.click(), () => undefined);
};

export const noOverflow = async (page: Page, what: string) => {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, what).toBeLessThanOrEqual(1);
};

export const openDetails = (page: Page) => page.evaluate(() => document.querySelectorAll('details').forEach((d) => { (d as HTMLDetailsElement).open = true; }));

export async function lessonsOpen(page: Page, lang: 'ru' | 'en', ids: string[]): Promise<void> {
  for (const id of ids) {
    await page.goto(`./${lang}/lesson/${id}`);
    await expect(page.locator('main#main h1')).toBeVisible();
    await expect(page.locator('main#main')).not.toContainText('Unknown widget');
    await expect(page.locator('main#main')).not.toContainText('undefined');
    await expect(page.locator('main#main')).not.toContainText('NaN');
  }
}

/** A scene opens already drawn, steps forward and changes its picture. */
export async function stepScene(page: Page, lesson: string, sec: string, steps: number, shotName: string): Promise<void> {
  await page.goto(`./en/lesson/${lesson}`);
  await expect(page.locator('main#main h1')).toBeVisible();
  await openDetails(page);
  const w = page.locator(`#s-${sec}`);
  await w.scrollIntoViewIfNeeded();
  const svg = w.locator('svg.dx-svg');
  await expect(svg).toBeVisible();
  expect((await svg.locator('rect, text').count()), `${sec} frame 0`).toBeGreaterThan(3);
  const before = await svg.innerHTML();
  for (let i = 0; i < steps; i++) {
    await skipAsk(page);
    await w.getByRole('button', { name: 'Step forward' }).click({ timeout: 10_000 });
  }
  await expect.poll(async () => (await svg.innerHTML()) !== before).toBe(true);
  await shot(svg, shotName);
  await noOverflow(page, sec);
}

export async function passCode(page: Page, lesson: string, sec: string, src: string): Promise<void> {
  await page.goto(`./en/lesson/${lesson}`);
  const w = page.locator(`#s-${sec}`);
  await w.scrollIntoViewIfNeeded();
  await setCode(page, w, src);
  await w.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(w.locator('.code-verdict')).toHaveText('The solution passed the check.', { timeout: 240_000 });
}
