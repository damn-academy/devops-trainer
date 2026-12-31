// Modules 1 and 2 of csmath in a real browser: every lesson opens in both
// languages without errors, and each living model draws and steps at a
// desktop width and at a phone width.

import { expect, test } from '@playwright/test';
import { watchErrors } from './helpers';

test.setTimeout(300_000);

const LESSONS = [
  'propositions', 'implication', 'quantifiers', 'circuits-sat', 'deduction', 'm01.problems', 'm01.proofs', 'm01.lab-sat', 'm01.final',
  'what-is-proof', 'contrapositive-contradiction', 'cases-counterexamples', 'least-element', 'writing-proofs', 'm02.proofs', 'm02.problems', 'm02.final',
].map((s) => `csmath.${s}`);

const MODELS: { lesson: string; name: string; idx?: number; action?: string }[] = [
  { lesson: 'propositions', name: 'switches' },
  { lesson: 'implication', name: 'wason', action: 'Turn them all' },
  { lesson: 'quantifiers', name: 'world' },
  { lesson: 'circuits-sat', name: 'gates' },
  { lesson: 'contrapositive-contradiction', name: 'mirror' },
  { lesson: 'contrapositive-contradiction', name: 'descent', idx: 1 },
];

const ignorable = (e: string) => /favicon|Failed to load resource|AudioContext/.test(e);

for (const lang of ['ru', 'en'] as const)
  test(`every lesson of modules 1 and 2 opens in ${lang}`, async ({ page }) => {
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

for (const size of [{ name: 'desktop', width: 1280, height: 900 }, { name: 'phone', width: 390, height: 844 }]) {
  for (const m of MODELS)
    test(`the model ${m.name} draws and steps (${size.name})`, async ({ page }, info) => {
      await page.setViewportSize({ width: size.width, height: size.height });
      const errors = watchErrors(page);
      await page.goto(`./en/lesson/csmath.${m.lesson}`);
      const svg = page.locator('svg.dx-svg').nth(m.idx ?? 0);
      await expect(svg).toBeVisible();
      await svg.scrollIntoViewIfNeeded();
      const before = await svg.innerHTML();
      await page.getByRole('button', { name: m.action ?? 'Step forward' }).nth(m.action ? 0 : m.idx ?? 0).click();
      const skip = page.getByRole('button', { name: 'Skip prediction' }).first();
      await skip.waitFor({ timeout: 1500 }).then(() => skip.click(), () => undefined);
      await expect.poll(async () => (await svg.innerHTML()) !== before).toBe(true);
      await svg.screenshot({ path: info.outputPath(`${m.name}-${size.name}.png`) });
      expect(errors.filter((e) => !ignorable(e))).toEqual([]);
    });

  test(`the counterexample hunter draws its board (${size.name})`, async ({ page }, info) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    const errors = watchErrors(page);
    await page.goto('./en/lesson/csmath.cases-counterexamples');
    const svg = page.locator('svg').filter({ has: page.locator('circle') }).first();
    await expect(svg).toBeVisible();
    await svg.scrollIntoViewIfNeeded();
    await svg.screenshot({ path: info.outputPath(`hunter-${size.name}.png`) });
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });
}
