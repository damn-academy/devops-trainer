// Module 4 «Пунктуация» of the proofreader profession in a real browser: the
// persona findings of 17.12.2026 that only a layout engine can show
// (editor-profession/reviews/round-2026-12-17-m4). Desktop and phone width.
import { expect, test } from '@playwright/test';

for (const [label, width, height] of [['desktop', 1366, 860], ['phone', 390, 844]] as const) {
  test.describe(label, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem('dt.lang', 'ru'));
      await page.setViewportSize({ width, height });
    });

    test('keeps the insertion caret on the line of the edit, also at the end of a line (Viktor, 3 runs of 3)', async ({ page }) => {
      await page.goto('/#/lesson/proofreader.punct-practice');
      const text = page.locator('.pf-text.tm').first();
      await expect(text.locator('.tm-tok').first()).toBeVisible();
      // The gaps after words that end a line: there the caret used to fall to the next line.
      const gaps = await text.evaluate((root) => {
        const toks = [...root.querySelectorAll('.tm-tok')];
        const out: number[] = [];
        for (let i = 1; i < toks.length - 1; i++) {
          if (!toks[i].classList.contains('tm-space')) continue;
          if (toks[i + 1].getBoundingClientRect().top > toks[i - 1].getBoundingClientRect().top + 5) out.push(i);
        }
        return out.slice(0, 3);
      });
      expect(gaps.length).toBeGreaterThan(0);
      for (const i of gaps) {
        await text.locator('.tm-tok').nth(i).click();
        await page.locator('.pf-q', { hasText: ',' }).first().click();
      }
      const off = await text.evaluate((root) =>
        [...root.querySelectorAll('.tm-ins')].map((ins) => {
          const word = ins.parentElement!.previousElementSibling!.getBoundingClientRect();
          const caret = ins.querySelector('.tm-caret')!.getBoundingClientRect();
          return { above: word.top - caret.top, below: caret.top - word.bottom };
        }),
      );
      expect(off.length).toBe(gaps.length);
      // The caret's top stays within the line box of the word before the gap.
      for (const o of off) expect(o.below).toBeLessThan(0);
    });

    test('has no reset on the timed page and keeps the clock in view', async ({ page }) => {
      await page.goto('/#/lesson/proofreader.punct-practice');
      const timed = page.locator('.pf').nth(2);
      await expect(timed.getByRole('button', { name: 'Начать вычитку на время' })).toBeVisible();
      await expect(timed.getByRole('button', { name: 'Убрать все мои правки' })).toHaveCount(0);
      await timed.getByRole('button', { name: 'Начать вычитку на время' }).click();
      await expect(timed.locator('.pf-clock')).toContainText('Осталось времени');
      expect(await timed.locator('.pf-clock').evaluate((e) => getComputedStyle(e).position)).toBe('sticky');
    });
  });
}

test('opens a text of their own for learners in clean browsers (Polina, Maxim, Viktor)', async ({ browser }) => {
  const first = new Set<string>();
  for (let i = 0; i < 10; i++) {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.addInitScript(() => localStorage.setItem('dt.lang', 'ru'));
    await page.goto('/#/lesson/proofreader.punct-complex');
    first.add((await page.locator('.pf-title').first().textContent()) ?? '');
    await context.close();
  }
  expect(first.size).toBeGreaterThan(1);
});
