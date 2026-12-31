// Module 9 of csmath in a real browser: every lesson opens in both languages
// without errors, the five living models draw at 1280 and 390 px, play by
// themselves, mark the first touch without covering a control, and the guided
// first touch leads to the prediction. With M09_SHOTS=<dir> the test saves
// screenshots for a visual check.

import { expect, test, type Locator, type Page } from '@playwright/test';
import { watchErrors } from './helpers';

test.setTimeout(300_000);

const LESSONS = ['closed-forms', 'big-o-family', 'recurrences', 'divide-conquer', 'generating-functions', 'm09.problems', 'm09.proofs', 'm09.lab-recurrence', 'm09.final'].map((s) => `csmath.${s}`);
const MODELS: [string, number, string][] = [
  ['csmath.closed-forms', 0, 'staircase'],
  ['csmath.closed-forms', 1, 'books'],
  ['csmath.big-o-family', 0, 'race'],
  ['csmath.recurrences', 0, 'tiles'],
  ['csmath.divide-conquer', 0, 'tree'],
];
const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
const shots = process.env.M09_SHOTS;

async function shot(host: Locator, name: string): Promise<void> {
  if (shots) await host.screenshot({ path: `${shots}/${name}.png` });
}

/** The first-touch mark is visible and covers no other control of the model. */
async function markCoversNothing(host: Locator): Promise<void> {
  const label = host.locator('.dx-touch-label');
  await expect(label).toBeVisible();
  const lb = (await label.boundingBox())!;
  for (const b of await host.locator('button, input, label, select').all()) {
    if (!(await b.isVisible())) continue;
    const r = (await b.boundingBox())!;
    if (r.width === 0 || (await b.evaluate((el) => el.classList.contains('dx-touch') || !!el.closest('.dx-touch') || !!el.querySelector('.dx-touch-label')))) continue;
    const overlap = lb.x < r.x + r.width - 1 && r.x < lb.x + lb.width - 1 && lb.y < r.y + r.height - 1 && r.y < lb.y + lb.height - 1;
    expect(overlap, `the mark covers ${await b.textContent()}`).toBe(false);
  }
}

async function open(page: Page, lesson: string, nth = 0): Promise<Locator> {
  await page.goto(`./ru/lesson/${lesson}`);
  const host = page.locator('.ex-host').nth(nth);
  await host.scrollIntoViewIfNeeded();
  await expect(host.locator('svg').first()).toBeVisible();
  return host;
}

for (const lang of ['ru', 'en'] as const)
  test(`every module 9 lesson opens in ${lang}`, async ({ page }) => {
    const errors = watchErrors(page);
    for (const id of LESSONS) {
      await page.goto(`./${lang}/lesson/${id}`);
      await expect(page.locator('main#main h1')).toBeVisible();
      for (const bad of ['Unknown widget', 'Unknown explainer', 'undefined', '[object Object]', 'NaN', '$']) await expect(page.locator('main#main')).not.toContainText(bad);
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

for (const width of [1280, 390])
  test(`the living models draw, play and mark the first touch at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors = watchErrors(page);
    for (const [lesson, nth, name] of MODELS) {
      const host = await open(page, lesson, nth);
      const svg = host.locator('svg').first();
      await expect.poll(async () => (await svg.boundingBox())?.width ?? Infinity, { message: `${name} fits ${width}` }).toBeLessThanOrEqual(width);
      await expect(host.locator('.dx-count'), `${name} plays by itself`).not.toContainText('Шаг 1 из', { timeout: 15_000 });
      await markCoversNothing(host);
      await expect(page.locator('main#main')).not.toContainText('NaN');
      if (shots) await page.waitForTimeout(12_000);
      await shot(host, `${name}-${width}`);
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('the guided first touch of every model leads to its prediction', async ({ page }) => {
  const errors = watchErrors(page);
  // The staircase: height 10 asks how many cubes; 55 is confirmed against the run.
  let host = await open(page, 'csmath.closed-forms');
  await host.locator('[data-dx-key="knob-n"]').locator('input').first().fill('10');
  await expect(host.locator('.dx-touch-label')).toHaveCount(0);
  await expect(host.locator('.dx-ask')).toBeVisible();
  await host.locator('[data-dx-key="ask-55"]').click();
  await expect(host).toContainText('Совпало');
  // The books: the fourth book asks whether the top one clears the edge.
  host = await open(page, 'csmath.closed-forms', 1);
  await host.locator('[data-dx-key="knob-n"]').locator('input').first().fill('4');
  await expect(host.locator('.dx-ask')).toBeVisible();
  await host.locator('[data-dx-key="ask-yes"]').click();
  await expect(host).toContainText('Совпало');
  // The race: the factor switch asks where the square overtakes.
  host = await open(page, 'csmath.big-o-family');
  await host.locator('[data-dx-key="knob-c"]').locator('input').first().check();
  await expect(host.locator('.dx-ask')).toBeVisible();
  await host.locator('[data-dx-key="ask-1001"]').click();
  await expect(host).toContainText('Совпало');
  // The tiles: length 6 asks for the number of tilings.
  host = await open(page, 'csmath.recurrences');
  await host.locator('[data-dx-key="knob-n"]').locator('input').first().fill('6');
  await expect(host.locator('.dx-ask')).toBeVisible();
  await host.locator('[data-dx-key="ask-13"]').click();
  await expect(host).toContainText('Совпало');
  // The recursion tree: four calls ask where the work goes.
  host = await open(page, 'csmath.divide-conquer');
  await host.locator('[data-dx-key="knob-a"]').locator('input').first().fill('4');
  await expect(host.locator('.dx-ask')).toBeVisible();
  await host.locator('[data-dx-key="ask-leaves"]').click();
  await expect(host).toContainText('Совпало');
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module exam opens with its editors', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/exam/csmath.exam.m09');
  await expect(page.locator('main#main h1')).toBeVisible();
  await expect(page.locator('main#main')).not.toContainText('Unknown widget');
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
