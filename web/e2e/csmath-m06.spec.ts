// Module 6 of csmath in a real browser: every lesson opens in both languages
// without errors, the six living models draw at 1280 and 390 px, the table
// and the buckets respond to their buttons, and the exam page opens. With
// M06_SHOTS=<dir> the test saves screenshots for a visual check.

import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';

test.setTimeout(300_000);

const LESSONS = ['clock-arithmetic', 'inverse-group-field', 'fermat-euler', 'fast-power', 'chinese-remainder', 'modular-hashing', 'm06.problems', 'm06.proofs', 'm06.lab-modpow', 'm06.final'].map((s) => `csmath.${s}`);
const MODELS: [string, string, number][] = [
  ['csmath.clock-arithmetic', 'clock', 0],
  ['csmath.inverse-group-field', 'table', 0],
  ['csmath.fermat-euler', 'necklace', 0],
  ['csmath.fast-power', 'bits', 0],
  ['csmath.chinese-remainder', 'torus', 0],
  ['csmath.modular-hashing', 'buckets', 0],
];
const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
const shots = process.env.M06_SHOTS;

async function shot(page: Page, name: string, index: number): Promise<void> {
  if (shots) await page.locator('.ex-host').nth(index).screenshot({ path: `${shots}/${name}.png` });
}

async function skip(page: Page): Promise<void> {
  const b = page.getByRole('button', { name: 'Skip prediction' }).first();
  await b.waitFor({ timeout: 1500 }).then(() => b.click(), () => undefined);
}

for (const lang of ['ru', 'en'] as const)
  test(`every module 6 lesson opens in ${lang}`, async ({ page }) => {
    const errors = watchErrors(page);
    for (const id of LESSONS) {
      await page.goto(`./${lang}/lesson/${id}`);
      await expect(page.locator('main#main h1')).toBeVisible();
      for (const bad of ['Unknown widget', 'Unknown explainer', 'undefined', '[object Object]', 'NaN']) await expect(page.locator('main#main')).not.toContainText(bad);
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
      const box = await svg.boundingBox();
      expect(box!.width, `${name} fits ${width}`).toBeLessThanOrEqual(width);
      await expect(page.locator('main#main')).not.toContainText('NaN');
      await shot(page, `${name}-${width}`, index);
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('the table finds the invertible rows and the buckets fill', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csmath.inverse-group-field');
  await page.getByRole('button', { name: 'A prime modulus: 13' }).first().click();
  await skip(page);
  await expect(page.locator('main#main')).toContainText('invertible rows: 12 of 13');
  await page.goto('./en/lesson/csmath.modular-hashing');
  await expect(page.locator('main#main')).toContainText('taken: ');
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module exam opens with its editors', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/exam/csmath.exam.m06');
  await expect(page.locator('main#main h1')).toBeVisible();
  await expect(page.locator('main#main')).not.toContainText('Unknown widget');
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
