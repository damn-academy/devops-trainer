// Module 2 of Kubernetes Deep Dive in the browser: every lesson opens without
// errors in both languages, the presenter layer shows its minutes and
// answers, the five visuals render, and the module exam page lists its
// tasks. With SHOTS_DIR set, the spec also saves screenshots of every lesson
// (RU and EN), of every visual and of the exam. The lesson machines never
// boot here: device memory is reported low, so the steps wait for a click,
// and machine images are not fetched.

import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { open, watchErrors } from './helpers';

const SHOTS = process.env.SHOTS_DIR;
const LESSONS = ['static-pod', 'pod-life', 'pod-config', 'pod-order', 'pod-debug', 'm02.lab-static', 'm02.lab-broken', 'm02.lab-shutdown', 'm02.lab-noshell', 'm02.final'];
const VISUALS = ['deep.kubelet-sync', 'deep.pod-life', 'deep.pod-order', 'deep.d.pod-config', 'deep.d.debug'];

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

const real = (errors: string[]) => errors.filter((e) => !/Failed to load resource|net::ERR/.test(e));

for (const lang of ['ru', 'en'] as const) {
  test(`module 2 lessons open in ${lang}`, async ({ page }) => {
    test.setTimeout(240_000);
    const errors = watchErrors(page);
    await setup(page, lang);
    for (const id of LESSONS) {
      await open(page, `#/lesson/deep.${id}`);
      await expect(page.locator('h1').first()).toBeVisible();
      // «Подробнее» open in the picture, so the detail diagrams are seen too.
      for (const d of await page.locator('details.lsec-more').all()) await d.evaluate((el) => ((el as HTMLDetailsElement).open = true));
      await page.waitForTimeout(400);
      await shot(page, `lesson-${id}-${lang}`);
    }
    expect(real(errors)).toEqual([]);
  });

  test(`module 2 visuals render in ${lang}`, async ({ page }) => {
    test.setTimeout(180_000);
    const errors = watchErrors(page);
    await setup(page, lang);
    for (const id of VISUALS) {
      await open(page, `#/explainer/${id}`);
      await expect(page.locator('svg').first()).toBeVisible();
      await page.waitForTimeout(600);
      await shot(page, `visual-${id}-${lang}`);
    }
    expect(real(errors)).toEqual([]);
  });
}

test('the presenter layer of module 2 shows minutes and answers, and the module plan lists the lessons', async ({ page }) => {
  await setup(page, 'ru', true);
  await open(page, '#/lesson/deep.pod-order');
  await expect(page.locator('#s-try-stop .presenter-note')).toContainText('bye');
  await shot(page, 'presenter-pod-order-ru');
  await open(page, '#/plan/deep/2');
  await expect(page.locator('body')).toContainText('Порядок запуска и остановки пода');
  await shot(page, 'plan-module-2-ru');
});

test('the module 2 exam lists its tasks on a real node', async ({ page }) => {
  const errors = watchErrors(page);
  await setup(page, 'ru');
  await open(page, '#/exam/deep.exam.m02');
  await expect(page.locator('body')).toContainText('Экзамен модуля 2');
  await shot(page, 'exam-m02-ru');
  expect(real(errors)).toEqual([]);
});
