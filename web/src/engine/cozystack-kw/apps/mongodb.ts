// Percona operator 1.22.0 pkg/apis/psmdb/v1/psmdb_types.go: AppStateReady="ready".
import { registerEmulator } from '../ext';
import { ensureObjects, ownedPods, pod, pvc, ready, service, watchOperator, writeStatus } from './operator';

registerEmulator('mongodb', (env) => watchOperator(env, 'mongodb', 'psmdb.percona.com/v1', 'perconaservermongodbs', async (o) => {
  const objects = [], name = o.metadata.name;
  let size = 0;
  for (const rs of o.spec.replsets ?? []) {
    const labels = { 'app.kubernetes.io/name': 'percona-server-mongodb', 'app.kubernetes.io/instance': name, 'app.kubernetes.io/component': 'mongod', 'app.kubernetes.io/replset': rs.name };
    size += rs.size;
    for (let i = 0; i < rs.size; i++) {
      const pn = `${name}-${rs.name}-${i}`, volume = `mongod-data-${pn}`, spec = rs.volumeSpec?.persistentVolumeClaim;
      if (spec) objects.push(pvc(o, volume, spec.resources.requests.storage, spec.storageClassName));
      objects.push(pod(o, pn, labels, [{ name: 'mongod', image: o.spec.image, resources: rs.resources, ports: [{ name: 'mongodb', containerPort: 27017 }] }], spec ? volume : undefined));
    }
    const svc = service(o, `${name}-${rs.name}`, labels, 27017); svc.spec.clusterIP = 'None'; objects.push(svc);
  }
  await ensureObjects(env, objects);
  const available = (await ownedPods(env, o)).filter(ready).length;
  // Percona 1.22.0 controller/status.go connectionEndpoint uses the CR's DNS suffix;
  // Cozystack mongodb/templates/mongodb.yaml sets it to svc.<cluster-domain>.
  await writeStatus(env, o, 'perconaservermongodbs', { size, ready: available, state: available === size ? 'ready' : 'initializing', host: `${name}-${o.spec.replsets?.[0]?.name ?? 'rs0'}.${o.metadata.namespace}.${o.spec.clusterServiceDNSSuffix ?? 'svc.cluster.local'}`, observedGeneration: o.metadata.generation });
}));
