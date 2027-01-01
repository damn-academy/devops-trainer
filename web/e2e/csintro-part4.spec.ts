// The part 4 exam of csintro in a real browser: the exam opens in both
// languages, the training attempt mounts one machine block and one reducer
// block, and the reference solutions pass in them at a desktop and a phone
// width without horizontal overflow.

import { expect, test } from '@playwright/test';
import { watchErrors } from './helpers';
import { P4_ADD, P4_NAND, P4_PARITY, P4_TRIPLE } from '../src/blocks/csintro/exams/part4-tasks';

test.setTimeout(300_000);

const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);

for (const lang of ['ru', 'en'] as const)
  test(`the part 4 exam opens in ${lang}`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`./${lang}/exam/csintro.exam.part4`);
    await expect(page.locator('main#main h1')).toContainText(lang === 'ru' ? 'Экзамен части 4' : 'Part 4 exam');
    for (const bad of ['Unknown widget', 'undefined', 'NaN']) await expect(page.locator('main#main')).not.toContainText(bad);
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

for (const size of [{ name: 'desktop', width: 1280, height: 900 }, { name: 'phone', width: 390, height: 844 }])
  test(`the reference solutions pass in the exam blocks at ${size.name} width`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto('./en/exam/csintro.exam.part4');
    await page.getByRole('button', { name: 'Training' }).click();
    const tm = page.locator('section.code-exam-task', { has: page.locator('textarea.tm-text') });
    await expect(tm).toHaveCount(1, { timeout: 60_000 });
    const tmSet = (await tm.getAttribute('data-task')) === P4_ADD.task.id ? P4_ADD : P4_PARITY;
    await tm.locator('textarea.tm-text').fill(tmSet.pass[0]);
    await tm.getByRole('button', { name: 'Apply the text' }).click();
    await tm.getByRole('button', { name: 'Check', exact: true }).click();
    await expect(tm.locator('.tm-verdict')).toHaveClass(/ok/, { timeout: 60_000 });
    const lam = page.locator('section.code-exam-task', { has: page.locator('textarea.lm-defs') });
    await expect(lam).toHaveCount(1);
    const lamSet = (await lam.getAttribute('data-task')) === P4_TRIPLE.task.id ? P4_TRIPLE : P4_NAND;
    await lam.locator('textarea.lm-defs').fill(lamSet.pass[0]);
    await lam.getByRole('button', { name: 'Check', exact: true }).click();
    await expect(lam.locator('.lm-verdict')).toHaveClass(/ok/, { timeout: 60_000 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });
