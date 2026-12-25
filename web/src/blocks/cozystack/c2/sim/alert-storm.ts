// The simulator lab c2.alert-storm «Шторм оповещений» (C2-DESIGN «Модуль 7»):
// the platform's Alerta at night, the background of a long-running platform
// (golden stand-c2-2026-12-24/11) and thirty new alerts behind three causes
// (alert-storm-data.ts). The learner sets the background aside, sorts the new
// alerts into causes and names where each cause lies, gives every alert an
// action (fix it yourself, escalate to the server administrator, close as a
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
}

export type StormFacts = GoalFacts & { s: StormState };

export const emptyStorm = (): StormState => ({ bg: [], group: {}, action: {}, place: {}, journal: '', actedUngrouped: 0 });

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

/** The journal entry names the three causes and the escalation. */
export function journalMissing(text: string): Bi[] {
  const miss: Bi[] = [];
  if (!/srv3|10\.0\.0\.13/i.test(text)) miss.push(bi('узел `srv3` или его адрес', 'the node `srv3` or its address'));
  if (!/keycloak/i.test(text)) miss.push(bi('HelmRelease `keycloak`', 'the HelmRelease `keycloak`'));
  if (!/pilot/i.test(text)) miss.push(bi('пространства имён клиента `pilot`', 'the namespaces of the customer `pilot`'));
  if (!/эскал|администратор|escalat|administrator|admin/i.test(text)) miss.push(bi('передачу причины на узле администратору', 'handing the node’s cause to the administrator'));
  if (text.trim().length < 120) miss.push(bi('связный текст хотя бы из трёх предложений', 'connected text of at least three sentences'));
  return miss;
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
      'Вы назначаете действия оповещениям по одному, сверху вниз. Сначала разложите их по причинам: двадцать одно из тридцати пришло с одного узла, и у них одна причина и одно действие.',
      'You are giving actions to the alerts one by one, from the top. Sort them by cause first: twenty-one of the thirty came from one node, and they share one cause and one action.',
    );
  if (free === STORM.length) return undefined;
  if (free) return bi(`Без причины осталось ${free} из 30 оповещений.`, `${free} of the 30 alerts have no cause yet.`);
  for (const [g, cs] of groupCauses(s)) if (cs.size > 1) return bi(`В причине ${g} смешаны оповещения разных причин: посмотрите на время и на узел, HelmRelease или пространство имён, которые они называют.`, `Cause ${g} mixes alerts of different causes: look at the time and at the node, HelmRelease or namespace they name.`);
  return bi('Оповещения одной причины разнесены по разным группам: соберите их вместе.', 'Alerts of one cause are spread over several groups: bring them together.');
}

function actionsWhy(s: StormState): Bi | undefined {
  const given = STORM.filter((a) => s.action[a.id]);
  if (!given.length) return undefined;
  for (const a of STORM) {
    const act = s.action[a.id];
    if (!act || a.accept.includes(act)) continue;
    if (a.cause === 'node' && act === 'fix') return bi(`${a.rule} (${a.at}) говорит о сети узла. Узел и его сеть принадлежат администратору серверов, а оператор платформы передаёт ему причину эскалацией.`, `${a.rule} (${a.at}) is about a node’s network. The node and its network belong to the server administrator, and the platform operator hands the cause over by escalation.`);
    if (a.cause === 'node' && act === 'escalate') return bi(`${a.rule} (${a.at}) — следствие того же узла. Эскалируют одно оповещение, которое называет узел, а остальные закрывают как следствия.`, `${a.rule} (${a.at}) is a consequence of the same node. One alert that names the node is escalated, and the rest are closed as consequences.`);
    if (a.id === 'a10') return bi('HelmRelease `keycloak` не готов по собственной ошибке, а пакет платформы — работа оператора: его чинят самому, как в модуле 1, а не передают администратору серверов.', 'The HelmRelease `keycloak` is not ready by its own error, and a platform package is the operator’s work: it is fixed by the operator, as in module 1, not handed to the server administrator.');
    if (a.cause === 'package') return bi(`${a.rule} для ${a.labels.name ?? a.labels.pod ?? a.labels.statefulset} ждёт одну и ту же причину. Его закрывают как следствие, когда починен корень цепочки.`, `${a.rule} for ${a.labels.name ?? a.labels.pod ?? a.labels.statefulset} waits for the same cause. It is closed as a consequence once the root of the chain is fixed.`);
    if (a.id === 'a18') return bi('`tenant-vellum-pilot` ждёт, пока удалится вложенное пространство имён: как в эталоне отключения клиента, дочернее уходит первым. Его закрывают как следствие.', '`tenant-vellum-pilot` waits until its child namespace is gone: as in the offboarding golden, the child goes first. It is closed as a consequence.');
    if (a.id === 'a17') return bi('В `tenant-vellum-pilot-dev` остался объект с финализатором, и снять его — работа оператора: условия пространства имён называют, что держит удаление.', 'An object with a finalizer is left in `tenant-vellum-pilot-dev`, and removing it is the operator’s work: the namespace’s conditions name what holds the deletion.');
  }
  const left = STORM.filter((a) => !s.action[a.id]).length;
  if (left) return bi(`Действие не назначено ${left} оповещениям.`, `${left} alerts have no action yet.`);
  return bi('Ни одно оповещение узла не передано администратору.', 'No alert of the node is handed to the administrator.');
}

const goal = (g: WorkshopGoal<StormFacts>) => g;

export const STORM_PARTS: WorkshopPart<StormFacts>[] = [
  {
    id: 'background',
    title: bi('Фон, который горел до шторма', 'The background that was firing before the storm'),
    minutes: '10',
    body: [
      bi(
        'Сейчас 03:20 UTC, вы дежурите по платформе «Веллума», и за последние девять минут Telegram дежурного принёс тридцать оповещений. Раздел «До шторма» справа показывает то, что горело и раньше: это список долго работающей платформы, построчно взятый из эталона. Двести девять предупреждений `HelmReleaseSuspended` и вечно горящий `Watchdog` действий ночью не требуют, но занимают весь экран.',
        'It is 03:20 UTC, you are on call for Vellum’s platform, and in the last nine minutes the on-call Telegram has brought thirty alerts. The «Before the storm» section on the right shows what was firing earlier: the list of a long-running platform, taken line for line from a recording. Two hundred and nine `HelmReleaseSuspended` warnings and the ever-firing `Watchdog` need no action at night, but they fill the whole screen.',
      ),
      bi(
        'Отметьте фоном строки, которые не относятся к ночному шторму. Строки `HelmReleaseNotReady` и `KubeNamespaceStuckTerminating` в разделе «До шторма» тоже старые, а новые оповещения тех же правил стоят в разделе «Новые оповещения» со своим временем.',
        'Mark as background the lines that are not part of the night’s storm. The `HelmReleaseNotReady` and `KubeNamespaceStuckTerminating` lines under «Before the storm» are old as well, while the new alerts of the same rules stand under «New alerts» with their own times.',
      ),
    ],
    goals: [
      goal({
        id: 'bg',
        text: bi('Фон `HelmReleaseSuspended` и `Watchdog` отложен', 'The background of `HelmReleaseSuspended` and `Watchdog` is set aside'),
        hint: bi('Кнопка «Фон» стоит в каждой строке раздела «До шторма». `HelmReleaseSuspended` говорит о приостановленных HelmRelease, почти все из них в тенантах, а `Watchdog` горит всегда и доказывает, что оповещения доходят.', 'Every line under «Before the storm» has a «Background» button. `HelmReleaseSuspended` is about suspended HelmReleases, almost all of them in tenants, and `Watchdog` always fires and proves that alerts get through.'),
        check: (f) => backgroundSet(f.s),
        why: (f) => (f.s.bg.length ? bi('Ещё не отложены: ' + MUST_BE_BACKGROUND.filter((k) => !f.s.bg.includes(k)).map((k) => k.split('/')[0]).join(', ') + '.', 'Not set aside yet: ' + MUST_BE_BACKGROUND.filter((k) => !f.s.bg.includes(k)).map((k) => k.split('/')[0]).join(', ') + '.') : undefined),
      }),
    ],
  },
  {
    id: 'causes',
    title: bi('Три причины за тридцатью оповещениями', 'Three causes behind thirty alerts'),
    minutes: '15',
    body: [
      bi(
        'За тридцатью новыми оповещениями стоят три причины. Разложите оповещения по группам «Причина 1», «Причина 2» и «Причина 3»: отметьте несколько строк и выберите группу внизу списка. Оповещения одной причины выдают общее время начала и общий предмет: адрес узла, пространство имён, имя HelmRelease. Таблица «Узлы платформы» связывает адреса и поды node-exporter с узлами.',
        'Three causes stand behind the thirty new alerts. Sort the alerts into the groups «Cause 1», «Cause 2» and «Cause 3»: tick several rows and pick the group below the list. Alerts of one cause give themselves away by a common start time and a common subject: a node’s address, a namespace, a HelmRelease name. The «Platform nodes» table ties addresses and node-exporter pods to nodes.',
      ),
      bi('Когда группы собраны, назовите для каждой, где лежит причина: узел, HelmRelease или пространство имён.', 'Once the groups are built, name for each where its cause lies: a node, a HelmRelease or a namespace.'),
    ],
    goals: [
      goal({
        id: 'groups',
        text: bi('Тридцать оповещений разложены по трём причинам', 'The thirty alerts are sorted into three causes'),
        hint: bi('Начните с самых ранних строк: `OVNMemberNotConnected` называет адрес узла, а `TargetDown` через десять минут показывает долю целей, которые не отвечают, — одну из шести. Цепочка HelmRelease в `cozy-keycloak` и `cozy-system` и два пространства имён клиента `pilot` — две другие причины.', 'Start with the earliest rows: `OVNMemberNotConnected` names a node’s address, and `TargetDown` ten minutes later shows the share of targets that do not answer, one in six. The HelmRelease chain in `cozy-keycloak` and `cozy-system` and the two namespaces of the customer `pilot` are the other two causes.'),
        check: (f) => groupsRight(f.s),
        why: (f) => groupsWhy(f.s),
      }),
      goal({
        id: 'where',
        text: bi('Для каждой причины названо, где она лежит', 'For each cause, the place where it lies is named'),
        hint: bi('Адрес `10.0.0.13` из `OVNMemberNotConnected` найдите в таблице узлов. В цепочке HelmRelease корень тот, чьё сообщение — собственная ошибка, а не ожидание зависимости. Родительское пространство имён ждёт дочернее.', 'Find the address `10.0.0.13` from `OVNMemberNotConnected` in the nodes table. In the HelmRelease chain the root is the one whose message is its own error, not a wait for a dependency. The parent namespace waits for its child.'),
        check: (f) => placesRight(f.s),
        why: (f) => {
          if (!groupsRight(f.s)) return undefined;
          for (const c of CAUSES) {
            const g = groupOf(f.s, c)!;
            const p = f.s.place[String(g)];
            if (p && p !== CAUSE_PLACE[c]) return bi(`Для причины ${g} выбрано «${placeLabel(p)}», но оповещения этой группы указывают на другое место.`, `For cause ${g} you chose «${placeLabel(p)}», but the alerts of this group point to another place.`);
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
        'У каждого оповещения одно из трёх действий. «Починить самому» — для причины на уровне платформы: пакета, HelmRelease, объекта в пространстве имён. «Эскалировать» — для причины ниже платформы, в узле или его сети, которые принадлежат администратору серверов. «Закрыть как следствие» — для оповещения, которое пропадёт само, когда устранят причину.',
        'Every alert gets one of three actions. «Fix it yourself» is for a cause at the platform level: a package, a HelmRelease, an object in a namespace. «Escalate» is for a cause below the platform, in a node or its network, which belong to the server administrator. «Close as a consequence» is for an alert that goes away by itself once the cause is removed.',
      ),
    ],
    goals: [
      goal({
        id: 'actions',
        text: bi('Каждому оповещению назначено верное действие', 'Every alert has the right action'),
        hint: bi('В каждой причине одно-два оповещения называют саму причину и получают «Починить самому» или «Эскалировать», а остальные закрываются как следствия. Выберите несколько строк и задайте действие сразу всем.', 'In each cause one or two alerts name the cause itself and get «Fix it yourself» or «Escalate», and the rest are closed as consequences. Tick several rows and set the action for all of them at once.'),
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
        'Утренняя смена и администратор серверов прочитают вашу запись, а не тридцать оповещений. Напишите связным текстом, какие три причины вы нашли, что сделали с каждой и что передали администратору: какой узел, с какого времени и какие оповещения на это указывают.',
        'The morning shift and the server administrator will read your entry, not thirty alerts. Write in connected prose which three causes you found, what you did with each and what you handed to the administrator: which node, since when and which alerts point to it.',
      ),
    ],
    goals: [
      goal({
        id: 'journal',
        text: bi('В журнале дежурства записаны три причины и эскалация', 'The shift log names the three causes and the escalation'),
        hint: bi('Назовите узел, HelmRelease и пространства имён, которые вы указали как места причин, и скажите, что передали администратору и что чините сами.', 'Name the node, the HelmRelease and the namespaces you gave as the places of the causes, and say what you handed to the administrator and what you fix yourself.'),
        check: (f) => journalMissing(f.s.journal).length === 0,
        why: (f) => {
          const m = journalMissing(f.s.journal);
          return f.s.journal.trim() && m.length ? bi('В записи не хватает: ' + m.map((x) => x.ru).join('; ') + '.', 'The entry is missing: ' + m.map((x) => x.en).join('; ') + '.') : undefined;
        },
      }),
    ],
  },
];

const U = {
  clock: bi('Alerta платформы, тенант tenant-root · 03:20 UTC', 'The platform’s Alerta, tenant tenant-root · 03:20 UTC'),
  firing: bi('Горит', 'Firing'),
  bgShort: bi('отложено как фон', 'set aside as background'),
  newShort: bi('новых', 'new'),
  nodes: bi('Узлы платформы', 'Platform nodes'),
  nodeCols: [bi('Узел', 'Node'), bi('Адрес', 'Address'), bi('Под node-exporter', 'node-exporter pod'), bi('Роли', 'Roles')],
  before: bi('До шторма', 'Before the storm'),
  beforeNote: bi('Сгруппировано по правилу, важности и состоянию, как в эталоне 11.', 'Grouped by rule, severity and state, as in golden 11.'),
  bgBtn: bi('Фон', 'Background'),
  bgUndo: bi('Вернуть', 'Restore'),
  fresh: bi('Новые оповещения', 'New alerts'),
  byTime: bi('По времени', 'By time'),
  byRule: bi('По правилу', 'By rule'),
  cause: bi('Причина', 'Cause'),
  action: bi('Действие', 'Action'),
  none: bi('—', '—'),
  actions: { fix: bi('Починить самому', 'Fix it yourself'), escalate: bi('Эскалировать', 'Escalate'), consequence: bi('Закрыть как следствие', 'Close as a consequence') } as Record<Action, Bi>,
  selected: bi('Выбрано', 'Selected'),
  toGroup: bi('В причину', 'To cause'),
  setAction: bi('Действие', 'Action'),
  apply: bi('Применить', 'Apply'),
  clearSel: bi('Снять выбор', 'Clear selection'),
  groups: bi('Причины', 'Causes'),
  where: bi('Где причина', 'Where the cause lies'),
  alertsIn: bi('оповещений', 'alerts'),
  journal: bi('Журнал дежурства', 'Shift log'),
  journalPh: bi('03:20 UTC. За девять минут пришло тридцать оповещений…', '03:20 UTC. Thirty alerts arrived in nine minutes…'),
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
  const selected = new Set<string>();
  const open = new Set<string>();
  const status = h('p.small.csim-status', { role: 'status', 'aria-live': 'polite' });
  let lastDone = new Map<string, number>();
  let completed = false;
  const persist = () => save(ALERT_STORM_ID, s, lastDone);

  const setAction = (id: string, act: Action | '') => {
    if (!act) delete s.action[id];
    else {
      if (Object.keys(s.group).length === 0) s.actedUngrouped++;
      s.action[id] = act;
    }
  };

  const draw = () => {
    if (!root) return;
    const keepScroll = root.scrollTop;
    clear(root);
    const bgCount = BACKGROUND.filter((b) => s.bg.includes(bgKey(b))).reduce((n, b) => n + b.count, 0);
    const all = BACKGROUND.reduce((n, b) => n + b.count, 0) + STORM.length;
    root.append(h('div.csim-top', {}, h('b', {}, t(U.clock)), h('span.small', {}, `${t(U.firing)}: ${all} · ${t(U.bgShort)}: ${bgCount} · ${t(U.newShort)}: ${STORM.length}`)), status);
    if (s.actedUngrouped >= 4 && Object.keys(s.group).length === 0)
      root.append(h('p.csim-tip', { role: 'note' }, h('b', {}, `${t(U.tip)}. `), t(bi('Двадцать одно из этих тридцати оповещений — следствия одного узла. Разберите сначала, сколько за ними причин, а потом назначайте действия.', 'Twenty-one of these thirty alerts are consequences of one node. Work out first how many causes stand behind them, and only then give actions.'))));

    // Nodes.
    root.append(h('details.csim-box', { open: true }, h('summary', {}, t(U.nodes)),
      h('table.csim-table', {}, h('thead', {}, h('tr', {}, ...U.nodeCols.map((c) => h('th', {}, t(c))))),
        h('tbody', {}, ...NODES.map((n) => h('tr', {}, h('td', {}, n.name), h('td', {}, n.ip), h('td', {}, n.exporter), h('td', {}, n.roles)))))));

    // Background.
    const bgRows = BACKGROUND.map((b) => {
      const k = bgKey(b);
      const on = s.bg.includes(k);
      const btn = h('button.btn.small', { type: 'button', 'aria-pressed': String(on) }, t(on ? U.bgUndo : U.bgBtn)) as HTMLButtonElement;
      btn.addEventListener('click', () => { s.bg = on ? s.bg.filter((x) => x !== k) : [...s.bg, k]; persist(); draw(); });
      return h('tr', { 'data-bg': on ? '1' : undefined }, h('td.csim-num', {}, String(b.count)), h('td', {}, b.rule), h('td', {}, h('span', { class: sevClass(b.severity) }, b.severity)), h('td', {}, b.state), h('td', {}, btn));
    });
    root.append(h('details.csim-box', { open: !MUST_BE_BACKGROUND.every((k) => s.bg.includes(k)) }, h('summary', {}, `${t(U.before)} (${BACKGROUND.reduce((n, b) => n + b.count, 0)})`), h('p.small.muted', {}, t(U.beforeNote)), h('table.csim-table', {}, h('tbody', {}, ...bgRows))));

    // New alerts.
    const viewBtn = (v: 'time' | 'rule', label: Bi) => {
      const b = h('button.btn.small', { type: 'button', 'aria-pressed': String(view === v) }, t(label)) as HTMLButtonElement;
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
      const sel = h('select', { 'aria-label': `${t(U.where)} ${g}` }, h('option', { value: '' }, t(U.none)), ...PLACES.map((p) => h('option', { value: p, selected: s.place[String(g)] === p ? true : undefined }, placeLabel(p)))) as HTMLSelectElement;
      sel.addEventListener('change', () => { if (sel.value) s.place[String(g)] = sel.value; else delete s.place[String(g)]; persist(); });
      groups.append(h('div.csim-group', {}, h('b', {}, `${t(U.cause)} ${g}`), h('span.small', {}, ` · ${n} ${t(U.alertsIn)}`), h('label.small', {}, `${t(U.where)}: `, sel)));
    }
    root.append(groups);

    // Journal.
    const ta = h('textarea.csim-journal', { rows: 6, placeholder: t(U.journalPh), 'aria-label': t(U.journal) }) as HTMLTextAreaElement;
    ta.value = s.journal;
    ta.addEventListener('input', () => { s.journal = ta.value; persist(); });
    root.append(h('section.csim-box', {}, h('h3', {}, t(U.journal)), ta));
    root.scrollTop = keepScroll;
  };

  function alertRow(a: StormAlert): HTMLElement {
    const r = RULES[a.rule];
    const cb = h('input', { type: 'checkbox', 'aria-label': `${a.at} ${a.rule} ${short(a)}`, checked: selected.has(a.id) ? true : undefined }) as HTMLInputElement;
    cb.addEventListener('change', () => { if (cb.checked) selected.add(a.id); else selected.delete(a.id); draw(); });
    const grp = h('select', { 'aria-label': t(U.cause) }, h('option', { value: '' }, `${t(U.cause)}: ${t(U.none)}`), ...[1, 2, 3].map((g) => h('option', { value: String(g), selected: s.group[a.id] === g ? true : undefined }, `${t(U.cause)} ${g}`))) as HTMLSelectElement;
    grp.addEventListener('change', () => { if (grp.value) s.group[a.id] = Number(grp.value); else delete s.group[a.id]; persist(); draw(); });
    const act = h('select', { 'aria-label': t(U.action) }, h('option', { value: '' }, `${t(U.action)}: ${t(U.none)}`), ...(Object.keys(U.actions) as Action[]).map((k) => h('option', { value: k, selected: s.action[a.id] === k ? true : undefined }, t(U.actions[k])))) as HTMLSelectElement;
    act.addEventListener('change', () => { setAction(a.id, act.value as Action | ''); persist(); draw(); });
    const more = h('button.btn.small.ghost', { type: 'button', 'aria-expanded': String(open.has(a.id)) }, open.has(a.id) ? '−' : '+') as HTMLButtonElement;
    more.addEventListener('click', () => { if (open.has(a.id)) open.delete(a.id); else open.add(a.id); draw(); });
    const head = h('div.csim-row', { 'data-group': s.group[a.id] ? String(s.group[a.id]) : undefined },
      cb, h('span.csim-time', {}, a.at), h('span', { class: sevClass(r.severity) }, r.severity), h('b.csim-rule', {}, a.rule), h('span.csim-labels', {}, short(a)), more, grp, act);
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
    const g = h('select', { 'aria-label': t(U.toGroup) }, h('option', { value: '' }, `${t(U.toGroup)}…`), ...[1, 2, 3].map((n) => h('option', { value: String(n) }, `${t(U.cause)} ${n}`))) as HTMLSelectElement;
    const a = h('select', { 'aria-label': t(U.setAction) }, h('option', { value: '' }, `${t(U.setAction)}…`), ...(Object.keys(U.actions) as Action[]).map((k) => h('option', { value: k }, t(U.actions[k])))) as HTMLSelectElement;
    const apply = h('button.btn.small.primary', { type: 'button' }, t(U.apply)) as HTMLButtonElement;
    apply.addEventListener('click', () => {
      for (const id of selected) {
        if (g.value) s.group[id] = Number(g.value);
        if (a.value) setAction(id, a.value as Action);
      }
      selected.clear();
      persist();
      draw();
    });
    const none = h('button.btn.small.ghost', { type: 'button' }, t(U.clearSel)) as HTMLButtonElement;
    none.addEventListener('click', () => { selected.clear(); draw(); });
    bar.append(h('b', {}, `${t(U.selected)}: ${selected.size}`), g, a, apply, none);
    return bar;
  }

  return {
    async boot() {},
    mount() {
      root = h('div.csim-stage', { 'aria-label': t(U.clock) });
      return root;
    },
    async attached() { draw(); },
    async facts(done) {
      for (const [k, v] of restored) if (!done.has(k)) done.set(k, v);
      restored.clear();
      lastDone = done;
      persist();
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
    'Ночью за девять минут на платформе «Веллума» загорелось тридцать новых оповещений поверх двухсот семидесяти восьми старых. Вы отделяете фон, раскладываете новые оповещения по причинам, назначаете каждому действие и пишете запись в журнал дежурства. Правила и тексты оповещений взяты из Cozystack 1.8.0, а фон — из списка настоящей долго работающей платформы.',
    'One night, within nine minutes, thirty new alerts started firing on Vellum’s platform on top of two hundred and seventy-eight old ones. You set the background aside, sort the new alerts by cause, give each an action and write a shift log entry. The rules and alert texts come from Cozystack 1.8.0, and the background comes from the list of a real long-running platform.',
  ),
  note: bi('Это модель Alerta, а не работающий мониторинг, поэтому лабораторная идёт и на телефоне. Ваша раскладка сохраняется в браузере, и после перезагрузки вы продолжите с того же места.', 'This is a model of Alerta, not running monitoring, so the lab works on a phone as well. Your sorting is saved in the browser, and after a reload you continue where you stopped.'),
  parts: STORM_PARTS,
  stage: (onComplete) => stormStage(onComplete, STORM_PARTS.flatMap((p) => p.goals.map((g) => g.id))),
};
