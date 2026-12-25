// The alerts of the simulator lab c2.alert-storm (C2-DESIGN «Модуль 7»).
//
// Background: the alert list of a platform that has run for months, line for
// line as golden stand-c2-2026-12-24/11-platform-alerts.txt recorded it in
// vmalert of tenant-root (grouped by rule, severity and state; the golden
// leaves the namespaces of the workshop cluster's tenants out, and so does the
// lab). 209 HelmReleaseSuspended warnings dominate it: 207 of them are for
// HelmReleases in tenant namespaces, 2 in platform namespaces.
//
// The storm: thirty alerts that start firing within nine minutes of one night
// on Vellum's platform, behind which stand three causes:
//  - node: the node srv3 (10.0.0.13, one of the three nodes that carry the
//    OVN databases) loses its connections to the other members of the OVN
//    cluster at 03:07:40; twenty-one alerts follow from it;
//  - package: the HelmRelease cozy-keycloak/keycloak of the platform package
//    fails by its own error, and the HelmReleases that list it in dependsOn
//    (application-definition-crd, cozystack-controller, cozystack-api, as
//    golden stand-c2-2026-12-24/06 recorded with OIDC on) stop with Flux's
//    «dependency is not ready»; seven alerts;
//  - namespace: the namespaces of the offboarded customer pilot (module 2,
//    lab c2.offboard) stay in Terminating: the child tenant-vellum-pilot-dev
//    holds an object with a finalizer, and the parent waits for its child, as
//    the child went first in golden stand-c2-2026-12-24/12; two alerts.
//
// Every summary and description is rendered from the annotation templates of
// the rule in Cozystack v1.8.0 (packages/system/monitoring-agents/alerts/,
// file and line next to each rule), with the labels the rule keeps; the time
// an alert goes firing is the start of its cause plus the rule's `for`.
// Modelled, not recorded: the job and service names of the TargetDown alerts
// follow the DaemonSets of the namespaces they name, the OVN server and
// cluster ids are invented, and so are the node names and addresses.

export type Cause = 'node' | 'package' | 'namespace';
export type Action = 'fix' | 'escalate' | 'consequence';

export interface Rule {
  name: string;
  severity: 'critical' | 'major' | 'warning' | 'informational';
  for: string;
  summary: string;
  description: string;
  /** File and line in packages/system/monitoring-agents/alerts/ of v1.8.0. */
  source: string;
}

/** The rules of the storm, their templates as written in v1.8.0. */
export const RULES: Record<string, Rule> = {
  OVNMemberNotConnected: { name: 'OVNMemberNotConnected', severity: 'warning', for: '2m', summary: 'OVN {{ $labels.db }} member not connected', description: 'Member {{ $labels.sid }} (ip={{ $labels.ip }}) reports no cluster connectivity.', source: 'kubeovn-plunger.yaml:10' },
  OVNMemberLagging: { name: 'OVNMemberLagging', severity: 'warning', for: '2m', summary: 'OVN {{ $labels.db }} member lagging', description: 'Log index gap {{ $value }} behind leader (sid={{ $labels.sid }}) is high.', source: 'kubeovn-plunger.yaml:26' },
  OVNConsensusSplitView: { name: 'OVNConsensusSplitView', severity: 'warning', for: '5m', summary: 'OVN {{ $labels.db }} inconsistent views', description: 'Majority exists but not all members agree. Investigate minority nodes.', source: 'kubeovn-plunger.yaml:42' },
  OVNSuspectStale: { name: 'OVNSuspectStale', severity: 'warning', for: '2m', summary: 'OVN {{ $labels.db }} stale member(s) suspected', description: 'Candidates exist to kick from cluster membership.', source: 'kubeovn-plunger.yaml:50' },
  NodeNetworkInterfaceFlapping: { name: 'NodeNetworkInterfaceFlapping', severity: 'warning', for: '2m', summary: 'Network interface is often changing its status', description: 'Network interface "{{ $labels.device }}" changing its up status often on node-exporter {{ $labels.namespace }}/{{ $labels.pod }}', source: 'node-network.yaml:10' },
  etcdMembersDown: { name: 'etcdMembersDown', severity: 'critical', for: '10m', summary: 'etcd cluster members are down.', description: 'etcd cluster "{{ $labels.job }}": members are down ({{ $value }}).', source: 'etcd.yaml:10' },
  etcdHighNumberOfLeaderChanges: { name: 'etcdHighNumberOfLeaderChanges', severity: 'warning', for: '5m', summary: 'etcd cluster has high number of leader changes.', description: 'etcd cluster "{{ $labels.job }}": {{ $value }} leader changes within the last 15 minutes. Frequent elections may be a sign of insufficient resources, high network latency, or disruptions by other components and should be investigated.', source: 'etcd.yaml:52' },
  TargetDown: { name: 'TargetDown', severity: 'warning', for: '10m', summary: 'One or more targets are unreachable.', description: '{{ printf "%.4g" $value }}% of the {{ $labels.job }}/{{ $labels.service }} targets in {{ $labels.namespace }} namespace are down.', source: 'general.rules.yaml:10' },
  HelmReleaseNotReady: { name: 'HelmReleaseNotReady', severity: 'major', for: '5m', summary: 'HelmRelease {{ $labels.name }} in namespace {{ $labels.exported_namespace }} is not ready', description: 'HelmRelease {{ $labels.name }} in namespace {{ $labels.exported_namespace }} is in an unready state for more than 15 minutes.', source: 'flux.yaml:9' },
  KubePodCrashLooping: { name: 'KubePodCrashLooping', severity: 'warning', for: '15m', summary: 'Pod is crash looping.', description: 'Pod {{ $labels.namespace }}/{{ $labels.pod }} ({{ $labels.container }}) is in waiting state (reason: "CrashLoopBackOff").', source: 'kubernetes-apps.yaml:10' },
  KubeStatefulSetReplicasMismatch: { name: 'KubeStatefulSetReplicasMismatch', severity: 'warning', for: '15m', summary: 'StatefulSet has not matched the expected number of replicas.', description: 'StatefulSet {{ $labels.namespace }}/{{ $labels.statefulset }} has not matched the expected number of replicas for longer than 15 minutes.', source: 'kubernetes-apps.yaml:93' },
  KubeNamespaceStuckTerminating: { name: 'KubeNamespaceStuckTerminating', severity: 'warning', for: '30m', summary: 'A namespace has been terminating for more than 30 minutes.', description: 'Namespace {{ $labels.namespace }} in cluster {{ $labels.cluster }} has been in phase Terminating for more than 30 minutes. Usually an object inside it still carries a finalizer. The conditions in the namespace status list the remaining resource types and finalizers.', source: 'namespace-deletion.yaml:10' },
};

/** Fills a template of a rule's annotation the way vmalert does for the few functions these rules use. */
export function render(tpl: string, labels: Record<string, string>, value?: number): string {
  return tpl
    .replace(/\{\{\s*printf\s+"%\.4g"\s+\$value\s*\}\}/g, () => (value === undefined ? '' : String(Number(value.toPrecision(4)))))
    .replace(/\{\{\s*\$value\s*\}\}/g, () => (value === undefined ? '' : String(value)))
    .replace(/\{\{\s*\$labels\.([a-z_]+)\s*\}\}/g, (_, k: string) => labels[k] ?? '');
}

export interface StormAlert {
  id: string;
  rule: string;
  /** When the alert started firing, UTC. */
  at: string;
  labels: Record<string, string>;
  value?: number;
  cause: Cause;
  /** The actions a correct triage may give this alert. */
  accept: Action[];
}

/** The platform's nodes in the lab: the first three carry the control plane and the OVN databases; `exporter` is the node-exporter pod of the node. */
export const NODES = [
  { name: 'srv1', exporter: 'node-exporter-4rqmw', ip: '10.0.0.11', roles: 'control-plane, ovn-central' },
  { name: 'srv2', exporter: 'node-exporter-b9t5c', ip: '10.0.0.12', roles: 'control-plane, ovn-central' },
  { name: 'srv3', exporter: 'node-exporter-x7k2p', ip: '10.0.0.13', roles: 'control-plane, ovn-central' },
  { name: 'srv4', exporter: 'node-exporter-m2v8d', ip: '10.0.0.14', roles: '—' },
  { name: 'srv5', exporter: 'node-exporter-q6hzn', ip: '10.0.0.15', roles: '—' },
  { name: 'srv6', exporter: 'node-exporter-t3jfs', ip: '10.0.0.16', roles: '—' },
];

const node = (id: string, rule: string, at: string, labels: Record<string, string>, value?: number, accept: Action[] = ['consequence']): StormAlert => ({ id, rule, at, labels, value, cause: 'node', accept });
const pkg = (id: string, rule: string, at: string, labels: Record<string, string>, accept: Action[] = ['consequence']): StormAlert => ({ id, rule, at, labels, cause: 'package', accept });
const ns = (id: string, at: string, namespace: string, accept: Action[]): StormAlert => ({ id, rule: 'KubeNamespaceStuckTerminating', at, labels: { cluster: 'cozystack', namespace }, cause: 'namespace', accept });
const target = (id: string, at: string, job: string, namespace: string) => node(id, 'TargetDown', at, { job, namespace, service: job }, 16.666666666666668);
const hr = (id: string, at: string, exported_namespace: string, name: string, accept: Action[] = ['consequence']) => pkg(id, 'HelmReleaseNotReady', at, { exported_namespace, name, service: 'fluxcd' }, accept);

/**
 * The thirty alerts in the order they started firing. The node srv3 lost its OVN
 * connections at 03:07:40: the 2m rules fire from 03:09:40, the 5m rules from
 * 03:12:40, the 10m rules from 03:17:40. Keycloak's pods crash-loop from
 * 02:56, its HelmRelease failed at 03:07 and the HelmReleases behind it went
 * not ready between 03:10 and 03:13. The customer pilot was deleted at 02:46.
 */
export const STORM: StormAlert[] = [
  node('a01', 'OVNMemberNotConnected', '03:09:40', { db: 'OVN_Northbound', sid: '3c1e', ip: '10.0.0.13' }, undefined, ['escalate', 'consequence']),
  node('a02', 'OVNMemberNotConnected', '03:09:41', { db: 'OVN_Southbound', sid: '9b7d', ip: '10.0.0.13' }, undefined, ['escalate', 'consequence']),
  node('a03', 'NodeNetworkInterfaceFlapping', '03:09:45', { device: 'eth0', namespace: 'cozy-monitoring', pod: 'node-exporter-x7k2p' }, undefined, ['escalate', 'consequence']),
  node('a04', 'OVNSuspectStale', '03:09:50', { db: 'OVN_Northbound', cid: 'e04a' }),
  node('a05', 'OVNSuspectStale', '03:09:50', { db: 'OVN_Southbound', cid: '51f8' }),
  node('a06', 'OVNMemberLagging', '03:10:20', { db: 'OVN_Northbound', sid: '3c1e' }, 1843),
  node('a07', 'OVNMemberLagging', '03:10:21', { db: 'OVN_Southbound', sid: '9b7d' }, 2210),
  pkg('a08', 'KubePodCrashLooping', '03:11:02', { namespace: 'cozy-keycloak', pod: 'keycloak-0', container: 'keycloak' }, ['consequence', 'fix']),
  pkg('a09', 'KubePodCrashLooping', '03:11:30', { namespace: 'cozy-keycloak', pod: 'keycloak-1', container: 'keycloak' }, ['consequence', 'fix']),
  hr('a10', '03:12:00', 'cozy-keycloak', 'keycloak', ['fix']),
  pkg('a11', 'KubeStatefulSetReplicasMismatch', '03:12:10', { namespace: 'cozy-keycloak', statefulset: 'keycloak' }, ['consequence', 'fix']),
  node('a12', 'OVNConsensusSplitView', '03:12:40', { db: 'OVN_Northbound', cid: 'e04a' }),
  node('a13', 'OVNConsensusSplitView', '03:12:41', { db: 'OVN_Southbound', cid: '51f8' }),
  node('a14', 'etcdHighNumberOfLeaderChanges', '03:13:10', { job: 'tenant-root/etcd-pod-scrape', instance: '10.244.3.21:2381' }, 4),
  hr('a15', '03:15:04', 'cozy-system', 'application-definition-crd'),
  hr('a16', '03:16:12', 'cozy-system', 'cozystack-controller'),
  ns('a17', '03:16:30', 'tenant-vellum-pilot-dev', ['fix']),
  ns('a18', '03:17:02', 'tenant-vellum-pilot', ['consequence']),
  node('a19', 'etcdMembersDown', '03:17:40', { job: 'tenant-root/etcd-pod-scrape' }, 1),
  node('a20', 'etcdMembersDown', '03:17:41', { job: 'tenant-vellum/etcd-pod-scrape' }, 1),
  node('a21', 'etcdMembersDown', '03:17:41', { job: 'tenant-vellum-nordline/etcd-pod-scrape' }, 1),
  target('a22', '03:17:50', 'node-exporter', 'cozy-monitoring'),
  target('a23', '03:17:51', 'kubelet', 'kube-system'),
  target('a24', '03:17:55', 'kube-ovn-cni', 'cozy-kubeovn'),
  target('a25', '03:17:58', 'kube-ovn-pinger', 'cozy-kubeovn'),
  target('a26', '03:18:02', 'cilium-agent', 'cozy-cilium'),
  target('a27', '03:18:10', 'linstor-satellite', 'cozy-linstor'),
  hr('a28', '03:18:14', 'cozy-system', 'cozystack-api'),
  target('a29', '03:18:21', 'virt-handler', 'cozy-kubevirt'),
  target('a30', '03:18:30', 'goldpinger', 'cozy-goldpinger'),
];

/** Where each cause lies: the answer to «Где причина» of its group. */
export const CAUSE_PLACE: Record<Cause, string> = {
  node: 'node:srv3',
  package: 'hr:cozy-keycloak/keycloak',
  namespace: 'ns:tenant-vellum-pilot-dev',
};

/** The places a group can name: the nodes, the HelmReleases and the namespaces the alerts mention. */
export const PLACES: string[] = [
  ...NODES.map((n) => `node:${n.name}`),
  ...STORM.filter((a) => a.rule === 'HelmReleaseNotReady').map((a) => `hr:${a.labels.exported_namespace}/${a.labels.name}`),
  ...STORM.filter((a) => a.rule === 'KubeNamespaceStuckTerminating').map((a) => `ns:${a.labels.namespace}`),
];

/**
 * The alert list before the storm, as golden 11 printed it
 * (`… | sort | uniq -c | sort -rn`): count, rule, severity, state. `since`
 * says how long the oldest alert of the line has been firing in the lab's
 * story; the golden did not record it.
 */
export const BACKGROUND: { count: number; rule: string; severity: string; state: 'firing' | 'pending' }[] = [
  { count: 209, rule: 'HelmReleaseSuspended', severity: 'warning', state: 'firing' },
  { count: 10, rule: 'KubeContainerWaiting', severity: 'warning', state: 'firing' },
  { count: 7, rule: 'KubeNamespaceStuckTerminating', severity: 'warning', state: 'firing' },
  { count: 6, rule: 'KubeJobFailed', severity: 'warning', state: 'firing' },
  { count: 5, rule: 'KubePodNotReady', severity: 'warning', state: 'firing' },
  { count: 5, rule: 'HelmReleaseNotReady', severity: 'major', state: 'firing' },
  { count: 4, rule: 'CPUThrottlingHigh', severity: 'informational', state: 'pending' },
  { count: 3, rule: 'linstorStoragePoolAtCapacity', severity: 'warning', state: 'firing' },
  { count: 3, rule: 'KubeQuotaFullyUsed', severity: 'informational', state: 'firing' },
  { count: 3, rule: 'KubeContainerWaiting', severity: 'warning', state: 'pending' },
  { count: 3, rule: 'GitRepositorySyncFailed', severity: 'major', state: 'firing' },
  { count: 2, rule: 'PodReplicasColocated', severity: 'warning', state: 'firing' },
  { count: 2, rule: 'KubeJobFailed', severity: 'warning', state: 'pending' },
  { count: 2, rule: 'KubeDeploymentReplicasMismatch', severity: 'warning', state: 'firing' },
  { count: 2, rule: 'CPUThrottlingHigh', severity: 'informational', state: 'firing' },
  { count: 1, rule: 'Watchdog', severity: 'major', state: 'firing' },
  { count: 1, rule: 'NodeMemoryHighUtilization', severity: 'warning', state: 'pending' },
  { count: 1, rule: 'KustomizationNotApplied', severity: 'major', state: 'firing' },
  { count: 1, rule: 'KubeQuotaExceeded', severity: 'warning', state: 'firing' },
  { count: 1, rule: 'KubeQuotaAlmostFull', severity: 'informational', state: 'firing' },
  { count: 1, rule: 'KubePodCrashLooping', severity: 'warning', state: 'firing' },
  { count: 1, rule: 'KubePersistentVolumeFillingUp', severity: 'critical', state: 'firing' },
  { count: 1, rule: 'KubeMemoryQuotaOvercommit', severity: 'warning', state: 'firing' },
  { count: 1, rule: 'KubeMemoryOvercommit', severity: 'warning', state: 'firing' },
  { count: 1, rule: 'KubeDeploymentRolloutStuck', severity: 'warning', state: 'firing' },
  { count: 1, rule: 'etcdDatabaseHighFragmentationRatio', severity: 'warning', state: 'firing' },
  { count: 1, rule: 'CredentialsMigrationIncomplete', severity: 'warning', state: 'firing' },
];

/** Background lines the lab asks to set aside: the dominating suspended releases and the heartbeat. */
export const MUST_BE_BACKGROUND = ['HelmReleaseSuspended/warning/firing', 'Watchdog/major/firing'];
export const bgKey = (b: { rule: string; severity: string; state: string }) => `${b.rule}/${b.severity}/${b.state}`;
