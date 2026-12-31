// The simulator lab c2.alert-storm «Шторм оповещений» (C2-DESIGN «Модуль 7»):
// the platform's Alerta at night, the background of a long-running platform
// (golden stand-c2-2026-12-24/11) and twenty-two new alerts behind three causes
// (alert-storm-data.ts). The learner sets the background aside, sorts the new
// alerts into causes and names where each cause lies, gives every alert an
// action (fix it yourself, hand over to the platform administrator, close as a
// consequence) and writes a shift log entry. Goals are checked against that
// sorting; the wrong paths of the design (working the alerts one by one from
// the top, repairing a node's network yourself, escalating a platform
// package) get their own hint lines.

import { clear, h } from '../../../../core/dom';
import { bi, t, type Bi } from '../../../../core/i18n';
import type { GoalFacts, Stage, WorkshopGoal, WorkshopPart } from '../../../../engine/workshop/types';
import { BACKGROUND, CAUSE_PLACE, MUST_BE_BACKGROUND, NODES, PLACES, RULES, STORM, bgKey, render, type Action, type Cause, type StormAlert } from './alert-storm-data';
import { load, save } from './store';
import type { SimLab } from './types';

export const ALERT_STORM_ID = 'c2.alert-storm';

export interface StormState {
  /** Background lines (bgKey) the learner set aside. */
  bg: string[];
  /** Alert id → the learner's group number (1–3). */
  group: Record<string, number>;
  /** Alert id → the learner's action. */
  action: Record<string, Action>;
  /** Group number → the place the learner named (PLACES). */
  place: Record<string, string>;
  journal: string;
  /** Actions given while no alert was in a group yet: the «one by one from the top» path. */
  actedUngrouped: number;
  /** Model minutes of the shift after 03:20 UTC; «Wait» moves them on. */
  minute?: number;
  /** Cause → the model minute its root got the right action (escalated, fixed). */
  handled?: Partial<Record<Cause, number>>;
  /** Alert id → the model minute it was closed as a consequence. */
  closedAt?: Record<string, number>;
}

export type StormFacts = GoalFacts & { s: StormState };

export const emptyStorm = (): StormState => ({ bg: [], group: {}, action: {}, place: {}, journal: '', actedUngrouped: 0, minute: 0, handled: {}, closedAt: {} });

const CAUSES: Cause[] = ['node', 'package', 'namespace'];

/** Group number → the causes of the alerts in it. */
function groupCauses(s: StormState): Map<number, Set<Cause>> {
  const m = new Map<number, Set<Cause>>();
  for (const a of STORM) {
    const g = s.group[a.id];
    if (!g) continue;
    if (!m.has(g)) m.set(g, new Set());
    m.get(g)!.add(a.cause);
  }
  return m;
}

/** The group that holds exactly the alerts of a cause, if the learner made one. */
export function groupOf(s: StormState, cause: Cause): number | undefined {
  const of = STORM.filter((a) => a.cause === cause).map((a) => s.group[a.id]);
  const g = of[0];
  if (!g || of.some((x) => x !== g)) return undefined;
  return STORM.every((a) => a.cause === cause || s.group[a.id] !== g) ? g : undefined;
}

export const backgroundSet = (s: StormState) => MUST_BE_BACKGROUND.every((k) => s.bg.includes(k));
export const groupsRight = (s: StormState) => CAUSES.every((c) => groupOf(s, c) !== undefined);
export const placesRight = (s: StormState) => groupsRight(s) && CAUSES.every((c) => s.place[String(groupOf(s, c))] === CAUSE_PLACE[c]);
export function actionsRight(s: StormState): boolean {
  if (!STORM.every((a) => a.accept.includes(s.action[a.id]))) return false;
  // The node's cause is handed over: at least one alert that names the node goes to the administrator.
  return STORM.some((a) => a.cause === 'node' && s.action[a.id] === 'escalate');
}

/** The sentences of a text that carry content: five words or more, four of them different (СХЕ-6/2: a row of keywords and «xxxx» passed). */
export function sentences(text: string): string[] {
  return text.split(/(?<=[.!?…])\s+|\n+/).map((x) => x.trim()).filter((x) => {
    const words = (x.match(/[\p{L}\d][\p{L}\d.:/_-]*/gu) ?? []).filter((w) => /\p{L}/u.test(w) || /\d/.test(w));
    return words.length >= 5 && new Set(words.map((w) => w.toLowerCase())).size >= 4;
  });
}

const NODE_RE = /srv3|10\.0\.0\.13/i;
const ESC_RE = /эскал|администратор|escalat|administrator|admin/i;
/** What happened to the node: its OVN member, its network or the connection to the cluster. */
const HAPPENED_RE = /ovn|связ|сет[ьиея]|сетев|network|connect|недоступ|unreachable|notready|потерял|пропал|lost|cut off|оторва/iu;
/** The cause handed over: a verb of handing over said next to the administrator, or an escalation. */
const HANDOVER_RE = /переда[лнюёвт]|передаю|handed|hand(ing)?\s+(it\s+|this\s+)?(over|to)|pass(ed)?\s+(it\s+|this\s+)?(on\s+)?to|forward/iu;
const ESCALATED_RE = /эскалир|эскалаци|escalat/iu;
/** The operator repairing the node alone: the wrong path of the design. */
const SELF_RE = /(?<!\p{L})(сам|сама|самостоятельно|myself|перезапустил[аи]?|перезагрузил[аи]?|починил[аи]?|чиню|restarted|rebooted|repaired|fixed)(?!\p{L})/iu;
/** A sentence about another cause ends what is said about the node. */
const OTHER_CAUSE_RE = /keycloak|pilot|helmrelease/i;
const ITEM_RE = /^\s*(\d+[.)]|[-•*–])\s/;

/**
 * What the entry says about the node: from each sentence that names it up to
 * the next sentence about another cause or the next list item that does not
 * name the node. A list item «1. Узел srv3 … . Передано администратору» and a
 * paragraph of two sentences count as one passage (p33 Аушра: the check asked
 * for one sentence and rejected an entry that had everything).
 */
function nodePassages(text: string): string[][] {
  const all = text.split(/(?<=[.!?…;])\s+|\n+/).map((x) => x.trim()).filter(Boolean);
  const out: string[][] = [];
  for (let i = 0; i < all.length; i++) {
    if (!NODE_RE.test(all[i])) continue;
    const p = [all[i]];
    for (let j = i + 1; j < all.length && !OTHER_CAUSE_RE.test(all[j]) && !(ITEM_RE.test(all[j]) && !NODE_RE.test(all[j])); j++) p.push(all[j]);
    out.push(p);
  }
  return out;
}
const handedOver = (p: string[]) => p.some((x) => ESCALATED_RE.test(x) || (HANDOVER_RE.test(x) && ESC_RE.test(x))) || (p.some((x) => HANDOVER_RE.test(x)) && p.some((x) => ESC_RE.test(x)));
/** The node repaired by the operator: a sentence of the passage says so and none hands it over. */
const fixedAlone = (p: string[]) => p.some((x) => SELF_RE.test(x) && !OTHER_CAUSE_RE.test(x)) && !handedOver(p);

/**
 * The journal entry is judged by its content, not by the form of its
 * sentences: three sentences, the node with the time its trouble started,
 * what happened to it and its hand-over to the platform administrator said
 * together, the root of the HelmRelease chain and the child namespace that
 * holds its parent.
 */
export function journalMissing(text: string): Bi[] {
  const miss: Bi[] = [];
  const said = sentences(text);
  const passages = nodePassages(text);
  if (!NODE_RE.test(text)) miss.push(bi('узла `srv3` или его адреса', 'the node `srv3` or its address'));
  if (!/\b03[:.]0[789]\b/.test(text)) miss.push(bi('времени, с которого у узла начались неполадки (первые оповещения пришли в 03:09)', 'the time the node’s trouble began (the first alerts came at 03:09)'));
  if (!/keycloak/i.test(text)) miss.push(bi('HelmRelease `keycloak`', 'the HelmRelease `keycloak`'));
  if (!/pilot-dev/i.test(text)) miss.push(bi('дочернего пространства имён клиента `pilot`, которое задерживает удаление (`tenant-vellum-pilot-dev`)', 'the child namespace of the customer `pilot` that holds up the deletion (`tenant-vellum-pilot-dev`)'));
  if (passages.length && !passages.some((p) => p.some((x) => HAPPENED_RE.test(x)))) miss.push(bi('того, что случилось с узлом, например что участник кластера OVN на нём потерял связь с остальными', 'what happened to the node, for example that its OVN cluster member lost the connection to the others'));
  if (passages.some(fixedAlone)) miss.push(bi('передачи причины на узле администратору платформы, потому что узел и его сеть чинит он, а не оператор платформы', 'the hand-over of the node’s cause to the platform administrator, because the node and its network are his to repair, not the platform operator’s'));
  else if (!passages.some(handedOver)) miss.push(bi('передачи причины на узле администратору платформы там же, где сказано об узле', 'the hand-over of the node’s cause to the platform administrator, said where the node is described'));
  // Three different sentences and enough different words: the same line three times is not an entry.
  const words = new Set((text.toLowerCase().match(/[\p{L}\d][\p{L}\d.:/_-]*/gu) ?? []));
  if (new Set(said.map((x) => x.toLowerCase())).size < 3 || words.size < 20) miss.push(bi('связного текста хотя бы из трёх разных предложений по пять слов и больше', 'connected text of at least three different sentences of five words or more'));
  return miss;
}

/** A shift log entry to compare with, shown once the goal is reached. */
export const JOURNAL_SAMPLE = bi(
  '03:20 UTC. За девять минут пришло двадцать два новых оповещения, и за ними стоят три причины. В 03:09 узел srv3 (10.0.0.13) потерял связь с кластером OVN, от него идёт тринадцать оповещений (OVN, сетевой интерфейс узла и etcd в трёх тенантах), и эту причину я передал администратору платформы, указав на OVNMemberNotConnected. HelmRelease keycloak в cozy-keycloak не готов по собственной ошибке, его я чиню сам, а application-definition-crd, cozystack-controller и cozystack-api ждут его и станут готовыми следом. Удаление клиента pilot задерживает tenant-vellum-pilot-dev: в нём остался объект с финализатором, и я выясняю, почему его контроллер не снимает финализатор, а tenant-vellum-pilot ждёт дочернее пространство имён.',
  '03:20 UTC. Twenty-two new alerts arrived in nine minutes, and three causes lie behind them. Since 03:09 the node srv3 (10.0.0.13) has been cut off from the OVN cluster; thirteen alerts come from it (OVN, the node’s network interface and etcd in three tenants), and I handed this cause to the platform administrator, pointing to OVNMemberNotConnected. The HelmRelease keycloak in cozy-keycloak is not ready because of its own error, which I am fixing myself, and application-definition-crd, cozystack-controller and cozystack-api wait for it and will follow. The offboarding of the customer pilot is held up by tenant-vellum-pilot-dev: an object with a finalizer is left in it, I am finding out why its controller does not remove the finalizer, and tenant-vellum-pilot waits for its child namespace.',
);

// ── the alert stream: what the actions do to the alerts over the model's time ──

/** The model minute (after 03:20) as a clock. */
export const clockAt = (minute: number) => { const m = 20 + minute; return `${String(3 + Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

/** Minutes after the root's action until an alert's condition clears (modelled: the administrator takes 12 minutes to bring srv3 back; a chain stands up in the order of its dependsOn). */
const CLEARS: Record<string, number> = {
  a10: 3, a08: 3, a09: 3, a11: 3, a15: 4, a16: 5, a28: 6,
  a17: 2, a18: 3,
};
const clearsAfter = (a: StormAlert) => CLEARS[a.id] ?? (a.rule.startsWith('OVN') || a.rule === 'NodeNetworkInterfaceFlapping' ? 12 : a.rule.startsWith('etcd') ? 13 : 14);

/** Whether the root of a cause got the action that removes it: the node handed over, the chain's root and the child namespace fixed. */
export function rootHandled(s: StormState, c: Cause): boolean {
  if (c === 'node') return STORM.some((a) => a.cause === 'node' && s.action[a.id] === 'escalate');
  if (c === 'package') return s.action.a10 === 'fix';
  return s.action.a17 === 'fix';
}

/** Minutes after it was closed that a consequence arrives again in Alerta if the root of its cause has not got the right action by then (modelled). */
export const REOPEN_AFTER = 5;

export type AlertStatus = { st: 'firing' } | { st: 'closed' } | { st: 'reopened'; at: number } | { st: 'resolved'; at: number };

/** The state of an alert at the model's minute, from the actions of the learner. */
export function alertStatus(s: StormState, a: StormAlert): AlertStatus {
  const now = s.minute ?? 0;
  const h = s.handled?.[a.cause];
  if (h !== undefined && rootHandled(s, a.cause) && now >= h + clearsAfter(a)) return { st: 'resolved', at: h + clearsAfter(a) };
  const closed = s.action[a.id] === 'consequence' ? s.closedAt?.[a.id] : undefined;
  if (closed === undefined) return { st: 'firing' };
  const back = closed + REOPEN_AFTER;
  // A consequence comes back only while its cause is in place: once the root got the right action before
  // the moment it would fire again, it stays closed until its condition clears (review v07, Н-1).
  if (h !== undefined && rootHandled(s, a.cause) && h <= back) return { st: 'closed' };
  return now >= back ? { st: 'reopened', at: back } : { st: 'closed' };
}

/** What happened on the shift so far, in the order of the model's time. */
export function streamEvents(s: StormState): { at: number; text: Bi; bad?: boolean }[] {
  const now = s.minute ?? 0;
  const out: { at: number; text: Bi; bad?: boolean }[] = [];
  const h = s.handled ?? {};
  if (h.node !== undefined && rootHandled(s, 'node')) {
    out.push({ at: h.node, text: bi('Причина передана администратору платформы: узел `srv3` (10.0.0.13) с 03:09 не на связи с кластером OVN.', 'The cause went to the platform administrator: the node `srv3` (10.0.0.13) has been cut off from the OVN cluster since 03:09.') });
    if (now >= h.node + 12) out.push({ at: h.node + 12, text: bi('Администратор платформы восстановил связь `srv3` с кластером OVN, и оповещения узла гаснут по мере того, как их условия перестают выполняться.', 'The platform administrator restored the connection of `srv3` to the OVN cluster, and the node’s alerts resolve as their conditions stop being true.') });
  } else if (STORM.some((a) => a.cause === 'node' && s.action[a.id] === 'fix')) {
    out.push({ at: now, bad: true, text: bi('«Починить самому» на узле ничего не меняет: сетью узла `srv3` занимается администратор платформы, и оповещения узла горят дальше.', '“Fix it yourself” changes nothing on the node: the network of `srv3` is the platform administrator’s, and the node’s alerts keep firing.') });
  }
  if (s.action.a10 === 'escalate') out.push({ at: now, bad: true, text: bi('Администратор платформы вернул обращение: HelmRelease `keycloak` — пакет платформы, и чинит его оператор платформы.', 'The platform administrator sent the ticket back: the HelmRelease `keycloak` is a platform package, and the platform operator fixes it.') });
  if (h.package !== undefined && rootHandled(s, 'package')) {
    out.push({ at: h.package, text: bi('Модель берёт починку `keycloak` на себя: в настоящей смене вы читаете собственную ошибку HelmRelease и события его подов, как в лабораторной «Пакет, который не даёт платформе запуститься», а здесь разбор шторма продолжается.', 'The model takes the repair of `keycloak` over: on a real shift you read the HelmRelease’s own error and the events of its pods, as in the lab “The package that keeps the platform from starting”, while here the storm triage goes on.') });
    if (now >= h.package + 3) out.push({ at: h.package + 3, text: bi('`keycloak` перешёл в состояние `Ready`, и HelmRelease, которые его ждали, становятся готовыми по цепочке dependsOn: `application-definition-crd`, затем `cozystack-controller` и `cozystack-api`.', '`keycloak` became `Ready`, and the HelmReleases that waited for it become ready along the dependsOn chain: `application-definition-crd`, then `cozystack-controller` and `cozystack-api`.') });
  }
  if (h.namespace !== undefined && rootHandled(s, 'namespace')) {
    // Removing a finalizer by hand is not the routine fix: it leaves the external resource without an owner (review round 29.12.2026, ЭКС/5).
    out.push({ at: h.namespace, text: bi('Модель берёт разбор `tenant-vellum-pilot-dev` на себя: в настоящей смене вы находите в нём объект с финализатором и контроллер, который должен его снять, и по условиям пространства имён и журналу контроллера выясняете, почему он этого не делает.', 'The model takes the work on `tenant-vellum-pilot-dev` over: on a real shift you find the object with a finalizer in it and the controller that should remove it, and from the namespace’s conditions and the controller’s log you find out why it does not.') });
    if (now >= h.namespace + 3) out.push({ at: h.namespace + 3, text: bi('Контроллер удалил внешний ресурс и сам снял финализатор: `tenant-vellum-pilot-dev` удалилось, а за ним и `tenant-vellum-pilot`.', 'The controller deleted the external resource and removed the finalizer itself: `tenant-vellum-pilot-dev` is gone, and `tenant-vellum-pilot` after it.') });
  }
  const back = STORM.filter((a) => alertStatus(s, a).st === 'reopened');
  if (back.length) out.push({ at: Math.min(...back.map((a) => (alertStatus(s, a) as { at: number }).at)), bad: true, text: bi(`Снова пришли оповещения, закрытые как следствия (${alertsRu(back.length)}): их причина не устранена.`, back.length === 1 ? '1 alert closed as a consequence fired again: its cause is still in place.' : `${back.length} alerts closed as consequences fired again: their cause is still in place.`) });
  return out.sort((x, y) => x.at - y.at);
}

/** «1 оповещение», «2 оповещения», «21 оповещение», «5 оповещений». */
export const alertsRu = (n: number) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'оповещение' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'оповещения' : 'оповещений'}`;

/** A table that scrolls sideways in its own block, reachable from the keyboard and named like the wide
 *  tables of the lessons (core/markdown.ts): on a 390 px phone the background table widened the whole
 *  model (accessibility review C2, v10 Н-2). */
const scrollTable = (table: HTMLElement) => h('div.csim-scroll', { tabindex: 0, role: 'region', 'aria-label': t(bi('Таблица: прокрутка по горизонтали', 'Table: scroll horizontally')) }, table);

/** The box that scrolls an element: its nearest scrolled ancestor, or the page. */
function scrollBox(el: HTMLElement): Element {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight) return p;
  }
  return document.scrollingElement ?? document.documentElement;
}

const placeLabel = (p: string): string => {
  const [kind, name] = [p.slice(0, p.indexOf(':')), p.slice(p.indexOf(':') + 1)];
  return kind === 'node' ? t(bi(`узел ${name}`, `node ${name}`)) : kind === 'hr' ? `HelmRelease ${name}` : t(bi(`пространство имён ${name}`, `namespace ${name}`));
};

/** What is still wrong with the sorting, for the «why» line of the grouping goal. */
function groupsWhy(s: StormState): Bi | undefined {
  const free = STORM.filter((a) => !s.group[a.id]).length;
  if (s.actedUngrouped >= 4 && Object.keys(s.group).length === 0)
    return bi(
      'Вы назначаете действия оповещениям по одному, сверху вниз. Сначала разложите их по причинам: тринадцать из двадцати двух пришли с одного узла и вызваны одной причиной, поэтому одно оповещение передают администратору платформы, а остальные закрывают как следствия.',
      'You are assigning actions to the alerts one by one, from the top. Sort them by cause first. Thirteen of the twenty-two came from one node and share one cause, so one alert is handed to the platform administrator and the rest are closed as consequences.',
    );
  if (free === STORM.length) return undefined;
  if (free) return bi(`Без причины осталось ${free} из ${STORM.length} оповещений.`, `${free} of the ${STORM.length} alerts ${free === 1 ? 'has' : 'have'} no cause yet.`);
  for (const [g, cs] of groupCauses(s)) if (cs.size > 1) return bi(`В причине ${g} смешаны оповещения разных причин: посмотрите на время и на узел, HelmRelease или пространство имён, которые они называют.`, `Cause ${g} mixes alerts of different causes: look at the time and at the node, HelmRelease or namespace they name.`);
  return bi('Оповещения одной причины разнесены по разным группам: соберите их вместе.', 'Alerts of one cause are spread over several groups: bring them together.');
}

function actionsWhy(s: StormState): Bi | undefined {
  const given = STORM.filter((a) => s.action[a.id]);
  if (!given.length) return undefined;
  for (const a of STORM) {
    const act = s.action[a.id];
    if (!act || a.accept.includes(act)) continue;
    if (a.cause === 'node' && act === 'fix') return bi(`Оповещение ${a.rule} (${a.at}) говорит о сети узла. Узлом и его сетью занимается администратор платформы, а оператор платформы передаёт ему эту причину.`, `${a.rule} (${a.at}) is about a node’s network. The node and its network are the platform administrator’s, and the platform operator hands this cause over to them.`);
    if (a.cause === 'node' && act === 'escalate') return bi(`Оповещение ${a.rule} (${a.at}) — следствие сбоя того же узла. Администратору платформы передают одно оповещение, которое называет узел, а остальные закрывают как следствия.`, `${a.rule} (${a.at}) is a consequence of the same node failure. One alert that names the node is handed to the platform administrator, and the rest are closed as consequences.`);
    if (a.id === 'a10') return bi('HelmRelease `keycloak` не готов по собственной ошибке, а такой пакет оператор платформы чинит сам, как в первом модуле, и администратору платформы его не передают.', 'The HelmRelease `keycloak` is not ready because of its own error, and a platform package is the platform operator’s work: the platform operator fixes it, as in module 1, and does not hand it to the platform administrator.');
    if (a.cause === 'package') return bi(`${a.rule} для ${a.labels.name ?? a.labels.pod ?? a.labels.statefulset} ждёт устранения той же причины. Его закрывают как следствие, когда починен корень цепочки.`, `${a.rule} for ${a.labels.name ?? a.labels.pod ?? a.labels.statefulset} waits for the same cause to be fixed. It is closed as a consequence once the root of the chain is fixed.`);
    if (a.id === 'a18') return bi('`tenant-vellum-pilot` ждёт, пока удалится вложенное пространство имён: при отключении клиента в Cozystack 1.8.0 дочернее пространство имён тоже удалялось первым. Это оповещение закрывают как следствие.', '`tenant-vellum-pilot` waits until its child namespace is gone: when a customer was offboarded on Cozystack 1.8.0, the child namespace was deleted first too. It is closed as a consequence.');
    if (a.id === 'a17') return bi('В `tenant-vellum-pilot-dev` остался объект с финализатором, и разобраться с ним — работа оператора платформы: найти объект и контроллер, который должен снять финализатор, и выяснить по условиям пространства имён и журналу контроллера, почему он этого не делает. Снимать финализатор вручную можно, только убедившись, что внешний ресурс уже удалён, иначе том, бакет или адрес останутся без владельца.', 'An object with a finalizer is left in `tenant-vellum-pilot-dev`, and dealing with it is the platform operator’s work: find the object and the controller that should remove the finalizer, and find out from the namespace’s conditions and the controller’s log why it does not. Remove a finalizer by hand only once you are sure the external resource is already gone, or a volume, a bucket or an address is left without an owner.');
  }
  const left = STORM.filter((a) => !s.action[a.id]).length;
  if (left) return bi(`Без действия осталось ${alertsRu(left)}.`, `${left} alert${left === 1 ? ' has' : 's have'} no action yet.`);
  return bi('Ни одно оповещение узла не передано администратору платформы.', 'None of the node’s alerts has been handed to the platform administrator.');
}

const goal = (g: WorkshopGoal<StormFacts>) => g;

export const STORM_PARTS: WorkshopPart<StormFacts>[] = [
  {
    id: 'background',
    title: bi('Фон, который горел до шторма', 'The background that was firing before the storm'),
    minutes: '10',
    body: [
      bi(
        'Сейчас 03:20 UTC, вы дежурите по платформе «Веллума», и за последние девять минут Telegram дежурного принёс двадцать два оповещения. Раздел «До шторма» в модели показывает то, что горело и раньше: это список настоящей долго работающей платформы Cozystack 1.8.0, перенесённый построчно. Двести девять предупреждений `HelmReleaseSuspended` и вечно горящий `Watchdog` действий ночью не требуют, но занимают весь экран.',
        'It is 03:20 UTC, you are on call for Vellum’s platform, and in the last nine minutes the on-call Telegram chat has received twenty-two alerts. The “Before the storm” section of the model shows what was firing earlier: the list from a real long-running Cozystack 1.8.0 platform, copied line by line. Two hundred and nine `HelmReleaseSuspended` warnings and the ever-firing `Watchdog` need no action at night, but they fill the whole screen.',
      ),
      bi(
        'Отметьте фоном строки, которые не относятся к ночному шторму. Строки `HelmReleaseNotReady` и `KubeNamespaceStuckTerminating` в разделе «До шторма» тоже старые, а новые оповещения тех же правил стоят в разделе «Новые оповещения» со своим временем.',
        'Mark as background the lines that are not part of the night’s storm. The `HelmReleaseNotReady` and `KubeNamespaceStuckTerminating` lines under “Before the storm” are old as well, while the new alerts of the same rules appear under “New alerts” with their own times.',
      ),
    ],
    goals: [
      goal({
        id: 'bg',
        text: bi('Фон `HelmReleaseSuspended` и `Watchdog` отложен', 'The `HelmReleaseSuspended` and `Watchdog` background is set aside'),
        hint: bi('Кнопка «Фон» стоит в каждой строке раздела «До шторма». `HelmReleaseSuspended` говорит о приостановленных HelmRelease, почти все из них в тенантах, а `Watchdog` горит всегда и доказывает, что оповещения доходят.', 'Every line under “Before the storm” has a “Background” button. `HelmReleaseSuspended` is about suspended HelmReleases, almost all of them in tenants, and `Watchdog` always fires and proves that alerts get through.'),
        check: (f) => backgroundSet(f.s),
        why: (f) => (f.s.bg.length ? bi('Ещё не отложены: ' + MUST_BE_BACKGROUND.filter((k) => !f.s.bg.includes(k)).map((k) => k.split('/')[0]).join(', ') + '.', 'Not set aside yet: ' + MUST_BE_BACKGROUND.filter((k) => !f.s.bg.includes(k)).map((k) => k.split('/')[0]).join(', ') + '.') : undefined),
      }),
    ],
  },
  {
    id: 'causes',
    title: bi('Три причины за двадцатью двумя оповещениями', 'Three causes behind twenty-two alerts'),
    minutes: '15',
    body: [
      bi(
        'За двадцатью двумя новыми оповещениями стоят три причины. Разложите оповещения по группам «Причина 1», «Причина 2» и «Причина 3»: отметьте несколько строк и выберите группу внизу списка. Оповещения одной причины выдают общее время начала и общий предмет: адрес узла, пространство имён, имя HelmRelease. Таблица «Узлы платформы» связывает адреса и поды node-exporter с узлами.',
        'Three causes lie behind the twenty-two new alerts. Sort the alerts into the groups “Cause 1”, “Cause 2” and “Cause 3”: tick several rows and pick the group below the list. Alerts of one cause give themselves away by a common start time and a common subject: a node’s address, a namespace, a HelmRelease name. The “Platform nodes” table ties addresses and node-exporter pods to nodes.',
      ),
      bi('Когда группы собраны, назовите для каждой, где лежит причина: узел, HelmRelease или пространство имён.', 'Once the groups are complete, name where each group’s cause lies: a node, a HelmRelease or a namespace.'),
    ],
    goals: [
      goal({
        id: 'groups',
        text: bi('Двадцать два оповещения разложены по трём причинам', 'The twenty-two alerts are sorted into three causes'),
        hint: bi('Начните с самых ранних строк: `OVNMemberNotConnected` называет адрес узла, а `NodeNetworkInterfaceFlapping` называет под node-exporter, который таблица «Узлы платформы» связывает с тем же узлом. Цепочка HelmRelease в `cozy-keycloak` и `cozy-system` и два пространства имён клиента `pilot` — две другие причины.', 'Start with the earliest rows: `OVNMemberNotConnected` names a node’s address, and `NodeNetworkInterfaceFlapping` names a node-exporter pod, which the “Platform nodes” table ties to the same node. The HelmRelease chain in `cozy-keycloak` and `cozy-system` and the two namespaces of the customer `pilot` are the other two causes.'),
        check: (f) => groupsRight(f.s),
        why: (f) => groupsWhy(f.s),
      }),
      goal({
        id: 'where',
        text: bi('Для каждой причины названо, где она лежит', 'Each cause has its place named'),
        hint: bi('Адрес `10.0.0.13` из `OVNMemberNotConnected` найдите в таблице узлов. В цепочке HelmRelease корень тот, чьё сообщение — собственная ошибка, а не ожидание зависимости. Родительское пространство имён ждёт удаления дочернего пространства имён.', 'Find the address `10.0.0.13` from `OVNMemberNotConnected` in the nodes table. In the HelmRelease chain the root is the one whose message is its own error, not a wait for a dependency. The parent namespace waits for its child namespace to be deleted.'),
        check: (f) => placesRight(f.s),
        why: (f) => {
          if (!groupsRight(f.s)) return undefined;
          for (const c of CAUSES) {
            const g = groupOf(f.s, c)!;
            const p = f.s.place[String(g)];
            if (p && p !== CAUSE_PLACE[c]) return bi(`Для причины ${g} выбрано «${placeLabel(p)}», но оповещения этой группы указывают на другое место.`, `For cause ${g} you chose “${placeLabel(p)}”, but the alerts of this group point to another place.`);
          }
          return undefined;
        },
      }),
    ],
  },
  {
    id: 'actions',
    title: bi('Действие для каждого оповещения', 'An action for each alert'),
    minutes: '10',
    body: [
      bi(
        'У каждого оповещения одно из трёх действий. «Починить самому» — для причины на уровне платформы: пакета, HelmRelease, объекта в пространстве имён. «Передать администратору платформы» — для причины ниже платформы, в узле или его сети. «Закрыть как следствие» — для оповещения, которое пропадёт само, когда устранят причину.',
        'Every alert gets one of three actions. “Fix it yourself” is for a cause at the platform level: a package, a HelmRelease, an object in a namespace. “Hand to the platform administrator” is for a cause below the platform, in a node or its network. “Close as a consequence” is for an alert that goes away by itself once the cause is fixed.',
      ),
    ],
    goals: [
      goal({
        id: 'actions',
        text: bi('Каждому оповещению назначено верное действие', 'Every alert has the right action'),
        hint: bi('В каждой причине одно-два оповещения называют саму причину и получают «Починить самому» или «Передать администратору платформы», а остальные закрываются как следствия. Выберите несколько строк и задайте действие сразу всем.', 'In each cause one or two alerts name the cause itself and get “Fix it yourself” or “Hand to the platform administrator”, and the rest are closed as consequences. Tick several rows and set the action for all of them at once.'),
        check: (f) => actionsRight(f.s),
        why: (f) => actionsWhy(f.s),
      }),
    ],
  },
  {
    id: 'journal',
    title: bi('Запись в журнал дежурства', 'The shift log entry'),
    minutes: '10',
    body: [
      bi(
        'Утренняя смена и администратор платформы прочитают вашу запись, а не двадцать два оповещения. Напишите связным текстом, какие три причины вы нашли, что сделали с каждой и что передали администратору платформы: какой узел, с какого времени и какие оповещения на это указывают.',
        'The morning shift and the platform administrator will read your entry, not twenty-two alerts. Write in connected prose which three causes you found, what you did with each and what you handed to the platform administrator: which node, since when and which alerts point to it.',
      ),
    ],
    goals: [
      goal({
        id: 'journal',
        text: bi('В журнале дежурства записаны три причины и передача узла администратору платформы', 'The shift log names the three causes and the hand-over of the node to the platform administrator'),
        hint: bi('Назовите узел, HelmRelease и пространства имён, которые вы указали как места причин, и скажите, что передали администратору платформы и что чините сами.', 'Name the node, the HelmRelease and the namespaces you named as the places of the causes, and say what you handed to the platform administrator and what you fix yourself.'),
        // The entry tells what was done, so it counts once the model shows that work (p35 Рафаэль: it passed with nothing done).
        check: (f) => actionsRight(f.s) && journalMissing(f.s.journal).length === 0,
        why: (f) => {
          const m = journalMissing(f.s.journal);
          if (f.s.journal.trim() && !m.length && !actionsRight(f.s)) return bi('Запись рассказывает о работе, которой в модели ещё нет: сначала разложите оповещения по причинам и назначьте каждому действие.', 'The entry tells of work the model does not show yet: first sort the alerts into causes and give each alert its action.');
          return f.s.journal.trim() && m.length ? bi('В записи не хватает: ' + m.map((x) => x.ru).join('; ') + '.', 'The entry is missing: ' + m.map((x) => x.en).join('; ') + '.') : undefined;
        },
      }),
    ],
  },
];

// Names for screen readers and keyboard users (accessibility review C2, 30.12.2026, ДОС-9/1).
const A11Y = {
  bgSet: bi('Фон: отложить оповещения {rule} ({sev}, {state})', 'Background: set the {rule} alerts aside ({sev}, {state})'),
  bgUndo: bi('Вернуть оповещения {rule} ({sev}, {state}) в разбор', 'Restore the {rule} alerts ({sev}, {state}) to the triage'),
  more: bi('Подробности оповещения {at} {rule}', 'Details of the alert {at} {rule}'),
  less: bi('Скрыть подробности оповещения {at} {rule}', 'Hide the details of the alert {at} {rule}'),
};
const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (m, k: string) => v[k] ?? m);

const U = {
  clock: bi('Alerta платформы, тенант tenant-root', 'The platform’s Alerta, tenant tenant-root'),
  firing: bi('Горит', 'Firing'),
  bgShort: bi('отложено как фон', 'set aside as background'),
  newShort: bi('новых', 'new'),
  nodes: bi('Узлы платформы', 'Platform nodes'),
  nodeCols: [bi('Узел', 'Node'), bi('Адрес', 'Address'), bi('Под node-exporter', 'node-exporter pod'), bi('Роли', 'Roles')],
  before: bi('До шторма', 'Before the storm'),
  beforeNote: bi('Строки сгруппированы по правилу, важности и состоянию.', 'The lines are grouped by rule, severity and state.'),
  bgBtn: bi('Фон', 'Background'),
  bgUndo: bi('Вернуть', 'Restore'),
  fresh: bi('Новые оповещения', 'New alerts'),
  byTime: bi('По времени', 'By time'),
  byRule: bi('По правилу', 'By rule'),
  cause: bi('Причина', 'Cause'),
  action: bi('Действие', 'Action'),
  none: bi('—', '—'),
  actions: { fix: bi('Починить самому', 'Fix it yourself'), escalate: bi('Передать администратору платформы', 'Hand to the platform administrator'), consequence: bi('Закрыть как следствие', 'Close as a consequence') } as Record<Action, Bi>,
  selected: bi('Выбрано', 'Selected'),
  toGroup: bi('В причину', 'To cause'),
  setAction: bi('Действие', 'Action'),
  apply: bi('Применить', 'Apply'),
  clearSel: bi('Снять выбор', 'Clear selection'),
  groups: bi('Причины', 'Causes'),
  where: bi('Где причина', 'Where the cause lies'),
  shift: bi('Ход смены', 'The shift so far'),
  shiftNote: bi('Действия меняют поток оповещений не сразу: причина уходит, когда её устранили, а следствия гаснут, когда их условия перестают выполняться. Закрытое следствие, причина которого осталась, приходит снова. Ход смены сохраняется, а кнопка «Вернуться к 03:20» начинает смену заново.', 'Actions change the alert stream with a delay: a cause clears once it is fixed, and its consequences resolve once their conditions stop being true. A closed consequence whose cause is still there fires again. The shift is saved, and “Back to 03:20” starts it over.'),
  wait: bi('Подождать 5 минут', 'Wait 5 minutes'),
  restart: bi('Вернуться к 03:20', 'Back to 03:20'),
  quiet: bi('Пока ничего не изменилось: назначьте действия корням причин и подождите.', 'Nothing has changed yet: give the root alerts their actions and wait.'),
  st: { firing: bi('горит', 'firing'), closed: bi('закрыто', 'closed'), reopened: bi('пришло снова', 'came again'), resolved: bi('погасло', 'resolved') },
  newFiring: bi('новых горит', 'new firing'),
  sample: bi('Образец записи для сравнения', 'A sample entry to compare with'),
  journal: bi('Журнал дежурства', 'Shift log'),
  journalPh: bi('03:20 UTC. За девять минут пришло двадцать два оповещения…', '03:20 UTC. Twenty-two alerts arrived in nine minutes…'),
  rule: bi('Правило', 'Rule'),
  labels: bi('Метки', 'Labels'),
  forLabel: bi('Срабатывает через', 'Fires after'),
  tip: bi('Подсказка дежурного', 'On-call tip'),
};

const sevClass = (s: string) => `csim-sev csim-sev-${s}`;
const short = (a: StormAlert) => {
  const l = a.labels;
  return l.ip ? `ip=${l.ip} db=${l.db}` : l.exported_namespace ? `${l.exported_namespace}/${l.name}` : l.pod ? `${l.namespace}/${l.pod}` : l.statefulset ? `${l.namespace}/${l.statefulset}` : l.job && l.service ? `${l.namespace}/${l.job}` : l.job ? l.job : l.device ? `${l.namespace}/${l.pod} ${l.device}` : l.namespace ?? l.db ?? '';
};

/** The stage of the lab: the alert list as the model, saved in the browser. */
export function stormStage(onComplete: () => void, ids: string[]): Stage<StormFacts> {
  const saved = load<StormState>(ALERT_STORM_ID);
  const s: StormState = { ...emptyStorm(), ...(saved?.state ?? {}) };
  const restored = new Map<string, number>(saved?.done ?? []);
  const t0 = Date.now();
  let root: HTMLElement | null = null;
  let view: 'time' | 'rule' = 'time';
  // The control that gets the focus after the next redraw, when the one pressed disappears (the bulk bar hides).
  let focusNext: string | null = null;
  // The control the learner last pressed or changed: a tapped button gets no focus in Safari on a phone.
  let touched: string | null = null;
  const selected = new Set<string>();
  const open = new Set<string>();
  const status = h('p.small.csim-status', { role: 'status', 'aria-live': 'polite' });
  let lastDone = new Map<string, number>();
  let completed = false;
  const persist = () => save(ALERT_STORM_ID, s, lastDone);
  // Once the entry is accepted, a sample appears under it without redrawing the field the learner types in (СХЕ-6/2).
  let sampleSlot: HTMLElement | null = null;
  const showSample = () => {
    if (!sampleSlot || sampleSlot.childElementCount || !lastDone.has('journal')) return;
    sampleSlot.append(h('details.csim-sample', {}, h('summary', {}, t(U.sample)), h('p.small', {}, t(JOURNAL_SAMPLE))));
  };

  const setAction = (id: string, act: Action | '') => {
    if (!act) delete s.action[id];
    else {
      if (Object.keys(s.group).length === 0) s.actedUngrouped++;
      s.action[id] = act;
    }
    // The action enters the model at the current minute: a root handled starts its clearing, a closed consequence its reopening.
    const now = s.minute ?? 0;
    s.closedAt = { ...(s.closedAt ?? {}) };
    if (act === 'consequence') s.closedAt[id] = now; else delete s.closedAt[id];
    s.handled = { ...(s.handled ?? {}) };
    for (const c of CAUSES) { if (!rootHandled(s, c)) delete s.handled[c]; else if (s.handled[c] === undefined) s.handled[c] = now; }
  };

  const draw = () => {
    if (!root) return;
    // The control in focus is found again after the redraw by its key, so a keyboard learner keeps the place (СХЕ-7/2).
    const keep = focusNext ?? (document.activeElement as HTMLElement | null)?.closest?.('[data-k]')?.getAttribute('data-k') ?? touched;
    focusNext = null;
    touched = null;
    // The redraw empties the model for a moment, and every scrolled box around it would jump to the top: on a
    // phone the page went back to the goals after each «Фон» and each choice of a cause (p33 Аушра). The scroll
    // positions are kept, and the control the learner pressed stays where it was on the screen.
    const scrolled: [Element, number][] = [];
    for (let p: Element | null = root; p; p = p.parentElement) if (p.scrollTop) scrolled.push([p, p.scrollTop]);
    const page = document.scrollingElement;
    if (page && page.scrollTop && !scrolled.some(([e]) => e === page)) scrolled.push([page, page.scrollTop]);
    const anchorAt = keep ? root.querySelector(`[data-k="${CSS.escape(keep)}"]`)?.getBoundingClientRect().top : undefined;
    root.style.minHeight = `${root.offsetHeight}px`;
    clear(root);
    const bgCount = BACKGROUND.filter((b) => s.bg.includes(bgKey(b))).reduce((n, b) => n + b.count, 0);
    const bgAll = BACKGROUND.reduce((n, b) => n + b.count, 0);
    const live = STORM.filter((a) => ['firing', 'reopened'].includes(alertStatus(s, a).st)).length;
    root.append(h('div.csim-top', {}, h('b', {}, `${t(U.clock)} · ${clockAt(s.minute ?? 0)} UTC`), h('span.small', {}, `${t(U.firing)}: ${bgAll + live} · ${t(U.bgShort)}: ${bgCount} · ${t(U.newFiring)}: ${live} / ${STORM.length}`)), status);
    if (s.actedUngrouped >= 4 && Object.keys(s.group).length === 0)
      root.append(h('p.csim-tip', { role: 'note' }, h('b', {}, `${t(U.tip)}. `), t(bi('Тринадцать из этих двадцати двух оповещений связаны с одним узлом. Разберите сначала, сколько за ними причин, а потом назначайте действия.', 'Thirteen of these twenty-two alerts are tied to one node. First work out how many causes lie behind them, and only then assign actions.'))));

    // Nodes.
    root.append(h('details.csim-box', { open: true }, h('summary', {}, t(U.nodes)),
      scrollTable(h('table.csim-table', {}, h('thead', {}, h('tr', {}, ...U.nodeCols.map((c) => h('th', {}, t(c))))),
        h('tbody', {}, ...NODES.map((n) => h('tr', {}, h('td', {}, n.name), h('td', {}, n.ip), h('td', {}, n.exporter), h('td', {}, n.roles))))))));

    // Background.
    const bgRows = BACKGROUND.map((b) => {
      const k = bgKey(b);
      const on = s.bg.includes(k);
      const btn = h('button.btn.small', { type: 'button', 'data-k': `bg-${k}`, 'aria-pressed': String(on), 'aria-label': fill(t(on ? A11Y.bgUndo : A11Y.bgSet), { rule: b.rule, sev: b.severity, state: b.state }) }, t(on ? U.bgUndo : U.bgBtn)) as HTMLButtonElement;
      btn.addEventListener('click', () => { s.bg = on ? s.bg.filter((x) => x !== k) : [...s.bg, k]; persist(); draw(); });
      return h('tr', { 'data-bg': on ? '1' : undefined }, h('td.csim-num', {}, String(b.count)), h('td', {}, b.rule), h('td', {}, h('span', { class: sevClass(b.severity) }, b.severity)), h('td', {}, b.state), h('td', {}, btn));
    });
    // The list folds once the background is set aside, but not under the learner's focus (ДОС-1/1).
    root.append(h('details.csim-box', { open: !!keep?.startsWith('bg-') || !MUST_BE_BACKGROUND.every((k) => s.bg.includes(k)) }, h('summary', {}, `${t(U.before)} (${BACKGROUND.reduce((n, b) => n + b.count, 0)})`), h('p.small.muted', {}, t(U.beforeNote)), h('div.csim-bgwrap', {}, h('table.csim-table.csim-bg', {}, h('tbody', {}, ...bgRows)))));

    // New alerts.
    const viewBtn = (v: 'time' | 'rule', label: Bi) => {
      const b = h('button.btn.small', { type: 'button', 'data-k': `view-${v}`, 'aria-pressed': String(view === v) }, t(label)) as HTMLButtonElement;
      b.addEventListener('click', () => { view = v; draw(); });
      return b;
    };
    const list = h('div.csim-list');
    const order = view === 'time' ? STORM : [...STORM].sort((a, b) => a.rule.localeCompare(b.rule) || a.at.localeCompare(b.at));
    let lastRule = '';
    for (const a of order) {
      if (view === 'rule' && a.rule !== lastRule) { lastRule = a.rule; list.append(h('p.csim-rulehead', {}, `${a.rule} · ${STORM.filter((x) => x.rule === a.rule).length}`)); }
      list.append(alertRow(a));
    }
    const bulk = bulkBar();
    root.append(h('section.csim-box', { 'aria-label': t(U.fresh) }, h('h3', {}, `${t(U.fresh)} (${STORM.length})`), h('div.csim-views', {}, viewBtn('time', U.byTime), viewBtn('rule', U.byRule)), list, bulk));

    // Groups.
    const groups = h('section.csim-box', { 'aria-label': t(U.groups) }, h('h3', {}, t(U.groups)));
    for (const g of [1, 2, 3]) {
      const n = STORM.filter((a) => s.group[a.id] === g).length;
      const sel = h('select', { 'aria-label': `${t(U.where)} ${g}`, 'data-k': `place-${g}` }, h('option', { value: '' }, t(U.none)), ...PLACES.map((p) => h('option', { value: p, selected: s.place[String(g)] === p ? true : undefined }, placeLabel(p)))) as HTMLSelectElement;
      sel.addEventListener('change', () => { if (sel.value) s.place[String(g)] = sel.value; else delete s.place[String(g)]; persist(); });
      groups.append(h('div.csim-group', {}, h('b', {}, `${t(U.cause)} ${g}`), h('span.small', {}, ` · ${t(bi(alertsRu(n), `${n} alert${n === 1 ? '' : 's'}`))}`), h('label.small', {}, `${t(U.where)}: `, sel)));
    }
    root.append(groups);

    // The shift: the model's clock and what the actions did to the stream.
    const wait = h('button.btn.small.primary', { type: 'button', 'data-k': 'wait', disabled: (s.minute ?? 0) >= 60 ? true : undefined }, t(U.wait)) as HTMLButtonElement;
    wait.addEventListener('click', () => { s.minute = Math.min(60, (s.minute ?? 0) + 5); persist(); draw(); });
    const back = h('button.btn.small.ghost', { type: 'button', 'data-k': 'restart', disabled: !s.minute ? true : undefined }, t(U.restart)) as HTMLButtonElement;
    back.addEventListener('click', () => {
      // Back to the start of the shift: the actions stay, and they all count from 03:20 again.
      s.minute = 0;
      s.closedAt = Object.fromEntries(Object.keys(s.closedAt ?? {}).map((k) => [k, 0]));
      s.handled = Object.fromEntries(Object.keys(s.handled ?? {}).map((k) => [k, 0]));
      persist(); draw();
    });
    const events = streamEvents(s);
    root.append(h('section.csim-box.csim-shift', { 'aria-label': t(U.shift) }, h('h3', {}, `${t(U.shift)} · ${clockAt(s.minute ?? 0)} UTC`), h('p.small.muted', {}, t(U.shiftNote)),
      h('div.csim-views', {}, wait, back),
      events.length
        ? h('ul.csim-events', {}, ...events.map((e) => h(`li${e.bad ? '.csim-bad' : ''}`, {}, h('span.csim-time', {}, clockAt(e.at)), ' ', t(e.text).replace(/`/g, ''))))
        : h('p.small', {}, t(U.quiet))));

    // Journal.
    const ta = h('textarea.csim-journal', { rows: 6, placeholder: t(U.journalPh), 'aria-label': t(U.journal) }) as HTMLTextAreaElement;
    ta.value = s.journal;
    ta.addEventListener('input', () => { s.journal = ta.value; persist(); });
    sampleSlot = h('div.csim-sample-slot');
    root.append(h('section.csim-box', {}, h('h3', {}, t(U.journal)), ta, sampleSlot));
    showSample();
    root.style.minHeight = '';
    for (const [el, top] of scrolled) el.scrollTop = top;
    const again = keep ? root.querySelector<HTMLElement>(`[data-k="${CSS.escape(keep)}"]`) : null;
    if (again && anchorAt !== undefined) {
      const shift = again.getBoundingClientRect().top - anchorAt;
      if (Math.abs(shift) > 1) scrollBox(again).scrollBy(0, shift);
    }
    again?.focus({ preventScroll: true });
  };

  function alertRow(a: StormAlert): HTMLElement {
    const r = RULES[a.rule];
    const cb = h('input', { type: 'checkbox', 'data-k': `cb-${a.id}`, 'aria-label': `${a.at} ${a.rule} ${short(a)}`, checked: selected.has(a.id) ? true : undefined }) as HTMLInputElement;
    cb.addEventListener('change', () => { if (cb.checked) selected.add(a.id); else selected.delete(a.id); draw(); });
    const grp = h('select', { 'aria-label': t(U.cause), 'data-k': `grp-${a.id}` }, h('option', { value: '' }, `${t(U.cause)}: ${t(U.none)}`), ...[1, 2, 3].map((g) => h('option', { value: String(g), selected: s.group[a.id] === g ? true : undefined }, `${t(U.cause)} ${g}`))) as HTMLSelectElement;
    grp.addEventListener('change', () => { if (grp.value) s.group[a.id] = Number(grp.value); else delete s.group[a.id]; persist(); draw(); });
    const act = h('select', { 'aria-label': t(U.action), 'data-k': `act-${a.id}` }, h('option', { value: '' }, `${t(U.action)}: ${t(U.none)}`), ...(Object.keys(U.actions) as Action[]).map((k) => h('option', { value: k, selected: s.action[a.id] === k ? true : undefined }, t(U.actions[k])))) as HTMLSelectElement;
    act.addEventListener('change', () => { setAction(a.id, act.value as Action | ''); persist(); draw(); });
    const more = h('button.btn.small.ghost', { type: 'button', 'data-k': `more-${a.id}`, 'aria-expanded': String(open.has(a.id)), 'aria-label': fill(t(open.has(a.id) ? A11Y.less : A11Y.more), { at: a.at, rule: a.rule }) }, open.has(a.id) ? '−' : '+') as HTMLButtonElement;
    more.addEventListener('click', () => { if (open.has(a.id)) open.delete(a.id); else open.add(a.id); draw(); });
    const st = alertStatus(s, a);
    const stText = `${t(U.st[st.st])}${st.st === 'resolved' ? ` ${clockAt(st.at)}` : ''}`;
    const head = h('div.csim-row', { 'data-group': s.group[a.id] ? String(s.group[a.id]) : undefined, 'data-st': st.st },
      // The time belongs to the checkbox's label, so a click on it ticks the row (ДОС-4/2).
      h('label.csim-pick', {}, cb, h('span.csim-time', {}, a.at)), h('span', { class: sevClass(r.severity) }, r.severity), h('b.csim-rule', {}, a.rule), h('span.csim-labels', {}, short(a), h('span.csim-st', {}, ` · ${stText}`)), more, grp, act);
    if (!open.has(a.id)) return head;
    const labels = Object.entries({ alertname: a.rule, severity: r.severity, ...a.labels }).map(([k, v]) => `${k}=${v}`).join(' ');
    return h('div.csim-alert', {}, head, h('div.csim-detail', {},
      h('p', {}, h('b', {}, render(r.summary, a.labels, a.value))),
      h('p', {}, render(r.description, a.labels, a.value)),
      h('p.small', {}, h('code', {}, labels)),
      h('p.small.muted', {}, `${t(U.rule)}: packages/system/monitoring-agents/alerts/${r.source} · ${t(U.forLabel)} ${r.for}`)));
  }

  function bulkBar(): HTMLElement {
    const bar = h('div.csim-bulk', { hidden: selected.size === 0 });
    const g = h('select', { 'aria-label': t(U.toGroup), 'data-k': 'bulk-group' }, h('option', { value: '' }, `${t(U.toGroup)}…`), ...[1, 2, 3].map((n) => h('option', { value: String(n) }, `${t(U.cause)} ${n}`))) as HTMLSelectElement;
    const a = h('select', { 'aria-label': t(U.setAction), 'data-k': 'bulk-action' }, h('option', { value: '' }, `${t(U.setAction)}…`), ...(Object.keys(U.actions) as Action[]).map((k) => h('option', { value: k }, t(U.actions[k])))) as HTMLSelectElement;
    const apply = h('button.btn.small.primary', { type: 'button', 'data-k': 'bulk-apply' }, t(U.apply)) as HTMLButtonElement;
    // The bar hides once nothing is selected: the focus goes to the first row that was selected.
    const firstSelected = () => { const id = STORM.find((x) => selected.has(x.id))?.id; return id ? `cb-${id}` : null; };
    apply.addEventListener('click', () => {
      focusNext = firstSelected();
      for (const id of selected) {
        if (g.value) s.group[id] = Number(g.value);
        if (a.value) setAction(id, a.value as Action);
      }
      selected.clear();
      persist();
      draw();
    });
    const none = h('button.btn.small.ghost', { type: 'button', 'data-k': 'bulk-none' }, t(U.clearSel)) as HTMLButtonElement;
    none.addEventListener('click', () => { focusNext = firstSelected(); selected.clear(); draw(); });
    bar.append(h('b', {}, `${t(U.selected)}: ${selected.size}`), g, a, apply, none);
    return bar;
  }

  return {
    async boot() {},
    mount() {
      root = h('div.csim-stage', { 'aria-label': t(U.clock) });
      // The bulk bar sticks to the bottom of the model: a control that gets the focus under it is
      // scrolled up above the bar, so the learner sees which row is in focus (ДОС-4/1).
      root.addEventListener('focusin', (e) => liftAboveBulk(root, e.target as HTMLElement));
      for (const ev of ['click', 'change']) root.addEventListener(ev, (e) => { touched = (e.target as HTMLElement | null)?.closest?.('[data-k]')?.getAttribute('data-k') ?? touched; }, true);
      return root;
    },
    async attached() { draw(); },
    async facts(done) {
      for (const [k, v] of restored) if (!done.has(k)) done.set(k, v);
      restored.clear();
      lastDone = done;
      persist();
      showSample();
      if (!completed && ids.every((id) => done.has(id))) { completed = true; onComplete(); }
      return { done, now: Date.now() - t0, s: structuredClone(s) };
    },
    clock: () => Date.now() - t0,
    isCommand: () => false,
    type() {},
    announce(goal) { status.textContent = `✓ ${goal}`; },
    dispose() { persist(); root = null; },
  };
}

export const ALERT_STORM: SimLab<StormFacts> = {
  id: ALERT_STORM_ID,
  title: bi('Шторм оповещений', 'An alert storm'),
  intro: bi(
    'Ночью за девять минут на платформе «Веллума» загорелось двадцать два новых оповещения поверх двухсот семидесяти восьми старых. Вы отделяете фон, раскладываете новые оповещения по причинам, назначаете каждому действие и пишете запись в журнал дежурства. Правила и тексты оповещений взяты из Cozystack 1.8.0, а фон — из списка настоящей долго работающей платформы.',
    'One night, within nine minutes, twenty-two new alerts started firing on Vellum’s platform on top of two hundred and seventy-eight old ones. You set the background aside, sort the new alerts by cause, give each an action and write a shift log entry. The rules and alert texts come from Cozystack 1.8.0, and the background comes from the list of a real long-running platform.',
  ),
  parts: STORM_PARTS,
  stage: (onComplete) => stormStage(onComplete, STORM_PARTS.flatMap((p) => p.goals.map((g) => g.id))),
};

/** Scrolls the model so the focused control stands above the sticky bulk bar. */
function liftAboveBulk(root: HTMLElement | null, el: HTMLElement | null): void {
  if (!root || !el) return;
  const bar = root.querySelector<HTMLElement>('.csim-bulk:not([hidden])');
  if (!bar || bar.contains(el)) return;
  const over = el.getBoundingClientRect().bottom - bar.getBoundingClientRect().top + 8;
  if (over <= 0) return;
  // The model scrolls in its own column on a wide screen and with the whole window on a phone.
  for (let p: HTMLElement | null = root; p; p = p.parentElement) {
    const y = getComputedStyle(p).overflowY;
    if ((y === 'auto' || y === 'scroll') && p.scrollHeight > p.clientHeight) { p.scrollTop += over; return; }
  }
  window.scrollBy(0, over);
}
