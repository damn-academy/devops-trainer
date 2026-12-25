// The capstone (c1.capstone) and the course exam (c1.exam) of «Cozystack для
// команд приложений» end to end on the in-tab Cozystack under Node. Both run
// on a fresh platform of their own (the capstone's CozyLab.platform 'own',
// the exam's mode 'exam'), so they live in this file rather than in
// cozystack-c1-labs-e2e, which carries one platform through the module labs.
// One run boots one platform: pick the part with C1_FINAL=capstone|exam.
//
//   COZYSTACK_KW=/w/kw C1_FINAL=capstone npx vitest run tests/cozystack-c1-final-e2e.test.ts --maxWorkers=1
//   COZYSTACK_KW=/w/kw C1_FINAL=exam     npx vitest run tests/cozystack-c1-final-e2e.test.ts --maxWorkers=1
//
// The capstone: a reference solution through the learner's doors (the
// terminal as erin, the tenant administrator) ticks every goal, and a restore
// taken before the mistake does not tick the final goal. The exam: one
// variant judged with the exam page's own judge (judgeReal) on the facts the
// exam widget reports; without the required tasks it fails, with them it passes.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { C1_EXAM } from '../src/blocks/cozystack/c1/exam';
import { C1_LABS } from '../src/blocks/cozystack/c1/labs';
import { FRONT_HOST } from '../src/blocks/cozystack/c1/labs/capstone';
import type { Bundle } from '../src/engine/cozystack-kw/helm';
import type { CozyFacts, CozyLab, CozyStepFacts, IdentityId } from '../src/engine/cozystack-kw/lab-types';
import type { CozystackTab, Identity } from '../src/engine/cozystack-kw/platform';
import type { Recorder } from '../src/engine/cozystack-kw/record';
import type { CozyShell } from '../src/engine/cozystack-kw/shell';
import type { ShellIO } from '../src/engine/cloudlab/shell';
import type { ExamTask, Facts } from '../src/core/types';
import { judgeReal } from '../src/app/real/facts';
import { pickTasks, scoreExam } from '../src/engine/quiz/exam';
import { hardTimeout } from './heavy-timeout';
import { nodeTenantRuntime } from './cozystack-tenant-runtime-node';

hardTimeout('cozystack-c1-final-e2e', Number(process.env.HEAVY_TEST_TIMEOUT_MS ?? 150 * 60_000));

const DIR = process.env.COZYSTACK_KW ?? '';
const enabled = !!DIR && ['kube.wasm', 'wasm_exec.js', 'cozy.wasm', 'cozystack-bundle.json'].every((f) => existsSync(`${DIR}/${f}`));
const PART = process.env.C1_FINAL ?? 'capstone';
const NS = 'tenant-academy';

const h = {
  tab: undefined as unknown as CozystackTab,
  record: undefined as unknown as Recorder,
  sh: undefined as unknown as CozyShell,
  collect: undefined as unknown as (tab: CozystackTab, r: Recorder) => Promise<CozyFacts>,
  ids: [] as Identity[],
  home: { tab: undefined as unknown as CozystackTab, files: {} as Record<string, string>, identity: 'platform-admin' as IdentityId },
  goals: {} as Record<string, Map<string, number>>,
  log: [] as string[],
  t0: Date.now(),
};
const identity = () => h.ids.find((i) => i.id === h.home.identity)!;

const until = async <T>(what: string, fn: () => Promise<T | undefined | false>, timeout = 300_000): Promise<T> => {
  const end = Date.now() + timeout;
  for (;;) {
    const v = await fn();
    if (v) return v;
    if (Date.now() > end) throw new Error(`timed out: ${what}`);
    await new Promise((r) => setTimeout(r, 1000));
  }
};

/** Runs a line in the terminal as the current identity; `keys` are typed into a command that reads raw keys. */
const run = async (line: string, keys: string[] = [], stopAfterMs = 0): Promise<{ code: number; out: string }> => {
  let out = '';
  const ac = new AbortController();
  const io = {
    out: (s: string) => { out += s; }, err: (s: string) => { out += s; }, clear: () => {}, signal: ac.signal, cols: 200, rows: 50,
    keys: (fn: (d: string) => void) => {
      void (async () => { for (const k of keys) { await new Promise((r) => setTimeout(r, 50)); fn(k); } })();
      return () => {};
    },
  } as unknown as ShellIO;
  if (stopAfterMs) setTimeout(() => ac.abort(), stopAfterMs);
  const code = await h.sh.run(line, io);
  h.log.push(`${Date.now() - h.t0} [${h.home.identity}] $ ${line} -> ${code}\n${out.slice(0, 800)}`);
  return { code, out };
};
const apply = async (file: string, text: string) => {
  h.home.files[file] = text;
  const r = await run(`kubectl apply -f ${file}`);
  expect(r.code, r.out).toBe(0);
  return r;
};

/** Polls the facts until every goal (up to `upTo`) holds, as the workshop shell checks them (a reached goal stays reached). */
const reach = async (lab: CozyLab, upTo?: string, timeout = 300_000) => {
  const goals = lab.parts.flatMap((p) => p.goals);
  const want = upTo ? goals.slice(0, goals.findIndex((g) => g.id === upTo) + 1) : goals;
  const done = (h.goals[lab.id] ??= new Map());
  let last: CozyFacts | undefined;
  await until(`${lab.id} goals ${want.map((g) => g.id).join(',')}`, async () => {
    last = await h.collect(h.tab, h.record);
    const f: CozyStepFacts = { c: last, done, now: h.record.clock() };
    for (const g of goals) if (!done.has(g.id) && g.check(f)) done.set(g.id, h.record.clock());
    const missing = want.filter((g) => !done.has(g.id)).map((g) => g.id);
    if (missing.length) h.log.push(`${Date.now() - h.t0} ${lab.id}: waiting for ${missing.join(', ')}`);
    return missing.length === 0;
  }, timeout).catch((e) => {
    const c = last!;
    h.log.push(`FACTS ${JSON.stringify({ apps: c.apps.filter((a) => a.ns === NS).map((a) => ({ ...a, spec: undefined })), clusters: c.clusters, postgres: c.postgres, backups: c.backups, restores: c.restores, sql: c.sql, alerts: c.alerts, git: c.git?.applied, requests: c.net?.requests.slice(-5), pvcs: c.pvcs.filter((p) => p.ns === NS).map((p) => `${p.name} ${p.size} ${p.phase}`) })}`);
    throw e;
  });
};
const notYet = async (lab: CozyLab, goal: string) => {
  const g = lab.parts.flatMap((p) => p.goals).find((x) => x.id === goal)!;
  const c = await h.collect(h.tab, h.record);
  expect(g.check({ c, done: new Map(), now: h.record.clock() }), `${lab.id}: ${goal} after a wrong path`).toBe(false);
};

/** Mints the password of a Postgres user through the Credentials API (golden 04); the API refuses while the controller catches up. */
const mint = (app: string, user: string) => until(`mint ${app}.${user}`, async () => {
  const m = await run(`kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/${NS}/credentials/postgres-${app}.${user}/mint -f credential-request.json`);
  return m.code === 0 && /"password":\s*"([^"]+)"/.exec(m.out)?.[1];
}, 120_000);

const postgres = (name: string, spec: string) => `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: ${name}
  namespace: ${NS}
spec:
${spec}`;
const backupJob = (name: string, app: string) => `apiVersion: backups.cozystack.io/v1alpha1
kind: BackupJob
metadata:
  name: ${name}
  namespace: ${NS}
spec:
  applicationRef:
    apiGroup: apps.cozystack.io
    kind: Postgres
    name: ${app}
  backupClassName: cozy-default
`;
const restoreJob = (name: string, backup: string, target: string) => `apiVersion: backups.cozystack.io/v1alpha1
kind: RestoreJob
metadata:
  name: ${name}
  namespace: ${NS}
spec:
  backupRef:
    name: ${backup}
  targetApplicationRef:
    apiGroup: apps.cozystack.io
    kind: Postgres
    name: ${target}
`;
const cluster = (name: string, extra = '') => `apiVersion: apps.cozystack.io/v1alpha1
kind: Kubernetes
metadata:
  name: ${name}
  namespace: ${NS}
spec:
  version: v1.35
  controlPlane:
    replicas: 2
${extra}`;
/** cozystack-basics clusterroles.yaml (1.8.0): only the tenant's super-admin may create KubernetesNodes. */
const pool = (name: string, roles = '[]') => `apiVersion: apps.cozystack.io/v1alpha1
kind: KubernetesNodes
metadata:
  name: ${name}-workers
  namespace: ${NS}
spec:
  cluster: ${name}
  minReplicas: 2
  maxReplicas: 2
  instanceType: u1.medium
  roles: ${roles}
`;
const kubeconfig = async (name: string) => {
  // The Secret appears once the control plane has issued it, a little after the application is Ready.
  await until(`${name} kubeconfig`, async () => (await run(`kubectl get tenantsecret kubernetes-${name}-admin-kubeconfig -n ${NS} -o jsonpath='{.data.super-admin\\.conf}' | base64 -d > ${name}.kubeconfig`)).code === 0, 600_000);
  expect(h.home.files[`${name}.kubeconfig`]).toContain('kind: Config');
};
/** The password of user web of Postgres orders, minted in part 1 (the learner keeps it, as module 3 teaches). */
let webPassword = '';
const sql = async (connect: string, password: string, lines: string[]) => {
  const c = await run(connect, [`${password}\r`]);
  expect(c.code, c.out).toBe(0);
  const outs: string[] = [];
  for (const l of lines) outs.push((await run(l)).out);
  await run('\\q');
  return outs;
};

describe.skipIf(!enabled)('C1 capstone and exam on a fresh platform', () => {
  beforeAll(async () => {
    vm.runInThisContext(readFileSync(`${DIR}/wasm_exec.js`, 'utf8'));
    const [kubeMod, cozyMod] = await Promise.all([WebAssembly.compile(readFileSync(`${DIR}/kube.wasm`)), WebAssembly.compile(readFileSync(`${DIR}/cozy.wasm`))]);
    const platform = await import('../src/engine/cozystack-kw/platform');
    h.ids = platform.IDENTITIES;
    h.tab = await platform.bootCozystack({
      kube: { wasmUrl: '', wasmModule: kubeMod, wasmExecUrl: '' },
      cozy: cozyMod,
      bundle: JSON.parse(readFileSync(`${DIR}/cozystack-bundle.json`, 'utf8')) as Bundle,
      onLog: (l) => h.log.push(`${Date.now() - h.t0} ${l}`),
      stepMs: 300,
    });
    const { configureTenantRuntime } = await import('../src/engine/cozystack-kw/tenantk8s/runtime');
    configureTenantRuntime(await nodeTenantRuntime(DIR, kubeMod));
    h.home.tab = h.tab;
    const [{ newRecorder }, { CozyShell }, { splitArgs }, facts, prep] = await Promise.all([
      import('../src/engine/cozystack-kw/record'), import('../src/engine/cozystack-kw/shell'), import('../src/engine/kube-wasm/loader'),
      import('../src/engine/cozystack-kw/facts'), import('../src/engine/cozystack-kw/prepare'),
    ]);
    h.record = newRecorder();
    h.sh = new CozyShell(h.tab, identity, splitArgs, { files: () => h.home.files, env: () => (h.home as { env?: Record<string, string> }).env ?? {}, record: h.record });
    h.collect = facts.collectFacts;
    await until('three Ready nodes', async () => (await h.collect(h.tab, h.record)).nodes.filter((n) => n.ready).length === 3);
    const lab = C1_LABS[PART === 'exam' ? 'c1.exam' : 'c1.capstone'];
    await prep.prepareLab(h.home, lab, (s) => h.log.push(`${Date.now() - h.t0} prepare ${lab.id}: ${s}`));
    // The tenant's role bindings come with its chart: wait until erin may list the tenant's applications.
    await until('tenant academy open to its admin', async () => (await run('kubectl get postgreses.apps.cozystack.io -n tenant-academy')).code === 0, 600_000);
  }, 900_000);
  afterAll(() => {
    h.tab?.stop();
    if (process.env.COZYSTACK_LAB_LOG) writeFileSync(process.env.COZYSTACK_LAB_LOG, h.log.join('\n'));
  });

  describe.runIf(PART === 'capstone')('c1.capstone', () => {
    const lab = C1_LABS['c1.capstone'];

    it('builds the orders database with users, a minted password and rows', async () => {
      expect(h.home.identity).toBe('academy-admin');
      await run('kubectl get resourcequota -n tenant-academy');
      await apply('orders.yaml', postgres('orders', `  replicas: 2
  size: 2Gi
  users:
    web: {}
    report: {}
  databases:
    orders:
      roles:
        admin:
        - web
        readonly:
        - report
  backup:
    enabled: true
    useSystemBucket: true
`));
      await reach(lab, 'pg', 600_000);
      const pw = await mint('orders', 'web');
      webPassword = pw;
      await sql('psql -h postgres-orders-rw.tenant-academy -U web orders', pw, [
        'CREATE TABLE orders (id serial PRIMARY KEY, item text);',
        "INSERT INTO orders (item) VALUES ('tea'), ('coffee'), ('cocoa');",
      ]);
      await reach(lab, 'rows', 120_000);
    }, 900_000);

    it('adds the cache and the event queue and sends an event', async () => {
      await apply('cache.yaml', `apiVersion: apps.cozystack.io/v1alpha1
kind: Redis
metadata:
  name: cache
  namespace: ${NS}
spec:
  replicas: 2
`);
      await apply('events.yaml', `apiVersion: apps.cozystack.io/v1alpha1
kind: Kafka
metadata:
  name: events
  namespace: ${NS}
spec:
  topics:
  - name: orders
    partitions: 3
    replicas: 3
`);
      await reach(lab, 'kafka', 900_000);
      // The topic follows the ready Kafka a little later (Strimzi's topic operator): a learner sends again on UNKNOWN_TOPIC_OR_PARTITION.
      const p = await until('the event is sent', async () => { const r = await run('kafka-console-producer --bootstrap-server kafka-events-kafka-bootstrap.tenant-academy:9092 --topic orders', ['{"order":1001,"status":"created"}\r', '\x04'], 8000); return r.code === 0 && r; }, 300_000);
      h.log.push(`producer exit ${p.code}`);
      await reach(lab, 'event', 120_000);
    }, 1_200_000);

    it('takes a backup to the platform bucket', async () => {
      await apply('backupjob.yaml', backupJob('orders-adhoc', 'orders'));
      await reach(lab, 'backup', 600_000);
      await run('kubectl get backups.backups.cozystack.io -n tenant-academy orders-adhoc -o yaml');
    }, 700_000);

    it('runs the frontend from Git in cluster front and publishes it over HTTPS', async () => {
      await apply('front.yaml', cluster('front', `  addons:
    ingressNginx:
      enabled: true
      exposeMethod: Proxied
      hosts:
      - ${FRONT_HOST}
`));
      // Wrong door first: the tenant admin may not order a node group.
      h.home.files['front-workers.yaml'] = pool('front', '\n  - ingress-nginx');
      expect((await run('kubectl apply -f front-workers.yaml')).out).toMatch(/kubernetesnodeses.apps.cozystack.io is forbidden/);
      h.home.identity = 'academy-super-admin';
      await apply('front-workers.yaml', h.home.files['front-workers.yaml']);
      h.home.identity = 'academy-admin';
      await reach(lab, 'cluster', 1_500_000);
      await kubeconfig('front');
      let web = h.home.files['web.yaml'];
      web = web.replace(/replicas: ""/, 'replicas: 2').replace(/port: ""/, 'port: 80').replace(/- ""/, `- ${FRONT_HOST}`).replace(/host: ""/, `host: ${FRONT_HOST}`);
      expect(web).not.toMatch(/: ""|- ""/);
      h.home.files['web.yaml'] = web;
      for (const line of ['git clone http://git.lab/team.git', 'mkdir team/front', 'cp web.yaml team/front/web.yaml', 'cd team', 'git add .', 'git commit -m "Deploy the frontend"', 'git push', 'cd ..']) {
        const r = await run(line);
        expect(r.code, `${line}\n${r.out}`).toBe(0);
      }
      for (const line of [
        'KUBECONFIG=front.kubeconfig flux install --components=source-controller,kustomize-controller',
        'KUBECONFIG=front.kubeconfig flux create source git team --url=http://git.lab/team.git --branch=main --interval=1m',
        'KUBECONFIG=front.kubeconfig flux create kustomization front --source=GitRepository/team --path=./front --prune=true --interval=1m',
      ]) {
        const r = await run(line);
        expect(r.code, `${line}\n${r.out}`).toBe(0);
      }
      await reach(lab, 'git', 900_000);
      await until('the page over HTTPS', async () => { const r = await run(`curl -k https://${FRONT_HOST}/`); return r.code === 0 && /nginx/.test(r.out); }, 600_000);
      await reach(lab, 'https', 120_000);
      h.log.push(`PVC before the failure ${(await h.tab.kubectl(['get', 'pvc', '-n', NS])).stdout}`);
    }, 3_000_000);

    it('lives through load and the failure of the primary’s node', async () => {
      // max_connections 100 by default: raise it with the full manifest so that 400 clients can wait.
      await apply('orders.yaml', h.home.files['orders.yaml'] + '  postgresql:\n    parameters:\n      max_connections: "500"\n');
      // CloudNativePG restarts the instances for a postmaster parameter: the server runs with 500 only afterwards.
      const show = `PGPASSWORD=${webPassword} psql -h postgres-orders-rw.tenant-academy -U web orders -c "SHOW max_connections;"`;
      await until('max_connections applied', async () => /\b500\b/.test((await run(show)).out), 900_000);
      await until('orders ready after the restart', async () => /^orders\s+True\s+True/m.test((await run('kubectl get postgreses.apps.cozystack.io -n tenant-academy')).out), 600_000);
      const bg = await run('load postgres orders --clients 400 --for 240s &');
      expect(bg.code, bg.out).toBe(0);
      // The load writes into the database orders (its own name), where web works.
      expect(bg.out).toMatch(/load_requests of database orders|load_requests базы orders/);
      await until('load_requests exists', async () => /db_orders\.load_requests/.test(JSON.stringify((await h.collect(h.tab, h.record)).sql[`${NS}/postgres-orders`] ?? {})), 120_000);
      expect((await run('psql -h postgres-orders-rw.tenant-academy -U web orders', [`${webPassword}\r`])).code).toBe(0);
      await run('BEGIN;');
      expect((await run('LOCK TABLE load_requests;')).out).not.toMatch(/ERROR/);
      await until('BackendsWaiting fired', async () => (await h.collect(h.tab, h.record)).alerts?.some((a) => a.rule === 'BackendsWaiting' && a.ns === NS && !!a.firedAt), 300_000);
      await notYet(lab, 'load');
      await run('COMMIT;');
      await run('\\q');
      await reach(lab, 'load', 300_000);

      // The hint's way: the primary pod by its label with its node (the CNPG Cluster is Forbidden to the tenant).
      expect((await run('kubectl get clusters.postgresql.cnpg.io -n tenant-academy')).out).toMatch(/forbidden/i);
      const wide = (await run('kubectl get pods -n tenant-academy -l cnpg.io/cluster=postgres-orders,cnpg.io/instanceRole=primary -o wide')).out;
      const node = (await h.collect(h.tab, h.record)).postgres.find((p) => p.name === 'orders' && p.ns === NS)!.primaryNode;
      expect(node).toMatch(/^srv\d$/);
      expect(wide.trim().split('\n')).toHaveLength(2);
      expect(wide).toContain(node);
      expect((await run(`node fail ${node}`)).code).toBe(0);
      await reach(lab, 'failover', 600_000);
      expect((await run(`node recover ${node}`)).code).toBe(0);
      await reach(lab, 'recovered', 900_000);
      // The tenant's claims after the failure (a leak here once filled 800Gi of quota).
      h.log.push(`PVC ${(await h.tab.kubectl(['get', 'pvc', '-n', NS])).stdout}`);
      h.log.push(`QUOTA ${(await h.tab.kubectl(['get', 'resourcequota', '-n', NS])).stdout}`);
    }, 2_000_000);

    it('brings the deleted orders back to the moment before the mistake, and a restore to the end does not count', async () => {
      // Where a slow terminal waits: the state barrier, kubectl in kube.wasm, a plain API read (logged every 20 s).
      const { withStateMutation } = await import('../src/engine/cozystack-kw/state/barrier');
      const { archiveStats } = await import('../src/engine/cozystack-kw/state/backup-data');
      const probe = setInterval(() => {
        const t = Date.now();
        void withStateMutation(async () => {}).then(() => h.log.push(`PROBE barrier ${Date.now() - t} ms`));
        void import('../src/engine/cozystack-kw/state/barrier').then(({ barrierHolder }) => { const b = barrierHolder(); if (b && b.heldMs > 30_000) h.log.push(`PROBE barrier held ${b.heldMs} ms by\n${b.stack}`); });
        const k = Date.now();
        void h.tab.kubectl(['get', 'ns', 'tenant-academy']).then(() => h.log.push(`PROBE kubectl ${Date.now() - k} ms`));
        const g = Date.now();
        void h.tab.client.getOr('/api/v1/namespaces/tenant-academy').then(() => h.log.push(`PROBE api ${Date.now() - g} ms`));
        h.log.push(`PROBE archive ${JSON.stringify(archiveStats)}`);
        void import('../src/engine/cozystack-kw/psql').then(async ({ sqlFacts }) => h.log.push(`PROBE sql ${JSON.stringify((await sqlFacts())[`${NS}/postgres-orders`] ?? {})}`));
      }, 20_000);
      h.log.push(`PVC at the start of the restore part ${(await h.tab.kubectl(['get', 'pvc', '-n', NS])).stdout}`);
      const pvcProbe = setInterval(() => { void h.tab.kubectl(['get', 'resourcequota,pvc', '-n', NS]).then((r) => h.log.push(`PROBE pvc ${r.stdout}`)); }, 120_000);
      try {
      // The bundle keeps the descriptions of the backups.cozystack.io CRDs: options is where recoveryTime goes.
      const explain = await run('kubectl explain restorejobs.spec.options');
      expect(explain.out).toMatch(/driver-specific blob of restore options/);
      const pw = await mint('orders', 'web');
      const [now] = await sql('psql -h postgres-orders-rw.tenant-academy -U web orders', pw, ['SELECT now();']);
      const at = new Date(/\d{4}-\d\d-\d\d \d\d:\d\d:\d\d(\.\d+)?\+00/.exec(now)![0].replace(' ', 'T').replace('+00', 'Z')).toISOString().replace(/\.\d+Z$/, 'Z');
      // The WAL that holds this moment has to reach the bucket before a restore can stop there.
      await new Promise((r) => setTimeout(r, 15_000));
      await sql('psql -h postgres-orders-rw.tenant-academy -U web orders', pw, ['DELETE FROM orders;']);
      // Wrong path: without a recovery time CloudNativePG replays the archive to its end, the deletion included.
      // golden 03: a copy restore needs its target ordered first, an empty database of the source's size.
      const size = (await run("kubectl get postgreses.apps.cozystack.io -n tenant-academy orders -o jsonpath={.spec.size}")).out.trim();
      const target = (name: string) => `apiVersion: apps.cozystack.io/v1alpha1\nkind: Postgres\nmetadata:\n  name: ${name}\n  namespace: tenant-academy\nspec:\n  size: ${size}\n`;
      await apply('orders-latest.yaml', target('orders-latest'));
      await apply('latest.yaml', restoreJob('orders-latest', 'orders-adhoc', 'orders-latest'));
      await until('restore to the end', async () => /Succeeded/.test((await run('kubectl get restorejobs.backups.cozystack.io -n tenant-academy orders-latest -o jsonpath={.status.phase}')).out), 900_000);
      const pwLatest = await mint('orders-latest', 'web');
      const [none] = await sql('psql -h postgres-orders-latest-rw.tenant-academy -U web orders', pwLatest, ['SELECT * FROM orders;']);
      expect(none).toMatch(/\(0 rows\)/);
      await notYet(lab, 'restored');
      await apply('orders-back.yaml', target('orders-back'));
      await apply('restore.yaml', restoreJob('orders-back', 'orders-adhoc', 'orders-back') + `  options:\n    recoveryTime: "${at}"\n`);
      await until('restore to the moment', async () => /Succeeded/.test((await run('kubectl get restorejobs.backups.cozystack.io -n tenant-academy orders-back -o jsonpath={.status.phase}')).out), 900_000);
      const pwBack = await mint('orders-back', 'web');
      const [rows] = await sql('psql -h postgres-orders-back-rw.tenant-academy -U web orders', pwBack, ['SELECT * FROM orders;']);
      expect(rows).toMatch(/\(3 rows\)/);
      await reach(lab, undefined, 300_000);
      } finally { clearInterval(probe); clearInterval(pvcProbe); }
    }, 3_600_000);
  });

  describe.runIf(PART === 'exam')('c1.exam', () => {
    const tasks = pickTasks(C1_EXAM, process.env.C1_EXAM_SEED ?? 'e2e');
    const results = new Map<string, number>();
    const judge = async () => {
      const c = await h.collect(h.tab, h.record);
      // The facts the exam widget reports (engine/cozystack-kw/stage.ts examFacts).
      const f = { schema: 'dt.facts/v1', env: { kind: 'vm', machine: 'cozystack', kernel: 'kube.wasm', at: new Date().toISOString() }, user: { name: 'learner', uid: 1000, gid: 1000 }, cwd: '~', hostname: 'cozystack', vars: {}, procs: [], files: {}, term: { main: [] }, cozy: c } as unknown as Facts;
      for (const t of tasks) if (t.kind === 'real') results.set(t.id, Math.max(results.get(t.id) ?? 0, judgeReal(t.real, { cozystack: f }).score));
      return results;
    };
    const solved = (t: ExamTask) => until(`exam task ${t.id}`, async () => ((await judge()).get(t.id) ?? 0) >= 1, 1_500_000);
    const arg = (t: ExamTask, re: RegExp) => re.exec(t.kind === 'real' ? t.real.prompt.en : '')![1];

    const solve = async (t: ExamTask) => {
      if (t.pool === 'lifecycle') {
        const name = arg(t, /database `([a-z]+)`/), user = arg(t, /the user `([a-z]+)`/);
        await apply(`${name}.yaml`, postgres(name, `  replicas: 2\n  size: 2Gi\n  users:\n    ${user}: {}\n  databases:\n    ${name}:\n      roles:\n        admin:\n        - ${user}\n`));
        await until(`${name} ready`, async () => new RegExp(`^${name}\\s+True\\s+True`, 'm').test((await run(`kubectl get postgreses.apps.cozystack.io -n ${NS}`)).out), 600_000);
        await apply(`${name}.yaml`, postgres(name, `  replicas: 2\n  size: 3Gi\n  users:\n    ${user}: {}\n    audit: {}\n  databases:\n    ${name}:\n      roles:\n        admin:\n        - ${user}\n        readonly:\n        - audit\n`));
      } else if (t.pool === 'cluster') {
        const name = arg(t, /of its own, `([a-z]+)`/);
        await apply(`${name}.yaml`, cluster(name));
        h.home.identity = 'academy-super-admin';
        await apply(`${name}-workers.yaml`, pool(name));
        h.home.identity = 'academy-admin';
        await until(`${name} ready`, async () => new RegExp(`^${name}\\s+True`, 'm').test((await run(`kubectl get kuberneteses.apps.cozystack.io -n ${NS}`)).out), 1_500_000);
        await kubeconfig(name);
        await until(`${name} nodes`, async () => ((await run(`kubectl --kubeconfig ${name}.kubeconfig get nodes`)).out.match(/\sReady\s/g)?.length ?? 0) >= 2, 900_000);
        expect((await run(`kubectl --kubeconfig ${name}.kubeconfig create deployment web --image=nginx:1.27 --replicas=2`)).code).toBe(0);
      } else if (t.pool === 'redis') {
        const name = arg(t, /Redis cache `([a-z]+)`/), key = arg(t, /the key `([^`]+)`/);
        await apply(`${name}.yaml`, `apiVersion: apps.cozystack.io/v1alpha1\nkind: Redis\nmetadata:\n  name: ${name}\n  namespace: ${NS}\nspec:\n  replicas: 2\n`);
        await until(`${name} ready`, async () => new RegExp(`^${name}\\s+True\\s+True`, 'm').test((await run(`kubectl get redis.apps.cozystack.io -n ${NS}`)).out), 600_000);
        const pw = await until('redis password', async () => { const r = await run(`kubectl get tenantsecret -n ${NS} redis-${name}-auth -o jsonpath='{.data.password}' | base64 -d`); return r.code === 0 && r.out.trim(); }, 120_000);
        expect((await run(`redis-cli -h rfrm-redis-${name}.${NS} -a ${pw} SET ${key} 1`)).out).toContain('OK');
      } else if (t.pool === 'kafka') {
        const name = arg(t, /Kafka queue `([a-z]+)`/), days = ((w) => ({ three: 3, seven: 7 } as Record<string, number>)[w] ?? Number(w))(arg(t, /for (\d+|three|seven)[\s\u00a0]days/));
        await apply(`${name}.yaml`, `apiVersion: apps.cozystack.io/v1alpha1\nkind: Kafka\nmetadata:\n  name: ${name}\n  namespace: ${NS}\nspec:\n  topics:\n  - name: audit\n    partitions: 3\n    replicas: 3\n    config:\n      retention.ms: "${days * 86_400_000}"\n`);
      } else if (t.pool === 'vm') {
        const disk = arg(t, /disk `([a-z-]+)`/), name = arg(t, /machine `([a-z]+)`/);
        await apply(`${disk}.yaml`, `apiVersion: apps.cozystack.io/v1alpha1\nkind: VMDisk\nmetadata:\n  name: ${disk}\n  namespace: ${NS}\nspec:\n  source:\n    http:\n      url: https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img\n  storage: 1Gi\n  storageClass: replicated\n`);
        await apply(`${name}.yaml`, `apiVersion: apps.cozystack.io/v1alpha1\nkind: VMInstance\nmetadata:\n  name: ${name}\n  namespace: ${NS}\nspec:\n  runStrategy: Always\n  instanceType: u1.small\n  instanceProfile: cirros\n  disks:\n  - name: ${disk}\n`);
      } else if (t.pool === 'publish') {
        const name = arg(t, /Order Postgres `([a-z]+)`/);
        await apply(`${name}.yaml`, postgres(name, `  replicas: 1\n  external: true\n  users:\n    analyst: {}\n  databases:\n    ${name}:\n      roles:\n        readonly:\n        - analyst\n`));
        const ip = await until('external address', async () => new RegExp(`postgres-${name}-external-write\\s+LoadBalancer\\s+\\S+\\s+(\\d+\\.\\d+\\.\\d+\\.\\d+)`).exec((await run(`kubectl get svc -n ${NS}`)).out)?.[1], 600_000);
        const pw = await mint(name, 'analyst');
        // The address comes before the database accepts connections on it.
        await until('psql at the external address', async () => (await run(`PGPASSWORD=${pw} psql "host=${ip} user=analyst dbname=${name} sslmode=require"`)).code === 0, 600_000);
        await run('\\q');
      } else if (t.pool === 'backup') {
        const name = arg(t, /Order Postgres `([a-z]+)`/);
        await apply(`${name}.yaml`, postgres(name, '  replicas: 1\n  backup:\n    enabled: true\n    useSystemBucket: true\n'));
        await until(`${name} ready`, async () => new RegExp(`^${name}\\s+True\\s+True`, 'm').test((await run(`kubectl get postgreses.apps.cozystack.io -n ${NS}`)).out), 600_000);
        await apply(`${name}-backup.yaml`, backupJob(`${name}-adhoc`, name));
      } else if (t.id === 'obs-alert') {
        // A database of its own with room for 400 clients (max_connections is 100 by default).
        const db = 'jam';
        // A user of its own: the tenant signs in only with a password it can mint (CloudNativePG's pg_hba asks every client).
        await apply('jam.yaml', postgres(db, `  replicas: 1\n  users:\n    web: {}\n  databases:\n    ${db}:\n      roles:\n        admin:\n        - web\n  postgresql:\n    parameters:\n      max_connections: "500"\n`));
        await until(`${db} ready`, async () => new RegExp(`^${db}\\s+True\\s+True`, 'm').test((await run(`kubectl get postgreses.apps.cozystack.io -n ${NS}`)).out), 600_000);
        const jamPassword = await mint(db, 'web');
        expect((await run(`load postgres ${db} --clients 400 --for 300s &`)).code).toBe(0);
        await until('load_requests exists', async () => /load_requests/.test(JSON.stringify((await h.collect(h.tab, h.record)).sql[`${NS}/postgres-${db}`] ?? {})), 120_000);
        expect((await run(`psql -h postgres-${db}-rw.${NS} -U web ${db}`, [`${jamPassword}\r`])).code).toBe(0);
        await run('BEGIN;');
        await run('LOCK TABLE load_requests;');
        await solved(t);
        await run('COMMIT;');
        await run('\\q');
      } else if (t.id === 'obs-revoked') {
        await apply('watch.yaml', postgres('watch', '  replicas: 1\n  users:\n    svc: {}\n'));
        const pw = await mint('watch', 'svc');
        // The new Postgres refuses connections until its primary runs, as a real one does.
        await until('postgres watch accepts connections', async () => {
          if ((await run('psql -h postgres-watch-rw.tenant-academy -U svc app', [`${pw}\r`])).code !== 0) return false;
          await run('\\q');
          return true;
        }, 300_000);
        await sql('psql -h postgres-watch-rw.tenant-academy -U svc app', pw, []);
        expect((await run(`kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/${NS}/credentials/postgres-watch.svc/revoke -f credential-request.json`)).code).toBe(0);
        await until('refused', async () => /password authentication failed/.test((await run('psql -h postgres-watch-rw.tenant-academy -U svc app', [`${pw}\r`])).out), 120_000);
        // The console's Logs page asks the observability proxy for the tenant's logs (the console frame's request).
        const { observabilityResponse } = await import('../src/engine/cozystack-kw/obs/proxy');
        const r = await observabilityResponse(h.tab, identity(), `/apis/cozystack.io/v1alpha1/namespaces/${NS}/logs/select/logsql/query?query=${encodeURIComponent('"password authentication failed"')}`);
        expect(r?.status).toBe(200);
        expect(await r!.text()).toContain('password authentication failed');
        // The fix: a new password gives the user sign-in back.
        const fresh = await mint('watch', 'svc');
        await sql('psql -h postgres-watch-rw.tenant-academy -U svc app', fresh, []);
      }
    };

    it('fails without the required tasks and passes with them', async () => {
      const quiz = tasks.filter((t) => t.kind === 'quiz');
      for (const t of quiz) results.set(t.id, 1);
      const optional = tasks.filter((t) => t.kind === 'real' && !t.critical);
      const required = tasks.filter((t) => t.kind === 'real' && t.critical);
      for (const t of optional) await solve(t);
      for (const t of optional) await solved(t);
      const without = scoreExam(C1_EXAM, tasks, await judge());
      h.log.push(`EXAM without required: ${JSON.stringify(without)}`);
      expect(without.criticalOk).toBe(false);
      expect(without.passed).toBe(false);
      for (const t of required) await solve(t);
      for (const t of required) await solved(t);
      const all = scoreExam(C1_EXAM, tasks, await judge());
      h.log.push(`EXAM with every task: ${JSON.stringify(all)}`);
      expect(all.passed).toBe(true);
      expect(all.score).toBe(1);
    }, 7_000_000);
  });
});
