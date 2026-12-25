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

hardTimeout('cozystack-c2-labs-a-e2e', 60 * 60_000);

/** The hint a goal shows for the current facts (its `why`), in Russian, or ''. */
async function why(h: Harness, lab: CozyLab, goal: string): Promise<string> {
  const g = lab.parts.flatMap((p) => p.goals).find((x) => x.id === goal)!;
  return g.why?.({ c: await h.facts(), done: new Map(), now: h.record.clock() })?.ru ?? '';
}

const lab = (id: string, body: (h: Harness) => Promise<void>, timeout = 1_800_000) => describe.skipIf(!enabled)(id, () => {
  const h = harness(id);
  beforeAll(() => h.boot(), 300_000);
  afterAll(() => h.stop());
  it('reaches every goal on the intended path, and a wrong path does not tick its goal', () => body(h), timeout);
});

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
  expect((await h.run('kubectl get hr -n tenant-vellum-orders --show-labels')).out).toContain('apps.cozystack.io/application.name=orders');
  await h.reach(l, 'labels');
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
  await h.until('tenant-vellum-dev', async () => (await h.run('kubectl get ns tenant-vellum-dev')).code === 0, 180_000);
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
