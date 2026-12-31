// The course «Введение в информатику» (csintro) in a real browser: every
// built lesson opens in both languages without errors, the living models
// draw, the warehouse lab passes both its goals with a correct program, and
// the module exams mount one editor per drawn code task.

import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';

test.setTimeout(300_000);

const LESSONS = [
  'first-program', 'first-error', 'what-is-computation', 'course-map', 'm01.lab-warehouse', 'm01.final',
  'bit', 'binary', 'hex', 'binary-addition', 'twos-complement', 'bitwise', 'm02.lab-weather', 'm02.final',
  'values-types', 'variables', 'branching', 'loops', 'debugging', 'm05.lab-depot', 'm05.lab-guess', 'm05.final',
  'functions', 'call-stack', 'decomposition', 'testing', 'babbage-lovelace', 'm06.lab-timetable', 'm06.final',
].map((s) => `csintro.${s}`);

const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);

async function setCode(page: Page, scope: ReturnType<Page['locator']>, src: string): Promise<void> {
  await scope.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(src);
}

for (const lang of ['ru', 'en'] as const)
  test(`every built lesson opens in ${lang}`, async ({ page }) => {
    const errors = watchErrors(page);
    for (const id of LESSONS) {
      await page.goto(`./${lang}/lesson/${id}`);
      await expect(page.locator('main#main h1')).toBeVisible();
      await expect(page.locator('main#main')).not.toContainText('Unknown widget');
      await expect(page.locator('main#main')).not.toContainText('undefined');
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('the rule machine and the difference engine draw and step', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csintro.what-is-computation');
  await expect(page.locator('svg.dx-svg').first()).toBeVisible();
  await page.getByRole('button', { name: 'Step forward' }).first().click();
  await expect(page.locator('main#main')).toContainText('Step 2 of');
  await expect(page.getByRole('button', { name: 'The pointer and the mode' }).first()).toContainText('mode A');
  await page.goto('./en/lesson/csintro.babbage-lovelace');
  await expect(page.locator('svg.dx-svg').first()).toBeVisible();
  await page.getByRole('button', { name: 'Turn the crank' }).first().click();
  const skip = page.getByRole('button', { name: 'Skip prediction' }).first();
  await skip.waitFor({ timeout: 3000 }).then(() => skip.click(), () => undefined);
  await expect(page.getByRole('button', { name: 'The printed table' }).first()).toContainText('43');
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the warehouse lab passes both goals with a program that computes', async ({ page }) => {
  await page.goto('./en/lesson/csintro.m01.lab-warehouse');
  const w = page.locator('.code').filter({ has: page.locator('.code-title', { hasText: 'The warehouse calculator' }) });
  await expect(w.locator('.cm-content')).toBeVisible();
  await setCode(page, w, 'orders = 1200\nspeed = 50\nprint(24.0)\nprint(4.0)\n');
  await w.getByRole('button', { name: 'Check' }).click();
  await expect(w.locator('.code-verdict')).toHaveText('The solution has not passed the check yet.', { timeout: 180_000 });
  await expect(w.locator('.code-goal-list li.done')).toHaveCount(1);
  await setCode(page, w, 'orders = 1200\nspeed = 50\nhours = orders / speed\nprint(hours)\nprint(hours / 6)\n');
  await w.getByRole('button', { name: 'Check' }).click();
  await expect(w.locator('.code-verdict')).toHaveText('The solution passed the check.', { timeout: 60_000 });
  await expect(w.locator('.code-goal-list li.done')).toHaveCount(2);
});

for (const m of ['m01', 'm02', 'm05', 'm06'])
  test(`the ${m} exam mounts an editor for each drawn code task`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`./en/exam/csintro.exam.${m}`);
    await page.getByRole('button', { name: 'Training' }).click();
    await expect(page.locator('.code .cm-content').first()).toBeVisible({ timeout: 60_000 });
    expect(await page.locator('.code').count()).toBeGreaterThanOrEqual(2);
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('module 2: the lamps count combinations and the odometer carries', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csintro.bit');
  await expect(page.locator('svg.dx-svg').first()).toBeVisible();
  await page.getByRole('button', { name: 'Lamp 1' }).first().click();
  await expect(page.locator('main#main')).toContainText('You have found all 2 combinations');
  await page.goto('./en/lesson/csintro.binary');
  await expect(page.locator('svg.dx-svg').first()).toBeVisible();
  await page.getByRole('button', { name: 'Add 1' }).first().click();
  await expect(page.locator('main#main')).toContainText('The lowest wheel, of weight 1, turns by one digit');
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the weather station lab passes all goals', async ({ page }) => {
  await page.goto('./en/lesson/csintro.m02.lab-weather');
  const w = page.locator('.code').filter({ has: page.locator('.code-title', { hasText: 'The weather station transmitter' }) });
  await expect(w.locator('.cm-content')).toBeVisible();
  await setCode(page, w, 'def to_bits(t, n):\n    return t % 2 ** n\n\n\ndef from_bits(code, n):\n    if code < 2 ** (n - 1):\n        return code\n    else:\n        return code - 2 ** n\n\n\ndef fits(t, n):\n    return -2 ** (n - 1) <= t <= 2 ** (n - 1) - 1\n\n\ndef smallest_n():\n    return 7\n\n\nprint(to_bits(-40, 7))\n');
  await w.getByRole('button', { name: 'Check' }).click();
  await expect(w.locator('.code-verdict')).toHaveText('The solution passed the check.', { timeout: 180_000 });
  await expect(w.locator('.code-goal-list li.done')).toHaveCount(3);
});
