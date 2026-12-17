// Lazy operator CRDs (engine/cozystack-kw/crd-families.ts): the boot keeps
// the platform's own CRDs, a catalog operator's CRDs are registered before
// the first object of its groups is applied, and informers of a missing API
// wait for the registration instead of polling every second.
import { describe, expect, it } from 'vitest';
import { CHART_GROUPS, CRD_FAMILIES, documentGroups, lazyCrds, splitCrds } from '../src/engine/cozystack-kw/crd-families';
import { ApiError, Kube } from '../src/engine/cozystack-kw/client';

const crd = (name: string, group: string) => `apiVersion: apiextensions.k8s.io/v1\nkind: CustomResourceDefinition\nmetadata:\n  annotations:\n    controller-gen.kubebuilder.io/version: v0.16.1\n  name: ${name}\nspec:\n  group: ${group}\n  names:\n    kind: X\n`;

const BUNDLE = [
  crd('clusters.postgresql.cnpg.io', 'postgresql.cnpg.io'),
  crd('kafkas.kafka.strimzi.io', 'kafka.strimzi.io'),
  crd('kafkatopics.kafka.strimzi.io', 'kafka.strimzi.io'),
  crd('kamajicontrolplanes.controlplane.cluster.x-k8s.io', 'controlplane.cluster.x-k8s.io'),
  crd('etcdclusters.etcd-operator.cozystack.io', 'etcd-operator.cozystack.io'),
  crd('helmreleases.helm.toolkit.fluxcd.io', 'helm.toolkit.fluxcd.io'),
].join('---\n');

function fakeKubectl(existing: string[] = []) {
  const created: string[] = [...existing];
  const calls: string[][] = [];
  let failNext = false;
  const kubectl = async (args: string[], stdin?: string) => {
    calls.push(args);
    if (args[0] === 'create') {
      if (failNext) { failNext = false; return { code: 1, stdout: '', stderr: 'error: the server is currently unable to handle the request' }; }
      const names = [...(stdin ?? '').matchAll(/^ {2}name: (\S+)/gm)].map((m) => m[1]);
      const dup = names.filter((n) => created.includes(n));
      created.push(...names.filter((n) => !created.includes(n)));
      return dup.length ? { code: 1, stdout: '', stderr: dup.map((n) => `Error from server (AlreadyExists): customresourcedefinitions.apiextensions.k8s.io "${n}" already exists`).join('\n') } : { code: 0, stdout: '', stderr: '' };
    }
    if (args[0] === 'wait') return { code: args.slice(3).every((a) => created.includes(a.replace(/^crd\//, ''))) ? 0 : 1, stdout: '', stderr: '' };
    return { code: 1, stdout: '', stderr: 'unexpected' };
  };
  return { kubectl, created, calls, failOnce: () => { failNext = true; } };
}

describe('lazy operator CRDs', () => {
  it('keeps the platform CRDs eager and groups the catalog operators by family', () => {
    const { eager, lazy } = splitCrds(BUNDLE);
    expect(eager.map((d) => /name: (\S+)\nspec/.exec(d)?.[1])).toEqual(['clusters.postgresql.cnpg.io', 'helmreleases.helm.toolkit.fluxcd.io']);
    const kafka = CRD_FAMILIES.findIndex((f) => f.includes('kafka.strimzi.io'));
    const clusters = CRD_FAMILIES.findIndex((f) => f.includes('cluster.x-k8s.io'));
    expect(lazy.get(kafka)).toHaveLength(2);
    // Kamaji's control plane and its etcd belong to one family: the controllers create each other's objects.
    expect(lazy.get(clusters)).toHaveLength(2);
  });

  it('names a lazy family for every catalog chart whose operator it needs', () => {
    for (const [chart, group] of Object.entries(CHART_GROUPS)) expect(CRD_FAMILIES.some((f) => f.includes(group)), chart).toBe(true);
    expect(Object.keys(CHART_GROUPS).sort()).toEqual(['clickhouse', 'kafka', 'kubernetes', 'kubernetes-nodes', 'mariadb', 'mongodb', 'rabbitmq', 'redis']);
  });

  it('reads the API groups of rendered documents', () => {
    expect([...documentGroups(['apiVersion: kafka.strimzi.io/v1\nkind: Kafka\n', 'apiVersion: v1\nkind: Secret\n', "apiVersion: 'k8s.mariadb.com/v1alpha1'\nkind: MariaDB\n"])]).toEqual(['kafka.strimzi.io', 'k8s.mariadb.com']);
  });

  it('registers a family once, before its first object, and waits until it is Established', async () => {
    const k = fakeKubectl();
    const crds = lazyCrds(splitCrds(BUNDLE).lazy, k.kubectl);
    const docs = ['apiVersion: kafka.strimzi.io/v1\nkind: Kafka\nmetadata:\n  name: events\n', 'apiVersion: v1\nkind: Service\n'];
    await Promise.all([crds.ensureFor(docs), crds.ensureFor(docs), crds.ensureGroup('kafka.strimzi.io')]);
    expect(k.calls.filter((c) => c[0] === 'create')).toHaveLength(1);
    expect(k.created).toEqual(['kafkas.kafka.strimzi.io', 'kafkatopics.kafka.strimzi.io']);
    expect(k.calls.find((c) => c[0] === 'wait')).toEqual(['wait', '--for=condition=Established', '--timeout=120s', 'crd/kafkas.kafka.strimzi.io', 'crd/kafkatopics.kafka.strimzi.io']);
    // Documents of the platform's own groups register nothing.
    await crds.ensureFor(['apiVersion: postgresql.cnpg.io/v1\nkind: Cluster\n']);
    expect(k.calls.filter((c) => c[0] === 'create')).toHaveLength(1);
    expect(crds.installed()).toEqual(['kafka.strimzi.io']);
  });

  it('accepts CRDs a restored store already has and retries a failed registration', async () => {
    const restored = fakeKubectl(['kafkas.kafka.strimzi.io', 'kafkatopics.kafka.strimzi.io']);
    await lazyCrds(splitCrds(BUNDLE).lazy, restored.kubectl).ensureGroup('kafka.strimzi.io');
    expect(restored.calls.map((c) => c[0])).toEqual(['create', 'wait']);

    const flaky = fakeKubectl();
    flaky.failOnce();
    const crds = lazyCrds(splitCrds(BUNDLE).lazy, flaky.kubectl);
    await expect(crds.ensureGroup('etcd-operator.cozystack.io')).rejects.toThrow(/unable to handle the request/);
    await crds.ensureGroup('cluster.x-k8s.io');
    expect(flaky.created).toContain('etcdclusters.etcd-operator.cozystack.io');
  });

  it('lets an informer of a missing API wait until CRDs are registered', async () => {
    let exists = false;
    let lists = 0;
    const kube = new Kube(async (path) => {
      if (path.includes('watch=1')) return new Response(new ReadableStream({ start() {} }), { status: 200 });
      lists++;
      return exists ? new Response(JSON.stringify({ metadata: { resourceVersion: '5' }, items: [{ metadata: { name: 'events', namespace: 'ns' } }] }), { status: 200 })
        : new Response('{"kind":"Status","code":404}', { status: 404 });
    });
    const seen: string[] = [];
    const stop = kube.informer('/apis/kafka.strimzi.io/v1/kafkas', (_e, o) => { seen.push(o.metadata.name); });
    await new Promise((r) => setTimeout(r, 3200));
    // 1 s, 2 s backoff: three lists in 3.2 s instead of four with a fixed 1 s.
    expect(lists).toBeLessThanOrEqual(3);
    exists = true;
    const k = fakeKubectl();
    await lazyCrds(splitCrds(BUNDLE).lazy, k.kubectl).ensureGroup('kafka.strimzi.io');
    await new Promise((r) => setTimeout(r, 50));
    expect(seen).toEqual(['events']);
    stop();
    expect(new ApiError(404, '').status).toBe(404);
  });
});
