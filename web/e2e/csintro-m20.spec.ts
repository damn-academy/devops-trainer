// Module 20 of csintro «Языки и трансляция» in a real browser: every lesson
// opens in both languages; the parser scene opens drawn and steps at a
// desktop and a phone width (screenshots with CSINTRO_SHOTS=<dir>); the
// compiled program shows in the toy computer; the lab passes both goals with
// the reference solutions; the module exam mounts its editors.

import { expect, test } from '@playwright/test';
import { LAB_CALC, LAB_COMPILE } from '../src/blocks/csintro/m20/tasks';
import { ignorable, lessonsOpen, noOverflow, setCode, shot, SIZES, stepScene } from './csintro-w4b-shared';
import { watchErrors } from './helpers';

test.setTimeout(600_000);

const LESSONS = ['syntax-semantics', 'parsing', 'compile-interpret', 'paradigms', 'm20.lab-calc', 'm20.final'].map((s) => `csintro.${s}`);

for (const lang of ['ru', 'en'] as const)
  test(`every module 20 lesson opens in ${lang}`, async ({ page }) => {
    const errors = watchErrors(page);
    await lessonsOpen(page, lang, LESSONS);
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

for (const size of SIZES)
  test(`the parser scene steps and fits, the toy computer shows the program (${size.name})`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    const errors = watchErrors(page);
    await stepScene(page, 'csintro.parsing', 'parser', 4, `m20-parser-${size.name}`);
    await page.goto('./en/lesson/csintro.compile-interpret');
    const m = page.locator('#s-compiled');
    await m.scrollIntoViewIfNeeded();
    await expect(m).toContainText('LOAD');
    await shot(m, `m20-compiled-${size.name}`);
    await noOverflow(page, 'compiled');
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('the lab passes both goals', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csintro.m20.lab-calc');
  for (const [sec, task] of [['calc', LAB_CALC], ['compile', LAB_COMPILE]] as const) {
    const w = page.locator(`#s-${sec}`);
    await w.scrollIntoViewIfNeeded();
    await setCode(page, w, task.pass![0]);
    await w.getByRole('button', { name: 'Check', exact: true }).click();
    await expect(w.locator('.code-verdict')).toHaveText('The solution passed the check.', { timeout: 240_000 });
    await expect(w.locator('.code-goal-list li.done')).toHaveCount(1);
  }
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module 20 exam mounts its code editors', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/exam/csintro.exam.m20');
  await page.getByRole('button', { name: 'Training' }).click();
  await expect(page.locator('.code .cm-content').first()).toBeVisible({ timeout: 60_000 });
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
