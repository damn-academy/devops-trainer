// The C2 labs of modules 1–4 and 6 end to end on the in-tab Cozystack under
// Node, one `describe` per lab keyed by its id: the platform boots fresh for
// the lab (as a direct link does), the lab's `prepare` and `setup` run as the
// stage runs them, the intended path goes through the learner's doors (the
// terminal as the chosen identity, the answer fields of the steps), every goal
// ticks, and one wrong path does not tick its goal and gets its hint.
// Run one lab per process, under the shared lock:
//
//   COZYSTACK_KW=/w/kw flock /w/heavy.lock nice -n 10 npx vitest run tests/cozystack-c2-labs-a-e2e.test.ts -t c2.trace-app --maxWorkers=1

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { CozyLab } from '../src/engine/cozystack-kw/lab-types';
import { enabled, harness, type Harness } from './cozystack-c1-labs-harness';
import { hardTimeout } from './heavy-timeout';

/** The C2 walk (cozystack-c2-walk-e2e.test.ts) imports this file for its lab bodies and runs them in course order on one platform. */
export const C2_WALK = !!process.env.C2_WALK;
if (!C2_WALK) hardTimeout('cozystack-c2-labs-a-e2e', 60 * 60_000);

/** The hint a goal shows for the current facts (its `why`), in Russian, or ''. */
async function why(h: Harness, lab: CozyLab, goal: string): Promise<string> {
  const g = lab.parts.flatMap((p) => p.goals).find((x) => x.id === goal)!;
  return g.why?.({ c: await h.facts(), done: new Map(), now: h.record.clock() })?.ru ?? '';
}

/** The body of each lab, by id, for the walk. */
export const BODIES_A = new Map<string, { body: (h: Harness) => Promise<void>; timeout: number }>();

const lab = (id: string, body: (h: Harness) => Promise<void>, timeout = 1_800_000) => {
  BODIES_A.set(id, { body, timeout });
  if (C2_WALK) return;
  describe.skipIf(!enabled)(id, () => {
    const h = harness(id);
    beforeAll(() => h.boot(), 300_000);
    afterAll(() => h.stop());
    it('reaches every goal on the intended path, and a wrong path does not tick its goal', () => body(h), timeout);
  });
};

lab('c2.trace-app', async (h) => {
  const l = await h.start('c2.trace-app');
  expect(h.home.identity).toBe('platform-admin');
  // Wrong path for the first goal: the table without -o yaml shows no chartRef.
  expect((await h.run('kubectl get applicationdefinitions postgres')).out).toMatch(/^postgres\s/m);
  expect(await h.holds(l, 'chart')).toBe(false);
  expect(await why(h, l, 'chart')).toContain('-o yaml');
  // transcripts/01: «Postgres -> chart {"kind":"ExternalArtifact","name":"cozystack-postgres-application-default-postgres","namespace":"cozy-system"}»
  expect((await h.run('kubectl get applicationdefinitions postgres -o yaml')).out).toContain('cozystack-postgres-application-default-postgres');
  await h.reach(l, 'chart');
  // Wrong path: a HelmRelease named orders does not exist.
  expect((await h.run('kubectl get hr -n tenant-vellum-orders orders')).out).toMatch(/NotFound|not found/);
  expect(await h.holds(l, 'labels')).toBe(false);
  expect(await why(h, l, 'labels')).toContain('prefix');
  // ПРА-4/1: the selection by the label counts as well as --show-labels.
  expect((await h.run('kubectl get hr -A -l apps.cozystack.io/application.name=orders')).out).toMatch(/tenant-vellum-orders\s+postgres-orders\s/);
  await h.reach(l, 'labels');
  expect((await h.run('kubectl get hr -n tenant-vellum-orders --show-labels')).out).toContain('apps.cozystack.io/application.name=orders');
  expect((await h.run('kubectl get packages')).out).toMatch(/^cozystack\.postgres-operator\s+default\s+True/m);
  expect(await h.answer(l, 'c2-trace-package', 'cozystack.postgres')).toBe(false);
  expect(await h.answer(l, 'c2-trace-package', 'cozystack.postgres-operator')).toBe(true);
  expect((await h.run('kubectl get hr -n cozy-postgres-operator')).out).toMatch(/^postgres-operator\s.*True/m);
  await h.reach(l, 'package');
  const clusters = (await h.run('kubectl get clusters.postgresql.cnpg.io -n tenant-vellum-orders')).out;
  const primary = /\s(postgres-orders-\d+)\s*$/m.exec(clusters)?.[1];
  expect(primary, clusters).toBeTruthy();
  const other = primary === 'postgres-orders-1' ? 'postgres-orders-2' : 'postgres-orders-1';
  expect(await h.answer(l, 'c2-trace-primary', other)).toBe(false);
  expect(await h.answer(l, 'c2-trace-primary', primary!)).toBe(true);
  await h.reach(l);
}, 900_000);

lab('c2.stuck-package', async (h) => {
  const l = await h.start('c2.stuck-package');
  // golden 06: «cozy-keycloak keycloak … failed early due to stalled resources: [StatefulSet/cozy-keycloak/keycloak status: 'Failed']»
  const stuck = (await h.run('kubectl get hr -A')).out;
  expect(stuck).toMatch(/cozy-keycloak\s+keycloak\s.*failed early due to stalled resources/);
  expect(stuck).toMatch(/cozy-system\s+application-definition-crd\s.*dependency 'cozy-keycloak\/keycloak' is not ready/);
  // Wrong path: restarting cozystack-api.
  await h.run('kubectl rollout restart deployment -n cozy-system cozystack-api');
  expect(await why(h, l, 'root')).toContain('cozystack-api');
  expect(await h.answer(l, 'c2-stuck-root', 'cozy-system/cozystack-api')).toBe(false);
  expect(await h.answer(l, 'c2-stuck-root', 'cozy-keycloak/keycloak')).toBe(true);
  await h.reach(l, 'root');
  // golden 06: «FailedBinding keycloak-db-1 no persistent volumes available for this claim and no storage class is set»
  await h.until('the claim event', async () => (await h.run('kubectl get events -n cozy-keycloak --field-selector involvedObject.name=keycloak-db-1')).out.includes('no storage class is set'), 120_000);
  await h.reach(l, 'cause');
  expect(await h.holds(l, 'fixed')).toBe(false);
  expect((await h.run('kubectl annotate storageclass local storageclass.kubernetes.io/is-default-class=true --overwrite')).code).toBe(0);
  await h.reach(l, undefined, 900_000);
  expect((await h.run('kubectl get packages')).out).not.toMatch(/\sFalse\s/);
}, 1_800_000);

lab('c2.tenant-tree', async (h) => {
  const l = await h.start('c2.tenant-tree');
  expect(h.home.identity).toBe('vellum-super-admin');
  h.fill('tree.yaml', { 'services.loadbalancers': '"0"', host: 'nordline.example.net' });
  expect((await h.run('kubectl apply -f tree.yaml')).out).toContain('tenant.apps.cozystack.io/nordline created');
  await h.reach(l, 'nordline', 300_000);
  // Wrong path: dev created as vellum in vellum's namespace becomes tenant-vellum-dev.
  h.home.files['dev-wrong.yaml'] = h.home.files['dev.yaml'].replace(/namespace: ""[^\n]*/, 'namespace: tenant-vellum');
  expect((await h.run('kubectl apply -f dev-wrong.yaml')).out).toContain('tenant.apps.cozystack.io/dev created');
  await h.until('tenant-vellum-dev', async () => (await h.facts()).tenants.some((x) => x.namespace === 'tenant-vellum-dev'), 180_000);
  expect(await h.holds(l, 'dev')).toBe(false);
  expect(await why(h, l, 'dev')).toContain('tenant-vellum-dev');
  expect((await h.run('kubectl delete tenants -n tenant-vellum dev')).code).toBe(0);
  h.as('nordline-super-admin');
  h.fill('dev.yaml', { namespace: 'tenant-vellum-nordline' });
  expect((await h.run('kubectl apply -f dev.yaml')).out).toContain('tenant.apps.cozystack.io/dev created');
  // golden 01: the customer cannot list the parent's tenants.
  expect((await h.run('kubectl get tenants -n tenant-vellum')).out).toContain('cannot list resource "tenants"');
  await h.reach(l, 'dev', 300_000);
  h.as('vellum-super-admin');
  // golden 01: «tenant-quota-allocated … limits.cpu: …/32»
  await h.until('pool 32', async () => /tenant-quota-allocated\s.*limits\.cpu: \S+\/32\b/.test((await h.run('kubectl get resourcequota -n tenant-vellum')).out), 240_000);
  expect(await h.answer(l, 'c2-tree-pool', '44')).toBe(false);
  expect(await h.answer(l, 'c2-tree-pool', '32')).toBe(true);
  await h.reach(l, 'pool');
  h.as('nordline-super-admin');
  // golden 01: «requested 5 exceeds the remaining "cpu" quota of 4 of the tenant owning namespace …»
  expect((await h.run('kubectl apply -f staging.yaml')).out).toContain('requested 5 exceeds the remaining "cpu" quota of 4 of the tenant owning namespace tenant-vellum-nordline (it allows 6, 2 already allocated to other sub-tenants, 0 currently in use by its pool)');
  expect(await h.answer(l, 'c2-tree-left', '5')).toBe(false);
  expect(await h.answer(l, 'c2-tree-left', '4')).toBe(true);
  await h.reach(l);
}, 1_200_000);

lab('c2.offboard', async (h) => {
  const l = await h.start('c2.offboard');
  expect(h.home.identity).toBe('vellum-super-admin');
  // Wrong path: the namespace by hand (a server-side dry run, so the tenant stays for the rest of the walk).
  await h.run('kubectl delete ns tenant-vellum-pilot --dry-run=server');
  expect(await why(h, l, 'stopped')).toContain('объект Tenant');
  expect((await h.run('kubectl patch vminstances.apps.cozystack.io -n tenant-vellum-pilot-dev legacy --type=merge -p \'{"spec":{"runStrategy":"Halted"}}\'')).code).toBe(0);
  await h.reach(l, 'stopped');
  expect((await h.run('kubectl apply -f db-last.yaml')).out).toContain('backupjob.backups.cozystack.io/db-last created');
  await h.reach(l, 'last-backup', 900_000);
  // golden 03: «legacy-1  VMInstance  velero://cozy-velero/tenant-c2rec-acme.legacy-1-kszv6»;
  // strategy-cnpg-default.yaml: destinationPath s3://<bucket>/<namespace>/<app>/.
  const backupsYaml = (await h.run('kubectl get backups.backups.cozystack.io -n tenant-vellum-pilot -o yaml')).out;
  const archive = /cnpg\.io\/destination-path: (s3:\/\/[^/\s]+\/tenant-vellum-pilot\/db\/)/.exec(backupsYaml)?.[1];
  expect(archive, backupsYaml.slice(0, 4000)).toBeTruthy();
  expect(await h.answer(l, 'c2-offboard-where', 'в тенанте')).toBe(false);
  expect(await h.answer(l, 'c2-offboard-where', archive!)).toBe(true);
  expect(await h.answer(l, 'c2-offboard-why', 'потому что тенант удалят')).toBe(false);
  expect(await h.answer(l, 'c2-offboard-why', 'объекты Backup лежат в пространстве имён тенанта и удаляются вместе с ним')).toBe(true);
  await h.reach(l, 'saved');
  // p34 Горан: the label comes off last, as lesson 12 teaches, just before the deletion.
  // golden 10: «ValidatingAdmissionPolicy 'cozystack-no-delete-guardrail' with binding 'cozystack-no-delete-guardrail' denied request: Deletion blocked: …»
  expect((await h.run('kubectl delete postgres -n tenant-vellum-pilot db')).out).toContain("ValidatingAdmissionPolicy 'cozystack-no-delete-guardrail' with binding 'cozystack-no-delete-guardrail' denied request: Deletion blocked: object carries platform.cozystack.io/no-delete=true");
  expect(await h.holds(l, 'unlabelled')).toBe(false);
  expect((await h.run('kubectl label postgres -n tenant-vellum-pilot db platform.cozystack.io/no-delete-')).code).toBe(0);
  await h.reach(l, 'unlabelled');
  expect((await h.run('kubectl delete tenants -n tenant-vellum pilot')).out).toContain('tenant.apps.cozystack.io "pilot" deleted');
  await h.reach(l, undefined, 900_000);
  // golden 12: «no tenant-c2rec-acme* namespaces» (the facts read the namespaces as the platform)
  expect((await h.run('kubectl get tenants -n tenant-vellum')).out).not.toMatch(/^pilot\s/m);
  expect((await h.facts()).tenants.some((x) => x.namespace.startsWith('tenant-vellum-pilot'))).toBe(false);
  // ЭКС/1: the CNPG strategy leaves the Barman archive in the platform bucket (backup_controller.go:254–262).
  const { databaseBackups } = await import('../src/engine/cozystack-kw/state/backup-data');
  expect(databaseBackups().some((b) => b.cluster === 'tenant-vellum-pilot/postgres-db')).toBe(true);
}, 2_400_000);

lab('c2.quota-tickets', async (h) => {
  const l = await h.start('c2.quota-tickets');
  expect(h.home.identity).toBe('vellum-super-admin');
  // Ticket 1. transcripts/10: the preflight job's pod is refused by the quota.
  await h.until('the preflight refusal', async () => /postgres-reports-preflight[\s\S]*exceeded quota|exceeded quota[\s\S]*preflight/.test((await h.run('kubectl get events -n tenant-vellum-analytics --sort-by=.lastTimestamp')).out), 600_000);
  await h.reach(l, 'reports-found');
  // Wrong path: vellum's own quota lives in tenant-root.
  expect((await h.run('kubectl patch tenants -n tenant-root vellum --type=merge -p \'{"spec":{"resourceQuotas":{"cpu":"50"}}}\'')).out).toMatch(/forbidden/i);
  expect(await why(h, l, 'reports-upgraded')).toContain('tenant-root');
  expect((await h.run('kubectl patch tenants.apps.cozystack.io -n tenant-vellum analytics --type=merge -p \'{"spec":{"resourceQuotas":{"cpu":"4"}}}\'')).code).toBe(0);
  await h.reach(l, 'reports-upgraded', 900_000);
  // Ticket 2. stand-luks-2026-12-24/06: «Running=False ErrExceededQuota: Error starting pod 'importer-prime-…'».
  // Wrong path: a tenant role may not read DataVolumes (tenant roles of 1.8.0), the events of the namespace it may.
  expect((await h.run('kubectl get dv -n tenant-vellum-nordline vm-disk-legacy -o yaml')).out).toContain('cannot get resource "datavolumes"');
  await h.until('the importer refusal', async () => /ErrExceededQuota/.test((await h.run('kubectl get events -n tenant-vellum-nordline --sort-by=.lastTimestamp')).out), 600_000);
  await h.reach(l, 'disk-found');
  expect((await h.run('kubectl patch tenants.apps.cozystack.io -n tenant-vellum nordline --type=merge -p \'{"spec":{"resourceQuotas":{"cpu":"7"}}}\'')).code).toBe(0);
  await h.reach(l, 'disk-loaded', 900_000);
  // Ticket 3. golden 01 form: «requested 4 exceeds the remaining "cpu" quota of 3 of the tenant owning namespace tenant-vellum-orders (it allows 4, 0 already allocated to other sub-tenants, 1 currently in use by its pool)»
  expect((await h.run('kubectl apply -f stand.yaml')).out).toMatch(/requested 4 exceeds the remaining "cpu" quota of 3 of the tenant owning namespace tenant-vellum-orders/);
  await h.reach(l, 'stand-refused');
  expect((await h.run('kubectl patch tenants.apps.cozystack.io -n tenant-vellum orders --type=merge -p \'{"spec":{"resourceQuotas":{"cpu":"8"}}}\'')).code).toBe(0);
  await h.until('orders raised', async () => (await h.run('kubectl apply -f stand.yaml')).out.includes('tenant.apps.cozystack.io/stand created'), 180_000);
  await h.reach(l, undefined, 600_000);
}, 2_400_000);

lab('c2.onboard-team', async (h) => {
  const l = await h.start('c2.onboard-team');
  expect(h.home.identity).toBe('platform-admin');
  const groups = (user: string, list: string[]) => h.run(`kubectl patch keycloakrealmuser -n cozy-keycloak ${user} --type merge -p '${JSON.stringify({ spec: { groups: list } })}'`);
  // Wrong path: a RoleBinding by hand.
  expect((await h.run('kubectl create rolebinding mira-view -n tenant-vellum-analytics --clusterrole=view --user=mira')).out).toContain('rolebinding.rbac.authorization.k8s.io/mira-view created');
  expect(await why(h, l, 'groups')).toContain('мимо групп Keycloak');
  await h.run('kubectl delete rolebinding -n tenant-vellum-analytics mira-view');
  // golden 09: «kubectl patch keycloakrealmuser … --type merge -p '{"spec":{"groups":[…]}}'» → «… patched»
  for (const [user, level] of [['mira', 'view'], ['tomas', 'use'], ['kai', 'admin']]) expect((await groups(user, [`tenant-vellum-analytics-${level}`])).out).toContain(`keycloakrealmuser.v1.edp.epam.com/${user} patched`);
  await h.reach(l, 'groups', 120_000);
  // golden 02 matrix: view no/no, use no/no, admin yes/no; the console by SubjectAccessReview false/true/true.
  for (const [user, level, order, console] of [['mira', 'view', 'no', 'false'], ['tomas', 'use', 'no', 'true'], ['kai', 'admin', 'yes', 'true']]) {
    h.as(`kc:${user}`);
    expect((await h.run('kubectl auth can-i create postgreses.apps.cozystack.io -n tenant-vellum-analytics')).out.trim()).toBe(order);
    expect((await h.run('kubectl auth can-i create tenants.apps.cozystack.io -n tenant-vellum-analytics')).out.trim()).toBe('no');
    // golden 02:68–79: can-i with --subresource=console answered no on every level, while the SubjectAccessReview below says true from use.
    expect((await h.run('kubectl auth can-i get virtualmachineinstances.subresources.kubevirt.io --subresource=console -n tenant-vellum-analytics')).out.trim().split('\n')[0], user).toBe('no');
    h.as('platform-admin');
    // p32 Нино: mira's review from the file, tomas's and kai's through a pipe that prints only the answer line.
    // p36 Ханна: the review with -o jsonpath, as the lesson before shows it, counts too.
    if (user === 'mira') expect((await h.run("kubectl create -f sar.yaml -o jsonpath='{.status.allowed}'")).out.trim()).toBe(console);
    else expect((await h.run(`sed 's/mira/${user}/; s/-view/-${level}/' sar.yaml | kubectl create -f - -o yaml | grep allowed`)).out).toMatch(new RegExp(`^\\s*allowed: ${console}$`, 'm'));
  }
  await h.reach(l, 'checked');
  // Wrong path: the contractor in Nordline's own admin group sees the whole customer.
  await groups('sam', ['tenant-vellum-nordline-admin']);
  await h.until('sam in nordline-admin', async () => (await h.facts()).identities?.find((i) => i.username === 'sam')?.groups.includes('tenant-vellum-nordline-admin'), 60_000);
  expect(await why(h, l, 'contractor')).toContain('tenant-vellum-nordline-dev-admin');
  await groups('sam', ['tenant-vellum-nordline-dev-admin']);
  await h.until('sam in dev-admin', async () => (await h.facts()).identities?.find((i) => i.username === 'sam')?.groups.join() === 'tenant-vellum-nordline-dev-admin', 60_000);
  h.as('kc:sam');
  expect((await h.run('kubectl get postgreses -n tenant-vellum-nordline-dev')).out).toContain('No resources found');
  expect((await h.run('kubectl get postgreses -n tenant-vellum-nordline')).out).toContain('cannot list resource "postgreses"');
  await h.reach(l, 'contractor');
  h.as('kc:tomas');
  // On the course platform the database reports of module 3 is listed; what matters is that tomas may list (C2 walk).
  expect((await h.run('kubectl get postgreses -n tenant-vellum-analytics')).out).toMatch(/No resources found|^NAME\s+READY/m);
  h.as('platform-admin');
  // p32 Нино: both steps of the leaver in one patch, as the step advises; tomas stays chosen and is refused at the login.
  expect((await h.run(`kubectl patch keycloakrealmuser -n cozy-keycloak tomas --type merge -p '{"spec":{"groups":[],"enabled":false}}'`)).out).toContain('keycloakrealmuser.v1.edp.epam.com/tomas patched');
  await h.until('tomas disabled without groups', async () => { const me = (await h.facts()).identities?.find((i) => i.username === 'tomas'); return !!me && !me.enabled && me.groups.length === 0; }, 60_000);
  h.as('kc:tomas');
  const refused = await h.run('kubectl get postgreses -n tenant-vellum-analytics');
  expect(refused.out).toContain('Account is disabled, contact your administrator.');
  expect(refused.out).not.toMatch(/^NAME\s+READY/m);
  await h.reach(l);
  // p36 Ханна: a RoleBinding that gives tomas access back after the goal ticked is reported next to the step.
  h.as('platform-admin');
  const watchOf = (l.parts.flatMap((p) => p.body) as unknown as { watch?: { test: (f: unknown) => { ru: string } | undefined } }[]).find((b) => b && typeof b === 'object' && 'watch' in b)!.watch!;
  const seen = async () => watchOf.test({ c: await h.facts(), done: new Map([['leaver', 1]]), now: h.record.clock() })?.ru ?? '';
  expect(await seen()).toBe('');
  expect((await h.run('kubectl create rolebinding tomas-view -n tenant-vellum-analytics --clusterrole=view --user=https://keycloak.example.org/realms/cozy#tomas')).out).toContain('rolebinding.rbac.authorization.k8s.io/tomas-view created');
  await h.until('the watch sees tomas-view', async () => /RoleBinding `tomas-view`/.test(await seen()), 60_000);
}, 2_400_000);

lab('c2.backup-policy', async (h) => {
  const l = await h.start('c2.backup-policy');
  expect(h.home.identity).toBe('nordline-super-admin');
  const plan = (kind: string, app: string, cron: string) => h.home.files['plan.yaml'].replace('name: shop-nightly', `name: ${app}-nightly`).replace('kind: Postgres', `kind: ${kind}`).replace('name: shop', `name: ${app}`).replace(/cron: ""[^\n]*/, `cron: "${cron}"`);
  // Wrong path: the schedule in local time; workshop-2026-12-23/14-plan-utc.txt: a Plan's cron is UTC.
  h.home.files['plan-local.yaml'] = plan('Postgres', 'shop', '0 2 * * *');
  expect((await h.run('kubectl apply -f plan-local.yaml')).out).toContain('plan.backups.cozystack.io/shop-nightly created');
  await h.until('the plan in the facts', async () => (await h.facts()).plans?.some((p) => p.name === 'shop-nightly'), 60_000);
  expect(await why(h, l, 'plans')).toContain('05:00');
  // Wrong path: the customer's zone in the schedule; stand-c2-2026-12-30/09: the controller's image has no time zone
  // database, the plan never fires and gets no status.
  h.home.files['plan-zone.yaml'] = plan('Postgres', 'shop', 'CRON_TZ=Etc/GMT-3 0 2 * * *');
  expect((await h.run('kubectl apply -f plan-zone.yaml')).code).toBe(0);
  await h.until('the zone plan in the facts', async () => (await h.facts()).plans?.some((p) => p.name === 'shop-nightly' && p.cron.startsWith('CRON_TZ=')), 60_000);
  expect(await why(h, l, 'plans')).toContain('unknown time zone Etc/GMT-3');
  expect((await h.run("kubectl get plan -n tenant-vellum-nordline shop-nightly -o jsonpath='{.status}'")).out.trim()).toBe('');
  for (const [kind, app] of [['Postgres', 'shop'], ['Redis', 'cache'], ['VMInstance', 'legacy']]) {
    h.home.files[`plan-${app}.yaml`] = plan(kind, app, '0 23 * * *');
    expect((await h.run(`kubectl apply -f plan-${app}.yaml`)).code).toBe(0);
  }
  await h.reach(l, 'plans');
  // Wrong path: workshop-labs-2026-12-24/01: «BackupClass "default" not found; the platform may still be bootstrapping», no phase.
  h.home.files['backup-wrong.yaml'] = h.home.files['backup.yaml'].replace('backupClassName: cozy-default', 'backupClassName: default').replace('name: shop-first', 'name: shop-wrong');
  await h.run('kubectl apply -f backup-wrong.yaml');
  await h.until('BackupClassNotFound', async () => (await h.facts()).backupJobs?.some((j) => j.name === 'shop-wrong' && j.reason === 'BackupClassNotFound'), 120_000);
  expect(await why(h, l, 'first')).toContain('immutable');
  for (const [kind, app] of [['Postgres', 'shop'], ['Redis', 'cache'], ['VMInstance', 'legacy']]) {
    h.home.files[`first-${app}.yaml`] = h.home.files['backup.yaml'].replace('name: shop-first', `name: ${app}-first`).replace('kind: Postgres', `kind: ${kind}`).replace('name: shop', `name: ${app}`);
    expect((await h.run(`kubectl apply -f first-${app}.yaml`)).code).toBe(0);
  }
  await h.reach(l, 'first', 1_200_000);
  // redisstrategy_controller.go: the Backup records the object key <ns>/<app>/<job>.rdb.
  expect((await h.run('kubectl get backups -n tenant-vellum-nordline cache-first -o yaml')).out).toContain('redis.strategy.backups.cozystack.io/object: tenant-vellum-nordline/cache/cache-first.rdb');
  expect(await h.pick(l, 'c2.backup-policy/velero', 1)).toBe(false);
  expect(await h.pick(l, 'c2.backup-policy/velero', 0)).toBe(true);
  expect(await h.pick(l, 'c2.backup-policy/redis', 0)).toBe(true);
  await h.reach(l);
}, 2_400_000);

lab('c2.restore-deleted', async (h) => {
  const l = await h.start('c2.restore-deleted');
  expect(h.home.identity).toBe('nordline-super-admin');
  // golden 03: the restore into the deleted app fails at once.
  await h.run('kubectl apply -f restore.yaml');
  // kubectl wraps the long message over two lines of YAML, so the check joins the lines.
  await h.until('shop-back failed', async () => /target Postgres application not found: tenant-vellum-nordline\/shop \(deploy it before requesting a copy restore\)/.test((await h.run('kubectl get restorejob -n tenant-vellum-nordline shop-back -o yaml')).out.replace(/\s+/g, ' ')), 120_000);
  expect(await h.answer(l, 'c2-restore-reason', 'сеть')).toBe(false);
  expect(await h.answer(l, 'c2-restore-reason', 'целевое приложение не найдено, его удалили')).toBe(true);
  await h.reach(l, 'reason');
  expect((await h.run('kubectl apply -f shop.yaml')).out).toContain('postgres.apps.cozystack.io/shop created');
  await h.until('shop ready', async () => /^shop\s+True/m.test((await h.run('kubectl get postgres -n tenant-vellum-nordline')).out), 600_000);
  h.home.files['restore-2.yaml'] = h.home.files['restore.yaml'].replace('name: shop-back', 'name: shop-back-2');
  await h.run('kubectl apply -f restore-2.yaml');
  await h.reach(l, 'shop-restored', 1_200_000);
  // golden 03: «3» (the facts count the rows as the platform; a tenant may not exec into pods)
  expect((await h.facts()).sql['tenant-vellum-nordline/postgres-shop']?.orders).toBe(3);
  // Wrong path: another name in the same namespace (velero strategy of 1.8.0 refuses it).
  h.home.files['restore-rename.yaml'] = `apiVersion: backups.cozystack.io/v1alpha1\nkind: RestoreJob\nmetadata:\n  name: legacy-renamed\n  namespace: tenant-vellum-nordline\nspec:\n  backupRef:\n    name: legacy-1\n  targetApplicationRef:\n    apiGroup: apps.cozystack.io\n    kind: VMInstance\n    name: legacy-copy\n`;
  await h.run('kubectl apply -f restore-rename.yaml');
  await h.until('rename refused', async () => (await h.facts()).restoreJobs?.some((j) => j.name === 'legacy-renamed' && j.phase === 'Failed'), 120_000);
  expect(await why(h, l, 'vm-copy')).toContain('targetNamespace');
  h.fill('restore-vm.yaml', { targetNamespace: 'tenant-vellum-nordline-dev' });
  await h.run('kubectl apply -f restore-vm.yaml');
  await h.reach(l, 'vm-copy', 1_200_000);
  h.home.files['restore-orders.yaml'] = h.home.files['restore-vm.yaml'].replace('name: legacy-to-dev', 'name: legacy-to-orders').replace('tenant-vellum-nordline-dev', 'tenant-vellum-orders');
  await h.run('kubectl apply -f restore-orders.yaml');
  // golden 03: «target namespace "tenant-c2rec-orders" is not within tenant "tenant-c2rec-acme"; a cross-tenant restore is not allowed»
  await h.reach(l, undefined, 300_000);
}, 2_400_000);
