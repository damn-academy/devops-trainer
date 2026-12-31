// Module 8 of csmath in a real browser: every lesson opens in both languages
// without errors, the five living models draw at 1280 and 390 px, play by
// themselves, mark the first touch without covering a control, and the guided
// first touch leads to the prediction. With M08_SHOTS=<dir> the test saves
// screenshots for a visual check.

import { expect, test, type Locator, type Page } from '@playwright/test';
import { watchErrors } from './helpers';

test.setTimeout(300_000);

const LESSONS = ['counting-rules', 'permutations-combinations', 'binomial', 'balls-bars', 'pigeonholes', 'inclusion-exclusion-lesson', 'combinatorial-proofs', 'm08.problems', 'm08.proofs', 'm08.lab-count', 'm08.final'].map((s) => `csmath.${s}`);
const MODELS: [string, string][] = [
  ['csmath.counting-rules', 'tree'],
  ['csmath.permutations-combinations', 'seating'],
  ['csmath.binomial', 'galton'],
  ['csmath.balls-bars', 'stars'],
  ['csmath.inclusion-exclusion-lesson', 'venn'],
];
const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
const shots = process.env.M08_SHOTS;

async function shot(host: Locator, name: string): Promise<void> {
  if (shots) await host.screenshot({ path: `${shots}/${name}.png` });
}

/** The first-touch mark is visible and covers no other control of the model. */
async function markCoversNothing(host: Locator): Promise<void> {
  const label = host.locator('.dx-touch-label');
  await expect(label).toBeVisible();
  const lb = (await label.boundingBox())!;
  for (const b of await host.locator('button, input, label').all()) {
    if (!(await b.isVisible())) continue;
    const r = (await b.boundingBox())!;
    if (r.width === 0 || (await b.evaluate((el) => el.classList.contains('dx-touch') || !!el.closest('.dx-touch') || !!el.querySelector('.dx-touch-label')))) continue;
    const overlap = lb.x < r.x + r.width - 1 && r.x < lb.x + lb.width - 1 && lb.y < r.y + r.height - 1 && r.y < lb.y + lb.height - 1;
    expect(overlap, `the mark covers ${await b.textContent()}`).toBe(false);
  }
}

async function open(page: Page, lesson: string): Promise<Locator> {
  await page.goto(`./ru/lesson/${lesson}`);
  const host = page.locator('.ex-host').first();
  await host.scrollIntoViewIfNeeded();
  await expect(host.locator('svg').first()).toBeVisible();
  return host;
}

for (const lang of ['ru', 'en'] as const)
  test(`every module 8 lesson opens in ${lang}`, async ({ page }) => {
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
    for (const [lesson, name] of MODELS) {
      const host = await open(page, lesson);
      const svg = host.locator('svg').first();
      await expect.poll(async () => (await svg.boundingBox())?.width ?? Infinity, { message: `${name} fits ${width}` }).toBeLessThanOrEqual(width);
      // Autoplay: the run moves on without a touch.
      await expect(host.locator('.dx-count'), `${name} plays by itself`).not.toContainText('Шаг 1 из', { timeout: 15_000 });
      await markCoversNothing(host);
      await expect(page.locator('main#main')).not.toContainText('NaN');
      await shot(host, `${name}-${width}`);
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('the guided first touch of every model leads to its prediction', async ({ page }) => {
  const errors = watchErrors(page);
  // The tree: the marked dependence switch asks how many leaves there will be.
  let host = await open(page, 'csmath.counting-rules');
  await host.locator('[data-dx-key="knob-dep"]').locator('input').first().check();
  await expect(host.locator('.dx-touch-label')).toHaveCount(0);
  await expect(host.locator('.dx-ask')).toBeVisible();
  await host.locator('[data-dx-key="ask-10"]').click();
  // The right answer 10 is confirmed against the run.
  await expect(host).toContainText('Совпало');
  // The seating: the marked order switch asks how many stacks there will be.
  host = await open(page, 'csmath.permutations-combinations');
  await host.locator('[data-dx-key="knob-unordered"]').locator('input').first().check();
  await expect(host.locator('.dx-ask')).toBeVisible();
  // The board: one more row of nails asks for the next row of the triangle.
  host = await open(page, 'csmath.binomial');
  await host.locator('[data-dx-key="knob-rows"]').locator('input').first().fill('5');
  await expect(host.locator('.dx-ask')).toBeVisible();
  // The stars and bars: the marked button moves a bar, and the mark goes away.
  host = await open(page, 'csmath.balls-bars');
  await host.locator('[data-dx-key="act-b1r"]').click();
  await expect(host.locator('.dx-touch-label')).toHaveCount(0);
  // The circles: subtracting the pairwise intersections asks how often the centre is counted.
  host = await open(page, 'csmath.inclusion-exclusion-lesson');
  await host.locator('[data-dx-key="act-pairs"]').click();
  await expect(host.locator('.dx-ask')).toBeVisible();
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module exam opens with its editors', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/exam/csmath.exam.m08');
  await expect(page.locator('main#main h1')).toBeVisible();
  await expect(page.locator('main#main')).not.toContainText('Unknown widget');
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
