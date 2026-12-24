// The C1 labs end to end on the in-tab Cozystack under Node, as
// cozystack-lab-e2e.test.ts does for C0: the platform boots once, each lab's
// prepare and setup run as the stage runs them, then a reference solution
// goes through the learner's doors (the terminal shell as the lab's
// identity, the console host for console steps) and every goal must tick on
// the facts the stage collects. Each lab also tries a wrong path first and
// checks that it does not reach the lab's final goal. Tenant clusters run
// their own kube.wasm in a worker thread (cozystack-tenant-runtime-node.ts).
//
//   COZYSTACK_KW=/w/kw npx vitest run tests/cozystack-c1-labs-e2e.test.ts --maxWorkers=1
//   C1_LABS_ONLY=c1.order-cluster,c1.front-cluster … runs only those labs (each prepares what it needs).
//
// One describe per lab, keyed by its id, so that the groups of labs merge without conflicts.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { C1_LABS } from '../src/blocks/cozystack/c1/labs';
import type { Bundle } from '../src/engine/cozystack-kw/helm';
import type { CozyFacts, CozyLab, CozyStepFacts, IdentityId } from '../src/engine/cozystack-kw/lab-types';
import type { CozystackTab, Identity } from '../src/engine/cozystack-kw/platform';
import type { Recorder } from '../src/engine/cozystack-kw/record';
import type { CozyShell } from '../src/engine/cozystack-kw/shell';
import type { ShellIO } from '../src/engine/cloudlab/shell';
import { hardTimeout } from './heavy-timeout';
import { nodeTenantRuntime } from './cozystack-tenant-runtime-node';
import { WALK, harness, quotaLine } from './cozystack-c1-labs-harness';

hardTimeout('cozystack-c1-labs-e2e', Number(process.env.HEAVY_TEST_TIMEOUT_MS ?? 120 * 60_000));

const DIR = process.env.COZYSTACK_KW ?? '';
const enabled = !!DIR && ['kube.wasm', 'wasm_exec.js', 'cozy.wasm', 'cozystack-bundle.json'].every((f) => existsSync(`${DIR}/${f}`));
const ONLY = (process.env.C1_LABS_ONLY ?? '').split(',').filter(Boolean);
const runs = (id: string) => !ONLY.length || ONLY.includes(id);

/** The shared harness: one platform for every lab of the file. */
const h = {
  tab: undefined as unknown as CozystackTab,
  record: undefined as unknown as Recorder,
  sh: undefined as unknown as CozyShell,
  collect: undefined as unknown as (tab: CozystackTab, r: Recorder) => Promise<CozyFacts>,
  prepareLab: undefined as unknown as typeof import('../src/engine/cozystack-kw/prepare').prepareLab,
  consoleHost: undefined as unknown as typeof import('../src/engine/cozystack-kw/console').consoleHost,
  ids: [] as Identity[],
  home: { tab: undefined as unknown as CozystackTab, files: {} as Record<string, string>, identity: 'platform-admin' as IdentityId, goals: {} as Record<string, [string, number][]> },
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
const as = (id: IdentityId) => { h.home.identity = id; };

/** The learner's edit of a home file: each [field, value] fills the next blank `field: ""` in order. */
const fill = (file: string, values: [string, string][]) => {
  let t = h.home.files[file];
  expect(t, file).toBeTruthy();
  for (const [k, v] of values) {
    const re = new RegExp(`(\\b${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}: )""`);
    expect(re.test(t), `${file}: ${k}`).toBe(true);
    t = t.replace(re, `$1${v}`);
  }
  expect(t, `${file} still has blanks`).not.toMatch(/: ""/);
  h.home.files[file] = t;
};

/** Polls the facts until every goal (up to `upTo`) holds, checking them as the workshop shell does (a reached goal stays reached). */
const reach = async (lab: CozyLab, upTo?: string, timeout = 300_000) => {
  const goals = lab.parts.flatMap((p) => p.goals);
  const want = upTo ? goals.slice(0, goals.findIndex((g) => g.id === upTo) + 1) : goals;
  const done = new Map<string, number>(h.home.goals[lab.id] ?? []);
  let last: CozyFacts | undefined;
  await until(`${lab.id} goals ${want.map((g) => g.id).join(',')}`, async () => {
    last = await h.collect(h.tab, h.record);
    const f: CozyStepFacts = { c: last, done, now: h.record.clock() };
    for (const g of goals) if (!done.has(g.id) && g.check(f)) done.set(g.id, h.record.clock());
    h.home.goals[lab.id] = [...done];
    const missing = want.filter((g) => !done.has(g.id)).map((g) => g.id);
    if (missing.length) h.log.push(`${Date.now() - h.t0} ${lab.id}: waiting for ${missing.join(', ')}`);
    return missing.length === 0;
  }, timeout).catch((e) => {
    const c = last!;
    h.log.push(`FACTS ${JSON.stringify({ apps: c.apps.filter((a) => a.ns.startsWith('tenant-academy')).map((a) => ({ ...a, spec: undefined })), clusters: c.clusters, pods: c.pods.filter((p) => p.ns === 'tenant-academy').map((p) => `${p.name} ${p.phase} ${p.ready}`), typed: c.typed.slice(-6).map((t) => ({ ...t, out: t.out.slice(0, 200) })) })}`);
    throw e;
  });
  return done;
};

/** A goal does not hold on the current facts (the wrong path did not reach it). */
const notYet = async (lab: CozyLab, goal: string) => {
  const g = lab.parts.flatMap((p) => p.goals).find((x) => x.id === goal)!;
  const c = await h.collect(h.tab, h.record);
  expect(g.check({ c, done: new Map(h.home.goals[lab.id] ?? []), now: h.record.clock() }), `${lab.id}: ${goal} after a wrong path`).toBe(false);
};

const start = async (id: string) => {
  const lab = C1_LABS[id];
  expect(lab, id).toBeTruthy();
  await h.prepareLab(h.home, lab, (s) => h.log.push(`${Date.now() - h.t0} prepare ${id}: ${s}`));
  return lab;
};

describe.skipIf(!enabled)('C1 labs: every lab reaches its goals', () => {
  beforeAll(async () => {
    if (WALK) {
      // The in-order walk: the platform, the home and the trace of the labs before (cozystack-c1-walk-e2e.test.ts).
      const w = harness('walk');
      await w.boot();
      h.tab = w.tab; h.record = w.record; h.log = w.log;
      h.home = w.home as typeof h.home;
      h.home.goals ??= {};
      const [platform, { CozyShell }, { splitArgs }, facts, prep, con] = await Promise.all([
        import('../src/engine/cozystack-kw/platform'), import('../src/engine/cozystack-kw/shell'), import('../src/engine/kube-wasm/loader'),
        import('../src/engine/cozystack-kw/facts'), import('../src/engine/cozystack-kw/prepare'), import('../src/engine/cozystack-kw/console'),
      ]);
      h.ids = platform.IDENTITIES;
      // The terminal's environment too (PGUSER=app of the owner labs): without it psql asks erin's password and waits.
      h.sh = new CozyShell(h.tab, identity, splitArgs, { files: () => h.home.files, env: () => (h.home as { env?: Record<string, string> }).env ?? {}, record: h.record });
      h.collect = facts.collectFacts;
      h.prepareLab = prep.prepareLab;
      h.consoleHost = con.consoleHost;
      return;
    }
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
    const [{ newRecorder }, { CozyShell }, { splitArgs }, facts, prep, con] = await Promise.all([
      import('../src/engine/cozystack-kw/record'), import('../src/engine/cozystack-kw/shell'), import('../src/engine/kube-wasm/loader'),
      import('../src/engine/cozystack-kw/facts'), import('../src/engine/cozystack-kw/prepare'), import('../src/engine/cozystack-kw/console'),
    ]);
    h.record = newRecorder();
    h.sh = new CozyShell(h.tab, identity, splitArgs, { files: () => h.home.files, env: () => (h.home as { env?: Record<string, string> }).env ?? {}, record: h.record });
    h.collect = facts.collectFacts;
    h.prepareLab = prep.prepareLab;
    h.consoleHost = con.consoleHost;
    await until('three Ready nodes', async () => (await h.collect(h.tab, h.record)).nodes.filter((n) => n.ready).length === 3);
  }, 600_000);
  // After each lab: the tenant's quota in use (CPU, memory, storage) and every claim with its owner, so a leak shows up (COZYSTACK_LAB_LOG).
  afterEach(async (ctx) => {
    if (!h.tab || WALK) return;
    const line = await quotaLine(h.tab, ctx.task.name.slice(0, 40));
    h.log.push(line);
    console.log(line);
    // The databases' state after each lab, so that a database stuck before Ready shows why.
    const pg = await h.tab.kubectl(['get', 'clusters.postgresql.cnpg.io', '-n', 'tenant-academy', '-o', 'jsonpath={range .items[*]}{.metadata.name} {.status.phase} | {.status.phaseReason} | ready={.status.readyInstances}{"\\n"}{end}']);
    const pods = await h.tab.kubectl(['get', 'pods', '-n', 'tenant-academy', '-l', 'cnpg.io/podRole=instance', '-o', 'wide']);
    console.log(`POSTGRES after ${ctx.task.name.slice(0, 40)}:\n${pg.stdout}${pg.stderr}\n${pods.stdout}`);
  });
  afterAll(() => {
    if (WALK) return;
    h.tab?.stop();
    // COZYSTACK_LAB_LOG=<file> keeps the whole trace (vitest drops console output of passing runs).
    if (process.env.COZYSTACK_LAB_LOG) writeFileSync(process.env.COZYSTACK_LAB_LOG, h.log.join('\n'));
  });

  describe.runIf(runs('c1.order-cluster'))('c1.order-cluster', () => {
    it('orders cluster front, watches it come up and reaches it with its kubeconfig', async () => {
      const lab = await start('c1.order-cluster');
      expect(h.home.identity).toBe('academy-admin');
      await run('kubectl get resourcequota -n tenant-academy');
      fill('front.yaml', [['name', 'front'], ['version', 'v1.35'], ['replicas', '2']]);
      const a = await run('kubectl apply -f front.yaml');
      expect(a.code, a.out).toBe(0);
      fill('front-workers.yaml', [['name', 'front-workers'], ['cluster', 'front'], ['minReplicas', '2'], ['maxReplicas', '3'], ['instanceType', 'u1.medium']]);
      // Wrong path: a tenant administrator may not order a node pool (cozy:tenant:admin has no kubernetesnodeses).
      const refused = await run('kubectl apply -f front-workers.yaml');
      expect(refused.out).toMatch(/forbidden/i);
      as('academy-super-admin');
      const w = await run('kubectl apply -f front-workers.yaml');
      expect(w.code, w.out).toBe(0);
      as('academy-admin');
      await run('kubectl get kuberneteses.apps.cozystack.io,kubernetesnodeses.apps.cozystack.io -n tenant-academy');
      await reach(lab, 'ordered');
      await until('etcd and machines among the tenant pods', async () => {
        const r = await run('kubectl get pods -n tenant-academy');
        return /kubernetes-front-etcd/.test(r.out) && /virt-launcher/.test(r.out);
      }, 900_000);
      await reach(lab, 'pods');
      await reach(lab, 'ready', 1_200_000);
      // Wrong paths: the secret itself is forbidden, nodes of the platform are cluster-scoped.
      const secret = await run('kubectl get secret kubernetes-front-admin-kubeconfig -n tenant-academy');
      expect(secret.out).toMatch(/forbidden/i);
      const nodes = await run('kubectl get nodes');
      expect(nodes.code).not.toBe(0);
      await notYet(lab, 'kubeconfig');
      await notYet(lab, 'nodes');
      const k = await run("kubectl get tenantsecret kubernetes-front-admin-kubeconfig -n tenant-academy -o jsonpath='{.data.super-admin\\.conf}' | base64 -d > front.kubeconfig");
      expect(k.code, k.out).toBe(0);
      expect(h.home.files['front.kubeconfig']).toContain('kind: Config');
      const n = await run('kubectl --kubeconfig front.kubeconfig get nodes');
      expect(n.code, n.out).toBe(0);
      await reach(lab);
    }, 1_800_000);
  });
  describe.runIf(runs('c1.front-cluster'))('c1.front-cluster', () => {
    it('runs web in front, scales it without touching the quota, reads its log and goes back to two pods', async () => {
      const lab = await start('c1.front-cluster');
      expect(h.home.files['front.kubeconfig']).toContain('kind: Config');
      // Wrong path: the manifest without the kubeconfig goes to the platform cluster and is refused.
      fill('web.yaml', [['replicas', '2'], ['app', 'web'], ['app', 'web'], ['port', '80']]);
      const wrong = await run('kubectl apply -f web.yaml');
      expect(wrong.code).not.toBe(0);
      await notYet(lab, 'deployed');
      const a = await run('kubectl --kubeconfig front.kubeconfig apply -f web.yaml');
      expect(a.code, a.out).toBe(0);
      await reach(lab, 'deployed');
      await until('pods on both nodes', async () => {
        await run('kubectl --kubeconfig front.kubeconfig get pods -o wide');
        const c = await h.collect(h.tab, h.record);
        return C1_LABS['c1.front-cluster'].parts[1].goals[0].check({ c, done: new Map(), now: 0 });
      });
      await run('kubectl get resourcequota -n tenant-academy');
      await run('kubectl --kubeconfig front.kubeconfig scale deployment web --replicas=3');
      await reach(lab, 'scaled');
      // Hook jobs of the cluster come and go; the learner compares once the third pod settled.
      await until('the quota as before', async () => { await run('kubectl get resourcequota -n tenant-academy'); return C1_LABS['c1.front-cluster'].parts[1].goals[2].check({ c: await h.collect(h.tab, h.record), done: new Map(h.home.goals['c1.front-cluster'] ?? []), now: h.record.clock() }); }, 300_000);
      await reach(lab, 'quota-same');
      // Wrong path for the last part: a log from the platform cluster is refused and does not count as the frontend's log.
      const pod = (await run('kubectl get pods -n tenant-academy -o name')).out.split('\n').find((l) => l.startsWith('pod/kubernetes-front-etcd'))!.slice(4);
      const refused = await run(`kubectl logs ${pod} -n tenant-academy`);
      expect(refused.out).toMatch(/forbidden/i);
      await notYet(lab, 'logs');
      const logs = await run('kubectl --kubeconfig front.kubeconfig logs deployment/web');
      expect(logs.code, logs.out).toBe(0);
      await run('kubectl --kubeconfig front.kubeconfig scale deployment web --replicas=2');
      await reach(lab);
    }, 1_800_000);
  });
  describe.runIf(runs('c1.front-cluster'))('tenant cluster volumes', () => {
    it('a PVC in front takes tenant storage, is refused by the quota when too big, and is released with the claim', async () => {
      const used = async () => (await h.tab.client.get('/api/v1/namespaces/tenant-academy/resourcequotas/tenant-quota')).status?.used?.['requests.storage'] as string;
      const before = await used();
      h.home.files['pvc.yaml'] = 'apiVersion: v1\nkind: PersistentVolumeClaim\nmetadata:\n  name: cache\n  namespace: default\nspec:\n  accessModes: [ReadWriteOnce]\n  resources:\n    requests:\n      storage: 3Gi\n';
      expect((await run('kubectl --kubeconfig front.kubeconfig apply -f pvc.yaml')).code).toBe(0);
      await until('the inner claim bound', async () => /cache\s+Bound\s+pvc-/.test((await run('kubectl --kubeconfig front.kubeconfig get pvc cache')).out), 300_000);
      const uid = (await run("kubectl --kubeconfig front.kubeconfig get pvc cache -o jsonpath='{.metadata.uid}'")).out.trim();
      expect((await run(`kubectl get pvc pvc-${uid} -n tenant-academy`)).out).toMatch(/Bound/);
      const during = await used();
      h.log.push(`VOLUMES storage before ${before}, with a 3Gi claim in front ${during}`);
      expect(parseInt(during) - parseInt(before)).toBe(3);
      h.home.files['big.yaml'] = h.home.files['pvc.yaml'].replace('name: cache', 'name: big').replace('3Gi', '500Gi');
      expect((await run('kubectl --kubeconfig front.kubeconfig apply -f big.yaml')).code).toBe(0);
      await until('the quota refusal on the inner claim', async () => /ProvisioningFailed.*exceeded quota: tenant-quota/.test((await run('kubectl --kubeconfig front.kubeconfig get events --field-selector involvedObject.name=big')).out), 120_000);
      expect((await run('kubectl --kubeconfig front.kubeconfig delete pvc cache big')).code).toBe(0);
      await until('the outer claim released', async () => (await run(`kubectl get pvc pvc-${uid} -n tenant-academy`)).code !== 0, 300_000);
      await until('storage back', async () => (await used()) === before, 120_000);
    }, 900_000);
  });

  describe.runIf(runs('c1.db-external'))('c1.db-external', () => {
    const mint = async () => {
      const m = await run('kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-reports.analyst/mint -f credential-request.json');
      expect(m.code, m.out).toBe(0);
      return /"password":\s*"([^"]+)"/.exec(m.out)![1];
    };
    it('opens reports on an external address, connects with TLS only, and closes it again', async () => {
      const lab = await start('c1.db-external');
      fill('reports-external.yaml', [['external', 'true']]);
      const a = await run('kubectl apply -f reports-external.yaml');
      expect(a.code, a.out).toBe(0);
      await reach(lab, 'external');
      const ip = await until('external address', async () => /postgres-reports-external-write\s+LoadBalancer\s+\S+\s+(\d+\.\d+\.\d+\.\d+)/.exec((await run('kubectl get svc -n tenant-academy')).out)?.[1]);
      await reach(lab, 'address');
      const password = await until('a fresh credential', async () => { try { return await mint(); } catch { return undefined; } }, 60_000);
      await reach(lab, 'minted');
      const plain = await run(`PGPASSWORD=${password} psql "host=${ip} user=analyst dbname=reports sslmode=disable"`);
      expect(plain.out).toContain('pg_hba.conf rejects connection');
      const tls = await run(`PGPASSWORD=${password} psql "host=${ip} user=analyst dbname=reports sslmode=require"`);
      expect(tls.code, tls.out).toBe(0);
      expect(tls.out).toContain('SSL connection');
      const rows = await run('SELECT * FROM daily_totals;');
      expect(rows.out).toMatch(/\(3 rows\)/);
      await run('\\q');
      await reach(lab, 'plain-refused');
      // Wrong path: deleting the Service leaves external: true in the order, so access is not closed.
      await run('kubectl delete svc postgres-reports-external-write -n tenant-academy');
      await notYet(lab, 'closed');
      h.home.files['reports-external.yaml'] = h.home.files['reports-external.yaml'].replace('external: true', 'external: false');
      expect((await run('kubectl apply -f reports-external.yaml')).code).toBe(0);
      await reach(lab, 'closed');
      const again = await until('analyst is back', async () => { try { return await mint(); } catch { return undefined; } }, 120_000);
      const inside = await run(`PGPASSWORD=${again} psql -h postgres-reports-rw.tenant-academy -U analyst reports`);
      expect(inside.code, inside.out).toBe(0);
      await run('\\q');
      await reach(lab);
    }, 1_200_000);
  });
  describe.runIf(runs('c1.front-https'))('c1.front-https', () => {
    const HOST = 'front.academy.192-168-100-201.sslip.io';
    it('publishes web over HTTPS with the addons, the node role and a CA certificate, then shows the 503 without pods', async () => {
      const lab = await start('c1.front-https');
      // The name of the lab leads to the live address of the platform's ingress, also on a platform other labs used before.
      expect((await h.tab.kubectl(['get', 'service', 'root-ingress-controller', '-n', 'tenant-root', '-o', 'jsonpath={.status.loadBalancer.ingress[0].ip}'])).stdout.trim()).toBe('192.168.100.201');
      h.home.files['front-addons.yaml'] = h.home.files['front-addons.yaml'].replace(/(- )""/, `$1${HOST}`);
      fill('front-addons.yaml', [['enabled', 'true'], ['exposeMethod', 'Proxied'], ['enabled', 'true']]);
      const a = await run('kubectl apply -f front-addons.yaml');
      expect(a.code, a.out).toBe(0);
      h.home.files['front-workers-role.yaml'] = h.home.files['front-workers-role.yaml'].replace(/(roles:\n\s+- )""/, '$1ingress-nginx');
      as('academy-super-admin');
      const role = await run('kubectl apply -f front-workers-role.yaml');
      expect(role.code, role.out).toBe(0);
      as('academy-admin');
      await reach(lab, 'addons');
      await until('both nodes with the role', async () => ((await run('kubectl --context front get nodes')).out.match(/\sReady\s/g)?.length ?? 0) >= 2 && C1_LABS['c1.front-https'].parts[0].goals[1].check({ c: await h.collect(h.tab, h.record), done: new Map(), now: 0 }), 1_500_000);
      await run('kubectl get ingress -n tenant-academy');
      await reach(lab, 'passthrough');
      await until('controller pods', async () => /ingress-nginx-controller/.test((await run('kubectl --context front get pods -n cozy-ingress-nginx -o wide')).out) && C1_LABS['c1.front-https'].parts[1].goals[0].check({ c: await h.collect(h.tab, h.record), done: new Map(), now: 0 }), 600_000);
      await until('cert-manager kinds', async () => (await run('kubectl --context front apply -f academy-ca-issuer.yaml')).code === 0, 600_000);
      await reach(lab, 'issuer');
      let ing = h.home.files['web-ingress.yaml'];
      ing = ing.replace(/(- )""/, `$1${HOST}`);
      h.home.files['web-ingress.yaml'] = ing;
      fill('web-ingress.yaml', [['cert-manager.io/cluster-issuer', 'academy-ca'], ['secretName', 'front-tls'], ['host', HOST], ['number', '80']]);
      const i = await run('kubectl --context front apply -f web-ingress.yaml');
      expect(i.code, i.out).toBe(0);
      await until('certificate', async () => /front-tls\s+True/.test((await run('kubectl --context front get certificate')).out), 300_000);
      await reach(lab, 'ingress');
      // Wrong paths: without the CA file curl stops at the certificate; with -k it does not check it.
      expect((await run(`curl https://${HOST}/`)).out).toContain('unable to get local issuer certificate');
      expect((await run(`curl -k https://${HOST}/`)).code).toBe(0);
      await notYet(lab, 'page');
      const page = await until('the page', async () => { const r = await run(`curl --cacert academy-ca.crt https://${HOST}/`); return r.code === 0 && r; }, 300_000);
      expect(page.out).toContain('Welcome to nginx');
      expect((await run(`curl -s -o /dev/null -w '%{http_code}' http://${HOST}/`)).out).toBe('308');
      await reach(lab, 'page');
      await run('kubectl --context front scale deployment web --replicas=0');
      await until('503', async () => /503/.test((await run(`curl --cacert academy-ca.crt -s -o /dev/null -w '%{http_code}' https://${HOST}/`)).out), 300_000);
      await reach(lab, 'zero');
      await run('kubectl --context front scale deployment web --replicas=2');
      await until('page again', async () => (await run(`curl --cacert academy-ca.crt -s -o /dev/null -w '%{http_code}' https://${HOST}/`)).out === '200', 300_000);
      await reach(lab);
    }, 3_000_000);
  });
  describe.runIf(runs('c1.front-git'))('c1.front-git', () => {
    it('installs Flux in front, reconciles the folder front, changes replicas by a commit and reverts drift', async () => {
      const lab = await start('c1.front-git');
      // Wrong path: flux without the cluster's kubeconfig does not install anything into front.
      // flux2 v2.8.0 reads the CRD gitrepositories first and stops with the platform's refusal (gitops/flux.ts).
      const refused = await run('flux install --components=source-controller,kustomize-controller');
      expect(refused.code).not.toBe(0);
      expect(refused.out).toMatch(/✗ cluster info unavailable: customresourcedefinitions\.apiextensions\.k8s\.io "gitrepositories\.source\.toolkit\.fluxcd\.io" is forbidden: User "[^"]+" cannot get resource "customresourcedefinitions" in API group "apiextensions\.k8s\.io" at the cluster scope/);
      await notYet(lab, 'flux-installed');
      const inst = await run('flux install --components=source-controller,kustomize-controller --context front');
      expect(inst.code, inst.out).toBe(0);
      await until('flux pods', async () => /source-controller\S*\s+1\/1\s+Running/.test((await run('kubectl --context front get pods -n flux-system')).out), 600_000);
      await reach(lab, 'flux-seen');
      fill('flux-front.yaml', [['url', 'http://git.lab/team.git'], ['branch', 'main'], ['path', './front'], ['prune', 'true'], ['name', 'team']]);
      const a = await run('kubectl --context front apply -f flux-front.yaml');
      expect(a.code, a.out).toBe(0);
      await run('flux get kustomizations --context front');
      await reach(lab, 'ks-ready');
      expect((await run('git clone http://git.lab/team.git')).code).toBe(0);
      await run('cd team');
      h.home.files['team/front/web-deployment.yaml'] = h.home.files['team/front/web-deployment.yaml'].replace('replicas: 2', 'replicas: 3');
      expect((await run('git add front/web-deployment.yaml')).code).toBe(0);
      expect((await run('git commit -m "Run three frontend pods"')).code).toBe(0);
      expect((await run('git push')).code).toBe(0);
      await run('cd ~');
      await reach(lab, 'committed');
      await run('flux reconcile kustomization front-apps --with-source --context front');
      await reach(lab, 'applied');
      // Wrong path for the drift goal: setting three pods by hand is not Flux's correction.
      await run('kubectl --context front scale deployment web --replicas=1');
      await run('kubectl --context front scale deployment web --replicas=3');
      await run('kubectl --context front get deployment web');
      await notYet(lab, 'drift');
      await run('kubectl --context front scale deployment web --replicas=1');
      await until('Flux restores three pods', async () => /\bweb\s+3\/3\b/.test((await run('kubectl --context front get deployment web')).out), 240_000);
      await reach(lab);
    }, 1_800_000);
  });
  describe.runIf(runs('c1.db-git'))('c1.db-git', () => {
    it('gives Flux the service account kubeconfig, orders Postgres audit from Git and prunes it', async () => {
      const lab = await start('c1.db-git');
      const read = await run("kubectl get tenantsecrets -n tenant-academy flux-kubeconfig -o jsonpath='{.data.kubeconfig}' | base64 -d > flux.kubeconfig");
      expect(read.code, read.out).toBe(0);
      expect(h.home.files['flux.kubeconfig']).toContain('kind: Config');
      // Wrong path: a key other than value leaves the Kustomization without a cluster to apply to.
      expect((await run('kubectl --context front create secret generic academy-kubeconfig -n flux-system --from-file=kubeconfig=flux.kubeconfig')).code).toBe(0);
      await notYet(lab, 'secret');
      await run('kubectl --context front delete secret academy-kubeconfig -n flux-system');
      expect((await run('kubectl --context front create secret generic academy-kubeconfig -n flux-system --from-file=value=flux.kubeconfig')).code).toBe(0);
      await reach(lab, 'secret');
      fill('flux-platform.yaml', [['path', './platform'], ['targetNamespace', 'tenant-academy'], ['name', 'academy-kubeconfig']]);
      const a = await run('kubectl --context front apply -f flux-platform.yaml');
      expect(a.code, a.out).toBe(0);
      await run('flux reconcile kustomization platform --with-source --context front');
      await reach(lab, 'ks-platform');
      if (!h.home.files['team/README.md']) expect((await run('git clone http://git.lab/team.git')).code).toBe(0);
      else expect((await run('git -C team pull')).code).toBe(0);
      fill('postgres-audit.yaml', [['name', 'audit'], ['replicas', '1'], ['size', '1Gi']]);
      expect((await run('cp postgres-audit.yaml team/platform/postgres-audit.yaml')).code).toBe(0);
      expect((await run('git -C team add platform/postgres-audit.yaml')).code).toBe(0);
      expect((await run('git -C team commit -m "Order the audit database"')).code).toBe(0);
      expect((await run('git -C team push')).code).toBe(0);
      await reach(lab, 'committed');
      await run('flux reconcile kustomization platform --with-source --context front');
      await reach(lab, 'ordered');
      await until('audit ready', async () => /^audit\s+True\s+True\s/m.test((await run('kubectl get postgreses.apps.cozystack.io -n tenant-academy')).out), 600_000);
      await reach(lab, 'ready');
      // Wrong path: a delete in the tenant while the file is still in Git; Flux orders the database again.
      expect((await run('kubectl delete postgreses.apps.cozystack.io audit -n tenant-academy')).code).toBe(0);
      await notYet(lab, 'pruned');
      await run('flux reconcile kustomization platform --with-source --context front');
      await until('audit ordered again', async () => /^audit\s/m.test((await run('kubectl get postgreses.apps.cozystack.io -n tenant-academy')).out), 300_000);
      expect((await run('git -C team rm platform/postgres-audit.yaml')).code).toBe(0);
      expect((await run('git -C team commit -m "Remove the audit database"')).code).toBe(0);
      expect((await run('git -C team push')).code).toBe(0);
      await run('flux reconcile kustomization platform --with-source --context front');
      await until('audit gone', async () => !/^audit\s/m.test((await run('kubectl get postgreses.apps.cozystack.io -n tenant-academy')).out), 600_000);
      // helm-controller records the uninstall on the HelmRelease, and the tenant reads it in the events.
      expect((await run('kubectl get events -n tenant-academy')).out).toMatch(/UninstallSucceeded\s+helmrelease\/postgres-audit\s+Helm uninstall succeeded for release tenant-academy\/postgres-audit\.v\d+ with chart \S+@/);
      await run('kubectl get postgreses.apps.cozystack.io -n tenant-academy');
      await reach(lab);
    }, 2_400_000);
  });
  describe.runIf(runs('c1.load-alert'))('c1.load-alert', () => {
    it('jams orders behind a lock, sees BackendsWaiting fire and resolve, and finds the INSERTs in the console logs', async () => {
      const lab = await start('c1.load-alert');
      const { recordMonitoringView } = await import('../src/engine/cozystack-kw/obs/metrics');
      // The Monitoring tab shows the application (obs/panel.ts records the view).
      // Seen among «All applications» (the tab the lab opens on) it does not count; picked in the list it does.
      recordMonitoringView('tenant-academy/postgres-orders', 'academy-admin');
      await notYet(lab, 'idle-seen');
      recordMonitoringView('tenant-academy/postgres-orders', 'academy-admin', Date.now(), true);
      await reach(lab, 'idle-seen');
      const bg = await run('load postgres orders --clients 400 --for 300s &');
      expect(bg.code, bg.out).toBe(0);
      expect((await run('psql -h postgres-orders-rw.tenant-academy app')).code).toBe(0);
      await run('BEGIN;');
      expect((await run('LOCK TABLE load_requests;')).out).not.toMatch(/ERROR/);
      await reach(lab, 'waiting', 120_000);
      await reach(lab, 'fired', 240_000);
      await run('COMMIT;');
      await reach(lab, 'released', 120_000);
      await run('\\q');
      // Wrong path: the tenant may not read pod logs through the API.
      expect((await run('kubectl logs postgres-orders-1 -n tenant-academy')).out).toMatch(/forbidden/i);
      await notYet(lab, 'logs-found');
      const r = await h.consoleHost(h.tab, identity, h.record).fetch(`/apis/cozystack.io/v1alpha1/namespaces/tenant-academy/logs/select/logsql/query?query=${encodeURIComponent('"still waiting"')}&limit=100`);
      expect(r.status, await r.clone().text()).toBe(200);
      const body = await r.text();
      // log_lock_waits: the report after deadlock_timeout, with the holder, the queue and the statement.
      expect(body).toMatch(/still waiting for RowExclusiveLock on relation \d+ of database \d+ after 1000\.\d{3} ms/);
      expect(body).toContain('Process holding the lock:');
      expect(body).toContain('INSERT INTO load_requests');
      await reach(lab);
    }, 1_200_000);
  });

  describe.runIf(runs('c1.three-broken'))('c1.three-broken', () => {
    it('finds and fixes the quota, the full volume and the revoked password', async () => {
      const lab = await start('c1.three-broken');
      // Redis sessions: the cause is in the events.
      await until('quota refusal event', async () => /redis-sessions.*exceeded quota/.test((await run('kubectl get events -n tenant-academy')).out), 300_000);
      await reach(lab, 'redis-cause-read');
      expect((await run(`kubectl patch redises.apps.cozystack.io sessions -n tenant-academy --type merge -p '{"spec":{"resourcesPreset":"t1.nano"}}'`)).code).toBe(0);
      await reach(lab, 'redis-fixed', 900_000);
      // Reports: the trace on the chart, writes refused, a larger size.
      const { recordMonitoringView } = await import('../src/engine/cozystack-kw/obs/metrics');
      recordMonitoringView('tenant-academy/postgres-reports', 'academy-admin');
      // The chart alone does not count: the part also asks for the log (final pass, 18.12.2026).
      await notYet(lab, 'disk-cause-read');
      const { recordLogView } = await import('../src/engine/cozystack-kw/obs/logs');
      recordLogView('tenant-academy', undefined, '"No space left on device"', 'academy-admin');
      await reach(lab, 'disk-cause-read');
      // The owner's password is in CloudNativePG's Secret postgres-reports-app (the check reads it as the platform).
      const owner = atob((await h.tab.kubectl(['get', 'secret', 'postgres-reports-app', '-n', 'tenant-academy', '-o', 'jsonpath={.data.password}'])).stdout.trim());
      expect((await run(`PGPASSWORD=${owner} psql -h postgres-reports-rw.tenant-academy -U app app`)).code).toBe(0);
      expect((await run("INSERT INTO db_reports.daily_totals VALUES ('2026-12-17', 1, 1);")).out).toContain('No space left on device');
      await run('\\q');
      expect((await run(`kubectl patch postgreses.apps.cozystack.io reports -n tenant-academy --type merge -p '{"spec":{"size":"10Gi"}}'`)).code).toBe(0);
      await reach(lab, 'disk-fixed', 900_000);
      // The frontend: a restart without a new password does not help.
      await until('the refusal in the frontend log', async () => /password authentication failed/.test((await run('kubectl --context front logs deployment/web')).out), 300_000);
      // The log alone does not name the cause the goal states: the Credential's Revoked state does.
      await notYet(lab, 'cred-cause-read');
      expect((await run('kubectl get credentials.core.cozystack.io -n tenant-academy')).out).toMatch(/postgres-orders\.web\s.*Revoked/);
      await reach(lab, 'cred-cause-read');
      await run('kubectl --context front rollout restart deployment web');
      await new Promise((r) => setTimeout(r, 20_000));
      await notYet(lab, 'cred-fixed');
      const m = await run('kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-orders.web/mint -f credential-request.json');
      const password = /"password":\s*"([^"]+)"/.exec(m.out)![1];
      await run('kubectl --context front delete secret orders-db');
      expect((await run(`kubectl --context front create secret generic orders-db --from-literal=password=${password}`)).code).toBe(0);
      await run('kubectl --context front rollout restart deployment web');
      await reach(lab, undefined, 600_000);
    }, 3_000_000);
  });
});
