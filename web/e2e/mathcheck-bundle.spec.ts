// What the mathcheck engine adds to a lesson page, measured on the
// production build: run `npx vite build`, start `npx vite preview --port P`
// and run this file with E2E_PORT=P MATHCHECK_MEASURE=1 (the Playwright
// config reuses the running server). The test records every script,
// stylesheet and font a page loads, gzips each, and compares the showcase
// lesson with a lesson that has no formulas. It also checks that KaTeX,
// MathLive and Algebrite stay out of pages that do not need them.

import { gzipSync } from 'node:zlib';
import { expect, test, type Page } from '@playwright/test';

test.skip(!process.env.MATHCHECK_MEASURE, 'measurement runs on demand against the production build');
test.setTimeout(180_000);

async function loaded(page: Page, url: string, act?: (p: Page) => Promise<void>): Promise<Map<string, number>> {
  const sizes = new Map<string, number>();
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!/\.(js|css|woff2?|ttf)$/.test(u.pathname)) return;
    try {
      sizes.set(u.pathname, gzipSync(await r.body()).length);
    } catch {
      /* a redirect or an aborted request has no body */
    }
  });
  await page.goto(url);
  await page.waitForLoadState('networkidle');
  if (act) await act(page);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
  return sizes;
}

const kb = (n: number) => `${(n / 1024).toFixed(1)} kB`;
const group = (path: string) => (/katex/i.test(path) || /KaTeX_/.test(path) ? 'katex' : /mathlive/i.test(path) ? 'mathlive' : /algebrite|big-integer/i.test(path) ? 'algebrite' : 'other');

test('bytes a lesson page with formulas and answer fields adds over a plain lesson', async ({ page, context }) => {
  const base = await loaded(page, './ru/lesson/lambda-demo.tour');
  for (const p of base.keys()) expect(group(p), `a lesson without formulas loads ${p}`).toBe('other');

  const fresh = await context.newPage();
  // The factoring task asks Algebrite for the form; checking an answer equal to the reference loads Algebrite.
  const math = await loaded(fresh, './ru/lesson/mathcheck-demo.tour', async (p) => {
    const t = p.locator('.mc').filter({ has: p.locator('.mc-title', { hasText: 'Разложение на множители' }) });
    // The answer is the polynomial itself: equal to the reference, so the form rule runs.
    const tex = await t.locator('.mc-prompt annotation').first().textContent();
    await t.locator('input.mc-text').fill(tex!.replace(/\^\{?(\d)\}?/g, '^$1'));
    await t.getByRole('button', { name: 'Проверить' }).click();
    await expect(t.locator('.mc-why')).toContainText('не разложен');
  });
  const added = [...math].filter(([p]) => !base.has(p));
  const sum = (g?: string) => added.filter(([p]) => !g || group(p) === g).reduce((s, [, n]) => s + n, 0);
  const report = {
    total: kb(sum()),
    katex: kb(sum('katex')),
    mathlive: kb(sum('mathlive')),
    algebrite: kb(sum('algebrite')),
    engineAndLesson: kb(sum('other')),
    files: added.map(([p, n]) => `${p} ${kb(n)}`),
  };
  console.log(JSON.stringify(report, null, 2));
  expect(sum('katex')).toBeGreaterThan(0);
  expect(sum('mathlive')).toBeGreaterThan(0);
  expect(sum('algebrite')).toBeGreaterThan(0);
});

test('a math lesson before any check does not load Algebrite', async ({ page }) => {
  const sizes = await loaded(page, './ru/lesson/mathcheck-demo.tour');
  expect([...sizes.keys()].filter((p) => group(p) === 'algebrite')).toEqual([]);
});
