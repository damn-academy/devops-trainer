// cozy.x.c2-tree-rights — «Права по дереву». Vellum's tenant tree (tenant-root
// → vellum → orders, analytics, nordline → dev) down which the colour of one
// Keycloak group flows. The learner picks a group, an action and a tenant;
// the model places the group at its own tenant, lets its colour run down to
// the descendants, and answers «may this group do this here» the way the API
// server does: a group holds where a RoleBinding lists it (its tenant and every
// descendant, at its level), and the level then decides the action.
//
// Facts: the RoleBinding subjects of cozy-lib/templates/_rbac.tpl:83–95 (the
// tenant's group and the groups of every ancestor at the same level and above,
// plus their service accounts), the four RoleBindings of tenant/templates/tenant.yaml:38–86,
// the ClusterRoles of cozystack-basics/templates/clusterroles.yaml:76–354. The
// matrix is that of stand-c2-2026-12-24/02 and transcripts/09-access-levels.txt:
// every level reads applications; admin and super-admin order and delete them;
// only super-admin creates tenants; the VM console opens from use upwards
// (a SubjectAccessReview with subresource console); no level reads Secrets or
// pod logs. Up the tree and sideways everything is «no» (02: acme's super-admin
// in tenant-c2rec and tenant-c2rec-orders).

import { h } from '../../../../../core/dom';
import { bi, t, type Bi } from '../../../../../core/i18n';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../../../deep/explainers/kit';

export type Level = 'view' | 'use' | 'admin' | 'super-admin';
export type TenantId = 'vellum' | 'orders' | 'analytics' | 'nordline' | 'dev';
export type Action = 'get' | 'order' | 'tenant' | 'console' | 'secrets' | 'logs';

export const PARENT: Record<TenantId, TenantId | 'root'> = { vellum: 'root', orders: 'vellum', analytics: 'vellum', nordline: 'vellum', dev: 'nordline' };
export const NS: Record<TenantId, string> = {
  vellum: 'tenant-vellum',
  orders: 'tenant-vellum-orders',
  analytics: 'tenant-vellum-analytics',
  nordline: 'tenant-vellum-nordline',
  dev: 'tenant-vellum-nordline-dev',
};

export const GROUPS: Record<string, { tenant: TenantId; level: Level }> = {
  'vellum-super-admin': { tenant: 'vellum', level: 'super-admin' },
  'nordline-super-admin': { tenant: 'nordline', level: 'super-admin' },
  'nordline-admin': { tenant: 'nordline', level: 'admin' },
  'dev-admin': { tenant: 'dev', level: 'admin' },
  'analytics-use': { tenant: 'analytics', level: 'use' },
  'analytics-view': { tenant: 'analytics', level: 'view' },
};
export const groupName = (id: string) => `${NS[GROUPS[id].tenant]}-${GROUPS[id].level}`;

const RANK: Record<Level, number> = { view: 0, use: 1, admin: 2, 'super-admin': 3 };
/** The lowest level that may do an action; null when no tenant level may (transcripts/09, stand-c2-2026-12-24/02). */
export const NEEDS: Record<Action, Level | null> = { get: 'view', order: 'admin', tenant: 'super-admin', console: 'use', secrets: null, logs: null };

const ACTIONS: Record<Action, { label: Bi; can: string }> = {
  get: { label: bi('смотреть приложения', 'look at applications'), can: 'get postgreses.apps.cozystack.io' },
  order: { label: bi('заказать приложение', 'order an application'), can: 'create postgreses.apps.cozystack.io' },
  tenant: { label: bi('создать дочерний тенант', 'create a child tenant'), can: 'create tenants.apps.cozystack.io' },
  console: { label: bi('открыть консоль машины', 'open a VM console'), can: '' },
  secrets: { label: bi('читать Secret', 'read Secrets'), can: 'get secrets' },
  logs: { label: bi('читать журналы подов', 'read pod logs'), can: 'get pods --subresource=log' },
};

const TNAME: Record<TenantId, Bi> = {
  vellum: bi('`vellum`', '`vellum`'),
  orders: bi('«Заказы»', 'Orders'),
  analytics: bi('«Аналитика»', 'Analytics'),
  nordline: bi('Nordline', 'Nordline'),
  dev: bi('`dev` клиента Nordline', 'Nordline’s `dev`'),
};

/** The tenant itself and its ancestors up to vellum. */
export function ancestors(t0: TenantId): TenantId[] {
  const out: TenantId[] = [t0];
  let p = PARENT[t0];
  while (p !== 'root') { out.push(p); p = PARENT[p]; }
  return out;
}
/** Where a group holds: its tenant and every descendant (the tenant is listed in the RoleBindings of its subtree). */
export const holds = (group: string, where: TenantId) => ancestors(where).includes(GROUPS[group].tenant);
/** The API server's answer. */
export function allowed(group: string, action: Action, where: TenantId): boolean {
  if (!holds(group, where)) return false;
  const need = NEEDS[action];
  return need !== null && RANK[GROUPS[group].level] >= RANK[need];
}

/** The command and its answer, as in stand-c2-2026-12-24/02. */
export function canI(group: string, action: Action, where: TenantId): string {
  const yes = allowed(group, action, where);
  if (action === 'console') {
    return [
      '$ kubectl create -o jsonpath=\'{.status.allowed}\' -f - <<EOF',
      'apiVersion: authorization.k8s.io/v1',
      'kind: SubjectAccessReview',
      'spec:',
      '  user: u@example.org',
      `  groups: [${groupName(group)}, system:authenticated]`,
      `  resourceAttributes: {namespace: ${NS[where]}, verb: get, group: subresources.kubevirt.io, resource: virtualmachineinstances, subresource: console}`,
      'EOF',
      yes ? 'true' : 'false',
    ].join('\n');
  }
  return [`$ kubectl auth can-i ${ACTIONS[action].can} -n ${NS[where]} \\`, `    --as=u@example.org --as-group=${groupName(group)} --as-group=system:authenticated`, yes ? 'yes' : 'no', ...(yes ? [] : ['[exit code 1]'])].join('\n');
}

export interface RightsState {
  group: string;
  /** Tenants the group's colour has reached so far. */
  lit: TenantId[];
  where: TenantId;
  action: Action;
  answer: 'none' | 'yes' | 'no';
}

const ORDER: TenantId[] = ['vellum', 'orders', 'analytics', 'nordline', 'dev'];

/** Counts of tenants below a group, as words for the Russian caption. */
const COUNT_RU: Record<number, string> = { 2: 'два', 3: 'три', 4: 'четыре' };

export function rightsRun(p: Params, broken: Set<string>): Frame<RightsState>[] {
  const wrong = broken.has('contractor-wide');
  const group = wrong ? 'nordline-admin' : String(p.group ?? 'nordline-admin');
  const where = (wrong ? 'nordline' : String(p.where ?? 'dev')) as TenantId;
  const action = (wrong ? 'order' : String(p.action ?? 'order')) as Action;
  const g = GROUPS[group];
  const s: RightsState = { group, lit: [], where, action, answer: 'none' };
  const snap = (): RightsState => JSON.parse(JSON.stringify(s));
  const out: Frame<RightsState>[] = [];
  out.push({ id: 'tree', focus: 'vellum', caption: bi('Дерево «Веллума»: ниже `vellum` стоят команды «Заказы» и «Аналитика» и клиент Nordline, у которого свой тенант `dev`. У каждого тенанта четыре группы Keycloak и четыре RoleBinding, которые связывают группы с ролями.', 'Vellum’s tree: under `vellum` are the Orders and Analytics teams and the customer Nordline, which has a tenant `dev` of its own. Every tenant has four Keycloak groups and four RoleBindings that tie the groups to roles.'), state: snap() });
  s.lit = [g.tenant];
  out.push({
    id: 'group', focus: 'group',
    caption: wrong
      ? bi('Подрядчика добавили в группу `tenant-vellum-nordline-admin`, хотя просили доступ только в `dev`. Группа принадлежит тенанту Nordline, а не его дочернему тенанту `dev`. Пока поломка включена, группу, действие и тенант задаёт она, а чтобы снова выбирать их, выключите поломку.', 'The contractor was put into the group `tenant-vellum-nordline-admin`, though access was asked only for `dev`. The group belongs to Nordline’s tenant, not to its child tenant `dev`. While the break is on, it sets the group, the action and the tenant; turn it off to choose them again.')
      : bi(`Группа \`${groupName(group)}\` принадлежит тенанту ${TNAME[g.tenant].ru} и даёт уровень \`${g.level}\`. RoleBinding этого тенанта перечисляет её, поэтому здесь она действует.`, `The group \`${groupName(group)}\` belongs to the tenant ${TNAME[g.tenant].en} and gives the level \`${g.level}\`. That tenant’s RoleBinding lists it, so it applies here.`),
    state: snap(),
  });
  const below = ORDER.filter((x) => x !== g.tenant && holds(group, x));
  s.lit = ORDER.filter((x) => holds(group, x));
  out.push({
    id: 'flow', focus: g.tenant,
    caption: below.length
      ? (below.length === 1
        ? bi('Цвет группы стекает вниз, в дочерний тенант: RoleBinding потомка перечисляет группы предков того же уровня и выше. Вверх и вбок цвет не идёт.', 'The group’s color runs down into the child tenant: a descendant’s RoleBinding lists the ancestors’ groups of the same level and above. The color goes neither up nor sideways.')
        : bi(`Цвет группы стекает вниз, во все ${COUNT_RU[below.length] ?? below.length} тенанта ниже: RoleBinding каждого потомка перечисляет группы предков того же уровня и выше. Вверх и вбок цвет не идёт.`, `The group’s color runs down into all ${below.length} tenants below: the RoleBinding of every descendant lists the ancestors’ groups of the same level and above. The color goes neither up nor sideways.`))
      : bi('Потомков у этого тенанта нет, поэтому группа действует только в нём самом. У родителя и у соседей RoleBinding её не перечисляют, и цвет туда не идёт.', 'This tenant has no descendants, so the group applies only in it. The RoleBindings of the parent and the siblings do not list it, and the color does not go there.'),
    state: snap(),
    ...(wrong ? { stop: { tool: [`$ kubectl get rolebinding -n ${NS.nordline} cozy:tenant:admin -o jsonpath='{range .subjects[*]}{.name}{"\\n"}{end}' | grep nordline`, 'tenant-vellum-nordline', 'tenant-vellum-nordline-admin', 'tenant-vellum-nordline-super-admin'].join('\n'), note: bi('Группа тенанта действует в нём и во всех его потомках. Подрядчик в группе Nordline получил уровень `admin` во всём тенанте клиента, а не только в `dev`; ему нужна группа `tenant-vellum-nordline-dev-admin`.', 'A tenant’s group applies in it and all its descendants. The contractor in Nordline’s group got the `admin` level in the customer’s whole tenant, not only in `dev`; he needs the group `tenant-vellum-nordline-dev-admin`.') } } : {}),
  });
  out.push({ id: 'ask', focus: where, caption: bi(`Вопрос к API-серверу: может ли человек из этой группы ${ACTIONS[action].label.ru} в тенанте ${TNAME[where].ru}? Терминал под схемой задаст тот же вопрос от имени этой группы.`, `The question to the API server: may a person in this group ${ACTIONS[action].label.en} in the tenant ${TNAME[where].en}? The terminal under the diagram asks the same question on behalf of this group.`), state: snap() });
  const yes = allowed(group, action, where);
  s.answer = yes ? 'yes' : 'no';
  const need = NEEDS[action];
  let why: Bi;
  if (!holds(group, where)) why = bi(`Ответ «нет»: тенант ${TNAME[where].ru} не лежит под тенантом группы, и его RoleBinding эту группу не перечисляют. Уровень здесь ничего не решает.`, `The answer is “no”: the tenant ${TNAME[where].en} is not under the group’s tenant, and its RoleBindings do not list this group. The level decides nothing here.`);
  else if (need === null) why = bi(`Ответ «нет» на любом уровне: роли тенанта не дают права ${ACTIONS[action].label.ru} ни одному уровню, даже \`super-admin\`. Пароли приложений клиент читает через tenantsecrets, а журналы смотрит в мониторинге.`, `The answer is “no” at every level: the tenant roles do not let any level ${ACTIONS[action].label.en}, not even \`super-admin\`. The customer reads application passwords through tenantsecrets and views logs in monitoring.`);
  else if (!yes) why = bi(`Ответ «нет»: группа здесь действует, но с уровнем \`${g.level}\`, а для этого нужен \`${need}\` или выше.`, `The answer is “no”: the group applies here, but with the level \`${g.level}\`, and this needs \`${need}\` or above.`);
  else why = bi(`Ответ «да»: группа действует в этом тенанте с уровнем \`${g.level}\`, а для этого достаточно \`${need}\`.`, `The answer is “yes”: the group applies in this tenant with the level \`${g.level}\`, and \`${need}\` is enough for this.`);
  // The answer's step looks at the tenant asked about, painted green or red: on a phone the frame
  // scrolled to the answer block at the left and hid the painted tenants (v07 Н-10).
  out.push({ id: 'answer', focus: where, caption: why, state: snap(), ...(yes ? {} : { stop: { tool: canI(group, action, where), note: why } }) });
  return out;
}

// ── drawing ──

const POS: Record<TenantId | 'root', [number, number]> = { root: [330, 18], vellum: [330, 100], orders: [40, 200], analytics: [270, 200], nordline: [510, 200], dev: [510, 300] };
const NW = 220, NH = 54;

const levelOf = (s: RightsState, x: TenantId) => (s.lit.includes(x) ? GROUPS[s.group].level : '');

function node(g: SVGGElement, id: TenantId | 'root', s: RightsState, focus: string) {
  const [x, y] = POS[id];
  if (id === 'root') {
    g.append(el('root', scene, '', rect(x, y, NW, 44, 'box', 6), text(x + 10, y + 18, 'tenant-root', 'dx-mono dx-small'), text(x + 10, y + 36, t(bi('администраторы кластера', 'cluster administrators')), 'dx-small dx-muted')));
    return;
  }
  const lit = s.lit.includes(id);
  const target = s.where === id && s.answer !== 'none';
  // The group's colour is the fill of the tenants where it holds; the others stay plain (review round 29.12.2026, СХЕ-2/1:
  // `box-run` had no rule, and the tenants without the group were the coloured ones).
  const cls = target ? (s.answer === 'yes' ? 'box box-ok' : 'box box-err') : lit ? 'box x2-run' : 'box';
  const lvl = levelOf(s, id);
  g.append(el(id, scene, focus === id ? 'dx-pop' : '', rect(x, y, NW, NH, cls, 6), text(x + 10, y + 20, NS[id], 'dx-mono dx-small', NW - 16), text(x + 10, y + 42, lvl ? t(bi(`группа действует: ${lvl}`, `group applies: ${lvl}`)) : t(bi('группа не действует', 'group does not apply')), lvl ? 'dx-small' : 'dx-small dx-muted', NW - 16)));
}

function draw(g: SVGGElement, f: Frame<RightsState>) {
  const s = f.state;
  const c = (id: TenantId | 'root'): [number, number] => [POS[id][0] + NW / 2, POS[id][1]];
  const b = (id: TenantId | 'root', hgt = NH): [number, number] => [POS[id][0] + NW / 2, POS[id][1] + hgt];
  g.append(line(b('root', 44), c('vellum'), 'wire-thin'));
  for (const k of ['orders', 'analytics', 'nordline'] as TenantId[]) g.append(line(b('vellum'), c(k), s.lit.includes('vellum') && s.lit.includes(k) ? 'wire' : 'wire-thin'));
  g.append(line(b('nordline'), c('dev'), s.lit.includes('nordline') && s.lit.includes('dev') ? 'wire' : 'wire-thin'));
  for (const id of ['root', ...ORDER] as (TenantId | 'root')[]) node(g, id, s, f.focus ?? '');
  // The group chip next to its tenant, once placed.
  if (s.lit.length) {
    const own = GROUPS[s.group].tenant;
    const [x, y] = POS[own];
    // The chip stands where nothing else is drawn: right of Nordline, `dev` and `vellum`, under the two teams
    // (it covered the name of the Analytics tenant and the answer, СХЕ-4/1).
    const right = own === 'nordline' || own === 'dev' || own === 'vellum';
    const gx = right ? x + NW + 12 : x;
    const gy = right ? y + 14 : y + NH + 8;
    g.append(el('group', scene, f.focus === 'group' ? 'dx-pop' : '', rect(gx, gy, 240, 26, 'box box-warn', 13), text(gx + 10, gy + 17, groupName(s.group), 'dx-mono dx-small', 226)));
  }
  if (s.answer !== 'none') {
    const ok = s.answer === 'yes';
    g.append(el('answer', scene, f.focus === 'answer' ? 'dx-pop' : '', rect(40, 300, 300, 54, ok ? 'box box-ok' : 'box box-err', 6), text(50, 320, `kubectl auth can-i … ${ok ? 'yes' : 'no'}`, 'dx-mono dx-small'), text(50, 342, t(ACTIONS[s.action].label), ok ? 'dx-small' : 'dx-small dx-errt', 280)));
  }
}

const tenantCard = (id: TenantId, what: Bi, who: Bi) => ({ title: NS[id], what, who, see: `kubectl get rolebindings -n ${NS[id]}` });

export const treeRightsScene: Scene<RightsState> = {
  id: 'cozy.x.c2-tree-rights',
  title: bi('Права по дереву', 'Permissions down the tree'),
  summary: bi(
    'Дерево тенантов «Веллума», по которому стекает цвет одной группы Keycloak. Группа ставится у своего тенанта, её цвет доходит до всех потомков, и в каждом окрашенном тенанте подписан её уровень. Внизу ответ API-сервера на вопрос «может ли человек из этой группы сделать это здесь» и команда, которая задаёт тот же вопрос в терминале.',
    'Vellum’s tenant tree down which the color of one Keycloak group runs. The group is placed at its own tenant, its color reaches all the descendants, and every colored tenant shows its level. At the bottom is the API server’s answer to “may a person in this group do this here” and the command that asks the same question in a terminal.',
  ),
  legend: [
    { cls: 'sw-warn', text: bi('Жёлтая метка: группа Keycloak у своего тенанта', 'Yellow tag: a Keycloak group at its own tenant') },
    { cls: 'sw-x2-run', text: bi('Синий тенант: группа действует здесь с указанным уровнем', 'Blue tenant: the group applies here, at the level shown') },
    { cls: 'sw-x2-plain', text: bi('Белый тенант: группа здесь не действует', 'White tenant: the group does not apply here') },
    { cls: 'sw-ok', text: bi('Зелёный тенант: API-сервер ответил «да»', 'Green tenant: the API server answered “yes”') },
    { cls: 'sw-err', text: bi('Красный тенант: API-сервер ответил «нет»', 'Red tenant: the API server answered “no”') },
  ],
  knobs: [
    { id: 'group', label: bi('Группа Keycloak, в которой состоит человек', 'The Keycloak group the person is in'), kind: 'choice', default: 'nordline-admin', options: Object.keys(GROUPS).map((id) => ({ id, label: bi(groupName(id), groupName(id)) })), group: bi('Кто', 'Who') },
    { id: 'action', label: bi('Что он хочет сделать', 'What they want to do'), kind: 'choice', default: 'order', options: (Object.keys(ACTIONS) as Action[]).map((id) => ({ id, label: ACTIONS[id].label })), group: bi('Что', 'What') },
    { id: 'where', label: bi('В каком тенанте', 'In which tenant'), kind: 'choice', default: 'dev', options: ORDER.map((id) => ({ id, label: bi(NS[id], NS[id]) })), group: bi('Где', 'Where') },
  ],
  breaks: [{ id: 'contractor-wide', label: bi('Подрядчика Nordline добавляют в группу Nordline вместо группы `dev`', 'Nordline’s contractor is put into Nordline’s group instead of the `dev` group') }],
  asks: [
    {
      id: 'up',
      prompt: bi('Суперадминистратор Nordline хочет посмотреть приложения в тенанте `vellum`, своём родителе. Что ответит API-сервер?', 'Nordline’s super-admin wants to look at applications in the tenant `vellum`, its parent. What does the API server answer?'),
      options: [
        { id: 'no', text: bi('«Нет», потому что права идут только вниз по дереву', '“No,” because permissions go only down the tree') },
        { id: 'yes', text: bi('«Да», потому что у `super-admin` самый высокий уровень', '“Yes,” because `super-admin` is the highest level') },
      ],
      trigger: (c, p) => c.kind === 'param' && ((c.id === 'where' && c.value === 'vellum' && p.group === 'nordline-super-admin') || (c.id === 'group' && c.value === 'nordline-super-admin' && p.where === 'vellum')),
      resolve: (frames) => ((frames[frames.length - 1].state as RightsState).answer === 'yes' ? 'yes' : 'no'),
      why: bi('RoleBinding тенанта `vellum` перечисляет группы `vellum` и `tenant-root`, но не группы его дочерних тенантов. На платформе Cozystack 1.8.0 API-сервер отказал суперадминистратору клиента во всех действиях и в тенанте родителя, и в соседнем тенанте.', 'The RoleBindings of the `vellum` tenant list the groups of `vellum` and `tenant-root`, not those of its child tenants. On Cozystack 1.8.0 the API server refused the customer’s super-admin every action both in the parent’s tenant and in the sibling’s.'),
    },
    {
      id: 'console-use',
      prompt: bi('Аналитик из группы `tenant-vellum-analytics-use` хочет открыть консоль машины своей команды. Что ответит API-сервер?', 'An analyst in the group `tenant-vellum-analytics-use` wants to open the console of his team’s VM. What does the API server answer?'),
      options: [
        { id: 'yes', text: bi('«Да», консоль открывается с уровня `use`', '“Yes,” the console opens from the `use` level') },
        { id: 'no', text: bi('«Нет», консоль открывают только администраторы', '“No,” only administrators open the console') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'action' && c.value === 'console' && p.group === 'analytics-use' && p.where === 'analytics',
      resolve: (frames) => ((frames[frames.length - 1].state as RightsState).answer === 'yes' ? 'yes' : 'no'),
      why: bi('Уровень `use` и нужен для того, чтобы пользоваться заказанным, не заказывая нового. SubjectAccessReview с подресурсом `console` для `use` вернул `true`.', 'The `use` level exists for this: using what was ordered without ordering anything new. A SubjectAccessReview with the subresource `console` returned `true` for `use`.'),
    },
  ],
  cards: {
    root: { title: 'tenant-root', what: bi('Это корень дерева: его группы `tenant-root-*` перечислены в RoleBinding каждого тенанта платформы, поэтому администраторы кластера видят всё.', 'The root of the tree. Its groups `tenant-root-*` are listed in the RoleBindings of every tenant of the platform, so cluster administrators see everything.'), who: bi('Корневой тенант создаёт пакет `cozystack-basics` при установке платформы.', 'The package `cozystack-basics` creates it when the platform is installed.'), see: 'kubectl get rolebindings -n tenant-root' },
    vellum: tenantCard('vellum', bi('Это тенант компании «Веллум», и его группы действуют во всех тенантах ниже него: в командах и у клиента Nordline.', 'The tenant of the company Vellum. Its groups apply in every tenant under it: in the teams and at the customer Nordline.'), bi('Этот тенант создал администратор кластера в `tenant-root`, а группы создаёт чарт тенанта.', 'The cluster administrator created it in `tenant-root`, and the tenant chart creates the groups.')),
    orders: tenantCard('orders', bi('Это тенант команды «Заказы». Группы Nordline и «Аналитики» здесь не действуют, потому что это соседний для них тенант.', 'The Orders team’s tenant. The groups of Nordline and Analytics do not apply here, because it is a sibling tenant.'), bi('Этот тенант создал суперадминистратор `vellum`.', 'A super-admin of `vellum` created it.')),
    analytics: tenantCard('analytics', bi('Это тенант команды «Аналитика», в котором руководителю нужен уровень `view`, аналитику `use`, а инженеру `admin`.', 'The Analytics team’s tenant. The lead needs the `view` level, the analyst `use`, the engineer `admin`.'), bi('Этот тенант создал суперадминистратор `vellum`.', 'A super-admin of `vellum` created it.')),
    nordline: tenantCard('nordline', bi('Это тенант клиента Nordline. Группа `tenant-vellum-nordline-admin` действует здесь и в `dev`, поэтому подрядчику, которому нужен только `dev`, её не дают.', 'The tenant of the customer Nordline. The group `tenant-vellum-nordline-admin` applies here and in `dev`, so a contractor who needs only `dev` does not get it.'), bi('Этот тенант создала платформенная команда «Веллума».', 'Vellum’s platform team created it.')),
    dev: tenantCard('dev', bi('Это дочерний тенант Nordline. Его собственные группы действуют только в нём, а группы Nordline и `vellum` действуют здесь тоже.', 'Nordline’s child tenant. Its groups apply only in it, while the groups of Nordline and `vellum` apply here too.'), bi('Этот тенант создал суперадминистратор Nordline, у которого уровень `super-admin`.', 'Nordline’s super-admin, who has the `super-admin` level, created it.')),
    group: { title: bi('Группа Keycloak', 'Keycloak group'), what: bi('Это группа realm `cozy`, в которую добавляют человека. Её имя — пространство имён тенанта и уровень, и в токене она приходит в поле `groups`.', 'A group of the `cozy` realm that a person is put into. Its name is the tenant’s namespace and the level, and in the token it arrives in the `groups` claim.'), who: bi('Группу создаёт чарт тенанта объектом KeycloakRealmGroup, а человека в неё добавляют в Keycloak.', 'The tenant chart creates it as a KeycloakRealmGroup, and a person is put into it in Keycloak.'), see: 'kubectl get keycloakrealmgroups -n tenant-vellum-nordline' },
    answer: { title: bi('Ответ API-сервера', 'The API server’s answer'), what: bi('Здесь показано, что API-сервер ответил бы на этот запрос по настоящему RBAC. Терминал под схемой показывает команду, которая задаёт тот же вопрос.', 'What the API server would answer to this request by the real RBAC. The terminal under the diagram shows the command that asks the same question.'), who: bi('Решает API-сервер по RoleBinding тенанта и ClusterRole уровня.', 'The API server decides by the tenant’s RoleBinding and the level’s ClusterRole.'), see: 'kubectl auth can-i --list -n tenant-vellum-nordline-dev --as=u@example.org --as-group=tenant-vellum-nordline-dev-admin' },
  },
  size: () => ({ w: 1000, h: 370 }),
  scrollOnPhone: true,
  cardUnderStage: true,
  // While the break is on, it sets the group, the action and the tenant, and the controls show its values
  // instead of a choice the model ignores (СХЕ-7/1).
  knobsFor: (f) => ({ group: f.state.group, where: f.state.where, action: f.state.action }),
  run: rightsRun,
  draw: (g, f) => draw(g, f),
  below(f) {
    const s = f.state;
    if (s.answer === 'none') return null;
    return h('div.dx-below', {}, h('h5', {}, t(bi('Тот же вопрос в терминале', 'The same question in a terminal'))), h('pre.dx-term.dx-wrap.x2-cols', {}, canI(s.group, s.action, s.where)));
  },
  jump(c, frames) {
    if (c.kind === 'break') { const i = frames.findIndex((x) => x.stop); return i >= 0 ? i : frames.length - 1; }
    return frames.length - 1;
  },
  done: bi('Выберите другую группу и спросите о соседнем тенанте или о родителе, а в разделе «Сломать» включите поломку, при которой подрядчика добавляют не в ту группу.', 'Pick another group and ask about a sibling tenant or the parent, and under “Break it”, turn on the fault that puts the contractor into the wrong group.'),
  doneFor(frames) {
    const s = frames[frames.length - 1].state;
    if (s.answer === 'no') return { ok: false, text: bi('API-сервер ответил «нет». Посмотрите, где действует группа и какой уровень нужен для этого действия.', 'The API server answered “no”. See where the group applies and which level this action needs.') };
    return null;
  },
  delta(_prev, next) {
    const s = next[next.length - 1].state;
    return s.answer === 'yes'
      ? bi(`Теперь API-сервер отвечает «да»: группа действует в ${NS[s.where]} с нужным уровнем.`, `Now the answer is “yes”: the group applies in ${NS[s.where]} with the level needed.`)
      : bi(`Теперь API-сервер отвечает «нет» для ${NS[s.where]}.`, `Now the answer is “no” for ${NS[s.where]}.`);
  },
};

const scene = treeRightsScene;
