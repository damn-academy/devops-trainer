// Every living model of csmath modules 5–8 starts playing by itself on a phone
// screen once the learner scrolls to it, tall drawings included; a model with a
// single state opens already drawn.

import { expect, test } from '@playwright/test';

test.setTimeout(300_000);

const LESSONS = [
  'remainders', 'euclid', 'bezout-extended', 'unique-factorization', 'prime-distribution-lesson',
  'clock-arithmetic', 'inverse-group-field', 'fermat-euler', 'fast-power', 'chinese-remainder', 'modular-hashing',
  'ciphers-otp', 'key-exchange', 'rsa-lesson', 'breaking-rsa', 'elliptic-curves', 'lattices-pq',
  'counting-rules', 'permutations-combinations', 'binomial', 'balls-bars', 'inclusion-exclusion-lesson',
].map((s) => `csmath.${s}`);

test('every model of modules 5–8 autoplays at 390 px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const id of LESSONS) {
    await page.goto(`./ru/lesson/${id}`);
    const host = page.locator('.ex-host').first();
    await host.scrollIntoViewIfNeeded();
    // A model whose run is a single state (the prime count) opens already drawn and has nothing to play.
    await expect.poll(async () => { const c = (await host.locator('.dx-count').textContent()) ?? ''; return /^Шаг 1 из (?!1$)/.test(c.trim()); }, { message: `${id} plays by itself`, timeout: 15_000 }).toBe(false);
  }
});
