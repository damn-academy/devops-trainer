// Module 14 of csintro «Машина Тьюринга и автоматы» in a real browser: every
// lesson opens in both languages without errors; the machines and the
// cellular automaton respond at a desktop and a phone width (screenshots
// with M14_SHOTS=<dir>); the lab passes all three goals with the reference
// machines; the module exam mounts the machine editors.

import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';
import { LAB_ANBN, LAB_INC, LAB_MUL } from '../src/blocks/csintro/m14/machines';

test.setTimeout(300_000);

const LESSONS = ['finite-automaton', 'turing-machine', 'tm-programming', 'universal-machine', 'church-turing', 'm14.lab-tm', 'm14.final'].map((s) => `csintro.${s}`);
const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
const SIZES = [{ name: 'desktop', width: 1280, height: 900 }, { name: 'phone', width: 390, height: 844 }];
const shots = process.env.M14_SHOTS;

async function shot(target: ReturnType<Page['locator']>, name: string): Promise<void> {
  if (shots) await target.screenshot({ path: `${shots}/${name}.png` });
}

for (const lang of ['ru', 'en'] as const)
  test(`every module 14 lesson opens in ${lang}`, async ({ page }) => {
    const errors = watchErrors(page);
    for (const id of LESSONS) {
      await page.goto(`./${lang}/lesson/${id}`);
      await expect(page.locator('main#main h1')).toBeVisible();
      await expect(page.locator('main#main')).not.toContainText('Unknown widget');
      await expect(page.locator('main#main')).not.toContainText('undefined');
      await expect(page.locator('main#main')).not.toContainText('NaN');
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

const MACHINES: [string, string][] = [
  ['finite-automaton', 'turnstile'],
  ['turing-machine', 'turing'],
  ['turing-machine', 'increment'],
  ['tm-programming', 'palindrome'],
  ['universal-machine', 'utm'],
];

for (const size of SIZES)
  test(`the machines step and fit (${size.name})`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    const errors = watchErrors(page);
    for (const [lesson, sec] of MACHINES) {
      await page.goto(`./en/lesson/csintro.${lesson}`);
      const w = page.locator(`#s-${sec}`);
      await w.scrollIntoViewIfNeeded();
      const tape = w.locator('.tm-tapes');
      await expect(tape).toBeVisible();
      const before = await w.locator('.tm-counters').innerText();
      for (let i = 0; i < 3; i++) await w.getByRole('button', { name: 'Step', exact: true }).click();
      await expect.poll(async () => w.locator('.tm-counters').innerText()).not.toBe(before);
      await shot(w, `m14-${sec}-${size.name}`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, sec).toBeLessThanOrEqual(1);
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

for (const size of SIZES)
  test(`the cellular automaton draws and steps (${size.name})`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    const errors = watchErrors(page);
    await page.goto('./en/lesson/csintro.universal-machine');
    if (await page.locator('details:has(#s-ca-model)').count()) await page.locator('details:has(#s-ca-model) > summary').first().click();
    const w = page.locator('#s-ca-model');
    await w.scrollIntoViewIfNeeded();
    const svg = w.locator('svg.dx-svg');
    await expect(svg).toBeVisible();
    const before = await svg.innerHTML();
    for (let i = 0; i < 4; i++) await w.getByRole('button', { name: 'Step forward' }).click();
    await expect.poll(async () => (await svg.innerHTML()) !== before).toBe(true);
    await shot(svg, `m14-cellular-${size.name}`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('the lab passes all three goals with the reference machines', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/lesson/csintro.m14.lab-tm');
  for (const [sec, set] of [['inc', LAB_INC], ['anbn', LAB_ANBN], ['mul', LAB_MUL]] as const) {
    const w = page.locator(`#s-${sec}`);
    await w.locator('textarea.tm-text').fill(set.pass[0]);
    await w.getByRole('button', { name: 'Apply the text' }).click();
    await w.getByRole('button', { name: 'Check' }).click();
    await expect(w.locator('.tm-verdict')).toHaveClass(/ok/, { timeout: 60_000 });
    await expect(w.locator('.tm-goals li.done')).toHaveCount(1);
  }
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module 14 exam mounts the machine editors', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/exam/csintro.exam.m14');
  await page.getByRole('button', { name: 'Training' }).click();
  await expect(page.locator('textarea.tm-text').first()).toBeAttached({ timeout: 60_000 });
  expect(await page.locator('.tm-tapes').count()).toBeGreaterThanOrEqual(3);
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
