// Module 22 of csintro «Данные и безопасность» in a real browser: every
// lesson opens in both languages; the SQL widget opens with the starting
// query already answered, rejects a wrong query and accepts the reference;
// the avalanche and paint scenes open drawn and step at a desktop and a
// phone width (screenshots with CSINTRO_SHOTS=<dir>); the salted password
// task passes; the module exam mounts the SQL widget and the code editors.

import { expect, test } from '@playwright/test';
import { HASH_PASSWORD, SQL_JOIN } from '../src/blocks/csintro/m22/tasks';
import { ignorable, lessonsOpen, noOverflow, passCode, shot, SIZES, stepScene } from './csintro-w4b-shared';
import { watchErrors } from './helpers';

test.setTimeout(600_000);

const LESSONS = ['databases', 'crypto-hash', 'public-key', 'm22.final'].map((s) => `csintro.${s}`);

for (const lang of ['ru', 'en'] as const)
  test(`every module 22 lesson opens in ${lang}`, async ({ page }) => {
    const errors = watchErrors(page);
    await lessonsOpen(page, lang, LESSONS);
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

for (const size of SIZES)
  test(`the SQL widget answers and checks, the scenes step and fit (${size.name})`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    const errors = watchErrors(page);
    await page.goto('./en/lesson/csintro.databases');
    const w = page.locator('#s-join');
    await w.scrollIntoViewIfNeeded();
    await expect(w.locator('.m22-result table')).toBeVisible({ timeout: 60_000 });
    await expect(w.locator('.m22-result caption')).toContainText('Rows in the answer: 6');
    await w.getByRole('button', { name: 'Check', exact: true }).click();
    await expect(w.locator('.m22-status')).toContainText('column');
    await w.locator('textarea.m22-editor').fill(SQL_JOIN.ref);
    await w.getByRole('button', { name: 'Check', exact: true }).click();
    await expect(w.locator('.m22-status')).toContainText('Correct');
    await shot(w, `m22-sql-${size.name}`);
    await noOverflow(page, 'sql');
    await stepScene(page, 'csintro.crypto-hash', 'avalanche', 2, `m22-avalanche-${size.name}`);
    await stepScene(page, 'csintro.public-key', 'paint', 3, `m22-paint-${size.name}`);
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('the salted password task passes', async ({ page }) => {
  const errors = watchErrors(page);
  await passCode(page, 'csintro.crypto-hash', 'hash-password', HASH_PASSWORD.pass![0]);
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module 22 exam mounts the SQL widget and the code editors', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/exam/csintro.exam.m22');
  await page.getByRole('button', { name: 'Training' }).click();
  await expect(page.locator('textarea.m22-editor').first()).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.code .cm-content').first()).toBeVisible({ timeout: 60_000 });
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
