// The built lessons of module 16 of csmath in a real browser: every lesson
// opens in both languages without errors, the five living models draw at
// 1280 and 390 px with a guided first touch, the eigen model plays by itself
// and its turn button leaves no brown arrows, and the compression model adds
// a term. With M16_SHOTS=<dir> the test saves screenshots for a visual check.

import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';

test.setTimeout(300_000);

const LESSONS = ['eigen', 'symmetric-spectral', 'positive-definite-lesson', 'svd-lesson', 'conditioning'].map((s) => `csmath.${s}`);
const MODELS: [string, string, number][] = [
  ['csmath.eigen', 'eigen-grid', 0],
  ['csmath.symmetric-spectral', 'eigen-sym', 0],
  ['csmath.positive-definite-lesson', 'bowl', 0],
  ['csmath.svd-lesson', 'ellipse', 0],
  ['csmath.svd-lesson', 'compress', 1],
  ['csmath.conditioning', 'near-parallel', 0],
];
const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
const shots = process.env.M16_SHOTS;

async function shot(page: Page, name: string, index: number): Promise<void> {
  if (shots) await page.locator('.ex-host').nth(index).screenshot({ path: `${shots}/${name}.png` });
}
async function skipAsk(page: Page): Promise<void> {
  const skip = page.getByRole('button', { name: 'Skip prediction' }).first();
  await skip.waitFor({ timeout: 1500 }).then(() => skip.click(), () => undefined);
}

for (const lang of ['ru', 'en'] as const)
  test(`every built module 16 lesson opens in ${lang}`, async ({ page }) => {
    const errors = watchErrors(page);
    for (const id of LESSONS) {
      await page.goto(`./${lang}/lesson/${id}`);
      await expect(page.locator('main#main h1')).toBeVisible();
      await expect(page.locator('main#main')).not.toContainText('Unknown widget');
      await expect(page.locator('main#main')).not.toContainText('undefined');
      await expect(page.locator('main#main')).not.toContainText('[object Object]');
      await expect(page.locator('main#main')).not.toContainText('NaN');
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

for (const width of [1280, 390])
  test(`the living models draw at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors = watchErrors(page);
    for (const [lesson, name, index] of MODELS) {
      await page.goto(`./ru/lesson/${lesson}`);
      const host = page.locator('.ex-host').nth(index);
      await host.scrollIntoViewIfNeeded();
      const svg = host.locator('svg').first();
      await expect(svg).toBeVisible();
      // Rule of 31.12.2026: the first touch is guided by a «press here» mark on one control.
      await expect(host.locator('.dx-touch-label'), `${name} guides the first touch`).toHaveCount(1);
      const box = await svg.boundingBox();
      expect(box!.width, `${name} fits ${width}`).toBeLessThanOrEqual(width);
      await expect(page.locator('main#main')).not.toContainText('NaN');
      await expect(page.locator('main#main')).not.toContainText('Unknown explainer');
      await page.waitForTimeout(400);
      await shot(page, `${name}-${width}`, index);
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('the eigen model plays by itself and the turn leaves no eigen direction', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csmath.eigen');
  const host = page.locator('.ex-host').first();
  await host.scrollIntoViewIfNeeded();
  await expect(host).toContainText('Step 2 of 4', { timeout: 20000 });
  await host.getByRole('button', { name: 'Make A a turn by 90°' }).click();
  await skipAsk(page);
  await expect(host).toContainText('no real λ');
  if (shots) await host.screenshot({ path: `${shots}/eigen-turn-1280.png` });
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the compression model adds a term', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csmath.svd-lesson');
  const host = page.locator('.ex-host').nth(1);
  await host.scrollIntoViewIfNeeded();
  await host.getByRole('button', { name: 'Add one term' }).click();
  await skipAsk(page);
  await expect(host).toContainText('rank 9: 1161 of 4096 numbers');
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
