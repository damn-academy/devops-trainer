// Module 19 of csintro «Сети» in a real browser: every lesson opens in both
// languages without errors; the four scenes step at a desktop and a phone
// width without horizontal overflow; the terminal tasks of the weather
// network pass when the reference commands are typed, the code tasks pass
// with their reference solutions, and the module exam mounts its terminals
// and the code editor.

import { expect, test, type Locator, type Page } from '@playwright/test';
import { runInTerminal, watchErrors } from './helpers';
import { ACK, ASSEMBLE, NEXT_HOP } from '../src/blocks/csintro/m19/tasks';

test.setTimeout(400_000);

const LESSONS = ['packets', 'routing', 'tcp-layers', 'web', 'm19.final'];
const ignorable = (e: string) => /favicon|Failed to load resource/.test(e);
const SIZES = [{ name: 'desktop', width: 1280, height: 900 }, { name: 'phone', width: 390, height: 844 }];

async function stepScene(s: Locator, page: Page, n: number): Promise<void> {
  const svg = s.locator('svg.dx-svg').first();
  await expect(svg).toBeVisible();
  const before = await svg.innerHTML();
  for (let i = 0; i < n; i++) {
    await s.getByRole('button', { name: 'Step forward' }).first().click({ timeout: 3000 }).catch(() => undefined);
    const skip = page.getByRole('button', { name: 'Skip prediction' }).first();
    await skip.waitFor({ timeout: 800 }).then(() => skip.click(), () => undefined);
  }
  await expect.poll(async () => (await svg.innerHTML()) !== before).toBe(true);
}

async function setCode(page: Page, scope: Locator, src: string): Promise<void> {
  await scope.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(src);
}

const MODELS = [
  { lesson: 'packets', sec: 'post' },
  { lesson: 'routing', sec: 'routes' },
  { lesson: 'tcp-layers', sec: 'lossy' },
  { lesson: 'web', sec: 'open' },
];

const LABS: { lesson: string; sec: string; steps: [string, string[]][] }[] = [
  { lesson: 'packets', sec: 'lab', steps: [['addr', ['echo 192.0.2.10 > ~/ip.txt']], ['ping', ['ping -c 3 203.0.113.10']]] },
  { lesson: 'routing', sec: 'trace', steps: [['stop', ['echo 192.0.2.1 > ~/stop.txt']]] },
  { lesson: 'routing', sec: 'fix', steps: [['route', ['ip route add 203.0.113.0/24 via 198.51.100.2']]] },
  { lesson: 'web', sec: 'lab', steps: [['dig', ['dig +short weather.example > ~/addr.txt']], ['save', ['curl http://weather.example/today > ~/today.txt']], ['code', ['echo 404 > ~/code.txt']]] },
];

for (const lang of ['ru', 'en'] as const)
  test(`every module 19 lesson opens in ${lang}`, async ({ page }) => {
    const errors = watchErrors(page);
    for (const id of LESSONS) {
      await page.goto(`./${lang}/lesson/csintro.${id}`);
      await expect(page.locator('main#main h1')).toBeVisible();
      for (const bad of ['Unknown widget', 'undefined', 'NaN']) await expect(page.locator('main#main')).not.toContainText(bad);
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

for (const size of SIZES)
  test(`the module 19 models respond (${size.name})`, async ({ page }, info) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    const errors = watchErrors(page);
    for (const m of MODELS) {
      await page.goto(`./en/lesson/csintro.${m.lesson}`);
      const s = page.locator(`#s-${m.sec}`);
      await s.scrollIntoViewIfNeeded();
      await stepScene(s, page, 4);
      await s.screenshot({ path: info.outputPath(`m19-${m.sec}-${size.name}.png`) });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, m.sec).toBeLessThanOrEqual(1);
    }
    expect(errors.filter((e) => !ignorable(e))).toEqual([]);
  });

test('the terminal tasks pass with the reference commands', async ({ page }) => {
  const errors = watchErrors(page);
  for (const l of LABS) {
    await page.goto(`./en/lesson/csintro.${l.lesson}`);
    const lab = page.locator(`#s-${l.sec}`);
    await lab.scrollIntoViewIfNeeded();
    for (const [id, cmds] of l.steps) {
      for (const c of cmds) await runInTerminal(page, lab, c);
      await expect(lab.locator(`li.goal[data-task="${id}"]`)).toHaveClass(/done/, { timeout: 20_000 });
    }
  }
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the code tasks pass with their reference solutions', async ({ page }) => {
  const errors = watchErrors(page);
  for (const [lesson, sec, task] of [['packets', 'asm', ASSEMBLE], ['routing', 'hop', NEXT_HOP], ['tcp-layers', 'ack', ACK]] as const) {
    await page.goto(`./en/lesson/csintro.${lesson}`);
    const w = page.locator(`#s-${sec}`);
    await setCode(page, w, task.pass![0]);
    await w.getByRole('button', { name: 'Check' }).click();
    await expect(w.locator('.code-verdict')).toHaveText('The solution passed the check.', { timeout: 180_000 });
  }
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});

test('the module 19 exam mounts its terminals and the code editor', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./en/exam/csintro.exam.m19');
  await page.getByRole('button', { name: 'Training' }).click();
  await expect(page.locator('.code .cm-content').first()).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.xterm').first()).toBeVisible({ timeout: 60_000 });
  expect(errors.filter((e) => !ignorable(e))).toEqual([]);
});
