// End-to-end check of the k8s-1 tasks that need the course images
// (tools/trainer-images): config early/env/file, health previous/ready/oom,
// access sa-run/pod-token. Runs them in headless Chromium on the real
// cluster in the tab (and, with ENGINES=real,sim, on the simulator too); on
// each engine a wrong step must not pass and the right one must. Prints
// timings as JSON lines.
//
//   PLAYWRIGHT_BROWSERS_PATH=... node scripts/k8s-real-images-e2e.mjs
//
// The published node must be served at /rv64/node/, its core at
// /rv64/rv64_core_bg.wasm and the image registry at /registry/
// (web/public/rv64 and web/public/registry, not in git).
import { createServer } from 'vite';
import { chromium } from 'playwright';

const engines = (process.env.ENGINES ?? 'real').split(',');
const only = process.env.ONLY ? process.env.ONLY.split(',') : null; // config,health,access
const server = await createServer({ server: { port: Number(process.env.PORT ?? 5199) }, logLevel: 'silent' });
await server.listen();
const base = `http://localhost:${server.config.server.port}/`;
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME || undefined });
let context;
const t0 = Date.now();
const log = (o) => console.log(JSON.stringify({ s: Math.round((Date.now() - t0) / 100) / 10, ...o }));
let failed = 0;
const expect = (ok, what) => { if (!ok) failed++; log({ check: what, ok }); };

async function lessonPage(lesson) {
  const page = await context.newPage();
  page.on('pageerror', (e) => log({ pageerror: e.message }));
  await page.goto(`${base}#/lesson/${lesson}`);
  await page.waitForSelector('main#main .lab');
  return page;
}
const lab = (page, key) => page.locator(`[data-feedback-lab="${key}"]`);
async function type(page, key, line) {
  const term = lab(page, key).locator('.xterm').first();
  await term.waitFor({ timeout: 900_000 });
  await term.click();
  await page.keyboard.type(line, { delay: 2 });
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  await page.waitForFunction(([k]) => {
    const rows = document.querySelector(`[data-feedback-lab="${k}"] .xterm-rows`)?.textContent ?? '';
    return /\$\s*$/.test(rows.trimEnd() + ' ') || /\$ $/.test(rows);
  }, [key], { timeout: 300_000 }).catch(() => undefined);
  await page.waitForTimeout(1500);
}
const done = (page, key, task) => lab(page, key).locator(`li.goal.done[data-task="${task}"]`).count().then((n) => n > 0);
async function waitDone(page, key, task, ms = 30_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (await done(page, key, task)) return true; await page.waitForTimeout(500); }
  return false;
}
/** Retypes a command until the task passes (a learner looks again), up to `tries` times. */
async function until(page, key, task, line, tries, gapMs = 10_000) {
  for (let i = 0; i < tries; i++) {
    await type(page, key, line);
    if (await waitDone(page, key, task, 5000)) return true;
    await page.waitForTimeout(gapMs);
  }
  return false;
}
/** kubectl on the engine of the page: the tab's cluster on real, the terminal's text otherwise. */
async function tabKubectl(page, args) {
  return page.evaluate(async (a) => {
    const { tabCluster } = await import('/src/engine/kube-wasm/tab-cluster.ts');
    return (await tabCluster().kubectl(a)).stdout;
  }, args);
}
async function waitFor(page, engine, what, args, test, ms = 900_000) {
  if (engine !== 'real') return true;
  const t = Date.now();
  while (Date.now() - t < ms) {
    const out = await tabKubectl(page, args);
    if (test(out)) { log({ waited: what, s_: (Date.now() - t) / 1000 }); return true; }
    await page.waitForTimeout(5000);
  }
  log({ timeout: what });
  return false;
}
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
const want = (part) => !only || only.includes(part);

for (const engine of engines) {
  context = await browser.newContext();

  if (want('config')) {
    const page = await lessonPage('k8s-1.config');
    const key = 'k8s-1.config/lab';
    await useEngine(page, key, engine);
    await type(page, key, 'kubectl get pods');
    expect(!(await done(page, key, 'early')), `${engine} config/early: no pod yet does not pass`);
    const t = Date.now();
    await type(page, key, 'kubectl apply -f web-env.yaml');
    expect(await until(page, key, 'early', 'kubectl get pods', 30), `${engine} config/early: CreateContainerConfigError passes`);
    log({ engine, early_s: (Date.now() - t) / 1000 });
    await type(page, key, 'kubectl create configmap web-config --from-env-file=app.env');
    expect(await waitDone(page, key, 'cm'), `${engine} config/cm passes`);
    const t2 = Date.now();
    await waitFor(page, engine, 'web Running', ['get', 'pods', '-l', 'app=web', '-o', 'jsonpath={.items[*].status.phase}'], (o) => o.split(' ').includes('Running'));
    log({ engine, web_running_after_cm_s: (Date.now() - t2) / 1000 });
    await type(page, key, 'kubectl exec deploy/web -- printenv LOG_LEVEL');
    expect(!(await done(page, key, 'env')), `${engine} config/env: another variable does not pass`);
    expect(await until(page, key, 'env', 'kubectl exec deploy/web -- printenv GREETING', 3), `${engine} config/env: GREETING passes`);
    await type(page, key, 'kubectl exec deploy/web -- cat /etc/web/LOG_LEVEL');
    expect(!(await done(page, key, 'file')), `${engine} config/file: another key does not pass`);
    expect(await until(page, key, 'file', 'kubectl exec deploy/web -- cat /etc/web/GREETING', 3), `${engine} config/file: the GREETING file passes`);
    await page.close();
  }

  if (want('health')) {
    const page = await lessonPage('k8s-1.health');
    const key = 'k8s-1.health/lab';
    await useEngine(page, key, engine);
    await waitFor(page, engine, 'crash restarted', ['get', 'pod', 'crash', '-o', 'jsonpath={.status.containerStatuses[0].restartCount}'], (o) => Number(o) >= 1);
    await type(page, key, 'kubectl logs crash --tail=1 > crash.txt');
    await type(page, key, 'cat crash.txt');
    const current = await done(page, key, 'previous');
    log({ engine, note: 'logs without --previous', passed: current });
    await type(page, key, 'echo starting > crash.txt');
    expect(!(await done(page, key, 'previous')), `${engine} health/previous: another line does not pass`);
    expect(await until(page, key, 'previous', 'kubectl logs crash --previous --tail=1 > crash.txt', 3), `${engine} health/previous: --previous passes`);
    await waitFor(page, engine, 'shop pods Running', ['get', 'pods', '-l', 'app=shop', '-o', 'jsonpath={.items[*].status.phase}'], (o) => o.split(' ').filter((p) => p === 'Running').length === 2);
    await type(page, key, `kubectl patch deploy shop -p '{"spec":{"template":{"spec":{"containers":[{"name":"shop","readinessProbe":{"httpGet":{"port":8081}}}]}}}}'`);
    await page.waitForTimeout(20_000);
    expect(!(await done(page, key, 'ready')), `${engine} health/ready: another wrong port does not pass`);
    const t = Date.now();
    await type(page, key, `kubectl patch deploy shop -p '{"spec":{"template":{"spec":{"containers":[{"name":"shop","readinessProbe":{"httpGet":{"port":80}}}]}}}}'`);
    expect(await until(page, key, 'ready', 'kubectl get deploy shop', 40), `${engine} health/ready: port 80 passes`);
    log({ engine, ready_s: (Date.now() - t) / 1000 });
    const t2 = Date.now();
    await type(page, key, 'kubectl apply -f hog.yaml');
    await waitFor(page, engine, 'hog OOMKilled', ['get', 'pod', 'hog', '-o', 'jsonpath={.status.containerStatuses[0].lastState.terminated.reason}'], (o) => o === 'OOMKilled');
    log({ engine, hog_oom_s: (Date.now() - t2) / 1000 });
    await type(page, key, 'echo 143 > exit.txt');
    await page.waitForTimeout(3000);
    expect(!(await done(page, key, 'oom')), `${engine} health/oom: 143 does not pass`);
    expect(await until(page, key, 'oom', 'kubectl describe pod hog > /dev/null; echo 137 > exit.txt', 6), `${engine} health/oom: 137 passes`);
    await page.close();
  }

  if (want('access')) {
    const page = await lessonPage('k8s-1.access');
    const key = 'k8s-1.access/lab-ci';
    await useEngine(page, key, engine);
    await type(page, key, 'kubectl create serviceaccount ci-deployer -n prod && kubectl create role deployer -n prod --verb=get,list,watch,patch --resource=deployments.apps && kubectl create rolebinding ci-deployer -n prod --role=deployer --serviceaccount=prod:ci-deployer');
    expect(await waitDone(page, key, 'sa'), `${engine} access/sa passes`);
    const t = Date.now();
    await type(page, key, 'kubectl -n prod set image deployment/web web=trainer/web:1.1 && kubectl -n prod rollout status deployment/web --timeout=900s');
    await waitFor(page, engine, 'prod web 1.1 ready', ['-n', 'prod', 'get', 'deploy', 'web', '-o', 'jsonpath={.status.updatedReplicas}/{.status.readyReplicas}/{.spec.template.spec.containers[0].image}'], (o) => o === '2/2/trainer/web:1.1');
    expect(!(await done(page, key, 'sa-run')), `${engine} access/sa-run: as the admin does not pass`);
    log({ engine, rollout_1_1_s: (Date.now() - t) / 1000 });
    await type(page, key, 'kubectl -n prod set image deployment/web web=trainer/web:1.0');
    await waitFor(page, engine, 'prod web back to 1.0', ['-n', 'prod', 'get', 'deploy', 'web', '-o', 'jsonpath={.status.updatedReplicas}/{.status.readyReplicas}/{.spec.template.spec.containers[0].image}'], (o) => o === '2/2/trainer/web:1.0');
    await type(page, key, 'kubectl --as=system:serviceaccount:prod:ci-deployer -n prod set image deployment/web web=trainer/web:1.1 && kubectl --as=system:serviceaccount:prod:ci-deployer -n prod rollout status deployment/web --timeout=900s');
    await waitFor(page, engine, 'prod web 1.1 ready as ci-deployer', ['-n', 'prod', 'get', 'deploy', 'web', '-o', 'jsonpath={.status.updatedReplicas}/{.status.readyReplicas}/{.spec.template.spec.containers[0].image}'], (o) => o === '2/2/trainer/web:1.1');
    await type(page, key, 'kubectl auth can-i delete deployments --as=system:serviceaccount:prod:ci-deployer -n prod');
    expect(await waitDone(page, key, 'sa-run'), `${engine} access/sa-run passes`);

    await type(page, key, 'kubectl apply -f status.yaml');
    expect(!(await done(page, key, 'pod-token')), `${engine} access/pod-token: without the account does not pass`);
    await type(page, key, 'kubectl create serviceaccount status-reader -n prod && kubectl create role pod-reader -n prod --verb=get,list,watch --resource=pods && kubectl create rolebinding status-reader -n prod --role=pod-reader --serviceaccount=prod:status-reader && kubectl apply -f status.yaml');
    const t3 = Date.now();
    await waitFor(page, engine, 'status-page Running', ['-n', 'prod', 'get', 'pod', 'status-page', '-o', 'jsonpath={.status.phase}'], (o) => o === 'Running');
    log({ engine, status_page_running_s: (Date.now() - t3) / 1000 });
    expect(await until(page, key, 'pod-token', 'kubectl -n prod exec status-page -- kubectl get pods', 3), `${engine} access/pod-token passes`);
    await page.close();
  }
  if (engine === 'real') {
    const page = await context.newPage();
    await page.goto(base);
    log({ marks: await page.evaluate(async () => (await import('/src/engine/kube-wasm/tab-cluster.ts')).tabCluster().status?.marks).catch(() => null) });
    await page.close();
  }
  await context.close();
}
log({ failed });
await browser.close();
await server.close();
process.exit(failed ? 1 : 0);
