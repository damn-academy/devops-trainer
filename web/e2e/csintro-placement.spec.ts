// The csintro placement check in a real browser. The course is checked part
// by part (blocks/csintro/exams/placement.ts): the learner first chooses a
// part, then a level. The key practical tasks are solved in their own engine
// widgets (code editors with hidden tests, the Turing machine, the lambda
// reducer), a solved widget counts on the results page, and every other task
// of the run is skipped. Parts 2, 3 and 4 are run here; part 2 in Russian.

import { expect, test, type Locator, type Page } from '@playwright/test';
import { watchErrors } from './helpers';
import { PLACE_BALANCED } from '../src/blocks/csintro/m11/tasks';
import { PLACE_BFS } from '../src/blocks/csintro/m12/tasks';
import { PLACE_MIN_COINS } from '../src/blocks/csintro/m13/tasks';
import { PL_SWAP } from '../src/blocks/csintro/m14/machines';
import { PL_IMPLIES } from '../src/blocks/csintro/m16/defs';
import { PL_POSTAGE, PL_STEPS } from '../src/blocks/csintro/exams/placement';

test.setTimeout(600_000);

const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);

async function setCode(page: Page, scope: Locator, src: string): Promise<void> {
  await scope.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(src);
}

type Solver = { title: string; solve: (page: Page, host: Locator) => Promise<void> };

const code = (title: string, src: string, lang: 'ru' | 'en' = 'en'): Solver => ({
  title,
  solve: async (page, host) => {
    await setCode(page, host, src);
    await host.getByRole('button', { name: lang === 'ru' ? 'Проверить' : 'Check', exact: true }).click();
    await expect(host.locator('.code-verdict')).toHaveText(lang === 'ru' ? 'Решение прошло проверку.' : 'The solution passed the check.', { timeout: 180_000 });
  },
});

const PART3: Solver[] = [
  code(PLACE_BALANCED.title.en, PLACE_BALANCED.pass![0]),
  code(PLACE_BFS.title.en, PLACE_BFS.pass![0]),
  code(PLACE_MIN_COINS.title.en, PLACE_MIN_COINS.pass![0]),
];
const PART4: Solver[] = [
  {
    title: 'Swap the letters',
    solve: async (_page, host) => {
      await host.locator('textarea.tm-text').fill(PL_SWAP.pass[0]);
      await host.getByRole('button', { name: 'Apply the text' }).click();
      await host.getByRole('button', { name: 'Check', exact: true }).click();
      await expect(host.locator('.tm-verdict')).toHaveClass(/ok/, { timeout: 60_000 });
    },
  },
  {
    title: 'Implication',
    solve: async (_page, host) => {
      await host.locator('textarea.lm-defs').fill(PL_IMPLIES.pass[0]);
      await host.getByRole('button', { name: 'Check', exact: true }).click();
      await expect(host.locator('.lm-verdict')).toHaveClass(/ok/, { timeout: 60_000 });
    },
  },
];

const UI = {
  en: { level: 'Intermediate', next: 'Next', finish: 'Finish the check', skip: "I don't know, skip" },
  ru: { level: 'Средний', next: 'Дальше', finish: 'Завершить проверку', skip: 'Не знаю, пропустить' },
};

/** Runs the check of one part at the intermediate level, solving the tasks of `solvers` and skipping the rest. */
async function runPart(page: Page, lang: 'ru' | 'en', part: string, solvers: Solver[]): Promise<Locator> {
  const ui = UI[lang];
  await page.goto(`./${lang}/block/csintro/placement`);
  await expect(page.locator('.level-card[data-part]')).toHaveCount(6);
  await page.locator(`.level-card[data-part="${part}"]`).click();
  await page.locator('.level-card', { hasText: ui.level }).click();
  const solved: string[] = [];
  let count = 0;
  for (let guard = 0; guard < 30; guard++) {
    const host = page.locator('.pl-host');
    if (!(await host.isVisible().catch(() => false))) break;
    count++;
    // Wait for the widget or the question to render before reading the task.
    await expect(host).not.toBeEmpty();
    // An engine widget loads lazily: read the task only once its editor is there.
    if (await host.locator('.widget-host').count()) await expect(host.locator('.widget-host').locator('.cm-content, textarea.tm-text, textarea.lm-defs').first()).toBeAttached({ timeout: 60_000 });
    const text = await host.innerText();
    const s = solvers.find((x) => !solved.includes(x.title) && text.includes(x.title));
    const last = await page.getByRole('button', { name: ui.finish }).isVisible();
    if (s) {
      await s.solve(page, host);
      // A solved widget takes the skip button away: the task cannot be dropped any more.
      await expect(page.getByRole('button', { name: ui.skip })).toHaveCount(0);
      solved.push(s.title);
      await page.getByRole('button', { name: last ? ui.finish : ui.next }).click();
    } else {
      await page.getByRole('button', { name: ui.skip }).click();
    }
    if (last) break;
  }
  // One attempt of a part check has 5–10 tasks.
  expect(count).toBeGreaterThanOrEqual(5);
  expect(count).toBeLessThanOrEqual(10);
  expect(solved.sort()).toEqual(solvers.map((x) => x.title).sort());
  const results = page.locator('ul.placement-results');
  await expect(results).toBeAttached();
  await expect(results.locator('li.ok')).toHaveCount(solvers.length);
  return results;
}

test('the check of part 3 credits the practical tasks of modules 11-13', async ({ page }) => {
  const errors = watchErrors(page);
  const results = await runPart(page, 'en', 'part3', PART3);
  for (const p of [PLACE_BALANCED.prompt.en, PLACE_BFS.prompt.en, PLACE_MIN_COINS.prompt.en]) {
    const words = p.replace(/[`*]/g, '').slice(0, 40);
    await expect(results.locator('li.ok', { hasText: words })).toHaveCount(1);
  }
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the check of part 4 credits the machine and the reducer', async ({ page }) => {
  const errors = watchErrors(page);
  const results = await runPart(page, 'en', 'part4', PART4);
  await expect(results.locator('li.ok', { hasText: 'IMPLIES' })).toHaveCount(1);
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the check of part 2 in Russian credits the function and the recursive function', async ({ page }) => {
  const errors = watchErrors(page);
  await runPart(page, 'ru', 'part2', [code(PL_POSTAGE.title.ru, PL_POSTAGE.pass![0], 'ru'), code(PL_STEPS.title.ru, PL_STEPS.pass![0], 'ru')]);
  // A return to the page shows the last result; from there the learner goes back to the choice of parts.
  await page.goto('./ru/block/csintro/placement');
  await page.locator('details.pl-details summary').click();
  await page.getByRole('button', { name: 'Выбрать новую проверку' }).click();
  await expect(page.locator('h1')).toContainText('Часть 2');
  await page.getByRole('button', { name: 'Выбрать другую часть' }).click();
  await expect(page.locator('.level-card[data-part]')).toHaveCount(6);
  await expect(page.locator('.level-card[data-part="part1"]')).toBeEnabled();
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
