// Module 4, lesson 1 «Realm cozy и группы тенантов». How OIDC is switched on
// (authentication.oidc.enabled, false by default: packages/core/platform/values.yaml:623–640),
// the realm cozy, the public client kubernetes and the groups scope that puts
// the groups into the token (keycloak-configure/templates/configure-kk.yaml:24–98;
// stand-c2-2026-12-24/09), the four KeycloakRealmGroup objects of a tenant
// (tenant/templates/keycloakgroups.yaml:8–60, only when oidc-enabled is "true";
// stand-c2-2026-12-24/02 and 09) and how a person gets into a group: the
// Keycloak admin console or a KeycloakRealmUser of the EDP operator (09:
// created with groups, moved by patching spec.groups, removed from Keycloak
// by deleting the object; keepResource, true by default, only keeps the CR itself:
// charts/keycloak-operator/crds/v1.edp.epam.com_keycloakrealmusers.yaml:109–115).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c1Link, figure, mcq, options, quiz, S, src, summary, text } from '../shared';

export const REALM_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-realm-off',
    // Persona p32 Нино: Vellum's own platform runs with Keycloak (module 1, lab-stuck-package, module 4), so the question is about another one.
    bi('Платформенная команда «Веллума» поставила для пробы обновлений отдельную тестовую платформу и оставила в её пакете платформы значение по умолчанию `authentication.oidc.enabled: false`. Какие группы Keycloak получит новый тенант `trial` на этой тестовой платформе?', 'Vellum’s platform team set up a separate test platform to try upgrades on and left the default `authentication.oidc.enabled: false` in its platform package. Which Keycloak groups does a new tenant `trial` get on this test platform?'),
    options(
      [bi('Никаких, потому что чарт тенанта создаёт группы, только когда OIDC включён', 'None: the tenant chart creates groups only when OIDC is on'), bi('Шаблон групп в чарте тенанта стоит под условием `oidc-enabled`, а без OIDC на платформе нет ни Keycloak, ни realm `cozy`. Доступ тогда выдают только через файлы kubeconfig.', 'The group template of the tenant chart is guarded by `oidc-enabled`, and without OIDC the platform has neither Keycloak nor the `cozy` realm. Access is then given only through kubeconfigs.')],
      [bi('Четыре группы уровней доступа, которые появятся в Keycloak, когда его включат', 'Four access-level groups that appear in Keycloak once it is switched on'), bi('Чарт не создаёт объектов про запас. Группы появятся при первом обновлении тенанта после включения OIDC.', 'The chart does not create objects in advance. The groups appear at the tenant’s first upgrade after OIDC is switched on.')],
      [bi('Одну группу `tenant-trial`', 'One group `tenant-trial`'), bi('Групп всегда четыре, по одной на уровень, и только при включённом OIDC.', 'There are always four groups, one per level, and only with OIDC on.')],
    ),
    ['cozy.keycloak-realm', 'cozy.tenant-groups'],
  ),
  mcq(
    'cozy.q.c2-realm-names',
    bi('Суперадминистратор Nordline создал дочерний тенант `dev` в пространстве имён `tenant-vellum-nordline`. Как называется группа, которая даёт право заказывать приложения только в `dev`?', 'Nordline’s super-admin created a child tenant `dev` in the namespace `tenant-vellum-nordline`. What is the name of the group that grants permission to order applications only in `dev`?'),
    options(
      ['`tenant-vellum-nordline-dev-admin`', bi('Имя группы — это имя пространства имён тенанта и уровень. Заказывать и удалять приложения разрешает уровень `admin`.', 'A group’s name is the tenant’s namespace name plus the level. The `admin` level grants ordering and deleting applications.')],
      ['`tenant-vellum-nordline-admin`', bi('Это группа Nordline: она действует в Nordline и во всех его потомках, а не только в `dev`.', 'This is Nordline’s group: it applies in Nordline and all its descendants, not only in `dev`.')],
      ['`dev-admin`', bi('В realm `cozy` группы называются по пространству имён тенанта с путём от корня, поэтому у двух тенантов с одинаковым именем в разных ветках дерева группы называются по-разному.', 'Groups in the `cozy` realm are named after the tenant’s namespace with the path from the root, so two tenants with the same name in different branches of the tree get differently named groups.')],
    ),
    ['cozy.tenant-groups'],
  ),
  mcq(
    'cozy.q.c2-realm-user',
    bi('Сотрудника команды «Аналитика» описали объектом KeycloakRealmUser с `groups: [tenant-vellum-analytics-use]`, а потом он уволился. Что сделает удаление этого объекта?', 'A member of the Analytics team had a KeycloakRealmUser object with `groups: [tenant-vellum-analytics-use]`, and then he left the company. What does deleting this object do?'),
    options(
      [bi('Оператор EDP Keycloak удалит пользователя из realm `cozy`', 'The EDP Keycloak operator deletes the user from the `cozy` realm'), bi('Так было на платформе Cozystack 1.8.0: через полминуты после удаления объекта `kcadm.sh get users -q username=ann` вернул пустой список.', 'That is what Cozystack 1.8.0 showed: half a minute after the object was deleted, `kcadm.sh get users -q username=ann` returned an empty list.')],
      [bi('Пропадёт только объект, а пользователь останется в Keycloak', 'Only the object disappears, while the user stays in Keycloak'), bi('На платформе Cozystack 1.8.0 пользователь пропал из realm вместе с объектом, потому что оператор EDP Keycloak поддерживает пользователя Keycloak таким, каким его описывает объект.', 'On Cozystack 1.8.0 the user disappeared from the realm together with the object, because the EDP Keycloak operator keeps the Keycloak user in line with this object.')],
      [bi('Пользователь останется, но потеряет группы', 'The user stays but loses the groups'), bi('Чтобы убрать только группы, правят `spec.groups`. Удаление объекта удаляет и пользователя.', 'To drop only the groups you edit `spec.groups`. Deleting the object deletes the user as well.')],
    ),
    ['cozy.keycloak-realm-user'],
  ),
];

/** stand-c2-2026-12-24/09: the client kubernetes of the realm cozy. */
const CLIENT = `$ kcadm.sh get clients -r cozy -q clientId=kubernetes --fields clientId,publicClient,defaultClientScopes
[ {
  "clientId" : "kubernetes",
  "publicClient" : true,
  "defaultClientScopes" : [ "web-origins", "acr", "roles", "profile", "kubernetes-client", "groups", "basic", "email" ]
} ]`;

/**
 * stand-c2-2026-12-24/09: the groups of a new tenant, as objects and in the realm; names replaced with the
 * course's (tenant-acme → tenant-vellum-nordline, persona p32 Нино: examples from another tree), and … marks
 * the groups of the other tenants left out of the realm's list.
 */
const GROUPS = `$ kubectl get keycloakrealmgroups -n tenant-vellum-nordline
NAME                                 STATUS
tenant-vellum-nordline-admin         OK
tenant-vellum-nordline-super-admin   OK
tenant-vellum-nordline-use           OK
tenant-vellum-nordline-view          OK

$ kcadm.sh get groups -r cozy --fields name
[ {
  "name" : "cozystack-cluster-admin"
}, {
…
}, {
  "name" : "tenant-vellum-nordline-admin"
}, {
  "name" : "tenant-vellum-nordline-super-admin"
}, {
  "name" : "tenant-vellum-nordline-use"
}, {
  "name" : "tenant-vellum-nordline-view"
}, {
…
} ]`;

/** stand-c2-2026-12-24/09: two people of the customer as KeycloakRealmUser objects; names replaced with the course's (acme → nordline). */
const USERS = `$ cat users.yaml
apiVersion: v1.edp.epam.com/v1
kind: KeycloakRealmUser
metadata: {name: ann, namespace: cozy-keycloak}
spec:
  realmRef: {kind: ClusterKeycloakRealm, name: keycloakrealm-cozy}
  username: ann
  email: ann@nordline.example.net
  enabled: true
  emailVerified: true
  groups: [tenant-vellum-nordline-view]
---
# bob is the same with groups: [tenant-vellum-nordline-admin]

$ kubectl apply -f users.yaml
keycloakrealmuser.v1.edp.epam.com/ann created
keycloakrealmuser.v1.edp.epam.com/bob created

$ kubectl get keycloakrealmusers -n cozy-keycloak
NAME   STATUS
ann    OK
bob    OK

$ kcadm.sh get users/<id of ann>/groups -r cozy --fields name
[ {
  "name" : "tenant-vellum-nordline-view"
} ]`;

export const realmGroups: Lesson = {
  id: `${BLOCK}.realm-groups`,
  block: BLOCK,
  title: bi('Realm cozy и группы тенантов', 'The cozy realm and tenant groups'),
  summary: bi(
    'С включённым OIDC учётные записи людей хранятся в realm `cozy` Keycloak: клиент `kubernetes` выдаёт kubectl токен с группами пользователя, чарт тенанта создаёт каждому тенанту четыре группы по уровням, а человека добавляют в группу в консоли Keycloak или объектом KeycloakRealmUser.',
    'With OIDC on, the platform keeps people in the Keycloak realm `cozy`: the client `kubernetes` gives kubectl a token with the user’s groups, the tenant chart creates four groups per tenant, one per level, and a person is put into a group in the Keycloak console or with a KeycloakRealmUser object.',
  ),
  introduces: ['cozy.keycloak-realm', 'cozy.tenant-groups', 'cozy.keycloak-realm-user'],
  uses: ['k8s.oidc', 'cozy.access-level', 'cozy.tenant', 'cozy.variant', 'k8s.rbac'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.keycloakConfigure, S.keycloakGroups, S.oidcValues, S.keycloakOperator, S.oidcDocs]),
  sections: [
    text(
      'hook',
      'В очереди платформенной команды «Веллума» два обращения о доступе. «Аналитика» наняла трёх человек и просит руководителю право смотреть, аналитику право пользоваться, а инженеру право администрировать. Администратор Nordline просит пустить подрядчика, но только в тенант `dev`. Чтобы закрыть оба обращения, не раздав лишнего, нужно знать, где на платформе хранятся люди и их группы и как группа превращается в права. К концу модуля вы будете выдавать и забирать доступ через группы Keycloak, проверять его вопросом к API-серверу и выбирать файл kubeconfig для человека и для программы; это проверят лабораторная и тест модуля.',
      'Vellum’s platform team has two access tickets in its queue. Analytics hired three people and asks for view access for the lead, use access for the analyst and admin access for the engineer. Nordline’s administrator asks to let a contractor in, but only into the tenant `dev`. To close both tickets without handing out too much, you need to know where the platform keeps people and their groups and how a group becomes permissions. By the end of the module you will grant and revoke access through Keycloak groups, check it by asking the API server and choose a kubeconfig for a person and for a program; the lab and the module quiz check this.',
      'hook',
    ),
    text(
      'oidc',
      'В [курсе «Cozystack для команд приложений»](' + c1Link('team-rights') + ') вы входили на платформу через kubelogin и получали права по группе, не задумываясь, откуда группа взялась. Источник у неё один: Keycloak. Вход через Keycloak включают значением `authentication.oidc.enabled` пакета платформы, которое по умолчанию выключено. Тогда платформа ставит пакеты `cozystack.keycloak` и `cozystack.keycloak-operator` и выбирает для пакета движка вариант `oidc`, в который входит компонент `keycloak-configure`. Этот компонент создаёт [[cozy.keycloak-realm|realm `cozy`]], а в нём публичный клиент `kubernetes` и набор полей токена (client scope) `groups`. Этот client scope добавляет названия групп пользователя в поле `groups` токена, и API-сервер, который доверяет этому realm, выдаёт права по ним. Имя realm задают при установке: если сменить его на работающей платформе, оператор EDP Keycloak создаст новый пустой realm, а все учётные записи останутся в старом.',
      'In [the course Cozystack for Application Teams](' + c1Link('team-rights') + ') you logged in to the platform through kubelogin and got permissions through your group without wondering where the group came from. It has one source: Keycloak. You switch on sign-in through Keycloak with the platform package value `authentication.oidc.enabled`, which is off by default. Then the platform installs the packages `cozystack.keycloak` and `cozystack.keycloak-operator` and picks the `oidc` variant for the engine package, which includes the component `keycloak-configure`. That component creates the [[cozy.keycloak-realm|`cozy` realm]] and in it the public client `kubernetes` and the client scope `groups`. The client scope puts the names of the user’s groups into the token’s `groups` claim, and the API server, which trusts this realm, grants permissions based on them. The realm’s name is set at install time. If you rename it on a running platform, the EDP Keycloak operator creates a new empty realm, and all accounts stay in the old one.',
    ),
    figure('client', CLIENT),
    quiz('check-oidc', 'cozy.q.c2-realm-off'),
    text(
      'groups',
      'Когда OIDC включён, чарт тенанта создаёт каждому тенанту четыре [[cozy.tenant-groups|группы]] объектами KeycloakRealmGroup в его пространстве имён, по одной на [[cozy.access-level|уровень доступа]]: `view`, `use`, `admin` и `super-admin`. Имя группы складывается из имени пространства имён тенанта и уровня, поэтому группа тенанта `dev` клиента Nordline называется `tenant-vellum-nordline-dev-admin` и не совпадёт с группой тенанта `dev` команды «Заказы». На платформе Cozystack 1.8.0 группы нового тенанта появились меньше чем через минуту после заказа. Рядом с группами тенантов в realm есть группа `cozystack-cluster-admin`, которая даёт права администратора всей платформы, и в неё включают только сотрудников платформенной команды:',
      'When OIDC is on, the tenant chart creates four [[cozy.tenant-groups|groups]] per tenant as KeycloakRealmGroup objects in its namespace, one per [[cozy.access-level|access level]]: `view`, `use`, `admin` and `super-admin`. A group’s name is the tenant namespace’s name plus the level, so the group of Nordline’s tenant `dev` is called `tenant-vellum-nordline-dev-admin` and does not clash with the group of the Orders team’s tenant `dev`. On Cozystack 1.8.0 the groups of a new tenant appeared within a minute of the order. Next to the tenant groups the realm holds the group `cozystack-cluster-admin`, which grants administrator access to the whole platform, and only the platform team itself goes into it:',
    ),
    figure('groups-out', GROUPS),
    quiz('check-groups', 'cozy.q.c2-realm-names'),
    text(
      'users',
      'Человека добавляют в группу в самом Keycloak, а не в Kubernetes. В промышленной установке люди обычно приходят из корпоративного каталога: Keycloak подключают к поставщику удостоверений (LDAP, GitLab, Google) объектом KeycloakRealmIdentityProvider, как описано в [документации Cozystack](https://cozystack.io/docs/v1.8/operations/oidc/identity_providers/), и платформенная команда только раскладывает пришедших пользователей по группам тенантов. Раскладывают их в консоли администратора Keycloak или объектом [[cozy.keycloak-realm-user|KeycloakRealmUser]] оператора EDP Keycloak 1.32.0, который Cozystack 1.8.0 ставит вместе с Keycloak 26.8.2. Объект лежит в пространстве имён `cozy-keycloak`, ссылается на realm и перечисляет группы в `spec.groups`. Объект удобнее консоли тем, что его можно хранить в Git рядом с остальными заказами и видеть в истории, кто и когда выдал доступ. Пароля в Git нет: первый вход человек делает по письму Keycloak со сбросом пароля, по временному паролю из Secret вне Git с `requiredUserActions: [UPDATE_PASSWORD]` или через поставщика удостоверений. Изменение списка групп переносит пользователя в новые группы, а удаление объекта удаляет пользователя из realm. Поле объекта `keepResource`, которое по умолчанию равно `true`, к удалению пользователя отношения не имеет: оно лишь оставляет сам объект в кластере после того, как пользователь создан. На платформе Cozystack 1.8.0 двух человек клиента описали так:',
      'A person is put into a group in Keycloak itself, not in Kubernetes. In a production installation people usually come from the corporate directory: Keycloak is connected to an identity provider (LDAP, GitLab, Google) with a KeycloakRealmIdentityProvider object, as the [Cozystack documentation](https://cozystack.io/docs/v1.8/operations/oidc/identity_providers/) describes, and the platform team only sorts the arriving users into tenant groups. The team does this in the Keycloak admin console or with a [[cozy.keycloak-realm-user|KeycloakRealmUser]] object of the EDP Keycloak operator 1.32.0, which Cozystack 1.8.0 installs together with Keycloak 26.8.2. The object lives in the namespace `cozy-keycloak`, refers to the realm and lists the groups in `spec.groups`. The object has an advantage over the console: you can keep it in Git next to the other orders, and its history shows who granted access and when. Git holds no password: the person first logs in through a password-reset email from Keycloak, with a temporary password from a Secret outside Git and `requiredUserActions: [UPDATE_PASSWORD]`, or through the identity provider. Changing the list moves the user into the new groups, and deleting the object deletes the user from the realm. The object’s field `keepResource`, `true` by default, has nothing to do with deleting the user: it only keeps the object itself in the cluster after the user is created. On Cozystack 1.8.0 two of the customer’s people were described like this:',
    ),
    figure('users-out', USERS),
    quiz('check-users', 'cozy.q.c2-realm-user'),
    summary(
      'Вход через Keycloak включает значение `authentication.oidc.enabled` пакета платформы. Компонент `keycloak-configure` пакета движка создаёт realm `cozy` с публичным клиентом `kubernetes` и набором полей токена `groups`, который добавляет группы пользователя в токен. Чарт тенанта создаёт каждому тенанту четыре группы `tenant-<путь>-<уровень>` объектами KeycloakRealmGroup. Человека добавляют в группу в консоли Keycloak или объектом KeycloakRealmUser: изменение `spec.groups` переносит его, а удаление объекта удаляет пользователя.',
      'You switch on sign-in through Keycloak with the platform package value `authentication.oidc.enabled`. The component `keycloak-configure` of the engine package creates the `cozy` realm with the public client `kubernetes` and the client scope `groups`, which puts the user’s groups into the token. The tenant chart creates four groups `tenant-<path>-<level>` per tenant as KeycloakRealmGroup objects. A person is put into a group in the Keycloak console or with a KeycloakRealmUser object: changing `spec.groups` moves them, and deleting the object deletes the user.',
    ),
  ],
};
