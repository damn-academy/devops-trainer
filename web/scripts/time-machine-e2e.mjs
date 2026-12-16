// End-to-end check of the Kubernetes Time Machine in headless Chromium: the
// timeline page, then for every version available (v1.37 from the published
// kube-wasm node, plus the builds in TM_PUBLISHED or TM_DEV) the version
// page starts its control plane, the terminal runs the version's "list
// nodes" command and creates a pod from the example manifest, and the pod
// must appear Running on a node of the live model. Screenshots of the
// timeline and of each version page (desktop and 390x844) go to SHOTS.
// Then the sample task "replicas" (tasks/replicas.ts) is solved on every
// available version of TASK_VERSIONS: the command chips put the stop's
// commands on the prompt, Enter runs them, and every goal must tick by the
// facts of that version's cluster; where the stop records an error of an
// earlier version that is available, the "run it in vX" button must
// reproduce it; the compare page must start both sandboxes.
// Prints JSON lines; exits 1 when a check fails.
//
//   SHOTS=/w/shots [TM_PUBLISHED=/w/tm-pub] [TM_DEV=/w/tm-dist] [VERSIONS=v1.37,v0.4]
//   [BASE=http://localhost:8080/] [ONLY=versions|tasks] [TASKS=replicas,jobs] [TASK_VERSIONS=v1.6,v1.19,v1.37|stops] node scripts/time-machine-e2e.mjs
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { timeMachineServer } from './time-machine-vite.mjs';

const shots = path.resolve(process.env.SHOTS ?? 'tm-shots');
fs.mkdirSync(shots, { recursive: true });
const port = Number(process.env.PORT ?? 5198);
// BASE=http://localhost:8080/ checks a running copy instead (the standalone
// image of tools/time-machine/standalone/); give VERSIONS then.
const server = process.env.BASE ? null : await timeMachineServer({ port, logLevel: 'silent' });
const base = process.env.BASE ?? `http://127.0.0.1:${port}/`;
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

/** Solves a task at a version on its task page; every goal must tick. */
async function solveTask(browser, devQuery, task, v, available) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.on('pageerror', (e) => log({ task, version: v, pageerror: e.message }));
  const ts = Date.now();
  await page.goto(`${base}${devQuery}#/time-machine/task/${task}/${v}`);
  await page.waitForSelector('.tm-task-page .tm-slider-input');
  const stop = await page.locator('.tm-task-page').getAttribute('data-stop');
  const stops = await page.locator('.tm-stop').evaluateAll((els) => els.map((e) => e.dataset.stop));
  const note = await page.locator('.tm-task-note').count() ? await page.locator('.tm-task-note').innerText() : '';
  expect(stops.length >= 2 && stops.includes(stop) && (stop === v) === !note, `task ${task} at ${v}: slider shows the stops, the page uses stop ${stop}`, { stops, note: note.slice(0, 120) });
  await page.waitForSelector('.tm-startbar button:not([disabled])', { timeout: 60_000 });
  await page.click('.tm-startbar button');
  const ready = await page.waitForSelector('.tm-sandbox[data-ready="1"]', { timeout: 600_000 }).then(() => true, () => false);
  expect(ready, `task ${task} at ${v}: sandbox ready`, { ms: Date.now() - ts });
  if (!ready) { await page.screenshot({ path: path.join(shots, `task-${task}-${v}-failed.png`) }); await page.close(); return; }
  await page.waitForFunction(() => document.querySelectorAll('.tm-ready[data-ready="True"]').length === 3, null, { timeout: 120_000 }).catch(() => undefined);
  const term = page.locator('.tm-panes .cl-pane').first();
  const goal = (id, ms = 180_000) => page.waitForSelector(`.tm-goal[data-goal="${id}"][data-met="1"]`, { timeout: ms }).then(() => true, () => false);
  const run = async (loc) => {
    const cmd = await loc.getAttribute('data-cmd');
    await loc.click();
    await page.waitForTimeout(800);
    await page.keyboard.press('Enter');
    log({ task, version: v, ran: cmd });
    await page.waitForTimeout(1500);
  };
  const chips = page.locator('.tm-task-main .tm-cmd');
  const ids = await page.locator('.tm-task-page .tm-goal').evaluateAll((els) => els.map((e) => e.dataset.goal));
  const flag = await page.locator('.tm-task-page .tm-goals').getAttribute('data-needs-flag');
  if (flag) {
    // The stop's feature needs an API server flag the sandbox does not set:
    // run the chips to see this version's answer, the goals stay open.
    for (let i = 0; i < await chips.count(); i++) await run(chips.nth(i));
    expect(await page.locator('.tm-task-page .tm-goals + .tm-task-hint').innerText().then((x) => x.includes(flag)), `task ${task} at ${v}: the goals say they need ${flag}`);
  } else if (await page.locator('.tm-task-main .tm-cmd[data-goal]').count()) {
    // The chips in the order the learner reads them; a chip marked with a
    // goal's id (TaskCommand.goal) brings it about, so after the last chip of
    // a goal that goal must tick. Unmarked chips only read the cluster.
    const marks = await chips.evaluateAll((els) => els.map((e) => e.dataset.goal ?? ''));
    for (const [i, id] of marks.entries()) {
      if (!id) continue;
      await run(chips.nth(i));
      if (marks.indexOf(id, i + 1) >= 0) continue;
      // As a learner would: if the goal has not ticked within a minute (a new
      // API group registers a few seconds late), run the chip once more.
      let met = await goal(id, 60_000);
      if (!met) { log({ task, version: v, retry: id }); await run(chips.nth(i)); met = await goal(id); }
      expect(met, `task ${task} at ${v}: goal ${id} ticked`, { seen: await page.locator(`.tm-goal[data-goal="${id}"]`).innerText() });
    }
    for (const id of ids.filter((x) => !marks.includes(x))) expect(await goal(id), `task ${task} at ${v}: goal ${id} ticked`, { seen: await page.locator(`.tm-goal[data-goal="${id}"]`).innerText() });
  } else {
    // No chip names its goal: run the stop's commands in their order (some
    // read commands feed the next step), then wait for every goal of the stop.
    for (let i = 0; i < await chips.count(); i++) {
      await run(chips.nth(i));
      await page.waitForTimeout(3500);
    }
    for (const id of ids) expect(await goal(id, 240_000), `task ${task} at ${v}: goal ${id} ticked`, { seen: await page.locator(`.tm-goal[data-goal="${id}"]`).innerText() });
  }
  if (!flag) expect(await page.locator('.tm-goals[data-done="1"]').count() === 1, `task ${task} at ${v}: all goals met`, { ms: Date.now() - ts });
  log({ task, version: v, terminal: (await term.locator('.xterm-rows').innerText()).split('\n').filter(Boolean).slice(-8) });
  await page.screenshot({ path: path.join(shots, `task-${task}-${v}-desktop.png`), fullPage: true });
  // The error recorded for an earlier version, reproduced by that version in an iframe.
  const before = await page.locator('.tm-before').count() ? await page.locator('.tm-before').getAttribute('data-before') : null;
  if (before && available.has(before)) {
    await page.click('.tm-before button');
    const res = await page.waitForSelector('.tm-before-result', { timeout: 600_000 }).then(() => true, () => false);
    const reproduced = res && (await page.locator('.tm-before-result').getAttribute('data-reproduced')) === '1';
    expect(reproduced, `task ${task} at ${v}: ${before} reproduces the recorded error`, { out: res ? (await page.locator('.tm-before-result pre').innerText()).slice(0, 300) : null });
    await page.locator('.tm-before').screenshot({ path: path.join(shots, `task-${task}-${v}-before.png`) });
  } else log({ task, version: v, before, skipped: before ? 'no build of that version' : 'the stop records no earlier error' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(800);
  const [mainBox, sideBox] = [await page.locator('.tm-task-main').boundingBox(), await page.locator('.tm-task-side').boundingBox()];
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(sideBox.y >= mainBox.y + mainBox.height - 1 && overflow <= 0, `task ${task} at ${v}: phone 390x844 stacks the columns without horizontal scroll`, { overflow });
  await page.screenshot({ path: path.join(shots, `task-${task}-${v}-phone.png`), fullPage: true });
  await page.close();
}

/**
 * TASK_VERSIONS=stops: every stop of the task that has a build, the oldest
 * build when earlier stops have none (it runs the method of the nearest
 * earlier stop), and v1.37.
 */
async function stopVersions(browser, task, available) {
  const page = await browser.newPage();
  await page.goto(`${base}#/time-machine/task/${task}`);
  await page.waitForSelector('.tm-stop');
  const stops = await page.locator('.tm-stop').evaluateAll((els) => els.map((e) => e.dataset.stop));
  await page.close();
  const builds = [...available].sort(older);
  const out = new Set(stops.filter((v) => available.has(v)));
  const earliest = builds[0];
  if (earliest && stops.some((v) => older(v, earliest) < 0)) out.add(earliest);
  out.add('v1.37');
  return [...out].sort(older);
}

/** The compare page: two sandboxes in two iframes, both must start and show their stop's commands. */
async function comparePage(browser, devQuery, task, a, b) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.on('pageerror', (e) => log({ compare: true, pageerror: e.message }));
  const ts = Date.now();
  await page.goto(`${base}${devQuery}#/time-machine/compare/${task}/${a}/${b}`);
  // The summary: the stops in between, the steps table and the manifests diffed against the earlier stop.
  await page.waitForSelector('.tm-compare-col button');
  expect(await page.locator('.tm-compare-stops li').count() > 0, `compare ${a}/${b}: the stops in between are listed`);
  expect(await page.locator('.tm-compare-steps tbody tr').count() > 0, `compare ${a}/${b}: the steps table has rows`);
  // The sandboxes start on demand: two control planes in one tab only when asked.
  expect(await page.locator('.tm-compare-frame').count() === 0, `compare ${a}/${b}: no sandbox before the buttons`);
  // Each button removes itself when clicked, so always click the first one left.
  for (let i = 0; i < 2; i++) await page.locator('.tm-compare-col button').first().click();
  expect(await page.locator('.tm-compare-frame').count() === 2, `compare ${a}/${b}: two iframes`);
  for (const [i, v] of [a, b].entries()) {
    const frame = page.frameLocator('.tm-compare-frame').nth(i);
    const ok = await frame.locator('.tm-sandbox[data-ready="1"]').waitFor({ timeout: 600_000 }).then(() => true, () => false);
    const cmds = ok ? await frame.locator('.tm-cmd').evaluateAll((els) => els.map((e) => e.dataset.cmd)) : [];
    expect(ok && cmds.length > 0, `compare ${a}/${b}: the ${v} sandbox started in its iframe`, { ms: Date.now() - ts, first: cmds[0] });
  }
  await page.screenshot({ path: path.join(shots, `task-${task}-compare-${a}-${b}.png`), fullPage: false });
  await page.close();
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
  for (const v of process.env.ONLY === 'tasks' ? [] : versionsAvailable()) {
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

  if (process.env.ONLY !== 'versions') {
    const available = new Set(versionsAvailable());
    const fixed = (process.env.TASK_VERSIONS ?? 'v1.6,v1.19,v1.37').split(',').filter((v) => available.has(v));
    for (const task of (process.env.TASKS ?? 'replicas').split(',')) {
      const wanted = process.env.TASK_VERSIONS === 'stops' ? await stopVersions(browser, task, available) : fixed;
      log({ task, versions: wanted });
      for (const v of wanted) {
        // A crashed tab (an engine fault) fails this version and the run goes on.
        await solveTask(browser, devQuery, task, v, available).catch((e) => expect(false, `task ${task} at ${v}: the page kept running`, { error: String(e).slice(0, 300) }));
      }
      if (wanted.length >= 2) await comparePage(browser, devQuery, task, wanted[0], wanted.at(-1));
    }
  }
} finally {
  await browser.close();
  await server?.close();
}
log({ done: true, failed, shots });
process.exit(failed ? 1 : 0);
