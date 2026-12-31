// Module 4, lesson 5 «Кубконфиги для людей и для программ». The tenant
// kubeconfig of a person (packages/extra/info/templates/kubeconfig.yaml:4–5:
// `if $oidcEnabled` on the string the platform passes, apps.yaml:114, so it is
// rendered in every tenant; user keycloak through kubectl oidc-login get-token,
// client kubernetes), the tenant service account tenant-<path> and its token
// Secret (packages/extra/info/templates/serviceaccount.yaml:1–2: only with OIDC off),
// bound at super-admin in its namespace and below (stand-c2-2026-12-24/02), a
// narrower account for a pipeline made by the platform team, since a tenant
// admin may create neither service accounts nor RoleBindings, and handed to the
// CI system's own secret store, not through tenantsecrets, which the use level
// reads (cozystack-basics/templates/clusterroles.yaml:236–242)
// (workshop-2026-12-23/13-access-checks.txt; course C1 modules 1 and 11);
// login to a tenant's Kubernetes cluster and Grafana through the same realm:
// oidc.mode None by default, System for the cozy realm, rights by the
// oidc.users list of e-mails and roles, not by tenant groups
// (packages/apps/kubernetes/values.yaml:397–404 and README oidc.users; the role `admin` → ClusterRole cluster-admin,
// anything else → view: templates/oidc-rbac-bindings.yaml:17–28;
// packages/extra/monitoring/values.yaml:316 and README oidc.users).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c1Link, figure, mcq, options, quiz, S, src, summary, text } from '../shared';

export const KUBECONFIG_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-kc-ci',
    bi('Конвейер CI «Аналитики» должен заказывать приложения в её тенанте без человека. Платформа работает с Keycloak. Что вы ему дадите?', 'The Analytics CI pipeline has to order applications in its tenant without a person. The platform runs with Keycloak. What do you give it?'),
    options(
      [bi('Kubeconfig отдельной сервисной учётной записи, привязанной к `cozy:tenant:admin`, переданный прямо в хранилище секретов конвейера', 'The kubeconfig of a separate service account bound to `cozy:tenant:admin`, handed straight to the pipeline’s secret store'), bi('Конвейеру нужен уровень `admin`, а не `super-admin`. Учётную запись и привязку создаёт платформенная команда, потому что администратор тенанта не может создавать ни то ни другое. Через tenantsecrets такой файл не отдают: их читает каждый с уровнем `use`, и он получил бы права `admin`.', 'The pipeline needs the `admin` level, not `super-admin`. The platform team creates the account and the binding, because a tenant administrator may create neither. Such a file is not handed out through tenantsecrets: anyone with the `use` level can read them and would get the `admin` permissions.')],
      [bi('Тот же kubeconfig, записанный в Secret с меткой `internal.cozystack.io/tenantresource=true`, чтобы команда прочла его через tenantsecrets', 'The same kubeconfig put into a Secret labeled `internal.cozystack.io/tenantresource=true`, so that the team reads it through tenantsecrets'), bi('Tenantsecrets читает уровень `use`, поэтому любой сотрудник с этим уровнем получил бы токен уровня `admin` и права заказывать и удалять приложения.', 'The `use` level reads tenantsecrets, so any staff member with that level would get a token of the `admin` level and permission to order and delete applications.')],
      [bi('Файл `kubeconfig-tenant-vellum-analytics`, который тенант получает через tenantsecrets', 'The file `kubeconfig-tenant-vellum-analytics`, which the tenant gets through tenantsecrets'), bi('Этот файл получает токен через вход человека в Keycloak, и без браузера он работать не будет.', 'That file gets its token through a person’s login to Keycloak, and it does not work without a browser.')],
      [bi('Токен сервисной учётной записи самого тенанта `tenant-vellum-analytics`', 'The token of the tenant’s own service account `tenant-vellum-analytics`'), bi('Секрета с этим токеном при включённом Keycloak нет, а там, где он есть, он даёт уровень `super-admin` в тенанте и всех потомках.', 'With Keycloak on there is no Secret with this token, and where there is one it gives the `super-admin` level in the tenant and all descendants.')],
    ),
    ['cozy.tenant-service-account', 'cozy.tenant-kubeconfig'],
  ),
  mcq(
    'cozy.q.c2-kc-cluster',
    bi('У Nordline есть кластер Kubernetes `front` с `oidc.mode: System`. Суперадминистратор Nordline состоит в `tenant-vellum-nordline-super-admin` и просит права администратора внутри `front`. Что нужно сделать?', 'Nordline has a Kubernetes cluster `front` with `oidc.mode: System`. Nordline’s super-admin is in `tenant-vellum-nordline-super-admin` and asks for administrator access inside `front`. What needs to be done?'),
    options(
      [bi('Добавить его почту в `oidc.users` кластера с ролью `admin`', 'Add his email to the cluster’s `oidc.users` with the role `admin`'), bi('Внутри кластера клиента права выдаёт список `oidc.users`: запись с ролью `admin` становится ClusterRoleBinding на роль `cluster-admin` для пользователя с этой почтой, а запись с ролью `view` — ClusterRoleBinding на роль `view`.', 'Inside a customer’s cluster, permissions come from the `oidc.users` list: an entry with the role `admin` becomes a ClusterRoleBinding to `cluster-admin` for the user with that email, and an entry with the role `view` a ClusterRoleBinding to `view`.')],
      [bi('Ничего, группа `super-admin` тенанта действует и внутри кластера', 'Nothing: the tenant’s `super-admin` group also applies inside the cluster'), bi('Группа тенанта в кластере клиента служит только пропуском: его API-сервер пускает токен, в котором есть одна из групп `tenant-vellum-nordline-{view,use,admin,super-admin}`, но права внутри выдаёт не она, а список `oidc.users`.', 'Inside a customer’s cluster a tenant group is only a pass: its API server lets in a token that carries one of the groups `tenant-vellum-nordline-{view,use,admin,super-admin}`, but permissions inside come from the `oidc.users` list, not from the group.')],
      [bi('Добавить его в группу `cozystack-cluster-admin`', 'Put him into the group `cozystack-cluster-admin`'), bi('Это группа администраторов всей платформы. Клиенту её не дают ни при каких условиях.', 'That is the group of the whole platform’s administrators. A customer never gets it.')],
    ),
    ['cozy.keycloak-realm', 'cozy.tenant-kubernetes'],
  ),
  // A question between prose sections, so three of them do not run in a row (review round 29.12.2026, v02-06 МЕТ-6/1).
  mcq(
    'cozy.q.c2-kc-same-file',
    bi('Инженер с уровнем `use` и инженер с уровнем `admin` одного тенанта скачали из tenantsecrets файл `kubeconfig-tenant-…`. Чем различаются их файлы?', 'An engineer with the `use` level and an engineer with the `admin` level in one tenant downloaded the file `kubeconfig-tenant-…` from tenantsecrets. How do their files differ?'),
    options(
      [bi('Ничем, а права даёт группа в токене от Keycloak', 'In nothing: the permissions come from the group in the Keycloak token'), bi('Файл один на тенант и пароля не содержит: токен с группами человека получает команда `kubectl oidc-login get-token`.', 'There is one file per tenant, with no password in it: the token with the person’s groups is fetched by `kubectl oidc-login get-token`.')],
      [bi('В файле инженера `admin` записан токен с большими правами', 'The `admin` engineer’s file holds a token with more permissions'), bi('В файле нет ни пароля, ни токена, токен получают при каждом входе.', 'The file holds neither a password nor a token, and the token is fetched at each sign-in.')],
      [bi('Инженер `use` такого файла не получит, его выдают с уровня `admin`', 'The `use` engineer gets no such file, it is given from `admin` upwards'), bi('Tenantsecrets читает уровень `use` и выше, поэтому файл есть у обоих.', 'Tenantsecrets is read from the `use` level upwards, so both have the file.')],
      [bi('Файлы ведут на разные API-серверы для разных уровней', 'The files lead to different API servers for different levels'), bi('Файл ведёт на API-сервер платформы, один для всех уровней, а уровни различает RBAC по группам из токена.', 'The file leads to the platform’s API server, the same for all levels, and RBAC tells the levels apart by the groups in the token.')],
    ),
    ['cozy.tenant-kubeconfig', 'cozy.tenantsecrets'],
  ),
];

/** workshop-2026-12-23/13-access-checks.txt, cut: what a tenant admin may not create; names replaced with the course's (tenant-cozycourse → tenant-vellum-nordline, erin@example.org → dev@nordline.example.net; persona p32 Нино). */
const PIPELINE = `$ kubectl auth can-i create serviceaccounts -n tenant-vellum-nordline --as=dev@nordline.example.net --as-group=tenant-vellum-nordline-admin --as-group=system:authenticated
no
[exit code 1]

$ kubectl auth can-i create rolebindings -n tenant-vellum-nordline --as=dev@nordline.example.net --as-group=tenant-vellum-nordline-admin --as-group=system:authenticated
no
[exit code 1]`;

export const kubeconfigs: Lesson = {
  id: `${BLOCK}.kubeconfigs`,
  block: BLOCK,
  title: bi('Файлы kubeconfig для людей и для программ', 'Kubeconfigs for people and for programs'),
  summary: bi(
    'Человек входит по kubeconfig тенанта через Keycloak, а программе платформенная команда заводит свою сервисную учётную запись с нужным уровнем вместо учётной записи тенанта с уровнем `super-admin`. В кластер клиента и в его Grafana пускает тот же realm, но права там выдаёт список `oidc.users`, а не группы тенанта.',
    'A person logs in with the tenant kubeconfig through Keycloak, while for a program the platform team creates a service account of its own with the needed level instead of the tenant account, which has the `super-admin` level. The same realm lets people into a customer’s cluster and its Grafana, but there permissions come from the `oidc.users` list, not from tenant groups.',
  ),
  introduces: ['cozy.tenant-service-account'],
  uses: ['cozy.tenant-kubeconfig', 'cozy.tenantsecrets', 'cozy.keycloak-realm', 'cozy.tenant-groups', 'cozy.tenant-kubernetes', 'k8s.serviceaccount'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.infoChart, S.kubelogin, S.saTokens, S.kubernetesValues, S.tenantSecretsRest]),
  sections: [
    text(
      'hook',
      'Сотрудникам «Аналитики» теперь нужен файл, по которому kubectl подключается к платформе, их конвейеру CI нужен свой, а инженер Nordline просит права внутри кластера Kubernetes клиента. Это три разных файла kubeconfig, и у каждого свой способ входа и свой предел прав.',
      'Analytics staff now need a file with which kubectl connects to the platform, their CI pipeline needs one of its own, and Nordline’s engineer asks for access inside the customer’s Kubernetes cluster. These are three different kubeconfigs, each with its own way of logging in and its own limit on permissions.',
      'hook',
    ),
    text(
      'people',
      'Людям подходит [kubeconfig тенанта](' + c1Link('sign-in') + ') `kubeconfig-tenant-<путь>` из tenantsecrets. Чарт `info` создаёт его в каждом тенанте, и пароля в нём нет: пользователь описан командой `kubectl oidc-login get-token`, которая открывает вход в realm `cozy` через клиент `kubernetes` и получает токен с группами человека. Файл одинаков для всех сотрудников тенанта, а права у каждого свои, потому что их определяет группа в токене. На платформе без Keycloak этот файл тоже лежит в тенанте, но ведёт на адрес `keycloak.<домен>`, которого нет, поэтому по его наличию нельзя судить, включён ли Keycloak. Читать tenantsecrets может уровень `use` и выше.',
      'People get the [tenant kubeconfig](' + c1Link('sign-in') + ') `kubeconfig-tenant-<path>` from tenantsecrets. The `info` chart puts it into every tenant, and it holds no password: the user is described by the command `kubectl oidc-login get-token`, which opens a login to the `cozy` realm through the client `kubernetes` and gets a token with the person’s groups. The file is the same for all of the tenant’s staff, while each has their own permissions, because the group in the token decides them. On a platform without Keycloak this file lies in the tenant too, but it points at the address `keycloak.<domain>`, which does not exist, so its presence does not tell you whether Keycloak is on. The `use` level and above may read tenantsecrets.',
    ),
    quiz('check-same-file', 'cozy.q.c2-kc-same-file'),
    text(
      'programs',
      'Программа не может войти в Keycloak через браузер, поэтому ей нужен токен. У каждого тенанта есть [[cozy.tenant-service-account|сервисная учётная запись]] `tenant-<путь>` с уровнем `super-admin` в тенанте и во всех потомках, но секрет с её токеном чарт `info` создаёт только на платформе без Keycloak. Даже там конвейеру такие права велики. Поэтому платформенная команда заводит конвейеру свою учётную запись, привязывает её к роли нужного уровня, обычно `cozy:tenant:admin`, и передаёт её kubeconfig прямо в хранилище секретов конвейера. Через tenantsecrets такой файл не отдают: их читает каждый с уровнем `use`, и любой такой сотрудник получил бы токен уровня `admin`. Токен из Secret типа `kubernetes.io/service-account-token` не истекает, поэтому его меняют по графику и сразу, как только кто-то, кто его видел, уходит из команды. Сама команда клиента завести себе такую учётную запись не может:',
      'A program cannot log in to Keycloak through a browser, so it needs a token. Every tenant has a [[cozy.tenant-service-account|service account]] `tenant-<path>` with the `super-admin` level in the tenant and all its descendants, but the `info` chart creates a Secret with its token only on a platform without Keycloak. Even there such permissions are too wide for a pipeline. So the platform team creates an account of its own for the pipeline, binds it to the role of the needed level, usually `cozy:tenant:admin`, and hands its kubeconfig straight to the pipeline’s secret store. Such a file is not handed out through tenantsecrets: anyone with the `use` level can read them, and any such staff member would get a token of the `admin` level. A token from a Secret of type `kubernetes.io/service-account-token` does not expire, so it is replaced on a schedule and at once when anyone who saw it leaves the team. The customer’s team cannot create such an account for itself:',
    ),
    figure('pipeline', PIPELINE),
    quiz('check-ci', 'cozy.q.c2-kc-ci'),
    text(
      'clusters',
      'Кластер Kubernetes клиента и Grafana его мониторинга тоже пускают людей через тот же realm `cozy`. За это отвечает поле `oidc.mode`: по умолчанию `None`, и тогда работает только статический kubeconfig администратора или пароль Grafana, а в режиме `System` кластер или Grafana получает свой клиент в realm `cozy`. Права внутри при этом выдают не группы тенанта, а список `oidc.users`: каждая запись с почтой и ролью `admin` или `view` становится в кластере ClusterRoleBinding на `cluster-admin` или на `view` соответственно, а в Grafana ролью в организации. Группа тенанта при этом служит пропуском: API-сервер кластера пускает только токен с одной из четырёх групп этого самого тенанта, `<пространство имён>-view`, `-use`, `-admin` или `-super-admin`, а наследование по дереву здесь не действует, поэтому член `tenant-vellum-super-admin` в кластер Nordline не войдёт. Чтобы пустить инженера клиента внутрь, его добавляют в группу тенанта, которому принадлежит кластер, и вписывают его почту в заказ кластера.',
      'A customer’s Kubernetes cluster and the Grafana of its monitoring can let people in through the same `cozy` realm. The field `oidc.mode` controls this: it is `None` by default, and then only the static administrator kubeconfig or the Grafana password works, while in `System` mode the cluster or Grafana gets a client of its own in the `cozy` realm. Permissions inside, though, come not from tenant groups but from the `oidc.users` list: each entry with an email and the role `admin` or `view` becomes a ClusterRoleBinding to `cluster-admin` or to `view` respectively in the cluster, and an organization role in Grafana. The tenant group still serves as a pass: the cluster’s API server lets in only a token with one of the four groups of exactly this tenant, `<namespace>-view`, `-use`, `-admin` or `-super-admin`, and inheritance down the tree does not apply here, so a member of `tenant-vellum-super-admin` does not get into Nordline’s cluster. To let a customer’s engineer inside, you put him into a group of the tenant that owns the cluster and write his email into the cluster order.',
    ),
    quiz('check-clusters', 'cozy.q.c2-kc-cluster'),
    summary(
      'Людям дают kubeconfig тенанта с входом через Keycloak, и права каждого определяет группа в токене. Программам платформенная команда заводит отдельную сервисную учётную запись с ролью нужного уровня и передаёт её kubeconfig прямо в хранилище секретов конвейера. Учётная запись тенанта `tenant-<путь>` для этого не годится: у неё уровень `super-admin`, а её токен есть только на платформе без Keycloak. Через tenantsecrets такой файл не отдают, потому что их читает любой сотрудник с уровнем `use`. В кластер клиента и в Grafana пускает тот же realm при `oidc.mode: System`, но права там выдаёт список `oidc.users`.',
      'People get the tenant kubeconfig with login through Keycloak, and the group in the token decides each person’s permissions. For programs the platform team creates a separate service account with the role of the needed level and hands its kubeconfig straight to the pipeline’s secret store. The tenant account `tenant-<path>` does not fit: it has the `super-admin` level, and its token exists only on a platform without Keycloak. Such a file is not handed out through tenantsecrets, because any staff member with the `use` level can read them. The same realm lets people into a customer’s cluster and Grafana with `oidc.mode: System`, but there permissions come from the `oidc.users` list.',
    ),
  ],
};
