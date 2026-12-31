// Module 4 of csintro in a real browser: every lesson opens in both
// languages without errors, the three living models draw and step, the gate
// editor builds a half adder by clicks (one wire by keyboard) and counts the
// section done, and the module exam mounts its formula editors.

import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';

test.setTimeout(240_000);

const LESSONS = ['boolean', 'boolean-algebra', 'logic-gates', 'adder', 'm04.lab-light', 'm04.final'].map((s) => `csintro.${s}`);
const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
const shots = process.env.M04_SHOTS;

async function shot(page: Page, name: string): Promise<void> {
  if (shots) await page.screenshot({ path: `${shots}/${name}.png`, fullPage: false });
}

for (const lang of ['ru', 'en'] as const)
  test(`every module 4 lesson opens in ${lang}`, async ({ page }) => {
    const errors = watchErrors(page);
    for (const id of LESSONS) {
      await page.goto(`./${lang}/lesson/${id}`);
      await expect(page.locator('main#main h1')).toBeVisible();
      await expect(page.locator('main#main')).not.toContainText('Unknown widget');
      await expect(page.locator('main#main')).not.toContainText('undefined');
      await expect(page.locator('main#main')).not.toContainText('[object Object]');
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('the switches, the simplifier and the relay draw and step', async ({ page }) => {
  const errors = watchErrors(page);
  const skip = async () => {
    const b = page.getByRole('button', { name: 'Skip prediction' }).first();
    await b.waitFor({ timeout: 1500 }).then(() => b.click(), () => undefined);
  };

  await page.goto('./en/lesson/csintro.boolean');
  await expect(page.locator('svg.dx-svg').first()).toBeVisible();
  await page.getByRole('button', { name: 'Flip switch A' }).first().click();
  await skip();
  await page.getByRole('button', { name: 'Flip switch B' }).first().click();
  await skip();
  await page.getByRole('button', { name: 'Step forward' }).first().click();
  await expect(page.locator('.cs-lamp-on').first()).toBeVisible();
  await shot(page, 'switches-desktop');

  await page.goto('./en/lesson/csintro.boolean-algebra');
  await expect(page.locator('svg.dx-svg').first()).toBeVisible();
  await page.getByRole('button', { name: 'Double negation' }).first().click();
  await expect(page.locator('main#main')).toContainText('does not fit');
  await page.getByRole('button', { name: 'De Morgan’s law' }).first().click();
  await skip();
  await expect(page.locator('svg.dx-svg').first()).toContainText('not a or not not b');
  await shot(page, 'simplifier-desktop');

  await page.goto('./en/lesson/csintro.logic-gates');
  await expect(page.locator('svg.dx-svg').first()).toBeVisible();
  await page.getByRole('button', { name: /^Button A/ }).first().click();
  await skip();
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Step forward' }).first().click({ timeout: 2000 }).catch(() => undefined);
  await expect(page.locator('.cs-lamp-on').first()).toBeVisible();
  await shot(page, 'relay-desktop');
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the gate editor builds a half adder by clicks and counts the section done', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csintro.adder');
  await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('csintro.gates.')).forEach((k) => localStorage.removeItem(k)));
  await page.reload();
  const sec = page.locator('#s-half-adder');
  const ed = sec.locator('.gw');
  await expect(ed).toBeVisible();
  await ed.getByRole('button', { name: '+ XOR' }).click();
  await ed.getByRole('button', { name: '+ AND' }).click();
  const pin = (name: string) => ed.locator(`[aria-label="${name}"]`);
  const wire = async (from: string, to: string) => { await pin(from).click(); await pin(to).click(); };
  // the first wire by keyboard: focus the output of switch A, Enter, then the input, Enter
  await pin('Output A').focus();
  await page.keyboard.press('Enter');
  await expect(ed.locator('.gw-status')).toContainText('The output “A” is selected');
  await pin('Input 1 of the gate XOR 1').focus();
  await page.keyboard.press('Enter');
  await expect(ed.locator('.gw-status')).toContainText('Wire laid');
  await wire('Output B', 'Input 2 of the gate XOR 1');
  await wire('Output A', 'Input 1 of the gate AND 2');
  await wire('Output B', 'Input 2 of the gate AND 2');
  await expect(ed.locator('[data-solved]')).toHaveCount(0);
  await wire('Output XOR 1', 'Lamp S (sum)');
  await wire('Output AND 2', 'Lamp C (carry)');
  await expect(ed.locator('[data-solved="true"]')).toBeVisible();
  await expect(ed.locator('.gw-table tbody tr')).toHaveCount(4);
  await expect(ed.locator('.gw-miss')).toHaveCount(0);
  await expect(sec).toHaveClass(/seen/);
  // flipping both switches lights the carry lamp and turns the carry wire green
  await ed.locator('[aria-label^="Switch A"]').click();
  await ed.locator('[aria-label^="Switch B"]').click();
  await expect(ed.locator('svg')).toContainText('C = 1');
  await expect(ed.locator('svg')).toContainText('S = 0');
  await expect(ed.locator('.gw-wire.gw-1').first()).toBeVisible();
  await sec.scrollIntoViewIfNeeded();
  await shot(page, 'half-adder-desktop');
  // a wire that would feed the signal back is refused
  await wire('Output AND 2', 'Input 1 of the gate XOR 1');
  await expect(ed.locator('.gw-status')).toContainText('Wire laid');
  await wire('Output XOR 1', 'Input 1 of the gate XOR 1');
  await expect(ed.locator('.gw-status')).toContainText('feed the signal back');
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module 4 exam mounts an editor for each drawn code task', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/exam/csintro.exam.m04');
  await page.getByRole('button', { name: 'Training' }).click();
  await expect(page.locator('.code .cm-content').first()).toBeVisible({ timeout: 60_000 });
  expect(await page.locator('.code').count()).toBeGreaterThanOrEqual(2);
  await expect(page.locator('.q-label-svg').first()).toBeVisible();
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('the models and the gate editor fit a phone', async ({ page }) => {
    const errors = watchErrors(page);
    for (const [id, name] of [['csintro.boolean', 'switches'], ['csintro.boolean-algebra', 'simplifier'], ['csintro.logic-gates', 'relay'], ['csintro.adder', 'adder']] as const) {
      await page.goto(`./ru/lesson/${id}`);
      const target = name === 'adder' ? page.locator('#s-half-adder .gw') : page.locator('svg.dx-svg').first();
      await expect(target).toBeVisible();
      if (name === 'simplifier') {
        await page.getByRole('radio', { name: 'Свет в читальном зале' }).first().check({ force: true });
        for (const law of ['Закон де Моргана', 'Двойное отрицание', 'Распределительный закон', 'Переместительный закон']) {
          await page.getByRole('button', { name: law }).first().click();
          const b = page.getByRole('button', { name: 'Пропустить прогноз' }).first();
          await b.waitFor({ timeout: 1000 }).then(() => b.click(), () => undefined);
        }
        await expect(target).toContainText('((p and d) or m) and not g');
      }
      await target.evaluate((el) => { el.scrollIntoView({ block: 'start' }); window.scrollBy(0, -230); });
      await shot(page, `${name}-phone`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, id).toBeLessThanOrEqual(1);
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });
});
