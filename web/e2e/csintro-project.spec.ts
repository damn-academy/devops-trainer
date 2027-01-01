// The final project of csintro (module 24) in a real browser: the five
// lessons open in both languages without errors and show the rubric; the
// look editor of the router reads the map file; the reference solution of
// the router reaches both goals at a desktop and a phone width without
// horizontal overflow, and the references of the other three projects reach
// all their goals on the desktop.

import { expect, test, type Locator, type Page } from '@playwright/test';
import { watchErrors } from './helpers';
import { readFileSync } from 'node:fs';

// The tasks module loads Python sources through Vite, so the spec reads the reference solutions from disk.
const ref = (name: string) => readFileSync(`src/blocks/csintro/m24/solutions/${name}_ref.py`, 'utf8');

test.setTimeout(600_000);

const LESSONS = ['project', 'project-router', 'project-archive', 'project-turing', 'project-search'];
const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);

async function setCode(page: Page, scope: Locator, src: string): Promise<void> {
  await scope.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(src);
}

async function passAll(page: Page, lesson: string, src: string, goals: number): Promise<void> {
  await page.goto(`./en/lesson/csintro.${lesson}`);
  const w = page.locator('#s-project');
  await w.scrollIntoViewIfNeeded();
  await setCode(page, w, src);
  await w.getByRole('button', { name: 'Check' }).click();
  await expect(w.locator('.code-verdict')).toHaveText('The solution passed the check.', { timeout: 300_000 });
  await expect(w.locator('.code-goal-list li.done')).toHaveCount(goals);
}

for (const lang of ['ru', 'en'] as const)
  test(`every final project lesson opens in ${lang}`, async ({ page }) => {
    const errors = watchErrors(page);
    for (const id of LESSONS) {
      await page.goto(`./${lang}/lesson/csintro.${id}`);
      await expect(page.locator('main#main h1')).toBeVisible();
      for (const bad of ['Unknown widget', 'undefined', 'NaN']) await expect(page.locator('main#main')).not.toContainText(bad);
      if (id !== 'project') await expect(page.locator('#s-rubric textarea:not([hidden])')).toBeVisible();
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

for (const size of [{ name: 'desktop', width: 1280, height: 900 }, { name: 'phone', width: 390, height: 844 }])
  test(`the router reads its map and the reference reaches both goals (${size.name})`, async ({ page }, info) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    const errors = watchErrors(page);
    await page.goto('./en/lesson/csintro.project-router');
    const look = page.locator('#s-look');
    await look.getByRole('button', { name: 'Run' }).click();
    await expect(look).toContainText('First line: 300 543', { timeout: 120_000 });
    await passAll(page, 'project-router', ref('router'), 2);
    await page.locator('#s-project').screenshot({ path: info.outputPath(`project-router-${size.name}.png`) });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('the references of the archiver, the Turing machine and the search reach every goal', async ({ page }) => {
  const errors = watchErrors(page);
  await passAll(page, 'project-archive', ref('archive'), 4);
  await passAll(page, 'project-turing', ref('turing'), 4);
  await passAll(page, 'project-search', ref('search'), 3);
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
