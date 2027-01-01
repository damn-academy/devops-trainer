// Module 17 of csintro «Как устроен компьютер» in a real browser: every
// lesson opens in both languages without errors; the guided tours of the toy
// computer advance with Next and the warehouse scene steps, at a desktop and
// a phone width without horizontal overflow; the machine tasks pass with the
// reference programs, the cache code task with its reference solution, and
// the module exam mounts its machine and code editors.

import { expect, test, type Locator, type Page } from '@playwright/test';
import { watchErrors } from './helpers';
import { SUM_N, TRIPLE } from '../src/blocks/csintro/m17/machine';
import { COUNT_HITS } from '../src/blocks/csintro/m17/tasks';

test.setTimeout(400_000);

const LESSONS = ['stored-program', 'fetch-execute', 'python-to-machine', 'memory-hierarchy', 'm17.final'];
const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
const SIZES = [{ name: 'desktop', width: 1280, height: 900 }, { name: 'phone', width: 390, height: 844 }];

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

async function tour(s: Locator, n: number): Promise<void> {
  const say = s.locator('.mt-say');
  await expect(say).not.toBeEmpty();
  const first = await say.innerText();
  for (let i = 0; i < n; i++) await s.getByRole('button', { name: 'Next' }).click();
  await expect.poll(() => say.innerText()).not.toBe(first);
  await expect(s.locator('.mc-caption').first()).not.toBeEmpty();
}

const MODELS: { lesson: string; sec: string; act: (s: Locator, page: Page) => Promise<void> }[] = [
  { lesson: 'stored-program', sec: 'price', act: (s) => tour(s, 3) },
  { lesson: 'fetch-execute', sec: 'sum', act: (s) => tour(s, 4) },
  { lesson: 'memory-hierarchy', sec: 'shelf', act: (s, page) => stepScene(s, page, 5) },
];

async function setCode(page: Page, scope: Locator, src: string): Promise<void> {
  await scope.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(src);
}

for (const lang of ['ru', 'en'] as const)
  test(`every module 17 lesson opens in ${lang}`, async ({ page }) => {
    const errors = watchErrors(page);
    for (const id of LESSONS) {
      await page.goto(`./${lang}/lesson/csintro.${id}`);
      await expect(page.locator('main#main h1')).toBeVisible();
      for (const bad of ['Unknown widget', 'undefined', 'NaN']) await expect(page.locator('main#main')).not.toContainText(bad);
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

for (const size of SIZES)
  test(`the module 17 models respond (${size.name})`, async ({ page }, info) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    const errors = watchErrors(page);
    for (const m of MODELS) {
      await page.goto(`./en/lesson/csintro.${m.lesson}`);
      const s = page.locator(`#s-${m.sec}`);
      await s.scrollIntoViewIfNeeded();
      await m.act(s, page);
      await s.screenshot({ path: info.outputPath(`m17-${m.sec}-${size.name}.png`) });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, m.sec).toBeLessThanOrEqual(1);
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('the machine tasks pass with the reference programs', async ({ page }) => {
  const errors = watchErrors(page);
  for (const [lesson, sec, set] of [['fetch-execute', 'sum-n', SUM_N], ['python-to-machine', 'triple', TRIPLE]] as const) {
    await page.goto(`./en/lesson/csintro.${lesson}`);
    const w = page.locator(`#s-${sec}`);
    await w.locator('textarea.mc-asm').fill(set.pass[0] as string);
    await w.getByRole('button', { name: 'Assemble into memory' }).click();
    await w.getByRole('button', { name: 'Check' }).click();
    await expect(w.locator('.mc-verdict')).toHaveClass(/ok/, { timeout: 30_000 });
  }
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the cache task passes with its reference solution', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csintro.memory-hierarchy');
  const w = page.locator('#s-hits');
  await setCode(page, w, COUNT_HITS.pass![0]);
  await w.getByRole('button', { name: 'Check' }).click();
  await expect(w.locator('.code-verdict')).toHaveText('The solution passed the check.', { timeout: 180_000 });
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module 17 exam mounts its machine and code editors', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/exam/csintro.exam.m17');
  await page.getByRole('button', { name: 'Training' }).click();
  await expect(page.locator('textarea.mc-asm').first()).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.code .cm-content').first()).toBeVisible({ timeout: 60_000 });
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
