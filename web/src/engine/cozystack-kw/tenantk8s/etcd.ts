// cozystack/etcd-operator v0.5.6 controllers/etcdcluster_controller.go bootstrap,
// etcdmember_controller.go ensurePVC/buildPod, and reconcileStatus conditions.
import { apiPath, setCondition, type Kube, type Obj } from '../client';
const API = 'etcd-operator.cozystack.io/v1alpha2';
const owner = (o: Obj) => [{ apiVersion: o.apiVersion, kind: o.kind, name: o.metadata.name, uid: o.metadata.uid, controller: true }];
export async function reconcileEtcd(kube: Kube, ns: string, name: string): Promise<boolean> {
  const cluster = await kube.getOr(apiPath(API, 'etcdclusters', ns, name));
  if (!cluster) return false;
  const s = cluster.spec;
  const members = (await kube.get(apiPath(API, 'etcdmembers', ns))).items.filter((m: Obj) => m.spec.clusterName === name && !m.metadata.deletionTimestamp);
  if (members.length < s.replicas) {
    const member = await kube.create(apiPath(API, 'etcdmembers', ns), { apiVersion: API, kind: 'EtcdMember', metadata: { generateName: `${name}-`, namespace: ns, ownerReferences: owner(cluster) }, spec: { clusterName: name, version: s.version, storage: s.storage, resources: s.resources, options: s.options, bootstrap: members.length === 0, clusterToken: cluster.metadata.uid, initialCluster: '' } });
    members.push(member);
  }
  // etcd-operator v0.5.6 ensureServices: headless peer service and client service.
  for (const [serviceName, headless] of [[name, true], [`${name}-client`, false]] as const) await kube.ensure(apiPath('v1', 'services', ns), { apiVersion: 'v1', kind: 'Service', metadata: { name: serviceName, namespace: ns, ownerReferences: owner(cluster) }, spec: { ...(headless ? { clusterIP: 'None', publishNotReadyAddresses: true } : {}), selector: { 'etcd-operator.cozystack.io/cluster': name }, ports: headless ? [{ name: 'client', port: 2379 }, { name: 'peer', port: 2380 }] : [{ name: 'client', port: 2379 }] } });
  let readyMembers = 0;
  for (const [index, member] of members.entries()) {
    const n = member.metadata.name;
    if (index >= s.replicas) { await kube.del(apiPath(API, 'etcdmembers', ns, n)); continue; }
    // The operator's labels on member pods; cozy-lib v1.8.0 _etcd.tpl selects the WorkloadMonitor's pods by
    // app.kubernetes.io/instance, app.kubernetes.io/managed-by: etcd-operator and app.kubernetes.io/name: etcd.
    const labels = { 'etcd-operator.cozystack.io/cluster': name, 'app.kubernetes.io/instance': name, 'app.kubernetes.io/managed-by': 'etcd-operator', 'app.kubernetes.io/name': 'etcd', ...(s.additionalMetadata?.labels ?? {}) };
    const metadata = { name: n, namespace: ns, labels, ownerReferences: owner(member) };
    // Create only what is missing: the API runs quota admission before it notices an existing object,
    // so a create of an existing claim or pod in a full tenant answers 403 instead of 409.
    if (!(await kube.getOr(apiPath('v1', 'persistentvolumeclaims', ns, `data-${n}`)))) await kube.ensure(apiPath('v1', 'persistentvolumeclaims', ns), { apiVersion: 'v1', kind: 'PersistentVolumeClaim', metadata: { ...metadata, name: `data-${n}` }, spec: { accessModes: ['ReadWriteOnce'], storageClassName: s.storage.storageClassName, resources: { requests: { storage: s.storage.size } } } });
    if (!(await kube.getOr(apiPath('v1', 'pods', ns, n)))) await kube.ensure(apiPath('v1', 'pods', ns), { apiVersion: 'v1', kind: 'Pod', metadata, spec: { hostname: n, subdomain: name, automountServiceAccountToken: false, affinity: s.affinity, topologySpreadConstraints: s.topologySpreadConstraints, containers: [{ name: 'etcd', image: `quay.io/coreos/etcd:v${String(s.version).replace(/^v/, '')}`, resources: s.resources, ports: [{ name: 'client', containerPort: 2379 }, { name: 'peer', containerPort: 2380 }], volumeMounts: [{ name: 'data', mountPath: '/var/lib/etcd' }] }], volumes: [{ name: 'data', persistentVolumeClaim: { claimName: `data-${n}` } }] } });
    const pod = await kube.get(apiPath('v1', 'pods', ns, n));
    // A member made before the labels above (a saved platform) gets them, as the operator's reconcile would.
    if (Object.entries(labels).some(([k, v]) => pod.metadata.labels?.[k] !== v)) await kube.merge(apiPath('v1', 'pods', ns, n), { metadata: { labels } });
    const ready = pod.status?.conditions?.some((c: Obj) => c.type === 'Ready' && c.status === 'True');
    if (ready) readyMembers++;
    await kube.merge(apiPath(API, 'etcdmembers', ns, n, 'status'), { status: { podName: n, pvcName: `data-${n}` } });
  }
  const all = readyMembers === s.replicas;
  const quorum = readyMembers > s.replicas / 2;
  await kube.merge(apiPath(API, 'etcdclusters', ns, name, 'status'), { status: { readyMembers, conditions: setCondition(cluster.status?.conditions, { type: 'Available', status: quorum ? 'True' : 'False', reason: all ? 'QuorumHealthy' : quorum ? 'QuorumAvailable' : 'QuorumLost', message: all ? 'All members are ready' : `${readyMembers}/${s.replicas} members ready${quorum ? '' : ', quorum lost'}`, observedGeneration: cluster.metadata.generation }) } });
  return readyMembers >= Math.floor(s.replicas / 2) + 1;
}
