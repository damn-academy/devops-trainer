// End-to-end check of the Kubernetes engine choice in lesson terminals: runs
// k8s-1 tasks in headless Chromium first on the real cluster in the tab
// (kube.wasm and the published worker node), then the same commands on the
// simulator; a right solution must pass and a wrong one must not, on both
// engines. Prints timings as JSON lines.
//
//   PLAYWRIGHT_BROWSERS_PATH=... node scripts/k8s-real-engine-e2e.mjs
//
// The published node must be served at /rv64/node/ and its core at
// /rv64/rv64_core_bg.wasm (web/public/rv64/, not in git).
import { createServer } from 'vite';
import { chromium } from 'playwright';

const engines = (process.env.ENGINES ?? 'real,sim').split(',');
const server = await createServer({ server: { port: Number(process.env.PORT ?? 5199) }, logLevel: 'silent' });
await server.listen();
const base = `http://localhost:${server.config.server.port}/`;
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME || undefined });
// One profile per engine run: the engine choice is remembered per learner,
// and passed tasks stay passed, so each run starts as a new learner.
let context;
const t0 = Date.now();
const log = (o) => console.log(JSON.stringify({ s: Math.round((Date.now() - t0) / 100) / 10, ...o }));
let failed = 0;
const expect = (ok, what) => { if (!ok) failed++; log({ check: what, ok }); };

async function lessonPage(lesson) {
  const page = await context.newPage();
  page.on('pageerror', (e) => log({ pageerror: e.message }));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) log({ console: m.text().slice(0, 300) }); });
  await page.goto(`${base}#/lesson/${lesson}`);
  await page.waitForSelector('main#main .lab');
  return page;
}
const lab = (page, key) => page.locator(`[data-feedback-lab="${key}"]`);
async function type(page, key, line) {
  const term = lab(page, key).locator('.xterm').first();
  await term.waitFor({ timeout: 600_000 });
  await term.click();
  await page.keyboard.type(line, { delay: 2 });
  await page.keyboard.press('Enter');
  // The prompt comes back when the command and the check after it are done.
  await page.waitForTimeout(400);
  await page.waitForFunction(([k]) => {
    const rows = document.querySelector(`[data-feedback-lab="${k}"] .xterm-rows`)?.textContent ?? '';
    return /\$\s*$/.test(rows.trimEnd() + ' ') || /\$ $/.test(rows);
  }, [key], { timeout: 300_000 }).catch(() => undefined);
  await page.waitForTimeout(1500);
}
const done = (page, key, task) => lab(page, key).locator(`li.goal.done[data-task="${task}"]`).count().then((n) => n > 0);
async function waitDone(page, key, task, ms = 20_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (await done(page, key, task)) return true; await page.waitForTimeout(500); }
  return false;
}
const failText = (page, key) => lab(page, key).locator('.lab-fail').allInnerTexts().then((x) => x.join(' | '));

async function useEngine(page, key, engine) {
  const L = lab(page, key);
  const t = Date.now();
  await L.locator('.lab-engine-btn').nth(engine === 'real' ? 1 : 0).click();
  if (engine === 'real') {
    const start = L.locator('.lab-real-panel .btn.primary');
    await start.waitFor({ timeout: 60_000 });
    await start.click();
  }
  await L.locator('.xterm').first().waitFor({ timeout: 900_000 });
  log({ engine, lab: key, ready_s: (Date.now() - t) / 1000 });
}
async function take(page, key) {
  const L = lab(page, key);
  const t = Date.now();
  if (!(await L.locator('.xterm').count())) {
    await L.locator('.lab-real-panel .btn.primary').click();
    await L.locator('.xterm').first().waitFor({ timeout: 600_000 });
  }
  log({ took: key, took_s: (Date.now() - t) / 1000 });
}

for (const engine of engines) {
  context = await browser.newContext();
  // k8s-1.config, lab: ConfigMap from an env file, then a Secret.
  let page = await lessonPage('k8s-1.config');
  const cfg = 'k8s-1.config/lab';
  await useEngine(page, cfg, engine);
  let t = Date.now();
  await type(page, cfg, 'kubectl create configmap web-config --from-file=app.env');
  log({ engine, cmd_check_s: (Date.now() - t) / 1000 });
  expect(!(await done(page, cfg, 'cm')), `${engine} config/cm: --from-file does not pass`);
  expect(/app\.env/.test(await failText(page, cfg)), `${engine} config/cm: explains the single app.env key`);
  await type(page, cfg, 'kubectl delete configmap web-config');
  await type(page, cfg, 'kubectl create configmap web-config --from-env-file=app.env');
  expect(await waitDone(page, cfg, 'cm'), `${engine} config/cm: --from-env-file passes`);
  await type(page, cfg, 'kubectl create secret generic db --from-literal=password=wrong && kubectl get secret db -o yaml');
  expect(!(await done(page, cfg, 'secret')), `${engine} config/secret: another value does not pass`);
  await type(page, cfg, 'kubectl delete secret db && kubectl create secret generic db --from-literal=password=s3cr3t && kubectl get secret db -o yaml');
  expect(await waitDone(page, cfg, 'secret'), `${engine} config/secret: s3cr3t passes`);
  if (engine === 'real') {
    const badge = await lab(page, cfg).locator('li.goal[data-task="env"] .goal-engine').innerText().catch(() => '');
    expect(/busybox/.test(badge), 'real config/env: says it needs the training images');
  }
  await page.close();

  // k8s-1.access: lab-who and lab-grant share the page's cluster.
  page = await lessonPage('k8s-1.access');
  const who = 'k8s-1.access/lab-who', grant = 'k8s-1.access/lab-grant';
  // The choice is remembered: the terminals open on the same engine.
  if (engine === 'real') await take(page, who);
  else await lab(page, who).locator('.xterm').first().waitFor();
  await type(page, who, 'kubectl auth can-i --list --as=developer');
  expect(!(await done(page, who, 'mine')), `${engine} access/mine: --as=developer does not pass`);
  await type(page, who, 'kubectl auth can-i --list');
  expect(await waitDone(page, who, 'mine'), `${engine} access/mine: own rights pass`);
  await type(page, who, 'kubectl auth can-i --list --as=developer -n prod');
  expect(await waitDone(page, who, 'dev-list'), `${engine} access/dev-list passes`);
  await type(page, who, 'kubectl get pods -n prod');
  expect(!(await done(page, who, 'forbidden')), `${engine} access/forbidden: as admin does not pass`);
  await type(page, who, 'kubectl --context developer -n prod get pods');
  expect(await waitDone(page, who, 'forbidden'), `${engine} access/forbidden passes`);
  if (engine === 'real') {
    // A busybox pod on the emulated node: from the command to Running and its log.
    t = Date.now();
    await type(page, who, "kubectl -n dev run bb --image=docker.io/library/busybox:1.37.0 --image-pull-policy=Never --restart=Never -- sh -c 'echo hello from busybox; sleep 3600'");
    let phase = '';
    for (let i = 0; i < 120 && phase !== 'Running'; i++) {
      await page.waitForTimeout(5000);
      phase = await page.evaluate(async () => {
        const { tabCluster } = await import('/src/engine/kube-wasm/tab-cluster.ts');
        return (await tabCluster().kubectl(['-n', 'dev', 'get', 'pod', 'bb', '-o', 'jsonpath={.status.phase}'])).stdout;
      });
    }
    log({ busybox_running_s: (Date.now() - t) / 1000, phase });
    await type(page, who, 'kubectl -n dev logs bb');
    const text = await lab(page, who).locator('.xterm-rows').innerText();
    // The typed command contains the phrase too: the log is a line of its own.
    expect(phase === 'Running' && /^hello from busybox\s*$/m.test(text), 'real busybox pod runs and logs');
    const status = await page.evaluate(async () => (await import('/src/engine/kube-wasm/tab-cluster.ts')).tabCluster().status);
    log({ marks: status.marks });
  }
  if (engine === 'real') await take(page, grant);
  else await lab(page, grant).locator('.xterm').first().waitFor();
  if (engine === 'real') {
    const left = await page.evaluate(async () => (await (await import('/src/engine/kube-wasm/tab-cluster.ts')).tabCluster().kubectl(['-n', 'dev', 'get', 'pods', '-o', 'name'])).stdout);
    expect(!/bb/.test(left), 'real: moving the cluster resets it to the exercise start');
  }
  await type(page, grant, 'kubectl create clusterrole pod-reader --verb=get,list,watch --resource=pods,pods/log && kubectl create clusterrolebinding developer-pod-reader --clusterrole=pod-reader --user=developer');
  expect(!(await done(page, grant, 'role')), `${engine} access/role: a ClusterRoleBinding does not pass`);
  expect(/ClusterRoleBinding/.test(await failText(page, grant)), `${engine} access/role: explains the cluster-wide binding`);
  await type(page, grant, 'kubectl delete clusterrolebinding developer-pod-reader && kubectl delete clusterrole pod-reader');
  await type(page, grant, 'kubectl create role pod-reader -n prod --verb=get,list,watch --resource=pods,pods/log && kubectl create rolebinding developer-pod-reader -n prod --role=pod-reader --user=developer');
  expect(await waitDone(page, grant, 'role'), `${engine} access/role: a RoleBinding in prod passes`);
  await type(page, grant, 'kubectl --context developer -n prod get pods');
  expect(!(await done(page, grant, 'verify')), `${engine} access/verify: half of it does not pass`);
  await type(page, grant, 'kubectl auth can-i delete pods --as=developer -n prod');
  expect(await waitDone(page, grant, 'verify'), `${engine} access/verify passes`);
  await page.close();
}
log({ failed });
await browser.close();
await server.close();
process.exit(failed ? 1 : 0);
