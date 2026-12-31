// The ticket generator of course C2 (C2-DESIGN «Лабораторная «Десять
// обращений»» and «Итоговый урок и экзамен», pool `ticket`). A ticket is a
// customer's message, the failure it rests on, prepared on the platform from
// a golden of Cozystack 1.8.0, and two judgements on the facts: whether the
// platform has reached the state that closes the ticket and whether the
// commands the learner typed show that the cause was read. Every row of the
// design's table is a builder that takes the names of one variant, so that
// the lab c2.tickets and the exam draw the same failures with different
// names (rows.ts, pool.ts).
//
// A TicketDef is neutral: the lab turns it into a part of its queue
// (CozyTicket + CozyPart, labs/tickets-lab.ts), the exam into a task judged
// by `fixed` and `read` (exam.ts of the course, next task).

import type { Bi } from '../../../../../core/i18n';
import type { Block } from '../../../../../engine/workshop/types';
import type { CozyFacts, CozyTicket, TypedFact } from '../../../../../engine/cozystack-kw/lab-types';
import { kubectlCalls, type KubectlCall } from '../../../labs/cmd';

export interface TicketDef {
  /** The row of the design's table (1–10), 11 for the OVN alert, 12 and 13 for the address and domain tickets (rows 11 and 12 of the lesson's table). */
  row: number;
  /** Unique per variant: the part id in a lab, the task id in an exam. */
  id: string;
  /** The goldens the failure and its messages rest on (paths from goldens/1.8.0/). */
  goldens: string[];
  /** The namespaces the ticket breaks or changes: two tickets of one exam variant must not share one. */
  touches: string[];
  /** The line in the queue: the customer's words. */
  title: Bi;
  /** The ticket as it reached the duty shift: who writes and what. No commands. */
  message: Bi;
  /** Drafts the customer attached (the order that fails). */
  files?: Record<string, string | Bi>;
  /** How the failure is prepared (CozyTicket without `part`). */
  prepare: Omit<CozyTicket, 'part'>;
  /** The platform has reached the state that closes the ticket (`since`: when the ticket arrived, on the stage clock). */
  fixed(c: CozyFacts, since: number): boolean;
  /** The typed commands since the ticket arrived show the cause was read. */
  read(c: CozyFacts, since: number): boolean;
  /** A wrong path the facts show, told while the ticket is open (no commands in it). */
  why?(c: CozyFacts, since: number): Bi | undefined;
  /** The goal's line in the steps panel. */
  goal: Bi;
  /** What the goal shows when clicked: where to look by the method, never a command. */
  hint: Bi;
  /** The second hint, on a second request: where the cause shows and what closes the ticket, still no command (МЕТ-9/1). */
  answer?: Bi;
  /** How the ticket is solved, for the exam's result page when the ticket did not count (RealTask.solution). */
  solution?: Bi;
  /** Widgets the lab puts under the message (an answer field, the escalation form); keys are unique per variant. */
  blocks?: Block[];
  /** Extra condition the lab adds to the goal (an answer field filled); the exam has no fields. */
  labOnly?: () => boolean;
}

/** Typed lines since `since`. */
export const typedSince = (c: CozyFacts, since: number): TypedFact[] => c.typed.filter((x) => x.at >= since);

/** Typed lines since `since` whose output passes every pattern. */
export const saw = (c: CozyFacts, since: number, ...out: RegExp[]) => typedSince(c, since).some((x) => out.every((o) => o.test(x.out)));

/** Typed kubectl calls since `since` that pass `test`, with their lines. */
export const calls = (c: CozyFacts, since: number, test: (k: KubectlCall, x: TypedFact) => boolean) => typedSince(c, since).filter((x) => kubectlCalls(x.line).some((k) => test(k, x)));

/** A kubectl call that succeeded and deleted an object of a type matching `type` named `name`. */
export const deleted = (c: CozyFacts, since: number, type: RegExp, name: string) => calls(c, since, (k, x) => x.exit === 0 && k.verb === 'delete' && type.test(k.args[0] ?? '') && k.args.some((a) => a === name || a.endsWith(`/${name}`))).length > 0;

/** The groups of a user of the realm cozy (keycloak.ts facts). */
export const groupsOf = (c: CozyFacts, user: string) => (c.identities ?? []).find((i) => i.realm === 'cozy' && i.username === user)?.groups ?? [];

/** CPU of a quantity in cores: "6" → 6, "500m" → 0.5. */
export const cores = (q: unknown): number => { const s = String(q ?? '').trim(); return s.endsWith('m') ? Number(s.slice(0, -1)) / 1000 : Number(s); };

/** Every child of a Vellum tenant holds at most its parent's quota (CPU). */
export const fairTree = (c: CozyFacts) => c.tenants.filter((x) => x.namespace.startsWith('tenant-vellum')).every((parent) => {
  const kids = c.tenants.filter((k) => k.parentNs === parent.namespace);
  return !kids.length || !parent.quotas.cpu || kids.reduce((n, k) => n + (cores(k.quotas.cpu) || 0), 0) <= cores(parent.quotas.cpu);
});

/** A Tenant manifest (apps.cozystack.io). */
export const tenantYaml = (ns: string, name: string, body: string) => `apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: ${name}
  namespace: ${ns}
spec:
${body}`;

/** A KeycloakRealmUser of the realm cozy (golden stand-c2-2026-12-24/09). */
export const realmUser = (name: string, email: string, groups: string[]) => `apiVersion: v1.edp.epam.com/v1
kind: KeycloakRealmUser
metadata:
  name: ${name}
  namespace: cozy-keycloak
spec:
  realmRef:
    kind: ClusterKeycloakRealm
    name: keycloakrealm-cozy
  username: ${name}
  email: ${email}
  enabled: true
  emailVerified: true
  groups: [${groups.join(', ')}]
`;
