// The part 3 exam of csintro in a real browser: the exam opens in both
// languages with the map picture of the drawn map task loaded, and in a
// training attempt the reference solution passes in every drawn code block,
// at a desktop and a phone width without horizontal overflow.

import { expect, test, type Locator, type Page } from '@playwright/test';
import { watchErrors } from './helpers';
import { PART3_TASKS } from '../src/blocks/csintro/exams/part3-tasks';

test.setTimeout(600_000);

const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);

async function setCode(page: Page, scope: Locator, src: string): Promise<void> {
  await scope.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(src);
}

for (const lang of ['ru', 'en'] as const)
  test(`the part 3 exam opens in ${lang} with the map picture`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`./${lang}/exam/csintro.exam.part3`);
    await expect(page.locator('main#main h1')).toContainText(lang === 'ru' ? 'Экзамен части 3' : 'Part 3 exam');
    await page.getByRole('button', { name: lang === 'ru' ? 'Тренировка' : 'Training' }).click();
    const map = page.locator('img[src*="part3-map.svg"]');
    await expect(map).toBeVisible({ timeout: 60_000 });
    expect(await map.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    for (const bad of ['Unknown widget', 'undefined', 'NaN']) await expect(page.locator('main#main')).not.toContainText(bad);
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

for (const size of [{ name: 'desktop', width: 1280, height: 900 }, { name: 'phone', width: 390, height: 844 }])
  test(`the reference solutions pass in the part 3 exam blocks at ${size.name} width`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto('./en/exam/csintro.exam.part3');
    await page.getByRole('button', { name: 'Training' }).click();
    const blocks = page.locator('section.code-exam-task');
    await expect(blocks.first().locator('.cm-content')).toBeVisible({ timeout: 60_000 });
    const n = await blocks.count();
    expect(n).toBe(4);
    for (let i = 0; i < n; i++) {
      const b = blocks.nth(i);
      const id = await b.getAttribute('data-task');
      const task = PART3_TASKS.find((x) => x.id === id);
      expect(task, id ?? '').toBeTruthy();
      await setCode(page, b, task!.pass![0]);
      await b.getByRole('button', { name: 'Check', exact: true }).click();
      await expect(b.locator('.code-verdict')).toHaveText('The solution passed the check.', { timeout: 180_000 });
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });
