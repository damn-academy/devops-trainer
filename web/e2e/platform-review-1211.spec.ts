// Platform fixes after the course reviews of 11.12.2026: the "still to do"
// line of a finished lesson, the floating feedback buttons, a quiz answer
// after a reload, and the trainer requests to the AI in the page language.
import { test, expect, type Page } from '@playwright/test';
import { open } from './helpers';

const PHONE = { width: 390, height: 844 };
const LEDE = 'Городское собрание Нордвика вчера вечером постановило построить через реку новый каменный мост и выделило на него 30 000 нордов из городской казны.';

const ru = (page: Page) => page.addInitScript(() => localStorage.setItem('dt.lang', 'ru'));
const en = (page: Page) => page.addInitScript(() => localStorage.setItem('dt.lang', 'en'));

async function writeHistoryLede(page: Page) {
  await open(page, '#/lesson/journalist-1.history');
  // A click into the field scrolls the page past the lesson text in one jump.
  const field = page.locator('#s-write textarea').first();
  await field.click();
  await field.fill(LEDE);
  await page.locator('#s-write button', { hasText: 'Проверить' }).first().click();
  await expect(page.locator('#s-write [role=status]').first()).toContainText('Зачтено');
}

test.describe('the lesson closes when its last task is done', () => {
  for (const viewport of [PHONE, { width: 1280, height: 900 }]) {
    test(`journalist history lesson, ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await ru(page);
      await writeHistoryLede(page);
      await expect(page.locator('.lesson-left')).toBeHidden();
      await expect(page.locator('.lesson-done')).toBeVisible();
    });
  }
});

test.describe('a quiz answer survives a reload', () => {
  test('the chosen option and the result come back', async ({ page }) => {
    await en(page);
    await open(page, '#/lesson/orient.inside');
    const item = page.locator('#s-quiz .quiz-item[data-kind="mcq"]').first();
    await item.scrollIntoViewIfNeeded();
    const option = item.locator('.q-option').nth(1);
    const id = await option.getAttribute('data-id');
    await option.click();
    await item.locator('.q-actions button').click();
    await expect(item.locator('.q-result')).toBeVisible();
    await page.reload();
    const again = page.locator(`#s-quiz .quiz-item[data-kind="mcq"]`).first();
    await expect(again.locator(`.q-option[data-id="${id}"] input`)).toBeChecked();
    await expect(again.locator('.q-result')).toBeVisible();
    await expect(again.locator('.q-actions button')).toBeDisabled();
  });
});

test.describe('the feedback buttons do not cover content', () => {
  for (const [route, viewport] of [
    ['#/lesson/journalist-1.numbers', PHONE],
    ['#/course/journalist-1', { width: 1366, height: 900 }],
    ['#/lesson/proofreader.orth-suffixes', { width: 1280, height: 900 }],
  ] as const) {
    test(`${route} at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await ru(page);
      await open(page, route);
      await page.waitForTimeout(800);
      const launch = page.locator('.feedback-launch');
      const box = await launch.boundingBox();
      // Either it stands in the page flow, or it floats in a free margin.
      const fixed = await launch.evaluate((el) => getComputedStyle(el).position === 'fixed');
      if (fixed && box) {
        const right = await page.evaluate(() => Math.max(...[...document.querySelectorAll('#main .lsec, #main .course-card, #main h1, #main p')].map((e) => e.getBoundingClientRect().right)));
        expect(box.x).toBeGreaterThan(right);
      }
    });
  }

  test('picking a word in the proofreading trainer shows no comment button over the logo', async ({ page }) => {
    await ru(page);
    await open(page, '#/lesson/proofreader.orth-suffixes');
    const text = page.locator('.pf-text').first();
    await text.scrollIntoViewIfNeeded();
    const word = text.locator('[data-s], span').filter({ hasText: /\p{L}{4,}/u }).first();
    await word.click();
    await expect(page.getByText('Вы выделили')).toBeVisible();
    await page.waitForTimeout(300);
    await expect(page.locator('.feedback-selection')).toBeHidden();
  });
});

test.describe('trainer requests read in the page language', () => {
  test('the rubric request of a writing task is Russian on a Russian page', async ({ page }) => {
    await ru(page);
    await writeHistoryLede(page);
    const request = page.locator('#s-write pre.nr-prompt').first();
    const text = await request.evaluate((el) => el.textContent ?? '');
    expect(text).toContain('РУБРИКА');
    expect(text).not.toMatch(/\b(You grade|STUDENT TEXT|RUBRIC)\b/);
    expect(text).toContain('{"answers":[{"q":"text","criteria":[');
  });
});
