// Module 1 of Kubernetes Deep Dive as live-session material: «Подробнее»
// folds, presenter mode, the plans, the module's end and the module exam. With SHOTS_DIR set, the spec
// also saves screenshots of every lesson (RU and EN, with and without
// presenter mode, the fold closed and open) and of the plans. The lesson
// machines never boot here: device memory is reported low, so the v86 steps
// wait for a click, and machine images are not fetched.

import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { open, watchErrors } from './helpers';

const SHOTS = process.env.SHOTS_DIR;
const LESSONS = ['intro', 'ns', 'pid1', 'rootfs', 'cgroups', 'net', 'boundaries', 'runtime', 'hardening', 'by-hand', 'm01.lab-script', 'm01.lab-pod', 'm01.lab-netdebug', 'm01.lab-oom', 'm01.lab-init', 'm01.lab-layers', 'm01.final'];

async function setup(page: Page, lang: 'ru' | 'en', presenter: boolean) {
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

test('deep.intro: the presenter layer is hidden for learners and shown in presenter mode', async ({ page }) => {
  const errors = watchErrors(page);
  await setup(page, 'ru', false);
  await open(page, '#/lesson/deep.intro');
  await expect(page.locator('#s-parts')).toBeVisible();
  await expect(page.locator('.presenter-note')).toHaveCount(0);
  await page.goto('./?presenter=1#/lesson/deep.intro');
  await expect(page.locator('#s-two-numbers .presenter-note')).toContainText('показывает ведущий на своей машине с Docker');
  await expect(page.locator('.presenter-badge')).toBeVisible();
  expect(errors.filter((e) => !/Failed to load resource|net::ERR/.test(e))).toEqual([]);
});

test('deep.ns: «Подробнее» is collapsed, j stops on its heading, and opening it renders its portions', async ({ page }) => {
  await setup(page, 'ru', false);
  await open(page, '#/lesson/deep.ns');
  const fold = page.locator('details.lsec-more');
  await expect(fold).toHaveCount(1);
  await expect(fold).not.toHaveAttribute('open', '');
  await expect(page.locator('#s-persist')).toHaveCount(0);
  await page.locator('#s-summary').evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('j');
  await expect(fold.locator('summary')).toBeFocused();
  await fold.locator('summary').click();
  await expect(page.locator('#s-persist')).toBeVisible();
  await expect(page.locator('#s-d-process-ns')).toBeVisible();
});

test('the lesson plan and the module plan list portions with minutes and answers', async ({ page }) => {
  await setup(page, 'ru', true);
  await open(page, '#/plan/deep.ns');
  await expect(page.locator('h1')).toContainText('План занятия');
  await expect(page.locator('.plan-table').first()).toContainText('Ответ');
  await expect(page.locator('.plan-lesson')).toHaveCount(1);
  await open(page, '#/plan/deep/1');
  await expect(page.locator('h1')).toContainText('Модуль 1. Контейнеризация изнутри');
  await expect(page.locator('.plan-lesson').first()).toBeVisible();
});

test('the course is one module that ends with the module quiz and the exam', async ({ page }) => {
  await setup(page, 'ru', false);
  await open(page, '#/course/deep');
  await expect(page.locator('.course-module h2')).toHaveCount(1);
  await expect(page.locator('.course-module h2')).toContainText('Модуль 1. Контейнеризация изнутри');
  await expect(page.locator('a[href="#/exam/deep.exam.m01"]')).toBeVisible();
  await open(page, '#/lesson/deep.m01.final');
  await expect(page.locator('#s-quiz')).toBeVisible();
  await open(page, '#/exam/deep.exam.m01');
  await expect(page.locator('h1')).toContainText('Экзамен модуля 1');
});

test.describe('screenshots', () => {
  test.skip(!SHOTS, 'SHOTS_DIR is not set');
  test.setTimeout(600_000);
  for (const lang of ['ru', 'en'] as const) {
    for (const presenter of [false, true]) {
      test(`lessons ${lang}${presenter ? ' presenter' : ''}`, async ({ page }) => {
        await setup(page, lang, presenter);
        for (const slug of LESSONS) {
          await open(page, `#/lesson/deep.${slug}`);
          await page.waitForTimeout(400);
          const name = `${lang}-deep.${slug}${presenter ? '-presenter' : ''}`;
          await shot(page, name);
          const folds = page.locator('details.lsec-more');
          if (!presenter && (await folds.count())) {
            await folds.first().scrollIntoViewIfNeeded();
            await shot(page, `${name}-more-closed`, false);
            for (let i = 0; i < (await folds.count()); i++) await folds.nth(i).locator('summary').click();
            await page.waitForTimeout(500);
            await shot(page, `${name}-more-open`);
          }
        }
        if (presenter) {
          for (const slug of ['intro', 'ns', 'cgroups']) {
            await open(page, `#/plan/deep.${slug}`);
            await shot(page, `${lang}-plan-deep.${slug}`);
          }
          await open(page, '#/plan/deep/1');
          await shot(page, `${lang}-plan-module-1`);
        }
      });
    }
    test(`course and exam ${lang}`, async ({ page }) => {
      await setup(page, lang, false);
      await open(page, '#/course/deep');
      await shot(page, `${lang}-course`);
      await open(page, '#/exam/deep.exam.m01');
      await page.waitForTimeout(400);
      await shot(page, `${lang}-exam-m01`);
    });
    test(`overview model ${lang}`, async ({ page }) => {
      await setup(page, lang, false);
      await open(page, '#/lesson/deep.intro/look-mechanisms');
      const ex = page.locator('#s-look-mechanisms');
      await ex.scrollIntoViewIfNeeded();
      await shot(page, `${lang}-mechanisms-step1`, false);
      for (let i = 0; i < 5; i++) await ex.getByRole('button', { name: lang === 'ru' ? 'Шаг вперёд' : 'Step forward' }).click();
      await ex.locator('[data-card="may"], [data-id="may"]').first().click();
      await ex.screenshot({ path: `${SHOTS}/${lang}-mechanisms-all.png`, animations: 'disabled' });
      await ex.locator('label', { hasText: lang === 'ru' ? 'Какие файлы' : 'Which files' }).first().click();
      await page.waitForTimeout(300);
      await ex.screenshot({ path: `${SHOTS}/${lang}-mechanisms-files-off.png`, animations: 'disabled' });
    });
  }
});
