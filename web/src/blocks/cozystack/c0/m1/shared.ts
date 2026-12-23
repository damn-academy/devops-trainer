// Helpers and sources shared by the lessons of modules 1 and 2 of the course
// «Основы Cozystack». Module 2 imports them from here, so that both modules
// build sections, quiz items and source lists the same way.

import { bi, type Bi } from '../../../../core/i18n';
import type { QuizItem, QuizOption, Section, SourceLink, Sources, TextSection } from '../../../../core/types';
import { shuffle } from '../../../../engine/quiz/shuffle';

export const C0 = 'cozystack-fundamentals';
export const VERIFIED = 'Cozystack 1.8.0';

/** A text section of a lesson. */
export const text = (id: string, ru: string, en: string, step: TextSection['step'] = 'explain', title?: [string, string]): TextSection => ({
  id,
  kind: 'text',
  step,
  body: bi(ru, en),
  ...(title ? { title: bi(title[0], title[1]) } : {}),
});

/** An instruction panel (how to use a widget), set apart from the theory prose. */
export const howto = (id: string, ru: string, en: string): TextSection => ({ id, kind: 'text', step: 'try', role: 'howto', body: bi(ru, en) });

/** A warning or side note. */
export const callout = (id: string, tone: 'note' | 'warn' | 'why', title: [string, string], ru: string, en: string): Section => ({
  id,
  kind: 'callout',
  step: 'explain',
  tone,
  title: bi(title[0], title[1]),
  body: bi(ru, en),
});

/** Secondary material: collapsed under «Подробнее», not needed to complete the lesson. */
export const more = (...parts: Section[]): Section[] => parts.map((s) => ({ ...s, detail: true }));

/** A mini-quiz of bank items right after the idea they ask about. */
export const quiz = (id: string, ...items: string[]): Section => ({ id, kind: 'quiz', step: 'exit', items });

/** The lab of a lesson: the in-tab Cozystack with the lab's steps and goals. */
export const lab = (id: string): Section => ({ id: 'lab', kind: 'widget', step: 'try', widget: 'cozystack.lab', props: { lab: id } });

/** Options of a choice item: the first is correct, the rest carry the reason they are wrong. */
export function options(right: Bi | string | [Bi | string, Bi], ...wrong: [Bi | string, Bi][]): QuizOption[] {
  const [t, why] = Array.isArray(right) ? right : [right, undefined];
  return [{ id: 'a', text: t, correct: true, ...(why ? { why } : {}) }, ...wrong.map(([w, y], i) => ({ id: String.fromCharCode(98 + i), text: w, why: y }))];
}

/**
 * A single-answer item. The quiz shuffles options by the item id, so the
 * correct option is moved in the source to land on the slot `n % options`
 * of the n-th item: the answers spread over every slot.
 */
let mcqCount = 0;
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

// ── sources ────────────────────────────────────────────────────────────────

const doc = (title: string, path: string): SourceLink => ({ title: `${title} — Cozystack documentation v1.8`, url: `https://cozystack.io/docs/v1.8/${path}` });
const gh = (title: string, path: string): SourceLink => ({ title: `${title} — cozystack/cozystack v1.8.0`, url: `https://github.com/cozystack/cozystack/tree/v1.8.0/${path}` });
const ext = (title: string, url: string): SourceLink => ({ title, url });

export const S = {
  intro: doc('Introduction', ''),
  concepts: doc('Key concepts', 'guides/concepts/'),
  stack: doc('Cozystack architecture and platform stack', 'guides/platform-stack/'),
  useCases: doc('Use cases', 'guides/use-cases/'),
  requirements: doc('Requirements', 'getting-started/requirements/'),
  install: doc('Install Cozystack', 'getting-started/install-cozystack/'),
  talos: doc('Talos Linux in Cozystack', 'guides/talos/'),
  variants: doc('Variants', 'operations/configuration/variants/'),
  apps: doc('Managed applications', 'applications/'),
  virtualization: doc('Virtualization', 'virtualization/'),
  storage: doc('Storage', 'storage/'),
  networking: doc('Networking', 'networking/'),
  api: doc('Cozystack API', 'cozystack-api/'),
  packages: gh('Package sources of the platform', 'packages/core/platform/sources'),
  operator: gh('cozystack-operator', 'cmd/cozystack-operator'),
  appsDir: gh('Managed application charts', 'packages/apps'),
  release: ext('Cozystack v1.8.0 release notes', 'https://github.com/cozystack/cozystack/releases/tag/v1.8.0'),
  license: ext('Cozystack license (Apache License 2.0)', 'https://github.com/cozystack/cozystack/blob/v1.8.0/LICENSE'),
  cncf: ext('Cozystack — CNCF project page', 'https://www.cncf.io/projects/cozystack/'),
  sandbox: ext('cncf/sandbox#322: Cozystack application to the CNCF Sandbox', 'https://github.com/cncf/sandbox/issues/322'),
  incubation: ext('cncf/toc#1916: Cozystack application for CNCF Incubation', 'https://github.com/cncf/toc/issues/1916'),
  operatorPattern: ext('Operator pattern — Kubernetes documentation', 'https://kubernetes.io/docs/concepts/extend-kubernetes/operator/'),
  aggregation: ext('Kubernetes API Aggregation Layer — Kubernetes documentation', 'https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/apiserver-aggregation/'),
  nist: ext('NIST SP 800-145: The NIST Definition of Cloud Computing', 'https://csrc.nist.gov/pubs/sp/800/145/final'),
  talosSite: ext('Talos Linux — What is Talos', 'https://docs.siderolabs.com/talos/v1.14/overview/what-is-talos'),
  linstor: ext('LINSTOR User Guide — LINBIT', 'https://linbit.com/drbd-user-guide/linstor-guide-1_0-en/'),
  kubevirt: ext('KubeVirt user guide', 'https://kubevirt.io/user-guide/'),
  kubeovn: ext('Kube-OVN documentation', 'https://kubeovn.github.io/docs/stable/en/'),
  cilium: ext('Cilium documentation', 'https://docs.cilium.io/en/stable/'),
  flux: ext('Flux documentation: HelmRelease', 'https://fluxcd.io/flux/components/helm/helmreleases/'),
  storageClass: ext('Storage Classes — Kubernetes documentation', 'https://kubernetes.io/docs/concepts/storage/storage-classes/'),
};

/** The same sources in both lists (the Russian list may hold English sources). */
export const src = (links: SourceLink[]): Sources => ({ en: links, ru: links });
