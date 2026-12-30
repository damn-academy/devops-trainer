// Module 4, the final lesson: a recap and the module test. Outputs are those
// of stand-c2-2026-12-24/02 and 09, transcripts/09-access-levels.txt and
// stand-recheck-2026-12-24/02.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, finalTitle, mcq, moduleQuiz, options, S, src, text } from '../shared';

/** transcripts/09-access-levels.txt, cut to the line of cozy:tenant:use. */
const USE_SUBJECTS = `$ kubectl get rolebindings -n tenant-academy -o json | jq -r '.items[] | [.metadata.name, .roleRef.name, ([.subjects[]? | .kind+":"+.name] | join(","))] | @tsv' | column -t
cozy:tenant:use          cozy:tenant:use          ServiceAccount:tenant-academy,Group:tenant-academy-admin,Group:tenant-academy-super-admin,Group:tenant-academy-use,ServiceAccount:tenant-root,Group:tenant-root-admin,Group:tenant-root-super-admin,Group:tenant-root-use`;

export const M4_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c2-m4f-bug',
    kind: 'bugfind',
    prompt: bi('Администратор Nordline просил пустить подрядчика только в тенант `dev`, чтобы тот заказывал там приложения. Найдите строку, из-за которой подрядчик получит больше.', 'Nordline’s administrator asked to let a contractor into the tenant `dev` only, so that he can order applications there. Find the line that gives the contractor more.'),
    lang: 'yaml',
    code: `apiVersion: v1.edp.epam.com/v1
kind: KeycloakRealmUser
metadata: {name: sam, namespace: cozy-keycloak}
spec:
  realmRef: {kind: ClusterKeycloakRealm, name: keycloakrealm-cozy}
  username: sam
  email: sam@contractor.example.net
  enabled: true
  groups: [tenant-vellum-nordline-admin]`,
    bug: [9],
    why: {
      9: bi('Группа Nordline действует во всём тенанте клиента и в `dev`. Подрядчику нужна группа `tenant-vellum-nordline-dev-admin`.', 'Nordline’s group applies in the customer’s whole tenant and in `dev`. The right one is `tenant-vellum-nordline-dev-admin`.'),
      3: bi('Объекты KeycloakRealmUser лежат в пространстве имён `cozy-keycloak`, рядом с оператором EDP Keycloak.', 'KeycloakRealmUser objects do live in `cozy-keycloak`, next to the EDP Keycloak operator.'),
      5: bi('Это ссылка на realm `cozy`, в котором заведены группы тенантов.', 'This is the reference to the `cozy` realm, where the tenant groups live.'),
    },
    concepts: ['cozy.keycloak-realm-user', 'cozy.access-inheritance'],
  },
  mcq(
    'cozy.q.c2-m4f-subjects',
    bi(`Вот RoleBinding уровня \`use\` тенанта \`academy\` на платформе Cozystack 1.8.0. Почему в нём есть группа \`tenant-academy-admin\`, но нет \`tenant-academy-view\`?\n\n\`\`\`\n${USE_SUBJECTS}\n\`\`\``, `Here is the \`use\` RoleBinding of the tenant \`academy\` on Cozystack 1.8.0. Why does it list the group \`tenant-academy-admin\` but not \`tenant-academy-view\`?\n\n\`\`\`\n${USE_SUBJECTS}\n\`\`\``),
    options(
      [bi('RoleBinding уровня перечисляет группы этого уровня и выше, у тенанта и у всех предков', 'A level’s RoleBinding lists the groups of this level and above, of the tenant and all its ancestors'), bi('Уровни вложены друг в друга, и у кого есть `admin`, у того есть и `use`. Группа `view` ниже `use`, поэтому её здесь нет, и она перечислена только в RoleBinding `cozy:tenant:view`.', 'Levels nest: whoever has `admin` also has `use`. The `view` group is below `use`, so it is not here, and it is listed only in the RoleBinding `cozy:tenant:view`.')],
      [bi('Группа `view` в своём тенанте не действует, поэтому её не перечисляет ни один RoleBinding', 'The `view` group does not apply in its own tenant, so no RoleBinding lists it'), bi('Действует, но через RoleBinding `cozy:tenant:view`, где она перечислена.', 'It does, through the RoleBinding `cozy:tenant:view`, which lists it.')],
      [bi('Группу `view` убрал из RoleBinding администратор тенанта `academy`', 'The administrator of `academy` removed the `view` group from the RoleBinding'), bi('Субъекты расставляет чарт тенанта, а администратор тенанта не может менять RoleBinding.', 'The tenant chart sets the subjects, and a tenant administrator cannot change RoleBindings.')],
    ),
    ['cozy.access-inheritance'],
  ),
  {
    id: 'cozy.q.c2-m4f-order',
    kind: 'order',
    prompt: bi('Расставьте по порядку, как аналитик «Аналитики» получает право открыть консоль машины своей команды.', 'Put in order how an Analytics analyst gets permission to open his team’s VM console.'),
    steps: [
      { id: 'user', text: bi('Платформенная команда добавляет его в группу `tenant-vellum-analytics-use` объектом KeycloakRealmUser', 'The platform team puts him into the group `tenant-vellum-analytics-use` with a KeycloakRealmUser') },
      { id: 'login', text: bi('kubelogin входит в realm `cozy` через клиент `kubernetes` и получает токен', 'kubelogin logs in to the `cozy` realm through the client `kubernetes` and gets a token') },
      { id: 'claim', text: bi('Client scope `groups` добавляет его группы в поле `groups` токена', 'The `groups` client scope puts his groups into the token’s `groups` claim') },
      { id: 'binding', text: bi('API-сервер находит группу в RoleBinding `cozy:tenant:use` пространства имён «Аналитики»', 'The API server finds the group in the RoleBinding `cozy:tenant:use` of the Analytics namespace') },
      { id: 'role', text: bi('ClusterRole `cozy:tenant:use` разрешает подресурс `console`', 'The ClusterRole `cozy:tenant:use` allows the subresource `console`') },
    ],
    explain: bi('Права не хранятся у человека в кластере: они складываются из группы в токене и RoleBinding тенанта при каждом запросе.', 'Permissions are not stored for a person in the cluster: they are put together from the group in the token and the tenant’s RoleBinding at every request.'),
    concepts: ['cozy.keycloak-realm', 'cozy.tenant-groups'],
  },
  {
    id: 'cozy.q.c2-m4f-match',
    kind: 'match',
    prompt: bi('Сопоставьте вопрос к API-серверу с ответом, который он дал на платформе Cozystack 1.8.0.', 'Match each question to the API server with the answer it gave on Cozystack 1.8.0.'),
    pairs: [
      { id: 'admin-tenant', left: bi('`admin` создаёт дочерний тенант', '`admin` creates a child tenant'), right: 'no' },
      { id: 'use-console', left: bi('`use` открывает консоль машины', '`use` opens a VM console'), right: 'yes' },
      { id: 'super-secret', left: bi('`super-admin` читает Secret', '`super-admin` reads Secrets'), right: bi('no, на любом уровне', 'no, at every level') },
      { id: 'parent', left: bi('`super-admin` клиента смотрит приложения родителя', 'the customer’s `super-admin` looks at the parent’s applications'), right: bi('no, вверх права не идут', 'no, permissions do not go up') },
    ],
    explain: bi('Уровень решает, что можно сделать, а место группы в дереве решает, где.', 'The level decides what may be done, and the group’s place in the tree decides where.'),
    concepts: ['cozy.access-level', 'cozy.access-inheritance'],
  },
  {
    id: 'cozy.q.c2-m4f-fill',
    kind: 'fill-command',
    prompt: bi('Допишите команду, которая правильно проверит, может ли руководитель «Аналитики» читать журналы подов.', 'Complete the command that correctly checks whether the Analytics lead may read pod logs.'),
    template: 'kubectl auth can-i get pods ___ -n tenant-vellum-analytics --as=mira@vellum.example.org --as-group=tenant-vellum-analytics-view --as-group=system:authenticated',
    answers: ['--subresource=log', '--subresource log'],
    misconceptions: [
      { match: '^\\s*/log', why: bi('Запись `pods/log` спрашивает о поде с именем `log`. Подресурс задают ключом `--subresource`.', 'The notation `pods/log` asks about a pod named `log`. A subresource is given with the `--subresource` flag.') },
      { match: '--list', why: bi('Ключ `--list` покажет все права уровня, а не ответ о журналах.', 'The `--list` flag shows all permissions of the level, not an answer about logs.') },
    ],
    explain: bi('Ответ будет `no`: журналы подов через API не читает ни один уровень тенанта, их смотрят в мониторинге.', 'The answer is `no`: no tenant level reads pod logs through the API; they are looked at in monitoring.'),
    concepts: ['cozy.subject-access-review'],
  },
  {
    id: 'cozy.q.c2-m4f-audit',
    kind: 'multi',
    prompt: bi('Что сохранит запись журнала аудита платформы о том, что сотрудник Nordline удалил базу `shop`?', 'What does the platform audit record keep about a Nordline employee deleting the database `shop`?'),
    options: [
      { id: 'user', text: bi('имя пользователя и его группы', 'the user’s name and groups'), correct: true, why: bi('Уровень Metadata хранит пользователя и группы из токена.', 'The Metadata level keeps the user and the groups from the token.') },
      { id: 'object', text: bi('действие, ресурс, пространство имён и имя объекта', 'the action, resource, namespace and object name'), correct: true, why: bi('Это поля `verb` и `objectRef.*`, по которым и ищут.', 'These are the fields `verb` and `objectRef.*`, by which you search.') },
      { id: 'code', text: bi('время и код ответа', 'the time and the response code'), correct: true, why: bi('По коду видно, прошло удаление или его отклонили.', 'The code shows whether the deletion went through or was refused.') },
      { id: 'body', text: bi('значения из заказа базы', 'the values of the database order'), why: bi('Тела запросов и ответов политика уровня Metadata не пишет.', 'The Metadata-level policy writes neither request nor response bodies.') },
    ],
    concepts: ['cozy.audit-log'],
  },
  mcq(
    'cozy.q.c2-m4f-rolebinding',
    bi('Чтобы быстрее закрыть обращение, коллега вписал пользователя `kai` прямо в RoleBinding `cozy:tenant:admin` пространства имён «Аналитики». Что будет дальше?', 'To close the ticket faster, a colleague wrote the user `kai` straight into the RoleBinding `cozy:tenant:admin` of the Analytics namespace. What happens next?'),
    options(
      [bi('При следующем обновлении релиза тенанта Helm вернёт субъекты к шаблону, и доступ пропадёт', 'At the tenant release’s next upgrade Helm resets the subjects to the template, and the access is gone'), bi('Субъекты этих RoleBinding принадлежат чарту тенанта. Доступ, который сохранится после обновлений, даёт только группа Keycloak.', 'The subjects of these RoleBindings belong to the tenant chart. Only a Keycloak group gives access that survives upgrades.')],
      [bi('Доступ останется навсегда, как у группы Keycloak, и сохранится после обновлений', 'The access stays forever, like a Keycloak group’s, and survives every upgrade'), bi('Чарт тенанта расставляет субъекты при каждом обновлении, а ручную правку никто не сохранит.', 'The tenant chart sets the subjects at every upgrade, and nothing keeps a manual edit.')],
      [bi('API-сервер отклонит правку RoleBinding, потому что её охраняет чарт тенанта', 'The API server refuses the RoleBinding edit, because the tenant chart guards it'), bi('Правку от имени администратора кластера API-сервер примет. Беда в том, что при следующем обновлении релиза Helm эту правку сотрёт.', 'The API server accepts the edit from a cluster administrator. The problem is that Helm erases the edit at the next release upgrade.')],
    ),
    ['cozy.tenant-groups'],
  ),
];

export const m4Final: Lesson = {
  id: `${BLOCK}.m4-final`,
  block: BLOCK,
  title: finalTitle(4),
  summary: bi('Тест модуля проверяет, как группы Keycloak дают права, как права идут по дереву, как проверить доступ, какие файлы kubeconfig дать людям и программам и что пишет журнал аудита.', 'The module quiz checks how Keycloak groups grant permissions, how permissions go down the tree, how to check access, which kubeconfigs to give people and programs, and what the audit log writes.'),
  introduces: [],
  uses: ['cozy.keycloak-realm', 'cozy.tenant-groups', 'cozy.access-inheritance', 'cozy.subject-access-review', 'cozy.keycloak-realm-user', 'cozy.tenant-service-account', 'cozy.audit-log'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.keycloakGroups, S.rbacTpl, S.rolesCode, S.canI, S.auditDocs]),
  sections: [
    text(
      'recap',
      'В этом модуле вы выдавали доступ к дереву «Веллума». С включённым OIDC люди заведены в realm `cozy`, а чарт тенанта создаёт каждому тенанту четыре группы по уровням, и человека добавляют в группу в Keycloak или объектом KeycloakRealmUser. RoleBinding тенанта перечисляет группы этого уровня и выше у самого тенанта и у его предков, поэтому права идут вниз по дереву и никогда вверх или вбок. Доступ проверяют командой `kubectl auth can-i` с `--as` и `--as-group`, подресурсы ключом `--subresource`, а консоль объектом SubjectAccessReview. Людям дают kubeconfig тенанта с входом через Keycloak, программам свою сервисную учётную запись с нужным уровнем, а кто что сделал, показывает журнал аудита уровня Metadata.',
      'In this module you granted access to Vellum’s tree. With OIDC on, people live in the `cozy` realm, the tenant chart creates four groups per tenant, one per level, and a person is put into a group in Keycloak or with a KeycloakRealmUser object. A tenant’s RoleBinding lists the groups of this level and above of the tenant itself and of its ancestors, so permissions go down the tree and never up or sideways. Access is checked with `kubectl auth can-i` with `--as` and `--as-group`, subresources with the `--subresource` flag and the console with a SubjectAccessReview. People get the tenant kubeconfig with login through Keycloak, programs a service account of their own with the needed level, and the Metadata-level audit log shows who did what.',
      'review',
    ),
    moduleQuiz(4, M4_FINAL_QUIZ.map((q) => q.id)),
    text(
      'transfer',
      'Прежде чем идти дальше, посмотрите на доступ своей платформы. Кто состоит в группах `super-admin` и нужен ли им этот уровень? Есть ли RoleBinding, вписанные руками мимо групп? Собирается ли журнал аудита туда, где его можно найти? В следующем модуле вы решите, что видят в каталоге клиенты, которым выдали доступ.',
      'Before you go on, look at the access of your own platform. Who is in the `super-admin` groups, and do they need that level? Are there RoleBindings written by hand, bypassing the groups? Is the audit log collected where it can be found? In the next module you will decide what the customers you granted access see in the catalog.',
      'review',
    ),
  ],
};
