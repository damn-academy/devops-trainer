// Module 7 of csintro in a real browser: every lesson opens in both
// languages without errors, the four living models draw and step, the
// turtle canvas draws the Koch snowflake and redraws it from the depth
// slider, the catalogue lab passes all three goals with an explicit stack,
// and the module exam mounts its editors. The phone test checks that the
// models and the canvas fit 390 px. M07_SHOTS=<dir> saves screenshots.

import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';
import { KOCH, LAB, PYTHAGORAS } from '../src/blocks/csintro/m07/tasks';

test.setTimeout(300_000);

const LESSONS = ['recursion', 'recursion-depth', 'tree-recursion', 'structural-recursion', 'm07.lab-catalog', 'm07.final'].map((s) => `csintro.${s}`);
const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
const shots = process.env.M07_SHOTS;

async function shot(page: Page, name: string, target?: ReturnType<Page['locator']>): Promise<void> {
  if (!shots) return;
  if (target) await target.evaluate((el) => { el.scrollIntoView({ block: 'start' }); window.scrollBy(0, -260); });
  await page.screenshot({ path: `${shots}/${name}.png`, fullPage: false });
}

async function setCode(page: Page, scope: ReturnType<Page['locator']>, src: string): Promise<void> {
  await scope.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(src);
}

const skipAsk = async (page: Page, name = 'Skip prediction') => {
  const b = page.getByRole('button', { name }).first();
  await b.waitFor({ timeout: 1500 }).then(() => b.click(), () => undefined);
};

for (const lang of ['ru', 'en'] as const)
  test(`every module 7 lesson opens in ${lang}`, async ({ page }) => {
    const errors = watchErrors(page);
    for (const id of LESSONS) {
      await page.goto(`./${lang}/lesson/${id}`);
      await expect(page.locator('main#main h1')).toBeVisible();
      await expect(page.locator('main#main')).not.toContainText('Unknown widget');
      await expect(page.locator('main#main')).not.toContainText('undefined');
      await expect(page.locator('main#main')).not.toContainText('[object Object]');
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('the dolls, the depth gauge, the call tree and the towers draw and step', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csintro.recursion');
  const dolls = page.locator('#s-matryoshka');
  await expect(dolls.locator('svg.dx-svg')).toBeVisible();
  for (let i = 0; i < 4; i++) {
    await dolls.getByRole('button', { name: 'Step forward' }).click();
    await skipAsk(page);
  }
  await expect(dolls.locator('svg.dx-svg')).toContainText('How many dolls are in you?');
  await shot(page, 'matryoshka-desktop', dolls.locator('svg.dx-svg'));

  await page.goto('./en/lesson/csintro.recursion-depth');
  const depth = page.locator('#s-depth');
  await expect(depth.locator('svg.dx-svg')).toBeVisible();
  await depth.getByRole('radio', { name: '2000' }).check({ force: true });
  await skipAsk(page);
  for (let i = 0; i < 12; i++) await depth.getByRole('button', { name: 'Step forward' }).click({ timeout: 1500 }).catch(() => undefined);
  await expect(depth).toContainText('RecursionError');
  await shot(page, 'depth-desktop', depth.locator('svg.dx-svg'));

  await page.goto('./en/lesson/csintro.tree-recursion');
  const tree = page.locator('#s-calltree');
  await expect(tree.locator('svg.dx-svg')).toBeVisible();
  await tree.getByRole('checkbox', { name: 'Remember the answers found' }).check({ force: true });
  await expect(page.getByText('How many calls will there be if every answer found is remembered').first()).toBeVisible();
  await skipAsk(page);
  for (let i = 0; i < 12; i++) await tree.getByRole('button', { name: 'Step forward' }).click({ timeout: 1500 }).catch(() => undefined);
  await expect(tree.locator('svg.dx-svg')).toContainText('Calls: 11, of them from memory: 4');
  await shot(page, 'calltree-desktop', tree.locator('svg.dx-svg'));

  const hanoi = page.locator('#s-hanoi');
  await expect(hanoi.locator('svg.dx-svg')).toBeVisible();
  await hanoi.getByRole('button', { name: 'A → C' }).click();
  await hanoi.getByRole('button', { name: 'A → C' }).click();
  await expect(hanoi).toContainText('cannot go onto disc');
  await hanoi.getByRole('button', { name: 'Solve recursively' }).click();
  await skipAsk(page);
  for (let i = 0; i < 8; i++) await hanoi.getByRole('button', { name: 'Step forward' }).click({ timeout: 1500 }).catch(() => undefined);
  await expect(hanoi.locator('svg.dx-svg')).toContainText('Moves: 7; the fewest possible: 7');
  await shot(page, 'hanoi-desktop', hanoi.locator('svg.dx-svg'));
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the turtle draws the Koch snowflake, the depth slider redraws it, and the check passes', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csintro.structural-recursion');
  await page.locator('#s-more-fractals > summary').click();
  const w = page.locator('#s-koch');
  await setCode(page, w, KOCH.pass![0]);
  await w.getByRole('button', { name: 'Run' }).click();
  await expect(w.locator('.cs-canvas-note')).toHaveText('The turtle drew 48 lines.', { timeout: 120_000 });
  await w.locator('.cs-canvas-knob input').fill('3');
  await expect(w.locator('.cs-canvas-note')).toHaveText('The turtle drew 192 lines.', { timeout: 60_000 });
  await expect(w.locator('.cm-content')).toContainText('depth = 3');
  await shot(page, 'koch-desktop', w.locator('.cs-canvas'));
  await w.getByRole('button', { name: 'Check' }).click();
  await expect(w.locator('.code-verdict')).toHaveText('The solution passed the check.', { timeout: 120_000 });
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the catalogue lab passes all three goals with an explicit stack', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csintro.m07.lab-catalog');
  const w = page.locator('#s-catalog');
  await setCode(page, w, LAB.pass![1]);
  await w.getByRole('button', { name: 'Check' }).click();
  await expect(w.locator('.code-verdict')).toHaveText('The solution passed the check.', { timeout: 180_000 });
  await expect(w.locator('.code-goal-list li.done')).toHaveCount(3);
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module 7 exam mounts an editor for each drawn code task', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/exam/csintro.exam.m07');
  await page.getByRole('button', { name: 'Training' }).click();
  await expect(page.locator('.code .cm-content').first()).toBeVisible({ timeout: 60_000 });
  expect(await page.locator('.code').count()).toBeGreaterThanOrEqual(2);
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('the models and the canvas fit a phone', async ({ page }) => {
    const errors = watchErrors(page);
    for (const [id, sec] of [['csintro.recursion', 'matryoshka'], ['csintro.recursion-depth', 'depth'], ['csintro.tree-recursion', 'calltree'], ['csintro.tree-recursion', 'hanoi']] as const) {
      await page.goto(`./ru/lesson/${id}`);
      const target = page.locator(`#s-${sec}`);
      await expect(target.locator('svg.dx-svg')).toBeVisible();
      for (let i = 0; i < 5; i++) {
        await target.getByRole('button', { name: 'Шаг вперёд' }).click({ timeout: 1500 }).catch(() => undefined);
        await skipAsk(page, 'Пропустить прогноз');
      }
      await shot(page, `${sec}-phone`, target.locator('svg.dx-svg'));
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, sec).toBeLessThanOrEqual(1);
    }
    await page.goto('./ru/lesson/csintro.structural-recursion');
    await page.locator('#s-more-fractals > summary').click();
    const w = page.locator('#s-pythagoras');
    await setCode(page, w, PYTHAGORAS.pass![0]);
    await w.getByRole('button', { name: 'Запустить' }).click();
    await expect(w.locator('.cs-canvas-note')).toContainText('Число отрезков, которые нарисовала черепаха', { timeout: 120_000 });
    await shot(page, 'pythagoras-phone', w.locator('.cs-canvas'));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });
});
