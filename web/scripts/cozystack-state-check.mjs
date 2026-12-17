#!/usr/bin/env node
// Real Chromium reload test, including IndexedDB, memetcd UIDs, SQL and an off node.
// Run in the work pod against the E3 Vite server. CPU=2 matches SPIKE.md.
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
const url = process.env.URL ?? 'http://127.0.0.1:5183/';
const browser = await chromium.launch({ headless: true });
process.on('SIGTERM', async () => { await browser.close(); process.exit(143); });
const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
// GOENV='{"kube":{"GOMEMLIMIT":"950MiB"}}' overrides the Go runtime settings for an experiment.
if (process.env.GOENV) await context.addInitScript((env) => { globalThis.__cozystackGoEnv = JSON.parse(env); }, process.env.GOENV);
// KUBEARGS='{"apiserver":["--watch-cache=false"]}' appends kube-apiserver/controller-manager flags.
if (process.env.KUBEARGS) await context.addInitScript((args) => { globalThis.__cozystackKubeArgs = JSON.parse(args); }, process.env.KUBEARGS);
const page = await context.newPage();
const cdp = await context.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CPU ?? 2) });
page.on('console', (m) => { if (m.type() === 'error' || /panic|fatal|exited|failed|cozystack-kw/.test(m.text())) console.log('BROWSER', m.type(), m.text().slice(0, 1500)); });
page.on('pageerror', (e) => console.error('PAGEERROR', String(e)));
const progress = setInterval(() => { void page.locator('.cl-status, .ckl-status, .ckl-card .err').allTextContents().then((text) => console.log('STATUS', text.join(' | '))).catch(() => {}); }, 30_000);
const open = async () => {
  await page.locator('.ckl-card button.btn.primary').click();
  await page.locator('.ckl-stage').waitFor({ timeout: 360_000 });
};
try {
  await page.goto(`${url}#/lesson/cozystack-fundamentals.lab-first-look`);
  await open();
  console.log('Fresh boot ready');
  await page.evaluate(async () => {
    const t = globalThis.__cozystackTab;
    const r = await t.fetch('/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-root/postgreses', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiVersion: 'apps.cozystack.io/v1alpha1', kind: 'Postgres', metadata: { name: 'persist' }, spec: { replicas: 2, size: '1Gi' } }),
    });
    if (!r.ok) throw new Error(await r.text());
  });
  const deadline = Date.now() + 180_000;
  for (;;) {
    const ready = await page.evaluate(async () => {
      const t = globalThis.__cozystackTab;
      const c = await t.client.getOr('/apis/postgresql.cnpg.io/v1/namespaces/tenant-root/clusters/postgres-persist');
      return c?.status?.readyInstances === 2 && c?.status?.phase === 'Cluster in healthy state';
    });
    if (ready) break;
    assert.ok(Date.now() < deadline, 'Postgres readiness timed out');
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  console.log('Postgres ready');
  const before = await page.evaluate(async () => {
    const { ensurePlatform } = await import('/src/engine/cozystack-kw/stage.ts');
    const { databaseFor } = await import('/src/engine/cozystack-kw/psql.ts');
    const { s3store } = await import('/src/engine/cozystack-kw/apps/s3store.ts');
    const p = await ensurePlatform();
    await (await databaseFor('tenant-root/postgres-persist')).exec('CREATE TABLE reload_rows (id int); INSERT INTO reload_rows VALUES (42);');
    p.files['saved.txt'] = 'home survives';
    p.record.typed.push({ line: 'reload-marker', out: 'saved', exit: 0, who: 'admin', at: p.record.clock() });
    s3store.put('reload-bucket', 'marker', 'object survives');
    p.tab.nodes.fail('srv3');
    const pods = (await p.tab.client.get('/api/v1/namespaces/tenant-root/pods')).items.filter((p) => p.metadata.labels?.['cnpg.io/cluster'] === 'postgres-persist' && p.metadata.labels?.['cnpg.io/podRole'] === 'instance');
    await p.checkpoint.save();
    return pods.map((p) => p.metadata.uid).sort();
  });
  assert.equal(before.length, 2, 'both instance pods must exist before snapshot');
  console.log('Snapshot committed', before);
  await page.reload();
  const start = Date.now();
  await open();
  const readyMs = Date.now() - start;
  console.log('Restored platform ready', readyMs);
  page.setDefaultTimeout(120_000);
  const after = await page.evaluate(async () => {
    const { ensurePlatform } = await import('/src/engine/cozystack-kw/stage.ts');
    const { databaseFor } = await import('/src/engine/cozystack-kw/psql.ts');
    const { s3store } = await import('/src/engine/cozystack-kw/apps/s3store.ts');
    const p = await ensurePlatform();
    const rows = (await (await databaseFor('tenant-root/postgres-persist')).query('SELECT * FROM reload_rows')).rows;
    const pods = (await p.tab.client.get('/api/v1/namespaces/tenant-root/pods')).items.filter((p) => p.metadata.labels?.['cnpg.io/cluster'] === 'postgres-persist' && p.metadata.labels?.['cnpg.io/podRole'] === 'instance');
    return { rows, pods: pods.map((p) => p.metadata.uid).sort(), off: p.tab.nodes.failed(), home: p.files['saved.txt'], marker: p.record.typed.some((r) => r.line === 'reload-marker'), object: s3store.get('reload-bucket', 'marker')?.body, marks: p.tab.marks };
  });
  assert.deepEqual(after.rows, [{ id: 42 }]);
  assert.deepEqual(after.pods, before);
  assert.deepEqual(after.off, ['srv3']);
  assert.equal(after.home, 'home survives');
  assert.equal(after.marker, true);
  assert.equal(after.object, 'object survives');
  console.log('RESTORE', JSON.stringify({ readyMs, ...after }));
  page.once('dialog', (dialog) => dialog.accept());
  await Promise.all([page.waitForEvent('load'), page.locator('.ckl-reset').click()]);
  await open();
  const clean = await page.evaluate(async () => {
    const t = globalThis.__cozystackTab;
    return { cluster: await t.client.getOr('/apis/postgresql.cnpg.io/v1/namespaces/tenant-root/clusters/postgres-persist'), off: t.nodes.failed() };
  });
  assert.equal(clean.cluster, undefined);
  assert.deepEqual(clean.off, []);
  console.log('PASS: reload preserves native objects, SQL, S3, home, recorder and powered-off node; reset starts clean');
} finally {
  clearInterval(progress);
  await browser.close();
}
