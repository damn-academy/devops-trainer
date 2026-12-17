#!/usr/bin/env node
// Opens C1 lab lessons one after another in one headless Chromium page (the
// in-tab platform lives on between lessons, as for a learner going through
// the course), starts each lab, waits for its workspace after the lab's own
// preparation and keeps a screenshot of it.
//
//   npx vite --config scripts/cozystack-lab.vite.config.ts --host 127.0.0.1 --port 5183 &
//   node scripts/cozystack-c1-labs-shots.mjs --url http://127.0.0.1:5183/ --shots <dir> \
//     --lessons cozystack-app-teams.lab-order-cluster,cozystack-app-teams.lab-front-cluster
//
// Needs web/public/cozystack-kw (tools/cozy-wasm/publish.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from '@playwright/test';

const { values } = parseArgs({ options: {
  url: { type: 'string', default: 'http://127.0.0.1:5183/' },
  lessons: { type: 'string', default: '' },
  shots: { type: 'string', default: '' },
  timeout: { type: 'string', default: '2400' },
} });
const lessons = values.lessons.split(',').filter(Boolean);
if (values.shots) fs.mkdirSync(values.shots, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--js-flags=--max-old-space-size=4096'] });
const page = await (await browser.newContext({ viewport: { width: 1600, height: 1000 } })).newPage();
const logs = [];
page.on('console', (m) => { if (m.type() === 'error' || /cozystack-kw|prepare/.test(m.text())) logs.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
page.on('pageerror', (e) => logs.push(`pageerror: ${String(e).slice(0, 300)}`));
const t0 = Date.now();
const step = (s) => console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s  ${s}`);
let failed = 0;
for (const [i, lesson] of lessons.entries()) {
  const name = lesson.replace(/^.*\.lab-/, '');
  try {
    if (i === 0) await page.goto(new URL(`#/lesson/${lesson}`, values.url).href);
    else await page.evaluate((l) => { location.hash = `#/lesson/${l}`; }, lesson);
    const card = page.locator('.ckl-card');
    await card.waitFor({ timeout: 60_000 });
    step(`${name}: card «${(await card.locator('h3').textContent())?.trim()}»`);
    await card.locator('button.btn.primary').click();
    // The workspace opens after the platform boots and the lab's preparation (a tenant cluster can take minutes).
    await page.locator('.ckl-overlay .ckl-stage').waitFor({ timeout: Number(values.timeout) * 1000 });
    await page.waitForFunction(() => document.querySelectorAll('.ckl-node').length === 3, null, { timeout: 120_000, polling: 500 });
    await page.waitForTimeout(5000);
    step(`${name}: workspace open, goals ${await page.locator('.cl-goals li').count()}`);
    if (values.shots) await page.screenshot({ path: path.join(values.shots, `${name}.png`) });
    await page.locator('.ckl-back').click();
    await card.waitFor();
  } catch (e) {
    failed++;
    step(`${name}: FAILED ${String(e).split('\n')[0]}`);
    if (values.shots) await page.screenshot({ path: path.join(values.shots, `${name}-failed.png`) }).catch(() => {});
    console.log('PAGE LOG\n' + logs.slice(-30).join('\n'));
    await page.locator('.ckl-back').click({ timeout: 5000 }).catch(() => {});
  }
}
if (logs.some((l) => l.startsWith('pageerror'))) console.log('PAGE ERRORS\n' + logs.filter((l) => l.startsWith('pageerror')).join('\n'));
await browser.close();
console.log(failed ? `FAILED ${failed}` : 'OK');
process.exit(failed ? 1 : 0);
