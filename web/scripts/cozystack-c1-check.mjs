#!/usr/bin/env node
// C1 Chromium smoke: real in-tab Helm/APIs, one catalog order per kind, clients.
// Run only in the work pod: node scripts/cozystack-c1-check.mjs http://127.0.0.1:5181/
import { chromium } from '@playwright/test';
const base = process.argv[2] ?? 'http://127.0.0.1:5181/';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
page.on('pageerror', (error) => console.error('PAGE', String(error)));
try {
  await page.goto(`${base}#/lesson/cozystack-fundamentals.lab-first-look`);
  await page.locator('.ckl-card button.btn.primary').click({ timeout: 60_000 });
  await page.waitForFunction(() => !!globalThis.__cozystackTab, null, { timeout: 240_000 });
  const result = await page.evaluate(async () => {
    const tab = globalThis.__cozystackTab;
    const { CozyShell } = await import('/src/engine/cozystack-kw/shell.ts');
    const { splitArgs } = await import('/src/engine/kube-wasm/loader.ts');
    const { IDENTITIES } = await import('/src/engine/cozystack-kw/platform.ts');
    const files = {}, shell = new CozyShell(tab, () => IDENTITIES[0], splitArgs, { files: () => files });
    const transcript = [];
    const run = async (line) => { const r = await shell.exec(line); transcript.push({ line: line.replace(/(-p|--password |--secret-key )\S+/g, '$1<redacted>'), code: r.exit, output: r.out }); if (r.exit) throw new Error(`${line.split(' ')[0]} failed: ${JSON.stringify(r)}`); return r; };
    const ns = 'tenant-root';
    const secret = async (name, key) => atob((await tab.client.get(`/api/v1/namespaces/${ns}/secrets/${name}`)).data[key]);
    const wait = async (fn, what) => { const end = Date.now() + 120_000; while (!await fn()) { if (Date.now() > end) throw new Error(`Timed out: ${what}`); await new Promise((r) => setTimeout(r, 500)); } };
    const order = async (kind, name, spec, expected) => {
      files['app.json'] = JSON.stringify({ apiVersion: 'apps.cozystack.io/v1alpha1', kind, metadata: { name, namespace: ns }, spec });
      await run('kubectl apply -f app.json');
      const release = `${kind.toLowerCase()}-${name}`;
      try { await run(`kubectl wait helmrelease/${release} -n ${ns} --for=condition=Ready --timeout=120s`); }
      catch (e) {
        // What the release and its namespace said when the wait gave up.
        const k = async (a) => { const r = await tab.kubectl(a); return r.stdout + r.stderr; };
        throw new Error(`${e.message}\n${await k(['get', 'hr', release, '-n', ns, '-o', 'jsonpath={range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{"\\n"}{end}'])}\n${await k(['get', 'events', '-n', ns, '--sort-by=.lastTimestamp'])}`.slice(0, 6000));
      }
      if (expected) await wait(async () => ((await tab.client.get(`/api/v1/namespaces/${ns}/pods`)).items ?? []).filter((p) => (p.metadata.labels?.['app.kubernetes.io/instance'] === release || p.metadata.labels?.['app.kubernetes.io/name'] === release) && p.status?.phase === 'Running').length >= expected, release);
      return release;
    };
    await order('MariaDB', 'browser', { replicas: 1, size: '1Gi', users: { writer: { maxUserConnections: 100 } }, databases: { orders: { roles: { admin: ['writer'] } } } }, 1);
    await run(`mysql -h mariadb-browser.${ns} -u writer -p${await secret('mariadb-browser-credentials', 'writer')} -D orders -e 'CREATE TABLE orders (id INT); INSERT INTO orders VALUES (1); SELECT count(*) FROM orders;'`);
    await order('ClickHouse', 'browser', { replicas: 1, shards: 1, size: '1Gi', users: { analyst: {} }, clickhouseKeeper: { enabled: false } }, 1);
    await run(`clickhouse-client --host chendpoint-clickhouse-browser.${ns} --user analyst --password ${await secret('clickhouse-browser-credentials', 'analyst')} --query 'SELECT 1;'`);
    await order('Redis', 'browser', { replicas: 2, size: '1Gi' }, 5);
    await run(`redis-cli -h rfrm-redis-browser.${ns} -a ${await secret('redis-browser-auth', 'password')} PING`);
    await order('Kafka', 'browser', { kafka: { replicas: 1, size: '1Gi' }, topics: [{ name: 'orders', partitions: 1, replicas: 1 }] }, 2);
    await run(`kafka-topics.sh --bootstrap-server kafka-browser-kafka-bootstrap.${ns}:9092 --list`);
    await order('RabbitMQ', 'browser', { replicas: 1, size: '1Gi', users: { worker: {} }, vhosts: { orders: { roles: { admin: ['worker'] } } } }, 1);
    await run(`rabbitmqadmin -H rabbitmq-browser.${ns} -u worker -p ${await secret('rabbitmq-browser-worker-credentials', 'password')} -V orders list queues`);
    await order('MongoDB', 'browser', { replicas: 1, size: '1Gi' }, 1);
    await run(`kubectl get perconaservermongodbs -n ${ns}`);
    await order('Bucket', 'browser', { users: { writer: {} } });
    await run(`kubectl get bucketclaims -n ${ns}`);
    return { transcript, memory: { kube: tab.kube.memStats(), cozy: tab.cozy.memStats(), kubeWasmBytes: tab.loaded.kube.wasmMemoryBytes(), cozyWasmBytes: tab.loaded.cozy.wasmMemoryBytes() } };
  });
  console.log(JSON.stringify(result, null, 2));
  console.log('OK: C1 catalog and clients in Chromium');
} finally { await browser.close(); }
