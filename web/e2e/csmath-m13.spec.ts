// Module 13 of csmath in a real browser: every lesson opens in both
// languages without errors, the six living models draw at 1280 and 390 px,
// the paint model sprays mixes, and the exam page opens. With
// M13_SHOTS=<dir> the test saves screenshots for a visual check.

import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';

test.setTimeout(300_000);

const LESSONS = ['vectors', 'span-basis', 'dot-product-lesson', 'similarity-norms', 'vector-spaces', 'm13.problems', 'm13.lab-vectors', 'm13.final'].map((s) => `csmath.${s}`);
const MODELS: [string, string, number][] = [
  ['csmath.vectors', 'arrow', 0],
  ['csmath.span-basis', 'paint', 0],
  ['csmath.span-basis', 'paint3', 1],
  ['csmath.dot-product-lesson', 'shadow', 0],
  ['csmath.similarity-norms', 'unit-balls', 0],
  ['csmath.vector-spaces', 'signals', 0],
];
const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
const shots = process.env.M13_SHOTS;

async function shot(page: Page, name: string, index: number): Promise<void> {
  if (shots) await page.locator('.ex-host').nth(index).screenshot({ path: `${shots}/${name}.png` });
}

for (const lang of ['ru', 'en'] as const)
  test(`every module 13 lesson opens in ${lang}`, async ({ page }) => {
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
      await shot(page, `${name}-${width}`, index);
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('the paint model sprays mixes', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csmath.span-basis');
  await page.getByRole('button', { name: 'Spray 60 more mixes' }).first().click();
  const skip = page.getByRole('button', { name: 'Skip prediction' }).first();
  await skip.waitFor({ timeout: 1500 }).then(() => skip.click(), () => undefined);
  await expect(page.locator('main#main')).toContainText('Mixes sprayed: 120');
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module exam opens with its editor', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/exam/csmath.exam.m13');
  await expect(page.locator('main#main h1')).toBeVisible();
  await expect(page.locator('main#main')).not.toContainText('Unknown widget');
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
