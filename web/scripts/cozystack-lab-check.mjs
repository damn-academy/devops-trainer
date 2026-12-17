#!/usr/bin/env node
// Opens a C0 lab lesson in headless Chromium, starts the lab and waits for
// the workspace: the real console in its frame, the three servers on the
// nodes panel, the terminal, and the lab's first goal ticked after the
// reference command is typed into the terminal.
//
//   npx vite --config scripts/cozystack-lab.vite.config.ts --host 127.0.0.1 --port 5173 &
//   node scripts/cozystack-lab-check.mjs --url http://127.0.0.1:5173/ [--shots <dir>]
//     [--lesson <lesson id>] [--command '<a command of the first step that ticks the first goal>' | --command '']
//
// Needs web/public/cozystack-kw (tools/cozy-wasm/publish.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from '@playwright/test';

const { values } = parseArgs({ options: {
  url: { type: 'string', default: 'http://127.0.0.1:5173/' },
  lesson: { type: 'string', default: 'cozystack-fundamentals.lab-first-look' },
  shots: { type: 'string', default: '' },
  command: { type: 'string', default: 'kubectl get nodes -o wide' },
} });
if (values.shots) fs.mkdirSync(values.shots, { recursive: true });
const shot = async (page, name) => { if (values.shots) await page.screenshot({ path: path.join(values.shots, `${name}.png`) }); };

const browser = await chromium.launch({ headless: true, args: ['--js-flags=--max-old-space-size=4096'] });
const page = await (await browser.newContext({ viewport: { width: 1600, height: 1000 } })).newPage();
const logs = [];
page.on('console', (m) => { if (m.type() === 'error' || /cozystack-kw|prepare/.test(m.text())) logs.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
page.on('pageerror', (e) => logs.push(`pageerror: ${String(e).slice(0, 300)}`));
const t0 = Date.now();
const step = (s) => console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s  ${s}`);
const fail = async (e) => {
  console.log('FAILED', String(e).split('\n')[0]);
  await shot(page, 'failed').catch(() => {});
  console.log('PAGE LOG\n' + logs.slice(-40).join('\n'));
  await browser.close();
  process.exit(1);
};
process.on('unhandledRejection', fail);

await page.goto(new URL(`#/lesson/${values.lesson}`, values.url).href);
const card = page.locator('.ckl-card');
await card.waitFor({ timeout: 60_000 });
step(`lab card: ${(await card.locator('h3').textContent())?.trim()}`);
await shot(page, '1-card');
await card.locator('button.btn.primary').click();
step('started');
await page.locator('.ckl-overlay .ckl-stage').waitFor({ timeout: 600_000 }).catch(async (e) => { console.log('CARD', (await card.textContent().catch(() => ''))?.slice(0, 600)); await fail(e); }); // a C1 lab's setup can wait for a VM import
step('workspace open');
await page.waitForFunction(() => document.querySelectorAll('.ckl-node').length === 3 && [...document.querySelectorAll('.ckl-node')].every((n) => n.getAttribute('data-state') === 'ready'), null, { timeout: 120_000, polling: 500 });
step('three Ready servers on the nodes panel');
const frame = page.frameLocator('.ckl-console iframe');
await frame.locator('body').waitFor({ timeout: 60_000 });
await page.waitForFunction(() => (document.querySelector('.ckl-console iframe')?.contentDocument?.body?.innerText ?? '').length > 50, null, { timeout: 120_000, polling: 500 });
step('console rendered');
await shot(page, '2-workspace');
// The first goal (of c0.first-look by default: list the nodes); the command is typed by clicking it in the steps.
// --command '' skips this step, for a lab whose first goal needs the editor.
if (values.command) {
  const cmd = page.locator('.cl-steps .cl-cmd', { hasText: values.command }).first();
  await cmd.click();
  await page.locator('.ckl-term .xterm').click();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelector('.cl-goals li[data-done="1"]') !== null, null, { timeout: 60_000, polling: 500 })
    .catch(async (e) => { console.log('TERMINAL', (await page.locator('.ckl-term .xterm-rows').textContent().catch(() => ''))?.slice(-1500)); await fail(e); });
  step(`first goal ticked: ${(await page.locator('.cl-goals li[data-done="1"]').first().textContent())?.trim()}`);
  await shot(page, '3-goal');
}
await page.locator('.ckl-back').click();
await card.waitFor();
step('back to the lesson');
if (logs.some((l) => l.startsWith('pageerror'))) console.log('PAGE LOG\n' + logs.join('\n'));
console.log('OK');
await browser.close();
