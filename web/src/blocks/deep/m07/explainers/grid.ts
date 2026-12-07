// deep.can-i-grid — RBAC as a living table. Rows are subjects (user alice,
// group devs, ServiceAccount shop:ci), columns are verb×resource pairs, and a
// namespace switch shows shop or blog. Every cell answers `kubectl auth can-i`:
// red by default, green only where a binding grants the right. Adding a grant
// recolours cells and names the binding that made them green (the reason text
// of the audit log); revoking is the only way to take a permission away. An
// escalation attempt bounces with the recorded message.

import { h } from '../../../../core/dom';
import { bi, t, type Bi } from '../../../../core/i18n';
import { el, rect, text, wrap, type Frame, type Params, type Scene } from '../../explainers/kit';
import { ESCALATION, rbacReason } from './msg';

export type GrantId = 'g1' | 'g2' | 'g3' | 'g4';
type RowId = 'alice' | 'devs' | 'ci';
type ColId = 'get-pods' | 'list-pods' | 'delete-pods' | 'create-deployments' | 'list-configmaps' | 'get-secrets';

export const ROWS: { id: RowId; label: string; subject: string; as: string }[] = [
  { id: 'alice', label: 'User alice', subject: 'User "alice"', as: '--as=alice' },
  { id: 'devs', label: 'Group devs', subject: 'Group "devs"', as: '--as=bob --as-group=devs' },
  { id: 'ci', label: 'SA shop:ci', subject: 'ServiceAccount "ci/shop"', as: '--as=system:serviceaccount:shop:ci' },
];
const COLS: { id: ColId; verb: string; res: string }[] = [
  { id: 'get-pods', verb: 'get', res: 'pods' },
  { id: 'list-pods', verb: 'list', res: 'pods' },
  { id: 'delete-pods', verb: 'delete', res: 'pods' },
  { id: 'create-deployments', verb: 'create', res: 'deployments' },
  { id: 'list-configmaps', verb: 'list', res: 'configmaps' },
  { id: 'get-secrets', verb: 'get', res: 'secrets' },
];

interface Grant {
  id: GrantId;
  binding: { kind: 'RoleBinding' | 'ClusterRoleBinding'; name: string; ns?: string; roleKind: 'Role' | 'ClusterRole'; role: string };
  row: RowId;
  /** The verb×resource pairs the role allows among the columns. */
  allows: ColId[];
  short: Bi;
}
/** The ClusterRole view reads most things in a namespace, but not Secrets. */
const VIEW: ColId[] = ['get-pods', 'list-pods', 'list-configmaps'];
export const GRANTS: Record<GrantId, Grant> = {
  g1: { id: 'g1', binding: { kind: 'RoleBinding', name: 'alice-reads', ns: 'shop', roleKind: 'Role', role: 'pod-reader' }, row: 'alice', allows: ['get-pods', 'list-pods'],
    short: bi('Role pod-reader для alice в shop', 'Role pod-reader for alice in shop') },
  g2: { id: 'g2', binding: { kind: 'RoleBinding', name: 'devs-view', ns: 'blog', roleKind: 'ClusterRole', role: 'view' }, row: 'devs', allows: VIEW,
    short: bi('ClusterRole view для devs в blog', 'ClusterRole view for devs in blog') },
  g3: { id: 'g3', binding: { kind: 'ClusterRoleBinding', name: 'devs-view-all', roleKind: 'ClusterRole', role: 'view' }, row: 'devs', allows: VIEW,
    short: bi('ClusterRole view для devs везде', 'ClusterRole view for devs everywhere') },
  g4: { id: 'g4', binding: { kind: 'RoleBinding', name: 'ci-deployer', ns: 'shop', roleKind: 'Role', role: 'deployer' }, row: 'ci', allows: ['create-deployments'],
    short: bi('Role deployer для shop:ci в shop', 'Role deployer for shop:ci in shop') },
};
const ORDER: GrantId[] = ['g1', 'g2', 'g3', 'g4'];

export const grantsOf = (p: Params): GrantId[] => String(p.grants ?? '').split(',').filter((x): x is GrantId => x in GRANTS);

/** The answer of `kubectl auth can-i`: the reason of the first allowing binding, or null. ClusterRoleBindings are visited first, as in the RBAC authorizer. */
export function canI(grants: GrantId[], ns: string, row: RowId, col: ColId): { reason: string; grant: GrantId } | null {
  const order = [...grants].sort((a, b) => Number(GRANTS[b].binding.kind === 'ClusterRoleBinding') - Number(GRANTS[a].binding.kind === 'ClusterRoleBinding'));
  for (const g of order) {
    const gr = GRANTS[g];
    if (gr.row !== row || !gr.allows.includes(col)) continue;
    if (gr.binding.kind === 'RoleBinding' && gr.binding.ns !== ns) continue;
    return { reason: rbacReason(gr.binding, ROWS.find((r) => r.id === row)!.subject), grant: g };
  }
  return null;
}

interface Cell { col: ColId; yes: boolean; flash: boolean; grant?: GrantId }
export function grid(grants: GrantId[], ns: string, before: GrantId[] = grants): Map<RowId, Cell[]> {
  const out = new Map<RowId, Cell[]>();
  for (const r of ROWS) out.set(r.id, COLS.map((c) => {
    const now = canI(grants, ns, r.id, c.id);
    const was = canI(before, ns, r.id, c.id);
    return { col: c.id, yes: !!now, flash: !!now !== !!was, grant: now?.grant };
  }));
  return out;
}

interface S {
  grants: GrantId[];
  cells: [RowId, Cell[]][];
  /** The reason text of the cell that changed in this frame. */
  reason: string | null;
  added: GrantId | null;
  escalated: boolean;
}

function run(p: Params): Frame<S>[] {
  const ns = String(p.ns);
  const list = grantsOf(p);
  const frames: Frame<S>[] = [];
  const cellsOf = (g: GrantId[], before?: GrantId[]) => [...grid(g, ns, before).entries()];
  frames.push({ id: 'empty', focus: 'ns', caption: bi(
    `Таблица отвечает на вопрос kubectl auth can-i для трёх участников в пространстве имён ${ns}. Пока привязок нет, и все клетки красные: в RBAC разрешено только то, что явно выдано, а всё остальное запрещено.`,
    `The table answers the kubectl auth can-i question for three subjects in the namespace ${ns}. There are no bindings yet, so every cell is red: RBAC allows only what was granted explicitly and denies everything else.`),
  state: { grants: [], cells: cellsOf([]), reason: null, added: null, escalated: false } });
  const applied: GrantId[] = [];
  for (const g of list) {
    const before = [...applied];
    applied.push(g);
    const cells = cellsOf(applied, before);
    const flashed = cells.flatMap(([r, cs]) => cs.filter((c) => c.flash).map((c) => ({ r, c })));
    const first = flashed[0];
    const reason = first ? canI(applied, ns, first.r, first.c.col)!.reason : null;
    frames.push({ id: `add-${g}`, focus: `b-${g}`, caption: captionOf(g, ns, flashed.length > 0, applied), state: { grants: [...applied], cells, reason, added: g, escalated: false } });
  }
  const last = frames[frames.length - 1].state;
  frames.push({ id: 'nodeny', focus: 'reason', caption: bi(
    'Красную клетку нельзя получить запретом, потому что в RBAC нет правил «нельзя», а есть только разрешения. Чтобы отнять право, удаляют привязку, и для этого у каждой выданной привязки есть кнопка «Отозвать». Любую клетку проверяет команда kubectl auth can-i.',
    'You cannot paint a cell red with a denial: RBAC has no “deny” rules, only permissions. To take a permission away, you delete the binding: every granted binding gets a “Revoke” button. kubectl auth can-i checks any cell.'),
  state: { ...last, cells: cellsOf(last.grants), reason: null, added: null } });
  if (p.events === 'escalate') {
    frames.push({ id: 'escalate', focus: 'escalate', caption: bi(
      'alice получила Role role-admin и может создавать Role в shop, но удалять поды ей нельзя. Она пытается создать Role deleter с правом delete на поды. Сервер отказывает, потому что выдать можно только те права, которые есть у вас самих.',
      'alice got the Role role-admin and may create Roles in shop, but she may not delete pods. She tries to create a Role deleter with delete on pods. The server refuses: you may grant only the permissions you hold yourself.'),
    state: { ...frames[frames.length - 1].state, escalated: true },
    stop: { tool: `$ kubectl -n shop create role deleter --verb=delete --resource=pods --as=alice\n${ESCALATION}`,
      note: bi('Это защита от повышения прав: право создавать Role и RoleBinding не превращается в право на всё. Сервер перечисляет правила, которых у alice нет. Обойти проверку можно только особыми глаголами escalate и bind, их выдают администраторам.',
        'This is protection against privilege escalation: the right to create Roles and RoleBindings does not turn into the right to do anything. The server lists the rules alice lacks. Only the special verbs escalate and bind skip the check, and they are given to administrators.') } });
  }
  return frames;
}

function captionOf(g: GrantId, ns: string, changed: boolean, applied: GrantId[]): Bi {
  if (g === 'g1') return changed
    ? bi('Администратор создаёт Role pod-reader с глаголами get, list и watch для подов и выдаёт её alice привязкой RoleBinding alice-reads в shop. Две клетки alice позеленели, а удаление подов осталось красным, потому что роль его не называет.',
      'The administrator creates the Role pod-reader with get, list and watch on pods and grants it to alice with the RoleBinding alice-reads in shop. Two of alice’s cells turn green, and deleting pods stays red: the role does not name it.')
    : bi('Администратор выдаёт alice Role pod-reader привязкой RoleBinding alice-reads в shop. Вы смотрите на blog, и здесь ничего не изменилось: Role и RoleBinding действуют только в своём пространстве имён.',
      'The administrator grants alice the Role pod-reader with the RoleBinding alice-reads in shop. You are looking at blog, and nothing changed here: a Role and a RoleBinding work only in their own namespace.');
  if (g === 'g2') return changed
    ? bi('ClusterRole view содержит готовый набор прав на чтение. RoleBinding devs-view в blog выдаёт его группе devs только здесь: строка devs позеленела для подов и ConfigMap, а Secrets остались красными, потому что view их не включает.',
      'The ClusterRole view is a ready-made set of read permissions. The RoleBinding devs-view in blog grants it to the group devs only here: the devs row turns green for pods and ConfigMaps, and Secrets stay red because view does not include them.')
    : bi(applied.includes('g3')
      ? 'RoleBinding devs-view выдаёт ClusterRole view группе devs в blog. Строка devs в shop не изменилась: эти клетки уже закрасила привязка ClusterRoleBinding, а лишнее разрешение ничего не добавляет.'
      : 'RoleBinding devs-view выдаёт ClusterRole view группе devs в blog. В shop строка devs не изменилась: привязка RoleBinding ограничивает своим пространством имён даже ClusterRole.',
    applied.includes('g3')
      ? 'The RoleBinding devs-view grants the ClusterRole view to the group devs in blog. The devs row in shop did not change: the ClusterRoleBinding already painted these cells, and a second permission adds nothing.'
      : 'The RoleBinding devs-view grants the ClusterRole view to the group devs in blog. In shop the devs row did not change: a RoleBinding limits even a ClusterRole to its own namespace.');
  if (g === 'g3') return changed
    ? bi(`ClusterRoleBinding devs-view-all выдаёт ту же ClusterRole view группе devs во всех пространствах имён сразу, и строка devs в ${ns} позеленела. Клетка Secrets по-прежнему красная, потому что состав прав задаёт роль, а не привязка.`,
      `The ClusterRoleBinding devs-view-all grants the same ClusterRole view to the group devs in every namespace at once, and the devs row in ${ns} turns green. The Secrets cell is still red: the role decides what is granted, not the binding.`)
    : bi(`ClusterRoleBinding devs-view-all выдаёт ClusterRole view группе devs во всех пространствах имён. В ${ns} эти клетки уже были зелёными, но теперь их разрешает ClusterRoleBinding: сервер проверяет её первой.`,
      `The ClusterRoleBinding devs-view-all grants the ClusterRole view to the group devs in every namespace. In ${ns} these cells were already green, but now the ClusterRoleBinding allows them: the server checks it first.`);
  return changed
    ? bi('Role deployer разрешает get, list, create, update и patch для Deployment, а RoleBinding ci-deployer выдаёт её ServiceAccount shop:ci. У ci позеленела только клетка создания Deployment: удалять поды и читать Secrets роль не разрешает.',
      'The Role deployer allows get, list, create, update and patch on Deployments, and the RoleBinding ci-deployer grants it to the ServiceAccount shop:ci. Only ci’s cell for creating Deployments turns green: the role allows neither deleting pods nor reading Secrets.')
    : bi('RoleBinding ci-deployer выдаёт ServiceAccount shop:ci роль deployer в shop. Вы смотрите на blog, и строка ci здесь не изменилась: учётная запись создана в shop, а права в blog ей никто не выдавал.',
      'The RoleBinding ci-deployer grants the ServiceAccount shop:ci the Role deployer in shop. You are looking at blog, and the ci row did not change here: the account belongs to shop, and nobody granted it permissions in blog.');
}

const toggle = (p: Params, g: GrantId): Params => {
  const cur = grantsOf(p);
  return { ...p, grants: (cur.includes(g) ? cur.filter((x) => x !== g) : [...cur, g]).join(',') };
};

const colCard = (c: { id: ColId; verb: string; res: string }) => ({
  title: `${c.verb} ${c.res}`,
  what: c.id === 'get-secrets'
    ? bi('Чтение Secret. Готовые ClusterRole view и edit различаются: view Secrets не читает, потому что в них пароли и токены, а прочитавший Secret получает чужие права.', 'Reading a Secret. The ready-made ClusterRoles view and edit differ here: view does not read Secrets, because they hold passwords and tokens, and whoever reads a Secret gets someone else’s permissions.')
    : bi(`Клетка столбца отвечает, может ли участник выполнить глагол ${c.verb} над ресурсом ${c.res} в выбранном пространстве имён. Зелёная клетка значит «да», красная значит «нет».`, `A cell of this column answers whether the subject may perform the verb ${c.verb} on the resource ${c.res} in the chosen namespace. Green means yes, red means no.`),
  who: bi('Ответ вычисляет kube-apiserver по всем Role, ClusterRole и привязкам кластера.', 'kube-apiserver computes the answer from all Roles, ClusterRoles and bindings of the cluster.'),
  see: `kubectl auth can-i ${c.verb} ${c.res} -n shop --as=alice`,
});

export const gridScene: Scene<S> = {
  id: 'deep.can-i-grid',
  title: bi('Таблица прав, или кто что может в пространстве имён', 'The permissions table: who may do what in a namespace'),
  summary: bi(
    'Каждая строка таблицы отведена одному участнику, и участников три: пользователь alice, группа devs и учётная запись ServiceAccount shop:ci. Столбцы соответствуют действиям над ресурсами. Зелёная клетка значит, что действие разрешено, красная значит запрет. Клетка, изменившаяся на этом шаге, обведена, а под таблицей названа привязка, которая её разрешила. Ниже таблицы лежат действующие привязки.',
    'Rows are subjects: the user alice, the group devs and the ServiceAccount shop:ci. Columns are actions on resources. A green cell means the action is allowed, a red one that it is not. A cell that changed at this step is outlined, and below the table the binding that allowed it is named. The active bindings lie under the table.'),
  legend: [
    { cls: 'sw-ok', text: bi('разрешено: kubectl auth can-i отвечает yes', 'allowed: kubectl auth can-i says yes') },
    { cls: 'sw-err', text: bi('не разрешено: отвечает no', 'not allowed: it says no') },
  ],
  knobs: [
    { id: 'ns', label: bi('Какое пространство имён показать', 'Which namespace to show'), kind: 'choice', default: 'shop', options: [
      { id: 'shop', label: bi('shop', 'shop') }, { id: 'blog', label: bi('blog', 'blog') }] },
    { id: 'grants', label: bi('Привязки', 'Bindings'), kind: 'choice', default: '', hidden: true },
    { id: 'events', label: bi('События', 'Events'), kind: 'choice', default: '', hidden: true },
  ],
  actions: [
    ...ORDER.map((g) => ({ id: `add-${g}`, label: bi(`Выдать: ${GRANTS[g].short.ru}`, `Grant: ${GRANTS[g].short.en}`), apply: (p: Params) => toggle(p, g), when: (p: Params) => !grantsOf(p).includes(g) })),
    ...ORDER.map((g) => ({ id: `del-${g}`, label: bi(`Отозвать: ${GRANTS[g].short.ru}`, `Revoke: ${GRANTS[g].short.en}`), apply: (p: Params) => toggle(p, g), when: (p: Params) => grantsOf(p).includes(g) })),
    { id: 'escalate', label: bi('alice создаёт Role с правом удалять поды', 'alice creates a Role that deletes pods'), apply: (p: Params) => ({ ...p, events: 'escalate' }), when: (p: Params) => p.events !== 'escalate' },
  ],
  asks: [
    {
      id: 'secrets',
      prompt: bi('Привязка ClusterRoleBinding выдаёт ClusterRole view группе devs во всех пространствах имён. Сможет ли участник группы devs прочитать Secret в shop?', 'A ClusterRoleBinding grants the ClusterRole view to the group devs in every namespace. Will a member of devs be able to read a Secret in shop?'),
      options: [
        { id: 'yes', text: bi('Сможет, раз view выдана на весь кластер', 'Yes, since view is granted across the cluster') },
        { id: 'no', text: bi('Не сможет, потому что view не включает Secrets', 'No, because view does not include Secrets') },
      ],
      trigger: (c) => c.kind === 'action' && c.id === 'add-g3',
      resolve: (f) => (canI((f.at(-1)!.state as S).grants, 'shop', 'devs', 'get-secrets') ? 'yes' : 'no'),
      why: bi('Привязка решает, где и кому действует роль, а состав прав задаёт сама роль. В ClusterRole view правил для Secrets нет, поэтому и ClusterRoleBinding их не откроет.', 'The binding decides where and to whom a role applies; the role itself decides what is granted. The ClusterRole view has no rules for Secrets, so a ClusterRoleBinding does not open them either.'),
    },
    {
      id: 'escalate',
      prompt: bi('alice может создавать Role в shop, но удалять поды ей нельзя. Она создаёт Role с правом удалять поды. Что ответит сервер?', 'alice may create Roles in shop, but may not delete pods. She creates a Role that allows deleting pods. What will the server answer?'),
      options: [
        { id: 'ok', text: bi('Создаст Role, ведь права на создание Role у неё есть', 'It creates the Role: she has permission to create Roles') },
        { id: 'no', text: bi('Откажет, потому что такого права у alice нет', 'It refuses, because alice does not hold that right') },
      ],
      trigger: (c) => c.kind === 'action' && c.id === 'escalate',
      resolve: (f) => (f.some((x) => x.stop) ? 'no' : 'ok'),
      why: bi('Сервер не даёт выдать права, которых у вас нет: иначе право создавать Role было бы правом на всё. В ответе он перечисляет недостающие правила.', 'The server does not let you grant permissions you do not hold: otherwise permission to create Roles would be permission to do anything. Its answer lists the missing rules.'),
    },
  ],
  cards: {
    ns: { title: bi('Пространство имён', 'The namespace'), what: bi('Таблица показывает права в одном пространстве имён. Role и RoleBinding действуют только в своём, ClusterRoleBinding действует во всех.', 'The table shows the permissions in one namespace. A Role and a RoleBinding work only in their own; a ClusterRoleBinding works in all of them.'), who: bi('Переключатель над схемой выбирает shop или blog.', 'The switch above the diagram picks shop or blog.'), see: 'kubectl auth can-i --list -n shop --as=alice' },
    'r-alice': { title: 'User alice', what: bi('Пользователь из удостоверения, которое выписало окно паспортного контроля по клиентскому сертификату. Объекта «пользователь» в кластере нет, поэтому привязка называет имя обычной строкой.', 'A user from the identity card the passport desk wrote for a client certificate. There is no “user” object in the cluster: a binding names the user as a string.'), who: bi('Имя задаёт поле CN сертификата.', 'The CN field of the certificate sets the name.'), see: 'kubectl auth can-i --list -n shop --as=alice' },
    'r-devs': { title: 'Group devs', what: bi('Группа из удостоверения. Права группы получает каждый, у кого она записана в удостоверении, например bob из примера урока.', 'A group from the identity card. Everyone whose card lists it gets the group’s permissions, for example bob from the lesson.'), who: bi('Группу задаёт поле O сертификата или поле groups токена OIDC.', 'The O field of a certificate or the groups claim of an OIDC token sets it.'), see: 'kubectl auth can-i list configmaps -n blog --as=bob --as-group=devs' },
    'r-ci': { title: 'ServiceAccount shop:ci', what: bi('Учётная запись программы из пространства имён shop. В привязке она указывается как ServiceAccount, а в удостоверении её имя system:serviceaccount:shop:ci.', 'A program’s account from the namespace shop. A binding names it as a ServiceAccount; on the identity card its name is system:serviceaccount:shop:ci.'), who: bi('Создаётся командой kubectl create serviceaccount.', 'kubectl create serviceaccount creates it.'), see: 'kubectl auth can-i create deployments -n shop --as=system:serviceaccount:shop:ci' },
    ...Object.fromEntries(COLS.map((c) => [`c-${c.id}`, colCard(c)])),
    'b-g1': { title: 'RoleBinding alice-reads → Role pod-reader', what: bi('Role pod-reader в shop перечисляет глаголы get, list и watch для подов. RoleBinding alice-reads в том же пространстве имён выдаёт эту роль пользователю alice.', 'The Role pod-reader in shop lists the verbs get, list and watch on pods. The RoleBinding alice-reads in the same namespace grants this role to the user alice.'), who: bi('Создаёт администратор командами kubectl create role и kubectl create rolebinding.', 'An administrator creates them with kubectl create role and kubectl create rolebinding.'), see: 'kubectl -n shop create rolebinding alice-reads --role=pod-reader --user=alice' },
    'b-g2': { title: 'RoleBinding devs-view → ClusterRole view', what: bi('Привязка в blog, которая ссылается на общую ClusterRole view. Роль описана для всего кластера, но действует только в пространстве имён привязки.', 'A binding in blog that refers to the shared ClusterRole view. The role is defined for the whole cluster but works only in the binding’s namespace.'), who: bi('ClusterRole view входит в кластер с самого начала; привязку создаёт администратор.', 'The ClusterRole view comes with the cluster; an administrator creates the binding.'), see: 'kubectl -n blog create rolebinding devs-view --clusterrole=view --group=devs' },
    'b-g3': { title: 'ClusterRoleBinding devs-view-all → ClusterRole view', what: bi('Привязка уровня кластера: роль действует во всех пространствах имён сразу, включая те, что появятся позже. Такую привязку выдают осторожно.', 'A cluster-level binding: the role works in every namespace at once, including those created later. Such a binding is granted with care.'), who: bi('Создаёт администратор кластера.', 'A cluster administrator creates it.'), see: 'kubectl create clusterrolebinding devs-view-all --clusterrole=view --group=devs' },
    'b-g4': { title: 'RoleBinding ci-deployer → Role deployer', what: bi('Role deployer разрешает читать, создавать и изменять Deployment в shop. Привязка выдаёт её учётной записи ServiceAccount ci, от имени которой работает конвейер выкладки.', 'The Role deployer allows reading, creating and changing Deployments in shop. The binding grants it to the ServiceAccount ci that the delivery pipeline runs as.'), who: bi('Создаёт администратор или владелец пространства имён.', 'An administrator or the namespace owner creates it.'), see: 'kubectl -n shop create rolebinding ci-deployer --role=deployer --serviceaccount=shop:ci' },
    reason: { title: bi('Причина разрешения', 'The reason for an allow'), what: bi('Строка, которой RBAC объясняет своё «да»: какая привязка, какой роли и кому выдала право. Та же строка попадает в журнал аудита в поле authorization.k8s.io/reason.', 'The line in which RBAC explains its “yes”: which binding of which role granted the permission and to whom. The same line goes into the audit log as authorization.k8s.io/reason.'), who: bi('Пишет авторизатор RBAC внутри kube-apiserver.', 'The RBAC authorizer inside kube-apiserver writes it.'), see: 'kubectl auth can-i list pods -n shop --as=alice' },
    escalate: { title: bi('Попытка повысить права', 'An escalation attempt'), what: bi('Создать или изменить Role можно, только если все её правила уже есть у вас самих. Иначе сервер отвечает 403 и перечисляет недостающие правила.', 'You may create or change a Role only if you already hold all its rules yourself. Otherwise the server answers 403 and lists the missing rules.'), who: bi('Проверку делает kube-apiserver при записи Role, ClusterRole и привязок.', 'kube-apiserver checks it when Roles, ClusterRoles and bindings are written.'), see: 'kubectl -n shop create role deleter --verb=delete --resource=pods --as=alice' },
  },
  size: (n) => (n ? { w: 380, h: 640 } : { w: 800, h: 430 }),
  run: (p) => run(p),
  draw(g, f, v) {
    const st = f.state;
    const n = v.narrow;
    const ns = String(v.p.ns);
    const cells = new Map(st.cells);
    if (!n) {
      const x0 = 20, lw = 150, cw = 102, y0 = 18, hh = 46, rh = 50;
      g.append(el('ns', gridScene, '', rect(x0, y0, lw - 6, hh - 6, 'box-ns', 6), text(x0 + 8, y0 + 16, t(bi('пространство имён', 'namespace')), 'dx-small dx-muted'), text(x0 + 8, y0 + 32, ns, 'dx-mono dx-big')));
      COLS.forEach((c, j) => g.append(el(`c-${c.id}`, gridScene, '', rect(x0 + lw + j * cw, y0, cw - 6, hh - 6, 'chip', 4),
        text(x0 + lw + j * cw + (cw - 6) / 2, y0 + 17, c.verb, 'dx-mono dx-small', 0, 'middle'), text(x0 + lw + j * cw + (cw - 6) / 2, y0 + 32, c.res, 'dx-mono dx-small', 0, 'middle'))));
      ROWS.forEach((r, i) => {
        const y = y0 + hh + i * rh;
        g.append(el(`r-${r.id}`, gridScene, '', rect(x0, y, lw - 6, rh - 6, 'box', 4), text(x0 + 8, y + 27, r.label, 'dx-mono dx-small')));
        cells.get(r.id)!.forEach((c, j) => g.append(el(`c-${c.col}`, gridScene, c.flash ? 'dx-pop' : '', rect(x0 + lw + j * cw, y, cw - 6, rh - 6, c.yes ? 'box-ok' : 'box-err', 4),
          ...(c.flash ? [rect(x0 + lw + j * cw - 3, y - 3, cw, rh, 'beam', 6)] : []),
          text(x0 + lw + j * cw + (cw - 6) / 2, y + 27, c.yes ? 'yes' : 'no', `dx-mono dx-small ${c.yes ? 'dx-okt' : 'dx-errt'}`, 0, 'middle'))));
      });
      const by = y0 + hh + 3 * rh + 14;
      g.append(text(x0, by + 10, t(bi('Действующие привязки', 'Active bindings')), 'dx-small dx-muted'));
      st.grants.forEach((gid, i) => {
        const x = x0 + (i % 2) * 385, y = by + 20 + Math.floor(i / 2) * 40;
        const b = GRANTS[gid].binding;
        g.append(el(`b-${gid}`, gridScene, st.added === gid ? 'dx-pop' : '', rect(x, y, 375, 32, 'box-kernel', 4),
          text(x + 8, y + 14, `${b.kind} ${b.name}${b.ns ? ` (${b.ns})` : ''}`, 'dx-mono dx-small'),
          text(x + 8, y + 27, `→ ${b.roleKind} ${b.role} → ${ROWS.find((r) => r.id === GRANTS[gid].row)!.label}`, 'dx-mono dx-small dx-muted')));
      });
      if (!st.grants.length) g.append(text(x0, by + 36, t(bi('пока ни одной', 'none yet')), 'dx-small dx-muted'));
      const ry = by + 110;
      g.append(el('reason', gridScene, '', rect(x0, ry, 760, 30, st.reason ? 'chip-hit' : 'chip', 4),
        text(x0 + 8, ry + 19, st.reason ?? t(bi('Причина разрешения появится, когда привязка закрасит клетку.', 'The reason appears when a binding paints a cell.')), st.reason ? 'dx-mono dx-small' : 'dx-small dx-muted')));
      if (st.escalated) g.append(el('escalate', gridScene, 'dx-shake', rect(x0, ry + 40, 760, 30, 'box-err', 4),
        text(x0 + 8, ry + 59, t(bi('Role deleter (delete pods) от alice: отказ 403, права выдаются только из своих', 'Role deleter (delete pods) from alice: refused with 403, you can grant only what you hold')), 'dx-small')));
      return;
    }
    // Phone: subjects across, actions down.
    const x0 = 8, lw = 104, cw = 88, y0 = 10, hh = 44, rh = 38;
    g.append(el('ns', gridScene, '', rect(x0, y0, lw - 4, hh - 4, 'box-ns', 6), text(x0 + 6, y0 + 15, t(bi('пространство', 'namespace')), 'dx-small dx-muted'), text(x0 + 6, y0 + 31, ns, 'dx-mono dx-big')));
    ROWS.forEach((r, j) => g.append(el(`r-${r.id}`, gridScene, '', rect(x0 + lw + j * cw, y0, cw - 4, hh - 4, 'box', 4),
      text(x0 + lw + j * cw + (cw - 4) / 2, y0 + 16, r.label.split(' ')[0], 'dx-mono dx-small dx-muted', 0, 'middle'),
      text(x0 + lw + j * cw + (cw - 4) / 2, y0 + 31, r.label.split(' ')[1], 'dx-mono dx-small', 0, 'middle'))));
    COLS.forEach((c, i) => {
      const y = y0 + hh + i * rh;
      g.append(el(`c-${c.id}`, gridScene, '', rect(x0, y, lw - 4, rh - 4, 'chip', 4), text(x0 + 6, y + 21, `${c.verb} ${c.res}`, 'dx-mono dx-small')));
      ROWS.forEach((r, j) => {
        const cell = cells.get(r.id)![i];
        g.append(el(`c-${c.id}`, gridScene, cell.flash ? 'dx-pop' : '', rect(x0 + lw + j * cw, y, cw - 4, rh - 4, cell.yes ? 'box-ok' : 'box-err', 4),
          ...(cell.flash ? [rect(x0 + lw + j * cw - 3, y - 3, cw + 2, rh + 2, 'beam', 6)] : []),
          text(x0 + lw + j * cw + (cw - 4) / 2, y + 21, cell.yes ? 'yes' : 'no', `dx-mono dx-small ${cell.yes ? 'dx-okt' : 'dx-errt'}`, 0, 'middle')));
      });
    });
    const by = y0 + hh + COLS.length * rh + 12;
    st.grants.forEach((gid, i) => {
      const y = by + i * 38;
      const b = GRANTS[gid].binding;
      g.append(el(`b-${gid}`, gridScene, st.added === gid ? 'dx-pop' : '', rect(x0, y, 364, 32, 'box-kernel', 4),
        text(x0 + 6, y + 14, `${b.kind} ${b.name}${b.ns ? ` (${b.ns})` : ''}`, 'dx-mono dx-small'),
        text(x0 + 6, y + 27, `→ ${b.roleKind} ${b.role} → ${ROWS.find((r) => r.id === GRANTS[gid].row)!.label}`, 'dx-mono dx-small dx-muted')));
    });
    const ry = by + 4 * 38 + 6;
    const reasonText = st.reason ?? t(bi('Причина разрешения появится, когда привязка закрасит клетку.', 'The reason appears when a binding paints a cell.'));
    const rl = wrap(reasonText, st.reason ? 56 : 62);
    g.append(el('reason', gridScene, '', rect(x0, ry, 364, 12 + rl.length * 14, st.reason ? 'chip-hit' : 'chip', 4),
      text(x0 + 6, ry + 16, reasonText, st.reason ? 'dx-mono dx-small' : 'dx-small dx-muted', st.reason ? 56 : 62)));
    if (st.escalated) g.append(el('escalate', gridScene, 'dx-shake', rect(x0, ry + 60, 364, 44, 'box-err', 4),
      text(x0 + 6, ry + 78, t(bi('Role deleter (delete pods) от alice: отказ 403, права выдаются только из своих', 'Role deleter (delete pods) from alice: refused with 403, you can grant only what you hold')), 'dx-small', 62)));
  },
  below(f, p) {
    const ns = String(p.ns);
    const lines = ROWS.map((r) => `$ kubectl auth can-i list pods -n ${ns} ${r.as}\n${canI(f.state.grants, ns, r.id, 'list-pods') ? 'yes' : 'no'}`);
    return h('div.dx-below', {}, h('pre.dx-term', {}, lines.join('\n')));
  },
  delta(prev, next, c) {
    if (c.kind === 'param' && c.id === 'ns') return bi('Таблица показывает другое пространство имён: привязки те же, но RoleBinding действуют только там, где созданы.', 'The table shows another namespace: the bindings are the same, but RoleBindings work only where they were created.');
    if (c.kind === 'action' && c.id.startsWith('del-')) return bi('Привязку удалили, и клетки, которые она закрашивала, снова красные. Так в RBAC отнимают права: удаляют разрешение, а не добавляют запрет.', 'The binding was deleted, and the cells it painted are red again. This is how RBAC takes permissions away: you delete a permission rather than add a denial.');
    void prev; void next;
    return null;
  },
};
