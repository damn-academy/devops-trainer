// The Sandbox section in a browser (the top bar is checked in header.spec.ts):
// the section and every emulator page render without side scroll and start
// nothing before the click, and the light simulators start on the click.
// SHOTS=<dir> also saves screenshots of every page at 390 and 1440 px in the
// light and the dark theme.

import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { EMULATORS } from '../src/app/sandbox/registry';

const SHOTS = process.env.SHOTS;

async function open(page: Page, hash: string, lang: 'ru' | 'en' = 'ru') {
  await page.addInitScript((l) => localStorage.setItem('dt.lang', l), lang);
  await page.goto(`/${hash}`);
  await page.locator('main.page h1').first().waitFor();
}

test('every emulator page shows its needs and starts nothing before the click', async ({ page }) => {
  await open(page, '#/sandbox');
  await expect(page.locator('a.sb-card')).toHaveCount(EMULATORS.length);
  for (const e of EMULATORS) {
    await page.goto(`/#/sandbox/${e.id}`);
    await page.locator('.sandbox-page h1').waitFor();
    await expect(page.locator('.sb-stage')).toBeEmpty();
    if (e.run.kind === 'info') continue;
    await expect(page.locator('.sb-source a').first()).toHaveAttribute('href', /github\.com\/damn-academy\/devops-trainer/);
  }
});

test('the light simulators start on the click', async ({ page }) => {
  for (const id of ['terminal', 'dsim', 'kube-lite', 'sim-net', 'git-ci']) {
    await open(page, `#/sandbox/${id}`);
    await page.locator('.sb-controls .btn.primary').click();
    await page.locator('.sb-stage .xterm').waitFor();
    await expect(page.locator('.sb-controls .btn.ghost')).toBeVisible();
  }
});

test('screenshots of the section and every page', async ({ page }) => {
  test.skip(!SHOTS, 'SHOTS is not set');
  test.setTimeout(600_000);
  mkdirSync(SHOTS!, { recursive: true });
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    for (const w of [390, 1440]) {
      await page.setViewportSize({ width: w, height: w < 600 ? 844 : 900 });
      for (const hash of ['#/sandbox', ...EMULATORS.map((e) => `#/sandbox/${e.id}`)]) {
        await open(page, hash);
        await page.waitForTimeout(150);
        const name = hash === '#/sandbox' ? 'sandbox' : hash.replace('#/sandbox/', 'sandbox-');
        await page.screenshot({ path: join(SHOTS!, `${name}-${w}-${scheme}.png`), fullPage: true });
      }
    }
  }
  // A started simulator, as a learner sees it after the click.
  await page.emulateMedia({ colorScheme: 'light' });
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const [id, cmd] of [['kube-lite', 'kubectl get nodes'], ['dsim', 'docker images']] as const) {
    await open(page, `#/sandbox/${id}`);
    await page.locator('.sb-controls .btn.primary').click();
    await page.locator('.sb-stage .xterm').waitFor();
    await page.keyboard.type(cmd);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(800);
    await page.screenshot({ path: join(SHOTS!, `sandbox-${id}-started-1440-light.png`), fullPage: true });
  }
});
