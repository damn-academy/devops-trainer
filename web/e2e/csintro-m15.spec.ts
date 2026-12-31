// Module 15 of csintro «Пределы вычислимого» in a real browser: every lesson
// opens in both languages without errors; the scenes «Спор с
// предсказателем» and the diagonal step, and the busy beaver champions run,
// at a desktop and a phone width (screenshots with M15_SHOTS=<dir>); the
// arguing program passes its check; the lab passes both goals with the
// reference analyser and the reference fooling program; the module exam
// mounts its code editor.

import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';
import { LAB_ANALYSE, LAB_FOOL, TROUBLE } from '../src/blocks/csintro/m15/tasks';

test.setTimeout(300_000);

const LESSONS = ['decision-problems', 'halting-problem', 'diagonal', 'reductions', 'busy-beaver', 'm15.lab-halting', 'm15.final'].map((s) => `csintro.${s}`);
const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
const SIZES = [{ name: 'desktop', width: 1280, height: 900 }, { name: 'phone', width: 390, height: 844 }];
const shots = process.env.M15_SHOTS;

async function shot(target: ReturnType<Page['locator']>, name: string): Promise<void> {
  if (shots) await target.screenshot({ path: `${shots}/${name}.png` });
}

async function setCode(page: Page, scope: ReturnType<Page['locator']>, src: string): Promise<void> {
  await scope.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(src);
}

const skipAsk = async (page: Page) => {
  const b = page.getByRole('button', { name: 'Skip prediction' }).first();
  await b.waitFor({ timeout: 1000 }).then(() => b.click(), () => undefined);
};

const noOverflow = async (page: Page, what: string) => {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, what).toBeLessThanOrEqual(1);
};

for (const lang of ['ru', 'en'] as const)
  test(`every module 15 lesson opens in ${lang}`, async ({ page }) => {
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
  test(`the scenes step and the beavers run (${size.name})`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    const errors = watchErrors(page);
    for (const [lesson, sec, steps] of [['halting-problem', 'oracle', 4], ['diagonal', 'diagonal', 5]] as const) {
      await page.goto(`./en/lesson/csintro.${lesson}`);
      const w = page.locator(`#s-${sec}`);
      await w.scrollIntoViewIfNeeded();
      const svg = w.locator('svg.dx-svg');
      await expect(svg).toBeVisible();
      const before = await svg.innerHTML();
      for (let i = 0; i < steps; i++) {
        await skipAsk(page);
        await w.getByRole('button', { name: 'Step forward' }).click({ timeout: 10_000 });
      }
      await expect.poll(async () => (await svg.innerHTML()) !== before).toBe(true);
      await shot(svg, `m15-${sec}-${size.name}`);
      await noOverflow(page, sec);
    }
    await page.goto('./en/lesson/csintro.busy-beaver');
    const b = page.locator('#s-beaver');
    await b.scrollIntoViewIfNeeded();
    await b.getByRole('button', { name: 'Run to halt' }).click();
    await expect(b.locator('.tm-counters')).toContainText('6', { timeout: 30_000 });
    await shot(b, `m15-beaver-${size.name}`);
    await noOverflow(page, 'beaver');
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('the arguing program passes its check', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csintro.halting-problem');
  const w = page.locator('#s-trouble');
  await setCode(page, w, TROUBLE.pass![0]);
  await w.getByRole('button', { name: 'Check', exact: true }).click();
  await expect(w.locator('.code-verdict')).toHaveText('The solution passed the check.', { timeout: 180_000 });
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the lab passes both goals', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csintro.m15.lab-halting');
  for (const [sec, t] of [['analyse', LAB_ANALYSE], ['fool', LAB_FOOL]] as const) {
    const w = page.locator(`#s-${sec}`);
    await setCode(page, w, t.pass![0]);
    await w.getByRole('button', { name: 'Check', exact: true }).click();
    await expect(w.locator('.code-verdict')).toHaveText('The solution passed the check.', { timeout: 180_000 });
    await expect(w.locator('.code-goal-list li.done')).toHaveCount(1);
  }
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module 15 exam mounts its code editor', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/exam/csintro.exam.m15');
  await page.getByRole('button', { name: 'Training' }).click();
  await expect(page.locator('.code .cm-content').first()).toBeVisible({ timeout: 60_000 });
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
