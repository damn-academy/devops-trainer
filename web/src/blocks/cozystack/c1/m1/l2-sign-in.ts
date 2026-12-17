// Module 1, lesson 2 «Как войти: kubeconfig, токен и консоль». Three ways in:
// the console; a kubeconfig whose user runs `kubectl oidc-login get-token`
// against Keycloak (Secret kubeconfig-<namespace> of the info chart, rendered
// when OIDC is on); the token of the service account tenant-<name> (Secret
// <namespace> of type service-account-token). Both come through
// tenantsecrets, which use, admin and super-admin read. The service account
// tenant-academy is a subject of every tenant role binding, super-admin
// included. Sources: packages/extra/info/templates (kubeconfig.yaml,
// serviceaccount.yaml) and goldens transcripts 04 and 09.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, callout, figure, mcq, options, quiz, S, src, summary, text } from './shared';

export const SIGNIN_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-kubeconfig-repo',
    bi('Руководитель команды хочет положить kubeconfig тенанта из `tenantsecrets` (`kubeconfig-tenant-academy`) в общий репозиторий, чтобы новичкам не приходилось его искать. Что из этого следует?', 'The team lead wants to put the tenant kubeconfig from `tenantsecrets` (`kubeconfig-tenant-academy`) into the shared repository so that newcomers do not have to look for it. What follows from that?'),
    options(
      [bi('Ничего опасного: в файле нет ни пароля, ни токена, и каждый получит свои права после входа в Keycloak', 'Nothing dangerous: the file holds no password and no token, and everyone gets their own rights after signing in to Keycloak'), bi('В файле адрес API-сервера, сертификат центра сертификации и команда `kubectl oidc-login get-token`. Токен она получает при входе конкретного человека, и права определяет группа этого человека.', 'The file holds the API server address, the CA certificate and the command `kubectl oidc-login get-token`. That command gets a token when a particular person signs in, and that person’s group decides the rights.')],
      [bi('Любой, кто прочитает репозиторий, получит права администратора тенанта', 'Anyone who reads the repository gets tenant administrator rights'), bi('Так было бы с токеном сервисной учётной записи. В kubeconfig с входом через OIDC секрета нет.', 'That would be true of a service account token. A kubeconfig that signs in through OIDC holds no secret.')],
      [bi('Файл перестанет работать, как только его скопируют на другой компьютер', 'The file stops working once it is copied to another computer'), bi('Файл не привязан к компьютеру: на любом компьютере с установленным модулем `oidc-login` он попросит войти.', 'The file is not tied to a computer: on any computer with the `oidc-login` plugin installed it asks you to sign in.')],
    ),
    ['cozy.tenant-kubeconfig'],
  ),
  mcq(
    'cozy.q.c1-sa-token',
    bi('Конвейер CI команды должен заказывать базы для стендов без участия человека, и инженер берёт для него токен из секрета `tenant-academy` в `tenantsecrets`. Какие права получит конвейер?', 'The team’s CI pipeline must order databases for test stands with no person involved, and an engineer takes the token from the secret `tenant-academy` in `tenantsecrets` for it. What rights will the pipeline get?'),
    options(
      [bi('Права всех четырёх уровней, включая `super-admin`, в academy и его дочерних тенантах', 'The rights of all four levels, `super-admin` included, in academy and its child tenants'), bi('Сервисная учётная запись `tenant-academy` стоит в каждой привязке ролей тенанта, в том числе в `cozy:tenant:super-admin`. Храните этот токен как самый сильный ключ тенанта.', 'The service account `tenant-academy` is in every role binding of the tenant, `cozy:tenant:super-admin` included. Keep this token as the tenant’s strongest key.')],
      [bi('Только права `view`, потому что сервисным учётным записям заказ приложений в тенанте запрещён', 'Only `view` rights, because service accounts are not allowed to order applications in a tenant'), bi('Привязки ролей тенанта перечисляют `ServiceAccount:tenant-academy` и в `cozy:tenant:admin`, и в `cozy:tenant:super-admin`.', 'The tenant’s role bindings list `ServiceAccount:tenant-academy` in `cozy:tenant:admin` and in `cozy:tenant:super-admin` alike.')],
      [bi('Права того человека, который прочитал токен', 'The rights of the person who read the token'), bi('Токен принадлежит сервисной учётной записи, а не человеку: кто бы его ни прочитал, права у него одни.', 'The token belongs to a service account, not to a person: whoever read it, its rights are the same.')],
    ),
    ['cozy.tenant-kubeconfig', 'cozy.tenantsecrets'],
  ),
];

const TENANTSECRETS = `$ kubectl get tenantsecrets.core.cozystack.io -n tenant-academy
NAME                        TYPE                                  AGE
kubeconfig-tenant-academy   Opaque                                3m22s
postgres-orders.tenant-ca   Opaque                                2m42s
tenant-academy              kubernetes.io/service-account-token   3m22s`;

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

const BINDINGS = `$ kubectl get rolebindings -n tenant-academy -o json | jq -r '.items[] | [.metadata.name, .roleRef.name, ([.subjects[]? | .kind+":"+.name] | join(","))] | @tsv' | column -t
cozy:tenant:admin        cozy:tenant:admin        ServiceAccount:tenant-academy,Group:tenant-academy-admin,Group:tenant-academy-super-admin,ServiceAccount:tenant-root,Group:tenant-root-admin,Group:tenant-root-super-admin
cozy:tenant:super-admin  cozy:tenant:super-admin  ServiceAccount:tenant-academy,Group:tenant-academy-super-admin,ServiceAccount:tenant-root,Group:tenant-root-super-admin
…`;

export const signIn: Lesson = {
  id: `${BLOCK}.sign-in`,
  block: BLOCK,
  title: bi('Как войти: kubeconfig, токен и консоль', 'How to sign in: kubeconfig, token and console'),
  summary: bi(
    'В тенант входят тремя путями. Человек открывает консоль Cozystack в браузере или работает с kubectl по kubeconfig тенанта, который получает токен через вход в Keycloak (модуль kubelogin). Программе без человека, например конвейеру CI, нужен токен сервисной учётной записи тенанта, а у него права `super-admin`. Оба файла отдаёт `tenantsecrets`.',
    'There are three ways into a tenant. A person opens the Cozystack console in a browser or works with kubectl through the tenant kubeconfig, which gets a token by signing in to Keycloak (the kubelogin plugin). A program with no person behind it, such as a CI pipeline, needs the token of the tenant’s service account, which has `super-admin` rights. `tenantsecrets` serves both.',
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
      'В команду «Заказы» пришёл новый разработчик, и в первый день ему нужны две вещи: открыть консоль тенанта, чтобы посмотреть, что уже заказано, и настроить kubectl на ноутбуке. Через неделю команда подключит конвейер CI, который будет заказывать базы для стендов сам. У этих трёх задач разные способы входа, и урок разбирает, где взять каждый и чем они отличаются по безопасности.',
      'A new developer joined the Orders team, and on the first day they need two things: to open the tenant’s console to see what has already been ordered, and to set up kubectl on their laptop. A week later the team will connect a CI pipeline that orders databases for test stands by itself. These three tasks have different ways in, and the lesson shows where to get each one and how they differ in security.',
      'hook',
    ),
    text(
      'console',
      'Консоль Cozystack открывается в браузере по адресу, который дал администратор платформы. На платформе, где включён вход через Keycloak, человек входит своей учётной записью, и консоль показывает ему всё, что разрешает его уровень доступа: обзор тенанта со шкалами квоты, заказанные приложения, каталог Marketplace и, начиная с версии 1.8, журналы. Консоль принимает и токен: эталонные снимки экрана для курса записаны после входа по токену сервисной учётной записи тенанта.',
      'The Cozystack console opens in a browser at the address the platform administrator gave. On a platform with sign-in through Keycloak, a person signs in with their own account, and the console shows them what their access level allows: the tenant overview with quota gauges, the ordered applications, the Marketplace catalog and, since version 1.8, the logs. The console also accepts a token: the course’s reference screenshots were taken after signing in with the tenant’s service account token.',
    ),
    text(
      'tenantsecrets',
      'Файлы для kubectl лежат в `tenantsecrets`, которые читают уровни `use`, `admin` и `super-admin`. В эталонном тенанте academy их три: kubeconfig тенанта, сертификат центра сертификации базы `orders` и токен сервисной учётной записи с именем самого тенанта.',
      'The files for kubectl are in `tenantsecrets`, which the `use`, `admin` and `super-admin` levels read. The reference tenant academy has three of them: the tenant kubeconfig, the certificate authority of the database `orders`, and the token of the service account named after the tenant itself.',
    ),
    figure('tenantsecrets-out', TENANTSECRETS),
    text(
      'oidc',
      'Человеку нужен первый: [[cozy.tenant-kubeconfig|kubeconfig тенанта]] `kubeconfig-tenant-academy`. Его содержимое достают командой `kubectl get tenantsecrets -n tenant-academy kubeconfig-tenant-academy -o jsonpath=\'{.data.kubeconfig}\' | base64 -d`. Адрес API-сервера и сертификат в нём обычные, а пользователь описан не паролем и не токеном, а командой, которую kubectl запускает, когда ему нужен токен. Так этот фрагмент записан в чарте `info`, который создаёт файл:',
      'A person needs the first one: the [[cozy.tenant-kubeconfig|tenant kubeconfig]] `kubeconfig-tenant-academy`. Its content is read with `kubectl get tenantsecrets -n tenant-academy kubeconfig-tenant-academy -o jsonpath=\'{.data.kubeconfig}\' | base64 -d`. The API server address and the certificate in it are ordinary, while the user is described not by a password or a token but by a command that kubectl runs whenever it needs a token. This is how the chart `info`, which creates the file, writes that part:',
    ),
    figure('kubeconfig', KUBECONFIG, KUBECONFIG_EN),
    text(
      'oidc-login',
      'Команда `kubectl oidc-login` — модуль kubectl, который называется kubelogin и ставится отдельно, например через `kubectl krew install oidc-login`. При первом запросе он печатает адрес входа в Keycloak (флаг `--skip-open-browser` не даёт ему самому открыть браузер), человек входит своей учётной записью, и модуль сохраняет полученный токен до конца его срока. Права определяет группа человека в Keycloak, например `tenant-academy-admin`, поэтому в самом файле секрета нет, и его можно раздать всей команде.',
      'The command `kubectl oidc-login` is a kubectl plugin called kubelogin, installed separately, for example with `kubectl krew install oidc-login`. On the first request it prints a Keycloak sign-in address (the flag `--skip-open-browser` keeps it from opening a browser itself), the person signs in with their own account, and the plugin keeps the token it got until the token expires. The person’s group in Keycloak, such as `tenant-academy-admin`, decides the rights, so the file itself holds no secret and can be handed to the whole team.',
    ),
    quiz('check-kubeconfig', 'cozy.q.c1-kubeconfig-repo'),
    text(
      'token',
      'Конвейер CI не может войти в Keycloak в браузере, и ему нужен токен. Секрет `tenant-academy` типа `kubernetes.io/service-account-token` хранит токен сервисной учётной записи `tenant-academy`, а он достаётся командой `kubectl get tenantsecrets -n tenant-academy tenant-academy -o jsonpath=\'{.data.token}\' | base64 -d`. Перед тем как отдать этот токен конвейеру, посмотрите, в какие привязки ролей входит его учётная запись:',
      'A CI pipeline cannot sign in to Keycloak in a browser, so it needs a token. The secret `tenant-academy` of type `kubernetes.io/service-account-token` holds the token of the service account `tenant-academy`, which you read with `kubectl get tenantsecrets -n tenant-academy tenant-academy -o jsonpath=\'{.data.token}\' | base64 -d`. Before giving this token to a pipeline, look at which role bindings its account is in:',
    ),
    figure('bindings', BINDINGS),
    callout(
      'token-power',
      'warn',
      ['Токен тенанта открывает всё', 'The tenant token opens everything'],
      'Сервисная учётная запись `tenant-academy` стоит в каждой привязке ролей тенанта, в том числе в `cozy:tenant:super-admin`. Кто получил её токен, тот может удалить любую базу команды и создать дочерний тенант, а уйти из команды вместе с ним токен не может. Храните его только в хранилище секретов CI и не кладите в репозиторий.',
      'The service account `tenant-academy` is in every role binding of the tenant, `cozy:tenant:super-admin` included. Whoever has its token may delete any of the team’s databases and create a child tenant, and the token does not leave the team together with a person. Keep it only in the CI secret store and never put it into a repository.',
    ),
    quiz('check-token', 'cozy.q.c1-sa-token'),
    summary(
      'Человек входит в консоль Cozystack своей учётной записью или работает с kubectl по kubeconfig тенанта `kubeconfig-tenant-academy`. В этом файле нет секрета: команда `kubectl oidc-login get-token` получает токен при входе в Keycloak, и права определяет группа человека. Программе без человека нужен токен сервисной учётной записи из секрета `tenant-academy`, а у неё права всех уровней, включая `super-admin`. Оба файла отдаёт `tenantsecrets`, который читают уровни `use` и выше.',
      'A person signs in to the Cozystack console with their own account or works with kubectl through the tenant kubeconfig `kubeconfig-tenant-academy`. That file holds no secret: the command `kubectl oidc-login get-token` gets a token on sign-in to Keycloak, and the person’s group decides the rights. A program with no person needs the service account token from the secret `tenant-academy`, and that account has the rights of every level, `super-admin` included. `tenantsecrets` serves both, and the `use` level and above read it.',
    ),
  ],
};
