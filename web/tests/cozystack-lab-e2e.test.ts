// The C0 labs end to end on the in-tab Cozystack under Node: the platform
// boots once, each lab's `prepare` runs as the stage runs it, then a
// reference solution goes through the same doors a learner uses (the
// terminal shell as the chosen identity; for console steps the console host,
// which sends the same API request the console sends) and every goal of the
// lab must tick on the facts collected the way the stage collects them.
//
//   COZYSTACK_KW=/w/kw npx vitest run tests/cozystack-lab-e2e.test.ts

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
import { afterAll, describe, expect, it } from 'vitest';
import { C0_LABS } from '../src/blocks/cozystack/c0/labs';
import type { Bundle } from '../src/engine/cozystack-kw/helm';
import type { CozyFacts, CozyLab, CozyStepFacts, IdentityId } from '../src/engine/cozystack-kw/lab-types';
import type { CozystackTab, Identity } from '../src/engine/cozystack-kw/platform';
import type { Recorder } from '../src/engine/cozystack-kw/record';
import type { CozyShell } from '../src/engine/cozystack-kw/shell';
import type { ShellIO } from '../src/engine/cloudlab/shell';

const DIR = process.env.COZYSTACK_KW ?? '';
const enabled = !!DIR && ['kube.wasm', 'wasm_exec.js', 'cozy.wasm', 'cozystack-bundle.json'].every((f) => existsSync(`${DIR}/${f}`));

describe.skipIf(!enabled)('cozystack lab: every C0 lab reaches its goals', () => {
  let tab: CozystackTab;
  let record: Recorder;
  let sh: CozyShell;
  let collect: (tab: CozystackTab, r: Recorder) => Promise<CozyFacts>;
  let prepareLab: typeof import('../src/engine/cozystack-kw/prepare').prepareLab;
  let consoleHost: typeof import('../src/engine/cozystack-kw/console').consoleHost;
  let ids: Identity[];
  const home = { tab: undefined as unknown as CozystackTab, files: {} as Record<string, string>, identity: 'platform-admin' as IdentityId };
  const identity = () => ids.find((i) => i.id === home.identity)!;
  const log: string[] = [];
  const t0 = Date.now();
  afterAll(() => {
    tab?.stop();
    // COZYSTACK_LAB_LOG=<file> keeps the whole trace (vitest drops console output of passing runs).
    if (process.env.COZYSTACK_LAB_LOG) writeFileSync(process.env.COZYSTACK_LAB_LOG, log.join('\n'));
  });

  const until = async <T>(what: string, fn: () => Promise<T | undefined | false>, timeout = 240_000): Promise<T> => {
    const end = Date.now() + timeout;
    for (;;) {
      const v = await fn();
      if (v) return v;
      if (Date.now() > end) throw new Error(`timed out: ${what}`);
      await new Promise((r) => setTimeout(r, 500));
    }
  };

  /** Runs a line in the terminal as the current identity; `keys` are typed into a command that reads raw keys. */
  const run = async (line: string, keys: string[] = []): Promise<{ code: number; out: string }> => {
    let out = '';
    const ac = new AbortController();
    const io = {
      out: (s: string) => { out += s; }, err: (s: string) => { out += s; }, clear: () => {}, signal: ac.signal, cols: 160, rows: 50,
      keys: (fn: (d: string) => void) => {
        void (async () => { for (const k of keys) { await new Promise((r) => setTimeout(r, 50)); fn(k); } })();
        return () => {};
      },
    } as unknown as ShellIO;
    const code = await sh.run(line, io);
    log.push(`${Date.now() - t0} [${home.identity}] $ ${line} -> ${code}\n${out.slice(0, 600)}`);
    return { code, out };
  };
  const as = (id: IdentityId) => { home.identity = id; };
  /** The learner's edit of a home file: every blank `"<field>: \"\"` gets its value. */
  const fill = (file: string, values: Record<string, string>) => {
    let t = home.files[file];
    expect(t, file).toBeTruthy();
    for (const [k, v] of Object.entries(values)) {
      const re = new RegExp(`(${k}: )""`);
      expect(re.test(t), `${file}: ${k}`).toBe(true);
      t = t.replace(re, `$1${v}`);
    }
    home.files[file] = t;
  };
  const quotaLog = async (label: string) => { log.push(`QUOTA ${label}`); as('platform-admin'); await run('kubectl get resourcequota -n tenant-academy'); };

  const reached = new Map<string, Map<string, number>>();
  /** Polls the facts until every goal of the lab holds, checking them as the workshop shell does (a reached goal stays reached). */
  const reach = async (lab: CozyLab, upTo?: string, timeout = 240_000) => {
    const goals = lab.parts.flatMap((p) => p.goals);
    const want = upTo ? goals.slice(0, goals.findIndex((g) => g.id === upTo) + 1) : goals;
    // One map per lab, as in the workshop shell: a reached goal stays reached.
    const done = reached.get(lab.id) ?? new Map<string, number>();
    reached.set(lab.id, done);
    let last: CozyFacts | undefined;
    await until(`${lab.id} goals ${want.map((g) => g.id).join(',')}`, async () => {
      last = await collect(tab, record);
      const f: CozyStepFacts = { c: last, done, now: record.clock() };
      for (const g of goals) if (!done.has(g.id) && g.check(f)) done.set(g.id, record.clock());
      const missing = want.filter((g) => !done.has(g.id)).map((g) => g.id);
      if (missing.length) log.push(`${Date.now() - t0} ${lab.id}: waiting for ${missing.join(', ')}`);
      return missing.length === 0;
    }, timeout).catch((e) => {
      const c = last!;
      log.push(`FACTS ${JSON.stringify({ nodes: c.nodes, apps: c.apps.map((a) => ({ ...a, spec: undefined })), releases: c.releases.filter((r) => r.ns !== 'cozy-system'), postgres: c.postgres, vms: c.vms, dataVolumes: c.dataVolumes, pvcs: c.pvcs, pods: c.pods.filter((p) => p.ns.startsWith('tenant-')) })}`);
      throw e;
    });
    return done;
  };

  const start = async (id: string) => {
    const lab = C0_LABS[id];
    await prepareLab(home, lab, (s) => log.push(`prepare ${id}: ${s}`));
    return lab;
  };

  it('boots the platform', async () => {
    vm.runInThisContext(readFileSync(`${DIR}/wasm_exec.js`, 'utf8'));
    const [kubeMod, cozyMod] = await Promise.all([WebAssembly.compile(readFileSync(`${DIR}/kube.wasm`)), WebAssembly.compile(readFileSync(`${DIR}/cozy.wasm`))]);
    const platform = await import('../src/engine/cozystack-kw/platform');
    ids = platform.IDENTITIES;
    tab = await platform.bootCozystack({
      kube: { wasmUrl: '', wasmModule: kubeMod, wasmExecUrl: '' },
      cozy: cozyMod,
      bundle: JSON.parse(readFileSync(`${DIR}/cozystack-bundle.json`, 'utf8')) as Bundle,
      onLog: (l) => log.push(`${Date.now() - t0} ${l}`),
      stepMs: 300,
    });
    home.tab = tab;
    const [{ newRecorder }, { CozyShell }, { splitArgs }, facts, prep, con] = await Promise.all([
      import('../src/engine/cozystack-kw/record'), import('../src/engine/cozystack-kw/shell'), import('../src/engine/kube-wasm/loader'),
      import('../src/engine/cozystack-kw/facts'), import('../src/engine/cozystack-kw/prepare'), import('../src/engine/cozystack-kw/console'),
    ]);
    record = newRecorder();
    sh = new CozyShell(tab, identity, splitArgs, { files: () => home.files, record });
    collect = facts.collectFacts;
    prepareLab = prep.prepareLab;
    consoleHost = con.consoleHost;
    await until('three Ready nodes', async () => (await collect(tab, record)).nodes.filter((n) => n.ready).length === 3);
  }, 300_000);

  it('c0.first-look', async () => {
    const lab = await start('c0.first-look');
    expect(home.identity).toBe('platform-admin');
    await run('kubectl get nodes -o wide');
    await run('kubectl describe node srv1');
    await run('kubectl get applicationdefinitions');
    await run('kubectl api-resources --api-group=apps.cozystack.io');
    // The console's catalog page lists the ApplicationDefinitions through the console host.
    const r = await consoleHost(tab, identity, record).fetch('/apis/cozystack.io/v1alpha1/applicationdefinitions');
    expect(r.status).toBe(200);
    await reach(lab);
  }, 120_000);

  it('c0.inspect', async () => {
    const lab = await start('c0.inspect');
    await run('kubectl get storageclass');
    await run('kubectl get crd | grep cozystack.io');
    await until('package statuses', async () => /cozystack\.cozystack-platform\s+isp-full\s+True\s+reconciliation succeeded, generated 1 helmrelease\(s\)/.test((await run('kubectl get packages.cozystack.io')).out));
    const src = await run('kubectl get packagesources.cozystack.io');
    expect(src.out).toMatch(/cozystack\.capi-provider-bootstrap-kubeadm\s+default,kubevirt\s+True\s+reconciliation succeeded, generated 2 artifact\(s\)/);
    expect((await run('kubectl get packages.cozystack.io')).out).toMatch(/cozystack\.cozystack-engine\s+default\s+True\s+reconciliation succeeded, generated 5 helmrelease\(s\)/);
    await run('kubectl get packagesources.cozystack.io cozystack.postgres-application -o yaml');
    await until('tenant-root HR Ready', async () => / True /.test((await run('kubectl get hr -n tenant-root tenant-root')).out));
    const ex = await run('kubectl explain postgres.spec');
    expect(ex.code, ex.out).toBe(0);
    await reach(lab);
  }, 180_000);

  it('c0.tenant', async () => {
    const lab = await start('c0.tenant');
    expect((await run('cat tenant-academy.yaml')).out).toContain('name: academy');
    // The editor writes the home file: type a line, Ctrl+S saves, Ctrl+X leaves.
    const ed = await run('nano notes.txt', ['h', 'i', '\x13', '\x18']);
    expect(ed.code, ed.out).toBe(0);
    expect(home.files['notes.txt']).toBe('hi\n');
    fill('tenant-academy.yaml', { cpu: '"8"', memory: '16Gi', storage: '60Gi' });
    const a = await run('kubectl apply -f tenant-academy.yaml');
    expect(a.out).toContain('tenant.apps.cozystack.io/academy created');
    await reach(lab, 'academy');
    await run('kubectl get namespace tenant-academy --show-labels');
    await run('kubectl get resourcequota -n tenant-academy');
    as('academy-admin');
    const refused = await run('kubectl apply -f tenant-teama.yaml');
    expect(refused.code).not.toBe(0);
    expect(refused.out).toMatch(/forbidden/i);
    as('academy-super-admin');
    fill('tenant-teama.yaml', { cpu: '"2"', memory: '4Gi' });
    const ok = await run('kubectl apply -f tenant-teama.yaml');
    expect(ok.code, ok.out).toBe(0);
    await reach(lab, 'teama');
    await until('tenant-quota-allocated', async () => /tenant-quota-allocated\s+requests\.storage: \S+\/60Gi/.test((await run('kubectl get resourcequota -n tenant-academy-teama')).out), 60_000);
    const alloc = await run('kubectl get resourcequota -n tenant-academy');
    expect(alloc.out).toMatch(/tenant-quota-allocated\s+requests\.cpu: \S+\/600m, requests\.memory: \S+\/12884901888, requests\.storage: \S+\/60Gi\s+limits\.cpu: \S+\/6, limits\.memory: \S+\/12Gi/);
    const big = await run('kubectl apply -f tenant-toobig.yaml');
    expect(big.code).not.toBe(0);
    expect(big.out).toContain('a tenant may not be granted more quota than its nearest ancestor bounding a resource has left');
    expect(big.out).toContain('spec.resourceQuotas[cpu]: Forbidden: requested 20 exceeds the remaining "cpu" quota of');
    home.files['tenant-teamb.yaml'] = 'apiVersion: apps.cozystack.io/v1alpha1\nkind: Tenant\nmetadata:\n  name: teamb\n  namespace: tenant-academy\nspec:\n  resourceQuotas:\n    cpu: "1"\n    memory: 2Gi\n';
    const b = await run('kubectl apply -f tenant-teamb.yaml');
    expect(b.code, b.out).toBe(0);
    await reach(lab);
    const q = await run('kubectl get resourcequota -n tenant-academy');
    expect(q.out).toMatch(/requests\.cpu: \d+m?\/800m, requests\.memory: \S+\/17179869184, requests\.storage: \S+\/60Gi\s+limits\.cpu: \S+\/8, limits\.memory: \S+\/16Gi/);
    as('platform-admin');
    const ns = await run('kubectl get namespace tenant-academy-teama -o jsonpath={.metadata.labels}');
    expect(ns.out).toContain('"tenant.cozystack.io/tenant-academy":""');
    await quotaLog('after c0.tenant');
  }, 240_000);

  it('c0.postgres-console', async () => {
    const lab = await start('c0.postgres-console');
    expect(home.identity).toBe('academy-admin');
    // The order form of the console posts the application to the API as the chosen identity.
    const created = await consoleHost(tab, identity, record).fetch('/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-academy/postgreses', {
      method: 'POST', headers: [['Content-Type', 'application/json']],
      body: JSON.stringify({ apiVersion: 'apps.cozystack.io/v1alpha1', kind: 'Postgres', metadata: { name: 'orders', namespace: 'tenant-academy' }, spec: { replicas: 2, size: '10Gi' } }),
    });
    expect(created.status, await created.clone().text()).toBe(201);
    await reach(lab, 'ready', 300_000);
    await until('two instances placed', async () => /postgres-orders-2\s+1\/1\s+Running/.test((await run('kubectl get pods -n tenant-academy -o wide')).out));
    expect((await run('psql -h postgres-orders-rw.tenant-academy app')).out).toContain('psql (18');
    expect((await run('CREATE TABLE items (id serial PRIMARY KEY, name text);')).out).toContain('CREATE TABLE');
    expect((await run("INSERT INTO items (name) VALUES ('first');")).out).toContain('INSERT 0 1');
    await run('\\q');
    await reach(lab);
    await quotaLog('after c0.postgres-console');
  }, 400_000);

  it('c0.postgres-kubectl', async () => {
    const lab = await start('c0.postgres-kubectl');
    // What a tenant administrator may read under an application (logged for the lab text).
    expect(home.identity).toBe('academy-admin');
    for (const r of ['hr', 'svc', 'pods', 'pvc', 'datavolumes.cdi.kubevirt.io', 'virtualmachineinstances.kubevirt.io', 'virtualmachines.kubevirt.io', 'clusters.postgresql.cnpg.io']) await run(`kubectl get ${r} -n tenant-academy`);
    fill('postgres-reports.yaml', { replicas: '1', size: '5Gi' });
    const a = await run('kubectl apply -f postgres-reports.yaml');
    expect(a.out).toContain('postgres.apps.cozystack.io/reports created');
    await reach(lab, 'ready', 300_000);
    await until('svc', async () => /postgres-reports-rw/.test((await run('kubectl get svc -n tenant-academy')).out));
    await reach(lab, 'svc');
    const d = await run('kubectl delete postgreses.apps.cozystack.io -n tenant-academy reports');
    expect(d.code, d.out).toBe(0);
    await reach(lab, 'deleted', 240_000);
    expect((await run('cp postgres-reports.yaml postgres-audit.yaml')).code).toBe(0);
    home.files['postgres-audit.yaml'] = home.files['postgres-audit.yaml'].replace('name: reports', 'name: audit').replace('replicas: 1', 'replicas: 2').replace('size: 5Gi', 'size: 1Gi');
    const au = await run('kubectl apply -f postgres-audit.yaml');
    expect(au.out).toContain('postgres.apps.cozystack.io/audit created');
    await reach(lab, undefined, 300_000);
    await quotaLog('after c0.postgres-kubectl');
  }, 900_000);

  it('c0.vm', async () => {
    const lab = await start('c0.vm');
    expect(home.identity).toBe('academy-admin');
    fill('vm-disk-cirros.yaml', { storage: '1Gi', storageClass: 'replicated' });
    fill('vm-instance-demo.yaml', { instanceType: 'u1.small', '- name': 'cirros' });
    const disk = await run('kubectl apply -f vm-disk-cirros.yaml');
    expect(disk.out, disk.out).toContain('vmdisk.apps.cozystack.io/cirros created');
    await until('disk imported', async () => /cirros\s+True\s+True/.test((await run('kubectl get vmdisks.apps.cozystack.io -n tenant-academy')).out), 300_000);
    expect((await run('kubectl get pvc -n tenant-academy vm-disk-cirros')).out).toMatch(/vm-disk-cirros\s+Bound/);
    await run('kubectl apply -f vm-instance-demo.yaml');
    await reach(lab, 'running', 400_000);
    const vms = await run('kubectl get virtualmachines.kubevirt.io -n tenant-academy');
    expect(vms.out).toMatch(/vm-instance-demo\s+\S+\s+Running\s+True/);
    expect((await run('kubectl get pods -n tenant-academy -l kubevirt.io=virt-launcher -o wide')).out).toMatch(/virt-launcher-vm-instance-demo-\S+\s+\S+\s+Running/);
    const c = await run('virtctl console -n tenant-academy vm-instance-demo', ['\r', 'cirros\r', 'gocubsgo\r', 'hostname\r', '\x1d']);
    expect(c.out).toContain('Successfully connected to vm-instance-demo console. Press Ctrl+] or Ctrl+5 to exit console.');
    expect(c.out).toContain('cirros login: ');
    as('academy-view');
    const denied = await run('virtctl console -n tenant-academy vm-instance-demo');
    expect(denied.code).toBe(1);
    expect(denied.out).toContain('forbidden');
    as('academy-admin');
    // The second machine through the console doors: the order forms post the applications as the chosen identity.
    const host = consoleHost(tab, identity, record);
    const post = async (plural: string, body: object) => {
      const r = await host.fetch(`/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-academy/${plural}`, { method: 'POST', headers: [['Content-Type', 'application/json']], body: JSON.stringify(body) });
      expect(r.status, await r.clone().text()).toBe(201);
    };
    await post('vmdisks', { apiVersion: 'apps.cozystack.io/v1alpha1', kind: 'VMDisk', metadata: { name: 'cirros2', namespace: 'tenant-academy' }, spec: { source: { http: { url: 'https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img' } }, storage: '2Gi', storageClass: 'replicated' } });
    await post('vminstances', { apiVersion: 'apps.cozystack.io/v1alpha1', kind: 'VMInstance', metadata: { name: 'demo2', namespace: 'tenant-academy' }, spec: { runStrategy: 'Always', instanceType: 'u1.small', instanceProfile: 'cirros', disks: [{ name: 'cirros2' }] } });
    await reach(lab, undefined, 400_000);
    await quotaLog('after c0.vm');
  }, 900_000);

  it('c0.node-maintenance', async () => {
    const lab = await start('c0.node-maintenance');
    const ready = async () => {
      const c = await collect(tab, record);
      const pg = c.postgres.find((p) => p.name === 'orders' && p.ns === 'tenant-academy');
      const v = c.vms.find((x) => x.name === 'demo' && x.ns === 'tenant-academy');
      return pg && pg.readyInstances === 2 && v?.phase === 'Running' && v.ready && v;
    };
    const v = await until('orders and demo ready', ready, 400_000);
    const node = v.node;
    const dr = await run(`kubectl drain ${node} --ignore-daemonsets --delete-emptydir-data`);
    expect(dr.code, dr.out).toBe(0);
    await reach(lab, 'migrated', 240_000);
    await run(`kubectl uncordon ${node}`);
    await reach(lab, 'uncordoned', 120_000);
    await until('orders back to two ready instances', async () => (await collect(tab, record)).postgres.find((p) => p.name === 'orders')?.readyInstances === 2, 240_000);
    const c = await collect(tab, record);
    const primaryNode = c.postgres.find((p) => p.name === 'orders' && p.ns === 'tenant-academy')!.primaryNode;
    await run(`node fail ${primaryNode}`);
    await reach(lab, 'failover', 300_000);
    expect((await run('kubectl get clusters.postgresql.cnpg.io -n tenant-academy')).out).toMatch(/postgres-orders\s+\S+\s+2\s+1\s+/);
    await run(`node recover ${primaryNode}`);
    await reach(lab, undefined, 240_000);
  }, 1_200_000);
});
