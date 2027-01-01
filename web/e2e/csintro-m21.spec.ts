// Module 21 of csintro «Искусственный интеллект» in a real browser: every
// lesson opens in both languages; the game tree, perceptron and small
// network scenes open drawn and step at a desktop and a phone width
// (screenshots with CSINTRO_SHOTS=<dir>); the perceptron training passes
// the hidden-point check; the module exam mounts its editors.

import { expect, test } from '@playwright/test';
import { TRAIN } from '../src/blocks/csintro/m21/tasks';
import { ignorable, lessonsOpen, passCode, SIZES, stepScene } from './csintro-w4b-shared';
import { watchErrors } from './helpers';

test.setTimeout(600_000);

const LESSONS = ['ai-search', 'machine-learning', 'neural-networks', 'language-models', 'm21.final'].map((s) => `csintro.${s}`);

for (const lang of ['ru', 'en'] as const)
  test(`every module 21 lesson opens in ${lang}`, async ({ page }) => {
    const errors = watchErrors(page);
    await lessonsOpen(page, lang, LESSONS);
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

for (const size of SIZES)
  test(`the module 21 scenes step and fit (${size.name})`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    const errors = watchErrors(page);
    await stepScene(page, 'csintro.ai-search', 'gametree', 3, `m21-gametree-${size.name}`);
    await stepScene(page, 'csintro.machine-learning', 'perceptron', 4, `m21-perceptron-${size.name}`);
    await stepScene(page, 'csintro.neural-networks', 'overfit', 4, `m21-overfit-${size.name}`);
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('the reference training passes the hidden-point check', async ({ page }) => {
  const errors = watchErrors(page);
  await passCode(page, 'csintro.machine-learning', 'train', TRAIN.pass![0]);
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module 21 exam mounts its code editors', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/exam/csintro.exam.m21');
  await page.getByRole('button', { name: 'Training' }).click();
  await expect(page.locator('.code .cm-content').first()).toBeVisible({ timeout: 60_000 });
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
