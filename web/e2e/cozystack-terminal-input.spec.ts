import { expect, test, type Page } from '@playwright/test';
import { existsSync } from 'node:fs';

// Persona round 24.12.2026 on the Cozystack courses. Cyrillic typed into the lab terminal as inserted
// text (an input method, a mobile keyboard, automation) or through a composition never reached the shell,
// because xterm in screen-reader mode leaves such input to the page. And a lab that opens on its console
// panel kept the focus on the window's «back» button, so a command typed with Enter closed the lab.
// Needs the in-tab platform in public/cozystack-kw (tools/cozy-wasm/publish.mjs, or the files of
// https://damn.academy/cozystack-kw/), and in a pod without the kube-wasm node the /rv64 proxy of
// scripts/cozystack-lab.vite.config.ts: E2E_PORT=5173 with that server running.

const platform = existsSync(new URL('../public/cozystack-kw/cozy.wasm', import.meta.url));

async function openLab(page: Page, lesson: string) {
  await page.goto(`/ru/lesson/${lesson}`);
  await page.locator('.ckl-card button.btn.primary').click({ timeout: 120_000 });
  await page.locator('.ckl-overlay .ckl-stage').waitFor({ timeout: 900_000 });
}

const lastLines = async (page: Page) => (await page.locator('.ckl-overlay .xterm-rows').first().innerText()).split('\n').filter((l) => l.trim()).slice(-4).join('\n');

test.describe('Cozystack lab terminal input', () => {
  test.skip(!platform, 'no in-tab platform in public/cozystack-kw');
  test.setTimeout(1_200_000);

  test('a lab that opens on another panel does not close on a typed command', async ({ page }) => {
    await openLab(page, 'cozystack-app-teams.lab-load-alert');
    // The window opens on monitoring: the focus is on the tab of that panel, not on «back».
    await expect.poll(() => page.evaluate(() => document.activeElement?.closest('.ckl-top') ? 'back' : document.activeElement?.getAttribute('data-panel') ?? document.activeElement?.tagName)).toBe('monitoring');
    await page.keyboard.type('kubectl get pods');
    await page.keyboard.press('Enter');
    await expect(page.locator('.ckl-overlay')).toBeVisible();
  });

  test('Cyrillic typed as inserted text or a composition reaches the shell', async ({ page }) => {
    await openLab(page, 'cozystack-app-teams.lab-redis');
    await page.locator('.ckl-overlay .xterm-helper-textarea').first().focus();
    // Inserted text (Playwright types characters missing from the US layout through insertText).
    await page.keyboard.type('echo A-тест-B');
    await page.keyboard.press('Enter');
    await expect.poll(() => lastLines(page)).toContain('\nA-тест-B');
    // A composition, as an input method ends it.
    await page.keyboard.type('echo C-');
    await page.evaluate(() => {
      const ta = document.querySelector<HTMLTextAreaElement>('.ckl-overlay .xterm-helper-textarea')!;
      ta.dispatchEvent(new CompositionEvent('compositionstart', { data: '', bubbles: true }));
      ta.value += 'ёж';
      ta.dispatchEvent(new CompositionEvent('compositionupdate', { data: 'ёж', bubbles: true }));
      ta.dispatchEvent(new CompositionEvent('compositionend', { data: 'ёж', bubbles: true }));
    });
    await page.waitForTimeout(200);
    await page.keyboard.press('Enter');
    await expect.poll(() => lastLines(page)).toContain('\nC-ёж');
    // Latin typing is not doubled by the same path.
    await page.keyboard.type('echo plain');
    await page.keyboard.press('Enter');
    await expect.poll(() => lastLines(page)).toMatch(/\$ echo plain\nplain/);
  });
});
