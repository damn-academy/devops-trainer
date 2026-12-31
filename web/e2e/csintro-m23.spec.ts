// Module 23 of csintro «Линия идей» in a real browser: every lesson opens in
// both languages without errors; the map of ideas opens on the first step
// of the line of machines with a caption, steps forward, asks its question
// before the Baby, switches to another line and opens the card of a dot, at
// a desktop and a phone width (screenshots with M23_SHOTS=<dir>); the
// module exam starts and shows its tasks.

import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';

test.setTimeout(300_000);

const LESSONS = ['idea-map', 'now-and-next', 'm23.final'].map((s) => `csintro.${s}`);
const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
const SIZES = [{ name: 'desktop', width: 1280, height: 900 }, { name: 'phone', width: 390, height: 844 }];
const shots = process.env.M23_SHOTS;

async function shot(target: ReturnType<Page['locator']>, name: string): Promise<void> {
  if (shots) await target.screenshot({ path: `${shots}/${name}.png` });
}

const noOverflow = async (page: Page, what: string) => {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, what).toBeLessThanOrEqual(1);
};

for (const lang of ['ru', 'en'] as const)
  test(`every module 23 lesson opens in ${lang}`, async ({ page }) => {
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

for (const size of SIZES)
  test(`the map of ideas walks a line and opens a card (${size.name})`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    const errors = watchErrors(page);
    await page.goto('./en/lesson/csintro.idea-map');
    const w = page.locator('#s-map');
    await w.scrollIntoViewIfNeeded();
    const svg = w.locator('svg.dx-svg');
    await expect(svg).toBeVisible();
    await expect(w.locator('.dx-caption')).toContainText('Difference Engine No. 1');
    await shot(w, `m23-map-start-${size.name}`);
    // Babbage, Hollerith, the Z3, Colossus, the EDVAC report and ENIAC: five steps forward, then the question before the Baby.
    for (let i = 0; i < 5; i++) await w.getByRole('button', { name: 'Step forward' }).click({ timeout: 10_000 });
    await expect(w.locator('.dx-caption')).toContainText('ENIAC');
    await w.getByRole('button', { name: 'Step forward' }).click();
    await expect(w.locator('.dx-ask')).toContainText('first to run a program kept in its own memory');
    await shot(w, `m23-map-ask-${size.name}`);
    await w.locator('.dx-ask').getByRole('button', { name: /none of them/ }).click();
    await expect(w.locator('.dx-caption')).toContainText('Kilburn');
    await noOverflow(page, 'map');
    // Another line: computability, where three arrows meet at Turing.
    const choice = w.locator('.dx-knob').filter({ hasText: 'Which line of ideas' });
    const opener = w.locator('.dx-fold > summary');
    if (await opener.count()) await opener.first().click().catch(() => undefined);
    await choice.getByText('computability', { exact: true }).click();
    for (let i = 0; i < 4; i++) await w.getByRole('button', { name: 'Step forward' }).click();
    await expect(w.locator('.dx-caption')).toContainText('Arrow:');
    await shot(w, `m23-map-comp-${size.name}`);
    await svg.locator('[data-card="turing"]').click();
    await expect(w.locator('.dx-card')).toContainText('Lesson 14.2');
    await noOverflow(page, 'map card');
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('the module 23 exam starts and shows its tasks', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/exam/csintro.exam.m23');
  await page.getByRole('button', { name: 'Training' }).click();
  await expect(page.locator('main#main')).toContainText('first computer');
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
