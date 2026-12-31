// Module 15 of csmath in a real browser: every lesson opens in both
// languages without errors, the living models draw at 1280 and 390 px, the
// springs model releases its line, the Gram–Schmidt model steps forward, and
// the exam page opens. With M15_SHOTS=<dir> the test saves screenshots for a
// visual check.

import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';

test.setTimeout(300_000);

const LESSONS = ['orthogonal-projection', 'least-squares-lesson', 'orthonormal-qr', 'regression-projection', 'm15.problems', 'm15.lab-lstsq', 'm15.final'].map((s) => `csmath.${s}`);
const MODELS: [string, string, number][] = [
  ['csmath.orthogonal-projection', 'shadow', 0],
  ['csmath.least-squares-lesson', 'springs', 0],
  ['csmath.orthonormal-qr', 'gram-schmidt', 0],
];
const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
const shots = process.env.M15_SHOTS;

async function shot(page: Page, name: string, index: number): Promise<void> {
  if (shots) await page.locator('.ex-host').nth(index).screenshot({ path: `${shots}/${name}.png` });
}

for (const lang of ['ru', 'en'] as const)
  test(`every module 15 lesson opens in ${lang}`, async ({ page }) => {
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

test('the springs model releases its line', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csmath.least-squares-lesson');
  await page.getByRole('button', { name: 'Release the line' }).first().click();
  const skip = page.getByRole('button', { name: 'Skip prediction' }).first();
  await skip.waitFor({ timeout: 1500 }).then(() => skip.click(), () => undefined);
  await expect(page.locator('.ex-host').first()).toContainText('Σr = 0');
  await expect(page.locator('main#main')).not.toContainText('NaN');
  if (shots) await page.locator('.ex-host').first().screenshot({ path: `${shots}/springs-released-1280.png` });
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the Gram–Schmidt model plays its run once when it comes into view', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csmath.orthonormal-qr');
  const host = page.locator('.ex-host').first();
  await host.scrollIntoViewIfNeeded();
  await expect(host).toContainText('Step 2 of 6', { timeout: 20000 });
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the Gram–Schmidt model steps to the subtraction', async ({ page }) => {
  // Reduced motion keeps the run from playing by itself, so the steps are the learner's.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csmath.orthonormal-qr');
  const host = page.locator('.ex-host').first();
  await host.scrollIntoViewIfNeeded();
  for (let i = 0; i < 2; i++) {
    await host.getByRole('button', { name: 'Step forward' }).click();
    const skip = page.getByRole('button', { name: 'Skip prediction' }).first();
    await skip.waitFor({ timeout: 1500 }).then(() => skip.click(), () => undefined);
  }
  await expect(host).toContainText('Step 3 of 6');
  await expect(host).toContainText('w₂');
  if (shots) await host.screenshot({ path: `${shots}/gram-schmidt-sub2-1280.png` });
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module exam opens with its editor', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/exam/csmath.exam.m15');
  await expect(page.locator('main#main h1')).toBeVisible();
  await expect(page.locator('main#main')).not.toContainText('Unknown widget');
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
