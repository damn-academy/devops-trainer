// Module 7 of csmath in a real browser: every lesson opens in both languages
// without errors, the five living models draw at 1280 and 390 px, the
// WebCrypto demo derives one secret for Alice and Bob and decrypts the
// message, and the module and part 2 exams open. With M07_SHOTS=<dir> the
// test saves screenshots for a visual check.

import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';

test.setTimeout(300_000);

const LESSONS = ['ciphers-otp', 'key-exchange', 'rsa-lesson', 'breaking-rsa', 'elliptic-curves', 'lattices-pq', 'm07.problems', 'm07.proofs', 'm07.lab-rsa', 'm07.final'].map((s) => `csmath.${s}`);
const MODELS: [string, string, number][] = [
  ['csmath.ciphers-otp', 'xor', 0],
  ['csmath.key-exchange', 'paint', 0],
  ['csmath.rsa-lesson', 'bench', 0],
  ['csmath.breaking-rsa', 'bench-attack', 0],
  ['csmath.elliptic-curves', 'ec', 0],
  ['csmath.lattices-pq', 'lattice', 0],
];
const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
const shots = process.env.M07_SHOTS;

async function shot(page: Page, name: string, index: number): Promise<void> {
  if (!shots) return;
  const host = page.locator('.ex-host').nth(index);
  await host.screenshot({ path: `${shots}/${name}.png` });
  // The last step too, skipping the prediction questions on the way.
  const fwd = page.getByRole('button', { name: 'Шаг вперёд' }).first();
  if (!(await fwd.count())) return;
  for (let i = 0; i < 10; i++) {
    const skip = page.getByRole('button', { name: 'Пропустить прогноз' }).first();
    if (await skip.isVisible().catch(() => false)) await skip.click();
    if (!(await fwd.isEnabled().catch(() => false))) break;
    await fwd.click();
  }
  await host.screenshot({ path: `${shots}/${name}-end.png` });
}

for (const lang of ['ru', 'en'] as const)
  test(`every module 7 lesson opens in ${lang}`, async ({ page }) => {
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

test('the WebCrypto demo derives one secret and decrypts the message', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csmath.elliptic-curves');
  const demo = page.locator('.m7-wc');
  await demo.scrollIntoViewIfNeeded();
  await demo.getByRole('button', { name: 'Create keys and encrypt' }).click();
  await expect(demo).toContainText('The secrets match');
  await expect(demo).toContainText('Hello, Bob!');
  if (shots) await demo.screenshot({ path: `${shots}/webcrypto.png` });
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module and part 2 exams open with their editors', async ({ page }) => {
  const errors = watchErrors(page);
  for (const id of ['csmath.exam.m07', 'csmath.exam.part2']) {
    await page.goto(`./en/exam/${id}`);
    await expect(page.locator('main#main h1')).toBeVisible();
    await expect(page.locator('main#main')).not.toContainText('Unknown widget');
  }
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
