// Helpers shared by modules 5 and 6, the final lesson and the exam of the
// course «Основы Cozystack»: sections, quiz options, the lab widget, the
// sources and the reader of the in-tab platform's facts.

import { bi, type Bi } from '../../../../core/i18n';
import type { Facts, QuizItem, QuizOption, Section, SourceLink, Sources, TextSection } from '../../../../core/types';
import type { CozyFacts } from '../../../../engine/cozystack-kw/lab-types';
import { shuffle } from '../../../../engine/quiz/shuffle';

export const BLOCK = 'cozystack-fundamentals';
export const VERIFIED = 'Cozystack 1.8.0';

export const text = (id: string, ru: string, en: string, step: TextSection['step'] = 'explain', title?: [string, string]): TextSection => ({ id, kind: 'text', step, ...(title ? { title: bi(title[0], title[1]) } : {}), body: bi(ru, en) });

/** Secondary material: collapsed under «Подробнее» / «More detail». */
export const more = (...parts: Section[]): Section[] => parts.map((s) => ({ ...s, detail: true }));

export const callout = (id: string, tone: 'note' | 'warn' | 'why', title: Bi, ru: string, en: string): Section => ({ id, kind: 'callout', step: 'explain', tone, title, body: bi(ru, en) });

/** A mini-quiz of bank items right after the portion they ask about. */
export const quiz = (id: string, ...items: string[]): Section => ({ id, kind: 'quiz', step: 'exit', items });

/** The lab of a lesson on the in-tab Cozystack. */
export const lab = (id: string): Section => ({ id: 'lab', kind: 'widget', step: 'try', widget: 'cozystack.lab', props: { lab: id } });

/**
 * What the learner saw in a lab: folded under «После лабораторной: что вы
 * увидели», so it does not spoil the lab and stays short on a phone.
 */
export const afterLab = (id: string, ru: string, en: string): Section => ({ id, kind: 'text', step: 'review', detail: true, title: bi('После лабораторной: что вы увидели', 'After the lab: what you saw'), body: bi(ru, en) });

export const summary = (ru: string, en: string): Section =>({ id: 'summary', kind: 'callout', tone: 'note', step: 'review', title: bi('Итог урока', 'Lesson summary'), body: bi(ru, en) });

/** Options of a single-answer item: the first is correct, the rest carry their "why". */
export function options(right: Bi | string | [Bi | string, Bi], ...wrong: [Bi | string, Bi][]): QuizOption[] {
  const [t, why] = Array.isArray(right) ? right : [right, undefined];
  return [{ id: 'a', text: t, correct: true, ...(why ? { why } : {}) }, ...wrong.map(([w, y], i) => ({ id: String.fromCharCode(98 + i), text: w, why: y }))];
}

/**
 * A single-answer item. The quiz shuffles options by the item id, so the
 * correct option is moved to the source position that puts it on screen
 * slot `n % options` of the n-th item of these modules.
 */
let mcqCount = 1;
export function mcq(id: string, prompt: Bi, opts: QuizOption[], concepts?: string[], explain?: Bi): QuizItem {
  const target = mcqCount++ % opts.length;
  const right = opts.find((o) => o.correct)!;
  const rest = opts.filter((o) => o !== right);
  let ordered = opts;
  for (let k = 0; k < opts.length; k++) {
    const order = [...rest.slice(0, k), right, ...rest.slice(k)];
    if (shuffle(order, id).indexOf(right) === target) {
      ordered = order;
      break;
    }
  }
  return { id, kind: 'mcq', prompt, options: ordered, ...(concepts ? { concepts } : {}), ...(explain ? { explain } : {}) };
}

// ── sources ──

const DOCS = 'https://cozystack.io/docs/v1.8';
const GH = 'https://github.com/cozystack/cozystack/tree/v1.8.0';
export const S = {
  vmInstance: { title: 'Cozystack v1.8: Virtual Machine Instance', url: `${DOCS}/virtualization/vm-instance/` },
  vmDisk: { title: 'Cozystack v1.8: Virtual Machine Disk', url: `${DOCS}/virtualization/vm-disk/` },
  vmImage: { title: 'Cozystack v1.8: Virtual Machine Images', url: `${DOCS}/virtualization/vm-image/` },
  vmResources: { title: 'Cozystack v1.8: Instance types and resources', url: `${DOCS}/virtualization/resources/` },
  vmware: { title: 'Cozystack v1.8: Migrating from VMware', url: `${DOCS}/virtualization/vmware-migration/` },
  virtualization: { title: 'Cozystack v1.8: Virtualization', url: `${DOCS}/virtualization/` },
  kubernetes: { title: 'Cozystack v1.8: Managed Kubernetes', url: `${DOCS}/kubernetes/` },
  kubernetesNodes: { title: 'Cozystack v1.8: Kubernetes worker node pools', url: `${DOCS}/kubernetes/kubernetes-nodes/` },
  kubernetesEtcd: { title: 'Cozystack v1.8: etcd of tenant Kubernetes clusters', url: `${DOCS}/kubernetes/etcd/` },
  storage: { title: 'Cozystack v1.8: Storage', url: `${DOCS}/storage/` },
  install: { title: 'Cozystack v1.8: Install Cozystack (storage classes and MetalLB)', url: `${DOCS}/getting-started/install-cozystack/` },
  bucket: { title: 'Cozystack v1.8: Bucket', url: `${DOCS}/applications/bucket/` },
  buckets: { title: 'Cozystack v1.8: Object storage buckets', url: `${DOCS}/operations/services/object-storage/buckets/` },
  seaweedfs: { title: 'Cozystack v1.8: SeaweedFS', url: `${DOCS}/operations/services/seaweedfs/` },
  network: { title: 'Cozystack v1.8: Networking architecture', url: `${DOCS}/networking/architecture/` },
  ingress: { title: 'Cozystack v1.8: Ingress', url: `${DOCS}/operations/services/ingress/` },
  gateway: { title: 'Cozystack v1.8: Gateway API', url: `${DOCS}/networking/gateway-api/` },
  monitoring: { title: 'Cozystack v1.8: Monitoring', url: `${DOCS}/operations/services/monitoring/` },
  logs: { title: 'Cozystack v1.8: Logs', url: `${DOCS}/operations/services/monitoring/logs/` },
  tenant: { title: 'Cozystack v1.8: Tenant', url: `${DOCS}/applications/tenant/` },
  postgres: { title: 'Cozystack v1.8: PostgreSQL', url: `${DOCS}/applications/postgres/` },
  concepts: { title: 'Cozystack v1.8: Concepts', url: `${DOCS}/guides/concepts/` },
  guides: { title: 'Cozystack v1.8: Learn Cozystack', url: `${DOCS}/guides/` },
  changelog: { title: 'Cozystack v1.8.0 changelog', url: `${GH}/docs/changelogs/v1.8.0.md` },
  srcVmDisk: { title: 'Cozystack v1.8.0 source: packages/apps/vm-disk', url: `${GH}/packages/apps/vm-disk` },
  srcVmInstance: { title: 'Cozystack v1.8.0 source: packages/apps/vm-instance', url: `${GH}/packages/apps/vm-instance` },
  srcKubevirt: { title: 'Cozystack v1.8.0 source: the KubeVirt CR (evictionStrategy)', url: `${GH}/packages/system/kubevirt/templates/kubevirt-cr.yaml` },
  srcKubernetes: { title: 'Cozystack v1.8.0 source: packages/apps/kubernetes', url: `${GH}/packages/apps/kubernetes` },
  srcTenant: { title: 'Cozystack v1.8.0 source: packages/apps/tenant', url: `${GH}/packages/apps/tenant` },
  kubevirtMigration: { title: 'KubeVirt user guide: Live migration (Cozystack 1.8.0 ships KubeVirt v1.9.0)', url: 'https://kubevirt.io/user-guide/compute/live_migration/' },
  kamaji: { title: 'Kamaji documentation', url: 'https://kamaji.clastix.io/' },
  clusterApi: { title: 'The Cluster API Book', url: 'https://cluster-api.sigs.k8s.io/' },
  drbd: { title: 'LINBIT: DRBD 9 user guide', url: 'https://linbit.com/drbd-user-guide/drbd-guide-9_0-en/' },
  metallb: { title: 'MetalLB: concepts', url: 'https://metallb.universe.tf/concepts/' },
  cnpgFailover: { title: 'CloudNativePG 1.30: Failover', url: 'https://cloudnative-pg.io/documentation/1.30/failover/' },
  drain: { title: 'Kubernetes: Safely drain a node', url: 'https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/' },
} satisfies Record<string, SourceLink>;

/** The same sources in both lists: the pages are in English. */
export const src = (list: SourceLink[]): Sources => ({ en: list, ru: list });

// ── facts of the in-tab platform ──

const EMPTY: CozyFacts = { nodes: [], tenants: [], apps: [], releases: [], pods: [], pvcs: [], postgres: [], vms: [], dataVolumes: [], storageClasses: [], sql: {}, typed: [], console: { requests: [] }, vmConsole: { sessions: [] } };

/** The Cozystack facts of the machine `cozystack` (scope `cozy` of its Facts). */
export const cozy = (f: Facts | undefined): CozyFacts => ((f as unknown as { cozy?: CozyFacts } | undefined)?.cozy ?? EMPTY);
