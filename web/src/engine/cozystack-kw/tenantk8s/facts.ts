import { registerFacts } from '../ext';
import { tenantClusters } from './controller';
import type { Obj } from '../client';
registerFacts('e4-clusters', async (tab) => {
  const active = await Promise.all([...tenantClusters.values()].map(async (c) => {
  const list = async (p: string): Promise<Obj[]> => (await c.runtime.client.getOr(p))?.items ?? [];
  const [nodes, namespaces, deployments, pods, services, ingresses, sources, kustomizations] = await Promise.all([
    list('/api/v1/nodes'), list('/api/v1/namespaces'), list('/apis/apps/v1/deployments'), list('/api/v1/pods'), list('/api/v1/services'), list('/apis/networking.k8s.io/v1/ingresses'), list('/apis/source.toolkit.fluxcd.io/v1/gitrepositories'), list('/apis/kustomize.toolkit.fluxcd.io/v1/kustomizations'),
  ]);
  const ready = (o: Obj) => o.status?.conditions?.some((x: Obj) => x.type === 'Ready' && x.status === 'True') ?? false;
  const ref = (o: Obj) => ({ name: o.metadata.name as string, ns: o.metadata.namespace as string });
  return { name: c.name.replace(/^kubernetes-/, ''), ns: c.ns, controlPlane: c.phase, nodes: nodes.map((n) => ({ name: n.metadata.name, ready: ready(n) })), inside: {
    namespaces: namespaces.map((n) => n.metadata.name), deployments: deployments.map((d) => ({ ...ref(d), replicas: d.spec.replicas ?? 1, ready: d.status?.readyReplicas ?? 0 })),
    pods: pods.map((p) => ({ ...ref(p), phase: p.status?.phase ?? 'Pending', ready: ready(p) })), services: services.map((s) => ({ ...ref(s), type: s.spec.type, clusterIP: s.spec.clusterIP })), ingresses: ingresses.map((i) => ({ ...ref(i), hosts: (i.spec.rules ?? []).map((r: Obj) => r.host) })),
    flux: [...sources, ...kustomizations].map((f) => ({ ...ref(f), kind: f.kind, ready: ready(f), revision: f.status?.lastAppliedRevision ?? f.status?.artifact?.revision ?? '' })),
  } };
}));
  const planes = await tab.client.getOr('/apis/controlplane.cluster.x-k8s.io/v1alpha1/kamajicontrolplanes');
  for (const cp of planes?.items ?? []) {
    const name = cp.metadata.name.replace(/^kubernetes-/, '');
    if (active.some((c) => c.ns === cp.metadata.namespace && c.name === name)) continue;
    active.push({ name, ns: cp.metadata.namespace, controlPlane: 'Pending', nodes: [], inside: { namespaces: [], deployments: [], pods: [], services: [], ingresses: [], flux: [] } });
  }
  return { clusters: active };
});
