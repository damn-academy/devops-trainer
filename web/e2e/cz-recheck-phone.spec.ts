// Re-check round of 24.12.2026 on the Cozystack courses, phone findings (390×844, touch):
// Н-1 the first tap on a prediction answer was lost, because the page scrolled between the tap
// and its click; Н-2 the «still to do» line stretched the page sideways; Н-3 the Service block
// of the request path overflowed its frame.

import { expect, test, type Locator, type Page } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

test.beforeEach(async ({ page }) => {
  await page.route(/\.(wasm|bin|img|qcow2|iso)(\?|$)|\/lab\//, (r) => r.abort());
});

/** Taps «forward» until the last step, as a learner reaching the breaks would. */
async function toLastStep(dx: Locator): Promise<void> {
  const fwd = dx.locator('[data-dx-key="fwd"]');
  for (let i = 0; i < 40 && await fwd.isEnabled(); i++) await fwd.tap();
}

async function openKnobs(dx: Locator): Promise<void> {
  const fold = dx.locator('details.dx-fold');
  if (await fold.count() && !(await fold.evaluate((d) => (d as HTMLDetailsElement).open))) await fold.locator('summary').tap();
}

for (const [lesson, brk] of [['cozystack-fundamentals.order-path', 'quota'], ['cozystack-fundamentals.layers', 'k8s']] as const) {
  test(`${lesson}: the first tap on a prediction answer counts`, async ({ page }) => {
    await page.goto(`/ru/lesson/${lesson}`);
    const dx = page.locator('section.dx').first();
    await dx.scrollIntoViewIfNeeded();
    await toLastStep(dx);
    await openKnobs(dx);
    const toggle = dx.locator(`[data-dx-key^="brk-${brk}"]`).first();
    await toggle.scrollIntoViewIfNeeded();
    await toggle.tap();
    await expect(dx.locator('.dx-ask-opts button').first()).toBeVisible();
    // One tap answers the question: the page no longer jumps between the tap and its click.
    await dx.locator('.dx-ask-opts button').first().tap();
    await expect(dx.locator('.dx-verdict')).toHaveCount(1, { timeout: 3000 });
  });
}

async function docWidth(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth);
}

test('credentials-api: the «still to do» line does not stretch the page', async ({ page }) => {
  for (const lang of ['ru', 'en']) {
    await page.goto(`/${lang}/lesson/cozystack-app-teams.credentials-api`);
    await expect(page.locator('main#main')).not.toBeEmpty();
    // Reaching the end of the page marks the first sections seen, which shows the line.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(800);
    const left = page.locator('.lesson-left');
    await expect(left).toBeVisible();
    expect(await docWidth(page), lang).toBeLessThanOrEqual(390);
  }
});

for (const lang of ['ru', 'en']) test(`request-path (${lang}): every line of every block stays inside its frame`, async ({ page }) => {
  await page.goto(`/${lang}/lesson/cozystack-app-teams.request-path`);
  const dx = page.locator('section.dx').first();
  await dx.scrollIntoViewIfNeeded();
  await expect(dx.locator('[data-card="proxy"]').first()).toBeVisible();
  const over = await dx.evaluate((root) => Array.from(root.querySelectorAll('g[data-card]')).map((g) => {
    const frame = g.querySelector('rect')!.getBoundingClientRect();
    return { id: g.getAttribute('data-card'), over: Math.max(0, ...Array.from(g.querySelectorAll(':scope > text')).map((x) => x.getBoundingClientRect().bottom - frame.bottom)) };
  }).filter((x) => x.over > 1));
  expect(over).toEqual([]);
});
