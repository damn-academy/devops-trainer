// The part 5 exam of csintro in a real browser: the exam opens in both
// languages, and in a training attempt the reference solutions pass in the
// drawn blocks of the toy computer, the Python editors and the SQL editor,
// at a desktop and a phone width without horizontal overflow.

import { expect, test, type Locator, type Page } from '@playwright/test';
import { watchErrors } from './helpers';
import { PART5_MACHINES, PART5_SQL, PART5_TASKS } from '../src/blocks/csintro/exams/part5-tasks';

test.setTimeout(600_000);

const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);

async function setCode(page: Page, scope: Locator, src: string): Promise<void> {
  await scope.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(src);
}

for (const lang of ['ru', 'en'] as const)
  test(`the part 5 exam opens in ${lang}`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`./${lang}/exam/csintro.exam.part5`);
    await expect(page.locator('main#main h1')).toContainText(lang === 'ru' ? 'Экзамен части 5' : 'Part 5 exam');
    await page.getByRole('button', { name: lang === 'ru' ? 'Тренировка' : 'Training' }).click();
    await expect(page.locator('textarea.mc-asm')).toHaveCount(1, { timeout: 60_000 });
    await expect(page.locator('textarea.m22-editor')).toHaveCount(1, { timeout: 60_000 });
    for (const bad of ['Unknown widget', 'undefined', 'NaN']) await expect(page.locator('main#main')).not.toContainText(bad);
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

for (const size of [{ name: 'desktop', width: 1280, height: 900 }, { name: 'phone', width: 390, height: 844 }])
  test(`the reference solutions pass in the part 5 exam blocks at ${size.name} width`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto('./en/exam/csintro.exam.part5');
    await page.getByRole('button', { name: 'Training' }).click();
    const blocks = page.locator('section.code-exam-task');
    await expect(blocks).toHaveCount(4, { timeout: 60_000 });
    for (let i = 0; i < 4; i++) {
      const b = blocks.nth(i);
      const id = await b.getAttribute('data-task');
      const machine = PART5_MACHINES.find((x) => x.task.id === id);
      const sql = PART5_SQL.find((x) => x.id === id);
      const code = PART5_TASKS.find((x) => x.id === id);
      if (machine) {
        await b.locator('textarea.mc-asm').fill(machine.pass[0]);
        await b.getByRole('button', { name: 'Assemble into memory' }).click();
        await b.getByRole('button', { name: 'Check', exact: true }).click();
        await expect(b.locator('.mc-verdict')).toHaveClass(/ok/, { timeout: 30_000 });
      } else if (sql) {
        await expect(b.locator('textarea.m22-editor')).toBeVisible({ timeout: 60_000 });
        await b.locator('textarea.m22-editor').fill(sql.ref);
        await b.getByRole('button', { name: 'Check', exact: true }).click();
        await expect(b.locator('.m22-status')).toContainText('Correct', { timeout: 60_000 });
      } else {
        expect(code, id ?? '').toBeTruthy();
        await expect(b.locator('.cm-content')).toBeVisible({ timeout: 60_000 });
        await setCode(page, b, code!.pass![0]);
        await b.getByRole('button', { name: 'Check', exact: true }).click();
        await expect(b.locator('.code-verdict')).toHaveText('The solution passed the check.', { timeout: 180_000 });
      }
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });
