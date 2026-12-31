// Module 3 of csintro «Кодирование всего» in a real browser: every lesson
// opens in both languages without errors, and each of the seven living
// models draws and steps at a desktop width and at a phone width.

import { expect, test } from '@playwright/test';
import { watchErrors } from './helpers';

test.setTimeout(300_000);

const LESSONS = ['text-encoding', 'utf8', 'media-encoding', 'float', 'compression', 'error-correction', 'entropy', 'm03.lab-archive', 'm03.final'].map((s) => `csintro.${s}`);

const MODELS: { lesson: string; explainer: string; action?: string }[] = [
  { lesson: 'text-encoding', explainer: 'csintro.encoder' },
  { lesson: 'media-encoding', explainer: 'csintro.pixels' },
  { lesson: 'media-encoding', explainer: 'csintro.sampling' },
  { lesson: 'float', explainer: 'csintro.float32' },
  { lesson: 'compression', explainer: 'csintro.huffman', action: 'Join the two lightest' },
  { lesson: 'error-correction', explainer: 'csintro.channel' },
  { lesson: 'entropy', explainer: 'csintro.guess', action: 'Ask about the middle' },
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
      await page.goto(`./en/lesson/csintro.${m.lesson}`);
      const all = page.locator('svg.dx-svg');
      await expect(all.first()).toBeVisible();
      const idx = m.explainer === 'csintro.sampling' ? 1 : 0;
      const svg = all.nth(idx);
      await svg.scrollIntoViewIfNeeded();
      const box = svg.locator('xpath=ancestor::*[contains(@class,"dx")][1]');
      // Models driven by actions start with one frame and grow with each action.
      const name = m.action ?? 'Step forward';
      const step = box.getByRole('button', { name }).first();
      const fallback = page.getByRole('button', { name }).nth(m.action ? 0 : idx);
      const btn = (await step.count()) ? step : fallback;
      const before = await svg.innerHTML();
      await btn.click();
      const skip = page.getByRole('button', { name: 'Skip prediction' }).first();
      await skip.waitFor({ timeout: 1500 }).then(() => skip.click(), () => undefined);
      await expect.poll(async () => (await svg.innerHTML()) !== before).toBe(true);
      await svg.screenshot({ path: info.outputPath(`${m.explainer}-${size.name}.png`) });
      expect(errors.filter((e) => !ignorable(e))).toEqual([]);
    });

for (const size of [{ name: 'desktop', width: 1280, height: 900 }, { name: 'phone', width: 390, height: 844 }])
  test(`the noisy channel fixes one flipped bit and miscorrects two (${size.name})`, async ({ page }, info) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    const errors = watchErrors(page);
    await page.goto('./en/lesson/csintro.error-correction');
    const svg = page.locator('svg.dx-svg').first();
    await svg.scrollIntoViewIfNeeded();
    await page.getByRole('button', { name: 'Noise on bit d2' }).click();
    await expect(svg).toContainText('the error is found and fixed');
    await svg.screenshot({ path: info.outputPath(`channel-fixed-${size.name}.png`) });
    await page.getByRole('button', { name: 'Noise on bit d4' }).click();
    const skip = page.getByRole('button', { name: 'Skip prediction' }).first();
    await skip.waitFor({ timeout: 1500 }).then(() => skip.click(), () => undefined);
    await expect(svg).toContainText('the wrong bit was fixed');
    await svg.screenshot({ path: info.outputPath(`channel-two-${size.name}.png`) });
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });
