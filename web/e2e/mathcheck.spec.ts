// The mathcheck widgets in a real browser, on the hidden showcase lesson, at
// 1280 px and on a 390 px touch phone: KaTeX draws the formulas with MathML
// for screen readers, the formula field and the text field give one answer,
// the phone keyboard opens with the task's layouts, the checks pass and fail
// as they should with the explanation of a known mistake, the quiz item
// `math` works, nothing overflows, and the console stays clean.
// ENGINE_SHOTS=<dir> saves screenshots.

import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';

test.setTimeout(120_000);

const shot = async (page: Page, name: string) => {
  if (process.env.ENGINE_SHOTS) await page.screenshot({ path: `${process.env.ENGINE_SHOTS}/${name}.png`, fullPage: false });
};

async function noOverflow(page: Page): Promise<void> {
  const over = await page.evaluate(() => {
    const w = document.documentElement.clientWidth;
    const wide = [...document.querySelectorAll('main *')].filter((e) => e.getBoundingClientRect().right > w + 1 && !e.closest('.katex-display, .mc-preview, .mc-tex-display, math-field, .katex-mathml'));
    return { by: document.documentElement.scrollWidth - w, wide: wide.slice(0, 5).map((e) => `${e.tagName}.${e.className}`) };
  });
  expect(over.by, over.wide.join(' ')).toBeLessThanOrEqual(1);
}

const task = (page: Page, title: string) => page.locator('.mc').filter({ has: page.locator('.mc-title', { hasText: title }) });

for (const phone of [false, true]) {
  test.describe(phone ? 'phone 390 px' : 'desktop 1280 px', () => {
    test.use(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 900 } });

    test('formulas, the two fields, checks with mistakes and hints, the quiz item', async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto('./ru/lesson/mathcheck-demo.tour');

      // KaTeX: the displayed formula and the formulas inside prompts, each with MathML.
      const formula = page.locator('.mc-formula .katex-display');
      await expect(formula).toBeVisible();
      await expect(page.locator('.mc-formula .katex-mathml math')).toHaveCount(1);
      await expect(task(page, 'Логарифм квадрата').locator('.mc-prompt .katex').first()).toBeVisible();
      // Text sections of a lesson with math: true are typeset too.
      await expect(page.locator('#s-points .katex').first()).toBeVisible();
      await expect(page.locator('#s-points')).not.toContainText('$');

      const log = task(page, 'Логарифм квадрата');
      await log.scrollIntoViewIfNeeded();
      await expect(log.locator('math-field')).toBeVisible({ timeout: 30_000 });
      const text = log.locator('input.mc-text');
      await text.fill('2 ln(x)');
      // The preview shows how the answer was read, in KaTeX.
      await expect(log.locator('.mc-preview .katex')).toBeVisible();
      await log.getByRole('button', { name: 'Проверить' }).click();
      await expect(log.locator('.mc-result')).toHaveClass(/err/);
      await expect(log.locator('.mc-why')).toContainText('верно только при');
      await shot(page, `mathcheck-mistake-${phone ? 390 : 1280}`);
      await text.fill('2 ln|x|');
      await text.press('Enter');
      await expect(log.locator('.mc-result')).toHaveClass(/ok/);

      // The formula field: what is typed there appears in the text field, and the other way round.
      const sin = task(page, 'Синус двойного угла');
      await sin.scrollIntoViewIfNeeded();
      const field = sin.locator('math-field');
      await expect(field).toBeVisible();
      // MathLive takes a moment after mounting before a click focuses the field.
      await expect.poll(async () => { await field.click(); return page.evaluate(() => document.activeElement?.tagName); }, { timeout: 10_000 }).toBe('MATH-FIELD');
      if (phone) {
        // The touch keyboard opens with the task's layouts: variables, functions and numbers.
        const kbd = page.locator('.ML__keyboard');
        await expect(kbd).toBeVisible({ timeout: 10_000 });
        await expect(kbd.getByText('f(x)', { exact: true }).first()).toBeVisible();
        await shot(page, 'mathcheck-keyboard-390');
      }
      await page.keyboard.type('2sin(x)');
      await expect(sin.locator('input.mc-text')).toHaveValue(/2\s*sin/);
      await sin.getByRole('button', { name: 'Проверить' }).click();
      await expect(sin.locator('.mc-result')).toHaveClass(/err/);
      // A wrong answer shows the point where the values differ and the first hint.
      await expect(sin.locator('.mc-why')).toContainText('ваш ответ равен');
      await expect(sin.locator('.mc-hint')).toHaveCount(1);
      if (phone) await page.locator('.ML__keyboard [data-command*="hideVirtualKeyboard"], .ML__keyboard .action.hide-keyboard').first().click().catch(() => {});
      await sin.locator('input.mc-text').fill('2 sin x cos x');
      await sin.getByRole('button', { name: 'Проверить' }).click();
      await expect(sin.locator('.mc-result')).toHaveClass(/ok/);
      // Text typed in the text field is shown in the formula field.
      await expect.poll(() => field.evaluate((el) => (el as unknown as { value: string }).value)).toMatch(/\\sin/);

      // A generated task: its numbers are in the prompt, and another variant changes them.
      const prod = task(page, 'Производная произведения');
      await prod.scrollIntoViewIfNeeded();
      const before = await prod.locator('.mc-prompt').innerText();
      await prod.getByRole('button', { name: 'Другой вариант' }).click();
      await expect.poll(() => prod.locator('.mc-prompt').innerText()).not.toBe(before);

      // A matrix answer and an interval answer through the text field.
      const mat = task(page, 'Произведение матриц');
      await mat.locator('input.mc-text').fill('[[2, 1], [4, 3]]');
      await mat.getByRole('button', { name: 'Проверить' }).click();
      await expect(mat.locator('.mc-result')).toHaveClass(/ok/);
      const iv = task(page, 'Решение неравенства');
      await iv.locator('input.mc-text').fill('(-inf; -1] ∪ [2; inf)');
      await iv.getByRole('button', { name: 'Проверить' }).click();
      await expect(iv.locator('.mc-result')).toHaveClass(/err/);

      // The quiz item of kind math.
      const q = page.locator('.quiz-item[data-kind="math"]').first();
      await q.scrollIntoViewIfNeeded();
      await expect(q.locator('.q-prompt .katex').first()).toBeVisible();
      await q.locator('input.mc-text').fill('3x^3 - 4');
      await q.getByRole('button', { name: 'Проверить' }).click();
      await expect(q.locator('.q-result')).toHaveClass(/err/);
      await expect(q.locator('.q-why').first()).toContainText('не уменьшен на единицу');
      await expect(q.locator('.q-why .katex').first()).toBeVisible();
      await shot(page, `mathcheck-quiz-${phone ? 390 : 1280}`);

      await noOverflow(page);
      expect(errors).toEqual([]);
    });
  });
}

test('the English page reads the same answers with a decimal point', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/mathcheck-demo.tour');
  const garden = task(page, 'A false alarm');
  await garden.locator('input.mc-text').fill('0.64');
  await garden.getByRole('button', { name: 'Check' }).click();
  await expect(garden.locator('.mc-result')).toHaveClass(/ok/);
  const exact = task(page, 'An exact probability');
  await exact.locator('input.mc-text').fill('0.333');
  await exact.getByRole('button', { name: 'Check' }).click();
  await expect(exact.locator('.mc-why')).toContainText('approximation');
  expect(errors).toEqual([]);
});
