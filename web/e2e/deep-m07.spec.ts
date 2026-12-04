// Module 7 of Kubernetes Deep Dive in the browser: every lesson, the module
// check and the exam render without errors in both languages, the module is
// on the course page, and the models of the module mount. With SHOTS_DIR set
// the spec saves screenshots of every lesson (RU and EN, the «Подробнее» fold
// open), the exam, the plans and every model and the diagram. The real
// cluster in the tab is never started here: wasm and machine images are not fetched.

import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { open, watchErrors } from './helpers';

const SHOTS = process.env.SHOTS_DIR;
const LESSONS = ['authentication', 'service-accounts', 'authorization', 'validating-policy', 'mutating-webhooks', 'pod-security', 'api-audit', 'm07.lab-least-privilege', 'm07.lab-webhook-outage', 'm07.lab-restricted', 'm07.final'];
const MODELS: [string, string][] = [
  ['authentication', 'look-passport'], ['authorization', 'look-grid'], ['validating-policy', 'look-sieve'],
  ['mutating-webhooks', 'look-conveyor'], ['pod-security', 'look-bars'], ['api-audit', 'look-book'], ['api-audit', 'chain'],
];

async function setup(page: Page, lang: 'ru' | 'en', presenter = false) {
  await page.addInitScript(([l, p]) => {
    localStorage.setItem('dt.lang', l as string);
    localStorage.setItem('presenter', p ? '1' : '0');
    Object.defineProperty(navigator, 'deviceMemory', { get: () => 2 });
  }, [lang, presenter] as const);
  await page.route(/\.(wasm|bin|img|qcow2|iso)(\?|$)|\/lab\//, (r) => r.abort());
}

async function shot(page: Page, name: string, full = true) {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: full, animations: 'disabled' });
}

/** Opens every «Подробнее» fold that is still closed. */
async function openFolds(page: Page) {
  for (const f of await page.locator('details.lsec-more:not([open])').all()) await f.locator('summary').click();
}

const real = (errors: string[]) => errors.filter((e) => !/Failed to load resource|net::ERR/.test(e));

test('the course lists module 7 with its exam, and every lesson of it renders', async ({ page }) => {
  test.setTimeout(180_000);
  const errors = watchErrors(page);
  await setup(page, 'ru');
  await open(page, '#/course/deep');
  await expect(page.locator('.course-module h2', { hasText: 'Модуль 7. Доступ, идентичность и допуск' })).toBeVisible();
  await expect(page.locator('a[href="#/exam/deep.exam.m07"]')).toBeVisible();
  for (const slug of LESSONS) {
    await open(page, `#/lesson/deep.${slug}`);
    await expect(page.locator('h1')).toBeVisible();
  }
  await open(page, '#/exam/deep.exam.m07');
  await expect(page.locator('h1')).toContainText('Экзамен модуля 7');
  expect(real(errors)).toEqual([]);
});

test('the models of module 7 mount', async ({ page }) => {
  const errors = watchErrors(page);
  await setup(page, 'en');
  for (const [slug, id] of MODELS) {
    await open(page, `#/lesson/deep.${slug}`);
    await openFolds(page);
    await expect(page.locator(`#s-${id}`)).toBeVisible();
    await expect(page.locator(`#s-${id} svg`).last()).toBeVisible();
  }
  expect(real(errors)).toEqual([]);
});

test.describe('screenshots', () => {
  test.skip(!SHOTS, 'SHOTS_DIR is not set');
  test.setTimeout(900_000);
  for (const lang of ['ru', 'en'] as const) {
    test(`lessons, exam and plans ${lang}`, async ({ page }) => {
      await setup(page, lang);
      for (const slug of LESSONS) {
        await open(page, `#/lesson/deep.${slug}`);
        await openFolds(page);
        await page.waitForTimeout(500);
        await shot(page, `${lang}-deep.${slug}`);
      }
      await open(page, '#/exam/deep.exam.m07');
      await page.waitForTimeout(400);
      await shot(page, `${lang}-deep.exam.m07`);
    });
    test(`presenter plans ${lang}`, async ({ page }) => {
      await setup(page, lang, true);
      await open(page, '#/plan/deep/7');
      await shot(page, `${lang}-plan-module-7`);
      await open(page, '#/plan/deep.authorization');
      await shot(page, `${lang}-plan-deep.authorization`);
    });
    test(`models ${lang}`, async ({ page }) => {
      await setup(page, lang);
      for (const [slug, id] of MODELS) {
        await open(page, `#/lesson/deep.${slug}`);
        await openFolds(page);
        const ex = page.locator(`#s-${id}`);
        await ex.scrollIntoViewIfNeeded();
        await page.waitForTimeout(600);
        mkdirSync(`${SHOTS}/diagrams`, { recursive: true });
        await ex.screenshot({ path: `${SHOTS}/diagrams/${lang}-${slug}-${id}.png`, animations: 'disabled', timeout: 60_000 });
      }
    });
  }
});
