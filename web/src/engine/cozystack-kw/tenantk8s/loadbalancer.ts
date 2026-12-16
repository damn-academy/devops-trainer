// cloud-provider-kubevirt a0acf33 pkg/provider/loadbalancer.go (pinned by
// Cozystack 1.8 kubernetes/images/kubevirt-cloud-provider/Dockerfile).
import { apiPath, type Kube, type Obj } from '../client';
export function loadBalancerName(service: Obj): string {
  // k8s.io/cloud-provider DefaultLoadBalancerName.
  return `a${String(service.metadata.uid).replaceAll('-', '')}`.slice(0, 32);
}
export async function reconcileLoadBalancers(management: Kube, tenant: Kube, namespace: string, cluster: Obj): Promise<void> {
  const services: Obj[] = (await tenant.get('/api/v1/services')).items ?? [];
  const wanted = new Set<string>();
  for (const service of services) {
    if (service.spec.type !== 'LoadBalancer' || service.metadata.deletionTimestamp) continue;
    const name = loadBalancerName(service); wanted.add(name);
    const spec = { type: 'LoadBalancer', externalTrafficPolicy: service.spec.externalTrafficPolicy ?? 'Cluster', selector: { 'cluster.x-k8s.io/role': 'worker', 'cluster.x-k8s.io/cluster-name': cluster.metadata.name }, ports: service.spec.ports.map((p: Obj) => ({ name: p.name, protocol: p.protocol, port: p.port, targetPort: p.nodePort })) };
    const metadata = { name, namespace, labels: { 'cluster.x-k8s.io/tenant-service-name': service.metadata.name, 'cluster.x-k8s.io/tenant-service-namespace': service.metadata.namespace, 'cluster.x-k8s.io/cluster-name': cluster.metadata.name }, ownerReferences: [{ apiVersion: cluster.apiVersion, kind: cluster.kind, name: cluster.metadata.name, uid: cluster.metadata.uid, controller: true }] };
    const path = apiPath('v1', 'services', namespace, name);
    await management.req('PATCH', `${path}?fieldManager=e4-kubevirt-ccm&force=true`, { apiVersion: 'v1', kind: 'Service', metadata, spec }, 'application/apply-patch+yaml');
    const mirrored = await management.get(path);
    // E2's MetalLB emulator owns addresses; propagate its actual result into the tenant API.
    await tenant.merge(apiPath('v1', 'services', service.metadata.namespace, service.metadata.name, 'status'), { status: { loadBalancer: mirrored.status?.loadBalancer ?? {} } });
  }
  for (const service of (await management.get(apiPath('v1', 'services', namespace))).items ?? []) {
    const labels = service.metadata.labels ?? {};
    if (labels['cluster.x-k8s.io/cluster-name'] === cluster.metadata.name && labels['cluster.x-k8s.io/tenant-service-name'] && !wanted.has(service.metadata.name)) await management.del(apiPath('v1', 'services', namespace, service.metadata.name));
  }
}
