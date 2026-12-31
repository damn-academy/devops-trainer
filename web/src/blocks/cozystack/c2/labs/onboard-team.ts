// Lab c2.onboard-team «Подключить команду „Аналитика“» (module 4, lesson
// cozystack-platform-operator.lab-onboard-team; C2-DESIGN «Модуль 4»). OIDC is
// on, the tenant analytics has its four Keycloak groups, and the realm cozy
// has three new Analytics staff without groups (mira, tomas, kai) and
// Nordline's contractor sam. As the platform administrator the learner puts
// mira into tenant-vellum-analytics-view, tomas into -use and kai into -admin
// by patching their KeycloakRealmUser objects, checks each of them, puts sam
// into tenant-vellum-nordline-dev-admin, and at the end takes tomas out of his
// group.
// - Groups and RoleBindings: golden stand-c2-2026-12-24/02 (four groups per
//   tenant, rights flow down the tree and never up or sideways; the matrix:
//   view no/no, use no/no, admin yes/no for ordering an application and
//   creating a tenant; the VM console is open from use upwards and is asked
//   with a SubjectAccessReview with subresource console, while
//   `kubectl auth can-i` in the resource form says no for every level).
// - Users: golden 09 (KeycloakRealmUser in cozy-keycloak with realmRef
//   ClusterKeycloakRealm keycloakrealm-cozy; patching spec.groups moves a user,
//   and RBAC answers for the new groups).
// Wrong paths: a hand-made RoleBinding in the tenant's namespace (the tenant
// chart owns the subjects of cozy:tenant:* and Helm puts them back; a
// Keycloak group survives any upgrade); the contractor in nordline-admin (he
// gets the admin level in the whole Nordline tenant).

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab, CozyStepFacts, PrepareStep } from '../../../../engine/cozystack-kw/lab-types';
import { kubectlCalls } from '../../labs/cmd';
import { ANALYTICS_NS, NORDLINE, NORDLINE_DEV, TREE_FULL } from './vellum';
import { watch } from './watch';

const ID = 'c2.onboard-team';
const GROUP = (level: string) => `${ANALYTICS_NS}-${level}`;
const STAFF = [
  { user: 'mira', level: 'view', order: 'no', tenant: 'no', console: 'false' },
  { user: 'tomas', level: 'use', order: 'no', tenant: 'no', console: 'true' },
  { user: 'kai', level: 'admin', order: 'yes', tenant: 'no', console: 'true' },
] as const;
const CONTRACTOR_GROUP = `${NORDLINE_DEV}-admin`;

const user = (name: string, email: string) => `apiVersion: v1.edp.epam.com/v1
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
  groups: []
`;

const SAR = `apiVersion: authorization.k8s.io/v1
kind: SubjectAccessReview
spec:
  user: mira
  groups: [tenant-vellum-analytics-view, system:authenticated]
  resourceAttributes:
    namespace: tenant-vellum-analytics
    verb: get
    group: subresources.kubevirt.io
    resource: virtualmachineinstances
    subresource: console
`;

const groupsOf = (c: CozyFacts, name: string) => (c.identities ?? []).find((i) => i.realm === 'cozy' && i.username === name)?.groups;
const only = (c: CozyFacts, name: string, group: string) => { const g = groupsOf(c, name); return !!g && g.length === 1 && g[0] === group; };

/** The learner asked the API server `kubectl auth can-i <verb> <resource>` for this user: as the user, or with --as-group of the user's group. */
const askedCanI = (c: CozyFacts, name: string, group: string, resource: RegExp) => c.typed.some((x) => kubectlCalls(x.line).some((k) => k.verb === 'auth' && k.args[0] === 'can-i' && k.args[1] === 'create' && resource.test(k.args[2] ?? '') && (x.who === `kc:${name}` || x.line.includes(`--as-group=${group}`) || x.line.includes(`--as-group ${group}`))) && /^(yes|no)\b/m.test(x.out));
/**
 * A SubjectAccessReview for the console asked for this group came back with the expected answer. The
 * shell remembers the answer of every review a line created from a file or from a pipe
 * (TypedFact.reviews), whatever the output printed: `sed … sar.yaml | kubectl create -f -` and
 * `… -o yaml | grep allowed` count as `kubectl create -f sar.yaml -o yaml` does (persona p32 Нино,
 * 31.12.2026: reviews through a pipe did not count). A printed review is read as before.
 */
const askedConsole = (c: CozyFacts, group: string, allowed: string) => c.typed.some((x) =>
  (x.reviews ?? []).some((r) => r.groups.includes(group) && r.resourceAttributes.subresource === 'console' && String(r.allowed) === allowed)
  || (/SubjectAccessReview/.test(x.out) && x.out.includes(group) && /subresource: console/.test(x.out) && new RegExp(`allowed: ${allowed}\\b`).test(x.out)));
/** What is still missing for one of the three staff: the two can-i questions and the console review. */
const missingFor = (c: CozyFacts, s: (typeof STAFF)[number]) => {
  const g = GROUP(s.level), out: { ru: string; en: string }[] = [];
  if (!askedCanI(c, s.user, g, /^postgres/)) out.push({ ru: 'can-i о заказе приложения', en: 'can-i about ordering an application' });
  if (!askedCanI(c, s.user, g, /^tenants?/)) out.push({ ru: 'can-i о создании тенанта', en: 'can-i about creating a tenant' });
  if (!askedConsole(c, g, s.console)) out.push({ ru: `SubjectAccessReview о консоли с группой \`${g}\``, en: `a SubjectAccessReview about the console with the group \`${g}\`` });
  return out;
};
const checked = (c: CozyFacts) => STAFF.every((s) => !missingFor(c, s).length);

/**
 * A RoleBinding the learner made by hand: a new one (created), or a change to one of the chart's `cozy:tenant:*` (configured,
 * patched), typed after `since` (persona p36 Ханна, 31.12.2026: the advice of the first step stayed under the goals of the next
 * steps after the RoleBinding had been put back, so each step reads only what was typed in it).
 */
const handRoleBinding = (c: CozyFacts, since = -1) => c.typed.some((x) => x.at > since && (/rolebinding\.rbac\.authorization\.k8s\.io\/\S+ created/.test(x.out) || (kubectlCalls(x.line).some((k) => k.verb === 'create' && /^rolebindings?$/.test(k.args[0] ?? '')) && x.exit === 0)));
const chartRoleBindingEdited = (c: CozyFacts, since = -1) => c.typed.some((x) => x.at > since && /rolebinding\.rbac\.authorization\.k8s\.io\/cozy:tenant\S* (configured|patched|edited)/.test(x.out));
/** The user `name` as a RoleBinding subject: the bare name or the API server's OIDC name `<issuer>#name`. */
const isUser = (subject: { kind: string; name: string }, name: string) => subject.kind === 'User' && (subject.name === name || subject.name.endsWith(`#${name}`) || subject.name.startsWith(`${name}@`));
/** RoleBindings of Analytics' namespaces that name tomas himself, past the groups. */
const tomasBindings = (c: CozyFacts) => (c.roleBindings ?? []).filter((b) => b.ns.startsWith(ANALYTICS_NS) && b.subjects.some((x) => isUser(x, 'tomas')));

// ФАК-1/m4-3: the tenant chart renders only cozy:tenant and cozy:tenant:{view,use,admin,super-admin}
// (packages/apps/tenant/templates/tenant.yaml:8–114) and the HelmRelease has no drift detection, so Helm
// puts back the subjects of those on the next upgrade but leaves a RoleBinding of another name alone.
const wrongPath = (f: CozyStepFacts, after?: string) => {
  const since = after ? f.done.get(after) ?? -1 : -1;
  if (chartRoleBindingEdited(f.c, since)) return bi('Субъекты RoleBinding `cozy:tenant:*` расставляет чарт тенанта, и при следующем обновлении релиза Helm вернёт их к шаблону. Верните RoleBinding к прежнему виду и добавьте пользователя в группу Keycloak.', 'The subjects of the RoleBindings `cozy:tenant:*` are set by the tenant chart, and at the next release upgrade Helm puts them back to the template. Put the RoleBinding back as it was and add the user to a Keycloak group.');
  if (handRoleBinding(f.c, since)) return bi('Отдельный RoleBinding Helm не тронет, но он выдаёт доступ мимо групп Keycloak: его не видно в группах пользователя, он не действует в дочерних тенантах и останется, когда человека уберут из группы. Удалите свой RoleBinding и добавьте пользователя в группу Keycloak.', 'Helm leaves a separately created RoleBinding alone, but that RoleBinding bypasses the Keycloak groups: it does not appear among the user’s groups, it does not apply in child tenants, and it stays when the person is removed from the group. Delete your RoleBinding and add the user to a Keycloak group.');
  return undefined;
};
/**
 * A refusal of a request about Analytics' namespace made as tomas after his groups changed: as him from the
 * role list (Forbidden from RBAC, or the failed login of a user switched off with `enabled: false`, shell.ts
 * loginRefused), or by the cluster administrator with `--as` of tomas and no Analytics group (persona p32
 * Нино, 31.12.2026: after `enabled: false` the goal could not be reached).
 */
const tomasRefused = (c: CozyFacts) => {
  const at = tomasChangedAt(c);
  if (at < 0) return false;
  return c.typed.some((x) => x.at > at && x.line.includes(ANALYTICS_NS) && (
    (x.who === 'kc:tomas' && /forbidden|cannot|Account is disabled|Unauthorized/i.test(x.out))
    || (kubectlCalls(x.line).some((k) => (k.flags.get('as') ?? []).some((v) => /^(\S*#)?tomas$/.test(v)) && !(k.flags.get('as-group') ?? []).some((g) => g.startsWith(ANALYTICS_NS))) && /forbidden|cannot/i.test(x.out))));
};

/** When the learner last changed tomas's groups (the stage clock of that command), or -1. */
const tomasChangedAt = (c: CozyFacts) => Math.max(-1, ...c.typed.filter((x) => x.exit === 0 && (/keycloakrealmuser\S*\/tomas (configured|patched|edited|replaced)/.test(x.out) || kubectlCalls(x.line).some((k) => ['patch', 'apply', 'replace', 'label'].includes(k.verb) && /keycloakrealmusers?|kcru/.test(k.args[0] ?? '') && k.args.some((a) => a === 'tomas' || a.endsWith('/tomas'))))).map((x) => x.at));

export const onboardTeam: CozyLab = {
  id: ID,
  title: bi('Подключить команду „Аналитика“', 'Onboard the Analytics team'),
  intro: bi(
    'Вы раскладываете трёх новых сотрудников «Аналитики» по группам Keycloak, проверяете каждого вопросом к API-серверу, пускаете подрядчика Nordline только в `dev` и закрываете доступ аналитику, который ушёл из компании.',
    'You put three new Analytics staff into Keycloak groups, check each of them by asking the API server, let Nordline’s contractor into `dev` only, and close access for an analyst who has left the company.',
  ),
  identity: 'platform-admin',
  panel: 'terminal',
  // golden 06: OIDC is turned on with authentication.oidc.enabled in the platform Package.
  preparePatches: [{ resource: 'packages.cozystack.io', name: 'cozystack.cozystack-platform', patch: { spec: { components: { platform: { values: { authentication: { oidc: { enabled: true } } } } } } } }],
  prepare: [
    ...TREE_FULL,
    { wait: { args: ['hr', '-n', 'cozy-keycloak', 'keycloak-configure'], match: '\\sTrue\\s', timeoutSec: 900 } } as PrepareStep,
    { wait: { args: ['keycloakrealmgroups', '-n', ANALYTICS_NS], match: `${ANALYTICS_NS}-view\\s+OK`, timeoutSec: 300 } } as PrepareStep,
    { wait: { args: ['keycloakrealmgroups', '-n', NORDLINE_DEV], match: `${NORDLINE_DEV}-admin\\s+OK`, timeoutSec: 300 } } as PrepareStep,
    user('mira', 'mira@vellum.example.org'),
    user('tomas', 'tomas@vellum.example.org'),
    user('kai', 'kai@vellum.example.org'),
    user('sam', 'sam@contractor.example.net'),
    { wait: { args: ['keycloakrealmusers', '-n', 'cozy-keycloak'], match: '^sam\\s+OK', timeoutSec: 120 } } as PrepareStep,
  ],
  files: { 'sar.yaml': SAR },
  sample: {
    command: 'kubectl get keycloakrealmusers -n cozy-keycloak',
    // The users this lab prepares (p34 Горан: the phone sample showed users of another recording).
    output: 'NAME    STATUS\nkai     OK\nmira    OK\nsam     OK\ntomas   OK',
  },
  parts: [
    {
      id: 'groups',
      title: bi('Три сотрудника, три группы', 'Three staff, three groups'),
      minutes: '0–12',
      body: [
        bi(
          'Вы оператор платформы и работаете с ролью администратора кластера. Пользователи realm `cozy` описаны объектами KeycloakRealmUser в пространстве имён `cozy-keycloak`: выведите их командой `kubectl get keycloakrealmusers -n cozy-keycloak`, а группы «Аналитики» — командой `kubectl get keycloakrealmgroups -n tenant-vellum-analytics`. Руководитель `mira` должна только смотреть, аналитик `tomas` — пользоваться, инженер `kai` — администрировать. Добавьте каждого в группу его уровня, поменяв поле `spec.groups`, например: `kubectl patch keycloakrealmuser -n cozy-keycloak mira --type merge -p \'{"spec":{"groups":["tenant-vellum-analytics-view"]}}\'`.',
          'You are the platform operator and work as the cluster administrator. The users of the `cozy` realm are described by KeycloakRealmUser objects in the namespace `cozy-keycloak`: list them with `kubectl get keycloakrealmusers -n cozy-keycloak`, and the groups of Analytics with `kubectl get keycloakrealmgroups -n tenant-vellum-analytics`. The lead `mira` should only view, the analyst `tomas` should use, the engineer `kai` should administer. Put each into the group of their level by changing the field `spec.groups`, for example: `kubectl patch keycloakrealmuser -n cozy-keycloak mira --type merge -p \'{"spec":{"groups":["tenant-vellum-analytics-view"]}}\'`.',
        ),
      ],
      goals: [
        {
          id: 'groups',
          text: bi('`mira` в группе `view`, `tomas` — в `use`, `kai` — в `admin` тенанта `analytics`', '`mira` is in the view group, `tomas` in use, `kai` in admin of the tenant `analytics`'),
          hint: bi('Поменяйте `spec.groups` у объектов KeycloakRealmUser `tomas` и `kai` так же, как у `mira`, с группами `tenant-vellum-analytics-use` и `tenant-vellum-analytics-admin`.', 'Change `spec.groups` of the KeycloakRealmUser objects `tomas` and `kai` as for `mira`, with the groups `tenant-vellum-analytics-use` and `tenant-vellum-analytics-admin`.'),
          why: wrongPath,
          check: (f) => STAFF.every((s) => only(f.c, s.user, GROUP(s.level))) || (f.done.has('groups') && only(f.c, 'mira', GROUP('view')) && only(f.c, 'kai', GROUP('admin'))),
        },
      ],
    },
    {
      id: 'check',
      title: bi('Проверка вопросом к API-серверу', 'Checking by asking the API server'),
      minutes: '12–25',
      body: [
        bi(
          'Прежде чем ответить «готово», проверьте каждого. Выберите пользователя в списке ролей над терминалом (там появились `mira`, `tomas` и `kai`) и спросите API-сервер, может ли этот пользователь заказать приложение и создать тенант: `kubectl auth can-i create postgreses.apps.cozystack.io -n tenant-vellum-analytics` и `kubectl auth can-i create tenants.apps.cozystack.io -n tenant-vellum-analytics`. Тот же вопрос администратор кластера задаёт и от чужого имени, с ключами `--as=mira --as-group=tenant-vellum-analytics-view`.',
          'Before you answer “done”, check each of them. Pick the user in the role list above the terminal (`mira`, `tomas` and `kai` are there now) and ask the API server whether they may order an application and create a tenant: `kubectl auth can-i create postgreses.apps.cozystack.io -n tenant-vellum-analytics` and `kubectl auth can-i create tenants.apps.cozystack.io -n tenant-vellum-analytics`. The cluster administrator asks the same question on someone else’s behalf too, with the flags `--as=mira --as-group=tenant-vellum-analytics-view`.',
        ),
        bi(
          'Консоль машины — подресурс `console` ресурса `virtualmachineinstances` группы `subresources.kubevirt.io`, и если спросить о консоли командой `kubectl auth can-i`, записав её как ресурс, команда ответит «no» для любого уровня. Спросите так, как спрашивает сама консоль, то есть объектом SubjectAccessReview. Заготовка для `mira` лежит в `sar.yaml`; создайте его от имени администратора кластера командой `kubectl create -f sar.yaml -o yaml` и прочтите `status.allowed`, затем поменяйте пользователя и группу на `tomas` и `kai` и повторите.',
          'A VM console is the subresource `console` of the resource `virtualmachineinstances` in the group `subresources.kubevirt.io`, and `kubectl auth can-i` in the resource form answers “no” to it for every level. Ask the way the console itself asks: with a SubjectAccessReview object. The template for `mira` is in `sar.yaml`; create it as the cluster administrator with `kubectl create -f sar.yaml -o yaml` and read `status.allowed`, then change the user and the group to `tomas` and `kai` and repeat.',
        ),
      ],
      goals: [
        {
          id: 'checked',
          text: bi('Каждый проверен на заказ приложения, создание тенанта и консоль машины', 'Each of them is checked for ordering an application, creating a tenant and opening a VM console'),
          hint: bi('Для каждого из трёх нужны два ответа `kubectl auth can-i` (от его имени или с `--as-group` его группы) и SubjectAccessReview с его группой.', 'Each of the three needs two answers of `kubectl auth can-i` (as the user, or with `--as-group` of their group) and a SubjectAccessReview with their group.'),
          // The hint names what is missing for whom, so a check the learner believes done is easy to find.
          why: (f) => {
            const wrong = wrongPath(f, 'groups');
            if (wrong) return wrong;
            const rows = STAFF.map((s) => ({ s, m: missingFor(f.c, s) })).filter((r) => r.m.length);
            if (!rows.length || rows.length === 3 && rows.every((r) => r.m.length === 3)) return undefined;
            return bi(
              `Не хватает ответов API-сервера: ${rows.map((r) => `для \`${r.s.user}\` — ${r.m.map((x) => x.ru).join(', ')}`).join('; ')}.`,
              `Answers of the API server still missing: ${rows.map((r) => `for \`${r.s.user}\`, ${r.m.map((x) => x.en).join(', ')}`).join('; ')}.`,
            );
          },
          check: (f) => checked(f.c),
        },
      ],
    },
    {
      id: 'contractor',
      title: bi('Подрядчик Nordline', 'Nordline’s contractor'),
      minutes: '25–33',
      body: [
        bi(
          'Администратор Nordline просит доступ для подрядчика `sam` (`sam@contractor.example.net`) только в тенант `dev`: подрядчик там всё настраивает, но остальной тенант Nordline видеть не должен. Добавьте его в группу нужного уровня, затем выберите `sam` в списке ролей и убедитесь, что приложения в `tenant-vellum-nordline-dev` он видит, а в `tenant-vellum-nordline` получает отказ. В приглашении терминала и в отказе API-сервера подрядчик называется `https://keycloak.example.org/realms/cozy#sam`: API-сервер платформы берёт имя из поля `preferred_username` токена и приписывает к нему адрес издателя, realm `cozy` в Keycloak, и знак `#`. Под этим именем человека потом ищут и в журнале аудита.',
          'Nordline’s administrator asks for access for the contractor `sam` (`sam@contractor.example.net`) to the tenant `dev` only: the contractor sets everything up there but must not see the rest of the Nordline tenant. Put him into the group of the right level, then pick `sam` in the role list and make sure that he sees the applications in `tenant-vellum-nordline-dev` and is refused in `tenant-vellum-nordline`. In the terminal prompt and in the API server’s refusal the contractor is called `https://keycloak.example.org/realms/cozy#sam`: the platform’s API server takes the name from the token’s `preferred_username` field and puts the issuer’s address, the realm `cozy` in Keycloak, and the sign `#` in front of it. This is also the name to look for in the audit log.',
        ),
      ],
      goals: [
        {
          id: 'contractor',
          // p34 Горан and p36 Ханна: the goal no longer names the group the step asks the learner to choose.
          text: bi('`sam` настраивает `dev` и получил отказ в `tenant-vellum-nordline`', '`sam` can set up `dev` and was refused in `tenant-vellum-nordline`'),
          hint: bi('Добавьте `sam` в группу `tenant-vellum-nordline-dev-admin`, затем от его имени наберите `kubectl get postgreses -n tenant-vellum-nordline`.', 'Put `sam` into `tenant-vellum-nordline-dev-admin`, then as him type `kubectl get postgreses -n tenant-vellum-nordline`.'),
          why: (f) => ((groupsOf(f.c, 'sam') ?? []).some((g) => g.startsWith(`${NORDLINE}-`) && !g.startsWith(NORDLINE_DEV)) ? bi('Группа `tenant-vellum-nordline-*` действует в тенанте Nordline и во всех его потомках, поэтому `sam` видит весь тенант клиента. Чтобы пустить его только в `dev`, нужна группа самого `dev`: `tenant-vellum-nordline-dev-admin`.', 'A group `tenant-vellum-nordline-*` applies in the Nordline tenant and in all its descendants, so `sam` sees the customer’s whole tenant. To let him into `dev` only, he needs a group of `dev` itself: `tenant-vellum-nordline-dev-admin`.') : wrongPath(f, 'checked')),
          check: (f) => only(f.c, 'sam', CONTRACTOR_GROUP) && f.c.typed.some((x) => x.who === 'kc:sam' && x.line.includes(NORDLINE) && !x.line.includes(NORDLINE_DEV) && /forbidden|cannot/i.test(x.out)),
        },
      ],
    },
    {
      id: 'leaver',
      title: bi('Аналитик уходит', 'The analyst leaves'),
      minutes: '33–40',
      body: [
        bi(
          'Аналитик `tomas` уходит из компании. Сначала от его имени выведите приложения «Аналитики»: `kubectl get postgreses -n tenant-vellum-analytics` — уровень `use` это позволяет. Затем от имени администратора кластера уберите его из группы, оставив пустой список `spec.groups`, и повторите тот же запрос от его имени: теперь он должен получить отказ. У настоящего человека группы приходят в токене, и уже выданный токен действует до конца своего срока, поэтому при уходе сотрудника его ещё выключают полем `enabled: false` того же объекта и завершают его сессии в консоли Keycloak. Если вы выключите `tomas` в этой лабораторной, он останется в списке ролей с пометкой «выключен», а его запрос получит отказ уже при входе, потому что Keycloak не выдаст ему токен; цель засчитывает и такой отказ.',
          'The analyst `tomas` is leaving the company. First list the applications of Analytics as him: `kubectl get postgreses -n tenant-vellum-analytics` — the `use` level allows it. Then, as the cluster administrator, take him out of the group by leaving the list `spec.groups` empty, and repeat the same request as him: now he must be refused. A real person’s groups come in a token, and a token that was already issued stays valid until it expires, so when someone leaves, you also disable the account with `enabled: false` on the same object and end their sessions in the Keycloak console. If you disable `tomas` in this lab, he stays in the role list marked “disabled”, and his request is refused already at the login, because Keycloak issues him no token; the goal counts that refusal too.',
        ),
        // p36 Ханна: a RoleBinding or a group given back to tomas after the goal ticked went unnoticed, and he had access again.
        watch('c2-onboard-leaver-access', (f) => {
          if (!f.done.has('leaver')) return undefined;
          const groups = (groupsOf(f.c, 'tomas') ?? []).filter((g) => g.startsWith(ANALYTICS_NS));
          const bindings = tomasBindings(f.c);
          if (!groups.length && !bindings.length) return undefined;
          const how = [...groups.map((g) => ({ ru: `группа \`${g}\``, en: `the group \`${g}\`` })), ...bindings.map((b) => ({ ru: `RoleBinding \`${b.name}\``, en: `the RoleBinding \`${b.name}\`` }))];
          return bi(
            `Цель отмечена, но \`tomas\` снова получил доступ к тенанту «Аналитики»: его даёт ${how.map((x) => x.ru).join(' и ')}. Ушедший сотрудник не должен иметь доступа, поэтому уберите его снова.`,
            `The goal is ticked, but \`tomas\` has access to the Analytics tenant again: ${how.map((x) => x.en).join(' and ')} gives it to him. A leaver must have no access, so take it away again.`,
          );
        }),
      ],
      goals: [
        {
          id: 'leaver',
          text: bi('`tomas` убран из группы, и его запрос получил отказ', '`tomas` is out of the group, and his request was refused'),
          hint: bi('Оставьте у объекта KeycloakRealmUser `tomas` пустой список групп, затем выберите `tomas` в списке ролей и повторите от его имени запрос о приложениях «Аналитики». От имени администратора кластера тот же вопрос задают с ключом `--as=tomas` без группы «Аналитики».', 'Leave the KeycloakRealmUser object `tomas` with an empty list of groups, then pick `tomas` in the role list and repeat the request about Analytics’ applications as him. As the cluster administrator you ask the same with `--as=tomas` and no Analytics group.'),
          why: (f) => {
            const wrong = wrongPath(f, 'contractor');
            if (wrong) return wrong;
            if (tomasBindings(f.c).length) return bi(`Пользователь \`tomas\` назван в RoleBinding ${tomasBindings(f.c).map((b) => `\`${b.name}\``).join(', ')} пространства имён «Аналитики», и этот RoleBinding даёт ему доступ мимо групп Keycloak. Удалите его или уберите \`tomas\` из субъектов.`, `The user \`tomas\` is named in the RoleBinding ${tomasBindings(f.c).map((b) => `\`${b.name}\``).join(', ')} of Analytics’ namespace, and that RoleBinding gives him access past the Keycloak groups. Delete it or take \`tomas\` out of its subjects.`);
            const me = (f.c.identities ?? []).find((i) => i.realm === 'cozy' && i.username === 'tomas');
            if (me && !me.enabled && me.groups.some((g) => g.startsWith(ANALYTICS_NS))) return bi('Выключенный пользователь не войдёт заново, но уже выданный ему токен с группой `use` действует до конца своего срока. Уберите `tomas` и из группы: оставьте пустой список `spec.groups`.', 'A disabled user cannot log in again, but a token already issued to him with the `use` group stays valid until it expires. Take `tomas` out of the group as well: leave the list `spec.groups` empty.');
            return undefined;
          },
          // ПРА-8/2: only a refusal asked after the change of his groups shows that the access is closed.
          check: (f) => !(groupsOf(f.c, 'tomas') ?? []).some((g) => g.startsWith(ANALYTICS_NS)) && !tomasBindings(f.c).length && tomasRefused(f.c),
        },
      ],
    },
  ],
};
