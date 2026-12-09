#!/usr/bin/env node
// Measures the in-tab Cozystack (#/sandbox/cozystack) in headless Chromium:
// time to the Cozystack API, ordering a Postgres in the real console, time
// to "Postgres Ready", SQL through psql on PGlite, and the renderer's memory
// (Linux: VmRSS and Pss of the renderer process, found over CDP).
//
//   node scripts/cozystack-kw-measure.mjs --url http://127.0.0.1:5173/ [--cpu 2] [--shots <dir>]
//
// --cpu N slows the renderer down N times (CDP Emulation.setCPUThrottlingRate),
// to stand in for a slower laptop. Needs web/public/cozystack-kw (tools/cozy-wasm/publish.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from '@playwright/test';

const { values } = parseArgs({ options: { url: { type: 'string', default: 'http://127.0.0.1:5173/' }, cpu: { type: 'string', default: '1' }, shots: { type: 'string', default: '' }, label: { type: 'string', default: 'run' } } });
const shots = values.shots;
if (shots) fs.mkdirSync(shots, { recursive: true });
const shot = async (page, name) => { if (shots) await page.screenshot({ path: path.join(shots, `${values.label}-${name}.png`) }); };

const browser = await chromium.launch({ headless: true, args: ['--js-flags=--max-old-space-size=4096'] });
const context = await browser.newContext({ viewport: { width: 1440, height: 1600 } });
const page = await context.newPage();
const logs = [];
page.on('console', (m) => { if (/Unhandled Error|remote_available|\] "|err=</.test(m.text())) return; if (/cozystack-kw|error|fail/i.test(m.text()) || m.type() === 'error') logs.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
page.on('pageerror', (e) => logs.push(`pageerror: ${String(e).slice(0, 300)}`));
const fail = async (e) => {
  console.log('FAILED', String(e).split('\n')[0], JSON.stringify(result));
  console.log('DUMP', await page.evaluate(async () => {
    const t = globalThis.__cozystackTab;
    let out = '';
    for (const a of [['get', 'hr,jobs,pods,pvc', '-n', 'tenant-root', '-o', 'wide'], ['get', 'hr', 'postgres-db', '-n', 'tenant-root', '-o', 'jsonpath={.status}'], ['get', 'clusters.postgresql.cnpg.io', 'postgres-db', '-n', 'tenant-root', '-o', 'yaml', '--show-managed-fields']]) {
      const r = await t.kubectl(a);
      out += `$ kubectl ${a.join(' ')}\n${r.stdout}${r.stderr}\n`;
    }
    return out;
  }).catch((x) => String(x)));
  console.log('STATUS', await page.locator('.ckw-status, .sb-stage').first().textContent().catch(() => '?'));
  await shot(page, 'failed');
  console.log('PAGE LOG\n' + logs.slice(-40).join('\n'));
  await browser.close();
  process.exit(1);
};
process.on('unhandledRejection', fail);
process.on('uncaughtException', fail);
const cdp = await context.newCDPSession(page);
if (Number(values.cpu) > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(values.cpu) });

let bytes = 0;
page.on('response', async (r) => {
  const len = Number(r.headers()['content-length'] ?? 0);
  bytes += len;
});

const result = { cpuSlowdown: Number(values.cpu) };
const t0 = Date.now();
await page.goto(new URL('#/sandbox/cozystack', values.url).href);
await page.locator('.sb-controls button.btn.primary').click();
const tStart = Date.now();
await page.waitForFunction(() => !!globalThis.__cozystackTab || /did not start|not published/.test(document.querySelector(".ckw-status")?.textContent ?? ""), null, { timeout: 150_000, polling: 250 });
if (!(await page.evaluate(() => !!globalThis.__cozystackTab))) await fail(new Error("the platform did not start"));
result.apiReadyMs = Date.now() - tStart;
result.marks = await page.evaluate(() => globalThis.__cozystackTab.marks);
await page.waitForSelector('iframe.ckw-console');
const frame = page.frameLocator('iframe.ckw-console');
await frame.locator('body').waitFor();
await page.waitForTimeout(3000);
await shot(page, '1-console');

// Order a Postgres in the console: Marketplace → Postgres → name → Deploy.
const tOrder = Date.now();
const fr = page.frames().find((f) => f.url().includes('/cozystack-kw/console/'));
const go = (p) => fr.evaluate((to) => { history.pushState(null, '', to); dispatchEvent(new PopStateEvent('popstate')); }, p);
await go('/cozystack-kw/console/marketplace/postgres');
await page.waitForTimeout(2000);
await shot(page, '2-order-form');
const name = fr.getByRole('textbox').first();
await name.fill('db');
await fr.getByRole('button', { name: /^Deploy$/ }).click();
result.orderedVia = 'console';
// Polled from here: page.waitForFunction takes a promise for a truthy value.
for (let i = 0; ; i++) {
  const ready = await page.evaluate(async () => {
    const r = await globalThis.__cozystackTab.fetch('/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-root/postgreses/db');
    if (!r.ok) return false;
    const b = await r.json();
    return (b.status?.conditions ?? []).some((c) => c.type === 'Ready' && c.status === 'True');
  });
  if (ready) break;
  if (i > 600) await fail(new Error('Postgres did not become Ready in 5 minutes'));
  await page.waitForTimeout(500);
}
result.postgresReadyMs = Date.now() - tOrder;
result.pageToPostgresReadyMs = Date.now() - t0;
await go('/cozystack-kw/console/console/postgreses/db');
await page.waitForTimeout(3000);
await shot(page, '3-postgres-detail');

result.cluster = await page.evaluate(async () => {
  const t = globalThis.__cozystackTab;
  const r = await t.kubectl(['get', 'clusters.postgresql.cnpg.io', '-A', '-o', 'jsonpath={range .items[*]}{.metadata.namespace}/{.metadata.name} instances={.spec.instances} ready={.status.readyInstances} phase={.status.phase};{end}']);
  return r.stdout + r.stderr;
});
// SQL in the terminal: psql on PGlite.
const term = page.locator('.ckw-term .xterm-helper-textarea');
await term.focus();
const tSql = Date.now();
// The terminal takes the next line once the previous command has finished.
// Done when the expected output is on screen and the last line is a fresh prompt.
const run = async (line, expect) => {
  await page.keyboard.type(line + '\n');
  for (let i = 0; i < 480; i++) {
    const text = await page.evaluate(() => [...document.querySelectorAll('.ckw-term .xterm-rows > div')].map((d) => d.textContent.trimEnd()).filter(Boolean).join('\n'));
    if (text.includes(expect) && /(app[=-]>|\$)$/.test(text)) return;
    await page.waitForTimeout(250);
  }
  await fail(new Error(`no "${expect}" after ${line}`));
};
await run('psql -h postgres-db-rw app', 'Type "help" for help.');
await run('CREATE TABLE notes (id int, body text);', 'CREATE TABLE');
await run("INSERT INTO notes VALUES (1, 'hello from the tab');", 'INSERT 0 1');
await run('SELECT * FROM notes;', '(1 row)');
result.psqlFirstQueryMs = Date.now() - tSql;
await page.keyboard.type('\\q\n');
await page.waitForTimeout(500);
await page.locator('#ckw-who').selectOption('platform-admin');
await term.focus();
await run('kubectl get nodes', 'control-plane');
await run('kubectl get postgreses -n tenant-root', 'WORKLOADS');
await page.locator('.ckw-term').scrollIntoViewIfNeeded();
await shot(page, '4-terminal');

// Memory of the renderer.
const info = await browser.newBrowserCDPSession().then((s) => s.send('SystemInfo.getProcessInfo'));
const renderers = info.processInfo.filter((p) => p.type === 'renderer');
const mem = [];
for (const p of renderers) {
  try {
    const status = fs.readFileSync(`/proc/${p.id}/status`, 'utf8');
    const rss = Number(/VmRSS:\s+(\d+)/.exec(status)?.[1] ?? 0) * 1024;
    const roll = fs.readFileSync(`/proc/${p.id}/smaps_rollup`, 'utf8');
    const pss = Number(/Pss:\s+(\d+)/.exec(roll)?.[1] ?? 0) * 1024;
    mem.push({ pid: p.id, rssMB: Math.round(rss / 1e6), pssMB: Math.round(pss / 1e6) });
  } catch { /* not ours */ }
}
result.renderers = mem;
result.goMemory = await page.evaluate(() => {
  const t = globalThis.__cozystackTab;
  return { kubeWasmMB: Math.round(t.loaded.kube.wasmMemoryBytes() / 1e6), cozyWasmMB: Math.round(t.loaded.cozy.wasmMemoryBytes() / 1e6), jsHeapMB: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6) };
});
result.transferredMB = Math.round(bytes / 1e5) / 10;
console.log('RESULT', JSON.stringify(result));
if (logs.length) console.log('PAGE LOG\n' + logs.slice(-30).join('\n'));
await browser.close();
