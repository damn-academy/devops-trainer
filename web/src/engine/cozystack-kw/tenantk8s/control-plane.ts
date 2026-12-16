import type { Obj } from '../client';
/** CAP Kamaji v0.19.0 controllers/kamajicontrolplane_controller_tcp.go. */
export function tenantControlPlane(kcp: Obj, cluster: Obj): Obj {
  const s = kcp.spec;
  const network = cluster.spec?.clusterNetwork ?? {};
  return { apiVersion: 'kamaji.clastix.io/v1alpha1', kind: 'TenantControlPlane', metadata: { name: kcp.metadata.name, namespace: kcp.metadata.namespace, ownerReferences: [{ apiVersion: kcp.apiVersion, kind: kcp.kind, name: kcp.metadata.name, uid: kcp.metadata.uid, controller: true }] }, spec: {
    dataStore: s.dataStoreName, addons: s.addons,
    kubernetes: { version: s.version, kubelet: s.kubelet },
    networkProfile: { port: network.apiServerPort ?? 6443, serviceCidr: network.services?.cidrBlocks?.[0] ?? '10.96.0.0/12', podCidr: network.pods?.cidrBlocks?.[0] ?? '10.244.0.0/16', clusterDomain: network.serviceDomain ?? 'cluster.local' },
    controlPlane: { deployment: { replicas: s.replicas, resources: { apiServer: s.apiServer?.resources, controllerManager: s.controllerManager?.resources, scheduler: s.scheduler?.resources }, additionalMetadata: s.deployment?.podAdditionalMetadata }, service: { serviceType: s.network?.serviceType ?? 'ClusterIP' } },
  } };
}
