#!/usr/bin/env node
// Chromium check of how soon a C1 lab saves (personas C1 round 2, 18.12.2026:
// a database deleted and a goal reached less than a minute before a reload
// were back or unticked after it). In the lab «Свой тенант» the learner reads
// the tenantsecrets (a goal reached by a command that changes nothing), then
// orders a Redis `marker` the lab does not prepare and deletes it; the check
// measures how soon each change was written to the checkpoint, reloads the
// page and expects the marker to stay gone and the goal to stay reached.
//
// Run in the work pod against a dev server of scripts/cozystack-lab.vite.config.ts:
//   node scripts/cozystack-c1-save-check.mjs http://127.0.0.1:5191/
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const base = process.argv[2] ?? 'http://127.0.0.1:5173/';
const LAB = '#/lesson/cozystack-app-teams.lab-own-tenant';
const browser = await chromium.launch({ headless: true });
process.on('SIGTERM', async () => { await browser.close(); process.exit(143); });
const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
page.on('pageerror', (e) => console.error('PAGE', String(e)));
const wait = async (what, fn, timeout = 300_000) => {
  const end = Date.now() + timeout;
  for (;;) {
    const v = await fn().catch(() => undefined);
    if (v) return v;
    if (Date.now() > end) throw new Error(`timed out: ${what}`);
    await new Promise((r) => setTimeout(r, 500));
  }
};
const savedAt = () => page.evaluate(() => new Promise((resolve) => {
  const r = indexedDB.open('damn-academy-cozystack', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('checkpoints');
  r.onsuccess = () => {
    const g = r.result.transaction('checkpoints').objectStore('checkpoints').get('course');
    g.onsuccess = () => resolve(g.result?.savedAt ?? 0);
    g.onerror = () => resolve(0);
  };
  r.onerror = () => resolve(0);
}));
const phase = (plural, name) => page.evaluate(async ([pl, n]) => {
  const o = await globalThis.__cozystackTab.client.getOr(`/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-academy/${pl}/${n}`);
  return !o ? 'gone' : o.metadata.deletionTimestamp ? 'deleting' : 'present';
}, [plural, name]);
const MARKER = 'apiVersion: apps.cozystack.io/v1alpha1\nkind: Redis\nmetadata:\n  name: marker\n  namespace: tenant-academy\nspec:\n  replicas: 1\n  size: 1Gi\n';
const open = async () => {
  await page.goto(`${base}${LAB}`);
  await page.locator('.ckl-card button.btn.primary').click({ timeout: 60_000 });
  await wait('the lab stage', async () => page.evaluate(() => !!globalThis.__cozyLab && !!globalThis.__cozystackTab));
};
const type = (line) => page.evaluate((l) => globalThis.__cozyLab.type(l, true), line);

try {
  await open();
  await wait('database orders prepared', async () => (await phase('postgreses', 'orders')) === 'present');
  // The learner's file, as nano would leave it.
  await page.evaluate(async (text) => { (await (await import('/src/engine/cozystack-kw/stage.ts')).ensurePlatform()).files['marker.yaml'] = text; }, MARKER);
  // Let the first saves of the preparation pass, so the measured save is the command's.
  await new Promise((r) => setTimeout(r, 25_000));

  const g0 = Date.now();
  await type('kubectl get tenantsecrets -n tenant-academy');
  await wait('goal tenantsecrets reached', async () => page.evaluate(() => globalThis.__cozyLab.done.has('tenantsecrets')), 120_000);
  const goalSaved = await wait('a checkpoint after the goal', async () => { const s = await savedAt(); return s > g0 ? s : 0; }, 60_000);
  console.log(`goal saved ${goalSaved - g0} ms after the command that reached it`);
  assert.ok(goalSaved - g0 < 15_000, `the goal was saved ${goalSaved - g0} ms after its command`);

  const c0 = Date.now();
  await type('kubectl apply -f marker.yaml');
  await wait('marker created', async () => (await phase('redises', 'marker')) === 'present', 60_000);
  const created = await wait('a checkpoint after the order', async () => { const s = await savedAt(); return s > c0 ? s : 0; }, 60_000);
  console.log(`order saved ${created - c0} ms after the command`);
  assert.ok(created - c0 < 15_000, `the order was saved ${created - c0} ms after the command`);
  await new Promise((r) => setTimeout(r, 25_000));

  const t0 = Date.now();
  await type('kubectl delete redis.apps.cozystack.io -n tenant-academy marker');
  const first = await wait('a checkpoint after the deletion', async () => { const s = await savedAt(); return s > t0 ? s : 0; }, 60_000);
  console.log(`first save ${first - t0} ms after the command`);
  assert.ok(first - t0 < 15_000, `the deletion was saved ${first - t0} ms after the command`);
  // The settled save: by then the deletion has gone further than at the first save.
  await wait('the settled save', async () => (await savedAt()) > t0 + 20_000, 60_000);
  console.log(`marker at the settled save: ${await phase('redises', 'marker')}`);

  await page.reload();
  await page.locator('.ckl-card button.btn.primary').click({ timeout: 60_000 });
  await wait('the lab stage after the reload', async () => page.evaluate(() => !!globalThis.__cozyLab && !!globalThis.__cozystackTab));
  await wait('database orders after the reload', async () => (await phase('postgreses', 'orders')) === 'present');
  await wait('marker gone after the reload', async () => (await phase('redises', 'marker')) === 'gone', 180_000);
  await new Promise((r) => setTimeout(r, 15_000));
  assert.equal(await phase('redises', 'marker'), 'gone', 'the deleted marker came back after the reload');
  assert.ok(await wait('goal restored', async () => page.evaluate(() => globalThis.__cozyLab.done.has('tenantsecrets')), 60_000));
  console.log('SAVE CHECK OK');
} finally {
  await browser.close();
}
