// The CloudNativePG module of the cloud lab (engine/cloudlab/cnpg). The unit
// part always runs: WAL recording and point-in-time replay on PGlite, the
// MinIO adapter, cron and connection strings. The end-to-end part boots the
// real Kubernetes (kube.wasm) under Node with three virtual nodes and runs
// the whole story: a Cluster from a plain manifest, failover when the
// primary's node loses power, a backup, deletion and recovery to a time. It
// needs kube.wasm and wasm_exec.js in one directory:
//
//   CLOUDLAB_KW=/k npx vitest run tests/cloudlab-cnpg.test.ts

import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { afterAll, describe, expect, it } from 'vitest';
import { Database } from '../src/engine/cloudlab/cnpg/db';
import { cronMatches } from '../src/engine/cloudlab/cnpg/cron';
import { parseConnInfo } from '../src/engine/cloudlab/cnpg/connect';
import { MINIO, objectStore, listObjects, putObject, getObject, type Target } from '../src/engine/cloudlab/cnpg/objectstore';
import { parseTargetTime } from '../src/engine/cloudlab/cnpg/operator';
import type { CmdIO, Command, Lab, ServiceHandler } from '../src/engine/cloudlab/types';
import type { Kube, Obj } from '../src/engine/cozystack-kw/client';
import type { NodeSim } from '../src/engine/cozystack-kw/nodes';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('cloudlab cnpg: database, WAL and point-in-time replay', () => {
  it('restores exactly the rows written before the target time, with their original now()', async () => {
    let clock = Date.parse('2026-12-10T12:00:00Z');
    const db = await Database.initdb(() => clock);
    db.archiving = true;
    await db.exec('CREATE TABLE orders (id serial PRIMARY KEY, item text, created_at timestamptz DEFAULT now());');
    await db.query('INSERT INTO orders (item) VALUES ($1)', ['pizza']);
    const base = await db.baseBackup();
    clock += 60_000;
    await db.query('INSERT INTO orders (item) VALUES ($1)', ['ramen']);
    await db.exec("INSERT INTO orders (item) VALUES ('tacos');");
    await db.exec('SELECT count(*) FROM orders;');
    const target = clock + 30_000;
    clock += 60_000;
    await db.exec("INSERT INTO orders (item) VALUES ('sushi'); DELETE FROM orders WHERE item = 'pizza';");
    const wal = db.pending.splice(0);
    expect(wal.map((r) => r.sql)).not.toContain('SELECT count(*) FROM orders;');
    expect(await db.count('orders')).toBe(3);
    await db.close();

    const restored = await Database.restore(base.data, base.lsn, () => clock);
    await restored.replay(wal.filter((r) => r.t <= target));
    const [r] = await restored.exec('SELECT id, item, created_at FROM orders ORDER BY id;');
    expect(r.rows.map((x) => x.item)).toEqual(['pizza', 'ramen', 'tacos']);
    expect((r.rows[1].created_at as Date).toISOString()).toBe('2026-12-10T12:01:00.000Z');
    expect(await restored.count('missing')).toBeNull();
    await restored.close();
  }, 60_000);

  it('rejects writes in a read-only transaction, as a standby does', async () => {
    const db = await Database.initdb(() => Date.now());
    await db.exec('CREATE TABLE t (x int);');
    await expect(db.exec('INSERT INTO t VALUES (1);', { readOnlyTx: true })).rejects.toThrow(/read-only transaction/);
    await db.close();
  }, 60_000);
});

describe('cloudlab cnpg: object storage, cron, connection strings', () => {
  it('stores, lists and returns objects through the S3 API with the MinIO key', async () => {
    const os = objectStore();
    const lab = { fetch: (url: string, init?: RequestInit) => os.handle(new Request(url, init)) } as unknown as Lab;
    const t: Target = { endpoint: 'http://minio.backup.svc:9000', bucket: MINIO.bucket, prefix: 'pg/pg/', accessKeyId: MINIO.accessKeyId };
    await putObject(lab, t, 'wals/0000000100000000/000000010000000000000001', 'a\n');
    await putObject(lab, t, 'base/20261210T120000/backup.info', '{}');
    expect(await listObjects(lab, t, 'wals/')).toEqual(['wals/0000000100000000/000000010000000000000001']);
    expect(await (await getObject(lab, t, 'base/20261210T120000/backup.info')).text()).toBe('{}');
    await expect(putObject(lab, { ...t, accessKeyId: 'NOPE' }, 'x', 'y')).rejects.toThrow(/InvalidAccessKeyId/);
    await expect(listObjects(lab, { ...t, bucket: 'other' }, '')).rejects.toThrow(/NoSuchBucket/);
  });

  it('matches six-field schedules', () => {
    expect(cronMatches('0 0 0 * * *', new Date('2026-12-10T00:00:00Z'))).toBe(true);
    expect(cronMatches('0 0 0 * * *', new Date('2026-12-10T00:00:01Z'))).toBe(false);
    expect(cronMatches('*/30 * * * * *', new Date('2026-12-10T10:11:30Z'))).toBe(true);
    expect(cronMatches('0 */5 * * * *', new Date('2026-12-10T10:10:00Z'))).toBe(true);
  });

  it('parses connection strings and target times', () => {
    expect(parseConnInfo('postgresql://app:s3cr%40t@pg-rw.default:5432/app')).toEqual({ host: 'pg-rw.default', port: 5432, user: 'app', password: 's3cr@t', dbname: 'app' });
    expect(parseConnInfo("host=pg-rw user=app dbname=app password='x y'")).toMatchObject({ host: 'pg-rw', user: 'app', password: 'x y' });
    expect(parseTargetTime('2026-12-10 12:00:00.000000+00')).toBe(Date.parse('2026-12-10T12:00:00Z'));
    expect(parseTargetTime('2026-12-10T12:00:00Z')).toBe(Date.parse('2026-12-10T12:00:00Z'));
    expect(parseTargetTime('2026-12-10 14:00:00+02:00')).toBe(Date.parse('2026-12-10T12:00:00Z'));
  });
});

const DIR = process.env.CLOUDLAB_KW ?? '';
const enabled = !!DIR && ['kube.wasm', 'wasm_exec.js'].every((f) => existsSync(`${DIR}/${f}`));

describe.skipIf(!enabled)('cloudlab cnpg: end to end on kube.wasm', () => {
  const t0 = performance.now();
  const ms = () => Math.round(performance.now() - t0);
  const log: string[] = [];
  const timings: Record<string, number> = {};
  let kubectl: (args: string[], stdin?: string) => Promise<{ stdout: string; stderr: string; code: number }>;
  let lab: Lab;
  let nodes: NodeSim;
  const commands = new Map<string, Command>();
  const facts = new Map<string, () => Promise<Record<string, unknown>>>();
  const services = new Map<string, ServiceHandler>();
  afterAll(async () => {
    (await import('../src/engine/cloudlab/cnpg/module')).cnpgOperator()?.stop();
    nodes?.stop();
    console.log('TIMINGS', JSON.stringify(timings));
    console.log('LOG\n' + log.join('\n'));
  });

  const run = async (line: string[], stdin?: string) => {
    let out = '';
    let err = '';
    const io: CmdIO = { out: (s) => { out += s; }, err: (s) => { err += s; }, stdin, signal: new AbortController().signal, cols: 120, rows: 40 };
    const code = await commands.get(line[0])!(line.slice(1), io, lab);
    return { code, out, err };
  };
  const until = async <T>(what: string, fn: () => Promise<T | undefined | false | null>, timeout = 180_000): Promise<T> => {
    const end = Date.now() + timeout;
    for (;;) {
      const v = await fn();
      if (v) return v;
      if (Date.now() > end) throw new Error(`timed out: ${what}`);
      await sleep(250);
    }
  };
  const cluster = async (name: string) => (await lab.kube.getOr(`/apis/postgresql.cnpg.io/v1/namespaces/default/clusters/${name}`)) as Obj | undefined;
  const healthy = (name: string) => until(`${name} healthy`, async () => {
    const c = await cluster(name);
    return c?.status?.phase === 'Cluster in healthy state' && c;
  }, 240_000);
  const sql = async (q: string) => {
    const uri = atob((await lab.kube.get('/api/v1/namespaces/default/secrets/pg-app')).data.uri);
    return run(['psql', uri, '-t', '-c', q]);
  };

  it('boots kube.wasm, three nodes and the module', async () => {
    vm.runInThisContext(readFileSync(`${DIR}/wasm_exec.js`, 'utf8'));
    const { loadKubeWasm } = await import('../src/engine/kube-wasm/loader');
    const { guarded } = await import('../src/engine/cozystack-kw/gowasm');
    const { httpRequest } = await import('../src/engine/cozystack-kw/http');
    const { Kube } = await import('../src/engine/cozystack-kw/client');
    const { startNodes } = await import('../src/engine/cozystack-kw/nodes');
    const loaded = await loadKubeWasm({ wasmUrl: '', wasmExecUrl: '', wasmModule: await WebAssembly.compile(readFileSync(`${DIR}/kube.wasm`)), onOutput: (fd, text) => { if (fd === 2 && /^[EF]\d{4}|panic/.test(text)) log.push(`${ms()} ${text.trim()}`); } });
    const kw = loaded.api;
    await kw.start({});
    await kw.ready();
    kubectl = (args, stdin) => kw.kubectl(args, stdin);
    const dial = (onData: (b: Uint8Array) => void, onClose: (e?: string) => void) => guarded(kw.connect('127.0.0.1:8080', (b) => queueMicrotask(() => onData(b)), (e) => queueMicrotask(() => onClose(e))));
    const kube: Kube = new Kube((path, init) => httpRequest(dial, path, init ?? {}));
    nodes = await startNodes(kube, (l) => log.push(`${ms()} ${l}`));
    lab = {
      kube, nodes,
      log: (s) => log.push(`${ms()} ${s}`),
      command: (n, fn) => { commands.set(n, fn); },
      facts: (n, fn) => { facts.set(n, fn); },
      serve: (m, fn) => {
        const k = `${m.service}.${m.namespace}`;
        services.set(k, fn);
        return () => { if (services.get(k) === fn) services.delete(k); };
      },
      fetch: async (url, init) => {
        const u = new URL(url);
        const [svc, ns] = u.hostname.split('.');
        const fn = services.get(`${svc}.${ns ?? 'default'}`);
        if (!fn) throw new TypeError(`fetch failed: could not resolve host ${u.hostname}`);
        return fn(new Request(url, init));
      },
      apiService: async () => {},
      clock: () => Date.now(),
    };
    const { cnpgModule } = await import('../src/engine/cloudlab/cnpg/module');
    await cnpgModule({ stepMs: 300, archiveMs: 2000 }).start(lab);
    expect((await kubectl(['get', 'crd', 'clusters.postgresql.cnpg.io', '-o', 'name'])).stdout.trim()).toBe('customresourcedefinition.apiextensions.k8s.io/clusters.postgresql.cnpg.io');
    expect(commands.has('psql') && commands.has('cnpg') && commands.has('kubectl-cnpg')).toBe(true);
    timings.booted = ms();
  }, 300_000);

  it('turns a plain Cluster manifest into three instances on three nodes', async () => {
    const r = await kubectl(['apply', '-f', '-'], 'apiVersion: postgresql.cnpg.io/v1\nkind: Cluster\nmetadata:\n  name: pg\n  namespace: default\nspec:\n  instances: 3\n  storage:\n    size: 1Gi\n');
    expect(r.code, r.stderr).toBe(0);
    const t = performance.now();
    await healthy('pg');
    timings['cluster healthy'] = Math.round(performance.now() - t);
    const pods = await kubectl(['get', 'pods', '-l', 'cnpg.io/cluster=pg,cnpg.io/podRole=instance', '-o', 'jsonpath={range .items[*]}{.metadata.name}@{.spec.nodeName} {end}']);
    const placed = pods.stdout.trim().split(' ').sort();
    expect(placed.map((p) => p.split('@')[0])).toEqual(['pg-1', 'pg-2', 'pg-3']);
    expect(new Set(placed.map((p) => p.split('@')[1])).size).toBe(3);
    const svcs = await kubectl(['get', 'svc', '-o', 'jsonpath={.items[*].metadata.name}']);
    expect(svcs.stdout.split(' ')).toEqual(expect.arrayContaining(['pg-rw', 'pg-ro', 'pg-r']));
    const pvc = await kubectl(['get', 'pvc', '-o', 'jsonpath={.items[*].status.phase}']);
    expect(pvc.stdout.trim()).toBe('Bound Bound Bound');
    const sec = (await lab.kube.get('/api/v1/namespaces/default/secrets/pg-app')).data;
    expect(atob(sec.username)).toBe('app');
    expect(atob(sec.uri)).toMatch(/^postgresql:\/\/app:\w+@pg-rw\.default:5432\/app$/);
    const get = await kubectl(['get', 'clusters.postgresql.cnpg.io', 'pg']);
    expect(get.stdout).toMatch(/pg\s+\S+\s+3\s+3\s+Cluster in healthy state\s+pg-1/);
    const status = await run(['cnpg', 'status', 'pg']);
    expect(status.out).toContain('Primary instance:');
    expect(status.out).toMatch(/pg-2\s+\S+\s+Standby \(async\)\s+OK/);

    expect((await sql('CREATE TABLE orders (id serial PRIMARY KEY, item text, created_at timestamptz DEFAULT now());')).code).toBe(0);
    expect((await sql("INSERT INTO orders (item) VALUES ('pizza'), ('ramen');")).out).toBe('INSERT 0 2\n');
    const f = await facts.get('cnpg')!();
    const c = (f.clusters as Obj[])[0];
    expect(c).toMatchObject({ name: 'pg', phase: 'Cluster in healthy state', instances: 3, readyInstances: 3, primary: 'pg-1', orders: 2 });
    expect(c.nodes).toHaveLength(3);
  }, 300_000);

  it('fails over when the primary node loses power, and -rw keeps working', async () => {
    const primaryNode = (await kubectl(['get', 'pod', 'pg-1', '-o', 'jsonpath={.spec.nodeName}'])).stdout.trim();
    const t = performance.now();
    nodes.fail(primaryNode);
    const down = await sql("INSERT INTO orders (item) VALUES ('lost');");
    expect(down.code).toBe(2);
    expect(down.err).toMatch(/Connection (timed out|refused)/);
    const primary = await until('new primary', async () => {
      const c = await cluster('pg');
      return c?.status?.currentPrimary && c.status.currentPrimary !== 'pg-1' && c.status.currentPrimary;
    }, 150_000);
    timings['failover after power off'] = Math.round(performance.now() - t);
    expect(timings['failover after power off']).toBeGreaterThan(25_000);
    const ep = await until('-rw endpoint moved', async () => {
      const e = await kubectl(['get', 'endpoints', 'pg-rw', '-o', 'jsonpath={.subsets[*].addresses[*].targetRef.name}']);
      return e.stdout.trim() === primary && e.stdout;
    }, 30_000);
    expect(ep.trim()).toBe(primary);
    expect((await sql("INSERT INTO orders (item) VALUES ('tacos');")).out).toBe('INSERT 0 1\n');
    const { pgQuery } = await import('../src/engine/cloudlab/cnpg/module');
    const uri = atob((await lab.kube.get('/api/v1/namespaces/default/secrets/pg-app')).data.uri);
    const q = await pgQuery(lab, uri, 'SELECT count(*)::int AS n FROM orders');
    expect(q.rows[0].n).toBe(3);
    const ev = await kubectl(['get', 'events', '--field-selector', 'reason=FailingOver', '-o', 'jsonpath={.items[*].message}']);
    expect(ev.stdout).toContain(`initiating a failover to ${primary}`);
    await nodes.recover(primaryNode);
    await healthy('pg');
  }, 300_000);

  it('backs up to MinIO, loses everything with the cluster, and recovers to a point in time', async () => {
    await kubectl(['create', 'secret', 'generic', 'backup-creds', `--from-literal=ACCESS_KEY_ID=${MINIO.accessKeyId}`, `--from-literal=ACCESS_SECRET_KEY=${MINIO.secretAccessKey}`]);
    const barman = { destinationPath: 's3://backups/pg', endpointURL: 'http://minio.backup.svc:9000', s3Credentials: { accessKeyId: { name: 'backup-creds', key: 'ACCESS_KEY_ID' }, secretAccessKey: { name: 'backup-creds', key: 'ACCESS_SECRET_KEY' } } };
    await lab.kube.merge('/apis/postgresql.cnpg.io/v1/namespaces/default/clusters/pg', { spec: { backup: { barmanObjectStore: barman } } });
    await until('archiving', async () => ((await cluster('pg'))?.status?.conditions ?? []).some((c: Obj) => c.type === 'ContinuousArchiving' && c.status === 'True'), 30_000);
    const b = await run(['cnpg', 'backup', 'pg']);
    expect(b.out).toMatch(/^backup\/pg-\d{14} created\n$/);
    const name = b.out.split(/[/ ]/)[1];
    await until('backup completed', async () => (await lab.kube.get(`/apis/postgresql.cnpg.io/v1/namespaces/default/backups/${name}`)).status?.phase === 'completed', 60_000);
    expect((await kubectl(['get', 'backups.postgresql.cnpg.io', name])).stdout).toMatch(/completed/);
    expect((await sql("INSERT INTO orders (item) VALUES ('after-backup-1'), ('after-backup-2');")).code).toBe(0);
    await sleep(1100);
    const target = new Date().toISOString();
    await sleep(1100);
    expect((await sql("INSERT INTO orders (item) VALUES ('after-target');")).code).toBe(0);
    await sleep(3000);
    const before = (await sql('SELECT item FROM orders ORDER BY id;')).out;
    expect(before).toContain('after-target');
    const bucket = await run(['mc', 'ls', '-r', 'minio/backups/pg/']);
    expect(bucket.out).toContain('data.tar.gz');
    expect(bucket.out).toMatch(/wals\/0000000\d0000000\d\/0000000\d/);

    await kubectl(['delete', 'clusters.postgresql.cnpg.io', 'pg', '--wait=true']);
    await until('pods gone', async () => (await kubectl(['get', 'pods', '-l', 'cnpg.io/cluster=pg', '-o', 'name'])).stdout.trim() === '' || undefined, 120_000);
    const gone = await run(['psql', '-h', 'pg-rw', '-U', 'app', 'app', '-c', 'SELECT 1;']);
    expect(gone.code).toBe(2);

    const restore = `apiVersion: postgresql.cnpg.io/v1
kind: Cluster
metadata:
  name: pg
  namespace: default
spec:
  instances: 3
  storage:
    size: 1Gi
  bootstrap:
    recovery:
      source: pg
      recoveryTarget:
        targetTime: "${target}"
  externalClusters:
  - name: pg
    barmanObjectStore:
      destinationPath: s3://backups/pg
      endpointURL: http://minio.backup.svc:9000
      s3Credentials:
        accessKeyId: {name: backup-creds, key: ACCESS_KEY_ID}
        secretAccessKey: {name: backup-creds, key: ACCESS_SECRET_KEY}
`;
    const t = performance.now();
    expect((await kubectl(['apply', '-f', '-'], restore)).code).toBe(0);
    await healthy('pg');
    timings['recovery healthy'] = Math.round(performance.now() - t);
    const after = await sql('SELECT item FROM orders ORDER BY id;');
    expect(after.out.trim().split('\n').map((s) => s.trim())).toEqual(['pizza', 'ramen', 'tacos', 'after-backup-1', 'after-backup-2']);
    const f = await facts.get('cnpg')!();
    expect((f.clusters as Obj[])[0]).toMatchObject({ name: 'pg', orders: 5, recoveredFrom: 'pg' });
    const job = await kubectl(['get', 'job', 'pg-1-full-recovery', '-o', 'name']);
    expect(job.stdout.trim()).toBe('job.batch/pg-1-full-recovery');
  }, 600_000);
});
