// The part 1 and part 2 exams of csintro in a real browser: each opens in
// both languages and sits on the course page after the module that closes
// its part; in a training attempt every drawn code block passes with its
// reference solution at a desktop and a phone width, without horizontal
// overflow, and the typed-number tasks of part 1 show an answer field.

import { expect, test, type Locator, type Page } from '@playwright/test';
import { watchErrors } from './helpers';
import { PART1_TASKS } from '../src/blocks/csintro/exams/part1';
import { PART2_TASKS } from '../src/blocks/csintro/exams/part2';

test.setTimeout(400_000);

const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
const EXAMS = [
  { id: 'csintro.exam.part1', ru: 'Экзамен части 1', en: 'Part 1 exam', tasks: PART1_TASKS },
  { id: 'csintro.exam.part2', ru: 'Экзамен части 2', en: 'Part 2 exam', tasks: PART2_TASKS },
];

async function setCode(page: Page, scope: Locator, src: string): Promise<void> {
  await scope.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(src);
}

for (const e of EXAMS)
  for (const lang of ['ru', 'en'] as const)
    test(`${e.id} opens in ${lang}`, async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto(`./${lang}/exam/${e.id}`);
      await expect(page.locator('main#main h1')).toContainText(e[lang]);
      for (const bad of ['Unknown widget', 'undefined', 'NaN']) await expect(page.locator('main#main')).not.toContainText(bad);
      expect(errors.filter((x) => !ignorable(x))).toEqual([]);
    });

test('the course page shows each part exam after the module that closes its part', async ({ page }) => {
  await page.goto('./ru/course/csintro');
  for (const [n, title] of [[4, 'Экзамен части 1'], [8, 'Экзамен части 2'], [13, 'Экзамен части 3'], [16, 'Экзамен части 4'], [22, 'Экзамен части 5']] as const) {
    const mod = page.locator('section.course-module', { has: page.locator('h2', { hasText: `Модуль ${n}. ` }) });
    await expect(mod.locator('a.course-exam', { hasText: title })).toHaveCount(1);
  }
});

for (const size of [{ name: 'desktop', width: 1280, height: 900 }, { name: 'phone', width: 390, height: 844 }])
  for (const e of EXAMS)
    test(`${e.id}: the reference solutions pass in the exam blocks at ${size.name} width`, async ({ page }) => {
      const errors = watchErrors(page);
      await page.setViewportSize({ width: size.width, height: size.height });
      await page.goto(`./en/exam/${e.id}`);
      await page.getByRole('button', { name: 'Training' }).click();
      const blocks = page.locator('section.code-exam-task');
      await expect(blocks.first().locator('.cm-content')).toBeVisible({ timeout: 60_000 });
      const n = await blocks.count();
      expect(n).toBeGreaterThanOrEqual(2);
      for (let i = 0; i < n; i++) {
        const box = blocks.nth(i);
        const id = await box.getAttribute('data-task');
        const task = e.tasks.find((t) => t.id === id)!;
        expect(task, id ?? '').toBeTruthy();
        await setCode(page, box, task.pass![0]);
        await box.getByRole('button', { name: 'Check', exact: true }).click();
        await expect(box.locator('.code-verdict')).toHaveText('The solution passed the check.', { timeout: 180_000 });
      }
      if (e.id.endsWith('part1')) await expect(page.locator('.exam-tasks .mc-input').first()).toBeAttached({ timeout: 30_000 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(1);
      expect(errors.filter((x) => !ignorable(x))).toEqual([]);
    });
