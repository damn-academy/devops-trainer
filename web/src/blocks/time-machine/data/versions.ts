// Kubernetes Time Machine: every minor version from v0.2 to v1.38 (no patch
// versions), the tag each sandbox is built from, the harness era, the CLI of
// that time, the API versions a learner meets there, notable changes and the
// links to the documentation, release notes and release blog post.
//
// Facts come from primary sources only, each with its URL: the git tags of
// kubernetes/kubernetes (tag dates are the tagger dates converted to US
// Pacific time, the time zone the release team worked in), the source tree at
// each tag, the GitHub release pages for v0.x, CHANGELOG/CHANGELOG-1.N.md for
// v1.2+, the kubernetes.io release blog posts and the deprecation guide.
// Design: design/k8s-time-machine/DESIGN.ru.md.

import { bi, type Bi } from '../../../core/i18n';

export type Era = 'A' | 'B' | 'C' | 'D';
export type Cli = 'kubecfg' | 'kubectl';

export interface Highlight {
  text: Bi;
  source: string;
}

export interface VersionLinks {
  /** Documentation of this version (see DOCS_LINK_CHECK for how it was chosen). */
  docs: string;
  /** Release notes: the GitHub release page for v0.x, the CHANGELOG file for v1.2+. */
  releaseNotes: string;
  /** The release announcement on kubernetes.io, where one exists. */
  blog?: string;
  /** The git tag on GitHub. */
  tag: string;
}

export interface KubeVersion {
  /** Minor version id used in routes and in feature stages: 'v0.4', 'v1.5'. */
  id: string;
  /** The git tag the sandbox is built from: 'v0.4', 'v1.5.0'. */
  tag: string;
  /** Tag date, YYYY-MM-DD (tagger date, US Pacific time). */
  date: string;
  era: Era;
  /**
   * False when the era boundary is not yet confirmed by the source tree;
   * `eraNote` then says what the tree shows.
   */
  eraVerified: boolean;
  eraNote?: Bi;
  /** The CLI a learner types first in this version. */
  cli: Cli;
  /** Every CLI shipped in the tag (cmd/ directory of the tree). */
  clis: Cli[];
  /** Note about the tag choice, when it is not the first tag of the minor. */
  tagNote?: Bi;
  highlights: Highlight[];
  links: VersionLinks;
}

const K = 'https://github.com/kubernetes/kubernetes';
const REL = (tag: string) => `${K}/releases/tag/${tag}`;
const CL = (minor: number) => `${K}/blob/master/CHANGELOG/CHANGELOG-1.${minor}.md`;
const TREE = (tag: string, path: string) => `${K}/tree/${tag}/${path}`;
const BLOB = (tag: string, path: string) => `${K}/blob/${tag}/${path}`;
const BLOG = (path: string) => `https://kubernetes.io/blog/${path}/`;
const DEPRECATION_GUIDE = 'https://kubernetes.io/docs/reference/using-api/deprecation-guide/';

/**
 * How the docs link of each version was chosen, checked on 2026-12-13 with
 * curl from the coordinator's machine and again on 2026-12-17, after v1.38:
 * - https://v1-33 … v1-37.docs.kubernetes.io/docs/home/ answer 200 over HTTPS;
 * - https://v1-0 … v1-32.docs.kubernetes.io/ resolve to Netlify but fail the
 *   TLS certificate check (curl exit code 60), and over plain HTTP they answer
 *   404, so these archives are not reachable today;
 * - https://kubernetes.io/docs/home/ answers 200 and documents v1.38;
 * - the docs/ folder of the kubernetes/kubernetes tag exists for v0.2 … v1.3
 *   (until v1.3 the user guide lived in the main repository);
 * - kubernetes/website has branches release-1.4 … release-1.36; the docs are
 *   in docs/ up to release-1.9 and in content/en/docs from release-1.10.
 */
export const DOCS_LINK_CHECK = {
  checked: '2026-12-17',
  liveArchives: ['v1.33', 'v1.34', 'v1.35', 'v1.36', 'v1.37'],
  current: 'v1.38',
  deadArchives: 'v1-0 … v1-32.docs.kubernetes.io: TLS certificate error over HTTPS, 404 over HTTP',
  repoDocs: 'v0.2 … v1.3: docs/ of the kubernetes/kubernetes tag',
  websiteDocs: 'v1.4 … v1.9: kubernetes/website release-1.N/docs; v1.10 … v1.32: release-1.N/content/en/docs',
} as const;

function minorOf(id: string): [number, number] {
  const m = /^v(\d+)\.(\d+)$/.exec(id);
  if (!m) throw new Error(`bad version id ${id}`);
  return [Number(m[1]), Number(m[2])];
}

function docsLink(id: string, tag: string): string {
  const [major, minor] = minorOf(id);
  if (major === 0 || minor <= 3) return TREE(tag, 'docs');
  if (minor <= 9) return `https://github.com/kubernetes/website/tree/release-1.${minor}/docs`;
  if (minor <= 32) return `https://github.com/kubernetes/website/tree/release-1.${minor}/content/en/docs`;
  if (minor <= 37) return `https://v1-${minor}.docs.kubernetes.io/docs/home/`;
  return 'https://kubernetes.io/docs/home/';
}

function releaseNotesLink(id: string, tag: string): string {
  const [major, minor] = minorOf(id);
  if (major === 0 || minor <= 1) return REL(tag);
  return CL(minor);
}

const BLOGS: Record<string, string> = {
  'v0.15': BLOG('2015/04/kubernetes-release-0150'),
  'v0.16': BLOG('2015/05/kubernetes-release-0160'),
  'v0.17': BLOG('2015/05/kubernetes-release-0170'),
  'v1.1': BLOG('2015/11/kubernetes-1-1-performance-upgrades-improved-tooling-and-a-growing-community'),
  'v1.2': BLOG('2016/03/kubernetes-1-2-even-more-performance-upgrades-plus-easier-application-deployment-and-management'),
  'v1.3': BLOG('2016/07/kubernetes-1-3-bridging-cloud-native-and-enterprise-workloads'),
  'v1.4': BLOG('2016/09/kubernetes-1-4-making-it-easy-to-run-on-kuberentes-anywhere'),
  'v1.5': BLOG('2016/12/kubernetes-1-5-supporting-production-workloads'),
  'v1.6': BLOG('2017/03/kubernetes-1-6-multi-user-multi-workloads-at-scale'),
  'v1.7': BLOG('2017/06/kubernetes-1-7-security-hardening-stateful-application-extensibility-updates'),
  'v1.8': BLOG('2017/09/kubernetes-18-security-workloads-and'),
  'v1.9': BLOG('2017/12/kubernetes-19-workloads-expanded-ecosystem'),
  'v1.10': BLOG('2018/03/26/kubernetes-1.10-stabilizing-storage-security-networking'),
  'v1.11': BLOG('2018/06/27/kubernetes-1.11-release-announcement'),
  'v1.12': BLOG('2018/09/27/kubernetes-1-12-release-announcement'),
  'v1.13': BLOG('2018/12/03/kubernetes-1-13-release-announcement'),
  'v1.14': BLOG('2019/03/25/kubernetes-1-14-release-announcement'),
  'v1.15': BLOG('2019/06/19/kubernetes-1-15-release-announcement'),
  'v1.16': BLOG('2019/09/18/kubernetes-1-16-release-announcement'),
  'v1.17': BLOG('2019/12/09/kubernetes-1-17-release-announcement'),
  'v1.18': BLOG('2020/03/25/kubernetes-1-18-release-announcement'),
  'v1.19': BLOG('2020/08/26/kubernetes-release-1.19-accentuate-the-paw-sitive'),
  'v1.20': BLOG('2020/12/08/kubernetes-1-20-release-announcement'),
  'v1.21': BLOG('2021/04/08/kubernetes-1-21-release-announcement'),
  'v1.22': BLOG('2021/08/04/kubernetes-1-22-release-announcement'),
  'v1.23': BLOG('2021/12/07/kubernetes-1-23-release-announcement'),
  'v1.24': BLOG('2022/05/03/kubernetes-1-24-release-announcement'),
  'v1.25': BLOG('2022/08/23/kubernetes-v1-25-release'),
  'v1.26': BLOG('2022/12/09/kubernetes-v1-26-release'),
  'v1.27': BLOG('2023/04/11/kubernetes-v1-27-release'),
  'v1.28': BLOG('2023/08/15/kubernetes-v1-28-release'),
  'v1.29': BLOG('2023/12/13/kubernetes-v1-29-release'),
  'v1.30': BLOG('2024/04/17/kubernetes-v1-30-release'),
  'v1.31': BLOG('2024/08/13/kubernetes-v1-31-release'),
  'v1.32': BLOG('2024/12/11/kubernetes-v1-32-release'),
  'v1.33': BLOG('2025/04/23/kubernetes-v1-33-release'),
  'v1.34': BLOG('2025/08/27/kubernetes-v1-34-release'),
  'v1.35': BLOG('2025/12/17/kubernetes-v1-35-release'),
  'v1.36': BLOG('2026/04/22/kubernetes-v1-36-release'),
  'v1.37': BLOG('2026/08/26/kubernetes-v1-37-release'),
  'v1.38': BLOG('2026/12/16/kubernetes-v1-38-release'),
};

/** The release blog post of a version, if kubernetes.io has one (all checked: HTTP 200). */
export function releaseBlog(id: string): string | undefined {
  return BLOGS[id];
}

// ---------------------------------------------------------------------------
// API versions served by default. One entry per group version and set of
// kinds: `from` is the first minor whose source tree carries the group version
// and whose release notes or tree show it enabled by default; `removed` is the
// first minor that no longer serves it. Alpha versions are left out because
// they are off by default.

export interface ServedApi {
  /** apiVersion as written in a manifest: 'v1beta1', 'apps/v1'. */
  apiVersion: string;
  kinds: string[];
  from: string;
  removed?: string;
  sources: string[];
}

const K8S_API = (tag: string, gv: string) => TREE(tag, `staging/src/k8s.io/api/${gv}`);

export const SERVED_APIS: ServedApi[] = [
  {
    apiVersion: 'v1beta1',
    kinds: ['Pod', 'ReplicationController', 'Service', 'Minion', 'Endpoints'],
    from: 'v0.2',
    removed: 'v0.19',
    sources: [BLOB('v0.2', 'pkg/master/master.go'), BLOB('v0.19.0', 'pkg/master/master.go')],
  },
  {
    apiVersion: 'v1beta2',
    kinds: ['Pod', 'ReplicationController', 'Service', 'Minion', 'Endpoints'],
    from: 'v0.3',
    removed: 'v0.19',
    sources: [BLOB('v0.3', 'pkg/master/master.go'), BLOB('v0.19.0', 'pkg/master/master.go')],
  },
  {
    // In the tree since v0.3, opt-in from v0.10, on by default from v0.15, off by default again in v1.0.
    apiVersion: 'v1beta3',
    kinds: ['Pod', 'ReplicationController', 'Service', 'Node', 'Endpoints', 'Secret'],
    from: 'v0.15',
    removed: 'v1.0',
    sources: [REL('v0.15.0'), REL('v1.0.0')],
  },
  {
    apiVersion: 'v1',
    kinds: ['Pod', 'ReplicationController', 'Service', 'Node', 'Secret', 'Namespace', 'PersistentVolume', 'PersistentVolumeClaim', 'ServiceAccount'],
    from: 'v0.19',
    sources: [BLOB('v0.19.0', 'pkg/master/master.go'), REL('v0.16.0')],
  },
  {
    apiVersion: 'extensions/v1beta1',
    kinds: ['HorizontalPodAutoscaler', 'Job', 'Ingress'],
    from: 'v1.1',
    removed: 'v1.22',
    sources: [REL('v1.1.1'), `${DEPRECATION_GUIDE}#ingress-v122`],
  },
  {
    apiVersion: 'extensions/v1beta1',
    kinds: ['Deployment', 'DaemonSet', 'ReplicaSet', 'NetworkPolicy', 'PodSecurityPolicy'],
    from: 'v1.2',
    removed: 'v1.16',
    sources: [CL(2), `${DEPRECATION_GUIDE}#v1-16`],
  },
  { apiVersion: 'batch/v1', kinds: ['Job'], from: 'v1.2', sources: [CL(2)] },
  { apiVersion: 'autoscaling/v1', kinds: ['HorizontalPodAutoscaler'], from: 'v1.2', sources: [CL(2)] },
  {
    apiVersion: 'storage.k8s.io/v1beta1',
    kinds: ['StorageClass'],
    from: 'v1.4',
    removed: 'v1.22',
    sources: [TREE('v1.4.0', 'pkg/apis/storage/v1beta1'), `${DEPRECATION_GUIDE}#storage-resources-v122`],
  },
  {
    apiVersion: 'apps/v1beta1',
    kinds: ['StatefulSet', 'Deployment'],
    from: 'v1.5',
    removed: 'v1.16',
    sources: [TREE('v1.5.0', 'pkg/apis/apps/v1beta1'), `${DEPRECATION_GUIDE}#statefulset-v116`],
  },
  {
    apiVersion: 'policy/v1beta1',
    kinds: ['PodDisruptionBudget', 'PodSecurityPolicy'],
    from: 'v1.5',
    removed: 'v1.25',
    sources: [TREE('v1.5.0', 'pkg/apis/policy/v1beta1'), `${DEPRECATION_GUIDE}#poddisruptionbudget-v125`],
  },
  {
    apiVersion: 'rbac.authorization.k8s.io/v1beta1',
    kinds: ['Role', 'ClusterRole', 'RoleBinding', 'ClusterRoleBinding'],
    from: 'v1.6',
    removed: 'v1.22',
    sources: [CL(6), `${DEPRECATION_GUIDE}#rbac-resources-v122`],
  },
  { apiVersion: 'storage.k8s.io/v1', kinds: ['StorageClass'], from: 'v1.6', sources: [CL(6)] },
  { apiVersion: 'networking.k8s.io/v1', kinds: ['NetworkPolicy'], from: 'v1.7', sources: [CL(7)] },
  {
    apiVersion: 'apiextensions.k8s.io/v1beta1',
    kinds: ['CustomResourceDefinition'],
    from: 'v1.7',
    removed: 'v1.22',
    sources: [CL(7), `${DEPRECATION_GUIDE}#customresourcedefinition-v122`],
  },
  {
    apiVersion: 'apps/v1beta2',
    kinds: ['Deployment', 'StatefulSet', 'DaemonSet', 'ReplicaSet'],
    from: 'v1.8',
    removed: 'v1.16',
    sources: [K8S_API('v1.8.0', 'apps/v1beta2'), `${DEPRECATION_GUIDE}#deployment-v116`],
  },
  {
    apiVersion: 'batch/v1beta1',
    kinds: ['CronJob'],
    from: 'v1.8',
    removed: 'v1.25',
    sources: [K8S_API('v1.8.0', 'batch/v1beta1'), `${DEPRECATION_GUIDE}#cronjob-v125`],
  },
  { apiVersion: 'rbac.authorization.k8s.io/v1', kinds: ['Role', 'ClusterRole', 'RoleBinding', 'ClusterRoleBinding'], from: 'v1.8', sources: [CL(8), `${DEPRECATION_GUIDE}#rbac-resources-v122`] },
  { apiVersion: 'apps/v1', kinds: ['Deployment', 'StatefulSet', 'DaemonSet', 'ReplicaSet'], from: 'v1.9', sources: [CL(9), `${DEPRECATION_GUIDE}#deployment-v116`] },
  {
    apiVersion: 'admissionregistration.k8s.io/v1beta1',
    kinds: ['ValidatingWebhookConfiguration', 'MutatingWebhookConfiguration'],
    from: 'v1.9',
    removed: 'v1.22',
    sources: [K8S_API('v1.9.0', 'admissionregistration/v1beta1'), `${DEPRECATION_GUIDE}#webhook-resources-v122`],
  },
  {
    apiVersion: 'networking.k8s.io/v1beta1',
    kinds: ['Ingress'],
    from: 'v1.14',
    removed: 'v1.22',
    sources: [K8S_API('v1.14.0', 'networking/v1beta1'), `${DEPRECATION_GUIDE}#ingress-v122`],
  },
  { apiVersion: 'coordination.k8s.io/v1', kinds: ['Lease'], from: 'v1.14', sources: [`${DEPRECATION_GUIDE}#lease-v122`] },
  { apiVersion: 'scheduling.k8s.io/v1', kinds: ['PriorityClass'], from: 'v1.14', sources: [`${DEPRECATION_GUIDE}#priorityclass-v122`] },
  { apiVersion: 'apiextensions.k8s.io/v1', kinds: ['CustomResourceDefinition'], from: 'v1.16', sources: [`${DEPRECATION_GUIDE}#customresourcedefinition-v122`] },
  { apiVersion: 'admissionregistration.k8s.io/v1', kinds: ['ValidatingWebhookConfiguration', 'MutatingWebhookConfiguration'], from: 'v1.16', sources: [`${DEPRECATION_GUIDE}#webhook-resources-v122`] },
  {
    apiVersion: 'discovery.k8s.io/v1beta1',
    kinds: ['EndpointSlice'],
    from: 'v1.17',
    removed: 'v1.25',
    sources: [K8S_API('v1.17.0', 'discovery/v1beta1'), `${DEPRECATION_GUIDE}#endpointslice-v125`],
  },
  { apiVersion: 'networking.k8s.io/v1', kinds: ['Ingress', 'IngressClass'], from: 'v1.19', sources: [`${DEPRECATION_GUIDE}#ingress-v122`] },
  { apiVersion: 'batch/v1', kinds: ['CronJob'], from: 'v1.21', sources: [`${DEPRECATION_GUIDE}#cronjob-v125`] },
  { apiVersion: 'policy/v1', kinds: ['PodDisruptionBudget'], from: 'v1.21', sources: [`${DEPRECATION_GUIDE}#poddisruptionbudget-v125`] },
  { apiVersion: 'discovery.k8s.io/v1', kinds: ['EndpointSlice'], from: 'v1.21', sources: [`${DEPRECATION_GUIDE}#endpointslice-v125`] },
  { apiVersion: 'autoscaling/v2', kinds: ['HorizontalPodAutoscaler'], from: 'v1.23', sources: [`${DEPRECATION_GUIDE}#horizontalpodautoscaler-v125`] },
  { apiVersion: 'admissionregistration.k8s.io/v1', kinds: ['ValidatingAdmissionPolicy', 'ValidatingAdmissionPolicyBinding'], from: 'v1.30', sources: [CL(30)] },
  { apiVersion: 'resource.k8s.io/v1', kinds: ['ResourceClaim', 'DeviceClass', 'ResourceSlice'], from: 'v1.34', sources: [BLOGS['v1.34'] as string] },
];

/** Compare two minor version ids: negative when a is older than b. */
export function compareVersions(a: string, b: string): number {
  const [am, an] = minorOf(a);
  const [bm, bn] = minorOf(b);
  return am - bm || an - bn;
}

/** apiVersion strings a learner can use in a manifest on this version. */
export function servedApiVersions(id: string): string[] {
  const out: string[] = [];
  for (const s of SERVED_APIS) {
    if (compareVersions(s.from, id) > 0) continue;
    if (s.removed && compareVersions(s.removed, id) <= 0) continue;
    if (!out.includes(s.apiVersion)) out.push(s.apiVersion);
  }
  return out;
}

// ---------------------------------------------------------------------------

interface Row {
  id: string;
  tag: string;
  date: string;
  era: Era;
  eraVerified?: boolean;
  eraNote?: Bi;
  clis: Cli[];
  tagNote?: Bi;
  highlights: Highlight[];
}

const h = (ru: string, en: string, source: string): Highlight => ({ text: bi(ru, en), source });

const KUBELET_SOURCE_NOTE = bi(
  'В дереве тега kubelet уже умеет получать поды через API-сервер (pkg/kubelet/config/apiserver.go появился в v0.9), но источник подов из etcd ещё на месте и удалён только в v0.13, поэтому граница эпох B и C уточняется при сборке.',
  'The kubelet in this tag can already get its pods from the API server (pkg/kubelet/config/apiserver.go appeared in v0.9), but the etcd pod source is still there and was removed only in v0.13, so the boundary between eras B and C is confirmed when the version is built.',
);

const ROWS: Row[] = [
  {
    id: 'v0.2', tag: 'v0.2', date: '2014-09-08', era: 'A', clis: ['kubecfg'],
    highlights: [
      h('Это первый публичный тег репозитория: API v1beta1 знает поды, контроллеры репликации (replicationControllers), сервисы и узлы, которые тогда называли миньонами (minions).',
        'This is the first public tag of the repository: the v1beta1 API knows pods, replication controllers (replicationControllers), services and nodes, which were called minions at the time.',
        BLOB('v0.2', 'pkg/master/master.go')),
      h('Кластером управляют утилитой kubecfg, а под уже умеет монтировать каталог узла (hostDir) и проверять живость контейнера (livenessProbe).',
        'The cluster is driven with the kubecfg tool, and a pod can already mount a node directory (hostDir) and check that a container is alive (livenessProbe).',
        BLOB('v0.2', 'pkg/api/v1beta1/types.go')),
    ],
  },
  {
    id: 'v0.3', tag: 'v0.3', date: '2014-09-19', era: 'A', clis: ['kubecfg'],
    highlights: [
      h('API-сервер отдаёт вторую версию API, v1beta2, рядом с v1beta1.',
        'The API server serves a second API version, v1beta2, next to v1beta1.',
        BLOB('v0.3', 'pkg/master/master.go')),
      h('У контейнера появилось поле privileged, а привилегированные контейнеры разрешаются только флагом --allow_privileged; поле restartPolicy переехало из состояния пода в манифест контейнеров.',
        'Containers gained the privileged field, and privileged containers are allowed only with the --allow_privileged flag; the restartPolicy field moved from the pod state into the container manifest.',
        `${K}/compare/v0.2...v0.3`),
    ],
  },
  {
    id: 'v0.4', tag: 'v0.4', date: '2014-10-15', era: 'A', clis: ['kubecfg'],
    highlights: [
      h('Под может подключить постоянный диск облака GCE (persistent disk), и впервые вышли готовые двоичные сборки Kubernetes.',
        'A pod can attach a GCE persistent disk, and Kubernetes shipped ready-made binary releases for the first time.',
        REL('v0.4')),
      h('В API появился ресурс events: компоненты кластера записывают в него, что произошло с объектами.',
        'The API gained the events resource, where cluster components record what happened to objects.',
        BLOB('v0.4', 'pkg/master/master.go')),
    ],
  },
  {
    id: 'v0.5', tag: 'v0.5', date: '2014-11-17', era: 'B', clis: ['kubectl', 'kubecfg'],
    highlights: [
      h('Появилась новая утилита kubectl, которая со временем должна заменить kubecfg; обе утилиты пока входят в выпуск.',
        'A new tool, kubectl, appeared and is meant to replace kubecfg over time; both tools ship in this release.',
        REL('v0.5')),
      h('Сервисы получили собственные IP-адреса, а в API появились пространства имён и события.',
        'Services got their own IP addresses, and the API gained namespaces and events.',
        REL('v0.5')),
      h('Под можно направить только на узлы с нужными метками: скедулер проверяет метки узла перед назначением.',
        'A pod can be restricted to nodes with given labels: the scheduler checks node labels before it assigns the pod.',
        REL('v0.5')),
    ],
  },
  {
    id: 'v0.6', tag: 'v0.6.0', date: '2014-12-01', era: 'B', clis: ['kubectl', 'kubecfg'],
    highlights: [
      h('Kubelet и API-сервер проверяют подлинность друг друга, когда обмениваются запросами.',
        'The kubelet and the API server authenticate each other when they talk.',
        REL('v0.6.0')),
      h('Улучшена поддержка частных реестров образов, а у kubectl убрано много шероховатостей.',
        'Support for private image registries improved, and many rough edges of kubectl were cleaned up.',
        REL('v0.6.0')),
    ],
  },
  {
    id: 'v0.7', tag: 'v0.7.0', date: '2014-12-15', era: 'B', clis: ['kubectl', 'kubecfg'],
    highlights: [
      h('Команда kubectl научилась показывать журнал контейнера потоком, по мере появления новых строк.',
        'kubectl learned to stream a container log as new lines arrive.',
        REL('v0.7.0')),
      h('Метки узла стало проще менять, а API-сервер принимает клиентские сертификаты X.509.',
        'Node labels became easier to update, and the API server accepts X.509 client certificates.',
        REL('v0.7.0')),
    ],
  },
  {
    id: 'v0.8', tag: 'v0.8.0', date: '2015-01-07', era: 'B', clis: ['kubectl', 'kubecfg'],
    highlights: [
      h('Сервисы получили автоматические внутренние имена DNS и необязательную привязку клиента к одному поду (session affinity).',
        'Services got automatic internal DNS names and optional session affinity, which keeps a client on one pod.',
        REL('v0.8.0')),
      h('Под можно назначить на конкретную машину, а у API появился интерфейс Swagger UI.',
        'A pod can be scheduled onto a specific machine, and the API gained a Swagger UI.',
        REL('v0.8.0')),
    ],
  },
  {
    id: 'v0.9', tag: 'v0.9.0', date: '2015-01-23', era: 'B', eraVerified: false, eraNote: KUBELET_SOURCE_NOTE, clis: ['kubectl', 'kubecfg'],
    highlights: [
      h('Kubelet получил источник подов через API-сервер, рядом с прежним чтением манифестов из etcd.',
        'The kubelet gained a pod source that reads from the API server, next to the old reading of manifests from etcd.',
        BLOB('v0.9.0', 'pkg/kubelet/config/apiserver.go')),
      h('API-сервер стал лучше кешировать данные, а kubectl получил ряд улучшений.',
        'The API server caches data better, and kubectl got a number of improvements.',
        REL('v0.9.0')),
    ],
  },
  {
    id: 'v0.10', tag: 'v0.10.0', date: '2015-02-03', era: 'C', eraVerified: false, eraNote: KUBELET_SOURCE_NOTE, clis: ['kubectl', 'kubecfg'],
    highlights: [
      h('Кластер перешёл на etcd 2.0.0, а контроллеры репликации правильно работают вместе с выбором узлов по меткам.',
        'The cluster moved to etcd 2.0.0, and replication controllers work correctly together with node selectors.',
        REL('v0.10.0')),
      h('Версию API v1beta3 можно включить флагом API-сервера; по умолчанию работают v1beta1 и v1beta2. Утилита kubecfg ещё входит в дерево тега и удалена в v0.11.',
        'The v1beta3 API can be turned on with an API server flag; v1beta1 and v1beta2 are served by default. The kubecfg tool is still in the tag and was removed in v0.11.',
        BLOB('v0.10.0', 'pkg/master/master.go')),
    ],
  },
  {
    id: 'v0.11', tag: 'v0.11.0', date: '2015-02-17', era: 'C', eraVerified: false, eraNote: KUBELET_SOURCE_NOTE, clis: ['kubectl'],
    highlights: [
      h('Заметки о выпуске объявляют ресурс Secret для паролей и ключей, но в дереве тега v0.11.0 его ещё нет: API-сервер начал обслуживать secrets в v0.12.',
        'The release notes announce the Secret resource for passwords and keys, but the v0.11.0 tree does not have it yet: the API server started serving secrets in v0.12.',
        BLOB('v0.12.0', 'pkg/master/master.go')),
      h('Проваленная проверка живости записывается событием, а поды с отказавшего узла удаляются.',
        'A failed health check is recorded as an event, and pods are removed from a failed node.',
        REL('v0.11.0')),
    ],
  },
  {
    id: 'v0.12', tag: 'v0.12.0', date: '2015-03-02', era: 'C', eraVerified: false, eraNote: KUBELET_SOURCE_NOTE, clis: ['kubectl'],
    highlights: [
      h('Скедулер можно настраивать файлом JSON, а служебный контейнер пода больше не виден пользователю.',
        'The scheduler can be configured with a JSON file, and the infrastructure container of a pod is hidden from users.',
        REL('v0.12.0')),
      h('API-сервер обслуживает ресурс secrets: пароли и ключи хранятся отдельно от манифеста пода и монтируются в контейнер томом.',
        'The API server serves the secrets resource: passwords and keys are stored apart from the pod manifest and mounted into a container as a volume.',
        BLOB('v0.12.0', 'pkg/master/master.go')),
    ],
  },
  {
    id: 'v0.13', tag: 'v0.13.0', date: '2015-03-16', era: 'C', clis: ['kubectl'],
    highlights: [
      h('Kubelet больше не читает поды из etcd: источник pkg/kubelet/config/etcd.go удалён, и узел получает поды только через API-сервер.',
        'The kubelet no longer reads pods from etcd: the pkg/kubelet/config/etcd.go source was removed, and a node gets its pods only through the API server.',
        TREE('v0.13.0', 'pkg/kubelet/config')),
      h('В дерево добавлена утилита kube-version-change, которая переводит манифесты из одной версии API в другую перед переходом на v1beta3.',
        'The tree gained the kube-version-change tool, which converts manifests from one API version to another ahead of the move to v1beta3.',
        TREE('v0.13.0', 'cmd/kube-version-change')),
    ],
  },
  {
    id: 'v0.14', tag: 'v0.14.0', date: '2015-03-30', era: 'C', clis: ['kubectl'],
    highlights: [
      h('Команда kubectl expose берёт селектор у объекта любого подходящего вида, например у контроллера репликации, а kubectl label работает со всеми ресурсами через общий построитель запросов.',
        'kubectl expose takes the selector from any suitable kind of object, such as a replication controller, and kubectl label works with every resource through the common resource builder.',
        `${K}/compare/v0.13.0...v0.14.0`),
      h('Первая патч-версия v0.14.1 исправила зависание подов с hostPort в состоянии Pending.',
        'The first patch version, v0.14.1, fixed pods with hostPort that hung in Pending.',
        REL('v0.14.1')),
    ],
  },
  {
    id: 'v0.15', tag: 'v0.15.0', date: '2015-04-13', era: 'C', clis: ['kubectl'],
    highlights: [
      h('API v1beta3 включён и стал версией по умолчанию, а у сервиса может быть несколько портов.',
        'The v1beta3 API is enabled and became the default version, and a service can have several ports.',
        REL('v0.15.0')),
      h('Появились тома iSCSI, GlusterFS и AWS EBS, а kubelet слушает защищённый порт HTTPS.',
        'iSCSI, GlusterFS and AWS EBS volumes appeared, and the kubelet listens on a secure HTTPS port.',
        REL('v0.15.0')),
    ],
  },
  {
    id: 'v0.16', tag: 'v0.16.0', date: '2015-04-28', era: 'C', clis: ['kubectl'],
    highlights: [
      h('API v1 скопирован с v1beta3 и доступен в API-сервере, пока его включают флагом --runtime-config=api/v1.',
        'The v1 API was cloned from v1beta3 and is available in the API server, for now turned on with --runtime-config=api/v1.',
        REL('v0.16.0')),
      h('Команда удаления по умолчанию сначала останавливает ресурс и только потом удаляет его объект.',
        'Delete now stops a resource by default before it removes the object.',
        REL('v0.16.0')),
    ],
  },
  {
    id: 'v0.17', tag: 'v0.17.0', date: '2015-05-11', era: 'C', clis: ['kubectl'],
    highlights: [
      h('Примеры и служебные компоненты переведены на v1beta3, а kubelet работает с контейнерами через интерфейс среды выполнения, в который добавлен rkt.',
        'Examples and system components moved to v1beta3, and the kubelet works with containers through a runtime interface that now includes rkt.',
        REL('v0.17.0')),
      h('Kubelet пересоздаёт зеркальный под (mirror pod), когда меняется статический под на узле.',
        'The kubelet recreates the mirror pod when a static pod on the node changes.',
        REL('v0.17.0')),
    ],
  },
  {
    id: 'v0.18', tag: 'v0.18.0', date: '2015-05-29', era: 'C', clis: ['kubectl'],
    highlights: [
      h('В API появились сервисные учётные записи (ServiceAccount), с которыми процессы в подах обращаются к API-серверу.',
        'The API gained service accounts (ServiceAccount), which processes in pods use to call the API server.',
        REL('v0.18.0')),
      h('Поле portalIP переименовано в clusterIP, а у сервиса появились тип и NodePort.',
        'The portalIP field was renamed to clusterIP, and services gained a type and NodePort.',
        REL('v0.18.0')),
    ],
  },
  {
    id: 'v0.19', tag: 'v0.19.0', date: '2015-06-10', era: 'C', clis: ['kubectl'],
    highlights: [
      h('Устаревшие версии API v1beta1 и v1beta2 удалены, а v1 включена по умолчанию рядом с v1beta3.',
        'The deprecated v1beta1 and v1beta2 APIs were deleted, and v1 is on by default next to v1beta3.',
        REL('v0.19.0')),
      h('Команда kubectl больше не понимает старое имя minion для узлов.',
        'kubectl no longer accepts the old name minion for nodes.',
        REL('v0.19.0')),
    ],
  },
  {
    id: 'v0.20', tag: 'v0.20.0', date: '2015-06-25', era: 'C', clis: ['kubectl'],
    highlights: [
      h('Примеры переводят на API v1, а контроллеры и скедулер получили проверки живости.',
        'Examples are moving to the v1 API, and the controller manager and the scheduler got liveness checks.',
        REL('v0.20.0')),
      h('В спецификации пода v1 поле serviceAccount переименовано в serviceAccountName, а имена сервисных учётных записей получили префикс system:.',
        'In the v1 pod spec the serviceAccount field was renamed to serviceAccountName, and service account user names got the system: prefix.',
        REL('v0.20.0')),
    ],
  },
  {
    id: 'v0.21', tag: 'v0.21.0', date: '2015-07-07', era: 'C', clis: ['kubectl'],
    highlights: [
      h('Появились команды kubectl replace и kubectl patch, а kubectl get научился выводу -o wide.',
        'The kubectl replace and kubectl patch commands appeared, and kubectl get learned the -o wide output.',
        REL('v0.21.0')),
      h('Сценарии и примеры переведены с v1beta3 на v1.',
        'Scripts and examples moved from v1beta3 to v1.',
        REL('v0.21.0')),
    ],
  },
  {
    id: 'v1.0', tag: 'v1.0.0', date: '2015-07-10', era: 'C', clis: ['kubectl'],
    highlights: [
      h('Первая стабильная версия: API v1 работает по умолчанию, а v1beta3 больше не включён и доступен только флагом.',
        'The first stable version: the v1 API is served by default, and v1beta3 is no longer on and can only be enabled with a flag.',
        REL('v1.0.0')),
      h('В v1 поле spec.host стало синонимом spec.nodeName, по которому под назначают на узел.',
        'In v1 the spec.host field became a synonym of spec.nodeName, which assigns a pod to a node.',
        REL('v1.0.0')),
    ],
  },
  {
    id: 'v1.1', tag: 'v1.1.1', date: '2015-11-09', era: 'C', clis: ['kubectl'],
    tagNote: bi(
      'Тег v1.1.0 от 25 сентября 2015 года — ранний срез ветки: в нём группа experimental/v1alpha1 выключена по умолчанию, и релиза на GitHub у него нет. Выпуск 1.1 вышел тегом v1.1.1, где появилась группа extensions/v1beta1, поэтому песочница собирается из v1.1.1.',
      'The v1.1.0 tag of 25 September 2015 is an early cut of the branch: its experimental/v1alpha1 group is off by default, and it has no GitHub release. The 1.1 release shipped as the v1.1.1 tag, which introduced the extensions/v1beta1 group, so the sandbox is built from v1.1.1.',
    ),
    highlights: [
      h('Появились горизонтальное автомасштабирование подов, объекты Job для разовых задач и Ingress для балансировки HTTP, все в группе extensions/v1beta1.',
        'Horizontal pod autoscaling, Job objects for run-once work and Ingress for HTTP load balancing appeared, all in the extensions/v1beta1 group.',
        REL('v1.1.1')),
      h('Kube-proxy получил режим на основе iptables, а kubectl — интерактивные контейнеры и улучшенный rolling-update.',
        'kube-proxy gained an iptables-based mode, and kubectl gained interactive containers and an improved rolling-update.',
        REL('v1.1.1')),
    ],
  },
  {
    id: 'v1.2', tag: 'v1.2.0', date: '2016-03-16', era: 'C', clis: ['kubectl'],
    highlights: [
      h('Deployment в бета-версии выкатывает приложение декларативно и умеет откатывать его, а ConfigMap хранит настройки приложения в API.',
        'Deployment, in beta, rolls out an application declaratively and can roll it back, and ConfigMap stores application settings in the API.',
        CL(2)),
      h('DaemonSet запускает по одному поду на каждом узле, Ingress поддерживает TLS, а команда kubectl drain бережно освобождает узел.',
        'DaemonSet runs one pod on every node, Ingress supports TLS, and kubectl drain gracefully empties a node.',
        CL(2)),
      h('Job и HorizontalPodAutoscaler стали стабильными: batch/v1 и autoscaling/v1.',
        'Job and HorizontalPodAutoscaler became stable: batch/v1 and autoscaling/v1.',
        CL(2)),
    ],
  },
  {
    id: 'v1.3', tag: 'v1.3.0', date: '2016-07-01', era: 'C', clis: ['kubectl'],
    highlights: [
      h('Альфа-версия PetSet управляет приложениями с состоянием, а init-контейнеры готовят под до запуска основных контейнеров.',
        'PetSet, in alpha, manages stateful applications, and init containers prepare a pod before its main containers start.',
        CL(3)),
      h('Появились альфа-версия группы RBAC и бета-версия PodSecurityPolicy, которая ограничивает опасные настройки подов.',
        'An alpha RBAC API group and a beta PodSecurityPolicy, which restricts dangerous pod settings, appeared.',
        CL(3)),
      h('У kubectl появилась команда rollout status.',
        'kubectl gained the rollout status command.',
        CL(3)),
    ],
  },
  {
    id: 'v1.4', tag: 'v1.4.0', date: '2016-09-26', era: 'C', clis: ['kubectl'],
    highlights: [
      h('Утилита kubeadm в альфа-версии упрощает установку кластера, а StorageClass описывает классы дисков для динамического выделения.',
        'The kubeadm tool, in alpha, simplifies cluster setup, and StorageClass describes disk classes for dynamic provisioning.',
        CL(4)),
      h('Появились ScheduledJob для задач по расписанию и правила affinity и anti-affinity для подов и узлов.',
        'ScheduledJob for scheduled tasks and affinity and anti-affinity rules for pods and nodes appeared.',
        CL(4)),
      h('Сборка мусора на стороне сервера включена по умолчанию, а API-сервер пишет журнал аудита в альфа-версии.',
        'Server-side garbage collection is on by default, and the API server writes an audit log in alpha.',
        CL(4)),
    ],
  },
  {
    id: 'v1.5', tag: 'v1.5.0', date: '2016-12-12', era: 'C', clis: ['kubectl'],
    highlights: [
      h('PetSet переименован в StatefulSet и стал бета-версией.',
        'PetSet was renamed to StatefulSet and became beta.',
        CL(5)),
      h('Интерфейс среды выполнения контейнеров CRI позволяет подключать разные среды выполнения, появилась поддержка контейнеров Windows Server.',
        'The Container Runtime Interface (CRI) lets the kubelet use pluggable container runtimes, and Windows Server containers got support.',
        CL(5)),
      h('Команда kubectl apply --prune удаляет ресурсы, которых больше нет в манифестах.',
        'kubectl apply --prune deletes resources that are no longer in the manifests.',
        CL(5)),
    ],
  },
  {
    id: 'v1.6', tag: 'v1.6.0', date: '2017-03-28', era: 'D', clis: ['kubectl'],
    highlights: [
      h('Хранилище состояния кластера по умолчанию работает на etcd v3, и кластер выдерживает до 5000 узлов.',
        'Cluster state is stored in etcd v3 by default, and a cluster scales to 5,000 nodes.',
        CL(6)),
      h('RBAC стал бета-версией, а StorageClass и динамическое выделение томов — стабильными.',
        'RBAC became beta, and StorageClass and dynamic volume provisioning became stable.',
        CL(6)),
      h('Taints, tolerations и affinity перешли из аннотаций в поля спецификации пода в бета-версии.',
        'Taints, tolerations and affinity moved from annotations into pod spec fields, in beta.',
        CL(6)),
    ],
  },
  {
    id: 'v1.7', tag: 'v1.7.0', date: '2017-06-29', era: 'D', clis: ['kubectl'],
    highlights: [
      h('CustomResourceDefinition пришёл на смену ThirdPartyResource как способ добавить в API свой тип объекта.',
        'CustomResourceDefinition replaced ThirdPartyResource as the way to add your own object type to the API.',
        CL(7)),
      h('NetworkPolicy стала стабильной в группе networking.k8s.io/v1, а секреты можно шифровать в etcd в альфа-версии.',
        'NetworkPolicy became stable in the networking.k8s.io/v1 group, and secrets can be encrypted in etcd in alpha.',
        CL(7)),
    ],
  },
  {
    id: 'v1.8', tag: 'v1.8.0', date: '2017-09-28', era: 'D', clis: ['kubectl'],
    highlights: [
      h('RBAC стал стабильным в группе rbac.authorization.k8s.io/v1.',
        'RBAC became stable in the rbac.authorization.k8s.io/v1 group.',
        CL(8)),
      h('CronJob перешёл в бета-версию batch/v1beta1, а нагрузки получили группу apps/v1beta2.',
        'CronJob moved to beta as batch/v1beta1, and workloads got the apps/v1beta2 group.',
        CL(8)),
      h('Kube-proxy получил альфа-режим IPVS, а NetworkPolicy — правила для исходящего трафика.',
        'kube-proxy gained an IPVS mode in alpha, and NetworkPolicy gained egress rules.',
        CL(8)),
    ],
  },
  {
    id: 'v1.9', tag: 'v1.9.0', date: '2017-12-15', era: 'D', clis: ['kubectl'],
    highlights: [
      h('Deployment, ReplicaSet, DaemonSet и StatefulSet стали стабильными в группе apps/v1.',
        'Deployment, ReplicaSet, DaemonSet and StatefulSet became stable in the apps/v1 group.',
        BLOGS['v1.9'] as string),
      h('Появились альфа-версия интерфейса хранилищ CSI и бета-версия поддержки Windows.',
        'An alpha Container Storage Interface (CSI) and beta Windows support appeared.',
        BLOGS['v1.9'] as string),
    ],
  },
  {
    id: 'v1.10', tag: 'v1.10.0', date: '2018-03-26', era: 'D', clis: ['kubectl'],
    highlights: [
      h('CSI и локальные постоянные тома перешли в бета-версию.',
        'CSI and local persistent volumes moved to beta.',
        BLOGS['v1.10'] as string),
      h('CoreDNS можно выбрать вместо kube-dns в бета-версии, а клиенты получили внешние поставщики учётных данных в альфа-версии.',
        'CoreDNS can be chosen instead of kube-dns in beta, and clients gained external credential providers in alpha.',
        BLOGS['v1.10'] as string),
    ],
  },
  {
    id: 'v1.11', tag: 'v1.11.0', date: '2018-06-27', era: 'D', clis: ['kubectl'],
    highlights: [
      h('Балансировка IPVS внутри кластера и CoreDNS стали стабильными.',
        'In-cluster load balancing with IPVS and CoreDNS became stable.',
        BLOGS['v1.11'] as string),
      h('CustomResourceDefinition может описывать несколько версий одного типа, а расширение томов перешло в бета-версию.',
        'A CustomResourceDefinition can define several versions of one type, and volume expansion moved to beta.',
        BLOGS['v1.11'] as string),
      h('Команда kubectl rolling-update объявлена устаревшей, вместо неё предлагают kubectl rollout.',
        'kubectl rolling-update is deprecated in favour of kubectl rollout.',
        CL(11)),
    ],
  },
  {
    id: 'v1.12', tag: 'v1.12.0', date: '2018-09-27', era: 'D', clis: ['kubectl'],
    highlights: [
      h('Начальная выдача сертификатов kubelet (TLS bootstrap) стала стабильной.',
        'Kubelet TLS bootstrap became stable.',
        BLOGS['v1.12'] as string),
      h('Поддержка наборов виртуальных машин Azure (VMSS) и автомасштабирования кластера на них стала стабильной.',
        'Support for Azure virtual machine scale sets (VMSS) and cluster autoscaling on them became stable.',
        BLOGS['v1.12'] as string),
    ],
  },
  {
    id: 'v1.13', tag: 'v1.13.0', date: '2018-12-03', era: 'D', clis: ['kubectl'],
    highlights: [
      h('Kubeadm и CSI стали стабильными, а CoreDNS стал DNS-сервером кластера по умолчанию.',
        'kubeadm and CSI became stable, and CoreDNS became the default cluster DNS server.',
        BLOGS['v1.13'] as string),
      h('Устаревшее хранилище etcd2 удалено из API-сервера.',
        'The deprecated etcd2 storage backend was removed from the API server.',
        CL(13)),
    ],
  },
  {
    id: 'v1.14', tag: 'v1.14.0', date: '2019-03-25', era: 'D', clis: ['kubectl'],
    highlights: [
      h('Узлы и контейнеры Windows поддерживаются на уровне рабочих кластеров, а локальные постоянные тома стали стабильными.',
        'Windows nodes and containers are supported for production, and local persistent volumes became stable.',
        BLOGS['v1.14'] as string),
      h('Kustomize встроен в kubectl: манифесты можно собирать командой kubectl apply -k.',
        'Kustomize is built into kubectl: manifests can be assembled with kubectl apply -k.',
        CL(14)),
    ],
  },
  {
    id: 'v1.15', tag: 'v1.15.0', date: '2019-06-19', era: 'D', clis: ['kubectl'],
    highlights: [
      h('CustomResourceDefinition получил отсечение неизвестных полей, значения по умолчанию и публикацию схемы OpenAPI.',
        'CustomResourceDefinition gained pruning of unknown fields, defaulting and OpenAPI schema publishing.',
        BLOGS['v1.15'] as string),
      h('Работа с кластером через kubeadm стала стабильнее, а CSI получил новые возможности.',
        'Cluster lifecycle with kubeadm became more stable, and CSI gained new capabilities.',
        BLOGS['v1.15'] as string),
    ],
  },
  {
    id: 'v1.16', tag: 'v1.16.0', date: '2019-09-18', era: 'D', clis: ['kubectl'],
    highlights: [
      h('CustomResourceDefinition и вебхуки допуска (admission webhooks) стали стабильными.',
        'CustomResourceDefinition and admission webhooks became stable.',
        BLOGS['v1.16'] as string),
      h('Deployment, DaemonSet, ReplicaSet и NetworkPolicy больше не обслуживаются в extensions/v1beta1, а Deployment и StatefulSet — в apps/v1beta1 и apps/v1beta2.',
        'Deployment, DaemonSet, ReplicaSet and NetworkPolicy are no longer served from extensions/v1beta1, and Deployment and StatefulSet are no longer served from apps/v1beta1 and apps/v1beta2.',
        `${DEPRECATION_GUIDE}#v1-16`),
      h('Появились EndpointSlice в альфа-версии.',
        'EndpointSlice appeared in alpha.',
        BLOGS['v1.16'] as string),
    ],
  },
  {
    id: 'v1.17', tag: 'v1.17.0', date: '2019-12-07', era: 'D', clis: ['kubectl'],
    highlights: [
      h('Снимки томов (volume snapshots) и перенос встроенных драйверов томов на CSI перешли в бета-версию.',
        'Volume snapshots and the migration of in-tree volume plugins to CSI moved to beta.',
        BLOGS['v1.17'] as string),
      h('Стандартные метки облачного провайдера на узлах стали стабильными.',
        'Cloud provider labels on nodes became stable.',
        BLOGS['v1.17'] as string),
    ],
  },
  {
    id: 'v1.18', tag: 'v1.18.0', date: '2020-03-25', era: 'D', clis: ['kubectl'],
    highlights: [
      h('Появились IngressClass и команда kubectl debug, а Topology Manager перешёл в бета-версию.',
        'IngressClass and kubectl debug appeared, and the Topology Manager moved to beta.',
        BLOGS['v1.18'] as string),
      h('Команда kubectl rolling-update удалена, а kubectl run теперь создаёт только поды.',
        'kubectl rolling-update was removed, and kubectl run now creates only pods.',
        CL(18)),
    ],
  },
  {
    id: 'v1.19', tag: 'v1.19.0', date: '2020-08-26', era: 'D', clis: ['kubectl'],
    highlights: [
      h('Срок поддержки каждой версии увеличен до одного года.',
        'Each version is now supported for one year.',
        BLOGS['v1.19'] as string),
      h('Ingress стал стабильным в networking.k8s.io/v1, а seccomp описывается полем пода.',
        'Ingress became stable in networking.k8s.io/v1, and seccomp is set with a pod field.',
        CL(19)),
    ],
  },
  {
    id: 'v1.20', tag: 'v1.20.0', date: '2020-12-08', era: 'D', clis: ['kubectl'],
    highlights: [
      h('Dockershim объявлен устаревшим: kubelet будет работать с контейнерами только через CRI.',
        'Dockershim is deprecated: the kubelet will work with containers only through CRI.',
        BLOGS['v1.20'] as string),
      h('Снимки томов стали стабильными, а API Priority and Fairness перешёл в бета-версию.',
        'Volume snapshots became stable, and API Priority and Fairness moved to beta.',
        BLOGS['v1.20'] as string),
    ],
  },
  {
    id: 'v1.21', tag: 'v1.21.0', date: '2021-04-08', era: 'D', clis: ['kubectl'],
    highlights: [
      h('CronJob стал стабильным, а неизменяемые Secret и ConfigMap — тоже.',
        'CronJob became stable, and so did immutable Secrets and ConfigMaps.',
        BLOGS['v1.21'] as string),
      h('PodSecurityPolicy объявлена устаревшей с удалением в 1.25, а двойной стек IPv4/IPv6 перешёл в бета-версию.',
        'PodSecurityPolicy is deprecated for removal in 1.25, and IPv4/IPv6 dual stack moved to beta.',
        BLOGS['v1.21'] as string),
    ],
  },
  {
    id: 'v1.22', tag: 'v1.22.0', date: '2021-08-04', era: 'D', clis: ['kubectl'],
    highlights: [
      h('Удалены многие бета-версии API, в том числе Ingress в extensions/v1beta1, CRD в apiextensions.k8s.io/v1beta1 и RBAC в rbac.authorization.k8s.io/v1beta1.',
        'Many beta APIs were removed, among them Ingress in extensions/v1beta1, CRD in apiextensions.k8s.io/v1beta1 and RBAC in rbac.authorization.k8s.io/v1beta1.',
        `${DEPRECATION_GUIDE}#v1-22`),
      h('Server-side apply стал стабильным, а узлы получили поддержку подкачки в альфа-версии.',
        'Server-side apply became stable, and nodes gained swap support in alpha.',
        BLOGS['v1.22'] as string),
    ],
  },
  {
    id: 'v1.23', tag: 'v1.23.0', date: '2021-12-07', era: 'D', clis: ['kubectl'],
    highlights: [
      h('Двойной стек IPv4/IPv6 и HorizontalPodAutoscaler v2 стали стабильными.',
        'IPv4/IPv6 dual stack and HorizontalPodAutoscaler v2 became stable.',
        BLOGS['v1.23'] as string),
      h('Pod Security Admission перешёл в бета-версию, а FlexVolume объявлен устаревшим.',
        'Pod Security Admission moved to beta, and FlexVolume was deprecated.',
        BLOGS['v1.23'] as string),
    ],
  },
  {
    id: 'v1.24', tag: 'v1.24.0', date: '2022-05-03', era: 'D', clis: ['kubectl'],
    highlights: [
      h('Dockershim удалён из kubelet, а новые бета-версии API больше не включаются по умолчанию.',
        'Dockershim was removed from the kubelet, and new beta APIs are no longer on by default.',
        BLOGS['v1.24'] as string),
      h('Учёт ёмкости хранилищ и расширение томов стали стабильными, а OpenAPI v3 перешёл в бета-версию.',
        'Storage capacity tracking and volume expansion became stable, and OpenAPI v3 moved to beta.',
        BLOGS['v1.24'] as string),
    ],
  },
  {
    id: 'v1.25', tag: 'v1.25.0', date: '2022-08-23', era: 'D', clis: ['kubectl'],
    highlights: [
      h('PodSecurityPolicy удалена, а Pod Security Admission стал стабильным.',
        'PodSecurityPolicy was removed, and Pod Security Admission became stable.',
        BLOGS['v1.25'] as string),
      h('Эфемерные контейнеры, cgroups v2 и перенос встроенных драйверов томов на CSI стали стабильными.',
        'Ephemeral containers, cgroups v2 and the migration of in-tree volume plugins to CSI became stable.',
        BLOGS['v1.25'] as string),
    ],
  },
  {
    id: 'v1.26', tag: 'v1.26.0', date: '2022-12-08', era: 'D', clis: ['kubectl'],
    highlights: [
      h('Удалена версия CRI v1alpha2, так что среда выполнения контейнеров должна поддерживать CRI v1.',
        'CRI v1alpha2 was removed, so a container runtime must support CRI v1.',
        BLOGS['v1.26'] as string),
      h('Встроенные драйверы GlusterFS и OpenStack Cinder удалены, а Dynamic Resource Allocation появилась в альфа-версии.',
        'The in-tree GlusterFS and OpenStack Cinder drivers were removed, and Dynamic Resource Allocation appeared in alpha.',
        BLOGS['v1.26'] as string),
    ],
  },
  {
    id: 'v1.27', tag: 'v1.27.0', date: '2023-04-11', era: 'D', clis: ['kubectl'],
    highlights: [
      h('Реестр образов k8s.gcr.io заморожен, новые образы публикуются в registry.k8s.io.',
        'The k8s.gcr.io image registry is frozen, and new images are published to registry.k8s.io.',
        BLOGS['v1.27'] as string),
      h('SeccompDefault стал стабильным, а Pod Scheduling Readiness и режим ReadWriteOncePod перешли в бета-версию.',
        'SeccompDefault became stable, and Pod Scheduling Readiness and the ReadWriteOncePod access mode moved to beta.',
        BLOGS['v1.27'] as string),
    ],
  },
  {
    id: 'v1.28', tag: 'v1.28.0', date: '2023-08-15', era: 'D', clis: ['kubectl'],
    highlights: [
      h('ValidatingAdmissionPolicy перешла в бета-версию, а у вебхуков допуска появились условия срабатывания (match conditions).',
        'ValidatingAdmissionPolicy moved to beta, and admission webhooks gained match conditions.',
        BLOGS['v1.28'] as string),
      h('Sidecar-контейнеры появились в альфа-версии, а подкачка на Linux перешла в бета-версию.',
        'Sidecar containers appeared in alpha, and swap on Linux moved to beta.',
        BLOGS['v1.28'] as string),
    ],
  },
  {
    id: 'v1.29', tag: 'v1.29.0', date: '2023-12-13', era: 'D', clis: ['kubectl'],
    highlights: [
      h('Шифрование данных в etcd через KMS v2 и режим доступа ReadWriteOncePod стали стабильными.',
        'Encryption at rest with KMS v2 and the ReadWriteOncePod access mode became stable.',
        BLOGS['v1.29'] as string),
      h('Правила проверки CustomResourceDefinition на языке CEL стали стабильными.',
        'CustomResourceDefinition validation rules written in CEL became stable.',
        CL(29)),
    ],
  },
  {
    id: 'v1.30', tag: 'v1.30.0', date: '2024-04-17', era: 'D', clis: ['kubectl'],
    highlights: [
      h('ValidatingAdmissionPolicy стала стабильной и включена по умолчанию.',
        'ValidatingAdmissionPolicy became stable and is on by default.',
        CL(30)),
      h('Pod Scheduling Readiness стал стабильным, а структурированные настройки аутентификации и авторизации перешли в бета-версию.',
        'Pod Scheduling Readiness became stable, and structured authentication and authorization configuration moved to beta.',
        BLOGS['v1.30'] as string),
    ],
  },
  {
    id: 'v1.31', tag: 'v1.31.0', date: '2024-08-13', era: 'D', clis: ['kubectl'],
    highlights: [
      h('AppArmor стал стабильным, а режим nftables у kube-proxy перешёл в бета-версию.',
        'AppArmor became stable, and the nftables mode of kube-proxy moved to beta.',
        BLOGS['v1.31'] as string),
      h('Появились тома из образов OCI (image volumes) в альфа-версии.',
        'Image volumes, which mount an OCI image, appeared in alpha.',
        BLOGS['v1.31'] as string),
    ],
  },
  {
    id: 'v1.32', tag: 'v1.32.0', date: '2024-12-11', era: 'D', clis: ['kubectl'],
    highlights: [
      h('Автоматическое удаление PVC, созданных StatefulSet, и структурированная настройка авторизации стали стабильными.',
        'Automatic removal of PVCs created by a StatefulSet and structured authorization configuration became stable.',
        BLOGS['v1.32'] as string),
      h('Поля пользовательских ресурсов можно выбирать селектором полей (field selectors).',
        'Custom resource fields can be used in field selectors.',
        BLOGS['v1.32'] as string),
    ],
  },
  {
    id: 'v1.33', tag: 'v1.33.0', date: '2025-04-23', era: 'D', clis: ['kubectl'],
    highlights: [
      h('Sidecar-контейнеры стали стабильными, а изменение ресурсов пода на ходу (in-place resize) перешло в бета-версию.',
        'Sidecar containers became stable, and in-place pod resize moved to beta.',
        BLOGS['v1.33'] as string),
      h('Режим nftables у kube-proxy стал стабильным, а kubectl получил файл пользовательских настроек .kuberc в альфа-версии.',
        'The nftables mode of kube-proxy became stable, and kubectl gained a .kuberc user preferences file in alpha.',
        BLOGS['v1.33'] as string),
    ],
  },
  {
    id: 'v1.34', tag: 'v1.34.0', date: '2025-08-27', era: 'D', clis: ['kubectl'],
    highlights: [
      h('Основная часть Dynamic Resource Allocation стала стабильной в группе resource.k8s.io/v1.',
        'The core of Dynamic Resource Allocation became stable in the resource.k8s.io/v1 group.',
        BLOGS['v1.34'] as string),
      h('Структурированная настройка аутентификации стала стабильной, а kubectl научился выводу KYAML в альфа-версии.',
        'Structured authentication configuration became stable, and kubectl learned KYAML output in alpha.',
        BLOGS['v1.34'] as string),
    ],
  },
  {
    id: 'v1.35', tag: 'v1.35.0', date: '2025-12-17', era: 'D', clis: ['kubectl'],
    highlights: [
      h('Изменение ресурсов пода на ходу стало стабильным.',
        'In-place update of pod resources became stable.',
        BLOGS['v1.35'] as string),
      h('Сертификаты подов для удостоверения нагрузки перешли в бета-версию, как и встроенный перенос объектов на новую версию хранения.',
        'Pod certificates for workload identity moved to beta, and so did built-in storage version migration.',
        BLOGS['v1.35'] as string),
    ],
  },
  {
    id: 'v1.36', tag: 'v1.36.0', date: '2026-04-22', era: 'D', clis: ['kubectl'],
    highlights: [
      h('MutatingAdmissionPolicy и групповые снимки томов стали стабильными.',
        'MutatingAdmissionPolicy and volume group snapshots became stable.',
        BLOGS['v1.36'] as string),
      h('Пространства имён пользователей в подах (user namespaces) стали стабильными, а функции скедулинга с учётом нагрузки появились в альфа-версии.',
        'User namespaces in pods became stable, and workload-aware scheduling features appeared in alpha.',
        BLOGS['v1.36'] as string),
    ],
  },
  {
    id: 'v1.37', tag: 'v1.37.0', date: '2026-08-26', era: 'D', clis: ['kubectl'],
    highlights: [
      h('API metrics.k8s.io и перенос объектов на новую версию хранения стали стабильными.',
        'The metrics.k8s.io API and storage version migration became stable.',
        BLOGS['v1.37'] as string),
      h('HorizontalPodAutoscaler научился уменьшать число копий до нуля в бета-версии.',
        'HorizontalPodAutoscaler can scale to zero, in beta.',
        BLOGS['v1.37'] as string),
    ],
  },
  {
    id: 'v1.38', tag: 'v1.38.0', date: '2026-12-16', era: 'D', clis: ['kubectl'],
    highlights: [
      h('Ресурсы, заданные на уровне всего пода, и их изменение на ходу стали стабильными, как и разбиение устройств на части (partitionable devices) в Dynamic Resource Allocation.',
        'Resources set for the whole pod and their in-place resize became stable, and so did partitionable devices in Dynamic Resource Allocation.',
        BLOGS['v1.38'] as string),
      h('Команды kubectl exec, attach, cp и port-forward окончательно перешли с SPDY на WebSocket, а файл пользовательских настроек kubectl kuberc стал стабильным.',
        'kubectl exec, attach, cp and port-forward completed their move from SPDY to WebSockets, and kuberc, the kubectl user preferences file, became stable.',
        BLOGS['v1.38'] as string),
    ],
  },
];

export const VERSIONS: KubeVersion[] = ROWS.map((r) => ({
  id: r.id,
  tag: r.tag,
  date: r.date,
  era: r.era,
  eraVerified: r.eraVerified ?? true,
  ...(r.eraNote ? { eraNote: r.eraNote } : {}),
  cli: r.clis.includes('kubecfg') && !r.clis.includes('kubectl') ? 'kubecfg' : 'kubectl',
  clis: r.clis,
  ...(r.tagNote ? { tagNote: r.tagNote } : {}),
  highlights: r.highlights,
  links: {
    docs: docsLink(r.id, r.tag),
    releaseNotes: releaseNotesLink(r.id, r.tag),
    ...(BLOGS[r.id] ? { blog: BLOGS[r.id] } : {}),
    tag: REL(r.tag),
  },
}));

const BY_ID = new Map(VERSIONS.map((v) => [v.id, v]));

export function versionById(id: string): KubeVersion | undefined {
  return BY_ID.get(id);
}

/** Index of a version in VERSIONS (chronological order), -1 when unknown. */
export function versionIndex(id: string): number {
  return VERSIONS.findIndex((v) => v.id === id);
}

/** The shape the version picker and the sandbox use. */
export type TMVersion = KubeVersion;

/** [major, minor] of 'v1.5'. */
export function versionNumber(id: string): [number, number] {
  const m = /^v(\d+)\.(\d+)/.exec(id);
  return m ? [Number(m[1]), Number(m[2])] : [0, 0];
}

/** The era of a version, also for an id outside the list (by its number). */
export function eraOf(id: string): Era {
  const known = versionById(id);
  if (known) return known.era;
  const [maj, min] = versionNumber(id);
  if (maj >= 1) return min >= 6 ? 'D' : 'C';
  return min <= 4 ? 'A' : min <= 9 ? 'B' : 'C';
}
