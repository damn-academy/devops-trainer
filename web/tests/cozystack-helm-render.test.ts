import { describe, expect, it } from 'vitest';
import { helmValues, manifestIdentity, mergeValues, releaseAnnotations } from '../src/engine/cozystack-kw/helm-render';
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
});
