// The Sandbox section in a browser: the top bar with its new link fits every
// width from 320 to 1440 px in both languages, the section and every emulator
// page render without side scroll and start nothing before the click, and the
// light simulators start on the click. SHOTS=<dir> also saves screenshots of
// every page at 390 and 1440 px in the light and the dark theme.

import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { EMULATORS } from '../src/app/sandbox/registry';

const SHOTS = process.env.SHOTS;
const WIDTHS = [320, 360, 390, 414, 600, 760, 780, 820, 859, 860, 900, 1024, 1179, 1180, 1280, 1366, 1440];

async function open(page: Page, hash: string, lang: 'ru' | 'en' = 'ru') {
  await page.addInitScript((l) => localStorage.setItem('dt.lang', l), lang);
  await page.goto(`/${hash}`);
  await page.locator('main.page h1').first().waitFor();
}

async function barFits(page: Page) {
  return page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const boxes = [...document.querySelectorAll<HTMLElement>('.topbar .brand, .topbar .nav-link, .topbar .top-tools > *')]
      .filter((e) => e.offsetParent !== null && getComputedStyle(e).display !== 'none')
      .map((e) => ({ name: e.className + ':' + (e.textContent ?? '').trim().slice(0, 20), r: e.getBoundingClientRect() }));
    const overlaps: string[] = [];
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i].r;
        const b = boxes[j].r;
        if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) overlaps.push(`${boxes[i].name} × ${boxes[j].name}`);
      }
    const outside = boxes.filter((b) => b.r.left < -1 || b.r.right > vw + 1).map((b) => b.name);
    return { scroll: document.documentElement.scrollWidth - vw, overlaps, outside, sandbox: !!document.querySelector('.topnav a[href="#/sandbox"]') };
  });
}

test('the top bar fits with the Sandbox link at every width', async ({ page }) => {
  for (const lang of ['ru', 'en'] as const) {
    await open(page, '#/sandbox', lang);
    for (const w of WIDTHS) {
      await page.setViewportSize({ width: w, height: 800 });
      const r = await barFits(page);
      expect(r.sandbox, `${lang} ${w}`).toBe(true);
      expect(r.scroll, `${lang} ${w}: side scroll`).toBeLessThanOrEqual(0);
      expect(r.overlaps, `${lang} ${w}: overlap`).toEqual([]);
      expect(r.outside, `${lang} ${w}: outside`).toEqual([]);
    }
  }
  await expect(page.locator('.topnav a[href="#/sandbox"]')).toHaveAttribute('aria-current', 'page');
});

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
