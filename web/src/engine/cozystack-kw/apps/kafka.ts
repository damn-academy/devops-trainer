// Strimzi 1.3.1: Kafka/KafkaNodePool/KafkaTopic v1 schemas in the pinned chart.
// Cozystack kafka/templates/migration-hook.yaml supplies KRaft pools and storage.
import { apiPath, setCondition, type Obj } from '../client';
import { registerEmulator } from '../ext';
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
    for (const id of ids) {
      const pn = `${cluster}-${o.metadata.name}-${id}`;
      const volumes = (o.spec.storage?.volumes ?? [o.spec.storage]).filter(Boolean);
      for (const volume of volumes) objects.push(pvc(o, `data-${volume.id ?? 0}-${pn}`, volume.size ?? '1Gi', volume.class));
      objects.push(pod(o, pn, labels, [{ name: 'kafka', image: kafka.spec.kafka.image ?? `quay.io/strimzi/kafka:1.3.1-kafka-${kafka.spec.kafka.version}`, resources: o.spec.resources, ports: [{ name: 'tcp-clients', containerPort: 9092 }] }], `data-${volumes[0]?.id ?? 0}-${pn}`));
    }
    await ensureObjects(env, objects);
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
    await ensureObjects(env, [svc, headless]);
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
