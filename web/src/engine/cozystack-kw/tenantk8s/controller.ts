// Cozystack v1.8 packages/apps/kubernetes and kubernetes-nodes render the inputs.
// CAP Kamaji v0.19.0 controllers/kamajicontrolplane_controller_tcp.go maps KCP to TCP.
import { apiPath, Kube, ApiError, now, type Obj } from '../client';
import { registerEmulator, registerState, type EmulatorEnv } from '../ext';
import { clusterConfig, endpoints, type ClusterEndpoint } from './contexts';
import { reconcileEtcd } from './etcd';
import { reconcileLoadBalancers } from './loadbalancer';
import { tenantControlPlane } from './control-plane';
import { syncIngress, clearIngress } from './ingress';
import { syncCertManager } from './certmanager';
import { syncTenantVolumes } from './csi';
import { tenantKubectl } from './commands';
import { createTenantRuntime, type TenantRuntime } from './runtime';
import { leaseHolders, reconcileWorkers, startNodeLeases, workerReady } from './kubelet';
import { databaseProbe } from './dbclient';
import { startFlux, stopFlux } from '../gitops/flux';
import type { ClusterState } from '../../kube-wasm/loader';

const CAPI = 'cluster.x-k8s.io/v1beta1';
const KCP = 'controlplane.cluster.x-k8s.io/v1alpha1';
const INFRA = 'infrastructure.cluster.x-k8s.io/v1alpha1';
export interface TenantCluster { name: string; ns: string; phase: string; runtime: TenantRuntime; endpoint: ClusterEndpoint }
export const tenantClusters = new Map<string, TenantCluster>();
const restored = new Map<string, { state: ClusterState; token: string }>();
/** Five characters from the alphabet of k8s.io/apimachinery util/rand.String (no vowels, no 0/1/3), derived from `seed` so every tick names the same machines. */
export const capiRandom = (seed: string): string => {
  const alphabet = 'bcdfghjklmnpqrstvwxz2456789';
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  let out = '';
  for (let i = 0; i < 5; i++) { out += alphabet[h % alphabet.length]; h = Math.imul(h ^ (h >>> 13), 2246822519) >>> 0; }
  return out;
};
const owner = (o: Obj) => [{ apiVersion: o.apiVersion, kind: o.kind, name: o.metadata.name, uid: o.metadata.uid, controller: true, blockOwnerDeletion: true }];
export function controlPlaneDeployment(kcp: Obj): Obj {
  const name = kcp.metadata.name;
  const labels = { 'kamaji.clastix.io/name': name, 'kamaji.clastix.io/component': 'deployment' };
  const s = kcp.spec;
  // Kamaji control plane is a Deployment with these four containers; chart supplies requests/limits.
  const containers = [['kube-apiserver', s.apiServer], ['kube-controller-manager', s.controllerManager], ['kube-scheduler', s.scheduler], ['konnectivity-server', s.addons?.konnectivity?.server]].map(([name, c]) => ({ name, image: `registry.k8s.io/${name}:${s.version}`, resources: c?.resources ?? {} }));
  return { apiVersion: 'apps/v1', kind: 'Deployment', metadata: { name, namespace: kcp.metadata.namespace, ownerReferences: owner(kcp) }, spec: { replicas: s.replicas ?? 2, selector: { matchLabels: labels }, template: { metadata: { labels: { ...labels, ...s.deployment?.podAdditionalMetadata?.labels } }, spec: { containers: [...containers, ...(s.deployment?.extraContainers ?? [])].map((c) => ({ ...c, volumeMounts: undefined })) } } } };
}
export function poolSize(md: Obj): number {
  // CAPI MachineDeployment defaulting + v1.8 nodegroup.yaml min/max annotations.
  const a = md.metadata.annotations ?? {};
  const min = Number(a['cluster.x-k8s.io/cluster-api-autoscaler-node-group-min-size'] ?? 0);
  const max = Number(a['cluster.x-k8s.io/cluster-api-autoscaler-node-group-max-size'] ?? 10);
  return Math.max(0, Math.min(max, Math.max(min, Number(md.spec.replicas ?? min))));
}
/**
 * How long an old worker stays in the phase Deleting while Cluster API drains its node and waits for its
 * volumes to detach: golden stand-c2-2026-12-24/04:121–123 shows the old machine Deleting, its node
 * Ready,SchedulingDisabled, for about 30 s before it went.
 */
export const DRAIN_MS = 30_000;
/** The old MachineSet of a worker: its name without the machine's random suffix (CAPI <MachineSet>-<5 random>). */
const machineSetOf = (machine: string) => machine.replace(/-[a-z0-9]{5}$/, '');

export function startTenantClusters(env: EmulatorEnv) {
  let stopped = false, busy = false;
  /** Old workers in the phase Deleting: since when (ms), by namespace/name. */
  const deleting = new Map<string, number>();
  /**
   * An event as the controllers of Cluster API v1.14.4 record it (capi-providers-core appVersion): MachineDeployment
   * core/reconcilers/machinedeployment/machinedeployment_controller.go:407 «Created MachineSet %s with %d replicas»,
   * :444 «Scaled down MachineSet %v: %d -> %d»; MachineSet machineset_controller.go:1024 «Created Machine %q»,
   * :1071 «Deleted Machine %q»; Machine machine_controller_noderef.go:115 SuccessfulSetNodeRef, machine_controller.go:566
   * SuccessfulDrainNode and :598 NodeVolumesDetached. The events stay for the API server's event TTL (one hour), longer than the lab.
   */
  const capiEvent = (ns: string, kind: string, name: string, reason: string, message: string, component: string, uid?: string) => env.client.create(apiPath('v1', 'events', ns), {
    apiVersion: 'v1', kind: 'Event',
    metadata: { name: `${name}.${capiRandom(`${name}/${reason}/${message}/${Date.now()}`)}${capiRandom(`${Date.now()}/${reason}`)}`, namespace: ns },
    involvedObject: { apiVersion: CAPI, kind, name, namespace: ns, ...(uid ? { uid } : {}) },
    type: 'Normal', reason, message, source: { component }, firstTimestamp: now(), lastTimestamp: now(), count: 1,
  }).catch(() => {});
  const apply = async (o: Obj) => {
    const r = await env.kubectl(['apply', '--server-side', '--force-conflicts', '--field-manager=e4-operators', '-f', '-'], JSON.stringify(o));
    if (r.code) throw new Error(r.stderr || r.stdout);
  };
  const reconcile = async (kcp: Obj) => {
    const ns = kcp.metadata.namespace, name = kcp.metadata.name, key = `${ns}/${name}`;
    if (kcp.metadata.deletionTimestamp) return;
    const capiCluster = await env.client.getOr(apiPath(CAPI, 'clusters', ns, name));
    if (capiCluster) await apply(tenantControlPlane(kcp, capiCluster));
    const deployment = controlPlaneDeployment(kcp);
    await apply(deployment);
    const dep = await env.client.get(apiPath('apps/v1', 'deployments', ns, name));
    const datastore = await env.client.getOr(`/apis/kamaji.clastix.io/v1alpha1/datastores/${kcp.spec.dataStoreName}`);
    const ownEtcd = await env.client.getOr(apiPath('etcd-operator.cozystack.io/v1alpha2', 'etcdclusters', ns, `${name}-etcd`));
    const datastoreReady = ownEtcd ? await reconcileEtcd(env.client, ns, `${name}-etcd`) : !!datastore;
    const ready = datastoreReady && (dep.status?.readyReplicas ?? 0) >= (kcp.spec.replicas ?? 2);
    // CAP Kamaji v0.19.0 controller status: ready/initialized/replicas/readyReplicas.
    await env.client.merge(apiPath(KCP, 'kamajicontrolplanes', ns, name, 'status'), { status: { ready, initialized: ready || !!kcp.status?.initialized, replicas: dep.status?.replicas ?? 0, readyReplicas: dep.status?.readyReplicas ?? 0, externalManagedControlPlane: true, selector: `kamaji.clastix.io/name=${name}`, unavailableReplicas: dep.status?.unavailableReplicas ?? 0, updatedReplicas: dep.status?.updatedReplicas ?? 0, version: kcp.spec.version } });
    if (capiCluster) {
      // Kamaji CRD status.kubernetes.version.status enum and deployment readiness.
      await env.client.merge(apiPath('kamaji.clastix.io/v1alpha1', 'tenantcontrolplanes', ns, name, 'status'), { status: { kubernetesResources: { version: { version: kcp.spec.version, status: ready ? 'Ready' : 'Provisioning' }, deployment: { name, namespace: ns, selector: `kamaji.clastix.io/name=${name}`, replicas: dep.status?.replicas ?? 0, readyReplicas: dep.status?.readyReplicas ?? 0 } } } });
      // CAPI Cluster status shape from core-components.yaml v1beta1 schema.
      await env.client.merge(apiPath(CAPI, 'clusters', ns, name, 'status'), { status: { phase: ready ? 'Provisioned' : 'Provisioning', controlPlaneReady: ready, infrastructureReady: true } });
    }
    if (!ready) { const existing = tenantClusters.get(key); if (existing) existing.phase = 'Pending'; clearIngress(key); return; }
    let cluster = tenantClusters.get(key);
    if (!cluster) {
      const saved = restored.get(key);
      const runtime = await createTenantRuntime(saved?.state);
      if (stopped) { runtime.stop(); return; }
      const token = saved?.token ?? crypto.randomUUID();
      const server = `https://${name}.${ns}.tab.invalid`;
      const available = () => tenantClusters.get(key)?.phase === 'Ready';
      const endpoint: ClusterEndpoint = { server, token,
        client: new Kube(async (path, init) => {
          if (!available()) return new Response(JSON.stringify({ message: 'control plane is unavailable' }), { status: 503 });
          try { return Response.json(await runtime.client.req(init?.method ?? 'GET', path, init?.body, init?.headers?.['Content-Type'])); }
          catch (e) { if (e instanceof ApiError) return new Response(e.body, { status: e.status }); throw e; }
        }),
        kubectl: (args, stdin) => available() ? tenantKubectl(runtime, key, args, stdin) : Promise.resolve({ code: 1, stdout: '', stderr: 'Unable to connect to the server: control plane is unavailable\n' }),
      };
      cluster = { ns, name, phase: 'Ready', runtime, endpoint };
      tenantClusters.set(key, cluster); endpoints.set(server, endpoint); restored.delete(key);
      startFlux(endpoint, env.log);
      // Kamaji admin kubeconfig contract; CAP Kamaji additionally copies it to <cluster>-kubeconfig.
      for (const suffix of ['admin-kubeconfig', 'kubeconfig']) await apply({ apiVersion: 'v1', kind: 'Secret', metadata: { name: `${name}-${suffix}`, namespace: ns, ownerReferences: owner(kcp), labels: { 'apps.cozystack.io/application.group': 'apps.cozystack.io', 'apps.cozystack.io/application.kind': 'Kubernetes', 'apps.cozystack.io/application.name': name.replace(/^kubernetes-/, '') } }, type: 'Opaque', data: suffix === 'admin-kubeconfig'
        // Kamaji admin-kubeconfig keys (admin.conf, super-admin.conf and their .svc variants); Cozystack docs read super-admin.conf.
        ? Object.fromEntries(['admin.conf', 'admin.svc', 'super-admin.conf', 'super-admin.svc'].map((k) => [k, btoa(clusterConfig(name.replace(/^kubernetes-/, ''), server, token))]))
        : { value: btoa(clusterConfig(name.replace(/^kubernetes-/, ''), server, token)) } });
    }
    cluster.phase = 'Ready';
    const mds = await env.client.getOr(apiPath(CAPI, 'machinedeployments', ns));
    const workerVMs: Obj[] = [];
    // The Kubernetes version of each worker: its pool's MachineDeployment (nodegroup.yaml, versions.yaml), else the control plane's.
    const versions = new Map<string, string>();
    for (const md of mds?.items ?? []) {
      if (md.spec.clusterName !== name) continue;
      const ref = md.spec.template.spec.infrastructureRef;
      const tpl = await env.client.get(apiPath(INFRA, 'kubevirtmachinetemplates', ns, ref.name));
      let running = 0;
      const count = poolSize(md);
      // CAPI v1.14 (capi-providers-core appVersion): the MachineSet is named <MachineDeployment>-<5 random>, a new one
      // per machine template (the KubevirtMachineTemplate name carries nodegroup.yaml's content hash, and
      // spec.template.spec.version is part of the template too: golden 04, the v1.34 → v1.35 pool upgrade replaced
      // MachineSet x6br2 by s8zkw), and each Machine (and its KubevirtMachine, VM and Node)
      // {{ .machineSet.name }}-{{ .random }}. Stable pseudo-random suffixes here.
      const msVersion = md.spec.template.spec.version;
      const machineSet = `${md.metadata.name}-${capiRandom(msVersion ? `${ref.name}/${msVersion}` : String(ref.name))}`;
      const names = Array.from({ length: count }, (_, i) => `${machineSet}-${capiRandom(`${machineSet}/${i}`)}`);
      const existingVMs: Obj[] = (await env.client.get(apiPath('kubevirt.io/v1', 'virtualmachines', ns))).items.filter((v: Obj) => v.metadata.ownerReferences?.some((r: Obj) => r.uid === md.metadata.uid));
      const obsolete = existingVMs.filter((v) => !names.includes(v.metadata.name));
      let surgeSlots = count + 1 - existingVMs.length;
      for (let i = 0; i < count; i++) {
        const machineName = names[i];
        const fresh = !existingVMs.some((v) => v.metadata.name === machineName);
        // kubernetes-nodes nodegroup.yaml RollingUpdate maxSurge=1/maxUnavailable=0.
        if (fresh && obsolete.length && surgeSlots-- <= 0) continue;
        if (fresh) {
          // A new MachineSet for a new template: the MachineDeployment creates it with its replicas, then the MachineSet its Machine.
          if (!existingVMs.some((v) => machineSetOf(v.metadata.name) === machineSet) && !names.slice(0, i).some((x) => existingVMs.some((v) => v.metadata.name === x))) {
            await capiEvent(ns, 'MachineDeployment', md.metadata.name, 'SuccessfulCreate', `Created MachineSet ${ns}/${machineSet} with ${count} replicas`, 'machinedeployment-controller', md.metadata.uid);
          }
          await capiEvent(ns, 'MachineSet', machineSet, 'SuccessfulCreate', `Created Machine "${machineName}"`, 'machineset-controller');
        }
        const metadata = { name: machineName, namespace: ns, labels: md.spec.template.metadata.labels, ownerReferences: owner(md) };
        const spec = tpl.spec.template.spec;
        await apply({ apiVersion: INFRA, kind: 'KubevirtMachine', metadata, spec });
        const vm = structuredClone(spec.virtualMachineTemplate);
        vm.spec.template.metadata ??= {};
        vm.spec.template.metadata.labels = { ...vm.spec.template.metadata.labels, 'cluster.x-k8s.io/role': 'worker', 'cluster.x-k8s.io/cluster-name': name };
        vm.apiVersion = 'kubevirt.io/v1'; vm.kind = 'VirtualMachine'; vm.metadata = { ...vm.metadata, ...metadata };
        const created = await env.client.ensure(apiPath(INFRA, 'kubevirtmachines', ns), { apiVersion: INFRA, kind: 'KubevirtMachine', metadata, spec });
        const machine = created ?? await env.client.get(apiPath(INFRA, 'kubevirtmachines', ns, machineName));
        for (const dv of vm.spec.dataVolumeTemplates ?? []) {
          const oldName = dv.metadata.name;
          dv.metadata.name = `${machineName}-${oldName}`;
          for (const volume of vm.spec.template.spec.volumes ?? []) if (volume.dataVolume?.name === oldName) volume.dataVolume.name = dv.metadata.name;
          await apply({ apiVersion: 'cdi.kubevirt.io/v1beta1', kind: 'DataVolume', ...dv, metadata: { ...dv.metadata, namespace: ns, ownerReferences: owner(machine) } });
        }
        await apply(vm);
        const vmi = await env.client.getOr(apiPath('kubevirt.io/v1', 'virtualmachineinstances', ns, machineName));
        if (vmi) { workerVMs.push(vmi); versions.set(machineName, md.spec.template.spec.version ?? kcp.spec.version); }
        const isRunning = !!vmi && workerReady(vmi);
        if (isRunning) running++;
        const before = await env.client.getOr(apiPath(CAPI, 'machines', ns, machineName));
        await apply({ apiVersion: CAPI, kind: 'Machine', metadata, spec: { ...md.spec.template.spec, infrastructureRef: { apiVersion: INFRA, kind: 'KubevirtMachine', name: machineName } } });
        if (isRunning && before?.status?.phase !== 'Running') {
          const m = await env.client.getOr(apiPath(CAPI, 'machines', ns, machineName));
          await capiEvent(ns, 'Machine', machineName, 'SuccessfulSetNodeRef', machineName, 'machine-controller', m?.metadata?.uid);
        }
        // CAPI MachinePhase enum (api/v1beta1/machine_types.go).
        await env.client.merge(apiPath(CAPI, 'machines', ns, machineName, 'status'), { status: { phase: isRunning ? 'Running' : 'Provisioning', infrastructureReady: isRunning, bootstrapReady: true, ...(isRunning ? { nodeRef: { kind: 'Node', name: machineName } } : {}) } });
        await env.client.merge(apiPath(INFRA, 'kubevirtmachines', ns, machineName, 'status'), { status: { ready: isRunning } });
      }
      // Keep old ready workers until replacements provide the requested capacity.
      const oldVMIs = await Promise.all(obsolete.map((v) => env.client.getOr(apiPath('kubevirt.io/v1', 'virtualmachineinstances', ns, v.metadata.name))));
      let deleteBudget = count === 0 ? obsolete.length : Math.max(0, oldVMIs.filter((v) => v && workerReady(v)).length + running - count);
      for (const [index, vm] of obsolete.entries()) {
        const old = vm.metadata.name, oldKey = `${ns}/${old}`;
        const keepNode = () => { if (oldVMIs[index]) { workerVMs.push(oldVMIs[index]!); versions.set(old, md.spec.template.spec.version ?? kcp.spec.version); } };
        if (deleting.has(oldKey) || deleteBudget > 0 || !oldVMIs[index] || !workerReady(oldVMIs[index]!)) {
          if (!deleting.has(oldKey) && oldVMIs[index] && workerReady(oldVMIs[index]!)) deleteBudget--;
          const machine = await env.client.getOr(apiPath(CAPI, 'machines', ns, old));
          // A ready old worker is drained first: the phase Deleting, its node cordoned, for DRAIN_MS (golden 04:121–123).
          if (machine && oldVMIs[index] && workerReady(oldVMIs[index]!)) {
            if (!deleting.has(oldKey)) {
              deleting.set(oldKey, Date.now());
              await capiEvent(ns, 'MachineDeployment', md.metadata.name, 'SuccessfulScale', `Scaled down MachineSet ${machineSetOf(old)}: 1 -> 0`, 'machinedeployment-controller', md.metadata.uid);
              await cluster!.runtime.client.merge(`/api/v1/nodes/${old}`, { spec: { unschedulable: true } }).catch(() => {});
            }
            if (Date.now() - deleting.get(oldKey)! < DRAIN_MS) {
              await env.client.merge(apiPath(CAPI, 'machines', ns, old, 'status'), { status: { phase: 'Deleting' } }).catch(() => {});
              keepNode();
              continue;
            }
            await capiEvent(ns, 'Machine', old, 'SuccessfulDrainNode', `success draining Machine's node "${old}"`, 'machine-controller', machine.metadata.uid);
            await capiEvent(ns, 'Machine', old, 'NodeVolumesDetached', `success waiting for node volumes detaching Machine's node "${old}"`, 'machine-controller', machine.metadata.uid);
          }
          deleting.delete(oldKey);
          for (const [version, plural] of [['kubevirt.io/v1', 'virtualmachines'], [CAPI, 'machines'], [INFRA, 'kubevirtmachines']]) await env.client.del(apiPath(version, plural, ns, old));
          if (machine) await capiEvent(ns, 'MachineSet', machineSetOf(old), 'SuccessfulDelete', `Deleted Machine "${old}"`, 'machineset-controller');
        } else keepNode();
      }
      await env.client.merge(apiPath(CAPI, 'machinedeployments', ns, md.metadata.name, 'status'), { status: { replicas: count, readyReplicas: running, availableReplicas: running, updatedReplicas: count, observedGeneration: md.metadata.generation, phase: running === count ? 'Running' : 'ScalingUp' } });
    }
    await reconcileWorkers(cluster.runtime.client, workerVMs, key, (p) => databaseProbe(env.client, cluster!.runtime.client, key, p), (vm) => versions.get(vm.metadata.name) ?? kcp.spec.version);
    await syncTenantVolumes(env.client, cluster.runtime.client, ns, name).catch((e) => env.log(`tenant CSI ${key}: ${String(e)}`));
    await reconcileLoadBalancers(env.client, cluster.runtime.client, ns, kcp);
    const app = await env.client.getOr(`/apis/apps.cozystack.io/v1alpha1/namespaces/${ns}/kuberneteses/${name.replace(/^kubernetes-/, '')}`);
    const options = app?.spec?.addons?.ingressNginx ?? {};
    const namespace = await env.client.get(`/api/v1/namespaces/${ns}`);
    const ingressNs = namespace.metadata.labels?.['namespace.cozystack.io/ingress'] ?? ns;
    // Cozystack extra/ingress fullnameOverride; same service E2 allocates in the management API.
    const ingressName = `${ingressNs.replace(/^tenant-/, '')}-ingress-controller`;
    const parent = await env.client.getOr(apiPath('v1', 'services', ingressNs, ingressName));
    const parentDeployment = await env.client.getOr(apiPath('apps/v1', 'deployments', ingressNs, ingressName));
    await syncCertManager(cluster.runtime.client, !!app?.spec?.addons?.certManager?.enabled).catch((e) => env.log(`tenant cert-manager ${key}: ${String(e)}`));
    await syncIngress(cluster.runtime.client, key, { ...options, ...(options.exposeMethod !== 'LoadBalancer' ? { publication: { ip: parent?.status?.loadBalancer?.ingress?.[0]?.ip, ready: (parentDeployment?.status?.readyReplicas ?? 0) > 0, from: `ingress-nginx ${ingressNs}` } } : {}) });
  };
  const tick = async () => {
    if (stopped || busy) return;
    busy = true;
    try {
      const list = await env.client.getOr(apiPath(KCP, 'kamajicontrolplanes'));
      const live = new Set((list?.items ?? []).map((o: Obj) => `${o.metadata.namespace}/${o.metadata.name}`));
      for (const [key, c] of tenantClusters) if (!live.has(key)) { stopFlux(c.endpoint); clearIngress(`${c.ns}/${c.name}`); endpoints.delete(c.endpoint.server); c.runtime.stop(); tenantClusters.delete(key); }
      for (const kcp of list?.items ?? []) { if (stopped) break; await reconcile(kcp); }
    } catch (e) { env.log(`tenant Kubernetes: ${String(e)}`); }
    finally { busy = false; }
  };
  const timer = setInterval(() => void tick(), env.stepMs ?? 3000);
  const stopLeases = startNodeLeases(() => [...tenantClusters].filter(([, c]) => c.phase === 'Ready').map(([key, c]) => ({ key, client: c.runtime.client })), 5_000, (e) => env.log(`tenant node lease: ${String(e)}`));
  return { name: 'tenant-kubernetes', stop() { stopped = true; clearInterval(timer); stopLeases(); leaseHolders.clear(); for (const c of tenantClusters.values()) { stopFlux(c.endpoint); clearIngress(`${c.ns}/${c.name}`); endpoints.delete(c.endpoint.server); c.runtime.stop(); } tenantClusters.clear(); }, tick };
}
registerEmulator('tenant-kubernetes', startTenantClusters);
registerState('e4-clusters', {
  async save() { return await Promise.all([...tenantClusters].map(async ([key, c]) => ({ key, token: c.endpoint.token, state: await c.runtime.save() }))); },
  async load(data) { for (const item of data as { key: string; token: string; state: ClusterState }[]) restored.set(item.key, item); },
});
