// Module 10 of csintro «Сортировка» in a real browser: every lesson opens in
// both languages without errors; the three scenes draw and step, the race
// runs to the finish and the hand sort counts weighings, at a desktop and a
// phone width; the race panel under the editor of lesson 10.1 releases the
// learner's insertion sort onto a lane.

import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';

test.setTimeout(300_000);

const LESSONS = ['simple-sorts', 'merge-sort', 'quicksort', 'sort-limits', 'm10.lab-sorting', 'm10.final'].map((s) => `csintro.${s}`);

const MODELS: { lesson: string; explainer: string; steps: number }[] = [
  { lesson: 'merge-sort', explainer: 'csintro.mergetree', steps: 6 },
  { lesson: 'quicksort', explainer: 'csintro.pivot', steps: 3 },
  { lesson: 'sort-limits', explainer: 'csintro.decision', steps: 4 },
];

const ignorable = (e: string) => /favicon|Failed to load resource|AudioContext/.test(e);
const SIZES = [{ name: 'desktop', width: 1280, height: 900 }, { name: 'phone', width: 390, height: 844 }];

async function setCode(page: Page, scope: ReturnType<Page['locator']>, src: string): Promise<void> {
  await scope.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(src);
}

for (const lang of ['ru', 'en'] as const)
  test(`every module 10 lesson opens in ${lang}`, async ({ page }) => {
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

for (const size of SIZES)
  for (const m of MODELS)
    test(`the model ${m.explainer} draws and steps (${size.name})`, async ({ page }, info) => {
      await page.setViewportSize({ width: size.width, height: size.height });
      const errors = watchErrors(page);
      await page.goto(`./en/lesson/csintro.${m.lesson}`);
      const svg = page.locator('svg.dx-svg').first();
      await expect(svg).toBeVisible();
      await svg.scrollIntoViewIfNeeded();
      const before = await svg.innerHTML();
      for (let i = 0; i < m.steps; i++) {
        await page.getByRole('button', { name: 'Step forward' }).first().click();
        const skip = page.getByRole('button', { name: 'Skip prediction' }).first();
        await skip.waitFor({ timeout: 1000 }).then(() => skip.click(), () => undefined);
      }
      await expect.poll(async () => (await svg.innerHTML()) !== before).toBe(true);
      await svg.screenshot({ path: info.outputPath(`${m.explainer}-${size.name}.png`) });
      expect(errors.filter((e) => !ignorable(e))).toEqual([]);
    });

for (const size of SIZES)
  test(`the race runs to the finish and explains the result (${size.name})`, async ({ page }, info) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    const errors = watchErrors(page);
    await page.goto('./en/lesson/csintro.simple-sorts');
    const r = page.locator('.m10-race').first();
    await r.scrollIntoViewIfNeeded();
    await r.screenshot({ path: info.outputPath(`race-${size.name}-start.png`) });
    await r.getByRole('button', { name: 'Start' }).click();
    await expect(r.locator('.m10-status')).toContainText('First answer the question');
    await r.locator('fieldset.m10-ask input[type=radio]').nth(1).check();
    await r.locator('label.m10-knob', { hasText: 'Speed' }).locator('select').selectOption('max');
    await r.getByRole('button', { name: 'Start' }).click();
    await expect(r.locator('.m10-status')).toContainText('finished first', { timeout: 30_000 });
    await expect(r.locator('.m10-status')).toContainText('Your forecast came true');
    await r.screenshot({ path: info.outputPath(`race-${size.name}-finish.png`) });
    await r.locator('label.m10-knob', { hasText: 'How many elements' }).locator('select').selectOption('2000');
    await r.getByRole('button', { name: 'Step' }).click();
    await r.screenshot({ path: info.outputPath(`race-${size.name}-dots.png`) });
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

for (const size of SIZES)
  test(`the hand sort counts weighings (${size.name})`, async ({ page }, info) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    const errors = watchErrors(page);
    await page.goto('./en/lesson/csintro.simple-sorts');
    const hs = page.locator('.m10-hand').first();
    await hs.scrollIntoViewIfNeeded();
    await hs.locator('button.m10-box').nth(0).click();
    await hs.locator('button.m10-box').nth(1).click();
    await hs.getByRole('button', { name: 'Weigh' }).click();
    await expect(hs).toContainText('Weighings: 1');
    await expect(hs).toContainText('is heavier than box');
    await hs.screenshot({ path: info.outputPath(`handsort-${size.name}.png`) });
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('the race panel releases the learner’s insertion sort onto a lane', async ({ page }, info) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csintro.simple-sorts');
  const w = page.locator('.code').filter({ has: page.locator('.code-title', { hasText: 'Insertion sort' }) });
  await expect(w.locator('.cm-content')).toBeVisible();
  await setCode(page, w, 'def insertion_sort(xs):\n    for i in range(1, len(xs)):\n        x = xs[i]\n        j = i - 1\n        while j >= 0 and x < xs[j]:\n            xs[j + 1] = xs[j]\n            j = j - 1\n        xs[j + 1] = x\n');
  const r = w.locator('.m10-race');
  await r.scrollIntoViewIfNeeded();
  await r.getByRole('button', { name: 'Release my sort' }).click();
  await expect(r.locator('.m10-lane-head', { hasText: 'my sort' })).toBeVisible({ timeout: 120_000 });
  await r.locator('fieldset.m10-ask input[type=radio]').last().check();
  await r.locator('label.m10-knob', { hasText: 'Speed' }).locator('select').selectOption('max');
  await r.getByRole('button', { name: 'Start' }).click();
  await expect(r.locator('.m10-status')).toContainText('finished first', { timeout: 30_000 });
  await r.screenshot({ path: info.outputPath('race-mine.png') });
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
