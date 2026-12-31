// Module 11 of csintro «Структуры данных» in a real browser: every lesson
// opens in both languages without errors; the street, tree and heap scenes
// step, the pile-and-belt and the hash cabinet respond, at a desktop and a
// phone width without horizontal overflow; the lab passes its three goals
// with the reference solutions, and the module exam mounts its editors.

import { expect, test, type Locator, type Page } from '@playwright/test';
import { watchErrors } from './helpers';
import { LAB_DESK, LAB_TABLE, LAB_TREE } from '../src/blocks/csintro/m11/tasks';

test.setTimeout(400_000);

const LESSONS = ['adt', 'stack-queue', 'hash-table', 'bst', 'heap', 'm11.lab-warehouse-ds', 'm11.final'];
const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
const SIZES = [{ name: 'desktop', width: 1280, height: 900 }, { name: 'phone', width: 390, height: 844 }];

async function setCode(page: Page, scope: Locator, src: string): Promise<void> {
  await scope.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(src);
}

const MODELS: { lesson: string; sec: string; act: (s: Locator, page: Page) => Promise<void> }[] = [
  { lesson: 'adt', sec: 'street', act: async (s, page) => stepScene(s, page, 5) },
  { lesson: 'bst', sec: 'bst', act: async (s, page) => stepScene(s, page, 5) },
  { lesson: 'heap', sec: 'heap', act: async (s, page) => stepScene(s, page, 5) },
  { lesson: 'stack-queue', sec: 'stackbelt', act: async (s) => {
    for (let i = 0; i < 3; i++) await s.getByRole('button', { name: 'An item arrives' }).click();
    await s.getByRole('button', { name: 'A worker takes an item' }).click();
    await expect(s).toContainText('Taken from the pile');
  } },
  { lesson: 'hash-table', sec: 'hashcab', act: async (s) => {
    await s.getByRole('button', { name: 'Put 10 more in' }).click();
    await expect(s).toContainText('drawer');
  } },
];

async function stepScene(s: Locator, page: Page, n: number): Promise<void> {
  const svg = s.locator('svg.dx-svg').first();
  await expect(svg).toBeVisible();
  const before = await svg.innerHTML();
  for (let i = 0; i < n; i++) {
    await s.getByRole('button', { name: 'Step forward' }).first().click({ timeout: 3000 }).catch(() => undefined);
    const skip = page.getByRole('button', { name: 'Skip prediction' }).first();
    await skip.waitFor({ timeout: 800 }).then(() => skip.click(), () => undefined);
  }
  await expect.poll(async () => (await svg.innerHTML()) !== before).toBe(true);
}

for (const lang of ['ru', 'en'] as const)
  test(`every module 11 lesson opens in ${lang}`, async ({ page }) => {
    const errors = watchErrors(page);
    for (const id of LESSONS) {
      await page.goto(`./${lang}/lesson/csintro.${id}`);
      await expect(page.locator('main#main h1')).toBeVisible();
      for (const bad of ['Unknown widget', 'undefined', 'NaN']) await expect(page.locator('main#main')).not.toContainText(bad);
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

for (const size of SIZES)
  test(`the module 11 models respond (${size.name})`, async ({ page }, info) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    const errors = watchErrors(page);
    for (const m of MODELS) {
      await page.goto(`./en/lesson/csintro.${m.lesson}`);
      const s = page.locator(`#s-${m.sec}`);
      await s.scrollIntoViewIfNeeded();
      await m.act(s, page);
      await s.screenshot({ path: info.outputPath(`m11-${m.sec}-${size.name}.png`) });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, m.sec).toBeLessThanOrEqual(1);
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('the warehouse lab passes its three goals', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csintro.m11.lab-warehouse-ds');
  for (const [sec, t] of [['desk', LAB_DESK], ['table', LAB_TABLE], ['tree', LAB_TREE]] as const) {
    const w = page.locator(`#s-${sec}`);
    await setCode(page, w, t.pass![0]);
    await w.getByRole('button', { name: 'Check' }).click();
    await expect(w.locator('.code-verdict')).toHaveText('The solution passed the check.', { timeout: 180_000 });
    await expect(w.locator('.code-goal-list li.done')).toHaveCount(1);
  }
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module 11 exam mounts an editor for each drawn code task', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/exam/csintro.exam.m11');
  await page.getByRole('button', { name: 'Training' }).click();
  await expect(page.locator('.code .cm-content').first()).toBeVisible({ timeout: 60_000 });
  expect(await page.locator('.code').count()).toBeGreaterThanOrEqual(2);
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
