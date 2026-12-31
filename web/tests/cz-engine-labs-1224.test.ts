// @vitest-environment jsdom
// Lab review round of 24.12.2026 on the Cozystack course (cozystack/reviews/round-2026-12-24-labs,
// r05-a, r05-b, r05-c) and the stand recordings goldens/1.8.0/workshop-labs-2026-12-24: fixes
// in the lab terminal, its clients and the emulators, one check per finding.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { Kube, type Obj } from '../src/engine/cozystack-kw/client';
import { setLang } from '../src/core/i18n';

/** A small API server: objects by path, merge patches, label selectors, finalizers (as in cozystack-velero.test.ts). */
function memoryApi() {
  const objects = new Map<string, Obj>();
  let counter = 0;
  const parse = (url: string) => {
    const [path, query = ''] = url.split('?');
    const seg = path.split('/').filter(Boolean);
    const [group, version, rest] = seg[0] === 'api' ? ['', seg[1], seg.slice(2)] : [seg[1], seg[2], seg.slice(3)];
    const namespaced = rest[0] === 'namespaces' && rest.length >= 3;
    const [ns, plural, name, sub] = namespaced ? [rest[1], rest[2], rest[3], rest[4]] : [undefined, rest[0], rest[1], rest[2]];
    return { group, version, ns, plural, name, sub, selector: new URLSearchParams(query).get('labelSelector') };
  };
  const key = (group: string, plural: string, ns: string | undefined, name: string) => `${group}/${plural}/${ns ?? ''}/${name}`;
  const merge = (target: Obj, patch: Obj): Obj => {
    const out: Obj = { ...target };
    for (const [k, v] of Object.entries(patch)) {
      if (v === null) delete out[k];
      else if (typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k])) out[k] = merge(out[k], v);
      else out[k] = v;
    }
    return out;
  };
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const notFound = (p: ReturnType<typeof parse>) => json({ kind: 'Status', message: `${p.plural} "${p.name}" not found`, reason: 'NotFound' }, 404);
  const kube = new Kube(async (url, init) => {
    const method = init?.method ?? 'GET';
    const p = parse(url);
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    if (method === 'GET' && !p.name) {
      const pairs = (p.selector ?? '').split(',').filter(Boolean).map((s) => s.split('='));
      const items = [...objects.entries()].filter(([k]) => k.startsWith(`${p.group}/${p.plural}/${p.ns ?? ''}`))
        .map(([, o]) => o).filter((o) => (p.ns === undefined || o.metadata.namespace === p.ns) && pairs.every(([k, v]) => o.metadata.labels?.[k] === v));
      return json({ items, metadata: { resourceVersion: String(counter) } });
    }
    const k = key(p.group, p.plural, p.ns, p.name ?? body?.metadata?.name);
    if (method === 'GET') return objects.has(k) ? json(objects.get(k)) : notFound(p);
    if (method === 'POST') {
      const name = body.metadata?.name ?? `gen${++counter}`;
      const k2 = key(p.group, p.plural, p.ns, name);
      if (objects.has(k2)) return json({ kind: 'Status', reason: 'AlreadyExists' }, 409);
      const o = { ...body, metadata: { ...body.metadata, name, ...(p.ns ? { namespace: p.ns } : {}), uid: `uid-${++counter}`, generation: 1, creationTimestamp: new Date().toISOString() } };
      objects.set(k2, o);
      return json(o, 201);
    }
    const current = objects.get(k);
    if (!current) return notFound(p);
    if (method === 'PATCH') {
      const next = merge(current, body);
      if (next.metadata.deletionTimestamp && !next.metadata.finalizers?.length) { objects.delete(k); return json(next); }
      objects.set(k, next);
      return json(next);
    }
    if (method === 'DELETE') {
      if (current.metadata.finalizers?.length) objects.set(k, { ...current, metadata: { ...current.metadata, deletionTimestamp: new Date().toISOString() } });
      else objects.delete(k);
      return json({ kind: 'Status', status: 'Success' });
    }
    return json({}, 405);
  });
  return { kube, objects };
}

const ADMIN = { id: 'platform-admin', user: 'admin', groups: ['system:masters'] };
const TENANT = { id: 'academy-admin', user: 'erin@example.org', groups: ['tenant-academy-admin', 'system:authenticated'] };

async function shellOn(client: Kube | undefined, kubectl: (args: string[], stdin?: string) => Promise<{ code: number; stdout: string; stderr: string }> = async () => ({ code: 0, stdout: '', stderr: '' }), who = ADMIN, files: Record<string, string> = {}) {
  const { CozyShell } = await import('../src/engine/cozystack-kw/shell');
  const { splitArgs } = await import('../src/engine/kube-wasm/loader');
  return new CozyShell({ client, kubectl } as never, (() => who) as never, splitArgs, { files: () => files });
}

afterEach(() => { setLang('ru'); vi.useRealTimers(); });

describe('virtctl start, stop and restart (r05-b ПРА-6/3)', () => {
  const VM = '/apis/kubevirt.io/v1/namespaces/tenant-academy/virtualmachines';
  const VMI = '/apis/kubevirt.io/v1/namespaces/tenant-academy/virtualmachineinstances';
  async function platform(runStrategy: string, phase?: string) {
    const api = memoryApi();
    await api.kube.create(VM, { metadata: { name: 'vm-instance-billing' }, spec: { runStrategy } });
    if (phase) await api.kube.create(VMI, { metadata: { name: 'vm-instance-billing', finalizers: ['kubevirt.io/virtualMachineControllerFinalize'] }, status: { phase } });
    return api;
  }
  it('restart deletes the running instance so that the VM controller boots a new one', async () => {
    const { kube } = await platform('Always', 'Running');
    const shell = await shellOn(kube);
    const r = await shell.exec('virtctl restart vm-instance-billing -n tenant-academy');
    expect(r).toMatchObject({ exit: 0, out: 'VM vm-instance-billing was scheduled to restart\n' });
    expect(await kube.getOr(`${VMI}/vm-instance-billing`)).toBeUndefined();
    expect((await kube.get(`${VM}/vm-instance-billing`)).spec.runStrategy).toBe('Always');
  });
  it('stop sets runStrategy Halted, start sets Always, and the conflicts answer as virt-api does', async () => {
    const { kube } = await platform('Always', 'Running');
    const shell = await shellOn(kube);
    expect((await shell.exec('virtctl start vm-instance-billing -n tenant-academy')).out).toBe('Error starting VirtualMachine Operation cannot be fulfilled on virtualmachine.kubevirt.io "vm-instance-billing": VM is already running\n');
    expect((await shell.exec('virtctl stop vm-instance-billing -n tenant-academy')).out).toBe('VM vm-instance-billing was scheduled to stop\n');
    expect((await kube.get(`${VM}/vm-instance-billing`)).spec.runStrategy).toBe('Halted');
    await kube.merge(`${VMI}/vm-instance-billing`, { metadata: { finalizers: null } });
    await kube.del(`${VMI}/vm-instance-billing`);
    const halted = await shell.exec('virtctl restart vm-instance-billing -n tenant-academy');
    expect(halted).toMatchObject({ exit: 1, out: 'Error restarting VirtualMachine Operation cannot be fulfilled on virtualmachine.kubevirt.io "vm-instance-billing": Halted does not support manual restart requests\n' });
    expect((await shell.exec('virtctl start vm-instance-billing -n tenant-academy')).out).toBe('VM vm-instance-billing was scheduled to start\n');
    expect((await kube.get(`${VM}/vm-instance-billing`)).spec.runStrategy).toBe('Always');
    expect((await shell.exec('virtctl stop nothere -n tenant-academy')).out).toBe('Error stopping VirtualMachine virtualmachine.kubevirt.io "nothere" not found\n');
  });
  it('asks the API whether the identity may update virtualmachines/restart', async () => {
    const { kube } = await platform('Always', 'Running');
    // The in-memory API answers a SubjectAccessReview without status.allowed: refused.
    const shell = await shellOn(kube, undefined, TENANT);
    const r = await shell.exec('virtctl restart vm-instance-billing -n tenant-academy');
    expect(r.exit).toBe(1);
    expect(r.out).toBe('Error restarting VirtualMachine virtualmachines.subresources.kubevirt.io "vm-instance-billing" is forbidden: User "erin@example.org" cannot update resource "virtualmachines/restart" in API group "subresources.kubevirt.io" in the namespace "tenant-academy"\n');
    expect(await kube.getOr(`${VMI}/vm-instance-billing`)).toBeTruthy();
  });
});

describe('sleep (r05-a ПРА-6/3, r05-b ПРА-6/6)', () => {
  it('waits the given seconds, also inside a list, and refuses a wrong interval as coreutils does', async () => {
    const shell = await shellOn(undefined);
    const t0 = Date.now();
    const r = await shell.exec('sleep 0.3; echo done');
    expect(r).toMatchObject({ exit: 0, out: 'done\n' });
    expect(Date.now() - t0).toBeGreaterThanOrEqual(250);
    expect((await shell.exec('sleep 0.1s')).exit).toBe(0);
    expect(await shell.exec('sleep five')).toMatchObject({ exit: 1, out: "sleep: invalid time interval 'five'\nTry 'sleep --help' for more information.\n" });
    expect((await shell.exec('sleep')).out).toMatch(/^sleep: missing operand/);
  });
});

describe('grep -o and grep after a pipe (r05-a ПРА-6/3, r05-c ПРА-6/4)', () => {
  const quota = 'Name:       tenant-quota\nResource    Used   Hard\nlimits.cpu: 5250m/8\nrequests.cpu: 1\nlimits.cpu: 5250m/6\n';
  it('prints only the matches, one per line, on a pipe and on a file', async () => {
    const { grep } = await import('../src/engine/cloudlab/shell');
    expect(grep(['-o', 'limits.cpu: [0-9m/]*'], quota)).toEqual({ out: 'limits.cpu: 5250m/8\nlimits.cpu: 5250m/6\n', err: '', code: 0 });
    expect(grep(['-on', '[0-9][0-9]*m'], quota).out).toBe('3:5250m\n5:5250m\n');
    expect(grep(['-q', 'limits'], quota)).toEqual({ out: '', err: '', code: 0 });
    expect(grep(['--frobnicate', 'x'], quota).code).toBe(2);
    expect(grep(['-z', 'x'], quota)).toMatchObject({ out: '', code: 2 });
    const kubectl = async () => ({ code: 0, stdout: quota, stderr: '' });
    const shell = await shellOn(undefined, kubectl, ADMIN, { 'q.txt': quota });
    expect(await shell.exec("kubectl describe resourcequota -n tenant-academy | grep -o 'limits.cpu: [0-9m/]*'; echo rc=$?")).toMatchObject({ out: 'limits.cpu: 5250m/8\nlimits.cpu: 5250m/6\nrc=0\n' });
    expect((await shell.exec("grep -o '5250m/[0-9]' q.txt")).out).toBe('5250m/8\n5250m/6\n');
  });
  it('gives the exit code of grep, the last command of the pipeline, and reports an unknown option', async () => {
    const kubectl = async () => ({ code: 0, stdout: quota, stderr: '' });
    const shell = await shellOn(undefined, kubectl);
    expect((await shell.exec('kubectl get x | grep nothing-like-this; echo rc=$?')).out).toBe('rc=1\n');
    const bad = await shell.exec('kubectl get x | grep -z limits');
    expect(bad.exit).toBe(2);
    expect(bad.out).toMatch(/grep: invalid option -- 'z'/);
  });
});

describe('the terminal speaks the language of the page (r05-b ПРА-6/6, r05-c ПРА-6/4)', () => {
  it('translates its own explanations and keeps the program prefix and bash\'s own words', async () => {
    const kubectl = async () => ({ code: 0, stdout: 'a\n', stderr: '' });
    const shell = await shellOn(undefined, kubectl);
    setLang('ru');
    expect((await shell.exec('kubectl get x | cut -d, -f1')).out).toMatch(/^cut: после конвейера здесь работают только kubectl.*ничего не выполнено\n$/);
    expect((await shell.exec('frobnicate')).out).toBe('frobnicate: command not found (список команд — help)\n');
    // jq runs whole filters now and speaks as jq does (persona round 29.12.2026, p35 №9); its one message of the
    // terminal's own is the one for jq with nothing to read.
    expect((await shell.exec('jq .')).out).toBe('jq: нечего читать: передайте jq вывод команды через конвейер или назовите файл\n');
    setLang('en');
    expect((await shell.exec('jq .')).out).toBe('jq: nothing to read: pipe a command into jq or name a file\n');
    expect((await shell.exec('kubectl get x | cut -d, -f1')).out).toMatch(/^cut: only kubectl, .* work after a pipe here; nothing was run\n$/);
    expect((await shell.exec('frobnicate')).out).toBe('frobnicate: command not found (type help)\n');
    expect((await shell.exec('virtctl migrate x')).out).toMatch(/^virtctl migrate: only virtctl console, start, stop and restart work/);
  });
});

describe('clients read their input after a pipe (r05-b ПРА-4/5) and a topic typo (04-kafka-topic-typo.txt)', () => {
  async function kafkaPlatform() {
    const { kube } = memoryApi();
    const ns = 'tenant-academy';
    await kube.create(`/api/v1/namespaces/${ns}/services`, { metadata: { name: 'kafka-events-kafka-bootstrap' }, spec: { selector: { 'strimzi.io/cluster': 'kafka-events' } } });
    await kube.create(`/api/v1/namespaces/${ns}/pods`, { metadata: { name: 'kafka-events-broker-0', labels: { 'strimzi.io/cluster': 'kafka-events' } }, status: { conditions: [{ type: 'Ready', status: 'True' }] } });
    await kube.create(`/apis/kafka.strimzi.io/v1/namespaces/${ns}/kafkatopics`, { metadata: { name: 'kafka-events-orders', labels: { 'strimzi.io/cluster': 'kafka-events' } }, spec: { topicName: 'orders', partitions: 3, replicas: 3 }, status: { conditions: [{ type: 'Ready', status: 'True' }] } });
    await kube.create(`/apis/helm.toolkit.fluxcd.io/v2/namespaces/${ns}/helmreleases`, { metadata: { name: 'kafka-events' }, spec: { values: { kafka: { replicas: 3 } } } });
    return kube;
  }
  it('echo … | kafka-console-producer.sh sends the line with its key', async () => {
    await import('../src/engine/cozystack-kw/extensions');
    const { kafkaMessages } = await import('../src/engine/cozystack-kw/clients/kafka');
    const kube = await kafkaPlatform();
    const shell = await shellOn(kube, undefined, TENANT);
    const r = await shell.exec(`echo '1042:{"order":1042,"status":"created"}' | kafka-console-producer.sh --bootstrap-server kafka-events-kafka-bootstrap.tenant-academy:9092 --topic orders --property parse.key=true --property key.separator=:`);
    expect(r.exit).toBe(0);
    expect(r.out).toBe('Warning: --property is deprecated and will be removed in a future version. Use --reader-property instead.\n');
    expect(kafkaMessages.get('tenant-academy/kafka-events/orders')?.at(-1)).toMatchObject({ key: '1042', value: '{"order":1042,"status":"created"}' });
  });
  it('a producer with a topic typo makes the broker create the topic, which no KafkaTopic describes', async () => {
    await import('../src/engine/cozystack-kw/extensions');
    const { kafkaMessages } = await import('../src/engine/cozystack-kw/clients/kafka');
    const kube = await kafkaPlatform();
    const shell = await shellOn(kube, undefined, TENANT);
    const server = '--bootstrap-server kafka-events-kafka-bootstrap.tenant-academy:9092';
    const r = await shell.exec(`echo '1042:{"order":1042}' | kafka-console-producer.sh ${server} --topic order --property parse.key=true --property key.separator=:`);
    expect(r.exit).toBe(0);
    expect(r.out).toMatch(/WARN \[Producer clientId=console-producer\] The metadata response from the cluster reported a recoverable issue with correlation id 1 : \{order=UNKNOWN_TOPIC_OR_PARTITION\} \(org.apache.kafka.clients.NetworkClient\)\n$/);
    expect(kafkaMessages.get('tenant-academy/kafka-events/order')?.[0]).toMatchObject({ key: '1042', value: '{"order":1042}' });
    expect((await shell.exec(`kafka-topics.sh ${server} --list`)).out).toMatch(/^order\norders\n$/m);
    expect((await shell.exec(`kafka-topics.sh ${server} --describe --topic order`)).out).toMatch(/^Topic: order\tPartitionCount: 1\tReplicationFactor: 3\tConfigs: min.insync.replicas=2\n/);
    expect((await kube.get('/apis/kafka.strimzi.io/v1/namespaces/tenant-academy/kafkatopics')).items).toHaveLength(1);
  });
  it('a command that reads no input is still refused before the first command of the line runs', async () => {
    const calls: string[][] = [];
    const kubectl = async (args: string[]) => { calls.push(args); return { code: 0, stdout: 'x\n', stderr: '' }; };
    const shell = await shellOn(undefined, kubectl);
    const refused = await shell.exec('kubectl get x | python3 -c 1');
    expect(refused.exit).toBe(127);
    expect(calls).toHaveLength(0);
  });
});

describe('Redis ROLE (03-redis-role.txt)', () => {
  it('answers master with the replica, and slave with the primary, as redis-cli prints them', async () => {
    await import('../src/engine/cozystack-kw/extensions');
    const { kube } = memoryApi();
    const ns = 'tenant-academy';
    const sel = (role: string) => ({ 'app.kubernetes.io/name': 'redis-cache', 'app.kubernetes.io/component': 'redis', 'redisfailovers-role': role });
    await kube.create(`/api/v1/namespaces/${ns}/services`, { metadata: { name: 'rfrm-redis-cache' }, spec: { selector: { ...sel('master'), 'app.kubernetes.io/instance': 'redis-cache' } } });
    await kube.create(`/api/v1/namespaces/${ns}/services`, { metadata: { name: 'rfrs-redis-cache' }, spec: { selector: { ...sel('slave'), 'app.kubernetes.io/instance': 'redis-cache' } } });
    for (const [name, role, ip] of [['rfr-redis-cache-0', 'master', '10.244.6.155'], ['rfr-redis-cache-1', 'slave', '10.244.6.158']]) {
      await kube.create(`/api/v1/namespaces/${ns}/pods`, { metadata: { name, labels: { ...sel(role), 'app.kubernetes.io/instance': 'redis-cache' } }, status: { podIP: ip, conditions: [{ type: 'Ready', status: 'True' }] } });
    }
    const shell = await shellOn(kube, undefined, TENANT);
    const master = await shell.exec('redis-cli -h rfrm-redis-cache.tenant-academy ROLE');
    expect(master.out).toMatch(/^1\) "master"\n2\) \(integer\) (\d+)\n3\) 1\) 1\) "10\.244\.6\.158"\n      2\) "6379"\n      3\) "\1"\n$/);
    const replica = await shell.exec('redis-cli -h rfrs-redis-cache.tenant-academy ROLE');
    expect(replica.out).toMatch(/^1\) "slave"\n2\) "10\.244\.6\.155"\n3\) \(integer\) 6379\n4\) "connected"\n5\) \(integer\) \d+\n$/);
    expect((await shell.exec('redis-cli --raw -h rfrm-redis-cache.tenant-academy ROLE')).out).toMatch(/^master\n\d+\n10\.244\.6\.158\n6379\n\d+\n$/);
    expect((await shell.exec('redis-cli -h rfrm-redis-cache.tenant-academy INFO replication')).out).toMatch(/role:master\nconnected_slaves:1\nslave0:ip=10\.244\.6\.158,port=6379,state=online/);
  });
});

describe('the mariadb client (r05-a ПРА-6/2)', () => {
  it('names an unnamed column after its expression, splits statements and prints tables like the interactive client', async () => {
    const { executeSqlResults, mariadbTable, splitStatements, tabular } = await import('../src/engine/cozystack-kw/clients/sql');
    expect(splitStatements("SELECT @@hostname; CREATE TABLE t0 (id int); SELECT 'a;b'")).toEqual(['SELECT @@hostname', 'CREATE TABLE t0 (id int)', "SELECT 'a;b'"]);
    const key = 'mariadb/tenant-academy/mariadb-billing/invoices';
    expect(tabular(await executeSqlResults(key, 'SELECT 1; SELECT 2', 'mariadb', false, 'invoices'), 'mariadb')).toBe('1\n1\n2\n2\n');
    await executeSqlResults(key, "CREATE TABLE inv (id INT, number VARCHAR(16)); INSERT INTO inv VALUES (7, 'A-7');", 'mariadb', false, 'invoices');
    const [rows] = await executeSqlResults(key, 'SELECT id, number, COUNT(*) FROM inv GROUP BY id, number', 'mariadb', false, 'invoices');
    expect(mariadbTable(rows)).toBe('+------+--------+----------+\n| id   | number | COUNT(*) |\n+------+--------+----------+\n|    7 | A-7    |        1 |\n+------+--------+----------+\n1 row in set (0.001 sec)\n\n');
    expect(mariadbTable((await executeSqlResults(key, 'SELECT 1', 'mariadb', false, 'invoices'))[0])).toBe('+---+\n| 1 |\n+---+\n| 1 |\n+---+\n1 row in set (0.001 sec)\n\n');
    const [count] = await executeSqlResults(key, 'SELECT COUNT(*) FROM inv', 'mariadb', false, 'invoices');
    expect(count.columns[0].name).toBe('COUNT(*)');
    expect(mariadbTable({ columns: [], rows: [], affected: 1 })).toBe('Query OK, 1 row affected (0.001 sec)\n\n');
    expect(mariadbTable({ columns: [{ name: 'id', numeric: true }], rows: [] })).toBe('Empty set (0.001 sec)\n\n');
  });
});

describe('kubectl logs -l in a tenant cluster (r05-c ПРА-6/2)', () => {
  it('prints the logs of every pod the selector picks, with --tail and --prefix', async () => {
    const { tenantKubectl } = await import('../src/engine/cozystack-kw/tenantk8s/commands');
    const { appendLog } = await import('../src/engine/cozystack-kw/obs/logs');
    const { kube } = memoryApi();
    for (const name of ['web-a', 'web-b']) {
      await kube.create('/api/v1/namespaces/default/pods', { metadata: { name, labels: { app: 'web' } }, spec: { containers: [{ name: 'nginx', image: 'nginx' }] } });
      appendLog('tenant-academy/kubernetes-front/default', name, 'nginx', `${name} line 1`);
      appendLog('tenant-academy/kubernetes-front/default', name, 'nginx', `${name} line 2`);
    }
    const runtime = { client: kube, kubectl: async () => ({ code: 1, stdout: '', stderr: 'unexpected\n' }) } as never;
    const r = await tenantKubectl(runtime, 'tenant-academy/kubernetes-front', ['logs', '-l', 'app=web', '--tail=1']);
    expect(r).toEqual({ code: 0, stdout: 'web-a line 2\nweb-b line 2\n', stderr: '' });
    const prefixed = await tenantKubectl(runtime, 'tenant-academy/kubernetes-front', ['logs', '--selector=app=web', '--prefix']);
    expect(prefixed.stdout).toBe('[pod/web-a/nginx] web-a line 1\n[pod/web-a/nginx] web-a line 2\n[pod/web-b/nginx] web-b line 1\n[pod/web-b/nginx] web-b line 2\n');
    expect((await tenantKubectl(runtime, 'tenant-academy/kubernetes-front', ['logs', '-l', 'app=api'])).stderr).toBe('No resources found in default namespace.\n');
  });
});

describe('deleting a node group whose install failed (r05-c ПРА-6/1)', () => {
  it('uninstalls the release without rendering the chart again, so the finalizer goes', async () => {
    const { startHelmEmulator } = await import('../src/engine/cozystack-kw/helm');
    let event!: (type: 'ADDED' | 'MODIFIED' | 'DELETED', obj: Obj) => void;
    let hr: Obj = { metadata: { name: 'kubernetes-nodes-workers', namespace: 'tenant-academy', generation: 1, finalizers: ['finalizers.fluxcd.io'] }, spec: { chartRef: { name: 'cozystack-kubernetes-nodes-application-default-kubernetes-nodes' } } };
    const kube = {
      informer: (path: string, cb: typeof event) => { if (path.includes('helmreleases')) event = cb; return () => {}; },
      getOr: async () => structuredClone(hr),
      get: async () => ({ items: [] }),
      merge: async (_p: string, patch: Obj) => {
        if (patch.metadata) hr = { ...hr, metadata: { ...hr.metadata, ...patch.metadata } };
        if (patch.status) hr = { ...hr, status: { ...hr.status, ...patch.status } };
        return hr;
      },
      del: async () => {},
      create: async () => ({}),
    } as unknown as Kube;
    // The chart refuses the pool's name while rendering, as kubernetes-nodes _helpers.tpl does with `fail`.
    const chart = { prefix: 'kubernetes-nodes-', get manifest(): string { throw new Error('kubernetes-nodes: release name "kubernetes-nodes-workers" must start with "kubernetes-nodes-front-"'); } };
    const bundle = { charts: { 'kubernetes-nodes': chart }, tokens: { name: 'qqrelqq', namespace: 'qqnsqq', replicas: '97531', size: '97531Mi' } } as never;
    const emulator = startHelmEmulator(kube, async () => ({ code: 0, stdout: '', stderr: '' }), bundle, '1.8.0');
    try {
      event('ADDED', structuredClone(hr));
      await expect.poll(() => hr.status?.conditions?.find((c: Obj) => c.type === 'Ready')?.reason).toBe('InstallFailed');
      hr.metadata.deletionTimestamp = new Date().toISOString();
      event('MODIFIED', structuredClone(hr));
      await expect.poll(() => hr.metadata.finalizers).toEqual([]);
    } finally { emulator.stop(); }
  });
});

describe('tenant node leases while the tab is busy (r05-c ПРА-6/3)', () => {
  it('are renewed every 5 s apart from the tenant-cluster tick, which may hang', async () => {
    vi.useFakeTimers();
    const { leaseHolders, startNodeLeases } = await import('../src/engine/cozystack-kw/tenantk8s/kubelet');
    const { TENANT_CONTROLLER_MANAGER_ARGS } = await import('../src/engine/cozystack-kw/tenantk8s/kcm-args');
    const renewals: string[] = [];
    const client = {
      getOr: async () => ({ spec: {} }),
      merge: async (path: string, patch: Obj) => { renewals.push(`${path.split('/').at(-1)} ${patch.spec.renewTime}`); return {}; },
      ensure: async () => ({}),
    } as unknown as Kube;
    leaseHolders.set('tenant-academy/kubernetes-front', new Set(['front-md0-abcde-fghij', 'front-md0-abcde-klmno']));
    const stop = startNodeLeases(() => [{ key: 'tenant-academy/kubernetes-front', client }]);
    try {
      // Thirty seconds without the tick that reconciles the machines: the leases are still renewed.
      for (let i = 0; i < 6; i++) await vi.advanceTimersByTimeAsync(5_000);
      expect(renewals.filter((r) => r.startsWith('front-md0-abcde-fghij ')).length).toBeGreaterThanOrEqual(5);
      expect(renewals.filter((r) => r.startsWith('front-md0-abcde-klmno ')).length).toBeGreaterThanOrEqual(5);
      expect(renewals[0]).toMatch(/ \d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{6}Z$/);
    } finally { stop(); leaseHolders.clear(); }
    // A missed heartbeat no longer marks a node NotReady within the default 50 s grace.
    expect(TENANT_CONTROLLER_MANAGER_ARGS).toContain('--node-monitor-grace-period=5m');
  });
});

describe('a BackupJob with a missing class (01-backupjob-wrong-class.txt)', () => {
  it('gets Ready=False BackupClassNotFound and no phase, as the v1.8.0 controller writes it', async () => {
    const { startBackups } = await import('../src/engine/cozystack-kw/state/backups');
    const { kube } = memoryApi();
    const JOBS = '/apis/backups.cozystack.io/v1alpha1/namespaces/tenant-academy/backupjobs';
    await kube.create(JOBS, { apiVersion: 'backups.cozystack.io/v1alpha1', kind: 'BackupJob', metadata: { name: 'orders-adhoc' }, spec: { applicationRef: { apiGroup: 'apps.cozystack.io', kind: 'Postgres', name: 'orders' }, backupClassName: 'default' } });
    const emulator = startBackups({ client: kube, kubectl: async () => ({ code: 0, stdout: '', stderr: '' }), log: () => {}, stepMs: 3_600_000 }) as ReturnType<typeof startBackups> & { tick(): Promise<void> };
    try {
      let job: Obj | undefined;
      for (let i = 0; i < 50 && !job?.status?.conditions; i++) { await emulator.tick(); job = await kube.get(`${JOBS}/orders-adhoc`); if (!job?.status?.conditions) await new Promise((r) => setTimeout(r, 20)); }
      expect(job!.status.phase).toBeUndefined();
      expect(job!.status.conditions).toEqual([{ type: 'Ready', status: 'False', reason: 'BackupClassNotFound', message: 'BackupClass "default" not found; the platform may still be bootstrapping', lastTransitionTime: expect.any(String) }]);
      const first = job!.status.conditions[0].lastTransitionTime;
      await emulator.tick();
      expect((await kube.get(`${JOBS}/orders-adhoc`)).status.conditions[0].lastTransitionTime).toBe(first);
      expect((await kube.get('/api/v1/namespaces/tenant-academy/events')).items).toHaveLength(0);
    } finally { emulator.stop(); }
  });
});

describe('the credentials of a bucket ordered into a ready store (02-bucket-credentials.txt)', () => {
  it('the <bucket>-system install waits for the BucketAccess Secrets for a while, then installs without them', async () => {
    vi.useFakeTimers();
    const { startHelmEmulator, BUCKET_INSTALL_LATENCY_MS } = await import('../src/engine/cozystack-kw/helm');
    const run = async (secretAfterMs: number | undefined) => {
      let event!: (type: 'ADDED' | 'MODIFIED' | 'DELETED', obj: Obj) => void;
      let hr: Obj = { metadata: { name: 'bucket-exports-system', namespace: 'tenant-academy', generation: 1, finalizers: ['finalizers.fluxcd.io'] }, spec: { chartRef: { name: 'cozystack-bucket-application-default-bucket-system' }, values: { bucketName: 'bucket-exports', users: { uploader: {} } } } };
      const start = Date.now();
      let renderedWithSecretAt: number | undefined;
      const kube = {
        informer: (path: string, cb: typeof event) => { if (path.includes('helmreleases')) event = cb; return () => {}; },
        getOr: async (path: string) => {
          if (path.endsWith('/secrets/bucket-exports-uploader')) return secretAfterMs !== undefined && Date.now() - start >= secretAfterMs ? { metadata: { name: 'bucket-exports-uploader' } } : undefined;
          return structuredClone(hr);
        },
        get: async () => ({ items: [] }),
        merge: async (_p: string, patch: Obj) => { if (patch.status) hr = { ...hr, status: { ...hr.status, ...patch.status } }; if (patch.metadata) hr = { ...hr, metadata: { ...hr.metadata, ...patch.metadata } }; return hr; },
        del: async () => {},
        create: async () => ({}),
      } as unknown as Kube;
      const chart = { prefix: 'bucket-', get manifest(): string { renderedWithSecretAt ??= Date.now() - start; return 'apiVersion: v1\nkind: ConfigMap\nmetadata:\n  name: child\n'; } };
      const bundle = { charts: { 'bucket-system': chart }, tokens: { name: 'qqrelqq', namespace: 'qqnsqq', replicas: '97531', size: '97531Mi' } } as never;
      const emulator = startHelmEmulator(kube, async () => ({ code: 0, stdout: '', stderr: '' }), bundle, '1.8.0');
      try {
        event('ADDED', structuredClone(hr));
        await vi.advanceTimersByTimeAsync(BUCKET_INSTALL_LATENCY_MS + 5_000);
        return renderedWithSecretAt;
      } finally { emulator.stop(); }
    };
    // A ready store: the COSI Secret comes 3 s after the order, and the release renders after it.
    const ready = await run(3_000);
    expect(ready).toBeGreaterThanOrEqual(3_000);
    expect(ready).toBeLessThan(6_000);
    // No store yet: the release renders without the Secret once the wait is over (the chart then skips the credentials).
    const missing = await run(undefined);
    expect(missing).toBeGreaterThanOrEqual(BUCKET_INSTALL_LATENCY_MS);
  });
});

describe('kubectl delete waits until the object is gone (r05-a ПРА-6/1)', () => {
  it('returns once the deleted Postgres no longer exists, and --wait=false returns at once', async () => {
    let gets = 0;
    const calls: string[][] = [];
    const kubectl = async (args: string[]) => {
      calls.push(args);
      if (args[0] === 'delete') return { code: 0, stdout: 'postgres.apps.cozystack.io "reports" deleted from tenant-academy namespace\n', stderr: '' };
      if (args[0] === 'get') return { code: 0, stdout: ++gets < 3 ? 'postgres.apps.cozystack.io/reports\n' : '', stderr: '' };
      return { code: 0, stdout: '', stderr: '' };
    };
    const shell = await shellOn(undefined, kubectl);
    const t0 = Date.now();
    const r = await shell.exec('kubectl delete postgreses.apps.cozystack.io -n tenant-academy reports');
    expect(r).toMatchObject({ exit: 0, out: 'postgres.apps.cozystack.io "reports" deleted from tenant-academy namespace\n' });
    expect(gets).toBe(3);
    expect(Date.now() - t0).toBeGreaterThanOrEqual(1_900);
    expect(calls[0]).toContain('--wait=false');
    expect(calls[1]).toEqual(['get', 'postgres.apps.cozystack.io', 'reports', '-n', 'tenant-academy', '--ignore-not-found', '-o', 'name']);
    gets = -1_000;
    const noWait = await shell.exec('kubectl delete postgreses.apps.cozystack.io -n tenant-academy reports --wait=false');
    expect(noWait.exit).toBe(0);
    expect(gets).toBe(-1_000);
  }, 10_000);
});
