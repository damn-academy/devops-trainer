import { describe, expect, it } from 'vitest';
import { helmValues, manifestIdentity, mergeValues, platformValues, releaseAnnotations } from '../src/engine/cozystack-kw/helm-render';
import { Kube } from '../src/engine/cozystack-kw/client';
import { parse } from 'yaml';

describe('Helm values and release ownership', () => {
  it('merges maps, replaces arrays and preserves explicit nulls without mutating defaults', () => {
    const base = { users: { alice: { readonly: false } }, list: [1, 2], size: '10Gi' };
    expect(mergeValues(base, { users: { bob: {} }, list: [3], size: null })).toEqual({ users: { alice: { readonly: false }, bob: {} }, list: [3], size: null });
    expect(base.list).toEqual([1, 2]);
  });
  it('loads valuesFrom in order with inline values taking precedence', async () => {
    const kube = new Kube(async (path) => new Response(JSON.stringify(path.endsWith('/one')
      ? { data: { 'values.yaml': btoa('users:\n  alice: {}\nsize: 20Gi') } }
      : { data: { custom: 'replicas: 3\nsize: 30Gi' } })));
    const values = await helmValues(kube, { metadata: { namespace: 'tenant-a' }, spec: {
      valuesFrom: [{ kind: 'Secret', name: 'one' }, { kind: 'ConfigMap', name: 'two', valuesKey: 'custom' }], values: { size: '40Gi' },
    } }, { _cluster: { 'root-host': 'example.org' } });
    expect(values).toEqual({ _cluster: { 'root-host': 'example.org' }, users: { alice: {} }, replicas: 3, size: '40Gi' });
  });
  it('ignores only an optional absent values source', async () => {
    const kube = new Kube(async () => new Response('{}', { status: 404 }));
    const hr = { metadata: { namespace: 'tenant-a' }, spec: { valuesFrom: [{ kind: 'Secret', name: 'missing', optional: true }] } };
    expect(await helmValues(kube, hr)).toEqual({});
    hr.spec.valuesFrom[0].optional = false;
    await expect(helmValues(kube, hr)).rejects.toThrow('Secret/missing not found');
  });
  it('preserves hooks while adding the annotations used by the credentials API', () => {
    const doc = 'apiVersion: v1\nkind: Secret\nmetadata:\n  name: credentials\n  annotations:\n    helm.sh/hook: post-install\n';
    const result = releaseAnnotations(doc, { metadata: { name: 'postgres-orders', namespace: 'tenant-academy' } });
    expect(parse(result).metadata.annotations).toEqual({ 'helm.sh/hook': 'post-install', 'meta.helm.sh/release-name': 'postgres-orders', 'meta.helm.sh/release-namespace': 'tenant-academy' });
    expect(manifestIdentity(doc, 'tenant-academy')).toBe(manifestIdentity(result, 'tenant-academy'));
  });
  it('renders releases as on a platform with Keycloak sign-in, so the info chart creates no tenant token Secret', () => {
    // packages/extra/info/templates/serviceaccount.yaml renders the Secret
    // tenant-<name> of type kubernetes.io/service-account-token only when
    // _cluster.oidc-enabled is not "true".
    const published = { _cluster: { 'root-host': 'example.org', 'oidc-enabled': 'false' }, _namespace: { host: 'example.org' } };
    const values = platformValues(published);
    expect(values._cluster).toEqual({ 'root-host': 'example.org', 'oidc-enabled': 'true' });
    expect(values._namespace).toEqual({ host: 'example.org' });
    expect(published._cluster['oidc-enabled']).toBe('false');
    expect(platformValues(undefined)._cluster['oidc-enabled']).toBe('true');
  });
});

describe('YAML for kube.wasm', () => {
  it('keeps the chart\'s quoted on, off, yes and no strings when it adds the release annotations (log_lock_waits: "on")', () => {
    const doc = 'apiVersion: postgresql.cnpg.io/v1\nkind: Cluster\nmetadata:\n  name: postgres-orders\nspec:\n  postgresql:\n    parameters:\n      "log_lock_waits": "on"\n      "max_connections": "500"\n      "x": "off"\n';
    const out = releaseAnnotations(doc, { metadata: { name: 'postgres-orders', namespace: 'tenant-academy' } });
    // YAML 1.1, as sigs.k8s.io/yaml in kubectl reads it: a plain on would be the boolean true.
    expect(parse(out, { version: '1.1' }).spec.postgresql.parameters).toEqual({ log_lock_waits: 'on', max_connections: '500', x: 'off' });
  });
});

describe('chart versions as helm-controller reports them', () => {
  it('keeps a recorded digest and gives other charts a 0.0.0+<12 hex> digest that Chart.yaml renders with', async () => {
    const { chartRevision, renderChart } = await import('../src/engine/cozystack-kw/helm-render');
    // goldens 03-postgres.txt: chart postgres@0.0.0+746fab0ad290, WorkloadMonitor VERSION 0.0.0+746fab0ad290.
    expect(await chartRevision({ prefix: 'postgres-', manifest: '', version: '0.0.0+746fab0ad290', files: {} })).toBe('0.0.0+746fab0ad290');
    const chart = { prefix: 'kubernetes-', manifest: '', files: { 'Chart.yaml': btoa('apiVersion: v2\nname: kubernetes\nversion: 0.0.0 # Placeholder\n'), 'values.yaml': btoa('version: v1.35\n') } };
    const v = await chartRevision(chart);
    expect(v).toMatch(/^0\.0\.0\+[0-9a-f]{12}$/);
    expect(await chartRevision(chart)).toBe(v);
    let sent: { files: Record<string, string> } | undefined;
    (globalThis as { cozyWasm?: unknown }).cozyWasm = { renderChart: (input: string) => { sent = JSON.parse(input); return ''; } };
    try {
      await renderChart(new Kube(async () => Response.json({})), { metadata: { name: 'kubernetes-front', namespace: 'tenant-academy' }, spec: {} }, chart, { defaultValues: {} } as never);
    } finally { delete (globalThis as { cozyWasm?: unknown }).cozyWasm; }
    expect(atob(sent!.files['Chart.yaml'])).toContain(`version: ${v}\n`);
    expect(sent!.files['values.yaml']).toBe(chart.files['values.yaml']);
  });
});

describe('the events helm-controller records on a HelmRelease', () => {
  it('records success with the Ready message and failure with its first line and an ellipsis, as the goldens show', async () => {
    const { helmEvent } = await import('../src/engine/cozystack-kw/helm');
    const posted: { path: string; body: Record<string, any> }[] = [];
    const kube = new Kube(async (path, init) => { posted.push({ path, body: JSON.parse(init!.body!) }); return Response.json({}); });
    const hr = { metadata: { name: 'postgres-orders', namespace: 'tenant-academy', uid: 'u1' } };
    // goldens 03-postgres.txt and 10-change-and-events.txt.
    await helmEvent(kube, hr, 'InstallSucceeded', 'Helm install succeeded for release tenant-academy/postgres-orders.v1 with chart postgres@0.0.0+746fab0ad290');
    await helmEvent(kube, hr, 'UpgradeFailed', "Helm upgrade failed for release tenant-academy/postgres-orders with chart postgres@0.0.0+746fab0ad290: pre-upgrade hooks failed: failed early due to stalled resources: [Job/tenant-academy/postgres-orders-preflight status: 'Failed']\n\t* detail");
    expect(posted[0].path).toBe('/api/v1/namespaces/tenant-academy/events');
    expect(posted[0].body).toMatchObject({ type: 'Normal', reason: 'InstallSucceeded', involvedObject: { kind: 'HelmRelease', name: 'postgres-orders' }, source: { component: 'helm-controller' } });
    expect(posted[1].body.type).toBe('Warning');
    expect(posted[1].body.message).toBe("Helm upgrade failed for release tenant-academy/postgres-orders with chart postgres@0.0.0+746fab0ad290: pre-upgrade hooks failed: failed early due to stalled resources: [Job/tenant-academy/postgres-orders-preflight status: 'Failed']...");
  });
});
