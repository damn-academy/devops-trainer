// Module 13 of csintro «Стратегии и трудные задачи» in a real browser: every
// lesson opens in both languages without errors; change, the knapsack table,
// the courier map, the colouring and the formula of a colouring respond, at
// a desktop and a phone width without horizontal overflow; the courier lab
// passes its three goals with the reference solutions, and the module exam
// mounts its editors.

import { expect, test, type Locator, type Page } from '@playwright/test';
import { watchErrors } from './helpers';
import { LAB_BRUTE, LAB_KNAP, LAB_ROUTE } from '../src/blocks/csintro/m13/tasks';

test.setTimeout(400_000);

const LESSONS = ['greedy', 'dynamic-programming', 'tsp', 'p-np', 'm13.lab-courier', 'm13.final'];
const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
const SIZES = [{ name: 'desktop', width: 1280, height: 900 }, { name: 'phone', width: 390, height: 844 }];

async function setCode(page: Page, scope: Locator, src: string): Promise<void> {
  await scope.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(src);
}

const MODELS: { lesson: string; sec: string; act: (s: Locator) => Promise<void> }[] = [
  { lesson: 'greedy', sec: 'change', act: async (s) => {
    await s.getByRole('button', { name: 'Add the coin 10' }).click();
    await s.getByRole('button', { name: 'Add the coin 5' }).click();
    for (let i = 0; i < 4; i++) await s.getByRole('button', { name: 'Greedy algorithm step' }).click();
    await expect(s).toContainText('made up the amount');
  } },
  { lesson: 'dynamic-programming', sec: 'knapsack', act: async (s) => {
    await s.getByRole('button', { name: 'Step', exact: true }).click();
    await s.getByRole('button', { name: 'Fill everything' }).click();
    await s.getByRole('button', { name: 'Show the load' }).click();
    await expect(s).toContainText('The best load');
    await expect(s).toContainText('value 12');
  } },
  { lesson: 'tsp', sec: 'courier', act: async (s) => {
    await s.getByRole('button', { name: 'Try every route' }).click();
    await expect(s).toContainText('checked all 20,160 routes', { timeout: 30_000 });
    await s.getByRole('button', { name: 'Nearest neighbour' }).click();
    await s.getByRole('button', { name: 'Untangle to the end' }).click();
    await expect(s).toContainText('2-opt steps');
    for (let i = 0; i < 4; i++) await s.getByRole('button', { name: 'Add an address' }).click();
    await s.getByRole('button', { name: 'Estimate the search time' }).click();
    await expect(s).toContainText('239,500,800');
  } },
  { lesson: 'p-np', sec: 'colouring', act: async (s) => {
    await s.getByRole('button', { name: 'Check the colouring' }).click();
    await expect(s).toContainText('The colouring is wrong');
    await s.locator('select').first().selectOption('find');
    await s.getByRole('button', { name: 'Let the program search' }).click();
    await expect(s).toContainText('The program coloured the districts');
  } },
  { lesson: 'p-np', sec: 'reduction-model', act: async (s) => {
    const sel = s.locator('select');
    for (const [i, v] of [[0, '0'], [1, '1'], [2, '2'], [3, '0']] as const) await sel.nth(i).selectOption(v);
    await expect(s).toContainText('True clauses: 31 of 31');
    await sel.nth(3).selectOption('1');
    await expect(s).toContainText('The formula is false');
  } },
];

for (const lang of ['ru', 'en'] as const)
  test(`every module 13 lesson opens in ${lang}`, async ({ page }) => {
    const errors = watchErrors(page);
    for (const id of LESSONS) {
      await page.goto(`./${lang}/lesson/csintro.${id}`);
      await expect(page.locator('main#main h1')).toBeVisible();
      for (const bad of ['Unknown widget', 'undefined', 'NaN']) await expect(page.locator('main#main')).not.toContainText(bad);
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

for (const size of SIZES)
  test(`the module 13 models respond (${size.name})`, async ({ page }, info) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    const errors = watchErrors(page);
    for (const m of MODELS) {
      await page.goto(`./en/lesson/csintro.${m.lesson}`);
      const s = page.locator(`#s-${m.sec}`);
      await s.scrollIntoViewIfNeeded();
      await m.act(s);
      await s.screenshot({ path: info.outputPath(`m13-${m.sec}-${size.name}.png`) });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, m.sec).toBeLessThanOrEqual(1);
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('the courier lab passes its three goals', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csintro.m13.lab-courier');
  for (const [sec, t] of [['brute', LAB_BRUTE], ['route', LAB_ROUTE], ['knapsack', LAB_KNAP]] as const) {
    const w = page.locator(`#s-${sec}`);
    await setCode(page, w, t.pass![0]);
    await w.getByRole('button', { name: 'Check' }).click();
    await expect(w.locator('.code-verdict')).toHaveText('The solution passed the check.', { timeout: 180_000 });
    await expect(w.locator('.code-goal-list li.done')).toHaveCount(1);
  }
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module 13 exam mounts an editor for each drawn code task', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/exam/csintro.exam.m13');
  await page.getByRole('button', { name: 'Training' }).click();
  await expect(page.locator('.code .cm-content').first()).toBeVisible({ timeout: 60_000 });
  expect(await page.locator('.code').count()).toBeGreaterThanOrEqual(2);
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
