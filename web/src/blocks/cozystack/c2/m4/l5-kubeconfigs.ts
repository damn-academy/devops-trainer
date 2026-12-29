// Module 4, lesson 5 «Кубконфиги для людей и для программ». The tenant
// kubeconfig of a person (packages/extra/info/templates/kubeconfig.yaml: only
// with OIDC on, user keycloak through kubectl oidc-login get-token, client
// kubernetes), the tenant service account tenant-<path> and its token Secret
// (packages/extra/info/templates/serviceaccount.yaml: only with OIDC off),
// bound at super-admin in its namespace and below (stand-c2-2026-12-24/02), a
// narrower account for a pipeline made by the platform team, since a tenant
// admin may create neither service accounts nor RoleBindings, and shared
// through tenantsecrets with the label internal.cozystack.io/tenantresource
// (workshop-2026-12-23/13-access-checks.txt; course C1 modules 1 and 11);
// login to a tenant's Kubernetes cluster and Grafana through the same realm:
// oidc.mode None by default, System for the cozy realm, rights by the
// oidc.users list of e-mails and roles, not by tenant groups
// (packages/apps/kubernetes/values.yaml:397–404 and README oidc.users;
// packages/extra/monitoring/values.yaml:316 and README oidc.users).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c1Link, figure, mcq, options, quiz, S, src, summary, text } from '../shared';

export const KUBECONFIG_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-kc-ci',
    bi('Конвейер CI «Аналитики» должен заказывать приложения в её тенанте без человека. Платформа работает с Keycloak. Что вы ему дадите?', 'The Analytics CI pipeline has to order applications in its tenant without a person. The platform runs with Keycloak. What do you give it?'),
    options(
      [bi('Kubeconfig отдельной сервисной учётной записи, привязанной к `cozy:tenant:admin`, через tenantsecrets', 'The kubeconfig of a separate service account bound to `cozy:tenant:admin`, through tenantsecrets'), bi('Конвейеру нужен уровень `admin`, а не `super-admin`. Учётную запись и привязку создаёт платформенная команда, потому что администратор тенанта не может создавать ни то ни другое.', 'The pipeline needs the `admin` level, not `super-admin`. The platform team creates the account and the binding, because a tenant administrator may create neither.')],
      [bi('Файл `kubeconfig-tenant-vellum-analytics`, который тенант получает через tenantsecrets', 'The file `kubeconfig-tenant-vellum-analytics`, which the tenant gets through tenantsecrets'), bi('Этот файл получает токен через вход человека в Keycloak, и без браузера он работать не будет.', 'That file gets its token through a person’s login to Keycloak, and it does not work without a browser.')],
      [bi('Токен сервисной учётной записи самого тенанта `tenant-vellum-analytics`', 'The token of the tenant’s own service account `tenant-vellum-analytics`'), bi('Секрета с этим токеном при включённом Keycloak нет, а там, где он есть, он даёт уровень `super-admin` в тенанте и всех потомках.', 'With Keycloak on there is no Secret with this token, and where there is one it gives the `super-admin` level in the tenant and all descendants.')],
    ),
    ['cozy.tenant-service-account', 'cozy.tenant-kubeconfig'],
  ),
  mcq(
    'cozy.q.c2-kc-cluster',
    bi('У Nordline есть кластер Kubernetes `front` с `oidc.mode: System`. Администратор Nordline состоит в `tenant-vellum-nordline-super-admin` и просит права администратора внутри `front`. Что нужно сделать?', 'Nordline has a Kubernetes cluster `front` with `oidc.mode: System`. Nordline’s administrator is in `tenant-vellum-nordline-super-admin` and asks for administrator rights inside `front`. What needs to be done?'),
    options(
      [bi('Добавить его почту в `oidc.users` кластера с ролью `admin`', 'Add his e-mail to the cluster’s `oidc.users` with the role `admin`'), bi('Внутри кластера клиента права выдаёт список `oidc.users`: каждая запись становится ClusterRoleBinding на роль `cluster-admin` или `view` для пользователя с этой почтой.', 'Inside a customer’s cluster rights come from the `oidc.users` list: each entry becomes a ClusterRoleBinding to `cluster-admin` or `view` for the user with that e-mail.')],
      [bi('Ничего, группа `super-admin` тенанта действует и внутри кластера', 'Nothing, the tenant’s `super-admin` group also holds inside the cluster'), bi('Группы тенанта связаны RoleBinding платформы. У кластера клиента свой API-сервер со своим RBAC, и группы тенанта там ничего не дают.', 'Tenant groups are tied by the platform’s RoleBindings. A customer’s cluster has its own API server with its own RBAC, and tenant groups give nothing there.')],
      [bi('Положить его в группу `cozystack-cluster-admin`', 'Put him into the group `cozystack-cluster-admin`'), bi('Это группа администраторов всей платформы. Клиенту её не дают ни при каких условиях.', 'That is the group of the whole platform’s administrators. A customer never gets it.')],
    ),
    ['cozy.keycloak-realm', 'cozy.tenant-kubernetes'],
  ),
];

/** workshop-2026-12-23/13-access-checks.txt: what a tenant admin may not create, and how a pipeline's kubeconfig reaches tenantsecrets. */
const PIPELINE = `$ kubectl auth can-i create serviceaccounts -n tenant-cozycourse --as=erin@example.org --as-group=tenant-cozycourse-admin --as-group=system:authenticated
no
[exit code 1]

$ kubectl auth can-i create rolebindings -n tenant-cozycourse --as=erin@example.org --as-group=tenant-cozycourse-admin --as-group=system:authenticated
no
[exit code 1]

$ kubectl label secret -n tenant-cozycourse ci-kubeconfig internal.cozystack.io/tenantresource=true
secret/ci-kubeconfig labeled

$ kubectl get tenantsecrets -n tenant-cozycourse --as=erin@example.org --as-group=tenant-cozycourse-admin --as-group=system:authenticated | grep -E 'NAME|ci-'
NAME                                  TYPE     AGE
ci-kubeconfig                         Opaque   1s`;

export const kubeconfigs: Lesson = {
  id: `${BLOCK}.kubeconfigs`,
  block: BLOCK,
  title: bi('Кубконфиги для людей и для программ', 'Kubeconfigs for people and for programs'),
  summary: bi(
    'Человек входит по kubeconfig тенанта через Keycloak, а программе платформенная команда заводит свою сервисную учётную запись с нужным уровнем вместо всемогущей учётной записи тенанта. В кластер клиента и в его Grafana пускает тот же realm, но права там выдаёт список `oidc.users`, а не группы тенанта.',
    'A person logs in with the tenant kubeconfig through Keycloak, while for a program the platform team creates a service account of its own with the needed level instead of the all-powerful tenant account. The same realm lets people into a customer’s cluster and its Grafana, but there rights come from the `oidc.users` list, not from tenant groups.',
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
      'Сотрудникам «Аналитики» теперь нужен файл, с которым kubectl пойдёт на платформу, их конвейеру CI нужен свой, а инженер Nordline просит права внутри кластера Kubernetes клиента. Это три разных кубконфига, и у каждого свой способ входа и свой предел прав.',
      'Analytics staff now need a file with which kubectl goes to the platform, their CI pipeline needs one of its own, and Nordline’s engineer asks for rights inside the customer’s Kubernetes cluster. These are three different kubeconfigs, each with its own way of logging in and its own ceiling of rights.',
      'hook',
    ),
    text(
      'people',
      'Людям подходит [kubeconfig тенанта](' + c1Link('sign-in') + ') `kubeconfig-tenant-<путь>` из tenantsecrets. Чарт `info` кладёт его в тенант, только когда на платформе включён Keycloak, и пароля в нём нет: пользователь описан командой `kubectl oidc-login get-token`, которая открывает вход в realm `cozy` через клиент `kubernetes` и получает токен с группами человека. Файл одинаков для всех сотрудников тенанта, а права у каждого свои, потому что их определяет группа в токене. Читать tenantsecrets может уровень `use` и выше.',
      'People get the [tenant kubeconfig](' + c1Link('sign-in') + ') `kubeconfig-tenant-<path>` from tenantsecrets. The `info` chart puts it into the tenant only when Keycloak is on, and it holds no password: the user is described by the command `kubectl oidc-login get-token`, which opens a login to the `cozy` realm through the client `kubernetes` and gets a token with the person’s groups. The file is the same for all of the tenant’s staff, while each has their own rights, because the group in the token decides them. The `use` level and above may read tenantsecrets.',
    ),
    text(
      'programs',
      'Программа не умеет входить в Keycloak через браузер, поэтому ей нужен токен. У каждого тенанта есть [[cozy.tenant-service-account|сервисная учётная запись]] `tenant-<путь>` с уровнем `super-admin` в тенанте и во всех потомках, но секрет с её токеном чарт `info` создаёт только на платформе без Keycloak. Даже там конвейеру такие права велики. Поэтому платформенная команда заводит конвейеру свою учётную запись, привязывает её к роли нужного уровня, обычно `cozy:tenant:admin`, и кладёт её kubeconfig в Secret с меткой `internal.cozystack.io/tenantresource=true`, чтобы команда прочитала его через tenantsecrets. Сама команда этого сделать не может:',
      'A program cannot log in to Keycloak through a browser, so it needs a token. Every tenant has a [[cozy.tenant-service-account|service account]] `tenant-<path>` with the `super-admin` level in the tenant and all its descendants, but the `info` chart creates a Secret with its token only on a platform without Keycloak. Even there such rights are too wide for a pipeline. So the platform team creates an account of its own for the pipeline, binds it to the role of the needed level, usually `cozy:tenant:admin`, and puts its kubeconfig into a Secret with the label `internal.cozystack.io/tenantresource=true`, so that the team reads it through tenantsecrets. The team cannot do this itself:',
    ),
    figure('pipeline', PIPELINE),
    quiz('check-ci', 'cozy.q.c2-kc-ci'),
    text(
      'clusters',
      'Кластер Kubernetes клиента и Grafana его мониторинга умеют пускать людей через тот же realm `cozy`. За это отвечает поле `oidc.mode`: по умолчанию `None`, и тогда работает только статический kubeconfig администратора или пароль Grafana, а в режиме `System` кластер или Grafana получает свой клиент в realm `cozy`. Права внутри при этом выдают не группы тенанта, а список `oidc.users`: каждая запись с почтой и ролью становится в кластере ClusterRoleBinding на `cluster-admin` или `view`, а в Grafana ролью в организации. Поэтому, чтобы пустить инженера клиента внутрь, мало положить его в группу тенанта, нужно ещё вписать его почту в заказ кластера.',
      'A customer’s Kubernetes cluster and the Grafana of its monitoring can let people in through the same `cozy` realm. The field `oidc.mode` controls this: it is `None` by default, and then only the static administrator kubeconfig or the Grafana password works, while in `System` mode the cluster or Grafana gets a client of its own in the `cozy` realm. Rights inside, though, come not from tenant groups but from the `oidc.users` list: each entry with an e-mail and a role becomes a ClusterRoleBinding to `cluster-admin` or `view` in the cluster, and an organisation role in Grafana. So to let a customer’s engineer inside, putting him into a tenant group is not enough: his e-mail has to be written into the cluster order too.',
    ),
    quiz('check-clusters', 'cozy.q.c2-kc-cluster'),
    summary(
      'Людям дают kubeconfig тенанта с входом через Keycloak, и права каждого определяет группа в токене. Программам платформенная команда заводит свою сервисную учётную запись с ролью нужного уровня и отдаёт её kubeconfig через tenantsecrets, потому что учётная запись тенанта `tenant-<путь>` имеет уровень `super-admin`, а её токен есть только на платформе без Keycloak. В кластер клиента и в Grafana пускает тот же realm при `oidc.mode: System`, но права там выдаёт список `oidc.users`.',
      'People get the tenant kubeconfig with login through Keycloak, and each person’s rights are decided by the group in the token. For programs the platform team creates a service account of their own with the role of the needed level and hands out its kubeconfig through tenantsecrets, because the tenant account `tenant-<path>` has the `super-admin` level and its token exists only on a platform without Keycloak. The same realm lets people into a customer’s cluster and Grafana with `oidc.mode: System`, but there rights come from the `oidc.users` list.',
    ),
  ],
};
