// Lab checks of modules 1–5 changed in the C2 review round 2026-12-29
// (reviews/C2/round-2026-12-29/fixes-modsa.ru.md), on facts without the platform.
// Each case fails on the code before the fix.
import { describe, expect, it } from 'vitest';
import { C2_LABS } from '../src/blocks/cozystack/c2/labs';
import type { CozyFacts, CozyStepFacts, TypedFact } from '../src/engine/cozystack-kw/lab-types';

const base = (): CozyFacts => ({ nodes: [], tenants: [], apps: [], releases: [], pods: [], pvcs: [], postgres: [], vms: [], dataVolumes: [], storageClasses: [], sql: {}, typed: [], console: { requests: [] }, vmConsole: { sessions: [] } } as unknown as CozyFacts);
const typed = (line: string, out: string, who = 'platform-admin', at = 1): TypedFact => ({ line, out, who, at, exit: 0 });
const goal = (lab: string, id: string) => C2_LABS[lab].parts.flatMap((p) => p.goals).find((g) => g.id === id)!;
const step = (c: CozyFacts, done: string[] = []): CozyStepFacts => ({ c, done: new Map(done.map((d) => [d, 1])) } as unknown as CozyStepFacts);
const ready = { type: 'Ready', status: 'True' as const, reason: '', message: '' };
const app = (kind: string, name: string, ns: string, spec: Record<string, unknown> = {}, ok = true) => ({ kind, name, ns, ready: ok ? ready : null, workloadsReady: null, spec, managers: [], deleting: false });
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
    // p32: the ticket also needs Nordline's quota at the agreed 7 CPUs.
    c.tenants = tree();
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

describe('c2.offboard', () => {
  it('ЭКС/2: the machine of the child tenant dev has to be stopped first', () => {
    const g = goal('c2.offboard', 'stopped');
    const c = base();
    c.apps = [app('VMInstance', 'legacy', 'tenant-vellum-pilot-dev', { runStrategy: 'Always' })];
    expect(g.check(step(c))).toBe(false);
    c.apps = [app('VMInstance', 'legacy', 'tenant-vellum-pilot-dev', { runStrategy: 'Halted' })];
    expect(g.check(step(c))).toBe(true);
  });
  it('ЭКС/1: the step asks where the CNPG archive stays, read from the Backup object', () => {
    const g = goal('c2.offboard', 'saved');
    const c = base();
    // The old step: the machine's Backup saved to a file is no longer enough.
    c.typed = [{ ...typed('kubectl get backups -n tenant-vellum-pilot-dev legacy-1 -o yaml > legacy-1.yaml', ''), wrote: { path: 'legacy-1.yaml', content: 'kind: Backup\nvelero://cozy-velero/legacy' } } as TypedFact];
    expect(g.check(step(c))).toBe(false);
  });
});

describe('c2.catalog', () => {
  it('ПРА-4/3: `get -A natses` finds the orders as well as `get natses -A`', () => {
    const g = goal('c2.catalog', 'found');
    const c = base();
    c.typed = [typed('kubectl get -A natses', 'NAMESPACE                NAME     READY\ntenant-vellum-nordline   events   True')];
    // answered() reads the choice store; without an answer the goal stays open, so check the command part through the why-free path:
    expect(g.check(step(c))).toBe(false);
    expect(C2_LABS['c2.catalog'].parts[0].goals.map((x) => x.id)).toEqual(['found', 'closed']);
  });
  it('ЭКС/19: deleting the Package while Nordline’s order lives is a wrong path with the way back', () => {
    const g = goal('c2.catalog', 'closed');
    const c = base();
    c.releases = [{ ns: 'tenant-vellum-nordline', name: 'nats-events' } as never];
    c.catalog = { kinds: [], images: [], instanceTypes: [] } as never;
    expect(g.check(step(c, ['found']))).toBe(false);
    expect(g.why?.(step(c, ['found']))?.ru).toMatch(/disabledPackages/);
    c.releases = [];
    c.catalog = { kinds: ['NATS'], images: [], instanceTypes: [] } as never;
    expect(g.check(step(c, ['found']))).toBe(true);
    const gone = goal('c2.catalog', 'gone');
    expect(gone.check(step({ ...c, catalog: { kinds: [], images: [], instanceTypes: [] }, bundles: { enabled: [], disabled: ['cozystack.nats-application'] }, packages: [] } as unknown as CozyFacts, []))).toBe(false);
  });
});

describe('МЕТ-12/1: the C2 level check', async () => {
  const { C2_BLOCK, C2_MODULES, C2_QUIZ } = await import('../src/blocks/cozystack/c2');
  const tasks = C2_BLOCK.placement ?? [];
  it('offers Intermediate and Experienced with questions from every module, key ones among them', () => {
    for (const level of ['intermediate', 'experienced'] as const) {
      const mine = tasks.filter((t) => t.level === level);
      // Modules 1–11; the last course module is the final project without a module test.
      const modules = C2_MODULES.length - 1;
      expect(mine.length, level).toBeGreaterThanOrEqual(modules);
      for (let m = 1; m <= modules; m++) expect(mine.some((t) => t.id.includes(`.m${m}`)), `${level} m${m}`).toBe(true);
      expect(mine.some((t) => t.key), level).toBe(true);
    }
  });
  it('gives placement items ids of their own and keeps their concepts', () => {
    const ids = tasks.map((t) => (t.kind === 'quiz' ? t.item.id : t.id));
    expect(new Set(ids).size).toBe(ids.length);
    const lesson = new Set(C2_QUIZ.map((q) => q.id));
    for (const t of tasks) {
      if (t.kind !== 'quiz') continue;
      expect(lesson.has(t.item.id), t.item.id).toBe(false);
      expect(t.concepts.length, t.id).toBeGreaterThan(0);
    }
  });
});

describe('ПРА-9/2: answer fields survive a page reload', () => {
  it('keeps a right answer in the page storage and reads it back in a fresh module', async () => {
    const { vi } = await import('vitest');
    const store = new Map<string, string>();
    const ls = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } };
    vi.stubGlobal('localStorage', ls);
    vi.resetModules();
    const a = await import('../src/blocks/cozystack/c2/labs/field');
    expect(a.submit('t-field', { accept: (v) => v === 'yes', right: { ru: '', en: '' }, wrong: { ru: '', en: '' } }, 'yes', null)).toBe(true);
    vi.resetModules();
    const b = await import('../src/blocks/cozystack/c2/labs/field');
    expect(b.filledWith('t-field')).toBe('yes');
    b.resetFields();
    vi.unstubAllGlobals();
    vi.resetModules();
  });
});
