// Helpers of the lessons of modules 3 and 4 of the course «Основы Cozystack»:
// section builders, single-answer items with their answer spread over the
// on-screen slots (the pattern of deep/shared.ts, without pulling the deep
// course into this block), and the sources the lessons cite.

import { shuffle } from '../../../../engine/quiz/shuffle';
import { bi, type Bi } from '../../../../core/i18n';
import type { QuizItem, QuizOption, Section, SourceLink, Sources, TextSection } from '../../../../core/types';

export const BLOCK = 'cozystack-fundamentals';
export const VERIFIED = 'Cozystack 1.8.0';

export const text = (id: string, ru: string, en: string, step: TextSection['step'] = 'explain', title?: [string, string]): TextSection => ({
  id,
  kind: 'text',
  step,
  body: bi(ru, en),
  ...(title ? { title: bi(title[0], title[1]) } : {}),
});

/** An instruction for the learner (how to use a model or a lab), in the interface type. */
export const howto = (id: string, ru: string, en: string): TextSection => ({ id, kind: 'text', step: 'try', role: 'howto', body: bi(ru, en) });

/**
 * Real output in a code fence; the English one defaults to the Russian, since outputs are not translated.
 * `info` is the fence's info string: `wrap` makes long lines wrap instead of scrolling (app/common.ts codeBlock).
 */
export function figure(id: string, ru: string, en: string = ru, info = ''): TextSection {
  const fence = (art: string) => '```' + info + '\n' + art.replace(/^\n/, '').replace(/\s+$/, '') + '\n```';
  return { id, kind: 'text', step: 'explain', body: { ru: fence(ru), en: fence(en) } };
}

export const callout = (id: string, tone: 'note' | 'warn' | 'why', title: [string, string], ru: string, en: string): Section => ({ id, kind: 'callout', tone, title: bi(title[0], title[1]), body: bi(ru, en) });

export const summary = (ru: string, en: string): Section => ({ id: 'summary', kind: 'callout', tone: 'note', step: 'review', title: bi('Итог урока', 'Lesson summary'), body: bi(ru, en) });

/** A mini-quiz of bank items right after the portion they ask about. */
export const quiz = (id: string, ...items: string[]): Section => ({ id, kind: 'quiz', step: 'exit', items });

/** A living model with the text before it and its "how to use" panel. */
export function look(key: string, explainer: string, intro: Bi, how: Bi, caption?: Bi): Section[] {
  return [
    { id: `${key}-intro`, kind: 'text', step: 'look', body: intro },
    { id: key, kind: 'explainer', step: 'look', explainer, howto: how, ...(caption ? { caption } : {}) },
  ];
}

/** The lab of a lesson, run on the in-tab Cozystack. */
export const lab = (id: string): Section => ({ id: 'lab', kind: 'widget', step: 'try', widget: 'cozystack.lab', props: { lab: id } });

/** Secondary material: collapsed under «Подробнее» and not needed to complete the lesson. */
export function more(...parts: (Section | Section[])[]): Section[] {
  return parts.flat().map((s) => ({ ...s, detail: true }));
}

/**
 * What the learner saw in a lab: folded like «Подробнее», so it does not spoil
 * the lab and stays short on a phone; the first section carries the title.
 */
export function after(...parts: (Section | Section[])[]): Section[] {
  return more(...parts).map((s, i) => (i === 0 && s.kind === 'text' ? { ...s, title: bi('После лабораторной: что вы увидели', 'After the lab: what you saw') } : s));
}

/** The final lesson's title and its quiz section, the same in every module. */
export const finalTitle = (n: number) => bi(`Итоги модуля ${n} и тест`, `Module ${n} summary and quiz`);
export const moduleQuiz = (n: number, items: string[]): Section => ({ id: 'test', kind: 'quiz', step: 'exit', title: bi(`Тест модуля ${n}`, `Module ${n} quiz`), items });

/** Options of a choice item: the first is correct, the rest carry "why not". */
export function options(right: Bi | string | [Bi | string, Bi], ...wrong: [Bi | string, Bi][]): QuizOption[] {
  const [t, why] = Array.isArray(right) ? right : [right, undefined];
  return [{ id: 'a', text: t, correct: true, ...(why ? { why } : {}) }, ...wrong.map(([w, y], i) => ({ id: String.fromCharCode(98 + i), text: w, why: y }))];
}

/**
 * A single-answer item. The quiz shows options in a shuffle keyed by the item
 * id, so the source order decides the on-screen slot: the correct option is
 * moved to the source position that puts it on slot `n % options` of the
 * n-th item, which spreads the answers over every slot.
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

// ── sources ──

const docs = (title: string, path: string): SourceLink => ({ title: `${title} — Cozystack documentation v1.8`, url: `https://cozystack.io/docs/v1.8/${path}` });
const gh = (title: string, path: string): SourceLink => ({ title: `${title} — Cozystack v1.8.0 source`, url: `https://github.com/cozystack/cozystack/tree/v1.8.0/${path}` });
const ext = (title: string, url: string): SourceLink => ({ title, url });

export const S = {
  tenantsGuide: docs('Tenant System', 'guides/tenants/'),
  tenantApp: docs('Tenant', 'applications/tenant/'),
  createTenant: docs('Create a User Tenant', 'getting-started/create-tenant/'),
  resources: docs('Resource Management', 'guides/resource-management/'),
  roles: docs('Users and roles', 'operations/oidc/users_and_roles/'),
  concepts: docs('Key Concepts', 'guides/concepts/'),
  api: docs('Cozystack API', 'cozystack-api/'),
  appDefs: docs('Application Definitions', 'cozystack-api/application-definitions/'),
  deployApp: docs('Deploy Managed Applications', 'getting-started/deploy-app/'),
  postgres: docs('Managed PostgreSQL Service', 'applications/postgres/'),
  credentials: docs('Application credentials', 'cozystack-api/credentials/'),
  tenantChart: gh('The tenant chart', 'packages/apps/tenant'),
  postgresChart: gh('The postgres chart', 'packages/apps/postgres'),
  quota: ext('Resource Quotas — Kubernetes documentation', 'https://kubernetes.io/docs/concepts/policy/resource-quotas/'),
  rbac: ext('Using RBAC Authorization — Kubernetes documentation', 'https://kubernetes.io/docs/reference/access-authn-authz/rbac/'),
  canI: ext('Authorization: checking API access — Kubernetes documentation', 'https://kubernetes.io/docs/reference/access-authn-authz/authorization/#checking-api-access'),
  helmRelease: ext('Helm Releases — Flux documentation', 'https://fluxcd.io/flux/components/helm/helmreleases/'),
  cnpg: ext('CloudNativePG 1.30 documentation (the operator version in Cozystack 1.8.0)', 'https://cloudnative-pg.io/documentation/1.30/'),
  events: ext('Debug Running Pods — Kubernetes documentation', 'https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/'),
};

/** The same list in both languages: the documentation is in English. */
export const src = (links: SourceLink[]): Sources => ({ en: links, ru: links });
