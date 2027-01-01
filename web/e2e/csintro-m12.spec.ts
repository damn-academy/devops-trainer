// Module 12 of csintro «Графы и поиск» in a real browser: every lesson opens
// in both languages without errors; the bridges of Königsberg and the five
// search models respond, at a desktop and a phone width without horizontal
// overflow; the panel under the BFS editor replays the learner's own search;
// the tram lab passes its four goals with the reference solutions, and the
// module exam mounts its editors.

import { expect, test, type Locator, type Page } from '@playwright/test';
import { watchErrors } from './helpers';
import { BFS, LAB_BFS, LAB_DIJKSTRA, LAB_PICKER, LAB_SPLIT } from '../src/blocks/csintro/m12/tasks';

test.setTimeout(500_000);

const LESSONS = ['graphs', 'bfs', 'dfs', 'dijkstra', 'a-star', 'm12.lab-tram', 'm12.final'];
const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
const SIZES = [{ name: 'desktop', width: 1280, height: 900 }, { name: 'phone', width: 390, height: 844 }];

async function setCode(page: Page, scope: Locator, src: string): Promise<void> {
  await scope.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(src);
}

async function runSearch(s: Locator): Promise<void> {
  for (let i = 0; i < 3; i++) await s.getByRole('button', { name: 'Step', exact: true }).first().click();
  await s.getByRole('button', { name: 'Play' }).first().click();
  await expect(s).toContainText('The goal is found', { timeout: 60_000 });
}

const MODELS: { lesson: string; sec: string; act: (s: Locator) => Promise<void> }[] = [
  { lesson: 'graphs', sec: 'bridges', act: async (s) => {
    await s.getByRole('button', { name: /^Start: / }).first().click();
    await s.getByRole('button', { name: /^Bridge a/ }).click();
    await expect(s).toContainText('Bridges crossed: 1');
  } },
  { lesson: 'bfs', sec: 'search', act: runSearch },
  { lesson: 'dfs', sec: 'maze', act: runSearch },
  { lesson: 'dfs', sec: 'split', act: runSearch },
  { lesson: 'dijkstra', sec: 'search', act: runSearch },
  { lesson: 'a-star', sec: 'grid', act: runSearch },
  { lesson: 'a-star', sec: 'tram', act: runSearch },
];

for (const lang of ['ru', 'en'] as const)
  test(`every module 12 lesson opens in ${lang}`, async ({ page }) => {
    const errors = watchErrors(page);
    for (const id of LESSONS) {
      await page.goto(`./${lang}/lesson/csintro.${id}`);
      await expect(page.locator('main#main h1')).toBeVisible();
      for (const bad of ['Unknown widget', 'undefined', 'NaN']) await expect(page.locator('main#main')).not.toContainText(bad);
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

for (const size of SIZES)
  test(`the module 12 models respond (${size.name})`, async ({ page }, info) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    const errors = watchErrors(page);
    for (const m of MODELS) {
      await page.goto(`./en/lesson/csintro.${m.lesson}`);
      const s = page.locator(`#s-${m.sec}`);
      await s.scrollIntoViewIfNeeded();
      await m.act(s);
      await s.screenshot({ path: info.outputPath(`m12-${m.lesson}-${m.sec}-${size.name}.png`) });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, m.sec).toBeLessThanOrEqual(1);
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('the panel under the BFS editor replays the learner’s own search', async ({ page }, info) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csintro.bfs');
  const w = page.locator('#s-bfs-task');
  await setCode(page, w, BFS.pass![0]);
  await w.getByRole('button', { name: 'My algorithm' }).click();
  await expect(w).toContainText('Your function', { timeout: 120_000 });
  await w.getByRole('button', { name: 'Play' }).first().click();
  await expect(w).toContainText('The function returned', { timeout: 60_000 });
  // No error happened, so neither the error box nor the trace box takes room under the output.
  await expect(w.locator('.code-error')).toBeHidden();
  await expect(w.locator('.code-trace')).toBeHidden();
  await w.screenshot({ path: info.outputPath('m12-bfs-panel.png') });
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the tram lab passes its four goals', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csintro.m12.lab-tram');
  for (const [sec, t] of [['bfs', LAB_BFS], ['dijkstra', LAB_DIJKSTRA], ['split', LAB_SPLIT], ['picker', LAB_PICKER]] as const) {
    const w = page.locator(`#s-${sec}`);
    await setCode(page, w, t.pass![0]);
    await w.getByRole('button', { name: 'Check' }).click();
    await expect(w.locator('.code-verdict')).toHaveText('The solution passed the check.', { timeout: 180_000 });
    await expect(w.locator('.code-goal-list li.done')).toHaveCount(1);
  }
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module 12 exam mounts an editor for each drawn code task', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/exam/csintro.exam.m12');
  await page.getByRole('button', { name: 'Training' }).click();
  await expect(page.locator('.code .cm-content').first()).toBeVisible({ timeout: 60_000 });
  expect(await page.locator('.code').count()).toBeGreaterThanOrEqual(2);
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
