// Module 0 of csmath in a real browser: every lesson opens in both languages
// without errors, the six living models draw at 1280 and 390 px, the machine
// drops a ball, the slide rule steps, and the exam page opens. With
// M00_SHOTS=<dir> the test saves screenshots for a visual check.

import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';

test.setTimeout(300_000);

const LESSONS = ['numbers', 'powers', 'function-machine', 'lines-parabolas', 'exp-log', 'e-ln', 'sums-products', 'python-calculator', 'computer-numbers', 'unit-circle', 'm00.problems', 'm00.lab-growth', 'm00.final'].map((s) => `csmath.${s}`);
const MODELS: [string, string, number][] = [
  ['csmath.numbers', 'zoom-line', 0],
  ['csmath.function-machine', 'machine', 0],
  ['csmath.exp-log', 'doubling', 0],
  ['csmath.exp-log', 'slide-rule', 1],
  ['csmath.e-ln', 'interest', 0],
  ['csmath.e-ln', 'ln-machine', 1],
  ['csmath.computer-numbers', 'floats', 0],
  ['csmath.unit-circle', 'unit-circle', 0],
];
const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
const shots = process.env.M00_SHOTS;

async function shot(page: Page, name: string, index: number): Promise<void> {
  if (shots) await page.locator('.ex-host').nth(index).screenshot({ path: `${shots}/${name}.png` });
}

for (const lang of ['ru', 'en'] as const)
  test(`every module 0 lesson opens in ${lang}`, async ({ page }) => {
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
      const box = await svg.boundingBox();
      expect(box!.width, `${name} fits ${width}`).toBeLessThanOrEqual(width);
      await expect(page.locator('main#main')).not.toContainText('NaN');
      await expect(page.locator('main#main')).not.toContainText('Unknown explainer');
      await shot(page, `${name}-${width}`, index);
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('the machine drops a ball and the slide rule steps', async ({ page }) => {
  const errors = watchErrors(page);
  const skip = async () => {
    const b = page.getByRole('button', { name: 'Skip prediction' }).first();
    await b.waitFor({ timeout: 1500 }).then(() => b.click(), () => undefined);
  };
  await page.goto('./en/lesson/csmath.function-machine');
  await page.getByRole('button', { name: 'Drop the ball' }).first().click();
  await skip();
  await expect(page.locator('main#main')).toContainText('went through the box');

  await page.goto('./en/lesson/csmath.exp-log');
  const step = page.getByRole('button', { name: 'Step forward' });
  for (let i = 0; i < 2; i++) {
    await step.last().click({ timeout: 3000 }).catch(() => undefined);
    await skip();
  }
  await expect(page.locator('main#main')).toContainText('Multiplication turned into adding lengths');
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module exam opens with its editor', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/exam/csmath.exam.m00');
  await expect(page.locator('main#main h1')).toBeVisible();
  await expect(page.locator('main#main')).not.toContainText('Unknown widget');
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
