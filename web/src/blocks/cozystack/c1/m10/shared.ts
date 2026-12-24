// Helpers of modules 10–12 of the course «Cozystack для команд приложений»:
// the section builders of C0 (text, figure, quiz, look, lab, after…) with the
// block id of C1, the names of the course story and the sources the lessons
// cite. The single-answer builder `mcq` is C0's, so the correct answers are
// spread over the on-screen slots the same way.

import { bi } from '../../../../core/i18n';
import type { Concept, Lesson, Section, SourceLink, Sources } from '../../../../core/types';
import { after, callout, figure, finalTitle as c0FinalTitle, howto, lab, look, mcq, more, options, quiz, summary, text } from '../../c0/m3/shared';

export { after, callout, figure, howto, lab, look, mcq, more, options, quiz, summary, text };

export const BLOCK = 'cozystack-app-teams';
export const VERIFIED = 'Cozystack 1.8.0';
export const finalTitle = c0FinalTitle;

/** The module test section: the same shape as C0's, with the C1 wording. */
export const moduleQuiz = (n: number, items: string[]): Section => ({ id: 'test', kind: 'quiz', step: 'exit', title: bi(`Тест модуля ${n}`, `Module ${n} quiz`), items });

/**
 * The platform of the course story. Tenant academy publishes through the
 * ingress controller of tenant-root (label namespace.cozystack.io/ingress,
 * golden 02-tenants.txt); its host is built from the root host the way the
 * recorded platform built `academy.185-126-159-236.sslip.io`. The in-tab
 * platform takes its addresses from its MetalLB pool 192.168.100.100–250
 * (net/controller.ts POOL): other Services get the first free one from .100,
 * and the labs pin the root ingress at .201 with the annotation
 * metallb.io/loadBalancerIPs (labs/front-https.ts, labs/capstone.ts).
 */
export const NAMES = {
  ingressIp: '192.168.100.201',
  rootHost: '192-168-100-201.sslip.io',
  tenantHost: 'academy.192-168-100-201.sslip.io',
  frontHost: 'front.academy.192-168-100-201.sslip.io',
  lbIp: '192.168.100.205',
  reportsIp: '192.168.100.206',
};

/** A concept of C1, introduced in a lesson of this course. */
export const concept = (id: string, introducedIn: string, term: [string, string], short: [string, string], forms?: Concept['forms']): Concept => ({
  id,
  term: bi(term[0], term[1]),
  short: bi(short[0], short[1]),
  introducedIn: `${BLOCK}.${introducedIn}`,
  scan: false,
  ...(forms ? { forms } : {}),
});

/** A lesson of C1 with the fields every lesson of these modules shares. */
export function lesson(l: Omit<Lesson, 'block' | 'verifiedVersion' | 'tier' | 'id'> & { slug: string; tier?: Lesson['tier'] }): Lesson {
  const { slug, tier, ...rest } = l;
  return { id: `${BLOCK}.${slug}`, block: BLOCK, tier: tier ?? 'core', verifiedVersion: VERIFIED, ...rest };
}

// ── sources ──

const docs = (title: string, path: string): SourceLink => ({ title: `${title} — Cozystack documentation v1.8`, url: `https://cozystack.io/docs/v1.8/${path}` });
const gh = (title: string, path: string): SourceLink => ({ title: `${title} — Cozystack v1.8.0 source`, url: `https://github.com/cozystack/cozystack/tree/v1.8.0/${path}` });
const ext = (title: string, url: string): SourceLink => ({ title, url });

export const S = {
  network: docs('Networking architecture', 'networking/architecture/'),
  ingress: docs('Ingress', 'operations/services/ingress/'),
  kubernetesApp: docs('Managed Kubernetes', 'kubernetes/'),
  postgresApp: docs('Managed PostgreSQL Service', 'applications/postgres/'),
  tcpBalancer: docs('TCP Balancer', 'networking/tcp-balancer/'),
  monitoring: docs('Monitoring', 'operations/services/monitoring/'),
  alerting: docs('Alerting', 'operations/services/monitoring/alerting/'),
  logs: docs('Logs', 'operations/services/monitoring/logs/'),
  credentials: docs('Application credentials', 'cozystack-api/credentials/'),
  tenantApp: docs('Tenant', 'applications/tenant/'),
  kubernetesChart: gh('The kubernetes chart: ingress.yaml and the ingress-nginx addon', 'packages/apps/kubernetes/templates'),
  kubernetesValues: gh('The kubernetes chart values', 'packages/apps/kubernetes/values.yaml'),
  nodesValues: gh('The kubernetes-nodes chart values (roles)', 'packages/apps/kubernetes-nodes/values.yaml'),
  postgresChart: gh('The postgres chart: external-svc.yaml and values', 'packages/apps/postgres'),
  tenantChart: gh('The tenant chart values', 'packages/apps/tenant/values.yaml'),
  tcpChart: gh('The tcp-balancer chart', 'packages/apps/tcp-balancer'),
  monitoringChart: gh('The monitoring chart values', 'packages/extra/monitoring/values.yaml'),
  dashboards: gh('Grafana dashboards of the platform', 'packages/system/monitoring/dashboards.list'),
  alerts: gh('Alert rules of the monitoring agents', 'packages/system/monitoring-agents/alerts'),
  cnpgAlerts: gh('CloudNativePG alert rules', 'packages/system/postgres-operator/alerts/cnpg-default-alerts.yaml'),
  changelog: gh('Cozystack v1.8.0 changelog', 'docs/changelogs/v1.8.0.md'),
  metallb: ext('MetalLB: concepts', 'https://metallb.universe.tf/concepts/'),
  metallbL2: ext('MetalLB v0.16.1: layer 2 mode', 'https://metallb.universe.tf/concepts/layer2/'),
  metallbAnnounce: ext('MetalLB v0.16.1: speaker/layer2_controller.go (with externalTrafficPolicy Local only nodes with a ready endpoint announce)', 'https://github.com/metallb/metallb/blob/v0.16.1/speaker/layer2_controller.go'),
  l2Advertisement: gh('The MetalLB pool and L2Advertisement Cozystack installs in its own tests', 'hack/e2e-post-install-prep.sh'),
  sslip: ext('sslip.io: DNS for any IP address', 'https://sslip.io/'),
  ingressNginx: ext('Ingress-NGINX: TLS/HTTPS and SSL passthrough', 'https://kubernetes.github.io/ingress-nginx/user-guide/tls/'),
  kccm: ext('KubeVirt cloud provider (load balancers for tenant clusters)', 'https://github.com/kubevirt/cloud-provider-kubevirt'),
  certManager: ext('cert-manager: securing Ingress resources', 'https://cert-manager.io/docs/usage/ingress/'),
  curl: ext('curl: SSL certificate verification', 'https://curl.se/docs/sslcerts.html'),
  pgSsl: ext('PostgreSQL: libpq SSL support (sslmode)', 'https://www.postgresql.org/docs/current/libpq-ssl.html'),
  fluxInstall: ext('Flux: flux install', 'https://fluxcd.io/flux/cmd/flux_install/'),
  gitRepository: ext('Flux: GitRepository', 'https://fluxcd.io/flux/components/source/gitrepositories/'),
  kustomization: ext('Flux: Kustomization', 'https://fluxcd.io/flux/components/kustomize/kustomizations/'),
  fluxRemote: ext('Flux: Kustomization, remote clusters and kubeConfig', 'https://fluxcd.io/flux/components/kustomize/kustomizations/#kubeconfig-remote-clusters'),
  workshopGitops: ext('Cozystack workshop by Ænix, lab 5: infrastructure in Git', 'https://github.com/aenix-org/cozystack-workshop'),
  victoriaLogs: ext('VictoriaLogs: LogsQL', 'https://docs.victoriametrics.com/victorialogs/logsql/'),
  alerta: ext('Alerta documentation', 'https://docs.alerta.io/'),
  runbooks: ext('Prometheus operator runbooks', 'https://runbooks.prometheus-operator.dev/'),
  pgErrors: ext('PostgreSQL error codes', 'https://www.postgresql.org/docs/current/errcodes-appendix.html'),
  events: ext('Debug Running Pods — Kubernetes documentation', 'https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/'),
};

/** The same list in both languages: the documentation is in English. */
export const src = (links: SourceLink[]): Sources => ({ en: links, ru: links });
