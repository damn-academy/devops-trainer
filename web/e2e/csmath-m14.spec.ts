// Module 14 of csmath in a real browser: every lesson opens in both
// languages without errors, the living models draw at 1280 and 390 px, the
// elimination model performs a step, and the exam page opens. With
// M14_SHOTS=<dir> the test saves screenshots for a visual check.

import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';

test.setTimeout(300_000);

const LESSONS = ['matrix-transform', 'matrix-multiply', 'gauss', 'inverse-rank', 'four-subspaces-lesson', 'determinants', 'm14.problems', 'm14.proofs', 'm14.lab-gauss', 'm14.final'].map((s) => `csmath.${s}`);
const MODELS: [string, string, number][] = [
  ['csmath.matrix-transform', 'grid', 0],
  ['csmath.matrix-multiply', 'grid-ab', 0],
  ['csmath.gauss', 'elimination', 0],
  ['csmath.inverse-rank', 'grid-flat', 0],
  ['csmath.four-subspaces-lesson', 'big-picture', 0],
  ['csmath.determinants', 'area', 0],
];
const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
const shots = process.env.M14_SHOTS;

async function shot(page: Page, name: string, index: number): Promise<void> {
  if (shots) await page.locator('.ex-host').nth(index).screenshot({ path: `${shots}/${name}.png` });
}

for (const lang of ['ru', 'en'] as const)
  test(`every module 14 lesson opens in ${lang}`, async ({ page }) => {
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

test('the elimination model takes a step for the learner', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csmath.gauss');
  await page.getByRole('button', { name: 'Next step for me' }).first().click();
  const skip = page.getByRole('button', { name: 'Skip prediction' }).first();
  await skip.waitFor({ timeout: 1500 }).then(() => skip.click(), () => undefined);
  await expect(page.locator('.ex-host').first()).toContainText('2:');
  await expect(page.locator('main#main')).not.toContainText('NaN');
  if (shots) await page.locator('.ex-host').first().screenshot({ path: `${shots}/elimination-step-1280.png` });
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module exam opens with its editor', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/exam/csmath.exam.m14');
  await expect(page.locator('main#main h1')).toBeVisible();
  await expect(page.locator('main#main')).not.toContainText('Unknown widget');
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
