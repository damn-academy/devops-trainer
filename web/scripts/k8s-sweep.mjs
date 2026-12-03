// End-to-end sweep of every Kubernetes practice terminal (lessons, docs
// sections, exams) on the simulator, on the real cluster in the tab and on
// the real cluster on the company's server (the server lab):
// each terminal is mounted with the same mountLab the pages use, every task
// of it is driven from scripts/k8s-sweep/catalog.mjs by typing into the
// terminal — first a wrong attempt that must not pass, then the solution
// that must — and a JSON line per task records the result and the time.
//
//   PLAYWRIGHT_BROWSERS_PATH=... ENGINES=sim,real ONLY=k8s-1.first-pod OUT=/tmp/sweep.jsonl \
//     node scripts/k8s-sweep.mjs
//
// ONLY: comma-separated prefixes of terminal keys. SKIP: the same, left out.
// ALL=1 on the real engine also runs tasks marked simulator-only (to see
// what fails there); otherwise they are reported as sim-only and not run.
// The published node must be served at /rv64/node/, its core at
// /rv64/rv64_core_bg.wasm and the image registry at /registry/.
//
// ENGINES=server runs the terminals on a server lab (tools/server-lab):
// SERVER_LAB_URL is the lab's address as the browser reaches it and
// SERVER_LAB_TOKEN an invitation token; the page's origin
// (http://localhost:PORT) must be among the lab's course origins.
import { appendFileSync } from 'node:fs';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { CATALOG } from './k8s-sweep/catalog.mjs';

const engines = (process.env.ENGINES ?? 'sim').split(',');
const only = process.env.ONLY?.split(',').filter(Boolean);
const skip = process.env.SKIP?.split(',').filter(Boolean) ?? [];
const out = process.env.OUT;
const server = await createServer({ server: { port: Number(process.env.PORT ?? 5197), hmr: false, watch: null }, logLevel: 'silent' });
await server.listen();
const base = `http://localhost:${server.config.server.port}/`;
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME || undefined });
const t0 = Date.now();
const log = (o) => {
  const line = JSON.stringify({ s: Math.round((Date.now() - t0) / 100) / 10, ...o });
  console.log(line);
  if (out) appendFileSync(out, line + '\n');
};
let failed = 0;

const HOST = '#k8s-sweep-host';
const termText = (page) => page.evaluate((sel) => document.querySelector(`${sel} .xterm-rows`)?.textContent ?? '', HOST);
/** The simulator's worker-N as the real cluster names it (kube-lite/real-facts.ts, realNodeName). */
const realNames = (line) => line.replace(/\bworker-(\d+)\b/g, (_, n) => `kuberoot-${Number(n).toString(16).padStart(6, '0')}`);
let currentEngine = 'sim';
/** The real clusters: the tab's and the server's. */
const isReal = (engine) => engine === 'real' || engine === 'server';
async function type(page, line, timeout = Number(process.env.PROMPT_S ?? 600) * 1000) {
  // A hard cap: whatever hangs (the page, a click), the sweep goes on and says so.
  let timer;
  const cap = new Promise((r) => { timer = setTimeout(() => r('hung'), timeout + 180_000); });
  const r = await Promise.race([typeOnce(page, line, timeout), cap]);
  clearTimeout(timer);
  // A command that never gives the prompt back (see the deletion note in the report) is interrupted, so the next lines reach the shell.
  if (r === 'no-prompt') {
    log({ noPrompt: line.slice(0, 120) });
    await page.keyboard.press('Control+C').catch(() => undefined);
    await page.waitForTimeout(2000);
  }
  if (r === 'hung') {
    log({ hung: line.slice(0, 120) });
    await page.keyboard.press('Control+C').catch(() => undefined);
  }
}
async function typeOnce(page, line, timeout) {
  if (isReal(currentEngine)) line = realNames(line);
  if (process.env.TRACE) log({ type: line.slice(0, 120) });
  const term = page.locator(`${HOST} .xterm`).first();
  await term.click({ force: true, timeout: 60_000 });
  await page.keyboard.type(line, { delay: 1 });
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  // The prompt comes back when the command and the check after it are done.
  const prompt = await page.waitForFunction((sel) => {
    const rows = document.querySelector(`${sel} .xterm-rows`)?.textContent ?? '';
    return /\$\s*$/.test(rows.trimEnd() + ' ');
  }, HOST, { timeout }).then(() => true, () => false);
  if (!prompt) return 'no-prompt';
  // The check runs after the prompt; give it a moment (the real one reads the cluster).
  await page.waitForFunction((sel) => !document.querySelector(`${sel} .lab`)?.hasAttribute('data-checking'), HOST, { timeout: 120_000 }).catch(() => undefined);
  await page.waitForTimeout(800);
}
const done = (page, task) => page.locator(`${HOST} li.goal.done[data-task="${task}"]`).count().then((n) => n > 0);
async function waitDone(page, task, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (await done(page, task)) return true; await page.waitForTimeout(500); }
  return done(page, task);
}
const failText = (page) => page.locator(`${HOST} .lab-fail`).allInnerTexts().then((x) => x.join(' | ').slice(0, 300)).catch(() => '');

/** kubectl on the real cluster of the engine, with the learner's kubeconfig (no terminal output). */
const realKubectl = (page, engine, args) => page.evaluate(async ({ a, engine }) => {
  const cluster = engine === 'server'
    ? (await import('/src/engine/serverlab/cluster.ts')).activeServerCluster()
    : (await import('/src/engine/kube-wasm/tab-cluster.ts')).tabCluster();
  const r = await cluster.kubectl(a);
  return r.stdout + r.stderr;
}, { a: args, engine });

async function awaitState(page, engine, w) {
  const re = new RegExp(w.match);
  const end = Date.now() + (isReal(engine) ? (w.s ?? 600) * 1000 : 120_000);
  let last = '';
  while (Date.now() < end) {
    if (isReal(engine)) {
      last = await realKubectl(page, engine, w.args.map(realNames));
      if (re.test(last)) return true;
      await page.waitForTimeout(5000);
    } else {
      // The simulator's clock: let a minute pass; the checks below retry.
      await type(page, 'cluster ff 60s');
      return true;
    }
  }
  log({ await_timeout: w.args.join(' '), last: last.slice(-200) });
  return false;
}

/** Mounts one inventory terminal into the page with the chosen engine. */
async function mount(page, key, engine) {
  return page.evaluate(async ({ key, engine, all, host }) => {
    const [{ registry, loadRegistry }, { k8sTerminals }, { mountLab }, eng] = await Promise.all([
      import('/src/core/registry.ts'), import('/src/blocks/kubernetes/inventory.ts'), import('/src/app/terminal-section.ts'), import('/src/app/real-engine.ts'),
    ]);
    // The start page loads only the kubernetes block; terminals of other blocks (deep) need every module.
    await loadRegistry();
    const x = k8sTerminals(registry).find((y) => y.key === key);
    if (!x) throw new Error(`no terminal ${key}`);
    const marks = Object.fromEntries(x.tasks.map((t) => [t.id, engine === 'server' ? (eng.taskOnReal(t, 'server').runs ? 'real' : 'sim-only') : t.real ? ('simOnly' in t.real ? 'sim-only' : 'realOnly' in t.real ? 'real-only' : 'real') : 'unmarked']));
    if (engine !== 'sim' && all) for (const t of x.tasks) t.real = { images: t.real && 'images' in t.real ? t.real.images : undefined };
    window.__sweep?.dispose();
    document.querySelector(host)?.remove();
    const el = document.createElement('div');
    el.id = host.slice(1);
    (document.querySelector('main#main') ?? document.body).replaceChildren(el);
    eng.setEnginePref(engine);
    window.__sweep = mountLab(el, { key: `sweep/${key}`, setup: x.setup, tasks: x.tasks, level: 'experienced', index: 0, count: 1, block: registry.lessons.get(x.where)?.block, lessonId: undefined });
    return { marks, tasks: x.tasks.map((t) => t.id) };
  }, { key, engine, all: process.env.ALL === '1', host: HOST });
}

async function startTerminal(page, engine) {
  const t = Date.now();
  if (isReal(engine)) {
    const start = page.locator(`${HOST} .lab-real-panel .btn.primary`);
    await start.waitFor({ timeout: 60_000 }).then(() => start.click()).catch(() => undefined);
  }
  await page.locator(`${HOST} .xterm`).first().waitFor({ timeout: 1_200_000 });
  await page.waitForTimeout(1000);
  return (Date.now() - t) / 1000;
}

const keys = Object.keys(CATALOG).filter((k) => (!only || only.some((p) => k.startsWith(p))) && !skip.some((p) => k.startsWith(p)));
for (const engine of engines) {
  currentEngine = engine;
  // One profile per engine: passed tasks and the engine choice are stored per learner.
  const context = await browser.newContext();
  const page = await context.newPage();
  page.setDefaultTimeout(120_000);
  if (engine === 'server') {
    // The site's server lab and the learner's invitation, as an installed lab gives them.
    await page.route('**/server-lab.json', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ url: process.env.SERVER_LAB_URL, auth: 'invite', name: 'sweep' }) }));
    await page.addInitScript((token) => { try { localStorage.setItem('dt.serverlab.token', token); } catch { /* no storage */ } }, process.env.SERVER_LAB_TOKEN ?? '');
  }
  page.on('pageerror', (e) => log({ pageerror: e.message.slice(0, 300) }));
  if (process.env.CONSOLE) page.on('console', (m) => log({ console: m.text().slice(0, 300) }));
  await page.goto(`${base}#/lesson/k8s-1.first-pod`);
  await page.waitForSelector('main#main .lab', { timeout: 120_000 });
  await page.waitForTimeout(5000);
  await page.waitForLoadState('networkidle');
  for (const key of keys) {
    const steps = CATALOG[key];
    let info;
    try { info = await mount(page, key, engine); } catch (e) { log({ engine, key, error: String(e).slice(0, 300) }); failed++; continue; }
    if (isReal(engine) && process.env.ALL !== '1' && !Object.values(info.marks).some((m) => m !== 'sim-only')) {
      for (const step of steps) log({ engine, key, task: step.task, result: 'sim-only', mark: 'sim-only' });
      continue;
    }
    const ready_s = await startTerminal(page, engine).catch((e) => { log({ engine, key, error: `start: ${e}` }); return -1; });
    if (ready_s < 0) { failed++; continue; }
    log({ engine, key, ready_s });
    for (const step of steps) {
      const mark = info.marks[step.task];
      if (isReal(engine) && mark === 'sim-only' && process.env.ALL !== '1') {
        // Later tasks may build on its state: run the solution's kubectl lines, judge nothing.
        for (const line of step.do ?? []) if (!(engine === 'server' ? /^(cluster|git|glab)\b/ : /^(cluster|helm|git|glab)\b/).test(line)) await type(page, line);
        log({ engine, key, task: step.task, result: 'sim-only', mark });
        continue;
      }
      if (engine === 'sim' && mark === 'real-only') {
        for (const line of step.simDo ?? []) await type(page, line);
        log({ engine, key, task: step.task, result: 'real-only', mark });
        continue;
      }
      const t = Date.now();
      let wrongOk = true;
      for (const line of step.wrong ?? []) await type(page, line);
      if (step.wrong?.length) wrongOk = !(await done(page, step.task));
      const lines = engine === 'sim' && step.simDo ? step.simDo : step.do ?? [];
      if (isReal(engine) && step.simDo && !step.do) { log({ engine, key, task: step.task, result: 'sim-only', mark, why: step.needs }); continue; }
      for (const line of lines) await type(page, line);
      if (step.await) await awaitState(page, engine, step.await);
      let ok = await waitDone(page, step.task, 3000);
      // The emulated node starts a pod in minutes: on the real cluster keep looking for up to 15 minutes.
      const deadline = Date.now() + (isReal(engine) ? (step.s ?? 900) * 1000 : 0);
      for (let i = 0; !ok && (i < 6 || Date.now() < deadline); i++) {
        if (engine === 'sim') await type(page, 'cluster ff 10s');
        else await page.waitForTimeout(10_000);
        // The page checks after every command: without a look of its own, a harmless read.
        if (step.look) await type(page, step.look);
        else if (isReal(engine)) await type(page, 'kubectl get pods');
        ok = await waitDone(page, step.task, 3000);
      }
      const pass = ok && wrongOk;
      if (!pass) failed++;
      log({ engine, key, task: step.task, result: pass ? 'pass' : ok ? 'wrong-passed' : 'fail', mark, s_: (Date.now() - t) / 1000, ...(pass ? {} : { fail: await failText(page), tail: (await termText(page)).slice(-300) }) });
    }
  }
  if (engine === 'real') log({ marks: await page.evaluate(async () => (await import('/src/engine/kube-wasm/tab-cluster.ts')).tabCluster().status?.marks).catch(() => null) });
  await context.close();
}
log({ failed });
await browser.close();
await server.close();
process.exit(failed ? 1 : 0);
