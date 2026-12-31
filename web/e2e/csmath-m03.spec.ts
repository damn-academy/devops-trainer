// Module 3 of csmath «Множества, отношения и функции» in a real browser:
// every lesson opens in both languages without errors, each of the five
// living models draws and steps at a desktop width and at a phone width, and
// the Venn model computes a typed expression.

import { expect, test } from '@playwright/test';
import { watchErrors } from './helpers';

test.setTimeout(300_000);

const LESSONS = ['sets', 'relations', 'functions-kinds', 'inverse-composition', 'infinite-sets', 'russell-halting', 'm03.problems', 'm03.proofs', 'm03.final'].map((s) => `csmath.${s}`);

const MODELS: { lesson: string; explainer: string }[] = [
  { lesson: 'sets', explainer: 'venn' },
  { lesson: 'relations', explainer: 'relation' },
  { lesson: 'functions-kinds', explainer: 'arrows' },
  { lesson: 'infinite-sets', explainer: 'hotel' },
  { lesson: 'infinite-sets', explainer: 'diagonal' },
];

const ignorable = (e: string) => /favicon|Failed to load resource|AudioContext/.test(e);

for (const lang of ['ru', 'en'] as const)
  test(`every module 3 lesson opens in ${lang}`, async ({ page }) => {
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

for (const size of [{ name: 'desktop', width: 1280, height: 900 }, { name: 'phone', width: 390, height: 844 }])
  for (const m of MODELS)
    test(`the model ${m.explainer} draws and steps (${size.name})`, async ({ page }, info) => {
      await page.setViewportSize({ width: size.width, height: size.height });
      const errors = watchErrors(page);
      await page.goto(`./en/lesson/csmath.${m.lesson}`);
      const all = page.locator('svg.dx-svg');
      await expect(all.first()).toBeVisible();
      const idx = m.explainer === 'diagonal' ? 1 : 0;
      const svg = all.nth(idx);
      await svg.scrollIntoViewIfNeeded();
      const before = await svg.innerHTML();
      await page.getByRole('button', { name: 'Step forward' }).nth(idx).click();
      const skip = page.getByRole('button', { name: 'Skip prediction' }).first();
      await skip.waitFor({ timeout: 1500 }).then(() => skip.click(), () => undefined);
      await expect.poll(async () => (await svg.innerHTML()) !== before).toBe(true);
      await svg.screenshot({ path: info.outputPath(`${m.explainer}-${size.name}.png`) });
      expect(errors.filter((e) => !ignorable(e))).toEqual([]);
    });

test('the Venn model computes a typed expression and reports a mixed one', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csmath.sets');
  const svg = page.locator('svg.dx-svg').first();
  await svg.scrollIntoViewIfNeeded();
  const input = page.locator('.m3-ctl input').first();
  await input.fill("A' & B'");
  await page.getByRole('button', { name: 'Compute' }).click();
  const skip = page.getByRole('button', { name: 'Skip prediction' }).first();
  await skip.waitFor({ timeout: 1500 }).then(() => skip.click(), () => undefined);
  await expect(page.locator('main#main')).not.toContainText('undefined');
  await input.fill('A | B & C');
  await page.getByRole('button', { name: 'Compute' }).click();
  await expect.poll(async () => (await page.locator('main#main').innerText()).toLowerCase().includes('bracket')).toBe(true);
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

for (const size of [{ name: 'desktop', width: 1280, height: 900 }, { name: 'phone', width: 390, height: 844 }])
  for (const m of MODELS)
    test(`the model ${m.explainer} walks to its last frame (${size.name})`, async ({ page }, info) => {
      await page.setViewportSize({ width: size.width, height: size.height });
      const errors = watchErrors(page);
      await page.goto(`./en/lesson/csmath.${m.lesson}`);
      const idx = m.explainer === 'diagonal' ? 1 : 0;
      const svg = page.locator('svg.dx-svg').nth(idx);
      await svg.scrollIntoViewIfNeeded();
      const step = page.getByRole('button', { name: 'Step forward' }).nth(idx);
      for (let i = 0; i < 20 && (await step.isEnabled()); i++) {
        await step.click();
        const skip = page.getByRole('button', { name: 'Skip prediction' }).first();
        await skip.waitFor({ timeout: 300 }).then(() => skip.click(), () => undefined);
      }
      await expect(page.locator('main#main')).not.toContainText('undefined');
      await svg.screenshot({ path: info.outputPath(`${m.explainer}-end-${size.name}.png`) });
      expect(errors.filter((e) => !ignorable(e))).toEqual([]);
    });
