// Module 4 of csmath in a real browser: every lesson opens in both languages
// without errors, the five living models draw at 1280 and 390 px, the robot
// and the 15 puzzle move, the loop tracer gets stuck in the broken mode, and
// the exam page opens. With M04_SHOTS=<dir> the test saves screenshots for a
// visual check.

import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';

test.setTimeout(300_000);

const LESSONS = ['induction-dominoes', 'strong-induction-coins', 'structural', 'automata-invariants', 'program-correctness', 'm04.proofs', 'm04.problems', 'm04.lab-invariant', 'm04.final'].map((s) => `csmath.${s}`);
const MODELS: [string, string, number][] = [
  ['csmath.induction-dominoes', 'dominoes', 0],
  ['csmath.induction-dominoes', 'tromino', 1],
  ['csmath.automata-invariants', 'robot', 0],
  ['csmath.automata-invariants', 'fifteen', 1],
  ['csmath.program-correctness', 'loop-trace', 0],
];
const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
const shots = process.env.M04_SHOTS;

async function shot(page: Page, name: string, index: number): Promise<void> {
  if (shots) await page.locator('.ex-host').nth(index).screenshot({ path: `${shots}/${name}.png` });
}

async function skip(page: Page): Promise<void> {
  const b = page.getByRole('button', { name: 'Skip prediction' }).first();
  await b.waitFor({ timeout: 1500 }).then(() => b.click(), () => undefined);
}

for (const lang of ['ru', 'en'] as const)
  test(`every module 4 lesson opens in ${lang}`, async ({ page }) => {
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
      // The model opens playing, so its drawing is redrawn under the test: measure whichever drawing is current.
      await expect.poll(async () => (await svg.boundingBox())?.width ?? Infinity, { message: `${name} fits ${width}` }).toBeLessThanOrEqual(width);
      await expect(page.locator('main#main')).not.toContainText('NaN');
      await shot(page, `${name}-${width}`, index);
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('the robot and the 15 puzzle move, and the tracer gets stuck when broken', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csmath.automata-invariants');
  await page.getByRole('button', { name: 'Up and right' }).first().click();
  await skip(page);
  await expect(page.locator('main#main')).toContainText('1 + 1 = 2, even');
  await page.getByRole('button', { name: 'Tile above: down' }).first().click();
  await skip(page);
  await expect(page.locator('main#main')).not.toContainText('NaN');

  await page.goto('./en/lesson/csmath.program-correctness');
  await page.getByText('A bug in the code: lo = mid instead of lo = mid + 1').first().click();
  await skip(page);
  const step = page.getByRole('button', { name: 'Step forward' });
  for (let i = 0; i < 8; i++) {
    await step.first().click({ timeout: 3000 }).catch(() => undefined);
    await skip(page);
  }
  await expect(page.locator('main#main')).toContainText('the loop never ends');
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module exam opens with its editors', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/exam/csmath.exam.m04');
  await expect(page.locator('main#main h1')).toBeVisible();
  await expect(page.locator('main#main')).not.toContainText('Unknown widget');
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
