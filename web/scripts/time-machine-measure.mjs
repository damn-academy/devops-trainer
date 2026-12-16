// Measures what one Time Machine version costs the learner's tab, in
// headless Chromium: each version runs in a browser of its own, the version
// page starts its control plane, the terminal lists the nodes and creates the
// example pod, and the pod must turn Running on a node of the live model.
// Then it records
//   download   bytes the tab fetched for the wasm (encodedDataLength, CDP)
//   wasm       size of the decoded tm-<version>.wasm
//   readyMs    from the start button to the sandbox's data-ready
//   podMs      from Enter on the create command to the Running pod
//   linear     the Go program's WebAssembly memory (instance.exports.mem)
//   jsHeap     JSHeapUsedSize of the page (CDP Performance.getMetrics)
//   rss        resident memory of the tab's renderer process (ps), the number
//              the operating system charges for the tab; rssBefore is the same
//              for the page before the start button
//   uaMemory   performance.measureUserAgentSpecificMemory(), where the page is
//              cross-origin isolated (otherwise null)
// and a screenshot of the sandbox. Prints one JSON line per version.
//
//   SHOTS=/w/shots TM_DEV=/w/tm-dist VERSIONS=v0.2,v1.36 node scripts/time-machine-measure.mjs
//   (TM_PUBLISHED=/w/tm-pub instead of TM_DEV measures the published, compressed objects)
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';
import { timeMachineServer } from './time-machine-vite.mjs';

const shots = path.resolve(process.env.SHOTS ?? 'tm-shots');
fs.mkdirSync(shots, { recursive: true });
const port = Number(process.env.PORT ?? 5182);
const server = await timeMachineServer({ port, logLevel: 'silent' });
const base = `http://127.0.0.1:${port}/`;
const query = process.env.TM_DEV ? '?tm-dev=/tm-dev/' : '';
const versions = (process.env.VERSIONS ?? '').split(',').filter(Boolean);

const num = (v) => v.slice(1).split('.').map(Number);
const older = (a, b) => { const [x, y] = [num(a), num(b)]; return x[0] - y[0] || x[1] - y[1]; };
/** The commands web/src/engine/time-machine/examples.ts offers first. */
function commands(v) {
  if (older(v, 'v0.4') <= 0) return { nodes: 'kubecfg list minions', create: 'kubecfg -c ~/pod.json create pods', pods: 'kubecfg list pods' };
  const nodes = older(v, 'v0.17') <= 0 ? 'kubectl get minions' : 'kubectl get nodes';
  const file = older(v, 'v0.18') <= 0 ? '~/pod.json' : '~/pod.yaml';
  return { nodes, create: `kubectl create -f ${file}`, pods: 'kubectl get pods' };
}

/** Resident memory (KiB) of the renderers of the browser started with userDataDir. */
function rendererRss(userDataDir) {
  const ps = execFileSync('ps', ['-eo', 'pid=,ppid=,rss=,args='], { encoding: 'utf8' });
  const rows = ps.split('\n').filter(Boolean).map((l) => {
    const m = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/.exec(l);
    return { pid: +m[1], ppid: +m[2], rss: +m[3], args: m[4] };
  });
  const main = rows.find((r) => r.args.includes(userDataDir) && !/--type=/.test(r.args));
  if (!main) return null;
  const below = new Set([main.pid]);
  for (let grew = true; grew;) {
    grew = false;
    for (const r of rows) if (below.has(r.ppid) && !below.has(r.pid)) { below.add(r.pid); grew = true; }
  }
  return rows.filter((r) => below.has(r.pid) && /--type=renderer/.test(r.args) && !/--extension-process/.test(r.args))
    .reduce((s, r) => s + r.rss, 0);
}

const out = [];
for (const v of versions) {
  // A browser of its own per version, so that its renderer holds one tab.
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-measure-'));
  const browser = await chromium.launchPersistentContext(userDataDir, { headless: true, viewport: { width: 1440, height: 1000 }, executablePath: process.env.CHROME || undefined });
  const res = { version: v };
  try {
    const page = browser.pages()[0] ?? await browser.newPage();
    page.on('pageerror', (e) => console.error(JSON.stringify({ version: v, pageerror: e.message })));
    // Keep the Go instance reachable for its linear memory.
    await page.addInitScript(() => {
      const inst = WebAssembly.instantiate;
      WebAssembly.instantiate = async function (...a) {
        const r = await inst.apply(this, a);
        const i = r.instance ?? r;
        if (i?.exports?.mem) globalThis.__tmInstance = i;
        return r;
      };
    });
    const cdp = await browser.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Performance.enable');
    const urls = new Map();
    let download = 0;
    cdp.on('Network.responseReceived', (e) => urls.set(e.requestId, e.response.url));
    cdp.on('Network.loadingFinished', (e) => {
      const u = urls.get(e.requestId) ?? '';
      if (/tm-v[\d.]+\.wasm|\/objects\/[0-9a-f]{64}\.(zstd|gzip)/.test(u)) download += e.encodedDataLength;
    });
    await page.goto(`${base}${query}#/time-machine/${v}`);
    await page.waitForSelector('.tm-startbar button:not([disabled])', { timeout: 60_000 });
    // The page alone, before the control plane loads.
    await page.waitForTimeout(1000);
    const before = rendererRss(userDataDir);
    res.rssBefore = before === null ? null : before * 1024;
    const t0 = Date.now();
    await page.click('.tm-startbar button');
    const ready = await page.waitForSelector('.tm-sandbox[data-ready="1"]', { timeout: 600_000 }).then(() => true, () => false);
    res.readyMs = Date.now() - t0;
    res.ready = ready;
    if (!ready) {
      res.status = await page.locator('.tm-status').innerText().catch(() => '');
      await page.screenshot({ path: path.join(shots, `${v}-failed.png`) });
      throw new Error(`not ready: ${res.status}`);
    }
    const c = commands(v);
    const term = page.locator('.tm-panes .cl-pane').first();
    const run = async (line, waitMs) => {
      await term.locator('.xterm').click();
      await page.keyboard.type(line, { delay: 3 });
      await page.keyboard.press('Enter');
      if (waitMs) await page.waitForTimeout(waitMs);
    };
    await page.waitForFunction(() => document.querySelectorAll('.tm-ready[data-ready="True"]').length === 3, null, { timeout: 120_000 }).catch(() => undefined);
    await run(c.nodes, 4000);
    const rows = await term.locator('.xterm-rows').innerText();
    res.nodesListed = /node-1/.test(rows) && /node-2/.test(rows) && /node-3/.test(rows);
    const tp = Date.now();
    await run(c.create);
    res.running = await page.waitForSelector('.tm-node [data-pod="hello"][data-phase="Running"]', { timeout: 120_000 }).then(() => true, () => false);
    res.podMs = Date.now() - tp;
    res.node = res.running ? await page.locator('.tm-node:has([data-pod="hello"])').getAttribute('data-node') : null;
    await run(c.pods, 4000);
    res.podsTail = (await term.locator('.xterm-rows').innerText()).split('\n').filter(Boolean).slice(-3);
    await page.locator('.tm-sandbox-section').screenshot({ path: path.join(shots, `${v}-sandbox.png`) });
    await page.screenshot({ path: path.join(shots, `${v}-page.png`), fullPage: true });
    // Memory once the cluster has run a pod.
    res.download = download;
    const mem = await page.evaluate(async () => {
      const r = { linear: globalThis.__tmInstance?.exports?.mem?.buffer?.byteLength ?? null, uaMemory: null, isolated: globalThis.crossOriginIsolated };
      if (globalThis.crossOriginIsolated && performance.measureUserAgentSpecificMemory) {
        try { r.uaMemory = (await performance.measureUserAgentSpecificMemory()).bytes; } catch (e) { r.uaMemory = String(e.name); }
      }
      return r;
    });
    Object.assign(res, mem);
    const metrics = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
    res.jsHeap = metrics.JSHeapUsedSize;
    const kib = rendererRss(userDataDir);
    res.rss = kib === null ? null : kib * 1024;
    res.wasm = fs.existsSync(path.join(process.env.TM_DEV ?? '', `tm-${v}.wasm`)) ? fs.statSync(path.join(process.env.TM_DEV, `tm-${v}.wasm`)).size : null;
  } catch (e) {
    res.error = String(e.message ?? e);
  } finally {
    await browser.close();
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }
  console.log(JSON.stringify(res));
  out.push(res);
}
await server.close();
if (process.env.RESULTS) fs.writeFileSync(process.env.RESULTS, JSON.stringify(out, null, 1) + '\n');
process.exit(out.every((r) => r.ready && r.running && r.nodesListed) ? 0 : 1);
