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
const { chromium } = await import('@playwright/test').catch(() => import('playwright'));

const { values } = parseArgs({ options: { url: { type: 'string', default: 'http://127.0.0.1:5173/' }, cpu: { type: 'string', default: '1' }, shots: { type: 'string', default: '' }, label: { type: 'string', default: 'run' }, goenv: { type: 'string', default: '' }, kubeargs: { type: 'string', default: '' } } });
const shots = values.shots;
if (shots) fs.mkdirSync(shots, { recursive: true });
const shot = async (page, name) => { if (shots) await page.screenshot({ path: path.join(shots, `${values.label}-${name}.png`) }); };

const browser = await chromium.launch({ headless: true, args: ['--js-flags=--max-old-space-size=4096'] });
const context = await browser.newContext({ viewport: { width: 1440, height: 1600 } });
// --goenv '{"kube":{"GOGC":"50"},"cozy":{...}}' overrides the Go runtime settings for an experiment.
if (values.goenv) await context.addInitScript((env) => { globalThis.__cozystackGoEnv = JSON.parse(env); }, values.goenv);
// --kubeargs '{"apiserver":["--watch-cache=false"]}' appends kube-apiserver/controller-manager flags.
if (values.kubeargs) await context.addInitScript((args) => { globalThis.__cozystackKubeArgs = JSON.parse(args); }, values.kubeargs);
const page = await context.newPage();
const logs = [];
page.on('console', (m) => { if (m.text().includes('cozystack-kw')) console.log('PROGRESS', m.text()); if (/Unhandled Error|remote_available|\] "|err=</.test(m.text())) return; if (/cozystack-kw|error|fail/i.test(m.text()) || m.type() === 'error') logs.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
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

const result = { cpuSlowdown: Number(values.cpu), rssAt: {} };
// Renderer RSS (MB) and the wasm memories at each stage: where the tab's memory comes from.
const stage = async (name) => {
  try {
    const info = await browser.newBrowserCDPSession().then((s) => s.send('SystemInfo.getProcessInfo'));
    const rss = info.processInfo.filter((p) => p.type === 'renderer').map((p) => { try { return Math.round(Number(/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${p.id}/status`, 'utf8'))?.[1] ?? 0) / 1000); } catch { return 0; } });
    const wasm = await page.evaluate(() => { const t = globalThis.__cozystackTab; return t ? { kube: Math.round(t.loaded.kube.wasmMemoryBytes() / 1e6), cozy: Math.round(t.loaded.cozy.wasmMemoryBytes() / 1e6), js: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6) } : null; });
    result.rssAt[name] = { rssMB: Math.max(...rss, 0), ...wasm };
    console.log('STAGE', name, JSON.stringify(result.rssAt[name]));
  } catch (e) { console.log('STAGE', name, String(e)); }
};
const sample = setInterval(() => void page.evaluate(() => ({ status: document.querySelector('.ckw-status')?.textContent, go: globalThis.__cozystackTab ? { kube: globalThis.__cozystackTab.kube.memStats?.(), cozy: globalThis.__cozystackTab.cozy.memStats?.() } : null })).then((value) => console.log('SAMPLE', JSON.stringify(value))).catch(() => {}), 30000);
sample.unref();
const t0 = Date.now();
await page.goto(new URL('#/sandbox/cozystack', values.url).href);
await page.locator('.sb-controls button.btn.primary').waitFor();
await stage('page');
await page.locator('.sb-controls button.btn.primary').click();
const tStart = Date.now();
await page.waitForFunction(() => !!globalThis.__cozystackTab || /did not start|not published/.test(document.querySelector(".ckw-status")?.textContent ?? ""), null, { timeout: 300_000, polling: 250 });
if (!(await page.evaluate(() => !!globalThis.__cozystackTab))) await fail(new Error("the platform did not start"));
result.apiReadyMs = Date.now() - tStart;
console.log('PROGRESS api-ready', result.apiReadyMs);
await stage('booted');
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
await stage('postgres-ready');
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
await stage('psql-done');
await page.keyboard.type('\\q\n');
await page.waitForTimeout(500);
await page.locator('#ckw-who').selectOption('platform-admin');
await term.focus();
await run('kubectl get nodes', 'control-plane');
await run('kubectl get postgreses -n tenant-root', 'WORKLOADS');
await page.locator('.ckw-term').scrollIntoViewIfNeeded();
await shot(page, '4-terminal');

// Include a virtual machine, as the C1 memory acceptance scenario requires.
await page.evaluate(async () => {
  const tab = globalThis.__cozystackTab;
  for (const [plural, kind, name, spec] of [
    ['vmdisks', 'VMDisk', 'memory-disk', { source: { http: { url: 'https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img' } }, storage: '2Gi', storageClass: 'replicated' }],
    ['vminstances', 'VMInstance', 'memory-vm', { runStrategy: 'Always', instanceType: 'u1.small', instanceProfile: 'cirros', disks: [{ name: 'memory-disk' }] }],
  ]) {
    const response = await tab.fetch(`/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-root/${plural}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ apiVersion: 'apps.cozystack.io/v1alpha1', kind, metadata: { name }, spec }) });
    if (!response.ok) throw new Error(await response.text());
  }
});
for (let attempt = 0; ; attempt++) {
  const running = await page.evaluate(async () => {
    const response = await globalThis.__cozystackTab.fetch('/apis/kubevirt.io/v1/namespaces/tenant-root/virtualmachineinstances/vm-instance-memory-vm');
    return response.ok && (await response.json()).status?.phase === 'Running';
  });
  if (running) break;
  if (attempt >= 360) throw new Error('The measurement VM did not become Running');
  await page.waitForTimeout(500);
}
result.vmRunning = true;
await stage('vm-running');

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
    // Where the resident memory sits: V8 reserves 8+ GB of address space per
    // wasm32 memory (bounds-check guard regions), wasm and JIT code lives in
    // executable anonymous mappings, the rest is the JS heap, Blink and malloc.
    const groups = {};
    let cur = null;
    for (const line of fs.readFileSync(`/proc/${p.id}/smaps`, 'utf8').split('\n')) {
      const h = /^([0-9a-f]+)-([0-9a-f]+) (\S+) \S+ \S+ \S+\s*(.*)$/.exec(line);
      if (h) {
        const size = (parseInt(h[2], 16) - parseInt(h[1], 16)) / 2 ** 30;
        const file = h[4] ? path.basename(h[4]) : '';
        cur = file ? `file:${file.replace(/\(deleted\)/, '').trim()}` : size >= 4 ? 'anon:wasm-memory-reservation' : h[3].includes('x') ? 'anon:executable-code' : 'anon:data';
        continue;
      }
      const r = /^Rss:\s+(\d+)/.exec(line);
      if (r && cur) groups[cur] = (groups[cur] ?? 0) + Number(r[1]) * 1024;
    }
    const breakdownMB = Object.fromEntries(Object.entries(groups).filter(([, v]) => v > 5e6).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, Math.round(v / 1e6)]));
    mem.push({ pid: p.id, rssMB: Math.round(rss / 1e6), pssMB: Math.round(pss / 1e6), breakdownMB });
  } catch { /* not ours */ }
}
result.renderers = mem;
result.goMemory = await page.evaluate(() => {
  const t = globalThis.__cozystackTab;
  return { kubeHeap: t.kube.memStats?.(), cozyHeap: t.cozy.memStats?.(), kubeWasmMB: Math.round(t.loaded.kube.wasmMemoryBytes() / 1e6), cozyWasmMB: Math.round(t.loaded.cozy.wasmMemoryBytes() / 1e6), jsHeapMB: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6) };
});
result.transferredMB = Math.round(bytes / 1e5) / 10;
console.log('RESULT', JSON.stringify(result));
if (logs.length) console.log('PAGE LOG\n' + logs.slice(-30).join('\n'));
await browser.close();
