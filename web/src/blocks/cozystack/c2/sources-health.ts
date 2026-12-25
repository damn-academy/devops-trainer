// Sources of modules 7 and 8 of course C2 (platform health, capacity): the
// v1.8.0 charts the lessons quote. Kept apart from shared.ts and
// sources-ops.ts so that modules written in parallel do not edit one list.

import type { SourceLink } from '../../../core/types';

const gh = (title: string, path: string): SourceLink => ({ title: `${title} — Cozystack v1.8.0 source`, url: `https://github.com/cozystack/cozystack/tree/v1.8.0/${path}` });
const ext = (title: string, url: string): SourceLink => ({ title, url });

export const HEALTH = {
  // Module 7: platform health.
  monitoring: gh('The monitoring package: VictoriaMetrics, VictoriaLogs, Grafana and Alerta', 'packages/system/monitoring/templates'),
  dashboardsInfra: gh('The monitoring package: the infrastructure dashboards of tenant-root', 'packages/system/monitoring/dashboards-infra.list'),
  dashboardsApps: gh('The monitoring package: the application dashboards', 'packages/system/monitoring/dashboards.list'),
  alerts: gh('monitoring-agents: the alert rules of the platform', 'packages/system/monitoring-agents/alerts'),
  fluxAlerts: gh('monitoring-agents: HelmRelease and Flux alert rules', 'packages/system/monitoring-agents/alerts/flux.yaml'),
  nsAlerts: gh('monitoring-agents: KubeNamespaceStuckTerminating', 'packages/system/monitoring-agents/alerts/namespace-deletion.yaml'),
  placementAlerts: gh('monitoring-agents: PodReplicasColocated', 'packages/system/monitoring-agents/alerts/workload-placement.yaml'),
  credentialsAlerts: gh('monitoring-agents: CredentialsMigrationIncomplete', 'packages/system/monitoring-agents/alerts/cozystack-credentials.yaml'),
  etcdAlerts: gh('monitoring-agents: etcd alert rules', 'packages/system/monitoring-agents/alerts/etcd.yaml'),
  ovnAlerts: gh('monitoring-agents: the OVN alert rules', 'packages/system/monitoring-agents/alerts/kubeovn-plunger.yaml'),
  generalAlerts: gh('monitoring-agents: TargetDown and Watchdog', 'packages/system/monitoring-agents/alerts/general.rules.yaml'),
  agentsValues: gh('monitoring-agents: fluent-bit inputs and outputs to VictoriaLogs', 'packages/system/monitoring-agents/values.yaml'),
  monitoringValues: gh('The Monitoring application: alerta.alerts (Telegram, Slack, email)', 'packages/extra/monitoring/values.yaml'),
  fluxAio: gh('flux-aio: Flux controllers in cozy-fluxcd', 'packages/core/flux-aio/flux-aio.cue'),
  vmalertDocs: ext('vmalert — VictoriaMetrics documentation', 'https://docs.victoriametrics.com/victoriametrics/vmalert/'),
  logsqlDocs: ext('LogsQL — VictoriaLogs documentation', 'https://docs.victoriametrics.com/victorialogs/logsql/'),
  alertaDocs: ext('Alerta documentation', 'https://docs.alerta.io/'),
  sreAlerting: ext('Monitoring distributed systems — Site Reliability Engineering (Google)', 'https://sre.google/sre-book/monitoring-distributed-systems/'),
  // Module 8: capacity.
  resourcesTpl: gh('cozy-lib: allocation ratios, requests and limits', 'packages/library/cozy-lib/templates/_resources.tpl'),
  platformValues: gh('The platform package: resources.cpuAllocationRatio and memoryAllocationRatio', 'packages/core/platform/values.yaml'),
  instancetypes: gh('KubeVirt instance types of the platform', 'packages/system/kubevirt-instancetypes'),
  k8sResources: ext('Resource management for pods and containers — Kubernetes documentation', 'https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/'),
  allocatable: ext('Reserve compute resources for system daemons — Kubernetes documentation', 'https://kubernetes.io/docs/tasks/administer-cluster/reserve-compute-resources/'),
  kubevirtMigration: ext('Live migration — KubeVirt user guide', 'https://kubevirt.io/user-guide/compute/live_migration/'),
};
