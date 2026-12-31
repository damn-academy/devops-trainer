// The csintro placement check in a real browser, modules 11-16: the key
// practical tasks are solved in their own engine widgets (code editors with
// hidden tests, the Turing machine, the lambda reducer), a solved widget
// counts on the results page, and the quiz tasks of the same modules show up
// in the run. Every other task of the run is skipped.

import { expect, test, type Locator, type Page } from '@playwright/test';
import { watchErrors } from './helpers';
import { PLACE_BALANCED } from '../src/blocks/csintro/m11/tasks';
import { PLACE_BFS } from '../src/blocks/csintro/m12/tasks';
import { PLACE_MIN_COINS } from '../src/blocks/csintro/m13/tasks';
import { PL_SWAP } from '../src/blocks/csintro/m14/machines';
import { PL_IMPLIES } from '../src/blocks/csintro/m16/defs';

test.setTimeout(600_000);

const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);

async function setCode(page: Page, scope: Locator, src: string): Promise<void> {
  await scope.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(src);
}

type Solver = { title: string; solve: (page: Page, host: Locator) => Promise<void> };

const code = (title: string, src: string): Solver => ({
  title,
  solve: async (page, host) => {
    await setCode(page, host, src);
    await host.getByRole('button', { name: 'Check', exact: true }).click();
    await expect(host.locator('.code-verdict')).toHaveText('The solution passed the check.', { timeout: 180_000 });
  },
});

const SOLVERS: Solver[] = [
  code(PLACE_BALANCED.title.en, PLACE_BALANCED.pass![0]),
  code(PLACE_BFS.title.en, PLACE_BFS.pass![0]),
  code(PLACE_MIN_COINS.title.en, PLACE_MIN_COINS.pass![0]),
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

test('the placement check credits the practical tasks of modules 11-16', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/block/csintro/placement');
  await page.locator('.level-card', { hasText: 'Intermediate' }).click();
  const solved: string[] = [];
  for (let guard = 0; guard < 200; guard++) {
    const host = page.locator('.pl-host');
    if (!(await host.isVisible().catch(() => false))) break;
    // Wait for the widget or the question to render before reading the task.
    await expect(host).not.toBeEmpty();
    // An engine widget loads lazily: read the task only once its editor is there.
    if (await host.locator('.widget-host').count()) await expect(host.locator('.widget-host').locator('.cm-content, textarea.tm-text, textarea.lm-defs').first()).toBeAttached({ timeout: 60_000 });
    const text = await host.innerText();
    const s = SOLVERS.find((x) => !solved.includes(x.title) && text.includes(x.title));
    const last = await page.getByRole('button', { name: 'Finish the check' }).isVisible();
    if (s) {
      await s.solve(page, host);
      // A solved widget takes the skip button away: the task cannot be dropped any more.
      await expect(page.getByRole('button', { name: "I don't know, skip" })).toHaveCount(0);
      solved.push(s.title);
      await page.getByRole('button', { name: last ? 'Finish the check' : 'Next' }).click();
    } else {
      await page.getByRole('button', { name: "I don't know, skip" }).click();
    }
    if (last) break;
  }
  expect(solved.sort()).toEqual(SOLVERS.map((x) => x.title).sort());
  const results = page.locator('ul.placement-results');
  await expect(results).toBeAttached();
  for (const p of [PLACE_BALANCED.prompt.en, PLACE_BFS.prompt.en, PLACE_MIN_COINS.prompt.en]) {
    const words = p.replace(/[`*]/g, '').slice(0, 40);
    await expect(results.locator('li.ok', { hasText: words })).toHaveCount(1);
  }
  await expect(results.locator('li.ok', { hasText: 'IMPLIES' })).toHaveCount(1);
  await expect(results.locator('li.ok')).toHaveCount(5);
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
