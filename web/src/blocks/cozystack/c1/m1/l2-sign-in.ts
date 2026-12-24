// Module 1, lesson 2 «Как войти: kubeconfig, токен и консоль». The platform
// of Vellum signs people in through Keycloak. Three ways in: the console with
// a Keycloak account; a kubeconfig whose user runs `kubectl oidc-login
// get-token` (Secret kubeconfig-<namespace> of the info chart); for a program,
// a ServiceAccount that the platform team creates in the tenant namespace and
// binds to a tenant level role, with its kubeconfig in a Secret labeled
// internal.cozystack.io/tenantresource=true, so that tenantsecrets serves it
// (pkg/registry/core/tenantsecret/rest.go). No tenant level creates
// ServiceAccounts or RoleBindings (cozystack-basics clusterroles.yaml). The
// token Secret tenant-<name> exists only when OIDC is off
// (packages/extra/info/templates/serviceaccount.yaml:1-2), and then the
// console takes that token (dashboard gatekeeper); the service account
// tenant-<name> is bound to cozy:tenant, which grants '*' on apps.cozystack.io.
// The reference transcript 04 was recorded with OIDC off: the figure below
// drops its line `tenant-academy kubernetes.io/service-account-token`.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, callout, figure, mcq, options, quiz, S, src, summary, text } from './shared';

export const SIGNIN_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-kubeconfig-repo',
    bi('Руководитель команды хочет положить kubeconfig тенанта из `tenantsecrets` (`kubeconfig-tenant-academy`) в общий репозиторий, чтобы новичкам не приходилось его искать. Что из этого следует?', 'The team lead wants to put the tenant kubeconfig from `tenantsecrets` (`kubeconfig-tenant-academy`) into the shared repository so that newcomers do not have to look for it. What follows from that?'),
    options(
      [bi('Ничего опасного: в файле нет ни пароля, ни токена, и каждый получит свои права после входа в Keycloak', 'Nothing dangerous: the file holds no password and no token, and everyone gets their own permissions after signing in to Keycloak'), bi('В файле адрес API-сервера, сертификат центра сертификации и команда `kubectl oidc-login get-token`. Токен она получает при входе конкретного человека, и права определяет группа этого человека.', 'The file holds the API server address, the CA certificate and the `kubectl oidc-login get-token` command. That command gets a token when a particular person signs in, and that person’s group decides the permissions.')],
      [bi('Любой, кто прочитает репозиторий, получит права администратора тенанта', 'Anyone who reads the repository gets tenant administrator permissions'), bi('Так было бы с токеном сервисной учётной записи. В kubeconfig с входом через OIDC секрета нет.', 'That would be true of a service account token. A kubeconfig that signs in through OIDC holds no secret.')],
      [bi('Файл перестанет работать, как только его скопируют на другой компьютер', 'The file stops working once it is copied to another computer'), bi('Файл не привязан к компьютеру: на любом компьютере с установленным плагином `oidc-login` он попросит войти.', 'The file is not tied to a computer: on any computer with the `oidc-login` plugin installed it asks you to sign in.')],
    ),
    ['cozy.tenant-kubeconfig'],
  ),
  mcq(
    'cozy.q.c1-signin-which-secret',
    bi('Новый разработчик видит в `tenantsecrets` тенанта academy секреты `kubeconfig-tenant-academy` и `postgres-orders.tenant-ca`. Какой из них нужен ему, чтобы настроить kubectl на ноутбуке?', 'A new developer sees two secrets in the `tenantsecrets` of the academy tenant: `kubeconfig-tenant-academy` and `postgres-orders.tenant-ca`. Which of them does the developer need to set up kubectl on a laptop?'),
    options(
      [bi('`kubeconfig-tenant-academy`, а второй пригодится клиентам базы `orders`', '`kubeconfig-tenant-academy`, while the other one is for the clients of the `orders` database'), bi('kubeconfig тенанта нужен kubectl. В секрете `postgres-orders.tenant-ca` лежит сертификат центра сертификации базы: по нему клиент базы проверяет, что подключился к её настоящему серверу, например с параметром `sslmode=verify-full`.', 'The tenant kubeconfig is the file for kubectl. The `postgres-orders.tenant-ca` secret holds the CA certificate of the database: a database client uses it to check that it reached the real server, for example with `sslmode=verify-full`.')],
      [bi('`postgres-orders.tenant-ca`, потому что kubectl проверяет им API-сервер', '`postgres-orders.tenant-ca`, because kubectl checks the API server with it'), bi('Сертификат API-сервера уже лежит в самом kubeconfig тенанта. Сертификат из `postgres-orders.tenant-ca` относится к базе `orders`, а не к API-серверу.', 'The API server’s certificate is already inside the tenant kubeconfig. The certificate in `postgres-orders.tenant-ca` belongs to the `orders` database, not to the API server.')],
      [bi('Оба сразу, потому что без сертификата базы kubeconfig тенанта не войдёт', 'Both at once: without the database certificate the tenant kubeconfig cannot sign in'), bi('kubeconfig тенанта входит через Keycloak и о базах ничего не знает. Сертификат базы нужен только программам, которые к ней подключаются.', 'The tenant kubeconfig signs in through Keycloak and knows nothing about databases. The database certificate is needed only by programs that connect to the database.')],
    ),
    ['cozy.tenantsecrets', 'cozy.tenant-kubeconfig'],
  ),
  mcq(
    'cozy.q.c1-sa-token',
    bi('Платформенная команда «Веллума» создала для конвейера CI сервисную учётную запись `ci` в пространстве имён `tenant-academy` и привязала её там к роли `cozy:tenant:admin`. Что сможет конвейер с kubeconfig этой учётной записи?', 'The Vellum platform team created a service account `ci` for the CI pipeline in the `tenant-academy` namespace and bound it there to the `cozy:tenant:admin` role. What can the pipeline do with this account’s kubeconfig?'),
    options(
      [bi('Заказывать, менять и удалять приложения в `tenant-academy`, но не в дочернем тенанте teama и без права создавать тенанты', 'Order, change and delete applications in `tenant-academy`, but not in the child tenant teama, and without creating tenants'), bi('Привязка ролей действует только в своём пространстве имён, а тенанты создаёт только уровень `super-admin`. Для заказов в teama платформенной команде пришлось бы создать вторую привязку в `tenant-academy-teama`.', 'A role binding works only in its own namespace, and only the `super-admin` access level creates tenants. For orders in teama the platform team would have to create a second binding in `tenant-academy-teama`.')],
      [bi('Всё то же, что администратор academy, который входит через Keycloak, включая заказы в teama', 'Everything that an academy administrator signing in through Keycloak can do, orders in teama included'), bi('Группа `tenant-academy-admin` записана в привязки ролей и academy, и его дочерних тенантов, а привязку учётной записи `ci` платформенная команда создала только в `tenant-academy`.', 'The `tenant-academy-admin` group is listed in the role bindings of academy and of its child tenants, while the platform team created the binding of the `ci` account only in `tenant-academy`.')],
      [bi('Права всех четырёх уровней, включая `super-admin`, как у токена `tenant-academy`', 'The permissions of all four levels, `super-admin` included, like the token `tenant-academy`'), bi('Такой токен чарт `info` создаёт, только когда вход через Keycloak выключен. Учётная запись `ci` получает только ту роль, к которой её привязали.', 'The `info` chart creates that token only when sign-in through Keycloak is off. The `ci` account gets only the role it is bound to.')],
      [bi('Права того человека, который скачал kubeconfig из `tenantsecrets`', 'The permissions of the person who downloaded the kubeconfig from `tenantsecrets`'), bi('В этом kubeconfig лежит токен сервисной учётной записи, а не команда входа: кто бы его ни прочитал, права у него одни.', 'This kubeconfig holds a service account token, not a sign-in command: whoever reads it, its permissions are the same.')],
    ),
    ['cozy.tenant-kubeconfig', 'cozy.tenantsecrets'],
  ),
];

const TENANTSECRETS = `$ kubectl get tenantsecrets.core.cozystack.io -n tenant-academy
NAME                        TYPE                                  AGE
kubeconfig-tenant-academy   Opaque                                3m22s
postgres-orders.tenant-ca   Opaque                                2m42s`;

/** The user part of packages/extra/info/templates/kubeconfig.yaml, as the chart writes it; the host names are placeholders of the template. */
const KUBECONFIG = `users:
- name: keycloak
  user:
    exec:
      apiVersion: client.authentication.k8s.io/v1beta1
      args:
      - oidc-login
      - get-token
      - --oidc-issuer-url=https://keycloak.<домен платформы>/realms/cozy
      - --oidc-client-id=kubernetes
      - --skip-open-browser
      command: kubectl`;

const KUBECONFIG_EN = KUBECONFIG.replace('<домен платформы>', '<platform domain>');

/** What the platform team applies in the tenant namespace for the pipeline: a ServiceAccount and its RoleBinding to a tenant level role (RBAC semantics; the roles are those of cozystack-basics). */
const BINDING = `apiVersion: v1
kind: ServiceAccount
metadata:
  name: ci
  namespace: tenant-academy
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: ci-admin
  namespace: tenant-academy
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: cozy:tenant:admin
subjects:
- kind: ServiceAccount
  name: ci
  namespace: tenant-academy`;

export const signIn: Lesson = {
  id: `${BLOCK}.sign-in`,
  block: BLOCK,
  title: bi('Как войти: kubeconfig, токен и консоль', 'How to sign in: kubeconfig, token and console'),
  summary: bi(
    'В тенант входят тремя путями. Человек открывает консоль Cozystack в браузере или работает с kubectl по kubeconfig тенанта, который получает токен через вход в Keycloak (плагин kubelogin). Программе без человека, например конвейеру CI, платформенная команда создаёт сервисную учётную запись с нужным уровнем доступа и кладёт её kubeconfig в секреты тенанта. Оба файла команда читает через `tenantsecrets`.',
    'There are three ways into a tenant. A person opens the Cozystack console in a browser or works with kubectl through the tenant kubeconfig, which gets a token by signing in to Keycloak (the kubelogin plugin). For a program with no person behind it, such as a CI pipeline, the platform team creates a service account with the access level it needs and puts its kubeconfig among the tenant’s secrets. The team reads both files through `tenantsecrets`.',
  ),
  introduces: ['cozy.tenant-kubeconfig'],
  uses: ['cozy.tenant', 'cozy.access-level', 'cozy.console', 'cozy.tenantsecrets', 'k8s.kubeconfig', 'k8s.oidc', 'k8s.serviceaccount', 'k8s.rbac'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.infoChart, S.tenantSecretsRest, S.roles, S.kubelogin, S.saTokens]),
  sections: [
    text(
      'hook',
      'В команду «Заказы» пришёл новый разработчик, и в первый день ему нужны две вещи: открыть консоль тенанта, чтобы посмотреть, что уже заказано, и настроить kubectl на ноутбуке. Через неделю команда подключит конвейер CI, который будет сам заказывать базы для тестовых стендов. У этих трёх задач разные способы входа, и урок разбирает, где взять каждый и чем они отличаются по безопасности.',
      'A new developer joined the Orders team, and on the first day they need two things: to open the tenant’s console to see what has already been ordered, and to set up kubectl on their laptop. A week later the team will connect a CI pipeline that orders databases for test environments by itself. These three tasks have different ways in, and the lesson shows where to get each one and how they differ in security.',
      'hook',
    ),
    text(
      'console',
      'Консоль Cozystack открывается в браузере по адресу, который дал администратор платформы. На платформе «Веллума» включён вход через Keycloak, поэтому человек входит своей учётной записью, и консоль показывает ему всё, что разрешает его уровень доступа: обзор тенанта со шкалами квоты, заказанные приложения, каталог Marketplace и, начиная с версии 1.8, журналы. Если вход через Keycloak на платформе выключен, консоль вместо этого просит токен сервисной учётной записи тенанта; так записаны эталонные снимки экрана курса.',
      'The Cozystack console opens in a browser at the address the platform administrator gave. The Vellum platform has sign-in through Keycloak turned on, so a person signs in with their own account, and the console shows them what their access level allows: the tenant overview with quota gauges, the ordered applications, the Marketplace catalog and, since version 1.8, the logs. If a platform has Keycloak sign-in turned off, the console asks for the token of the tenant’s service account instead; the course’s reference screenshots were taken that way.',
    ),
    text(
      'tenantsecrets',
      'Файлы для kubectl лежат в `tenantsecrets`, которые читают уровни `use`, `admin` и `super-admin`. В тенанте academy на платформе «Веллума» их пока два: kubeconfig тенанта и сертификат центра сертификации базы `orders`. На платформе без Keycloak там есть и третий секрет, `tenant-academy` с токеном сервисной учётной записи тенанта: чарт `info` создаёт его, только когда вход через Keycloak выключен, и у этой учётной записи права всех уровней, включая `super-admin`. Файл `kubeconfig-tenant-academy` чарт кладёт в обоих режимах, но без Keycloak войти по нему нельзя.',
      'The files for kubectl are in `tenantsecrets`, which the `use`, `admin` and `super-admin` levels read. In the academy tenant on the Vellum platform there are two of them so far: the tenant kubeconfig and the CA certificate of the `orders` database. On a platform without Keycloak there is a third secret as well, `tenant-academy`, with the token of the tenant’s service account: the `info` chart creates it only when sign-in through Keycloak is off, and that account has the permissions of every level, `super-admin` included. The chart writes the `kubeconfig-tenant-academy` file in both modes, but without Keycloak nobody can sign in with it.',
    ),
    figure('tenantsecrets-out', TENANTSECRETS),
    quiz('check-which-secret', 'cozy.q.c1-signin-which-secret'),
    text(
      'oidc',
      'Человеку нужен первый: [[cozy.tenant-kubeconfig|kubeconfig тенанта]] `kubeconfig-tenant-academy`. Его содержимое достают командой `kubectl get tenantsecrets -n tenant-academy kubeconfig-tenant-academy -o jsonpath=\'{.data.kubeconfig}\' | base64 -d`. Адрес API-сервера и сертификат в нём обычные, а пользователь описан не паролем и не токеном, а командой, которую kubectl запускает, когда ему нужен токен. Так этот фрагмент записан в чарте `info`, который создаёт файл:',
      'A person needs the first one: the [[cozy.tenant-kubeconfig|tenant kubeconfig]] `kubeconfig-tenant-academy`. Its content is read with `kubectl get tenantsecrets -n tenant-academy kubeconfig-tenant-academy -o jsonpath=\'{.data.kubeconfig}\' | base64 -d`. The API server address and the certificate in it are ordinary, while the user is described not by a password or a token but by a command that kubectl runs whenever it needs a token. This is how the `info` chart, which creates the file, writes that part:',
    ),
    figure('kubeconfig', KUBECONFIG, KUBECONFIG_EN),
    text(
      'oidc-login',
      'Команда `kubectl oidc-login` — плагин kubectl, который называется kubelogin и ставится отдельно, например через `kubectl krew install oidc-login`. При первом запросе он печатает адрес входа в Keycloak (флаг `--skip-open-browser` не даёт ему самому открыть браузер), человек входит своей учётной записью, и плагин сохраняет полученный токен до конца срока его действия. Права определяет группа человека в Keycloak, например `tenant-academy-admin`, поэтому в самом файле секрета нет, и его можно раздать всей команде.',
      'The `kubectl oidc-login` command is a kubectl plugin called kubelogin, installed separately, for example with `kubectl krew install oidc-login`. On the first request it prints a Keycloak sign-in address (the `--skip-open-browser` flag keeps it from opening a browser itself), the person signs in with their own account, and the plugin keeps the token it got until the token expires. The person’s group in Keycloak, such as `tenant-academy-admin`, decides the permissions, so the file itself holds no secret and can be handed to the whole team.',
    ),
    quiz('check-kubeconfig', 'cozy.q.c1-kubeconfig-repo'),
    text(
      'token',
      'Конвейер CI не может войти в Keycloak через браузер, поэтому ему нужен свой токен. Сервисную учётную запись для него команда сама не создаст: ни один уровень тенанта не создаёт объекты ServiceAccount и привязки ролей. Поэтому «Заказы» просят платформенную команду, и та делает в пространстве имён `tenant-academy` три вещи. Она создаёт сервисную учётную запись `ci`, привязывает её к роли того уровня, которого хватает конвейеру (для заказа баз это `cozy:tenant:admin`), и кладёт kubeconfig с токеном этой учётной записи в секрет `ci-kubeconfig` с меткой `internal.cozystack.io/tenantresource=true`, по которой секрет показывает `tenantsecrets`. Учётная запись и привязка выглядят так:',
      'A CI pipeline cannot sign in to Keycloak through a browser, so it needs a token of its own. The team cannot create a service account for it: no tenant level creates ServiceAccount objects or role bindings. So the Orders team asks the platform team, which does three things in the `tenant-academy` namespace. It creates a service account `ci`, binds it to the role of the level the pipeline needs (for ordering databases that is `cozy:tenant:admin`), and puts a kubeconfig with this account’s token into the `ci-kubeconfig` secret with the `internal.cozystack.io/tenantresource=true` label, by which `tenantsecrets` shows the secret. The account and the binding look like this:',
    ),
    figure('binding', BINDING),
    text(
      'ci-kubeconfig',
      'Команда читает этот файл так же, как kubeconfig тенанта: `kubectl get tenantsecrets -n tenant-academy ci-kubeconfig -o jsonpath=\'{.data.kubeconfig}\' | base64 -d`, и кладёт его в хранилище секретов CI. Привязка действует только в своём пространстве имён. Поэтому конвейер заказывает базы в `tenant-academy`, а в дочернем тенанте `tenant-academy-teama` получит Forbidden, пока платформенная команда не создаст там вторую привязку.',
      'The team reads this file the same way as the tenant kubeconfig, `kubectl get tenantsecrets -n tenant-academy ci-kubeconfig -o jsonpath=\'{.data.kubeconfig}\' | base64 -d`, and puts it into the CI secret store. A role binding works only in its own namespace. So the pipeline orders databases in `tenant-academy`, while in the child tenant `tenant-academy-teama` it gets Forbidden until the platform team creates a second binding there.',
    ),
    callout(
      'token-power',
      'warn',
      ['Токен конвейера работает без человека', 'The pipeline’s token works without a person'],
      'В отличие от kubeconfig тенанта, файл `ci-kubeconfig` сам даёт права: кто получил токен учётной записи `ci`, тот действует с уровнем `admin` и может удалить любую базу команды. Когда человек, видевший токен, уходит из команды, токен продолжает работать, пока платформенная команда его не заменит. Поэтому учётной записи дают наименьший уровень, которого хватает конвейеру, а файл хранят только в хранилище секретов CI и не кладут в репозиторий.',
      'Unlike the tenant kubeconfig, the `ci-kubeconfig` file grants permissions by itself: whoever has the token of the `ci` account acts with the `admin` level and may delete any of the team’s databases. When a person who saw the token leaves the team, the token keeps working until the platform team replaces it. So the account gets the lowest level that is enough for the pipeline, and the file is kept only in the CI secret store and never put into a repository.',
    ),
    quiz('check-token', 'cozy.q.c1-sa-token'),
    summary(
      'Человек входит в консоль Cozystack своей учётной записью или работает с kubectl по kubeconfig тенанта `kubeconfig-tenant-academy`. В этом файле нет секрета: команда `kubectl oidc-login get-token` получает токен при входе в Keycloak, и права определяет группа человека. Программе без человека платформенная команда создаёт сервисную учётную запись, привязывает её к роли нужного уровня в пространстве имён тенанта и кладёт её kubeconfig в секрет, который видно через `tenantsecrets`. Этот файл сам даёт права, поэтому его хранят только в хранилище секретов CI. Токен `tenant-academy` с правами всех уровней бывает только на платформе без Keycloak.',
      'A person signs in to the Cozystack console with their own account or works with kubectl through the tenant kubeconfig `kubeconfig-tenant-academy`. That file holds no secret: the `kubectl oidc-login get-token` command gets a token on sign-in to Keycloak, and the person’s group decides the permissions. For a program with no person, the platform team creates a service account, binds it to the role of the needed level in the tenant’s namespace and puts its kubeconfig into a secret that `tenantsecrets` shows. This file grants permissions by itself, so it is kept only in the CI secret store. The token `tenant-academy` with the permissions of every level exists only on a platform without Keycloak.',
    ),
  ],
};
