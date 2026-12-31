// The shared command reader of the lab goals (blocks/cozystack/labs/cmd.ts, used by C1 and C2) and the goals
// the practice reviewers of 24.12.2026 (round r05) found refusing the right
// solution, counting the wrong evidence or becoming unreachable, checked on
// hand-made facts. The labs' runs on the platform are the *-e2e tests.

import { describe, expect, it } from 'vitest';
import { C1_LABS } from '../src/blocks/cozystack/c1/labs';
import { commandsOf, kubectlCalls, parsePsql, psqlQueries, readsEvents, readsQuota, readsResource } from '../src/blocks/cozystack/labs/cmd';
import { cpuUsed } from '../src/blocks/cozystack/c1/labs/front-cluster';
import type { CozyFacts, CozyStepFacts } from '../src/engine/cozystack-kw/lab-types';

const goal = (lab: string, id: string) => C1_LABS[lab].parts.flatMap((p) => p.goals).find((g) => g.id === id)!;
const facts = (c: Partial<CozyFacts>): CozyFacts => ({ typed: [], apps: [], sql: {}, pods: [], pvcs: [], releases: [], ...c } as unknown as CozyFacts);
const step = (c: Partial<CozyFacts>, done: [string, number][] = [], now = 100_000): CozyStepFacts => ({ c: facts(c), done: new Map(done), now });
const typed = (line: string, out: string, at: number, extra: Record<string, unknown> = {}) => ({ line, out, at, exit: 0, who: 'academy-admin', ...extra });

describe('cmd.ts: commands of a typed line', () => {
  it('splits compound lines and pipes, drops VAR=value and quotes', () => {
    expect(commandsOf(`PGPASSWORD=x psql "host=1.2.3.4 user=a" -c 'select 1'; kubectl get po | grep -o web && echo ok`)).toEqual([
      ['psql', 'host=1.2.3.4 user=a', '-c', 'select 1'], ['kubectl', 'get', 'po'], ['grep', '-o', 'web'], ['echo', 'ok'],
    ]);
    expect(commandsOf('psql> SELECT 1;')).toEqual([]);
    expect(commandsOf('kubectl get pods > out.txt')).toEqual([['kubectl', 'get', 'pods']]);
    expect(commandsOf('export IP=$(kubectl get svc a -o jsonpath="{.x}")')[0][0]).toBe('export');
  });
  it('reads kubectl flags in any order and form', () => {
    const [a] = kubectlCalls('kubectl -n flux-system --kubeconfig=front.kubeconfig get po');
    expect(a.verb).toBe('get');
    expect(a.ns).toBe('flux-system');
    expect(readsResource(a, ['pods', 'po'])).toBe(true);
    const [b] = kubectlCalls('kubectl create -f credential-request.json --raw /apis/x/credentials/postgres-orders.web/mint');
    expect(b.verb).toBe('create');
    expect(b.flags.get('raw')).toEqual(['/apis/x/credentials/postgres-orders.web/mint']);
    expect(kubectlCalls('kubectl --namespace=tenant-academy describe quota')[0].ns).toBe('tenant-academy');
    expect(kubectlCalls('k get ev -ntenant-academy')[0].ns).toBe('tenant-academy');
  });
  it('recognises events and quota reads', () => {
    for (const l of ['kubectl events -n tenant-academy', 'kubectl get events -n x', 'kubectl -n x get ev', 'kubectl describe events']) expect(kubectlCalls(l).some(readsEvents)).toBe(true);
    for (const l of ['kubectl get resourcequota -n x', 'kubectl describe quota -n x', 'kubectl get resourcequotas.v1 -n x', 'kubectl -n x get quota tenant-quota -o yaml']) expect(kubectlCalls(l).some(readsQuota)).toBe(true);
    expect(kubectlCalls('kubectl get pods -n x').some(readsQuota)).toBe(false);
  });
  it('reads psql connection words', () => {
    expect(parsePsql(['psql', '-h', 'postgres-orders-rw.tenant-academy', '-U', 'report', 'orders', '-c', 'SELECT 1'])).toEqual({ user: 'report', host: 'postgres-orders-rw.tenant-academy', db: 'orders', commands: ['SELECT 1'] });
    expect(parsePsql(['psql', 'host=$IP user=analyst dbname=reports sslmode=require'])).toMatchObject({ user: 'analyst', host: '$IP', db: 'reports' });
    expect(parsePsql(['psql', 'postgresql://web@postgres-orders-rw/orders'])).toMatchObject({ user: 'web', host: 'postgres-orders-rw', db: 'orders' });
  });
  it('gives queries of sessions and of -c alike', () => {
    const c = facts({ typed: [
      typed('psql -h postgres-orders-rw.tenant-academy -U web orders', '', 1),
      typed('psql> INSERT INTO orders (item) VALUES (1);', 'INSERT 0 1', 2),
      typed('PGPASSWORD=p psql -h postgres-orders-rw.tenant-academy -U report orders -c "SELECT count(*) FROM orders"', ' count\n-------\n     4\n(1 row)\n', 3),
      typed('kubectl get pods', '', 4),
      typed('psql> SELECT 2;', '', 5),
    ] as never });
    const q = psqlQueries(c);
    expect(q.map((x) => [x.via, x.user, x.sql])).toEqual([['session', 'web', 'INSERT INTO orders (item) VALUES (1);'], ['-c', 'report', 'SELECT count(*) FROM orders']]);
    expect(psqlQueries(c, /orders-rw/).length).toBe(2);
    expect(psqlQueries(c, /restored/).length).toBe(0);
  });
});

describe('module 1-4 labs (r05-a)', () => {
  it('team-passwords counts report and web2 through psql -c', () => {
    const conn = (user: string) => ({ ns: 'tenant-academy', app: 'orders', kind: 'Postgres', user, result: 'ok', at: 1 });
    const c = { credentialConnections: [conn('report'), conn('web2')] as never, credentials: [{ ns: 'tenant-academy', app: 'orders', user: 'web2', mints: 1, state: 'Minted' }] as never, typed: [
      typed("PGPASSWORD=p psql -h postgres-orders-rw.tenant-academy -U report orders -c 'SELECT count(*) FROM orders'", '     4\n', 1),
      typed(`PGPASSWORD=p psql -h postgres-orders-rw.tenant-academy -U report orders -c "INSERT INTO orders (item) VALUES ('lamp')"`, 'ERROR:  permission denied for table orders\n', 2, { exit: 1 }),
      typed(`PGPASSWORD=q psql -h postgres-orders-rw.tenant-academy -U web2 orders -c "INSERT INTO orders (item) VALUES ('lamp2')"`, 'INSERT 0 1\n', 3),
    ] as never };
    expect(goal('c1.team-passwords', 'report-refused').check(step(c))).toBe(true);
    expect(goal('c1.team-passwords', 'web2-wrote').check(step(c))).toBe(true);
  });
  it('team-passwords counts a mint with the flags in another order, and not one from an earlier lab', () => {
    const cred = { credentials: [{ ns: 'tenant-academy', app: 'orders', user: 'web', mints: 3, state: 'Minted' }] as never };
    const mint = typed('kubectl create -f credential-request.json --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-orders.web/mint', '{"password":"J6Xg"}', 1);
    expect(goal('c1.team-passwords', 'web-minted').check(step({ ...cred, typed: [mint] as never }))).toBe(true);
    expect(goal('c1.team-passwords', 'web-minted').check(step({ ...cred, typed: [] as never }))).toBe(false);
  });
  it('change-app counts a change repeated while the writer runs', () => {
    const orders = { kind: 'Postgres', name: 'orders', ns: 'tenant-academy', spec: { resourcesPreset: 't1.small', size: '4Gi' }, ready: { status: 'True' }, workloadsReady: { status: 'True' } };
    const pvcs = [1, 2].map((i) => ({ ns: 'tenant-academy', name: `postgres-orders-${i}`, size: '4Gi' }));
    const writer = [{ ns: 'tenant-academy', app: 'orders', started: 50, ok: 10, errors: 0, tries: [{ n: 1, at: 80, ok: true }], running: true }];
    const apply = (at: number) => typed('kubectl apply -f orders-change.yaml', 'postgres.apps.cozystack.io/orders configured', at);
    const changed = goal('c1.change-app', 'changed');
    expect(changed.check(step({ apps: [orders] as never, pvcs: pvcs as never, writer: writer as never, typed: [apply(10)] as never }))).toBe(false);
    expect(changed.check(step({ apps: [orders] as never, pvcs: pvcs as never, writer: writer as never, typed: [apply(10), apply(60)] as never }))).toBe(true);
  });
});

describe('module 5-8 labs (r05-b)', () => {
  const rabbit = (queue: string[]) => ({ apps: [] as never, clients: { sql: {}, redis: {}, kafka: {}, buckets: {}, rabbitmq: { 'tenant-academy/rabbitmq-jobs/invoices/invoices': queue } } as never });
  const URL = 'amqp://billing:pw@rabbitmq-jobs.tenant-academy:5672/invoices';
  it('rabbitmq counts a publish only after the queue was declared or while it holds the message', () => {
    const pub = typed(`amqp-publish --url=${URL} -r invoices -p -b '{"order":1042}'`, '', 1);
    const decl = typed(`amqp-declare-queue --url=${URL} -q invoices -d`, 'invoices', 2);
    const published = goal('c1.rabbitmq-jobs', 'published');
    expect(published.check(step({ ...rabbit([]), typed: [pub, decl] as never }))).toBe(false);
    expect(published.check(step({ ...rabbit([]), typed: [decl, { ...pub, at: 3 }] as never }))).toBe(true);
    expect(published.check(step({ ...rabbit(['{"order":1042}']), typed: [pub] as never }))).toBe(true);
  });
  it('rabbitmq counts amqp-get with a quoted address', () => {
    const get = typed(`amqp-get --url="${URL}" -q invoices`, '{"order":1042}\n', 5);
    expect(goal('c1.rabbitmq-jobs', 'taken').check(step({ ...rabbit([]), typed: [get] as never }, [['published', 4]]))).toBe(true);
  });
  it('backup-orders counts a Plan without schedule.type and a job seen by any command', () => {
    const plan = { namespace: 'tenant-academy', name: 'orders-daily', kind: 'Postgres', app: 'orders', backupClassName: 'cozy-default', scheduleType: '', cron: '0 2 * * *' };
    expect(goal('c1.backup-orders', 'plan-daily').check(step({ plans: [plan] as never }))).toBe(true);
    const job = { backupJobs: [{ namespace: 'tenant-academy', name: 'orders-adhoc', phase: 'Succeeded', kind: 'Postgres', app: 'orders', backupClassName: 'cozy-default' }], backups: [{ namespace: 'tenant-academy', name: 'orders-adhoc', kind: 'Backup.backups.cozystack.io', phase: 'Ready' }] };
    expect(goal('c1.backup-orders', 'job-succeeded').check(step(job as never))).toBe(true);
  });
  it('restore-orders counts a row added with psql -c', () => {
    const c = { typed: [
      typed(`psql -h postgres-orders-rw.tenant-academy app -c "INSERT INTO orders (item) VALUES ('after-backup');"`, 'INSERT 0 1\n', 1_000),
      typed('date -u +%Y-%m-%dT%H:%M:%SZ', '2026-12-24T10:00:00Z\n', 2_000),
    ] as never };
    expect(goal('c1.restore-orders', 'time-noted').check(step(c))).toBe(true);
  });
  it('kafka counts the deletion by the claims left, and the claims goal without a printed quota', () => {
    const claim = { ns: 'tenant-academy', name: 'data-0-kafka-events-b-abcde-0' };
    expect(goal('c1.kafka-events', 'deleted').check(step({ pvcs: [claim] as never }, [['payments', 1]]))).toBe(true);
    expect(goal('c1.kafka-events', 'deleted').check(step({ pvcs: [] as never }, [['payments', 1]]))).toBe(false);
    expect(goal('c1.kafka-events', 'claims').check(step({ pvcs: [] as never }, [['payments', 1]]))).toBe(true);
  });
  it('kafka wants the list of topics after the order changed', () => {
    const kafka = { kind: 'Kafka', name: 'events', ns: 'tenant-academy', spec: { topics: [{ name: 'orders', partitions: 3, replicas: 3 }, { name: 'payments', partitions: 3, replicas: 3 }] } };
    const list = (at: number) => typed('kafka-topics.sh --bootstrap-server kafka-events-kafka-bootstrap.tenant-academy:9092 --list', '__consumer_offsets\norders\npayments\n', at);
    const patch = (at: number) => typed('kubectl patch kafkas.apps.cozystack.io -n tenant-academy events --type=json -p \'[]\'', 'kafka.apps.cozystack.io/events patched', at);
    const g = goal('c1.kafka-events', 'payments');
    expect(g.check(step({ apps: [kafka] as never, typed: [list(1), patch(2)] as never }))).toBe(false);
    expect(g.check(step({ apps: [kafka] as never, typed: [list(1), patch(2), list(3)] as never }))).toBe(true);
  });
  it('redis counts ROLE as well as INFO replication', () => {
    const c = { clients: { sql: {}, kafka: {}, rabbitmq: {}, buckets: {}, redis: { 'tenant-academy/redis-cache': { 'stock:42': '17' } } } as never, typed: [
      typed('redis-cli -h rfrm-redis-cache.tenant-academy ROLE', '1) "master"\n2) (integer) 1234\n3) 1) 1) "10.0.0.5"\n      2) "6379"\n      3) "1234"\n', 10),
      typed('redis-cli -h rfrm-redis-cache.tenant-academy GET stock:42', '"17"\n', 11),
    ] as never };
    expect(goal('c1.redis-cache', 'survived').check(step(c, [['killed', 5]]))).toBe(true);
    expect(goal('c1.redis-cache', 'survived').check(step({ ...c, typed: [typed('redis-cli -h rfrm-redis-cache.tenant-academy ROLE', '1) "slave"\n', 10)] as never }, [['killed', 5]]))).toBe(false);
  });
});

describe('module 9-12 labs, capstone and exam (r05-c)', () => {
  it('cpuUsed reads get and describe printouts alike', () => {
    expect(cpuUsed('tenant-quota   10s   requests.cpu: 4250m/24, limits.cpu: 12/24')).toBe('4250m|12');
    expect(cpuUsed('Name:       tenant-quota\nResource        Used   Hard\n--------        ----   ----\nlimits.cpu      12     24\nrequests.cpu    4250m  24\n')).toBe('4250m|12');
  });
  it('front-cluster counts the quota around a later change of the pods after a scale without a quota before it', () => {
    const quota = (at: number) => typed('kubectl get resourcequota -n tenant-academy', 'NAME AGE REQUEST\ntenant-quota 1m requests.cpu: 4250m/24, limits.cpu: 12/24', at, { context: 'management' });
    const scale = (n: number, at: number) => typed(`kubectl --kubeconfig front.kubeconfig scale deployment web --replicas=${n}`, 'deployment.apps/web scaled', at, { context: 'front' });
    const g = goal('c1.front-cluster', 'quota-same');
    // Scaled first, quota after: no «before».
    expect(g.check(step({ typed: [scale(3, 10), quota(20)] as never }, [['scaled', 15]]))).toBe(false);
    // Back to two, quota, three again, quota: counts.
    expect(g.check(step({ typed: [scale(3, 10), quota(20), scale(2, 30), quota(40), scale(3, 50), quota(60)] as never }, [['scaled', 15]]))).toBe(true);
    // Quota printed with describe before and after.
    const describe = (at: number) => typed('kubectl describe quota -n tenant-academy', 'Name: tenant-quota\nlimits.cpu      12     24\nrequests.cpu    4250m  24\n', at, { context: 'management' });
    expect(g.check(step({ typed: [describe(5), scale(3, 10), describe(20)] as never }, [['scaled', 15]]))).toBe(true);
  });
  it('db-external counts daily_totals read with psql -c', () => {
    const conn = { ns: 'tenant-academy', app: 'reports', kind: 'Postgres', user: 'analyst', result: 'ok', tls: true, address: '192.168.100.100', at: 1 };
    const c = { credentials: [{ ns: 'tenant-academy', app: 'reports', user: 'analyst', state: 'Minted', mints: 1, connections: [conn] }] as never, typed: [
      typed('PGPASSWORD=$PW psql "host=192.168.100.100 user=analyst dbname=reports sslmode=require" -c "SELECT * FROM daily_totals;"', ' day | total\n(3 rows)\n', 1),
    ] as never };
    expect(goal('c1.db-external', 'tls-in').check(step(c))).toBe(true);
  });
  it('front-git and front-https count -n before the verb', () => {
    const front = { name: 'front', ns: 'tenant-academy', nodes: [], inside: { deployments: [], pods: [{ ns: 'cozy-ingress-nginx', name: 'a', phase: 'Running', node: 'n1' }, { ns: 'cozy-ingress-nginx', name: 'b', phase: 'Running', node: 'n2' }], namespaces: [], services: [], ingresses: [], flux: [] } };
    const c = (line: string, out: string) => ({ clusters: [front] as never, typed: [typed(line, out, 1, { context: 'front' })] as never });
    expect(goal('c1.front-git', 'flux-seen').check(step(c('kubectl --kubeconfig=front.kubeconfig -n flux-system get po', 'source-controller-1 1/1 Running')))).toBe(true);
    expect(goal('c1.front-https', 'controller').check(step(c('kubectl --context front -n cozy-ingress-nginx get po -o wide', 'ingress-nginx-controller-x 1/1 Running')))).toBe(true);
  });
  it('front-https does not count a 503 while the Deployment asked for pods', () => {
    const now = Date.now();
    const req = { url: 'https://front.academy.192-168-100-201.sslip.io/', status: 503, from: 'ingress-nginx tenant-academy/kubernetes-front', at: now - 1_000 };
    const g = goal('c1.front-https', 'zero');
    const front = (replicas: number) => ({ name: 'front', ns: 'tenant-academy', nodes: [], inside: { deployments: [{ name: 'web', ns: 'default', replicas, ready: replicas }], pods: [], namespaces: [], services: [], ingresses: [], flux: [] } });
    expect(g.check(step({ clusters: [front(2)] as never, net: { services: [], ingresses: [], requests: [req] } as never }, [['page', 1]]))).toBe(false);
    const zero = typed('kubectl --context front scale deploy web --replicas=0', 'deployment.apps/web scaled', 98_000, { context: 'front' });
    expect(g.check(step({ clusters: [front(0)] as never, typed: [zero] as never, net: { services: [], ingresses: [], requests: [req] } as never }, [['page', 1]]))).toBe(true);
  });
  it('load-alert does not count a log filter that found no lock waits', () => {
    const g = goal('c1.load-alert', 'logs-found');
    const log = (lines: string[]) => ({ logs: [{ ns: 'tenant-academy', query: 'acquired', who: 'academy-admin', at: Date.now(), lines }] as never });
    expect(g.check(step(log([]), [['locked', 1]]))).toBe(false);
    expect(g.check(step(log(['{"record":{"message":"process 7 still waiting for RowExclusiveLock on relation 1 after 1000.1 ms"}}']), [['locked', 1]]))).toBe(true);
  });
  it('three-broken counts the database pod picked in the logs and the failed login read after the fix', () => {
    const mon = { monitoring: [{ app: 'tenant-academy/postgres-reports', who: 'academy-admin' }] as never };
    const disk = goal('c1.three-broken', 'disk-cause-read');
    expect(disk.check(step({ ...mon, logs: [{ ns: 'tenant-academy', query: '*', who: 'academy-admin', at: 1, pods: ['postgres-reports-1'], lines: [] }] as never }))).toBe(true);
    const cred = goal('c1.three-broken', 'cred-cause-read');
    const c = { logs: [{ ns: 'tenant-academy', query: 'authentication', who: 'academy-admin', at: 1, lines: ['FATAL:  password authentication failed for user "web"'] }] as never,
      typed: [typed('kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-orders.web/mint -f credential-request.json', '{"password":"x"}', 2, { context: 'management' })] as never };
    expect(cred.check(step(c))).toBe(true);
  });
});
