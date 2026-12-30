// The C1 labs of modules 1-4 (group a) end to end on the in-tab Cozystack under Node: the platform
// boots once, each lab's `prepare` and `setup` run as the stage runs them,
// a reference solution goes through the learner's doors (the terminal as the
// lab's identities, the questions of the steps panel) and every goal must
// tick on the facts the stage collects; a wrong path must not tick the
// lab's final goal. One describe per lab, keyed by its id; the labs run in
// course order on one platform, so each continues the tenant of the last.
//
//   COZYSTACK_KW=/w/kw npx vitest run tests/cozystack-c1-labs-a-e2e.test.ts --maxWorkers=1
//   (COZYSTACK_LAB_LOG=<file> keeps the trace; C1_LABS_ONLY=c1.own-tenant,c1.change-app runs a few)

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { WALK, enabled, harness } from './cozystack-c1-labs-harness';
import { hardTimeout } from './heavy-timeout';

hardTimeout('cozystack-c1-labs-e2e', Number(process.env.HEAVY_TEST_TIMEOUT_MS ?? 120 * 60_000));

const h = harness('c1-labs');
const only = (process.env.C1_LABS_ONLY ?? '').split(',').filter(Boolean);
const lab = (id: string) => (only.length && !only.includes(id) ? describe.skip : describe);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const password = (out: string) => /"password"\s*:\s*"([^"]+)"/.exec(out)?.[1] ?? '';

describe.skipIf(!enabled)('C1 labs end to end', () => {
  beforeAll(async () => { await h.boot(); }, 300_000);
  afterAll(() => h.stop());

  // Not a lab: the in-order walk leaves it out, so the tenant starts as a learner's does.
  describe.skipIf(WALK)('engine: writer and psql -c', () => {
    it('writes once a second through -rw, refuses writes through -ro and counts with psql -c', async () => {
      h.as('platform-admin');
      for (const m of [
        'apiVersion: apps.cozystack.io/v1alpha1\nkind: Tenant\nmetadata:\n  name: academy\n  namespace: tenant-root\nspec:\n  resourceQuotas:\n    cpu: "8"\n    memory: 16Gi\n    storage: 60Gi\n',
      ]) expect((await h.tab.kubectl(['apply', '-f', '-'], m)).code).toBe(0);
      await h.until('tenant-academy', async () => !!(await h.tab.client.getOr('/api/v1/namespaces/tenant-academy')));
      expect((await h.tab.kubectl(['apply', '-f', '-'], 'apiVersion: apps.cozystack.io/v1alpha1\nkind: Postgres\nmetadata:\n  name: probe\n  namespace: tenant-academy\nspec:\n  replicas: 2\n  size: 1Gi\n  resourcesPreset: t1.nano\n')).code).toBe(0);
      await h.until('probe ready', async () => (await h.facts()).postgres.some((p) => p.name === 'probe' && p.readyInstances === 2), 300_000);
      h.as('academy-admin');
      try {
        // The page language is Russian under Node; the message is checked by its shape.
        expect((await h.run('writer postgres-probe-rw.tenant-academy')).out).toMatch(/^writer: \S/);
        await sleep(4500);
        const busy = await h.run('writer postgres-probe-rw.tenant-academy');
        expect(busy.code).toBe(1);
        const status = await h.run('writer');
        expect(status.out).toMatch(/ ok \d+\n/);
        const stop = await h.run('writer stop');
        const ok = Number(/ok (\d+)/.exec(stop.out)?.[1]);
        expect(ok).toBeGreaterThanOrEqual(3);
        // The owner app signs in with the password of CloudNativePG's Secret postgres-probe-app (pg_hba scram-sha-256).
        const owner = atob((await h.tab.kubectl(['get', 'secret', 'postgres-probe-app', '-n', 'tenant-academy', '-o', 'jsonpath={.data.password}'])).stdout.trim());
        const count = await h.run(`PGPASSWORD=${owner} psql -h postgres-probe-rw.tenant-academy -U app app -c 'select count(*) from ticks'`);
        expect(count.code, count.out).toBe(0);
        expect(count.out).toMatch(new RegExp(`^\\s*${ok}\\s*$`, 'm'));
        const bad = await h.run(`PGPASSWORD=${owner} psql -h postgres-probe-rw.tenant-academy -U app app -c 'select * from nowhere'`);
        expect(bad.code).toBe(1);
        expect(bad.out).toContain('ERROR:');
        await h.run('writer postgres-probe-ro.tenant-academy app ro_ticks');
        await sleep(2500);
        await h.run('writer stop');
        const run = (await h.facts()).writer!.at(-1)!;
        expect(run.ok).toBe(0);
        expect(run.tries[0].error).toContain('read-only transaction');
      } finally {
        // The labs below must not meet the probe's writer or its quota.
        await h.run('writer stop');
        h.as('platform-admin');
        await h.run('kubectl delete postgreses.apps.cozystack.io -n tenant-academy probe');
        await h.until('probe gone', async () => !(await h.facts()).pods.some((p) => p.ns === 'tenant-academy' && /^postgres-probe-\d+$/.test(p.name)), 180_000);
      }
    }, 600_000);
  });

  lab('c1.own-tenant')('c1.own-tenant', () => {
    it('reaches every goal; lowering the pending order is not enough, the database is ordered again', async () => {
      const lab = await h.start('c1.own-tenant');
      expect(h.home.identity).toBe('academy-admin');
      const q = await h.run('kubectl get resourcequota -n tenant-academy');
      expect(q.out).toMatch(/tenant-quota-allocated\s.*limits\.cpu: 1\/6/);
      expect(await h.pick(lab, 'c1.own-tenant/quota-left', 1)).toBe(false);
      expect(await h.pick(lab, 'c1.own-tenant/quota-left', 0)).toBe(true);
      await h.reach(lab, 'quota-left', 30_000);
      expect((await h.run('kubectl apply -f tenant-sandbox.yaml')).out).toMatch(/forbidden/i);
      expect((await h.run('kubectl get secrets -n tenant-academy')).out).toMatch(/forbidden/i);
      await h.until('tenantsecrets of orders', async () => /postgres-orders/.test((await h.run('kubectl get tenantsecrets -n tenant-academy')).out), 120_000);
      await h.reach(lab, 'tenantsecrets', 30_000);
      // The platform signs people in through Keycloak: the info chart creates no token Secret tenant-academy.
      expect((await h.run('kubectl get tenantsecrets -n tenant-academy')).out).not.toMatch(/service-account-token/);
      h.fill('postgres-reports.yaml', { cpu: '"6"' });
      expect((await h.run('kubectl apply -f postgres-reports.yaml')).code).toBe(0);
      await h.reach(lab, 'big-accepted', 60_000);
      await h.until('exceeded quota event', async () => /postgres-reports-1-initdb[\s\S]*exceeded quota: tenant-quota-allocated/.test((await h.run('kubectl get events -n tenant-academy')).out), 180_000);
      // The tenant administrator reads the application's conditions, not the CNPG Cluster (Forbidden).
      expect((await h.run('kubectl get clusters.postgresql.cnpg.io -n tenant-academy')).out).toMatch(/forbidden/i);
      expect((await h.run(`kubectl get postgreses.apps.cozystack.io -n tenant-academy reports -o jsonpath='{range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{"\\n"}{end}'`)).out).toContain("Running 'install' action with timeout of 10m0s");
      await h.reach(lab, 'big-event', 30_000);
      // Wrong path: lowering the size of the pending order does not start it, because the
      // initdb job keeps its 6-CPU pod template (CloudNativePG 1.30.0 waits for it; ФАК-1/9).
      h.home.files['postgres-reports.yaml'] = h.home.files['postgres-reports.yaml'].replace('cpu: "6"', 'cpu: "4"');
      expect((await h.run('kubectl apply -f postgres-reports.yaml')).code).toBe(0);
      await sleep(60_000);
      expect(await h.holds(lab, 'fixed')).toBe(false);
      // The tenant administrator may not touch jobs.
      expect((await h.run('kubectl delete job -n tenant-academy postgres-reports-1-initdb')).out).toMatch(/forbidden/i);
      // Right path: delete the empty database and order it again within the quota.
      // `kubectl delete` holds the prompt until the database is gone (up to ten minutes on the live
      // v1.8.0 platform, reviews/round-2026-12-23/fix-c1a-live-initdb-2.log); the step's text tells
      // the learner that Ctrl+C ends the wait and the deletion goes on. As on the live platform
      // (golden 02-oversized-order-fix.txt:101–111): the install attempt in flight is finished first,
      // so the database stays listed for a while and `kubectl apply` addresses the object that is
      // being deleted instead of ordering a new one.
      const del = await h.run('kubectl delete postgreses.apps.cozystack.io -n tenant-academy reports', [], 5000);
      expect(del.out).toContain('postgres.apps.cozystack.io "reports" deleted');
      expect(del.code).toBe(130);
      expect((await h.run('kubectl get postgreses.apps.cozystack.io -n tenant-academy')).out).toMatch(/\breports\b/);
      const early = (await h.run('kubectl apply -f postgres-reports.yaml')).out;
      expect(early).toContain('Warning: Detected changes to resource reports which is currently being deleted.');
      expect(early).toContain('postgres.apps.cozystack.io/reports unchanged');
      await h.until('reports gone', async () => !/\breports\b/.test((await h.run('kubectl get postgreses.apps.cozystack.io -n tenant-academy')).out), 720_000);
      expect((await h.run('kubectl apply -f postgres-reports.yaml')).code).toBe(0);
      await h.reach(lab, undefined, 600_000);
    }, 1_500_000);
  });

  lab('c1.change-app')('c1.change-app', () => {
    it('reaches every goal; the shrink left in place does not count as restored', async () => {
      const lab = await h.start('c1.change-app');
      await h.run('writer -U web postgres-orders-rw.tenant-academy orders ticks');
      await sleep(4500);
      await h.reach(lab, 'writer-on', 30_000);
      h.fill('orders-change.yaml', { size: '4Gi', resourcesPreset: 't1.small' });
      expect((await h.run('kubectl apply -f orders-change.yaml')).out).toContain('configured');
      await h.until('orders on t1.small', async () => /^orders\s+True\s+True\s/m.test((await h.run('kubectl get postgreses.apps.cozystack.io -n tenant-academy orders')).out)
        && (await h.facts()).pvcs.filter((p) => /^postgres-orders-\d$/.test(p.name) && p.size === '4Gi').length >= 2, 600_000);
      // The step's commands work for the tenant administrator: the role column by label and the claims by name.
      expect((await h.run('kubectl get pods -n tenant-academy -l cnpg.io/cluster=postgres-orders -L cnpg.io/instanceRole')).out).toMatch(/INSTANCEROLE[\s\S]*primary/);
      const claims = await h.run('kubectl get pvc -n tenant-academy postgres-orders-1 postgres-orders-2');
      expect(claims.code, claims.out).toBe(0);
      expect(claims.out.match(/\b4Gi\b/g)).toHaveLength(2);
      await sleep(5000);
      expect(await h.pick(lab, 'c1.change-app/rolled-order', 0)).toBe(true);
      await h.reach(lab, 'rolled-order', 120_000);
      await h.run('writer stop');
      await h.run("psql -h postgres-orders-rw.tenant-academy -U web orders -c 'select count(*) from ticks'");
      await h.reach(lab, 'counted', 30_000);
      await h.run(`kubectl patch postgreses.apps.cozystack.io -n tenant-academy orders --type=merge -p '{"spec":{"size":"2Gi"}}'`);
      await h.until('shrink refused in the conditions', async () => /can'{1,2}t\s+shrink\s+existing\s+storage\s+from\s+4Gi\s+to\s+2Gi/.test((await h.run('kubectl get postgreses.apps.cozystack.io -n tenant-academy orders -o yaml')).out), 240_000);
      await h.reach(lab, 'shrink-refused', 30_000);
      await sleep(10_000);
      expect(await h.holds(lab, 'restored')).toBe(false);
      await h.run(`kubectl patch postgreses.apps.cozystack.io -n tenant-academy orders --type=merge -p '{"spec":{"size":"4Gi"}}'`);
      await h.reach(lab, undefined, 600_000);
    }, 1_500_000);
  });

  lab('c1.upgrade-quota')('c1.upgrade-quota', () => {
    it('reaches every goal; a teama cut alone does not let the upgrade finish', async () => {
      const lab = await h.start('c1.upgrade-quota');
      const q = await h.run('kubectl get resourcequota -n tenant-academy');
      expect(q.out).toMatch(/tenant-quota-allocated\s.*limits\.cpu: 5250m\/6/);
      expect((await h.run(`kubectl patch postgreses.apps.cozystack.io -n tenant-academy orders --type=merge -p '{"spec":{"resourcesPreset":"t1.small"}}'`)).out).toContain('patched');
      await h.reach(lab, 'patched', 30_000);
      await h.until('upgrade running', async () => /Running 'upgrade' action/.test((await h.run(`kubectl get postgreses.apps.cozystack.io -n tenant-academy orders -o jsonpath='{range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{"\\n"}{end}'`)).out), 120_000);
      await h.reach(lab, 'stuck', 30_000);
      // A fresh refusal (LAST SEEN in seconds): an event of an earlier lab is not the one the goal read-event wants.
      await h.until('preflight refused', async () => /^\s*\d{1,2}s\s.*postgres-orders-preflight.*exceeded quota: tenant-quota-allocated, requested: limits\.cpu=1/m.test((await h.run('kubectl get events -n tenant-academy --field-selector reason=FailedCreate --sort-by=.lastTimestamp')).out), 240_000);
      await h.run('kubectl get resourcequota -n tenant-academy');
      expect(await h.pick(lab, 'c1.upgrade-quota/left', 1)).toBe(false);
      expect(await h.pick(lab, 'c1.upgrade-quota/left', 0)).toBe(true);
      await h.reach(lab, 'read-quota', 30_000);
      // Wrong path, as in transcript 10: teama gives one CPU back, the preflight job passes, the instances
      // grow into the freed CPU, and a post-upgrade job is refused in its turn. On the reference platform it
      // was collation-repair-start (Helm's wait ended while the rollout was still running, so init-job got in);
      // the tab waits for the whole rollout and runs the hooks one at a time, so init-job, the first, is refused.
      h.as('academy-super-admin');
      expect((await h.run(`kubectl patch tenants.apps.cozystack.io -n tenant-academy teama --type=merge -p '{"spec":{"resourceQuotas":{"cpu":"1","memory":"4Gi"}}}'`)).code).toBe(0);
      h.as('academy-admin');
      await h.until('a post-upgrade job refused after the rollout', async () => /postgres-orders-(init-job|collation-repair-start)[\s\S]*exceeded quota: tenant-quota-allocated/.test((await h.run('kubectl get events -n tenant-academy --field-selector reason=FailedCreate')).out), 600_000);
      expect((await h.facts()).pods.filter((p) => /^postgres-orders-\d$/.test(p.name) && p.ready).length).toBe(2);
      await sleep(30_000);
      expect(await h.holds(lab, 'upgraded')).toBe(false);
      h.as('platform-admin');
      expect((await h.run(`kubectl patch tenants.apps.cozystack.io -n tenant-root academy --type=merge -p '{"spec":{"resourceQuotas":{"cpu":"10","memory":"16Gi","storage":"60Gi"}}}'`)).code).toBe(0);
      h.as('academy-admin');
      await h.reach(lab, undefined, 900_000);
      // A second run after the fix, with the machine stopped by the learner: the preparation brings the start back
      // (orders on t1.micro, teama 2, academy 8, the machine running) instead of failing (personas C1 round 2);
      // the tab's virtctl has only `console`, so the machine is halted through its order, as the lesson shows.
      expect((await h.run(`kubectl patch vminstances.apps.cozystack.io -n tenant-academy demo --type=merge -p '{"spec":{"runStrategy":"Halted"}}'`)).code).toBe(0);
      await h.until('demo halted', async () => !/^demo\s+True\s+True\s/m.test((await h.run('kubectl get vminstances.apps.cozystack.io -n tenant-academy demo')).out), 300_000);
      await h.start('c1.upgrade-quota');
      const again = await h.run('kubectl get resourcequota -n tenant-academy');
      expect(again.out).toMatch(/tenant-quota-allocated\s.*limits\.cpu: 5250m\/6/);
      expect((await h.run('kubectl get vminstances.apps.cozystack.io -n tenant-academy demo')).out).toMatch(/^demo\s+True\s+True\s/m);
    }, 2_700_000);
  });

  lab('c1.team-passwords')('c1.team-passwords', () => {
    it('reaches every goal; batch left in the roles does not count as removed', async () => {
      const lab = await h.start('c1.team-passwords');
      await h.run('kubectl get credentials.core.cozystack.io -n tenant-academy');
      const web1 = password((await h.run('kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-orders.web/mint -f credential-request.json')).out);
      expect(web1).toBeTruthy();
      expect((await h.run('psql -h postgres-orders-rw.tenant-academy -U web orders', [...`${web1}\r`])).out).toContain('psql (18.1');
      expect((await h.run("INSERT INTO orders (item) VALUES ('lamp');")).out).toContain('INSERT 0 1');
      await h.run('\\q');
      await h.reach(lab, 'web-wrote', 60_000);
      const rep = password((await h.run('kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-orders.report/mint -f credential-request.json')).out);
      await h.run(`PGPASSWORD=${rep} psql -h postgres-orders-rw.tenant-academy -U report orders`);
      await h.run('SELECT count(*) FROM orders;');
      expect((await h.run("INSERT INTO orders (item) VALUES ('lamp');")).out).toContain('permission denied for table orders');
      await h.run('\\q');
      await h.reach(lab, 'report-refused', 30_000);
      await h.run('kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-orders.web/revoke -f credential-request.json');
      await h.until('web revoked', async () => /postgres-orders\.web\s.*Revoked/.test((await h.run('kubectl get credentials.core.cozystack.io -n tenant-academy')).out), 60_000);
      expect((await h.run(`PGPASSWORD=${web1} psql -h postgres-orders-rw.tenant-academy -U web orders`)).out).toContain('password authentication failed for user "web"');
      await h.reach(lab, 'web-revoked', 30_000);
      let web2 = '';
      await h.until('second mint', async () => !!(web2 = password((await h.run('kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-orders.web/mint -f credential-request.json')).out)), 60_000);
      await h.run(`PGPASSWORD=${web2} psql -h postgres-orders-rw.tenant-academy -U web orders`);
      await h.run('\\q');
      await h.reach(lab, 'web-again', 30_000);
      // The step's command lists the database's own events in time order: the mints and the revoke, newest last.
      const audit = (await h.run('kubectl get events -n tenant-academy --field-selector involvedObject.kind=Postgres,involvedObject.name=orders --sort-by=.lastTimestamp')).out;
      expect(audit).toMatch(/CredentialIssued\s+postgres\/orders\s+password of user web issued by erin@example\.org/);
      expect(audit).toMatch(/CredentialRevoked\s+postgres\/orders\s+password of user web revoked by erin@example\.org/);
      expect(audit).not.toMatch(/redis|demo/i);
      // The planned change: web2 with the rights of web, its password, an order as web2, then web revoked.
      const base = h.home.files['orders-users.yaml'];
      h.home.files['orders-users.yaml'] = base.replace('    report: {}\n', '    report: {}\n    web2: {}\n').replace('        - web\n', '        - web\n        - web2\n');
      expect((await h.run('kubectl apply -f orders-users.yaml')).code).toBe(0);
      let pw2 = '';
      await h.until('web2 minted', async () => !!(pw2 = password((await h.run('kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-orders.web2/mint -f credential-request.json')).out)), 300_000);
      // Wrong path: web revoked before web2 wrote anything does not retire it.
      expect(await h.holds(lab, 'web-retired')).toBe(false);
      await h.until('web2 writes', async () => {
        const r = await h.run(`PGPASSWORD=${pw2} psql -h postgres-orders-rw.tenant-academy -U web2 orders`);
        if (r.code !== 0) return false;
        const ins = await h.run("INSERT INTO orders (item) VALUES ('desk');");
        await h.run('\\q');
        return /INSERT 0 1/.test(ins.out);
      }, 180_000);
      await h.reach(lab, 'web2-wrote', 30_000);
      await h.run('kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-orders.web/revoke -f credential-request.json');
      await h.reach(lab, 'web-retired', 60_000);
      // batch: added under users and readonly.
      h.home.files['orders-users.yaml'] = base.replace('    report: {}\n', '    report: {}\n    batch: {}\n').replace('        - report\n', '        - report\n        - batch\n');
      expect((await h.run('kubectl apply -f orders-users.yaml')).code).toBe(0);
      await h.until('batch credential', async () => /postgres-orders\.batch/.test((await h.run('kubectl get credentials.core.cozystack.io -n tenant-academy')).out), 180_000);
      await h.reach(lab, 'batch-added', 30_000);
      // Wrong path: batch removed from users only; the application keeps it in the roles.
      h.home.files['orders-users.yaml'] = h.home.files['orders-users.yaml'].replace('    batch: {}\n', '');
      await h.run('kubectl apply -f orders-users.yaml');
      await sleep(30_000);
      expect(await h.holds(lab, 'batch-removed')).toBe(false);
      h.home.files['orders-users.yaml'] = base;
      expect((await h.run('kubectl apply -f orders-users.yaml')).code).toBe(0);
      await h.reach(lab, undefined, 300_000);
    }, 1_500_000);
  });

  lab('c1.failover-service')('c1.failover-service', () => {
    it('reaches every goal; the node left off does not count as recovered', async () => {
      const lab = await h.start('c1.failover-service');
      expect(h.home.env?.PGPASSWORD).toBeTruthy();
      expect((await h.run('writer -U web postgres-orders-rw.tenant-academy orders ticks')).code).toBe(0);
      await sleep(6500);
      await h.reach(lab, 'writer-on', 30_000);
      const primaryRow = (await h.run('kubectl get pods -n tenant-academy -l cnpg.io/cluster=postgres-orders,cnpg.io/instanceRole=primary -o wide')).out;
      expect(primaryRow.trim().split('\n')).toHaveLength(2);
      const primaryNode = (await h.facts()).postgres.find((p) => p.name === 'orders')!.primaryNode;
      const nodes = ['srv1', 'srv2', 'srv3'];
      expect(await h.pick(lab, 'c1.failover-service/primary-node', nodes.indexOf(nodes.find((n) => n !== primaryNode)!))).toBe(false);
      expect(await h.pick(lab, 'c1.failover-service/primary-node', nodes.indexOf(primaryNode))).toBe(true);
      await h.reach(lab, 'primary-found', 30_000);
      await h.run(`node fail ${primaryNode}`);
      await h.reach(lab, 'failed-over', 600_000);
      // As on a real cluster (persona round 24.12.2026): the pod on the powered-off server keeps 1/1 Running in
      // `kubectl get pods`, because only its kubelet updates container statuses, while the node lifecycle
      // controller sets its Ready condition to False; the lab text names that condition.
      const conditions = `kubectl get pods -n tenant-academy -l cnpg.io/cluster=postgres-orders -o custom-columns='NAME:.metadata.name,NODE:.spec.nodeName,READY:.status.conditions[?(@.type=="Ready")].status'`;
      let seen = '';
      await h.until('the pod on the powered-off node is not Ready', async () => new RegExp(`\\s${primaryNode}\\s+False\\b`).test(seen = (await h.run(conditions)).out), 300_000).catch((e) => { throw new Error(`${String(e)}\n${seen}\n${primaryNode}`); });
      const picks = [0, 1, 2].map(async (i) => h.pick(lab, 'c1.failover-service/gap', i));
      expect((await Promise.all(picks)).filter(Boolean).length).toBe(1);
      await h.reach(lab, 'gap-length', 30_000);
      await h.run('writer stop');
      expect((await h.run("psql -h postgres-orders-rw.tenant-academy -U web orders -c 'SELECT count(*), max(n) FROM ticks'")).code).toBe(0);
      await h.reach(lab, 'counted', 30_000);
      await sleep(5000);
      expect(await h.holds(lab, 'recovered')).toBe(false);
      await h.run(`node recover ${primaryNode}`);
      await h.reach(lab, undefined, 600_000);
    }, 1_500_000);
  });

  lab('c1.mariadb-billing')('c1.mariadb-billing', () => {
    it('reaches every goal; a table written through the replica does not count', async () => {
      const lab = await h.start('c1.mariadb-billing');
      const blank = h.home.files['mariadb-billing.yaml'];
      // Without maxUserConnections cozystack-api accepts the order and the chart's values schema fails the install.
      h.home.files['mariadb-billing.yaml'] = blank.replace(/replicas: ""/, 'replicas: 2').replace(/size: ""/, 'size: 5Gi').replace(/\n\s+maxUserConnections: ""[^\n]*/, ' {}').replace(/- ""/, '- app');
      expect((await h.run('kubectl apply -f mariadb-billing.yaml')).code).toBe(0);
      await h.until('chart schema refusal', async () => /missing property 'maxUserConnections'/.test((await h.run(`kubectl get mariadbs.apps.cozystack.io -n tenant-academy billing -o jsonpath='{range .status.conditions[*]}{.type}={.status} {.message}{"\\n"}{end}'`)).out), 120_000);
      h.home.files['mariadb-billing.yaml'] = blank.replace(/replicas: ""/, 'replicas: 2').replace(/size: ""/, 'size: 5Gi').replace(/maxUserConnections: ""/, 'maxUserConnections: 50').replace(/- ""/, '- app');
      expect((await h.run('kubectl apply -f mariadb-billing.yaml')).code).toBe(0);
      await h.reach(lab, 'ordered', 30_000);
      await h.until('billing ready', async () => /^billing\s+True\s+True\s/m.test((await h.run('kubectl get mariadbs.apps.cozystack.io -n tenant-academy')).out), 600_000);
      await h.reach(lab, 'ready', 30_000);
      await h.run('kubectl get pods -n tenant-academy -o wide');
      await h.until('secondary Service', async () => /^mariadb-billing-secondary\s/m.test((await h.run('kubectl get svc -n tenant-academy')).out), 120_000);
      await h.reach(lab, 'services', 60_000);
      await h.run('kubectl get tenantsecrets -n tenant-academy');
      const pw = (await h.run("kubectl get tenantsecret -n tenant-academy mariadb-billing-credentials -o jsonpath='{.data.app}' | base64 -d")).out.trim();
      expect(pw).toBeTruthy();
      expect((await h.run('kubectl get secret -n tenant-academy mariadb-billing-credentials')).out).toMatch(/forbidden/i);
      await h.reach(lab, 'password', 30_000);
      expect((await h.run('mysql -h mariadb-billing-primary.tenant-academy -u app -pwrong invoices -e "SELECT 1;"')).out).toContain("ERROR 1045 (28000): Access denied for user 'app'");
      // In the interactive client the goal ticks while the session is open, not after `exit` (personas C1 round 2).
      // (The harness hands every key to every reader, so the password goes on the command line here.)
      const session = h.run(`mysql -h mariadb-billing-primary.tenant-academy -u app -p${pw} invoices`, ['SELECT @@hostname;\r'], 20_000);
      await h.reach(lab, 'primary', 15_000);
      await session;
      const host = await h.run("mysql -h mariadb-billing-primary.tenant-academy -u app -p invoices -e 'SELECT @@hostname;'", [`${pw}\r`]);
      expect(host.out).toContain('Enter password:');
      expect(host.out).toMatch(/@@hostname\s*\nmariadb-billing-0/);
      // Wrong path: the replica refuses the write.
      const replica = await h.run(`mysql -h mariadb-billing-secondary.tenant-academy -u app -p${pw} invoices -e 'CREATE TABLE invoices (id INT PRIMARY KEY, total DECIMAL(10,2));'`);
      expect(replica.out).toContain('ERROR 1290 (HY000): The MariaDB server is running with the --read-only option');
      expect(await h.holds(lab, 'row')).toBe(false);
      await h.run(`mysql -h mariadb-billing-primary.tenant-academy -u app -p${pw} invoices -e "CREATE TABLE invoices (id INT PRIMARY KEY, total DECIMAL(10,2)); INSERT INTO invoices VALUES (1, 120.50);"`);
      await h.reach(lab, undefined, 60_000);
    }, 900_000);
  });

  lab('c1.clickhouse-analytics')('c1.clickhouse-analytics', () => {
    it('reaches every goal; a second shard instead of a third copy does not count', async () => {
      const lab = await h.start('c1.clickhouse-analytics');
      h.fill('clickhouse-analytics.yaml', { shards: '1', replicas: '2', readonly: 'true' });
      expect((await h.run('kubectl apply -f clickhouse-analytics.yaml')).code).toBe(0);
      await h.reach(lab, 'ordered', 30_000);
      await h.until('ClickHouse and Keeper pods', async () => { const o = (await h.run('kubectl get pods -n tenant-academy')).out; return /chi-clickhouse-analytics-clickhouse-0-1-0\s+1\/1\s+Running/.test(o) && (o.match(/chk-clickhouse-analytics-keeper-\S+\s+1\/1\s+Running/g) ?? []).length >= 3; }, 600_000);
      await h.reach(lab, 'ready', 300_000);
      const secret = async (user: string) => (await h.run(`kubectl get tenantsecret -n tenant-academy clickhouse-analytics-credentials -o jsonpath='{.data.${user}}' | base64 -d`)).out.trim();
      const loader = await secret('loader');
      const sql = [
        "CREATE TABLE order_events ON CLUSTER clickhouse (ts DateTime, region String, amount Decimal(10, 2)) ENGINE = ReplicatedMergeTree ORDER BY ts;",
        "INSERT INTO order_events VALUES (now(), 'north', 120.50), (now(), 'south', 80.00), (now(), 'north', 42.10);",
      ];
      for (const q of sql) expect((await h.run(`clickhouse-client --host chendpoint-clickhouse-analytics.tenant-academy --user loader --password ${loader} --query "${q}"`)).code).toBe(0);
      await h.run('clickhouse-client --host chendpoint-clickhouse-analytics.tenant-academy --user loader --password --query "SELECT count() FROM order_events;"', [`${loader}\r`]);
      await h.reach(lab, 'count', 60_000);
      const analyst = await secret('analyst');
      expect((await h.run(`clickhouse-client --host chendpoint-clickhouse-analytics.tenant-academy --user analyst --password ${analyst} --query "INSERT INTO order_events VALUES (now(), 'east', 1.00);"`)).out).toContain('(READONLY)');
      await h.reach(lab, 'analyst-readonly', 30_000);
      // The client answers as ClickHouse 24.9 of the chart: its version, the replica's host name and the cluster's hosts (personas C1 round 2).
      const ch = (q: string) => h.run(`clickhouse-client --host chendpoint-clickhouse-analytics.tenant-academy --user loader --password ${loader} --query "${q}"`);
      expect((await ch('SELECT version()')).out.trim()).toBe('24.9.2.42');
      expect((await ch('SELECT hostName()')).out.trim()).toMatch(/^chi-clickhouse-analytics-clickhouse-0-[01]-0$/);
      const clusters = (await ch('SELECT cluster, shard_num, replica_num, host_name FROM system.clusters')).out;
      expect(clusters).toMatch(/^clickhouse\t1\t1\tchi-clickhouse-analytics-clickhouse-0-0$/m);
      expect(clusters).toMatch(/^clickhouse\t1\t2\tchi-clickhouse-analytics-clickhouse-0-1$/m);
      // A MergeTree table without ON CLUSTER exists on one replica only: through chendpoint some queries miss it (lesson clickhouse-tables).
      expect((await ch('CREATE TABLE scratch (id UInt32) ENGINE = MergeTree ORDER BY id;')).code).toBe(0);
      const answers: { code: number; out: string }[] = [];
      for (let i = 0; i < 16; i++) answers.push(await ch('SELECT count() FROM scratch;'));
      expect(answers.some((a) => a.code === 0)).toBe(true);
      expect(answers.some((a) => /\(UNKNOWN_TABLE\)/.test(a.out))).toBe(true);
      // Wrong path: two shards instead of three copies.
      await h.run(`kubectl patch clickhouses.apps.cozystack.io -n tenant-academy analytics --type=merge -p '{"spec":{"shards":2}}'`);
      await sleep(30_000);
      await h.run(`clickhouse-client --host chendpoint-clickhouse-analytics.tenant-academy --user loader --password ${loader} --query "SELECT count() FROM order_events;"`);
      expect(await h.holds(lab, 'scaled')).toBe(false);
      await h.run(`kubectl patch clickhouses.apps.cozystack.io -n tenant-academy analytics --type=merge -p '{"spec":{"shards":1,"replicas":3}}'`);
      await h.until('third copy', async () => /chi-clickhouse-analytics-clickhouse-0-2-0\s+1\/1\s+Running/.test((await h.run('kubectl get pods -n tenant-academy -o wide')).out), 600_000);
      await h.run(`clickhouse-client --host chendpoint-clickhouse-analytics.tenant-academy --user loader --password ${loader} --query "SELECT count() FROM order_events;"`);
      await h.reach(lab, undefined, 300_000);
    }, 1_500_000);
  });
});
