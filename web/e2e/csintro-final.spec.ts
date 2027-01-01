// The final exam of csintro in a real browser: the exam opens in both
// languages, and in a training attempt the reference solutions pass in every
// practical block drawn (four code editors, one machine block and one
// reducer block) at a desktop and a phone width without horizontal overflow.

import { expect, test, type Locator, type Page } from '@playwright/test';
import { watchErrors } from './helpers';
import { FINAL_CODE_TASKS, FINAL_LAMBDA_SETS, FINAL_TM_SETS } from '../src/blocks/csintro/exams/final-tasks';

test.setTimeout(600_000);

const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);

async function setCode(page: Page, scope: Locator, src: string): Promise<void> {
  await scope.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(src);
}

for (const lang of ['ru', 'en'] as const)
  test(`the final exam opens in ${lang}`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`./${lang}/exam/csintro.exam.final`);
    await expect(page.locator('main#main h1')).toContainText(lang === 'ru' ? 'Итоговый экзамен курса' : 'The final exam of the course');
    for (const bad of ['Unknown widget', 'undefined', 'NaN']) await expect(page.locator('main#main')).not.toContainText(bad);
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

for (const size of [{ name: 'desktop', width: 1280, height: 900 }, { name: 'phone', width: 390, height: 844 }])
  test(`the reference solutions pass in the final exam blocks at ${size.name} width`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto('./en/exam/csintro.exam.final');
    await page.getByRole('button', { name: 'Training' }).click();

    const code = page.locator('section.code-exam-task', { has: page.locator('.cm-content') });
    await expect(code).toHaveCount(4, { timeout: 60_000 });
    for (let i = 0; i < 4; i++) {
      const w = code.nth(i);
      const id = await w.getAttribute('data-task');
      const task = FINAL_CODE_TASKS.find((t) => t.id === id);
      expect(task, `code block ${id}`).toBeTruthy();
      await setCode(page, w, task!.pass![0]);
      await w.getByRole('button', { name: 'Check', exact: true }).click();
      await expect(w.locator('.code-verdict')).toHaveText('The solution passed the check.', { timeout: 180_000 });
    }

    const tm = page.locator('section.code-exam-task', { has: page.locator('textarea.tm-text') });
    await expect(tm).toHaveCount(1);
    const tmId = await tm.getAttribute('data-task');
    const machine = FINAL_TM_SETS.find((s) => s.task.id === tmId)!;
    await tm.locator('textarea.tm-text').fill(machine.pass[0]);
    await tm.getByRole('button', { name: 'Apply the text' }).click();
    await tm.getByRole('button', { name: 'Check', exact: true }).click();
    await expect(tm.locator('.tm-verdict')).toHaveClass(/ok/, { timeout: 60_000 });

    const lam = page.locator('section.code-exam-task', { has: page.locator('textarea.lm-defs') });
    await expect(lam).toHaveCount(1);
    const lamId = await lam.getAttribute('data-task');
    const def = FINAL_LAMBDA_SETS.find((s) => s.task.id === lamId)!;
    await lam.locator('textarea.lm-defs').fill(def.pass[0]);
    await lam.getByRole('button', { name: 'Check', exact: true }).click();
    await expect(lam.locator('.lm-verdict')).toHaveClass(/ok/, { timeout: 60_000 });

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });
