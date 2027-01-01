// Module 5 of csmath in a real browser: every lesson opens in both languages
// without errors, the five living models draw at 1280 and 390 px, the jugs
// and the sieve respond to their buttons, and the exam page opens. With
// M05_SHOTS=<dir> the test saves screenshots for a visual check.

import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';

test.setTimeout(300_000);

const LESSONS = ['remainders', 'euclid', 'bezout-extended', 'unique-factorization', 'prime-distribution-lesson', 'm05.problems', 'm05.proofs', 'm05.lab-euclid', 'm05.final'].map((s) => `csmath.${s}`);
const MODELS: [string, string, number][] = [
  ['csmath.remainders', 'ribbon', 0],
  ['csmath.euclid', 'squares', 0],
  ['csmath.bezout-extended', 'jugs', 0],
  ['csmath.unique-factorization', 'sieve', 0],
  ['csmath.prime-distribution-lesson', 'prime-count', 0],
];
const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
const shots = process.env.M05_SHOTS;

async function shot(page: Page, name: string, index: number): Promise<void> {
  if (shots) await page.locator('.ex-host').nth(index).screenshot({ path: `${shots}/${name}.png` });
}

async function skip(page: Page): Promise<void> {
  const b = page.getByRole('button', { name: 'Skip prediction' }).first();
  await b.waitFor({ timeout: 1500 }).then(() => b.click(), () => undefined);
}

for (const lang of ['ru', 'en'] as const)
  test(`every module 5 lesson opens in ${lang}`, async ({ page }) => {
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
      // The model may be playing by itself and redrawing: the width is read again until a drawing is there.
      await expect.poll(async () => (await svg.boundingBox())?.width ?? Infinity, { message: `${name} fits ${width}` }).toBeLessThanOrEqual(width);
      await expect(page.locator('main#main')).not.toContainText('NaN');
      await shot(page, `${name}-${width}`, index);
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('the jugs pour and the sieve crosses out', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csmath.bezout-extended');
  // The model opens with B filled and poured into A (3 and 2 l); the guided moves leave 4 l in B.
  for (const move of ['Empty A', 'Pour B into A', 'Fill B', 'Pour B into A']) {
    await page.getByRole('button', { name: move, exact: true }).first().click();
    await skip(page);
  }
  await expect(page.locator('main#main')).toContainText('the jugs hold 3 and 4 l');
  await page.goto('./en/lesson/csmath.unique-factorization');
  await page.getByRole('button', { name: 'Go up to 20' }).first().click();
  await skip(page);
  await expect(page.locator('main#main')).toContainText('Primes processed: 8');
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module exam opens with its editors', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/exam/csmath.exam.m05');
  await expect(page.locator('main#main h1')).toBeVisible();
  await expect(page.locator('main#main')).not.toContainText('Unknown widget');
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
