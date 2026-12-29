// Lab checks of modules 1–5 changed in the C2 review round 2026-12-29
// (reviews/C2/round-2026-12-29/fixes-modsa.ru.md), on facts without the platform.
// Each case fails on the code before the fix.
import { describe, expect, it } from 'vitest';
import { C2_LABS } from '../src/blocks/cozystack/c2/labs';
import type { CozyFacts, CozyStepFacts, TypedFact } from '../src/engine/cozystack-kw/lab-types';

const base = (): CozyFacts => ({ nodes: [], tenants: [], apps: [], releases: [], pods: [], pvcs: [], postgres: [], vms: [], dataVolumes: [], storageClasses: [], sql: {}, typed: [], console: { requests: [] }, vmConsole: { sessions: [] } } as unknown as CozyFacts);
const typed = (line: string, out: string, who = 'platform-admin', at = 1): TypedFact => ({ line, out, who, at, exit: 0 });
const goal = (lab: string, id: string) => C2_LABS[lab].parts.flatMap((p) => p.goals).find((g) => g.id === id)!;
const step = (c: CozyFacts): CozyStepFacts => ({ c } as CozyStepFacts);
const ready = { type: 'Ready', status: 'True', reason: '', message: '' };
const app = (kind: string, name: string, ns: string, spec: Record<string, unknown> = {}, ok = true) => ({ kind, name, ns, ready: ok ? ready : null, workloadsReady: null, spec, managers: [] });
const tenant = (name: string, parentNs: string, namespace: string, cpu: string) => ({ name, parentNs, namespace, ready: true, quotas: { cpu }, nsExists: true, nsLabels: {}, quotaObject: null });

describe('ПРА-4/1: c2.trace-app counts every way of reading the HelmRelease by its labels', () => {
  const labels = goal('c2.trace-app', 'labels');
  it('a selection by the label whose output names postgres-orders', () => {
    const c = base();
    c.typed = [typed('kubectl get hr -A -l apps.cozystack.io/application.name=orders', 'NAMESPACE              NAME              AGE   READY   STATUS\ntenant-vellum-orders   postgres-orders   9m    True    Helm install succeeded\n')];
    expect(labels.check(step(c))).toBe(true);
  });
  it('the labels as JSON from a jsonpath', () => {
    const c = base();
    c.typed = [typed("kubectl get hr -n tenant-vellum-orders postgres-orders -o jsonpath='{.metadata.labels}'", '{"apps.cozystack.io/application.group":"apps.cozystack.io","apps.cozystack.io/application.kind":"Postgres","apps.cozystack.io/application.name":"orders"}')];
    expect(labels.check(step(c))).toBe(true);
  });
  it('a selection by another application does not count, and NotFound for `orders` is explained only until the HelmRelease was read', () => {
    const c = base();
    c.typed = [typed('kubectl get hr -n tenant-vellum-orders orders', 'Error from server (NotFound): helmreleases.helm.toolkit.fluxcd.io "orders" not found'), typed('kubectl get hr -A -l apps.cozystack.io/application.name=reports', 'No resources found')];
    expect(labels.check(step(c))).toBe(false);
    expect(labels.why?.(step(c))).toBeTruthy();
    c.typed.push(typed('kubectl get hr -n tenant-vellum-orders postgres-orders', 'NAME              AGE   READY\npostgres-orders   9m    True'));
    expect(labels.why?.(step(c))).toBeUndefined();
  });
});

describe('c2.quota-tickets', () => {
  const tree = () => [tenant('vellum', 'tenant-root', 'tenant-vellum', '44'), tenant('orders', 'tenant-vellum', 'tenant-vellum-orders', '6'), tenant('stand', 'tenant-vellum-orders', 'tenant-vellum-orders-stand', '4'), tenant('nordline', 'tenant-vellum', 'tenant-vellum-nordline', '7'), tenant('analytics', 'tenant-vellum', 'tenant-vellum-analytics', '2')];
  it('ПРА-5/1: the tenant stand does not count when the database orders of Orders was deleted to make room', () => {
    const g = goal('c2.quota-tickets', 'stand-created');
    const c = base();
    c.tenants = tree();
    expect(g.check(step(c))).toBe(false);
    expect(g.why?.(step(c))?.ru).toMatch(/orders/);
    c.apps = [app('Postgres', 'orders', 'tenant-vellum-orders')];
    expect(g.check(step(c))).toBe(true);
  });
  it('ПРА-5/1: the disk does not count when the database shop of Nordline was shrunk or deleted', () => {
    const g = goal('c2.quota-tickets', 'disk-loaded');
    const c = base();
    c.dataVolumes = [{ ns: 'tenant-vellum-nordline', name: 'vm-disk-legacy', phase: 'Succeeded', progress: '100.0%' } as never];
    c.apps = [app('Postgres', 'shop', 'tenant-vellum-nordline', { replicas: 1, resourcesPreset: 't1.medium' })];
    expect(g.check(step(c))).toBe(false);
    expect(g.why?.(step(c))?.ru).toMatch(/shop/);
    c.apps = [app('Postgres', 'shop', 'tenant-vellum-nordline', { replicas: 2, resourcesPreset: 't1.medium' })];
    expect(g.check(step(c))).toBe(true);
  });
  it('ПРА-9/1: a quota of exactly 3 CPU for Analytics explains the init job that it refuses next', () => {
    const g = goal('c2.quota-tickets', 'reports-upgraded');
    const c = base();
    c.tenants = tree().map((x) => (x.name === 'analytics' ? { ...x, quotas: { cpu: '3' } } : x));
    c.apps = [app('Postgres', 'reports', 'tenant-vellum-analytics', { resourcesPreset: 't1.small' }, false)];
    expect(g.why?.(step(c))?.ru).toMatch(/postgres-reports-init-job/);
  });
});

describe('c2.onboard-team', () => {
  const kc = (groups: string[]) => [{ realm: 'cozy', username: 'tomas', enabled: true, groups }];
  it('ПРА-8/2: a refusal typed before tomas lost his group does not show the access is closed', () => {
    const g = goal('c2.onboard-team', 'leaver');
    const c = base();
    c.identities = kc([]);
    c.typed = [typed('kubectl get postgreses -n tenant-vellum-analytics', 'Error from server (Forbidden): … cannot list resource "postgreses"', 'kc:tomas', 1),
      typed("kubectl patch keycloakrealmuser -n cozy-keycloak tomas --type merge -p '{\"spec\":{\"groups\":[]}}'", 'keycloakrealmuser.v1.edp.epam.com/tomas patched', 'platform-admin', 5)];
    expect(g.check(step(c))).toBe(false);
    c.typed.push(typed('kubectl get postgreses -n tenant-vellum-analytics', 'Error from server (Forbidden): … cannot list resource "postgreses"', 'kc:tomas', 9));
    expect(g.check(step(c))).toBe(true);
  });
  it('ФАК-1/m4-3: a RoleBinding of its own name is explained by the access past Keycloak, an edited cozy:tenant one by Helm', () => {
    const g = goal('c2.onboard-team', 'groups');
    const c = base();
    c.typed = [typed('kubectl create rolebinding mira-view -n tenant-vellum-analytics --clusterrole=view --user=mira', 'rolebinding.rbac.authorization.k8s.io/mira-view created')];
    expect(g.why?.(step(c))?.ru).toMatch(/Helm не тронет/);
    c.typed = [typed('kubectl apply -f rb.yaml', 'rolebinding.rbac.authorization.k8s.io/cozy:tenant:admin configured')];
    expect(g.why?.(step(c))?.ru).toMatch(/вернёт их к шаблону/);
  });
});
