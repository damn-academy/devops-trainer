// Module 10 of csmath in a real browser: every lesson opens in both languages
// without errors, the nine model sections draw at 1280 and 390 px, play by
// themselves, mark the first touch without covering a control, and the guided
// first touch leads to the prediction. With M10_SHOTS=<dir> the test saves
// screenshots for a visual check.

import { expect, test, type Locator, type Page } from '@playwright/test';
import { watchErrors } from './helpers';

test.setTimeout(400_000);

const LESSONS = ['graphs-degrees', 'paths-connectivity', 'euler-hamilton', 'trees-mst', 'coloring-bipartite', 'matchings', 'planar', 'digraphs-dag', 'adjacency', 'm10.problems', 'm10.proofs', 'm10.lab-graphs', 'm10.final'].map((s) => `csmath.${s}`);
const MODELS: [string, string][] = [
  ['csmath.graphs-degrees', 'sandbox'],
  ['csmath.paths-connectivity', 'parts'],
  ['csmath.euler-hamilton', 'bridges'],
  ['csmath.trees-mst', 'kruskal'],
  ['csmath.coloring-bipartite', 'timetable'],
  ['csmath.matchings', 'gale-shapley'],
  ['csmath.planar', 'untangle'],
  ['csmath.digraphs-dag', 'concepts'],
  ['csmath.adjacency', 'matrix'],
];
const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
const shots = process.env.M10_SHOTS;

async function shot(host: Locator, name: string): Promise<void> {
  if (shots) await host.screenshot({ path: `${shots}/${name}.png` });
}

/** The first-touch mark is visible and covers no other control of the model. */
async function markCoversNothing(host: Locator): Promise<void> {
  const label = host.locator('.dx-touch-label');
  await expect(label).toHaveCount(1);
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

async function open(page: Page, lesson: string): Promise<Locator> {
  await page.goto(`./ru/lesson/${lesson}`);
  const host = page.locator('.ex-host').first();
  await host.scrollIntoViewIfNeeded();
  await expect(host.locator('svg').first()).toBeVisible();
  return host;
}

const knob = (host: Locator, legend: string) => host.locator('fieldset', { hasText: legend });

for (const lang of ['ru', 'en'] as const)
  test(`every module 10 lesson opens in ${lang}`, async ({ page }) => {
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
  const answer = async (host: Locator, id: string, right = true) => {
    await expect(host.locator('.dx-ask')).toBeVisible();
    await host.locator(`[data-dx-key="ask-${id}"]`).click();
    await expect(host).toContainText(right ? 'Совпало' : /Совпало|Не совпало/);
  };
  // The sandbox: the second new edge asks by how much the sum grows.
  let host = await open(page, 'csmath.graphs-degrees');
  await host.locator('[data-dx-key="edge-DF"]').click();
  await expect(host.locator('.dx-touch-label')).toHaveCount(0);
  await host.locator('[data-dx-key="edge-AE"]').click();
  await answer(host, 'two');
  // The parts: the second new edge asks how far the number of parts drops.
  host = await open(page, 'csmath.paths-connectivity');
  await host.locator('[data-dx-key="edge-CD"]').click();
  await host.locator('[data-dx-key="edge-AF"]').click();
  await answer(host, 'one');
  // Königsberg: with the eighth bridge, a start on the north bank gets stuck.
  host = await open(page, 'csmath.euler-hamilton');
  await host.locator('[data-dx-key="knob-bridge"] input').first().check();
  await knob(host, 'С какой суши начать').locator('input[value="0"]').check();
  await answer(host, 'no');
  // Kruskal: the second price change asks whether road B–D enters.
  host = await open(page, 'csmath.trees-mst');
  await host.locator('[data-dx-key="knob-bd"] input').first().fill('9');
  await host.locator('[data-dx-key="knob-bd"] input').first().fill('2');
  await answer(host, 'yes');
  // The timetable: rows first, then the extra student asks for the best number of days.
  host = await open(page, 'csmath.coloring-bipartite');
  await host.locator('[data-dx-key="knob-order"] input[value="rows"]').check();
  await host.locator('label', { hasText: 'Ещё один студент' }).locator('input').first().check();
  await answer(host, '3');
  // Gale–Shapley: the second suggested improvement asks about a blocking pair.
  host = await open(page, 'csmath.matchings');
  await host.locator('[data-dx-key="act-improve"]').click();
  await host.locator('[data-dx-key="act-improve"]').click();
  await answer(host, 'yes', false);
  // Untangle: two swaps ask whether the cube untangles.
  host = await open(page, 'csmath.planar');
  await host.locator('[data-dx-key="v-B"]').click();
  await host.locator('[data-dx-key="v-G"]').click();
  await host.locator('[data-dx-key="act-hint"]').click();
  await answer(host, 'yes');
  // The concept graph: module 1, then the break asks what the sort does.
  host = await open(page, 'csmath.digraphs-dag');
  await host.locator('[data-dx-key="knob-scope"] input[value="m1"]').check();
  await host.locator('[data-dx-key="brk-loop"]').check();
  await answer(host, 'stop');
  // The matrix: the second diagonal recomputes both tables.
  host = await open(page, 'csmath.adjacency');
  await host.locator('[data-dx-key="edge-BD"]').click();
  await expect(host.locator('table.m10-matrix')).toHaveCount(2);
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the preference lists and the vertex letters stay readable on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  // At 390 px both models switch to a narrow drawing; their smallest text must render at least as tall as a 10 px line.
  // The models open playing and redraw under the test, so the sizes are polled.
  const tallest = async (host: Locator, sel: string) => Math.min(...(await host.locator(sel).evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))));
  let host = await open(page, 'csmath.matchings');
  await expect(host.locator('text.m10-pref')).toHaveCount(8);
  await expect.poll(() => tallest(host, 'text.m10-pref')).toBeGreaterThanOrEqual(10);
  const lists = await host.locator('text.m10-pref').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()));
  const box = (await host.locator('svg').first().boundingBox())!;
  for (const r of lists) expect(r.left >= box.x - 1 && r.right <= box.x + box.width + 1, 'a preference list fits the drawing').toBe(true);
  host = await open(page, 'csmath.planar');
  await expect(host.locator('text.m10-vl')).toHaveCount(8);
  await expect.poll(() => tallest(host, 'text.m10-vl')).toBeGreaterThanOrEqual(10);
  if (shots) {
    await page.waitForTimeout(8_000);
    await shot(host, 'untangle-narrow-390');
    host = await open(page, 'csmath.matchings');
    await page.waitForTimeout(12_000);
    await shot(host, 'gale-shapley-narrow-390');
  }
});

test('the module exam opens with its editors', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/exam/csmath.exam.m10');
  await expect(page.locator('main#main h1')).toBeVisible();
  await expect(page.locator('main#main')).not.toContainText('Unknown widget');
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the final lesson links to the part 3 exam, and the part exam opens in both languages', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./ru/lesson/csmath.m10.final');
  const link = page.locator('main#main a[href*="csmath.exam.part3"]');
  await expect(link).toBeVisible();
  await link.click();
  await expect(page.locator('main#main h1')).toContainText('Экзамен части 3');
  for (const lang of ['ru', 'en'] as const) {
    await page.goto(`./${lang}/exam/csmath.exam.part3`);
    await expect(page.locator('main#main h1')).toBeVisible();
    for (const bad of ['Unknown widget', 'undefined', '[object Object]', 'NaN']) await expect(page.locator('main#main')).not.toContainText(bad);
  }
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
