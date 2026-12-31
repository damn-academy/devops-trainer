// The machine, Turing machine and lambda widgets in a real browser, on their
// hidden showcase lessons, at 1280 px and on a 390 px phone: the controls
// work, the captions are full sentences, the checks pass with the reference
// solutions, nothing overflows the page, and the console stays clean.
// ENGINE_SHOTS=<dir> saves screenshots.

import { expect, test, type Page } from '@playwright/test';
import { MAX_REFERENCE } from '../src/blocks/machine-demo/tasks';
import { ADD_REFERENCE } from '../src/blocks/tm-demo/tasks';
import { OR_REFERENCE } from '../src/blocks/lambda-demo/tasks';
import { watchErrors } from './helpers';

test.setTimeout(180_000);

const shot = async (page: Page, name: string) => {
  if (process.env.ENGINE_SHOTS) await page.screenshot({ path: `${process.env.ENGINE_SHOTS}/${name}.png`, fullPage: false });
};

async function noOverflow(page: Page): Promise<void> {
  const over = await page.evaluate(() => {
    const w = document.documentElement.clientWidth;
    const wide = [...document.querySelectorAll('main *')].filter((e) => e.getBoundingClientRect().right > w + 1 && !e.closest('.tm-tape, .mc-mem, .tm-tablebox, .lm-line, .mc-chain'));
    return { by: document.documentElement.scrollWidth - w, wide: wide.slice(0, 5).map((e) => `${e.tagName}.${e.className}`) };
  });
  expect(over.by, over.wide.join(' ')).toBeLessThanOrEqual(1);
}

for (const width of [1280, 390]) {
  test.describe(`at ${width} px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test('machine: phases, self-modification, a check and the Baby', async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto('./en/lesson/machine-demo.tour');
      const sum = page.locator('.mc').filter({ hasText: 'The sum of the numbers from 1 to 10' });
      await expect(sum.locator('.mc-caption')).toContainText('The machine is ready');
      await sum.getByRole('button', { name: 'One phase' }).click();
      await expect(sum.locator('.mc-caption')).toContainText('Fetch:');
      await sum.getByRole('button', { name: 'One phase' }).click();
      await expect(sum.locator('.mc-caption')).toContainText('Decode:');
      await sum.getByRole('button', { name: 'One phase' }).click();
      await sum.scrollIntoViewIfNeeded();
      await shot(page, `machine-phases-${width}`);
      await sum.getByRole('button', { name: 'Back' }).click();
      await sum.getByRole('button', { name: 'Run to halt' }).click();
      await expect(sum.locator('.mc-io')).toContainText('55');

      const self = page.locator('.mc').filter({ hasText: 'A program that changes its own instruction' });
      await self.getByRole('button', { name: 'Run to halt' }).click();
      await expect(self.locator('.mc-io')).toContainText('10');

      const task = page.locator('.mc').filter({ hasText: 'Task: the larger of two numbers' });
      await task.locator('textarea.mc-asm').fill(MAX_REFERENCE);
      await task.getByRole('button', { name: 'Check' }).click();
      await expect(task.locator('.mc-verdict')).toHaveClass(/ok/);

      const baby = page.locator('.mc').filter({ hasText: 'Kilburn’s program on the Manchester Baby' });
      await baby.getByRole('button', { name: 'Run to halt' }).click();
      await expect(baby.locator('.mc-caption')).toContainText('2,097,157', { timeout: 60_000 });
      await baby.scrollIntoViewIfNeeded();
      await shot(page, `machine-baby-${width}`);
      await noOverflow(page);
      expect(errors).toEqual([]);
    });

    test('tm: Turing 1936, a check, the universal machine and BB(5)', async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto('./en/lesson/tm-demo.tour');
      const tur = page.locator('.tm').filter({ hasText: 'Turing’s first machine, 1936' });
      await tur.getByRole('button', { name: 'Step', exact: true }).click();
      await expect(tur.locator('.tm-caption')).toContainText('In the state “b” the machine sees blank, writes «0», moves right and goes to “c”.');
      for (let i = 0; i < 5; i++) await tur.getByRole('button', { name: 'Step', exact: true }).click();
      await tur.scrollIntoViewIfNeeded();
      await shot(page, `tm-turing-${width}`);
      await tur.getByRole('button', { name: 'Back' }).click();
      await expect(tur.locator('.tm-counters')).toContainText('Steps: 5');

      const add = page.locator('.tm').filter({ hasText: 'Task: addition in unary notation' });
      await add.locator('textarea.tm-text').fill(ADD_REFERENCE);
      await add.getByRole('button', { name: 'Apply the text' }).click();
      await expect(add.locator('.tm-table tbody tr')).toHaveCount(5);
      await add.getByRole('button', { name: 'Check' }).click();
      await expect(add.locator('.tm-verdict')).toHaveClass(/ok/);

      const utm = page.locator('.tm').filter({ hasText: 'The universal machine' }).first();
      await utm.getByRole('button', { name: 'Step of the simulated machine' }).click();
      await expect(utm.locator('.tm-stats')).toContainText('Steps of the simulated one: 1');
      await utm.scrollIntoViewIfNeeded();
      await shot(page, `tm-utm-${width}`);

      const bb = page.locator('.tm').filter({ hasText: 'Busy beavers' });
      await bb.locator('select').selectOption({ index: 3 });
      await bb.getByRole('button', { name: 'Run to halt' }).click();
      await expect(bb.locator('.tm-stats')).toContainText('47,176,870', { timeout: 120_000 });
      await expect(bb.locator('.tm-stats')).toContainText('Ones on the tape: 4,098');
      await bb.scrollIntoViewIfNeeded();
      await shot(page, `tm-bb5-${width}`);
      await noOverflow(page);
      expect(errors).toEqual([]);
    });

    test('lambda: PLUS 2 3, renaming, Ω and a check', async ({ page }) => {
      const errors = watchErrors(page);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('./en/lesson/lambda-demo.tour');
      const plus = page.locator('.lm').filter({ hasText: 'Two plus three' });
      await plus.getByRole('button', { name: 'Step', exact: true }).click();
      await expect(plus.locator('.lm-caption')).toContainText('The definition PLUS was unfolded');
      await plus.scrollIntoViewIfNeeded();
      await shot(page, `lambda-plus-${width}`);
      await plus.getByRole('button', { name: 'To normal form' }).click();
      await expect(plus.locator('.lm-caption')).toContainText('This is 5');

      const cap = page.locator('.lm').filter({ hasText: 'Renaming before substitution' });
      await cap.locator('.lm-redex').first().click();
      await expect(cap.locator('.lm-caption')).toContainText('was first renamed');

      const ord = page.locator('.lm').filter({ hasText: 'Two orders of evaluation' });
      await ord.getByRole('button', { name: 'To normal form' }).click();
      await expect(ord.locator('.lm-caption')).toContainText('reduces to itself forever');
      await ord.getByRole('radio', { name: 'normal order' }).check();
      await ord.getByRole('button', { name: 'Reset' }).click();
      await ord.getByRole('button', { name: 'To normal form' }).click();
      await expect(ord.locator('.lm-line')).toHaveText('I');
      await expect(ord.locator('.lm-caption')).toContainText('This is I');

      const or = page.locator('.lm').filter({ hasText: 'Task: logical OR' });
      await or.locator('textarea.lm-defs').fill(OR_REFERENCE);
      await or.getByRole('button', { name: 'Check' }).click();
      await expect(or.locator('.lm-verdict')).toHaveClass(/ok/);
      await or.scrollIntoViewIfNeeded();
      await shot(page, `lambda-or-${width}`);
      await noOverflow(page);
      expect(errors).toEqual([]);
    });
  });
}

test('the Russian showcases mount every widget with Russian captions', async ({ page }) => {
  const errors = watchErrors(page);
  for (const [path, sel, count, ready] of [
    ['machine-demo.tour', '.mc', 4, 'Машина готова'],
    ['tm-demo.tour', '.tm', 6, 'Нажмите «Шаг»'],
    ['lambda-demo.tour', '.lm', 5, 'Щёлкните по подсвеченному редексу'],
  ] as const) {
    await page.goto(`./ru/lesson/${path}`);
    await expect(page.locator(sel)).toHaveCount(count);
    await expect(page.locator(sel).first()).toContainText(ready);
  }
  expect(errors).toEqual([]);
});
