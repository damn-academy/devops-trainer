// End-to-end check of the Kubernetes Time Machine in headless Chromium: the
// timeline page, then for every version available (v1.37 from the published
// kube-wasm node, plus the builds in TM_PUBLISHED or TM_DEV) the version
// page starts its control plane, the terminal runs the version's "list
// nodes" command and creates a pod from the example manifest, and the pod
// must appear Running on a node of the live model. Screenshots of the
// timeline and of each version page (desktop and 390x844) go to SHOTS.
// Prints JSON lines; exits 1 when a check fails.
//
//   SHOTS=/w/shots [TM_PUBLISHED=/w/tm-pub] [TM_DEV=/w/tm-dist] [VERSIONS=v1.37,v0.4] node scripts/time-machine-e2e.mjs
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { timeMachineServer } from './time-machine-vite.mjs';

const shots = path.resolve(process.env.SHOTS ?? 'tm-shots');
fs.mkdirSync(shots, { recursive: true });
const port = Number(process.env.PORT ?? 5198);
const server = await timeMachineServer({ port, logLevel: 'silent' });
const base = `http://127.0.0.1:${port}/`;
const t0 = Date.now();
const log = (o) => console.log(JSON.stringify({ s: Math.round((Date.now() - t0) / 100) / 10, ...o }));
let failed = 0;
const expect = (ok, what, extra = {}) => { if (!ok) failed++; log({ check: what, ok, ...extra }); };

function versionsAvailable() {
  const out = new Set(['v1.37']);
  if (process.env.TM_PUBLISHED) {
    const m = JSON.parse(fs.readFileSync(path.join(process.env.TM_PUBLISHED, 'time-machine.json'), 'utf8'));
    for (const v of Object.keys(m.versions)) out.add(v);
  }
  if (process.env.TM_DEV) for (const f of fs.readdirSync(process.env.TM_DEV)) { const m = /^tm-(v\d+\.\d+)\.wasm$/.exec(f); if (m) out.add(m[1]); }
  return process.env.VERSIONS ? process.env.VERSIONS.split(',') : [...out];
}

const num = (v) => v.slice(1).split('.').map(Number);
const older = (a, b) => { const [x, y] = [num(a), num(b)]; return x[0] - y[0] || x[1] - y[1]; };
/** The commands web/src/engine/time-machine/examples.ts offers first. */
function commands(v) {
  if (older(v, 'v0.4') <= 0) return { nodes: 'kubecfg list minions', create: 'kubecfg -c ~/pod.json create pods', pods: 'kubecfg list pods' };
  const nodes = older(v, 'v0.17') <= 0 ? 'kubectl get minions' : 'kubectl get nodes';
  const file = older(v, 'v0.18') <= 0 ? '~/pod.json' : '~/pod.yaml';
  return { nodes, create: `kubectl create -f ${file}`, pods: 'kubectl get pods' };
}

/** Saves answers of the real v1.37 control plane: the fixtures of tests/time-machine.test.ts. */
async function recorder(page, ...items) {
  const rec = await page.evaluate(async (items) => {
    const out = {};
    for (const [file, args] of items) {
      const r = await globalThis.__tm.cli(args);
      try { out[file] = JSON.parse(r.stdout); } catch { out[file] = { error: r.stderr, args }; }
    }
    return out;
  }, items);
  fs.mkdirSync(process.env.RECORD, { recursive: true });
  for (const [f, o] of Object.entries(rec)) fs.writeFileSync(path.join(process.env.RECORD, f), JSON.stringify(o, null, 1) + '\n');
  log({ recorded: Object.keys(rec) });
}

const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME || undefined });
try {
  for (const [label, viewport] of [['desktop', { width: 1440, height: 1000 }], ['phone', { width: 390, height: 844 }]]) {
    const page = await browser.newPage({ viewport });
    await page.goto(`${base}#/time-machine`);
    await page.waitForSelector('.tm-era .tm-ver');
    const chips = await page.locator('.tm-ver').count();
    expect(chips === 58, `timeline lists 58 versions (${label})`, { chips });
    await page.waitForTimeout(1500);
    const live = await page.locator('.tm-ver.tm-live').evaluateAll((els) => els.map((e) => e.dataset.version));
    log({ live });
    await page.screenshot({ path: path.join(shots, `time-machine-${label}.png`), fullPage: label === 'desktop' });
    await page.close();
  }

  const devQuery = process.env.TM_DEV ? '?tm-dev=/tm-dev/' : '';
  for (const v of versionsAvailable()) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    page.on('pageerror', (e) => log({ version: v, pageerror: e.message }));
    page.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) log({ version: v, console: m.text().slice(0, 300) }); });
    const ts = Date.now();
    await page.goto(`${base}${devQuery}#/time-machine/${v}`);
    await page.waitForSelector('.tm-startbar button:not([disabled])', { timeout: 60_000 });
    await page.click('.tm-startbar button');
    const ready = await page.waitForSelector('.tm-sandbox[data-ready="1"]', { timeout: 600_000 }).then(() => true, () => false);
    expect(ready, `${v}: control plane ready`, { ms: Date.now() - ts, status: await page.locator('.tm-status').innerText() });
    if (!ready) { await page.screenshot({ path: path.join(shots, `version-${v}-failed.png`) }); await page.close(); continue; }
    const c = commands(v);
    const term = page.locator('.tm-panes .cl-pane').first();
    const run = async (line, waitMs = 1500) => {
      await term.locator('.xterm').click();
      await page.keyboard.type(line, { delay: 3 });
      await page.keyboard.press('Enter');
      await page.waitForTimeout(waitMs);
    };
    // The nodes register in the first seconds; list them once they are Ready in the model.
    await page.waitForFunction(() => document.querySelectorAll('.tm-ready[data-ready="True"]').length === 3, null, { timeout: 120_000 }).catch(() => undefined);
    await run(c.nodes, 4000);
    const rows = await term.locator('.xterm-rows').innerText();
    expect(/node-1/.test(rows) && /node-2/.test(rows) && /node-3/.test(rows), `${v}: "${c.nodes}" lists node-1..3`, { tail: rows.split('\n').filter(Boolean).slice(-6) });
    const record = process.env.RECORD && v === 'v1.37' ? recorder : null;
    // The pod as the apiserver accepts it, before any node touched it (a server-side dry run).
    if (record) await record(page, ['v1-pod-pending.json', ['create', '-f', '/root/pod.yaml', '--dry-run=server', '-o', 'json']], ['v1-api.json', ['get', '--raw', '/api']]);
    await run(c.create, 3000);
    const landed = await page.waitForSelector('.tm-node [data-pod="hello"][data-phase="Running"]', { timeout: 120_000 }).then(() => true, () => false);
    const node = landed ? await page.locator('.tm-node:has([data-pod="hello"])').getAttribute('data-node') : null;
    expect(landed, `${v}: pod hello Running on a node in the model`, { node });
    if (record) await record(page, ['v1-pod.json', ['get', 'pod', 'hello', '-o', 'json']], ['v1-node.json', ['get', 'node', 'node-1', '-o', 'json']]);
    await run(c.pods, 4000);
    log({ version: v, pods: (await term.locator('.xterm-rows').innerText()).split('\n').filter(Boolean).slice(-5) });
    await page.locator('.tm-sandbox-section').screenshot({ path: path.join(shots, `version-${v}-sandbox.png`) });
    await page.screenshot({ path: path.join(shots, `version-${v}-desktop.png`), fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(shots, `version-${v}-phone.png`), fullPage: true });
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
log({ done: true, failed, shots });
process.exit(failed ? 1 : 0);
