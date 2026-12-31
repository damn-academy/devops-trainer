// Module 9 of csintro «Цена алгоритма» in a real browser: every lesson
// opens in both languages without errors, the two living models draw and
// step at a desktop and a phone width, and the measuring panel under the
// editor of lesson 9.1 measures a function.

import { expect, test } from '@playwright/test';
import { watchErrors } from './helpers';

test.setTimeout(300_000);

const LESSONS = ['step-count', 'big-o', 'binary-search', 'benchmark', 'm09.lab-reconcile', 'm09.final'].map((s) => `csintro.${s}`);

const MODELS: { lesson: string; explainer: string }[] = [
  { lesson: 'big-o', explainer: 'csintro.runners' },
  { lesson: 'binary-search', explainer: 'csintro.shelf' },
];

const ignorable = (e: string) => /favicon|Failed to load resource|AudioContext/.test(e);
const SIZES = [{ name: 'desktop', width: 1280, height: 900 }, { name: 'phone', width: 390, height: 844 }];

for (const lang of ['ru', 'en'] as const)
  test(`every module 9 lesson opens in ${lang}`, async ({ page }) => {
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
      await svg.screenshot({ path: info.outputPath(`${m.explainer}-${size.name}-start.png`) });
      const before = await svg.innerHTML();
      await page.getByRole('button', { name: 'Step forward' }).first().click();
      const skip = page.getByRole('button', { name: 'Skip prediction' }).first();
      await skip.waitFor({ timeout: 1500 }).then(() => skip.click(), () => undefined);
      await expect.poll(async () => (await svg.innerHTML()) !== before).toBe(true);
      await svg.screenshot({ path: info.outputPath(`${m.explainer}-${size.name}.png`) });
      expect(errors.filter((e) => !ignorable(e))).toEqual([]);
    });

for (const size of SIZES)
  test(`the measuring panel measures a function (${size.name})`, async ({ page }, info) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    const errors = watchErrors(page);
    await page.goto('./en/lesson/csintro.step-count');
    const panel = page.locator('.m9-measure').first();
    await panel.scrollIntoViewIfNeeded();
    await panel.getByRole('button', { name: 'Measure' }).click();
    await expect(panel.locator('svg.m9-chart')).toBeVisible({ timeout: 120_000 });
    await panel.screenshot({ path: info.outputPath(`measure-${size.name}.png`) });
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });
