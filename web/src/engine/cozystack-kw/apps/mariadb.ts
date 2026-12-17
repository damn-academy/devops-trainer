// mariadb-operator v25.10.2: pkg/condition/ready.go and api/v1alpha1/mariadb_keys.go.
import { apiPath, setCondition } from '../client';
import { registerEmulator } from '../ext';
import { ensureObjects, ownedPods, pod, pvc, ready, service, watchOperator, writeStatus } from './operator';

registerEmulator('mariadb', (env) => {
  const version = 'k8s.mariadb.com/v1alpha1';
  const main = watchOperator(env, 'mariadb', version, 'mariadbs', async (o) => {
    const name = o.metadata.name, count = o.spec.replicas ?? 1;
    const labels = { 'app.kubernetes.io/name': 'mariadb', 'app.kubernetes.io/instance': name };
    const objects = [];
    const primary = o.status?.currentPrimary ?? `${name}-0`;
    for (let i = 0; i < count; i++) {
      // mariadb-operator v25.10.2: builder.StorageVolume="storage" and MariaDB.PVCKey.
      const pn = `${name}-${i}`, volume = `storage-${pn}`;
      objects.push(pvc(o, volume, o.spec.storage?.size ?? '1Gi', o.spec.storage?.storageClassName));
      objects.push(pod(o, pn, { ...labels, 'statefulset.kubernetes.io/pod-name': pn }, [{ name: 'mariadb', image: o.spec.image, resources: o.spec.resources, ports: [{ name: 'mariadb', containerPort: o.spec.port ?? 3306 }] }], volume, { ...(o.spec.affinity ? { affinity: o.spec.affinity } : {}) }));
    }
    const internal = service(o, `${name}-internal`, labels, 3306); internal.spec.clusterIP = 'None';
    objects.push(internal, service(o, name, labels, 3306, o.spec.service?.type), service(o, `${name}-primary`, { ...labels, 'statefulset.kubernetes.io/pod-name': primary }, 3306, o.spec.primaryService?.type));
    // With replication the operator also keeps <name>-secondary, whose endpoints are the replicas
    // (mariadb-operator v25.10.2 pkg/controller/service, endpoints); a pod-name selector stands for them here.
    const secondary = Array.from({ length: count }, (_, i) => `${name}-${i}`).find((pn) => pn !== primary);
    if (o.spec.replication?.enabled && secondary) objects.push(service(o, `${name}-secondary`, { ...labels, 'statefulset.kubernetes.io/pod-name': secondary }, 3306, o.spec.secondaryService?.type));
    await ensureObjects(env, objects);
    const running = (await ownedPods(env, o)).filter(ready);
    const healthy = running.length === count;
    await writeStatus(env, o, 'mariadbs', { currentPrimary: primary, currentPrimaryPodIndex: Number(primary.split('-').at(-1)), conditions: setCondition(o.status?.conditions, {
      type: 'Ready', status: healthy ? 'True' : 'False', reason: healthy ? 'StatefulSetReady' : 'StatefulSetNotReady', message: healthy ? 'Running' : 'Not ready',
    }) });
  });
  const sql = ['users', 'databases', 'grants'].map((plural) => watchOperator(env, `mariadb-${plural}`, version, plural, async (o) => {
    const db = await env.client.getOr(apiPath(version, 'mariadbs', o.metadata.namespace, o.spec.mariaDbRef?.name));
    if (!db || !ready(db)) return;
    await writeStatus(env, o, plural, { conditions: setCondition(o.status?.conditions, { type: 'Ready', status: 'True', reason: 'Created', message: 'Created' }) });
  }));
  return { name: 'mariadb', stop() { main.stop(); sql.forEach((x) => x.stop()); } };
});
