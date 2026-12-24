// Module 11, lesson 1 «Git как единственное описание кластера». GitOps with Flux in the
// team's cluster front: `flux install` with source-controller and
// kustomize-controller, GitRepository and Kustomization, the reconcile loop
// that restores a manual change, suspend and resume, prune by the inventory in
// the Kustomization status and the annotation that protects a database, and
// the platform's orders applied from the same repository through
// `kubeConfig.secretRef`. Neither ready key of the tenant fits Flux (the tenant
// kubeconfig needs the exec plugin kubectl oidc-login, which kustomize-controller
// refuses by default; the token of the service account tenant-academy is in
// every tenant role binding, super-admin included), so in the course story
// Vellum's platform team makes, as for CI in module 1, a ServiceAccount flux in
// tenant-academy, a RoleBinding flux-admin to the ClusterRole cozy:tenant:admin
// and a Secret flux-kubeconfig labeled internal.cozystack.io/tenantresource=true,
// which the team reads through tenantsecrets.
// Facts: Flux v2 documentation (flux install, GitRepository v1,
// Kustomization v1: interval, path, prune with status.inventory, wait,
// targetNamespace, kubeConfig with the key `value` and exec plugins refused
// without --insecure-kubeconfig-exec, the labels kustomize.toolkit.fluxcd.io/name
// and /namespace, the annotation kustomize.toolkit.fluxcd.io/prune: disabled),
// the workshop lab 5, golden 09-access-levels.txt (role bindings, what the
// level admin may do), packages/system/cozystack-basics/templates/clusterroles.yaml
// (cozy:tenant:admin has no tenants, no helmreleases), packages/extra/info
// (kubeconfig.yaml with exec oidc-login, serviceaccount.yaml), cozystack-api
// 1.8.0 (application labels and annotations kept on the HelmRelease,
// pkg/registry/apps/application/rest.go). The repository URL is the in-tab Git
// server of the engine (http://git.lab/team.git).

import { bi } from '../../../../core/i18n';
import type { QuizItem } from '../../../../core/types';
import { S, figure, lesson, mcq, options, quiz, src, summary, text } from '../m10/shared';

export const GIT_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m11-branch',
    bi('Команда решила, что в кластер `front` должно попадать содержимое ветки `release`, а не `main`. Что нужно поменять?', 'The team decided that `front` cluster should get the contents of the `release` branch, not `main`. What has to change?'),
    options(
      [bi('Поле `spec.ref.branch` объекта GitRepository', 'The `spec.ref.branch` field of the GitRepository object'), bi('Ветку выбирает источник: GitRepository скачивает версию указанной ветки, а все Kustomization, которые на него ссылаются, получают эту же версию.', 'The source picks the branch: the GitRepository downloads the revision of the branch it names, and every Kustomization that refers to it gets that revision.')],
      [bi('Поле `spec.path` объекта Kustomization', 'The `spec.path` field of the Kustomization object'), bi('Поле `path` выбирает папку внутри уже скачанной версии, а не ветку.', 'The `path` field picks a directory inside the revision already downloaded, not a branch.')],
      [bi('Ключ команды `flux install`', 'A flag of the `flux install` command'), bi('`flux install` ставит контроллеры и о репозиториях ничего не знает.', '`flux install` installs the controllers and knows nothing about repositories.')],
      [bi('Поле `spec.interval` у объекта Kustomization `front-apps`', 'The `spec.interval` field of the Kustomization object `front-apps`'), bi('Интервал задаёт, как часто сверять кластер с Git, а не откуда брать манифесты.', 'The interval sets how often the cluster is compared with Git, not where the manifests come from.')],
    ),
    ['cozy.git-repository', 'cozy.flux-kustomization'],
  ),
  mcq(
    'cozy.q.c1-m11-drift',
    bi('Kustomization `front-apps` с интервалом в одну минуту применяет папку `front`, где у Deployment `web` записано `replicas: 2`. Ночью инженер выполнил `kubectl scale deployment web --replicas=5` в кластере `front`, сверку никто не приостанавливал. Сколько подов будет у Deployment `web` через две минуты?', 'The `front-apps` Kustomization with a one-minute interval applies the `front` directory, where the `web` Deployment has `replicas: 2`. At night an engineer ran `kubectl scale deployment web --replicas=5` in the `front` cluster, and nobody suspended the reconciliation. How many pods will Deployment `web` have two minutes later?'),
    options(
      [bi('Два, потому что при следующей сверке Flux вернёт значение из Git', 'Two, because at the next reconciliation Flux restores the value from Git'), bi('Поле `replicas` записано в Git, и kustomize-controller раз в интервал применяет манифест снова. Команда `kubectl scale` завершилась без ошибки, но её результат продержался только до сверки.', 'The `replicas` field is in Git, and kustomize-controller applies the manifest again once per interval. The `kubectl scale` command finished without an error, but its result lasted only until the reconciliation.')],
      [bi('Пять, потому что Flux применяет манифест только после нового коммита в Git', 'Five, because Flux applies a manifest only after a new commit lands in Git'), bi('Kustomization сверяет кластер с Git каждый интервал, даже когда в репозитории ничего не менялось.', 'A Kustomization compares the cluster with Git once per interval, even when nothing changed in the repository.')],
      [bi('Ноль: Flux удалит Deployment как изменённый вручную', 'Zero: Flux deletes the Deployment as changed by hand'), bi('Flux удаляет только объекты, файлы которых исчезли из Git, а изменённый объект возвращает к записанному состоянию.', 'Flux deletes only objects whose files left Git, and it brings a changed object back to the recorded state.')],
    ),
    ['cozy.flux-kustomization', 'cozy.gitops'],
  ),
  {
    id: 'cozy.q.c1-m11-rights',
    kind: 'multi',
    prompt: bi('Kustomization `platform` применяет папку `platform` репозитория в тенант academy по kubeconfig сервисной учётной записи `flux`, которую платформенная команда привязала к роли `cozy:tenant:admin`. Какие манифесты из этой папки Flux сможет применить?', 'The `platform` Kustomization applies the repository directory `platform` to the academy tenant with the kubeconfig of the service account `flux`, which the platform team bound to the `cozy:tenant:admin` role. Which manifests from this directory will Flux be able to apply?'),
    options: [
      { id: 'pg', text: bi('Postgres `audit`', 'Postgres `audit`'), correct: true, why: bi('Уровень `admin` заказывает и меняет приложения каталога, а Flux работает с правами учётной записи этого уровня.', 'The `admin` level orders and changes catalog applications, and Flux works with the permissions of an account at that level.') },
      { id: 'redis', text: bi('Redis `cache` с другим числом экземпляров', 'Redis `cache` with a different number of instances'), correct: true, why: bi('Изменение приложения каталога разрешено тому же уровню, что и заказ.', 'Changing a catalog application is allowed to the same level as ordering one.') },
      { id: 'tenant', text: bi('дочерний тенант `reports-team`', 'a child tenant `reports-team`'), why: bi('Дочерние тенанты создаёт только уровень `super-admin`, а у `flux` роль `cozy:tenant:admin`, поэтому Flux получит отказ.', 'Only the `super-admin` access level creates child tenants, while `flux` has the `cozy:tenant:admin` role, so the API server rejects Flux’s request.') },
      { id: 'hr', text: bi('HelmRelease `postgres-audit`', 'the HelmRelease `postgres-audit`'), why: bi('Ни один уровень доступа тенанта не может ни создать, ни прочитать HelmRelease: их создаёт cozystack-api из объектов приложений.', 'No tenant access level can create or even read a HelmRelease: cozystack-api creates them from application objects.') },
    ],
    concepts: ['cozy.platform-from-git', 'cozy.access-level'],
  },
  mcq(
    'cozy.q.c1-m11-prune',
    bi('В папке `platform` лежит манифест Postgres `orders` с рабочими данными, у Kustomization `platform` включён `prune: true`. Как сделать так, чтобы случайное удаление этого файла из репозитория не удалило базу, а остальные объекты папки, удалённые из Git, по-прежнему убирались из тенанта?', 'The `platform` directory holds the manifest of Postgres `orders` with production data, and the `platform` Kustomization has `prune: true`. How do you make sure that deleting this file from the repository by accident does not delete the database, while the other objects of the directory removed from Git are still removed from the tenant?'),
    options(
      [bi('Поставить базе аннотацию `kustomize.toolkit.fluxcd.io/prune: disabled`', 'Give the database the annotation `kustomize.toolkit.fluxcd.io/prune: disabled`'), bi('Объект с этой аннотацией Flux не удаляет, даже когда его файл исчез из Git, а остальные объекты папки продолжают удаляться как обычно.', 'Flux does not delete an object with this annotation even when its file left Git, while the other objects of the directory are still pruned as usual.')],
      [bi('Увеличить `interval` у Kustomization до суток, чтобы успеть вернуть файл в репозиторий', 'Raise the Kustomization’s `interval` to a day, to have time to bring the file back into the repository'), bi('Удаление случится позже, но при первой же сверке база всё равно пропадёт.', 'The deletion happens later, but the database is still gone at the first reconciliation.')],
      [bi('Выключить `prune` у всей Kustomization', 'Turn `prune` off for the whole Kustomization'), bi('Базу это сохранит, но в тенанте будут оставаться и все другие объекты, удалённые из Git, а условие требует их убирать.', 'This keeps the database, but every other object removed from Git stays in the tenant too, while the task requires removing them.')],
    ),
    ['cozy.flux-kustomization', 'cozy.platform-from-git'],
  ),
  mcq(
    'cozy.q.c1-m11-status',
    bi('Инженер закоммитил в ветку `main` новое число подов фронтенда и хочет, чтобы кластер `front` получил его сейчас, а не через интервал. Какая команда это сделает?', 'An engineer committed a new number of frontend pods to the `main` branch and wants cluster `front` to get it now rather than after the interval. Which command does that?'),
    options(
      [bi('`flux reconcile kustomization front-apps --with-source`', '`flux reconcile kustomization front-apps --with-source`'), bi('Ключ `--with-source` велит GitRepository сначала скачать свежую версию ветки, и уже её Kustomization применяет в кластер.', 'The `--with-source` flag makes the GitRepository download a fresh revision of the branch first, and the Kustomization applies that revision to the cluster.')],
      [bi('`flux reconcile kustomization front-apps`', '`flux reconcile kustomization front-apps`'), bi('Без ключа `--with-source` Kustomization применит версию, которую GitRepository скачал раньше, и нового коммита в ней может не оказаться.', 'Without `--with-source` the Kustomization applies the revision the GitRepository downloaded earlier, which may not contain the new commit.')],
      [bi('`flux get kustomizations`', '`flux get kustomizations`'), bi('Эта команда только показывает, какая версия применена и готова ли Kustomization, и ничего не запускает.', 'This command only shows which revision is applied and whether the Kustomization is ready, and starts nothing.')],
    ),
    ['cozy.flux-kustomization', 'cozy.git-repository'],
  ),
];

const FLUX = `apiVersion: source.toolkit.fluxcd.io/v1
kind: GitRepository
metadata:
  name: team
  namespace: flux-system
spec:
  interval: 1m
  url: http://git.lab/team.git
  ref:
    branch: main
---
apiVersion: kustomize.toolkit.fluxcd.io/v1
kind: Kustomization
metadata:
  name: front-apps
  namespace: flux-system
spec:
  interval: 1m
  path: ./front
  prune: true
  wait: true
  sourceRef:
    kind: GitRepository
    name: team`;

const DRIFT = `$ kubectl scale deployment web --replicas=5
deployment.apps/web scaled

$ kubectl get deployment web          # a minute later
NAME   READY   UP-TO-DATE   AVAILABLE   AGE
web    2/2     2            2           3h`;

const PLATFORM = `apiVersion: kustomize.toolkit.fluxcd.io/v1
kind: Kustomization
metadata:
  name: platform
  namespace: flux-system
spec:
  interval: 1m
  path: ./platform
  prune: true
  wait: true
  targetNamespace: tenant-academy
  kubeConfig:
    secretRef:
      name: academy-kubeconfig     # key "value": the kubeconfig of the service account flux
  sourceRef:
    kind: GitRepository
    name: team`;

const KEY = `$ kubectl get tenantsecrets -n tenant-academy flux-kubeconfig \\
    -o jsonpath='{.data.kubeconfig}' | base64 -d > flux.kubeconfig
$ kubectl --context front create secret generic academy-kubeconfig \\
    -n flux-system --from-file=value=flux.kubeconfig
secret/academy-kubeconfig created`;

const STATUS = `$ flux get sources git
$ flux get kustomizations
$ flux reconcile kustomization front-apps --with-source
$ flux suspend kustomization front-apps
$ flux resume kustomization front-apps`;

export const gitSource = lesson({
  slug: 'git-source',
  title: bi('Git как единственное описание кластера', 'Git as the source of truth'),
  summary: bi(
    'Flux в кластере тенанта скачивает репозиторий объектом GitRepository и применяет его папки объектами Kustomization, а раз в интервал возвращает прежние значения всего, что поменяли в обход Git. Тот же Flux с kubeconfig отдельной учётной записи уровня `admin` заказывает приложения платформы, поэтому база и фронтенд описаны в одном репозитории.',
    'Flux in the tenant cluster downloads the repository with a GitRepository object and applies its directories with Kustomization objects, and once per interval it restores whatever was changed outside Git. The same Flux, with the kubeconfig of a separate account at the `admin` level, orders platform applications, so the database and the frontend share one repository.',
  ),
  introduces: ['cozy.gitops', 'cozy.git-repository', 'cozy.flux-kustomization', 'cozy.platform-from-git'],
  uses: ['cozy.flux', 'cozy.tenant', 'cozy.application', 'cozy.access-level', 'cozy.tenant-kubeconfig', 'cozy.tenant-kubernetes', 'k8s.deployment', 'k8s.kubeconfig', 'k8s.secret', 'k8s.desired-state', 'k8s.helm-release'],
  minutes: 25,
  sources: src([S.fluxInstall, S.gitRepository, S.kustomization, S.fluxRemote, S.workshopGitops, S.tenantApp]),
  sections: [
    text(
      'hook',
      'В модуле 10 вы опубликовали фронтенд, применяя манифесты командой `kubectl apply`. Пока в кластере `front` работает один человек, этого хватает. Теперь там работают трое: один ночью во время сбоя поменял число подов, другой поправил Ingress, а третий не знает ни о том, ни о другом. Через месяц никто не ответит, почему настройки такие и какими они должны быть. В этом уроке репозиторий Git становится единственным местом, где записано, что должно работать в кластере `front` и в тенанте academy, а кластер сам приводит себя к записанному. После урока вы установите Flux в свой кластер, направите его на репозиторий команды и сможете объяснить, почему ручная правка в кластере через минуту пропадает.',
      'In module 10 you published the frontend by applying manifests with `kubectl apply`. While one person works in the `front` cluster, that is enough. Now three people work there: one changed the number of pods at night during an outage, another adjusted the Ingress, and the third knows about neither. In a month nobody will be able to say why the settings are what they are and what they should be. In this lesson the Git repository becomes the only place that records what should run in the `front` cluster and in the academy tenant, and the cluster brings itself to that record. After the lesson you will install Flux in your cluster, point it at the team’s repository and be able to explain why a manual change in the cluster disappears a minute later.',
      'hook',
    ),
    text(
      'idea',
      '[[cozy.flux|Flux]] вы уже встречали в курсе «Основы Cozystack»: его контроллер Helm устанавливает чарты всех приложений платформы по объектам HelmRelease. Сейчас вы поставите другие контроллеры того же Flux в свой кластер `front`, где вы администратор и платформу ни о чём просить не нужно.\n\nПодход, при котором желаемое состояние системы хранится в Git, а программа в кластере постоянно сверяет с ним настоящее состояние и устраняет расхождения, называют [[cozy.gitops|GitOps]]. Flux делит эту работу между двумя контроллерами. Контроллер источников (source-controller) по объекту [[cozy.git-repository|GitRepository]] раз в интервал скачивает свежую версию ветки и ничего не применяет. Контроллер kustomize-controller по объекту [[cozy.flux-kustomization|Kustomization]] берёт из скачанной версии одну папку и применяет её манифесты в кластер. Команда `flux install --components=source-controller,kustomize-controller` ставит в пространство имён `flux-system` только эти два контроллера. Курс описывает Flux 2.8, в котором Cozystack 1.8.0 поставляет свои контроллеры. Сам Flux после `flux install` в Git не записан, поэтому на рабочих кластерах его ставят командой `flux bootstrap`: она кладёт манифесты Flux в тот же репозиторий, и Flux обновляет себя из Git так же, как всё остальное. Учебный Git-сервер лабораторной открыт для чтения, а к закрытому репозиторию GitRepository подключается через Secret с ключом или токеном, который называют в поле `secretRef`. Для фронтенда команды оба объекта выглядят так:',
      'You already met [[cozy.flux|Flux]] in Cozystack Fundamentals: its Helm controller installs the charts of every platform application from HelmRelease objects. Now you will install other controllers of the same Flux into your `front` cluster, where you are the administrator and need nothing from the platform.\n\nThe approach in which the desired state of a system is kept in Git, while a program in the cluster keeps comparing the real state with it and removes any difference, is called [[cozy.gitops|GitOps]]. Flux splits this work between two controllers. The source-controller downloads a fresh revision of a branch once per interval, as a [[cozy.git-repository|GitRepository]] object tells it, and applies nothing. The kustomize-controller takes one directory of the downloaded revision, as a [[cozy.flux-kustomization|Kustomization]] object tells it, and applies its manifests to the cluster. The `flux install --components=source-controller,kustomize-controller` command installs only these two controllers into the `flux-system` namespace. The course describes Flux 2.8, whose controllers Cozystack 1.8.0 ships. After `flux install`, Flux itself is not recorded in Git, so production clusters get it with `flux bootstrap`: that command puts Flux’s manifests into the same repository, and Flux updates itself from Git like everything else. The lab’s training Git server is open for reading, while a GitRepository connects to a private repository through a Secret with a key or a token named in the `secretRef` field. For the team’s frontend the two objects look like this:',
    ),
    figure('flux', FLUX),
    text(
      'flux-fields',
      'GitRepository `team` раз в минуту скачивает ветку `main` из репозитория команды. Kustomization `front-apps` применяет из этой версии папку `front`, где лежат Deployment, Service и Ingress `web`. Поле `wait: true` велит считать применение законченным, только когда объекты стали готовы, поэтому условие Ready у Kustomization говорит, что фронтенд работает, а не только что манифесты отправлены.',
      'The `team` GitRepository downloads the `main` branch of the team’s repository every minute. The `front-apps` Kustomization applies the `front` directory of that revision, which holds Deployment, Service and the `web` Ingress. The `wait: true` field makes the apply count as finished only once the objects are ready, so the Ready condition of the Kustomization says that the frontend works, not just that the manifests were sent.',
    ),
    quiz('check-branch', 'cozy.q.c1-m11-branch'),
    text(
      'drift',
      'Сверка идёт не только после нового коммита. Раз в интервал kustomize-controller применяет манифесты снова, и если кто-то поменял в кластере поле, записанное в Git, Flux возвращает значение из Git. Инженер, который ночью увеличил Deployment `web` до пяти подов, увидит вот что:',
      'Reconciliation does not wait for a new commit. Every interval kustomize-controller applies the manifests again, and if someone changed a field in the cluster that is recorded in Git, Flux restores the value from Git. The engineer who scaled the `web` Deployment up to five pods at night will see this:',
    ),
    figure('drift-out', DRIFT.replace('# a minute later', '# через минуту'), DRIFT),
    text(
      'drift-why',
      'Ручную правку Flux не считает ошибкой и ни о чём не предупреждает: он приводит кластер к тому, что записано в Git. Поэтому срочную правку во время сбоя делают в три шага. Сначала сверку приостанавливают командой `flux suspend kustomization front-apps` и правят кластер. Затем вносят то же изменение в Git. В конце сверку возобновляют командой `flux resume kustomization front-apps`. Если забыть про последний шаг, Git перестанет описывать кластер, и следующий инженер снова не узнает, почему настройки такие.',
      'Flux does not treat a manual change as an error and gives no warning: it brings the cluster to what Git records. So an urgent change during an outage is made in three steps. First the reconciliation is suspended with `flux suspend kustomization front-apps`, and the cluster is changed. Then the same change goes into Git. Last, the reconciliation is resumed with `flux resume kustomization front-apps`. If the last step is forgotten, Git stops describing the cluster, and the next engineer again cannot tell why the settings are what they are.',
    ),
    quiz('check-drift', 'cozy.q.c1-m11-drift'),
    text(
      'platform',
      'Заказы платформы тоже можно хранить в Git. Приложение Cozystack — объект API `apps.cozystack.io`, поэтому Flux применяет манифест Postgres так же, как Deployment; нужно только направить его на API-сервер платформы, а не на кластер `front`. Для этого у Kustomization есть поле `kubeConfig.secretRef`. Оно называет Secret в кластере `front`, в ключе `value` которого лежит kubeconfig для API-сервера платформы. С ним [[cozy.platform-from-git|заказы платформы из Git]] проходят тот же путь, что и заказы из консоли: cozystack-api проверяет права и схему, создаёт HelmRelease, а дальше работает оператор приложения.',
      'Platform orders can live in Git too. A Cozystack application is an object of the `apps.cozystack.io` API, so Flux applies a Postgres manifest the same way as a Deployment; it only has to be pointed at the platform’s API server instead of the `front` cluster. The Kustomization field `kubeConfig.secretRef` does that. It names a Secret in the `front` cluster whose `value` key holds a kubeconfig for the platform’s API server. With it [[cozy.platform-from-git|platform orders from Git]] take the same path as orders from the console: cozystack-api checks the permissions and the schema and creates the HelmRelease, and then the application’s operator does its work.',
    ),
    figure('platform-yaml', PLATFORM.replace('# key "value": the kubeconfig of the service account flux', '# ключ "value": kubeconfig сервисного аккаунта flux'), PLATFORM),
    text(
      'platform-key',
      'Готовый [[cozy.tenant-kubeconfig|kubeconfig тенанта]] `kubeconfig-tenant-academy` из модуля 1 Flux не подходит. Он входит через Keycloak: токен для него получает плагин `kubectl oidc-login`, а kustomize-controller по умолчанию отказывается запускать команды из kubeconfig, поэтому Kustomization с этим файлом не станет Ready. Токена учётной записи `tenant-academy` на платформе «Веллума» нет, потому что вход через Keycloak включён, а там, где он есть, он даёт права всех уровней, включая `super-admin`. Поэтому для Flux команда поступает так же, как для конвейера CI в модуле 1: просит платформенную команду, и та создаёт в пространстве имён `tenant-academy` сервисную учётную запись `flux`, привязку ролей `flux-admin` к роли `cozy:tenant:admin` и секрет `flux-kubeconfig` с kubeconfig этой учётной записи и меткой `internal.cozystack.io/tenantresource=true`. Команда читает его через `tenantsecrets` и кладёт в Secret кластера `front`, на который ссылается Kustomization. В файле бессрочный токен с правами `admin` в тенанте, поэтому его локальную копию после этого удаляют, а в Git он не попадает никогда:',
      'The [[cozy.tenant-kubeconfig|tenant kubeconfig]] `kubeconfig-tenant-academy` from module 1 is not suitable for Flux. It signs in through Keycloak: the plugin `kubectl oidc-login` gets its token, and by default kustomize-controller does not run commands from a kubeconfig, so a Kustomization with this file never becomes Ready. The Vellum platform has no token of the service account `tenant-academy`, because sign-in through Keycloak is on, and where that token exists it carries the permissions of every level, `super-admin` included. So for Flux the team does what it did for the CI pipeline in module 1: it asks the platform team, which creates in the `tenant-academy` namespace a service account `flux`, a role binding `flux-admin` to the `cozy:tenant:admin` role, and a `flux-kubeconfig` secret with this account’s kubeconfig and the `internal.cozystack.io/tenantresource=true` label. The team reads it through `tenantsecrets` and puts it into the Secret of the `front` cluster that the Kustomization refers to. The file holds a token with no expiry and `admin` permissions in the tenant, so the local copy is deleted afterwards, and it never goes into Git:',
    ),
    figure('key-secret', KEY),
    text(
      'platform-rights',
      'Роль учётной записи ограничивает и то, что Flux может заказать. Kustomization `platform` заказывает и меняет приложения каталога, потому что это разрешено уровню `admin`. Дочерний тенант она создать не сможет, потому что это право есть только у уровня `super-admin`. Привязка `flux-admin` к тому же действует только в `tenant-academy`, поэтому в дочерний тенант `teama` Flux ничего не закажет, пока платформенная команда не создаст привязку и там. HelmRelease в папку `platform` класть бессмысленно, потому что ни один уровень доступа тенанта не может ни создать, ни прочитать HelmRelease, и cozystack-api создаёт их сам из объектов приложений.',
      'The account’s role also limits what Flux can order. The `platform` Kustomization orders and changes catalog applications, because the `admin` level is allowed to. It cannot create a child tenant: only the `super-admin` access level has that permission. The binding `flux-admin` also works only in `tenant-academy`, so Flux orders nothing in the child tenant `teama` until the platform team creates a binding there as well. Putting a HelmRelease into the `platform` directory makes no sense, because no tenant access level can create or even read a HelmRelease, and cozystack-api creates them itself from application objects.',
    ),
    quiz('check-rights', 'cozy.q.c1-m11-rights'),
    text(
      'secrets',
      'В Git попадает всё, что лежит в папке, поэтому паролей, токенов и ключей в репозиторий не кладут: его читает каждый, у кого есть к нему доступ, а история Git хранит файл и после того, как его удалили. Пароли баз в этой схеме через Git вообще не проходят. В манифесте Postgres перечислены только пользователи, поле `password` в нём платформа пропускает с предупреждением, а пароли команда выдаёт через Credentials API и сама записывает в Secret сервиса, как в модуле 3. Секрет `flux-kubeconfig` тоже существует только в кластере. Если секрет всё же нужно хранить рядом с манифестами, его кладут в репозиторий зашифрованным: kustomize-controller из Flux 2.8 расшифровывает файлы, зашифрованные программой SOPS, когда в объекте Kustomization задано поле `decryption` с `provider: sops` и ссылкой на Secret с ключом расшифровки. Сам этот ключ в Git не кладут.',
      'Git receives everything in the directory, so passwords, tokens and keys are not put into the repository: everyone with access to it can read it, and Git history keeps a file even after it was deleted. In this setup database passwords do not go through Git at all. The Postgres manifest lists only the users, the platform ignores a `password` field in it with a warning, and the team mints the passwords through the Credentials API and writes them into the service’s Secret itself, as in module 3. The `flux-kubeconfig` secret also exists only in the cluster. If a secret really has to live next to the manifests, it goes into the repository encrypted: the kustomize-controller of Flux 2.8 decrypts files encrypted with SOPS when the Kustomization object has a `decryption` field with `provider: sops` and a reference to a Secret that holds the decryption key. That key itself never goes into Git.',
    ),
    text(
      'prune',
      'Поле `prune: true` отвечает за обратный случай: что делать с объектом, файл которого удалили из репозитория. Flux запоминает созданные объекты в статусе Kustomization (`status.inventory`) и при сверке удаляет те, файлов которых в новой версии репозитория нет. Метки `kustomize.toolkit.fluxcd.io/name` и `kustomize.toolkit.fluxcd.io/namespace` подтверждают, что объект создал он, поэтому объекты, созданные руками, Flux не трогает. Cozystack сохраняет метки и аннотации приложения, поэтому так же удаляются и заказы платформы. Для базы это значит, что неосторожный коммит удалит приложение вместе с экземплярами и томами, то есть с данными. Базы, которые нельзя потерять, помечают аннотацией `kustomize.toolkit.fluxcd.io/prune: disabled`: объект с ней остаётся, даже когда его файл исчез из Git.',
      'The `prune: true` field covers the opposite case: what to do with an object whose file was deleted from the repository. Flux records the objects it created in the Kustomization status (`status.inventory`) and at a reconciliation deletes those whose files are missing from the new revision. The labels `kustomize.toolkit.fluxcd.io/name` and `kustomize.toolkit.fluxcd.io/namespace` confirm that it created the object, so Flux leaves objects created by hand alone. Cozystack keeps an application’s labels and annotations, so platform orders are pruned the same way. For a database this means that a careless commit deletes the application together with its instances and volumes, that is, with the data. Databases that must not be lost carry the annotation `kustomize.toolkit.fluxcd.io/prune: disabled`: an object with it stays even when its file has left Git.',
    ),
    quiz('check-prune', 'cozy.q.c1-m11-prune'),
    text(
      'status',
      'Состояние Flux удобно смотреть его собственной командой. `flux get sources git` показывает, какую версию скачал каждый GitRepository, а `flux get kustomizations` — какая версия применена и готова ли Kustomization. Чтобы не ждать интервала после коммита, сверку запускают сразу командой `flux reconcile` с ключом `--with-source`: он велит сначала скачать свежую версию из Git. Команды `suspend` и `resume` приостанавливают и возобновляют сверку:',
      'Flux’s own command is the handy way to see its state. `flux get sources git` shows which revision each GitRepository downloaded, and `flux get kustomizations` shows which revision is applied and whether the Kustomization is ready. To avoid waiting for the interval after a commit, a reconciliation is started at once with `flux reconcile` and the `--with-source` flag, which makes it download a fresh revision from Git first. The commands `suspend` and `resume` pause the reconciliation and bring it back:',
    ),
    figure('status-cmds', STATUS),
    quiz('check-status', 'cozy.q.c1-m11-status'),
    summary(
      'Flux в кластере тенанта скачивает репозиторий объектом GitRepository и применяет его папки объектами Kustomization. Раз в интервал он применяет их снова, поэтому изменение в обход Git действует только до следующей сверки, а срочную правку делают через `flux suspend`, коммит и `flux resume`, который возобновляет сверку. С `prune: true` Flux удаляет объекты, файлы которых исчезли из Git, и базы с ценными данными защищают аннотацией `kustomize.toolkit.fluxcd.io/prune: disabled`. Kustomization с `kubeConfig.secretRef` заказывает приложения платформы по kubeconfig учётной записи `flux` с ролью `cozy:tenant:admin`, которую заводит платформенная команда, так что фронтенд и базы команды описаны в одном репозитории.',
      'Flux in the tenant cluster downloads the repository with a GitRepository object and applies its directories with Kustomization objects. Every interval it applies them again, so a change made outside Git lasts only until the next reconciliation, and an urgent change goes through `flux suspend`, a commit and `flux resume`. With `prune: true` Flux deletes the objects whose files left Git, and databases with valuable data are protected by the annotation `kustomize.toolkit.fluxcd.io/prune: disabled`. A Kustomization with `kubeConfig.secretRef` orders platform applications with the kubeconfig of the `flux` account, which the platform team binds to the `cozy:tenant:admin` role, so the team’s frontend and databases are described in one repository.',
    ),
  ],
});
