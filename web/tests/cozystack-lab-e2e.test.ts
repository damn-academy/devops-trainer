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
import { hardTimeout } from './heavy-timeout';

hardTimeout('cozystack-lab-e2e');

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
  const run = async (line: string, keys: string[] = [], stopAfterMs = 0): Promise<{ code: number; out: string }> => {
    let out = '';
    const ac = new AbortController();
    const io = {
      out: (s: string) => { out += s; }, err: (s: string) => { out += s; }, clear: () => {}, signal: ac.signal, cols: 160, rows: 50,
      keys: (fn: (d: string) => void) => {
        void (async () => { for (const k of keys) { await new Promise((r) => setTimeout(r, 50)); fn(k); } })();
        return () => {};
      },
    } as unknown as ShellIO;
    if (stopAfterMs) setTimeout(() => ac.abort(), stopAfterMs);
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
    sh = new CozyShell(tab, identity, splitArgs, { files: () => home.files, record, trustDatabaseOwner: true });
    collect = facts.collectFacts;
    prepareLab = prep.prepareLab;
    consoleHost = con.consoleHost;
    await until('three Ready nodes', async () => (await collect(tab, record)).nodes.filter((n) => n.ready).length === 3);
  }, 300_000);

  it('c0.first-look', async () => {
    const lab = await start('c0.first-look');
    expect(home.identity).toBe('platform-admin');
    await run('kubectl get nodes -o wide');
    // The platform's own workloads take 11.5, 9.5 and 10.5 GiB of memory requests (the order diagram of module 4).
    for (const [n, mi] of [['srv1', 11776], ['srv2', 9728], ['srv3', 10752]] as const) {
      await until(`platform pods on ${n}`, async () => new RegExp(`memory\\s+${mi}Mi`).test((await run(`kubectl describe node ${n}`)).out), 60_000);
    }
    expect((await run('kubectl get pods -A --field-selector spec.nodeName=srv1')).out).toMatch(/cozy-linstor\s+linstor-satellite-\S+\s+1\/1\s+Running/);
    await run('kubectl get applicationdefinitions');
    await run('kubectl api-resources --api-group=apps.cozystack.io');
    // The learner opens Marketplace in the console's top menu (the stage reads the frame's path).
    record.pages.push({ path: '/marketplace', who: 'platform-admin', at: record.clock() });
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
    // goldens 09: each subject of cozy:tenant:admin once, in the chart's order.
    const rb = JSON.parse((await run('kubectl get rolebinding cozy:tenant:admin -n tenant-academy -o json')).out) as { subjects: { kind: string; name: string }[] };
    expect(rb.subjects.map((x) => `${x.kind}:${x.name}`).join(',')).toBe('ServiceAccount:tenant-academy,Group:tenant-academy-admin,Group:tenant-academy-super-admin,ServiceAccount:tenant-root,Group:tenant-root-admin,Group:tenant-root-super-admin');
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
    // The goal counts once the learner has seen both conditions True.
    await until('orders True True in the terminal', async () => /^orders\s+True\s+True\s/m.test((await run('kubectl get postgreses.apps.cozystack.io -n tenant-academy')).out), 300_000);
    await reach(lab, 'ready', 60_000);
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
    await until('reports True True in the terminal', async () => /^reports\s+True\s+True\s/m.test((await run('kubectl get postgreses.apps.cozystack.io -n tenant-academy reports')).out), 300_000);
    await reach(lab, 'ready', 60_000);
    // A watch on an object that does not change prints its row once, however long it runs.
    const w = await run('kubectl get postgreses.apps.cozystack.io -n tenant-academy reports -w', [], 7000);
    expect(w.out.split('\n').filter((l) => /^reports\s/.test(l)), w.out).toHaveLength(1);
    expect(w.out).not.toMatch(/v1 Endpoints is deprecated/);
    await until('svc', async () => /postgres-reports-rw/.test((await run('kubectl get svc -n tenant-academy')).out));
    await reach(lab, 'svc');
    // Passwords through the Credentials API (goldens 04): the account appears NotIssued, mint returns a password psql accepts.
    await until('account seeded', async () => /postgres-reports\.analyst\s+Postgres\/reports\s+analyst\s+NotIssued/.test((await run('kubectl get credentials.core.cozystack.io -n tenant-academy')).out), 60_000);
    expect((await run('kubectl get secrets -n tenant-academy')).out).toMatch(/forbidden/i);
    const noPass = await run('psql -h postgres-reports-rw.tenant-academy -U analyst reports', ['wrong\r']);
    expect(noPass.out).toContain('password authentication failed for user "analyst"');
    // A role that does not exist fails the same way after the password prompt, as under scram-sha-256.
    for (const u of ['nobody', 'Analyst']) {
      const r = await run(`psql -h postgres-reports-rw.tenant-academy -U ${u} reports`, ['anything\r']);
      expect(r.code, r.out).toBe(2);
      expect(r.out).toContain(`Password for user ${u}: `);
      expect(r.out).toContain(`FATAL:  password authentication failed for user "${u}"`);
      expect(r.out).not.toContain('psql (18');
    }
    expect((await run('psql postgresql://nobody:x@postgres-reports-rw.tenant-academy/reports')).out).toContain('password authentication failed for user "nobody"');
    const mint = await run('kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-reports.analyst/mint -f credential-request.json');
    expect(mint.code, mint.out).toBe(0);
    const password = (JSON.parse(mint.out) as { status: { username: string; password: string } }).status;
    expect(password.username).toBe('analyst');
    expect(password.password.length).toBeGreaterThan(8);
    expect((await run('psql -h postgres-reports-rw.tenant-academy -U analyst reports', ['not-the-minted-one\r'])).out).toContain('password authentication failed for user "analyst"');
    expect((await run('psql -h postgres-reports-rw.tenant-academy -U analyst reports', ['\r'])).out).toContain('password authentication failed for user "analyst"');
    const ok = await run('psql -h postgres-reports-rw.tenant-academy -U analyst reports', [`${password.password}\r`]);
    expect(ok.out).toContain('Password for user analyst: ');
    expect(ok.out).toContain('psql (18');
    await run('\\q');
    await until('account minted', async () => /postgres-reports\.analyst\s+\S+\s+analyst\s+Minted/.test((await run('kubectl get credentials.core.cozystack.io -n tenant-academy')).out), 30_000);
    await reach(lab, 'signed-in');
    const d = await run('kubectl delete postgreses.apps.cozystack.io -n tenant-academy reports');
    expect(d.code, d.out).toBe(0);
    await reach(lab, 'deleted', 240_000);
    // Nothing of the application is left but the finished hook pods: no running pod, no account, no claim, no volume.
    await until('reports cleaned up', async () => {
      const pods = (await run('kubectl get pods -n tenant-academy')).out;
      const creds = (await run('kubectl get credentials.core.cozystack.io -n tenant-academy')).out;
      return !/postgres-reports-1\s/.test(pods) && !/postgres-reports/.test(creds);
    }, 120_000);
    as('platform-admin');
    await until('no claim and no LINSTOR volume of reports', async () => {
      const pvc = await run('kubectl get pvc -n tenant-academy');
      const pv = await run('kubectl get pv');
      return pvc.code === 0 && pv.code === 0 && !/postgres-reports/.test(pvc.out) && !/tenant-academy\/postgres-reports/.test(pv.out);
    }, 60_000);
    as('academy-admin');
    // Part 5: the order that hits the quota; the cause in the tenant's events, then delete, fix and order again.
    expect((await run('kubectl apply -f postgres-ledger.yaml')).out).toContain('postgres.apps.cozystack.io/ledger created');
    await until('ledger quota event', async () => /postgres-ledger[\s\S]*exceeded quota|exceeded quota[\s\S]*postgres-ledger/.test((await run('kubectl get events -n tenant-academy --field-selector type=Warning')).out), 240_000);
    await reach(lab, 'stuck-cause', 30_000);
    expect((await run('kubectl delete -f postgres-ledger.yaml')).code).toBe(0);
    await until('ledger gone', async () => !/^ledger\s/m.test((await run('kubectl get postgreses.apps.cozystack.io -n tenant-academy')).out), 240_000);
    home.files['postgres-ledger.yaml'] = home.files['postgres-ledger.yaml'].replace('cpu: "12"', 'cpu: "1"');
    expect((await run('kubectl apply -f postgres-ledger.yaml')).out).toContain('postgres.apps.cozystack.io/ledger created');
    await reach(lab, 'stuck-fixed', 400_000);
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
    // The databases of lab 4b are gone, so that two machines and their imports fit academy's quota (persona round 24.12.2026).
    const apps = await run('kubectl get postgreses.apps.cozystack.io -n tenant-academy');
    expect(apps.out).not.toMatch(/^(audit|ledger|reports)\s/m);
    expect(apps.out).toMatch(/^orders\s/m);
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
    // The second machine of lab 5 is removed, so that the live migration's second pod fits the quota.
    expect((await run('kubectl get vminstances.apps.cozystack.io -n tenant-academy')).out).not.toMatch(/^demo2\s/m);
    const ready = async () => {
      const c = await collect(tab, record);
      const pg = c.postgres.find((p) => p.name === 'orders' && p.ns === 'tenant-academy');
      const v = c.vms.find((x) => x.name === 'demo' && x.ns === 'tenant-academy');
      return pg && pg.readyInstances === 2 && v?.phase === 'Running' && v.ready && v;
    };
    const v = await until('orders and demo ready', ready, 400_000);
    const node = v.node;
    const ipOf = async () => (await run('kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy vm-instance-demo -o jsonpath={.status.interfaces[0].ipAddress}')).out.trim();
    const ip = await ipOf();
    expect(ip).toMatch(/^10\.244\./);
    const dr = await run(`kubectl drain ${node} --ignore-daemonsets --delete-emptydir-data`);
    expect(dr.code, dr.out).toBe(0);
    // kubectl's own order: cordoned, the DaemonSet warning, the evictions; a refused eviction is
    // retried (when the migration is still running) before its pod is evicted; drained last.
    const lines = dr.out.trim().split('\n');
    expect(lines[0]).toMatch(/^node\/\S+ cordoned$/);
    expect(lines[1]).toMatch(/^Warning: ignoring DaemonSet-managed Pods: /);
    expect(dr.out).toMatch(/evicting pod tenant-academy\/virt-launcher-vm-instance-demo-/);
    const evicted = lines.findIndex((l) => /^pod\/virt-launcher-vm-instance-demo-\S+ evicted$/.test(l));
    const retries = lines.map((l, i) => (/^error when evicting pods\/"virt-launcher-vm-instance-demo-\S+" -n "tenant-academy" \(will retry after 5s\): admission webhook "virt-launcher-eviction-interceptor\.kubevirt\.io" denied the request: (Evacuation in progress: )?Eviction triggered evacuation of VMI "tenant-academy\/vm-instance-demo"$/.test(l) ? i : -1)).filter((i) => i >= 0);
    log.push(`drain: ${retries.length} refused evictions of the machine's pod`);
    expect(evicted).toBeGreaterThan(0);
    // KubeVirt's eviction webhook refuses the first eviction and marks the machine for evacuation.
    expect(retries.length).toBeGreaterThan(0);
    expect(retries.every((i) => i < evicted)).toBe(true);
    expect(lines[lines.length - 1]).toMatch(/^node\/\S+ drained$/);
    await reach(lab, 'migrated', 240_000);
    expect(await ipOf()).toBe(ip);
    await run(`kubectl uncordon ${node}`);
    await reach(lab, 'uncordoned', 120_000);
    await until('orders back to two ready instances', async () => (await collect(tab, record)).postgres.find((p) => p.name === 'orders')?.readyInstances === 2, 240_000);
    const c = await collect(tab, record);
    const primaryNode = c.postgres.find((p) => p.name === 'orders' && p.ns === 'tenant-academy')!.primaryNode;
    await run(`node fail ${primaryNode}`);
    await reach(lab, 'failover', 300_000);
    expect((await run('kubectl get clusters.postgresql.cnpg.io -n tenant-academy')).out).toMatch(/postgres-orders\s+\S+\s+2\s+1\s+/);
    await run(`node recover ${primaryNode}`);
    await reach(lab, 'recovered', 240_000);
    // Part 3: one more maintenance of the node the machine runs on now. If the machine stood on the powered-off
    // node, it was started again, and this is still its second live migration (persona round 24.12.2026).
    await until('demo running after the failure', async () => { const x = (await collect(tab, record)).vms.find((y) => y.name === 'demo'); return x?.phase === 'Running' && x.ready && x; }, 300_000);
    const now = (await collect(tab, record)).vms.find((y) => y.name === 'demo')!.node;
    const dr2 = await run(`kubectl drain ${now} --ignore-daemonsets --delete-emptydir-data`);
    expect(dr2.code, dr2.out).toBe(0);
    await reach(lab, 'own-drained', 240_000);
    await run(`kubectl uncordon ${now}`);
    await reach(lab, undefined, 240_000);
    // A machine on a powered-off node waits for it: no new VMI elsewhere, its launcher pod stays on the node.
    as('platform-admin');
    await until('demo ready again', async () => (await collect(tab, record)).vms.find((x) => x.name === 'demo')?.ready, 240_000);
    const vmi0 = JSON.parse((await run('kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy vm-instance-demo -o json')).out);
    const vmNode: string = vmi0.status.nodeName;
    const vmIp: string = vmi0.status.interfaces[0].ipAddress;
    expect((await run(`node fail ${vmNode}`)).out).toContain(vmNode);
    await until('vm node NotReady', async () => new RegExp(`${vmNode}\\s+NotReady`).test((await run('kubectl get nodes')).out), 120_000);
    await new Promise((r) => setTimeout(r, 60_000));
    const vmi1 = JSON.parse((await run('kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy vm-instance-demo -o json')).out);
    expect(vmi1.metadata.uid).toBe(vmi0.metadata.uid);
    expect(vmi1.status.nodeName).toBe(vmNode);
    expect(vmi1.status.phase).toBe('Running');
    expect((await run('kubectl get pods -n tenant-academy -l kubevirt.io=virt-launcher -o wide')).out).toMatch(new RegExp(`virt-launcher-vm-instance-demo-\\S+.*\\s${vmNode}\\s`));
    await run(`node recover ${vmNode}`);
    await until('demo back after the node', async () => {
      const r2 = await run('kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy vm-instance-demo -o json');
      if (r2.code !== 0) return false;
      const v2 = JSON.parse(r2.out);
      return v2.status?.phase === 'Running' && v2.metadata.uid !== vmi0.metadata.uid && (v2.status.conditions ?? []).some((c: { type: string; status: string }) => c.type === 'Ready' && c.status === 'True') && v2;
    }, 240_000).then((v2) => expect(v2.status.interfaces[0].ipAddress).toBe(vmIp));
  }, 1_200_000);

  // Persona round 24.12.2026: with academy's quota full, the second disk waited in ImportScheduled and the
  // drain printed nothing while the migration waited. The emulators now report as CDI v1.66.1 and KubeVirt
  // v1.9.0 do, and the drain prints as it goes and stops on Ctrl+C.
  it('reports a full quota on the import and the live migration, and prints the drain as it goes', async () => {
    as('platform-admin');
    await until('demo ready', async () => { const x = (await collect(tab, record)).vms.find((y) => y.name === 'demo'); return x?.phase === 'Running' && x.ready && x; }, 300_000);
    const q = await run("kubectl get resourcequota tenant-quota-allocated -n tenant-academy -o 'jsonpath={.status.hard.limits\\.cpu}/{.status.used.limits\\.cpu}'");
    const [hard, used] = q.out.trim().split('/').map((x) => (x.endsWith('m') ? Number(x.slice(0, -1)) : Number(x) * 1000));
    expect(hard - used, q.out).toBeGreaterThan(0);
    // A pod that takes the rest of the CPU limits and runs nowhere (a node selector no node has), so a drain does not meet it.
    const hog = `apiVersion: v1\nkind: Pod\nmetadata:\n  name: hog\n  namespace: tenant-academy\nspec:\n  nodeSelector:\n    example.org/none: "true"\n  containers:\n  - name: c\n    image: busybox\n    resources:\n      requests: {cpu: 1m, memory: 1Mi}\n      limits: {cpu: ${hard - used}m, memory: 64Mi}\n`;
    home.files['hog.yaml'] = hog;
    const h = await run('kubectl create -f hog.yaml');
    expect(h.code, h.out).toBe(0);
    home.files['disk3.yaml'] = 'apiVersion: apps.cozystack.io/v1alpha1\nkind: VMDisk\nmetadata:\n  name: cirros3\n  namespace: tenant-academy\nspec:\n  source:\n    http:\n      url: https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img\n  storage: 1Gi\n  storageClass: replicated\n';
    expect((await run('kubectl create -f disk3.yaml')).code).toBe(0);
    await until('ErrExceededQuota on the claim', async () => /ErrExceededQuota\s+persistentvolumeclaim\/vm-disk-cirros3\s+Error starting pod 'importer-vm-disk-cirros3'/.test((await run('kubectl get events -n tenant-academy --field-selector involvedObject.name=vm-disk-cirros3')).out), 240_000);
    const dv = JSON.parse((await run('kubectl get datavolumes.cdi.kubevirt.io -n tenant-academy vm-disk-cirros3 -o json')).out);
    expect(dv.status.phase).toBe('ImportScheduled');
    expect(dv.status.conditions.find((c: { type: string }) => c.type === 'Running')).toMatchObject({ status: 'False', reason: 'ErrExceededQuota' });
    // The drain of the machine's node: cordoned at once, the eviction refused while the migration waits for room.
    const node = (await collect(tab, record)).vms.find((y) => y.name === 'demo')!.node;
    const t = Date.now();
    const dr = await run(`kubectl drain ${node} --ignore-daemonsets --delete-emptydir-data`, [], 25_000);
    log.push(`DRAIN OUT ${dr.out.replace(/\n/g, ' | ')}`);
    expect(dr.code, dr.out).toBe(130);
    expect(Date.now() - t).toBeLessThan(40_000);
    expect(dr.out.split('\n')[0]).toBe(`node/${node} cordoned`);
    expect(dr.out).toMatch(/evicting pod tenant-academy\/virt-launcher-vm-instance-demo-/);
    expect(dr.out).toMatch(/error when evicting pods\/"virt-launcher-vm-instance-demo-\S+" -n "tenant-academy" \(will retry after 5s\): admission webhook "virt-launcher-eviction-interceptor\.kubevirt\.io" denied the request: Evacuation in progress: Eviction triggered evacuation of VMI "tenant-academy\/vm-instance-demo"/);
    expect((await run('kubectl get poddisruptionbudgets -n tenant-academy')).out).not.toMatch(/kubevirt/);
    expect(dr.out).not.toMatch(/global timeout reached|There are pending nodes/);
    // Ctrl+C left nothing running: the next kubectl command answers at once.
    const t2 = Date.now();
    expect((await run('kubectl get nodes')).code).toBe(0);
    expect(Date.now() - t2).toBeLessThan(5_000);
    // The learner's own --timeout ends the drain with kubectl's messages.
    const dt = await run(`kubectl drain ${node} --ignore-daemonsets --delete-emptydir-data --timeout=12s`);
    expect(dt.code, dt.out).toBe(1);
    expect(dt.out).toMatch(/node\/\S+ already cordoned/);
    expect(dt.out).toMatch(/global timeout reached: 12s/);
    expect(dt.out).toMatch(/There are pending nodes to be drained:/);
    await until('migration rejected by the quota', async () => {
      const m = JSON.parse((await run('kubectl get virtualmachineinstancemigrations.kubevirt.io -n tenant-academy -o json')).out);
      return (m.items ?? []).some((x: { status?: { phase?: string; conditions?: { type: string; status: string }[] } }) => x.status?.phase === 'Pending' && (x.status.conditions ?? []).some((c) => c.type === 'migrationRejectedByResourceQuota' && c.status === 'True'));
    }, 120_000);
    expect((await run('kubectl get events -n tenant-academy --field-selector involvedObject.name=vm-instance-demo')).out).toMatch(/FailedCreate\s+virtualmachineinstance\/vm-instance-demo\s+Error creating pod: pods "virt-launcher-vm-instance-demo-\S+" is forbidden: exceeded quota: tenant-quota-allocated/);
    // Room again: the migration and the import go on by themselves, and a new drain ends.
    expect((await run('kubectl delete pod hog -n tenant-academy')).code).toBe(0);
    await until('demo moved', async () => { const x = (await collect(tab, record)).vms.find((y) => y.name === 'demo'); return x?.node !== node && x?.phase === 'Running' && x; }, 240_000);
    const dr2 = await run(`kubectl drain ${node} --ignore-daemonsets --delete-emptydir-data`);
    expect(dr2.code, dr2.out).toBe(0);
    expect(dr2.out.trim().split('\n').at(-1)).toBe(`node/${node} drained`);
    await run(`kubectl uncordon ${node}`);
    await until('cirros3 imported', async () => (await collect(tab, record)).dataVolumes.find((d) => d.name === 'vm-disk-cirros3')?.phase === 'Succeeded', 300_000);
    await run('kubectl delete -f disk3.yaml');
  }, 900_000);
});
