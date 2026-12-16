// RabbitMQ cluster-operator v2.9.0 api/v1beta1/rabbitmqcluster_status.go;
// Cozystack 1.8.0 rabbitmq/templates/rabbitmq.yaml supplies topology resources.
import { apiPath, setCondition } from '../client';
import { registerEmulator } from '../ext';
import { quantityBytes } from '../tenant';
import { ensureObjects, ownedPods, pod, pvc, ready, service, watchOperator, writeStatus } from './operator';

registerEmulator('rabbitmq', (env) => {
  const version = 'rabbitmq.com/v1beta1';
  const main = watchOperator(env, 'rabbitmq', version, 'rabbitmqclusters', async (o) => {
    const name = o.metadata.name, count = o.spec.replicas ?? 1;
    const labels = { 'app.kubernetes.io/name': name, 'app.kubernetes.io/component': 'rabbitmq', 'app.kubernetes.io/part-of': 'rabbitmq' };
    const objects = [];
    for (let i = 0; i < count; i++) {
      const pn = `${name}-server-${i}`, volume = `persistence-${pn}`;
      objects.push(pvc(o, volume, o.spec.persistence?.storage ?? '10Gi', o.spec.persistence?.storageClassName));
      objects.push(pod(o, pn, labels, [{ name: 'rabbitmq', image: o.spec.image ?? 'rabbitmq:3.13.2-management', resources: o.spec.resources, ports: [{ name: 'amqp', containerPort: 5672 }, { name: 'management', containerPort: 15672 }] }], volume));
    }
    const svc = service(o, name, labels, 5672, o.spec.service?.type);
    svc.spec.ports.push({ name: 'management', port: 15672, targetPort: 15672, protocol: 'TCP' });
    // cluster-operator v2.9.0 internal/resource/headless_service.go.
    const headless = service(o, `${name}-nodes`, labels, 4369); headless.spec.clusterIP = 'None';
    headless.spec.ports[0].name = 'epmd';
    headless.spec.ports.push({ name: 'cluster-rpc', port: 25672, targetPort: 25672, protocol: 'TCP' });
    headless.spec.publishNotReadyAddresses = true;
    objects.push(svc, headless);
    await ensureObjects(env, objects);
    const running = (await ownedPods(env, o)).filter(ready).length;
    // cluster-operator v2.9.0 internal/status/{all_replicas_ready,cluster_available,no_warnings}.go;
    // controllers/rabbitmqcluster_controller.go supplies ReconcileSuccess's text.
    let conditions = o.status?.conditions;
    const equalMemory = quantityBytes(String(o.spec.resources?.requests?.memory ?? '0')) === quantityBytes(String(o.spec.resources?.limits?.memory ?? '0'));
    const statusConditions = [
      { type: 'AllReplicasReady', status: running === count ? 'True' : 'False', reason: running === count ? 'AllPodsAreReady' : 'NotAllPodsReady', message: running === count ? '' : `${running}/${count} Pods ready` },
      { type: 'ClusterAvailable', status: running > 0 ? 'True' : 'False', reason: running > 0 ? 'AtLeastOneEndpointAvailable' : 'NoEndpointsAvailable', message: running > 0 ? '' : 'The service has no endpoints available' },
      { type: 'NoWarnings', status: equalMemory ? 'True' : 'False', reason: equalMemory ? 'NoWarnings' : 'MemoryRequestAndLimitDifferent', message: equalMemory ? '' : 'RabbitMQ container memory resource request and limit must be equal' },
      { type: 'ReconcileSuccess', status: 'True', reason: 'Success', message: 'Finish reconciling' },
    ];
    for (const condition of statusConditions) conditions = setCondition(conditions, condition);
    await writeStatus(env, o, 'rabbitmqclusters', { conditions, observedGeneration: o.metadata.generation });
  });
  const topology = ['users', 'vhosts', 'permissions'].map((plural) => watchOperator(env, `rabbitmq-${plural}`, version, plural, async (o) => {
    const cluster = await env.client.getOr(apiPath(version, 'rabbitmqclusters', o.metadata.namespace, o.spec.rabbitmqClusterReference?.name));
    if (!cluster?.status?.conditions?.some((c: { type: string; status: string }) => c.type === 'ClusterAvailable' && c.status === 'True')) return;
    // messaging-topology-operator v1.20.2 internal/controller/user_controller.go:
    // an imported Secret becomes status.credentials, its username status.username (required).
    let user = {};
    if (plural === 'users') {
      const ref = o.spec.importCredentialsSecret?.name;
      const secret = ref ? await env.client.getOr(apiPath('v1', 'secrets', o.metadata.namespace, ref)) : undefined;
      if (!secret?.data?.username) return;
      user = { credentials: { name: ref }, username: atob(secret.data.username) };
    }
    // messaging-topology-operator v1.20.2 api/v1beta1/conditions.go Ready().
    await writeStatus(env, o, plural, { ...user, observedGeneration: o.metadata.generation, conditions: setCondition(o.status?.conditions, { type: 'Ready', status: 'True', reason: 'SuccessfulCreateOrUpdate', message: '' }) });
  }));
  return { name: 'rabbitmq', stop() { main.stop(); topology.forEach((c) => c.stop()); } };
});
