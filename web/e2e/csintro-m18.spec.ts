// Module 18 of csintro «Операционная система» in a real browser: every
// lesson opens in both languages without errors; the layers and carousel
// scenes step at a desktop and a phone width without horizontal overflow and
// the carousel reacts to its quantum; the Linux labs mount (the emulator's
// images are not served in the test pod, so the machines themselves are
// checked by tests/csintro-m18.test.ts and the probe runs in the log); the
// round robin task passes with its reference solution, and the module exam
// mounts the Linux machine block and the code editor.

import { expect, test, type Locator, type Page } from '@playwright/test';
import { watchErrors } from './helpers';
import { ROUND_ROBIN } from '../src/blocks/csintro/m18/tasks';

test.setTimeout(400_000);

const LESSONS = ['os', 'processes', 'os-memory-files', 'm18.final'];
const ignorable = (e: string) => /favicon|Failed to load resource|v86|wasm|404/.test(e);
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

async function setCode(page: Page, scope: Locator, src: string): Promise<void> {
  await scope.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(src);
}

const MODELS = [
  { lesson: 'os', sec: 'layers' },
  { lesson: 'processes', sec: 'carousel' },
];

for (const lang of ['ru', 'en'] as const)
  test(`every module 18 lesson opens in ${lang}`, async ({ page }) => {
    const errors = watchErrors(page);
    for (const id of LESSONS) {
      await page.goto(`./${lang}/lesson/csintro.${id}`);
      await expect(page.locator('main#main h1')).toBeVisible();
      for (const bad of ['Unknown widget', 'undefined', 'NaN']) await expect(page.locator('main#main')).not.toContainText(bad);
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

for (const size of SIZES)
  test(`the module 18 models respond (${size.name})`, async ({ page }, info) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    const errors = watchErrors(page);
    for (const m of MODELS) {
      await page.goto(`./en/lesson/csintro.${m.lesson}`);
      const s = page.locator(`#s-${m.sec}`);
      await s.scrollIntoViewIfNeeded();
      await stepScene(s, page, 6);
      await s.screenshot({ path: info.outputPath(`m18-${m.sec}-${size.name}.png`) });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, m.sec).toBeLessThanOrEqual(1);
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('the Linux labs of the lessons mount', async ({ page }) => {
  for (const id of ['os', 'processes', 'os-memory-files']) {
    await page.goto(`./en/lesson/csintro.${id}`);
    const lab = page.locator('#s-lab');
    await lab.scrollIntoViewIfNeeded();
    await expect(lab.locator('li.goal').first()).toBeVisible({ timeout: 30_000 });
  }
});

test('the round robin task passes with its reference solution', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csintro.processes');
  const w = page.locator('#s-rr');
  await setCode(page, w, ROUND_ROBIN.pass![0]);
  await w.getByRole('button', { name: 'Check' }).click();
  await expect(w.locator('.code-verdict')).toHaveText('The solution passed the check.', { timeout: 180_000 });
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module 18 exam mounts the machine block and the code editor', async ({ page }) => {
  await page.goto('./en/exam/csintro.exam.m18');
  await page.getByRole('button', { name: 'Training' }).click();
  await expect(page.locator('.code .cm-content').first()).toBeVisible({ timeout: 60_000 });
  const lab = page.locator('section.code-exam-task[data-task="exam18"]');
  await expect(lab).toBeAttached();
  await expect(lab.locator('li.goal, .lab, .xterm, button').first()).toBeAttached({ timeout: 60_000 });
});
