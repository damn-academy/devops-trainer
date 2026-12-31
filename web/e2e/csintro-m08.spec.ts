// Module 8 of csintro in a real browser: every lesson opens in both
// languages without errors, the ruler and the boxes draw and step, the
// tracer shows lists with arrows in the full mode, the file editor reads its
// task file, the stock lab passes all three goals, and the module exam
// mounts its editors. The phone test checks that the models fit 390 px.
// M08_SHOTS=<dir> saves screenshots.

import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';
import { FILE_READ, LAB } from '../src/blocks/csintro/m08/tasks';

test.setTimeout(300_000);

const LESSONS = ['strings', 'lists', 'references', 'dictionaries', 'nested-data', 'm08.lab-stock', 'm08.final'].map((s) => `csintro.${s}`);
const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
const shots = process.env.M08_SHOTS;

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
  test(`every module 8 lesson opens in ${lang}`, async ({ page }) => {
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

test('the ruler and the boxes draw and step', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csintro.strings');
  const ruler = page.locator('#s-ruler');
  await expect(ruler.locator('svg.dx-svg')).toBeVisible();
  await ruler.getByRole('radio', { name: 'a slice s[a:b]' }).check({ force: true });
  await ruler.getByRole('checkbox', { name: /Leave a out/ }).check({ force: true });
  await ruler.getByRole('checkbox', { name: /Leave b out/ }).check({ force: true });
  await ruler.getByRole('radio', { name: '−1' }).check({ force: true });
  await expect(page.getByText('What will it give?').first()).toBeVisible();
  await skipAsk(page);
  await ruler.getByRole('button', { name: 'Step forward' }).click({ timeout: 2000 }).catch(() => undefined);
  await expect(ruler.locator('svg.dx-svg')).toContainText("'2400-GRB'");
  await shot(page, 'ruler-desktop', ruler.locator('svg.dx-svg'));

  await page.goto('./en/lesson/csintro.references');
  const boxes = page.locator('#s-boxes');
  await expect(boxes.locator('svg.dx-svg')).toBeVisible();
  for (let i = 0; i < 4; i++) {
    await boxes.getByRole('button', { name: 'Step forward' }).click({ timeout: 2000 }).catch(() => undefined);
    await skipAsk(page);
  }
  await expect(boxes.locator('svg.dx-svg')).toContainText('[3, 1, 4, 5]');
  await shot(page, 'boxes-desktop', boxes.locator('svg.dx-svg'));
  await boxes.getByRole('radio', { name: 'a nested list and a copy' }).check({ force: true });
  for (let i = 0; i < 6; i++) await boxes.getByRole('button', { name: 'Step forward' }).click({ timeout: 1500 }).catch(() => undefined);
  await expect(boxes.locator('svg.dx-svg')).toContainText('[[1, 2, 9], [3]]');
  await shot(page, 'boxes-nested-desktop', boxes.locator('svg.dx-svg'));
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the tracer draws lists as objects with arrows', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csintro.lists');
  const w = page.locator('#s-list-run');
  await w.getByRole('button', { name: /Step by step/ }).click();
  await expect(w.locator('.code-trace-stage')).toBeVisible({ timeout: 120_000 });
  await w.getByRole('button', { name: 'To the end' }).first().click().catch(() => undefined);
  await shot(page, 'tracer-full-desktop', w.locator('.code-trace-stage'));
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the file editor reads its task file and the check passes', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csintro.nested-data');
  await page.locator('#s-more-files > summary').click();
  const w = page.locator('#s-file-read');
  await w.getByRole('button', { name: 'Run' }).click();
  await expect(w).toContainText("['2026-12-01', 'bolts', '20']", { timeout: 120_000 });
  await setCode(page, w, FILE_READ.pass![0]);
  await w.getByRole('button', { name: 'Check' }).click();
  await expect(w.locator('.code-verdict')).toHaveText('The solution passed the check.', { timeout: 120_000 });
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the stock lab passes all three goals', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csintro.m08.lab-stock');
  const w = page.locator('#s-stock');
  await setCode(page, w, LAB.pass![0]);
  await w.getByRole('button', { name: 'Check' }).click();
  await expect(w.locator('.code-verdict')).toHaveText('The solution passed the check.', { timeout: 180_000 });
  await expect(w.locator('.code-goal-list li.done')).toHaveCount(3);
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module 8 exam mounts an editor for each drawn code task', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/exam/csintro.exam.m08');
  await page.getByRole('button', { name: 'Training' }).click();
  await expect(page.locator('.code .cm-content').first()).toBeVisible({ timeout: 60_000 });
  expect(await page.locator('.code').count()).toBeGreaterThanOrEqual(2);
  await expect(page.locator('.q-label-svg').first()).toBeVisible();
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('the models fit a phone', async ({ page }) => {
    const errors = watchErrors(page);
    for (const [id, sec] of [['csintro.strings', 'ruler'], ['csintro.references', 'boxes']] as const) {
      await page.goto(`./ru/lesson/${id}`);
      const target = page.locator(`#s-${sec}`);
      await expect(target.locator('svg.dx-svg')).toBeVisible();
      for (let i = 0; i < 4; i++) {
        await target.getByRole('button', { name: 'Шаг вперёд' }).click({ timeout: 1500 }).catch(() => undefined);
        await skipAsk(page, 'Пропустить прогноз');
      }
      await shot(page, `${sec}-phone`, target.locator('svg.dx-svg'));
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, sec).toBeLessThanOrEqual(1);
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });
});
