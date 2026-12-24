// Strimzi 1.3.1: Kafka/KafkaNodePool/KafkaTopic v1 schemas in the pinned chart.
// Cozystack kafka/templates/migration-hook.yaml supplies KRaft pools and storage.
import { apiPath, now, setCondition, type Obj } from '../client';
import { registerEmulator, type EmulatorEnv } from '../ext';
import { ensureObjects, ownedPods, pod, pvc, ready, service, watchOperator, writeStatus } from './operator';

// Strimzi 1.3.1 KafkaAssemblyOperator and BatchingTopicController omit reason/message
// on successful Ready conditions; "Creating" is the Kafka initial status only.
function conditionsFor(o: Obj, healthy: boolean): Obj[] {
  const type = healthy ? 'Ready' : 'NotReady';
  return setCondition(o.status?.conditions, { type, status: 'True', reason: healthy ? '' : 'Creating', message: healthy ? '' : 'Kafka cluster is being deployed' })
    .filter((condition) => condition.type === type)
    .map((condition) => {
      if (healthy) { delete condition.reason; delete condition.message; }
      return condition;
    });
}

/** Which Kafka formatted a volume (meta.properties cluster.id on the real disk): the uid of its Kafka object. */
const CLUSTER_ID = 'engine.cozystack.io/kafka-cluster-id';
const clusterId = (uid: string) => btoa(uid.replace(/-/g, '').slice(0, 16)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

/**
 * The claim of a pool volume. Strimzi 1.3.1 gives a claim an owner (the
 * Kafka) only with deleteClaim: true; Cozystack 1.8.0
 * kafka/templates/migration-hook.yaml sets deleteClaim: false on both pools,
 * so deleting the application leaves the claims in the tenant and its quota.
 */
function claim(pool: Obj, name: string, volume: Obj, kafka: Obj): Obj {
  const c = pvc(pool, name, volume.size ?? '1Gi', volume.class);
  if (volume.deleteClaim === false) delete c.metadata.ownerReferences;
  c.metadata.annotations = { [CLUSTER_ID]: kafka.metadata.uid };
  return c;
}

/**
 * Kafka 4.x exits when meta.properties on its volume names another cluster
 * (kafka.server.KafkaRaftServer / MetaPropertiesEnsemble "Invalid cluster.id"),
 * so the kubelet restarts it with a growing delay and the pod never gets ready:
 * a Kafka ordered again under the same name over the claims the old one left.
 */
async function crashLoop(env: EmulatorEnv, ns: string, name: string, message: string): Promise<void> {
  const p = await env.client.getOr(apiPath('v1', 'pods', ns, name));
  if (!p || p.status?.phase !== 'Running' || p.metadata.deletionTimestamp) return;
  const started = Date.parse(p.status.startTime ?? now());
  // CrashLoopBackOff doubles from 10 s up to five minutes; a restart a little more often than every half minute is close enough here.
  const restarts = 1 + Math.floor((Date.now() - started) / 30_000);
  const cs = p.status.containerStatuses?.[0];
  if (cs?.state?.waiting?.reason === 'CrashLoopBackOff' && cs.restartCount === restarts) return;
  const t = now();
  await env.client.merge(apiPath('v1', 'pods', ns, name, 'status'), { status: {
    conditions: [
      { type: 'PodReadyToStartContainers', status: 'True', lastTransitionTime: p.status.startTime },
      { type: 'Initialized', status: 'True', lastTransitionTime: p.status.startTime },
      { type: 'Ready', status: 'False', reason: 'ContainersNotReady', message: 'containers with unready status: [kafka]', lastTransitionTime: t },
      { type: 'ContainersReady', status: 'False', reason: 'ContainersNotReady', message: 'containers with unready status: [kafka]', lastTransitionTime: t },
      { type: 'PodScheduled', status: 'True', lastTransitionTime: p.status.startTime },
    ],
    containerStatuses: (p.status.containerStatuses ?? []).map((c: Obj) => ({ ...c, ready: false, started: false, restartCount: restarts,
      state: { waiting: { reason: 'CrashLoopBackOff', message: `back-off 5m0s restarting failed container=kafka pod=${name}_${ns}(${p.metadata.uid})` } },
      lastState: { terminated: { exitCode: 1, reason: 'Error', message, startedAt: t, finishedAt: t, containerID: c.containerID } } })),
  } });
}

registerEmulator('kafka', (env) => {
  const version = 'kafka.strimzi.io/v1';
  const pools = watchOperator(env, 'kafka-pools', version, 'kafkanodepools', async (o) => {
    const cluster = o.metadata.labels?.['strimzi.io/cluster'];
    if (!cluster) return;
    const kafka = await env.client.getOr(apiPath(version, 'kafkas', o.metadata.namespace, cluster));
    if (!kafka) return;
    const start = Number(/\[(\d+)/.exec(o.metadata.annotations?.['strimzi.io/next-node-ids'] ?? '')?.[1] ?? 0);
    const ids: number[] = Array.from({ length: o.spec.replicas }, (_, i) => o.status?.nodeIds?.[i] ?? start + i);
    const labels = { 'app.kubernetes.io/name': 'kafka', 'app.kubernetes.io/instance': cluster, 'strimzi.io/cluster': cluster, 'strimzi.io/pool-name': o.metadata.name, 'strimzi.io/name': `${cluster}-kafka` };
    const objects = [];
    const volumes = (o.spec.storage?.volumes ?? [o.spec.storage]).filter(Boolean);
    for (const id of ids) {
      const pn = `${cluster}-${o.metadata.name}-${id}`;
      for (const volume of volumes) objects.push(claim(o, `data-${volume.id ?? 0}-${pn}`, volume, kafka));
      objects.push(pod(o, pn, labels, [{ name: 'kafka', image: kafka.spec.kafka.image ?? `quay.io/strimzi/kafka:1.3.1-kafka-${kafka.spec.kafka.version}`, resources: o.spec.resources, ports: [{ name: 'tcp-clients', containerPort: 9092 }] }], `data-${volumes[0]?.id ?? 0}-${pn}`));
    }
    await ensureObjects(env, objects);
    // A node whose volume another Kafka formatted does not start (below).
    for (const id of ids) {
      const pn = `${cluster}-${o.metadata.name}-${id}`;
      const data = await env.client.getOr(apiPath('v1', 'persistentvolumeclaims', o.metadata.namespace, `data-${volumes[0]?.id ?? 0}-${pn}`));
      const formattedBy = data?.metadata?.annotations?.[CLUSTER_ID];
      if (formattedBy && formattedBy !== kafka.metadata.uid) await crashLoop(env, o.metadata.namespace, pn, `Invalid cluster.id in: /var/lib/kafka/data-0/kafka-log${id}/meta.properties. Expected ${clusterId(kafka.metadata.uid)}, but read ${clusterId(formattedBy)}`);
    }
    await writeStatus(env, o, 'kafkanodepools', { replicas: ids.length, nodeIds: ids, roles: o.spec.roles, observedGeneration: o.metadata.generation });
  });
  const main = watchOperator(env, 'kafka', version, 'kafkas', async (o) => {
    const name = o.metadata.name;
    const poolList = ((await env.client.get(apiPath(version, 'kafkanodepools', o.metadata.namespace))).items ?? []).filter((p: { metadata: { labels?: Record<string, string> } }) => p.metadata.labels?.['strimzi.io/cluster'] === name);
    let all = poolList.length > 0;
    for (const pool of poolList) if ((await ownedPods(env, pool)).filter(ready).length !== pool.spec.replicas) all = false;
    const labels = { 'strimzi.io/cluster': name, 'strimzi.io/name': `${name}-kafka` };
    const svc = service(o, `${name}-kafka-bootstrap`, labels, 9092);
    svc.spec.ports.push({ name: 'tls', port: 9093, targetPort: 9093, protocol: 'TCP' });
    const headless = service(o, `${name}-kafka-brokers`, labels, 9092); headless.spec.clusterIP = 'None';
    // Strimzi starts the entity operator once the brokers are up. Cozystack 1.8.0
    // kafka/templates/kafka.yaml gives its topic and user operators requests of
    // 100m/256Mi and a 512Mi memory limit; the tenant's LimitRange adds the
    // 250m CPU limit, so the pod adds 0.5 CPU of limits (live run 04-kafka.txt:
    // deleting Kafka freed 6.5 CPUs).
    const objects: Obj[] = [svc, headless];
    if (all) {
      const resources = { requests: { cpu: '100m', memory: '256Mi' }, limits: { memory: '512Mi' } };
      const image = `quay.io/strimzi/operator:1.3.1`;
      const hash = o.metadata.uid.replace(/-/g, '');
      objects.push(pod(o, `${name}-entity-operator-${hash.slice(0, 10)}-${hash.slice(10, 15)}`, { 'strimzi.io/cluster': name, 'strimzi.io/name': `${name}-entity-operator`, 'strimzi.io/kind': 'Kafka' },
        [{ name: 'topic-operator', image, resources }, { name: 'user-operator', image, resources }]));
    }
    await ensureObjects(env, objects);
    await writeStatus(env, o, 'kafkas', { observedGeneration: o.metadata.generation, kafkaVersion: o.spec.kafka.version,
      conditions: conditionsFor(o, all),
      listeners: [{ name: 'plain', addresses: [{ host: `${name}-kafka-bootstrap.${o.metadata.namespace}.svc`, port: 9092 }], bootstrapServers: `${name}-kafka-bootstrap.${o.metadata.namespace}.svc:9092` }],
    });
  });
  const topics = watchOperator(env, 'kafka-topics', version, 'kafkatopics', async (o) => {
    const kafka = await env.client.getOr(apiPath(version, 'kafkas', o.metadata.namespace, o.metadata.labels?.['strimzi.io/cluster']));
    if (!kafka || !ready(kafka)) return;
    await writeStatus(env, o, 'kafkatopics', { observedGeneration: o.metadata.generation, topicName: o.spec.topicName ?? o.metadata.name, conditions: conditionsFor(o, true) });
  });
  return { name: 'kafka', stop() { main.stop(); pools.stop(); topics.stop(); } };
});
