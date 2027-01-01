// Module 16 of csintro «Лямбда-исчисление» in a real browser: every lesson
// opens in both languages without errors; the reducers step at a desktop
// and a phone width (screenshots with M16_SHOTS=<dir>); the lab passes all
// three goals with the reference definitions and the reference factorial;
// the module exam mounts the reducers and the code editor.

import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';
import { LAB_MULT, LAB_PRED } from '../src/blocks/csintro/m16/defs';
import { LAB_ZFACT } from '../src/blocks/csintro/m16/tasks';

test.setTimeout(300_000);

const LESSONS = ['lambda-intro', 'beta-reduction', 'church-encoding', 'fixed-point', 'm16.lab-church', 'm16.final'].map((s) => `csintro.${s}`);
const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
const SIZES = [{ name: 'desktop', width: 1280, height: 900 }, { name: 'phone', width: 390, height: 844 }];
const shots = process.env.M16_SHOTS;

async function shot(target: ReturnType<Page['locator']>, name: string): Promise<void> {
  if (shots) await target.screenshot({ path: `${shots}/${name}.png` });
}

async function setCode(page: Page, scope: ReturnType<Page['locator']>, src: string): Promise<void> {
  await scope.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(src);
}

for (const lang of ['ru', 'en'] as const)
  test(`every module 16 lesson opens in ${lang}`, async ({ page }) => {
    const errors = watchErrors(page);
    for (const id of LESSONS) {
      await page.goto(`./${lang}/lesson/${id}`);
      await expect(page.locator('main#main h1')).toBeVisible();
      await expect(page.locator('main#main')).not.toContainText('Unknown widget');
      await expect(page.locator('main#main')).not.toContainText('undefined');
      await expect(page.locator('main#main')).not.toContainText('NaN');
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

// The tree of lesson 16.1 holds a term without a redex: it is only looked at.
const REDUCERS: [string, string, number][] = [
  ['lambda-intro', 'tree', 0],
  ['beta-reduction', 'reducer', 1],
  ['beta-reduction', 'orders', 2],
  ['church-encoding', 'arith', 2],
  ['fixed-point', 'unfold', 3],
];

for (const size of SIZES)
  test(`the reducers step and fit (${size.name})`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    const errors = watchErrors(page);
    for (const [lesson, sec, steps] of REDUCERS) {
      await page.goto(`./en/lesson/csintro.${lesson}`);
      const w = page.locator(`#s-${sec}`);
      await w.scrollIntoViewIfNeeded();
      const line = w.locator('.lm-line');
      await expect(line).toBeVisible();
      await expect(w.locator('.lm-tree')).toBeVisible();
      const before = await line.innerText();
      for (let i = 0; i < steps; i++) await w.getByRole('button', { name: 'Step', exact: true }).click();
      if (steps) await expect.poll(async () => line.innerText()).not.toBe(before);
      await shot(w, `m16-${sec}-${size.name}`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, sec).toBeLessThanOrEqual(1);
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('K I Ω: normal order reaches I, applicative order loops', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csintro.beta-reduction');
  const w = page.locator('#s-orders');
  await w.getByRole('button', { name: 'To normal form' }).click();
  await expect(w).toContainText('reduces to itself forever', { timeout: 30_000 });
  await w.getByRole('button', { name: 'Reset' }).click();
  await w.getByLabel('normal order').check();
  await w.getByRole('button', { name: 'To normal form' }).click();
  await expect(w).toContainText('The term is in normal form', { timeout: 30_000 });
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the lab passes all three goals', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csintro.m16.lab-church');
  for (const [sec, set] of [['mult', LAB_MULT], ['pred', LAB_PRED]] as const) {
    const w = page.locator(`#s-${sec}`);
    await w.locator('textarea.lm-defs').fill(set.pass[0]);
    await w.getByRole('button', { name: 'Check', exact: true }).click();
    await expect(w.locator('.lm-verdict')).toHaveClass(/ok/, { timeout: 60_000 });
    await expect(w.locator('.lm-goals li.done')).toHaveCount(1);
  }
  const z = page.locator('#s-zfact');
  await setCode(page, z, LAB_ZFACT.pass![0]);
  await z.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(z.locator('.code-verdict')).toHaveText('The solution passed the check.', { timeout: 180_000 });
  await expect(z.locator('.code-goal-list li.done')).toHaveCount(1);
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module 16 exam mounts the reducers and the code editor', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/exam/csintro.exam.m16');
  await page.getByRole('button', { name: 'Training' }).click();
  await expect(page.locator('textarea.lm-defs').first()).toBeAttached({ timeout: 60_000 });
  await expect(page.locator('.code .cm-content').first()).toBeVisible({ timeout: 60_000 });
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
