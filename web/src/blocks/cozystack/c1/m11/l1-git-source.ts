// Module 11, lesson 1 «Git как источник правды». GitOps with Flux in the
// team's cluster front: `flux install` with source-controller and
// kustomize-controller, GitRepository and Kustomization, the reconcile loop
// that restores a manual change, suspend and resume, prune with its labels and
// the annotation that protects a database, and the platform's orders applied
// from the same repository through `kubeConfig.secretRef` with the rights of
// the tenant administrator.
// Facts: Flux v2 documentation (flux install, GitRepository v1,
// Kustomization v1: interval, path, prune, wait, targetNamespace, kubeConfig
// with the key `value`, the labels kustomize.toolkit.fluxcd.io/name and
// /namespace, the annotation kustomize.toolkit.fluxcd.io/prune: disabled), the
// workshop lab 5, golden 09-access-levels.txt (what the level admin may do),
// cozystack-api 1.8.0 (application labels kept and selectable,
// pkg/registry/apps/application/rest.go). The repository URL is the in-tab Git
// server of the engine (http://git.lab/team.git).

import { bi } from '../../../../core/i18n';
import type { QuizItem } from '../../../../core/types';
import { S, figure, lesson, mcq, more, options, quiz, src, summary, text } from '../m10/shared';

export const GIT_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m11-branch',
    bi('Команда решила, что в кластер `front` должно попадать содержимое ветки `release`, а не `main`. Что нужно поменять?', 'The team decided that cluster `front` should get the contents of the branch `release`, not `main`. What has to change?'),
    options(
      [bi('Поле `spec.ref.branch` объекта GitRepository', 'The field `spec.ref.branch` of the GitRepository object'), bi('Ветку выбирает источник: GitRepository скачивает версию указанной ветки, а все Kustomization, которые на него ссылаются, получают эту же версию.', 'The source picks the branch: the GitRepository downloads the revision of the branch it names, and every Kustomization that refers to it gets that revision.')],
      [bi('Поле `spec.path` объекта Kustomization', 'The field `spec.path` of the Kustomization object'), bi('Поле `path` выбирает папку внутри уже скачанной версии, а не ветку.', 'The field `path` picks a folder inside the revision already downloaded, not a branch.')],
      [bi('Ключ команды `flux install`', 'A flag of the command `flux install`'), bi('`flux install` ставит контроллеры и о репозиториях ничего не знает.', '`flux install` installs the controllers and knows nothing about repositories.')],
      [bi('Поле `spec.interval` у объекта Kustomization `front-apps`', 'The field `spec.interval` of the Kustomization object `front-apps`'), bi('Интервал задаёт, как часто сверять кластер с Git, а не откуда брать манифесты.', 'The interval sets how often the cluster is compared with Git, not where the manifests come from.')],
    ),
    ['cozy.git-repository', 'cozy.flux-kustomization'],
  ),
  mcq(
    'cozy.q.c1-m11-drift',
    bi('Kustomization `front-apps` с интервалом в одну минуту применяет папку `front`, где у Deployment `web` записано `replicas: 2`. Ночью инженер выполнил `kubectl scale deployment web --replicas=5` в кластере `front`, сверку никто не приостанавливал. Сколько подов будет у Deployment `web` через две минуты?', 'The Kustomization `front-apps` with a one-minute interval applies the folder `front`, where Deployment `web` has `replicas: 2`. At night an engineer ran `kubectl scale deployment web --replicas=5` in cluster `front`, and nobody suspended the reconciliation. How many pods will Deployment `web` have two minutes later?'),
    options(
      [bi('Два, потому что при следующей сверке Flux вернёт значение из Git', 'Two, because at the next reconciliation Flux restores the value from Git'), bi('Поле `replicas` записано в Git, и kustomize-controller раз в интервал применяет манифест снова. Команда `kubectl scale` завершилась без ошибки, но её результат продержался только до сверки.', 'The field `replicas` is in Git, and kustomize-controller applies the manifest again every interval. The command `kubectl scale` finished without an error, but its result lasted only until the reconciliation.')],
      [bi('Пять, потому что Flux применяет манифест только после нового коммита в Git', 'Five, because Flux applies a manifest only after a new commit lands in Git'), bi('Kustomization сверяет кластер с Git каждый интервал, даже когда в репозитории ничего не менялось.', 'A Kustomization compares the cluster with Git every interval, even when nothing changed in the repository.')],
      [bi('Ноль: Flux удалит Deployment как изменённый вручную', 'Zero: Flux deletes the Deployment as changed by hand'), bi('Flux удаляет только объекты, файлы которых исчезли из Git, а изменённый объект возвращает к записанному состоянию.', 'Flux deletes only objects whose files left Git, and it brings a changed object back to the recorded state.')],
    ),
    ['cozy.flux-kustomization', 'cozy.gitops'],
  ),
  {
    id: 'cozy.q.c1-m11-rights',
    kind: 'multi',
    prompt: bi('Kustomization `platform` применяет папку `platform` репозитория в тенант academy по kubeconfig его администратора с уровнем доступа `admin`. Какие манифесты из этой папки Flux сможет применить? Отметьте все верные варианты.', 'The Kustomization `platform` applies the repository folder `platform` to tenant academy with the kubeconfig of its administrator at the access level `admin`. Which manifests from this folder will Flux be able to apply? Select all that apply.'),
    options: [
      { id: 'pg', text: bi('Postgres `audit`', 'Postgres `audit`'), correct: true, why: bi('Уровень `admin` заказывает и меняет приложения каталога, а Flux работает с его правами.', 'The level `admin` orders and changes catalog applications, and Flux works with its rights.') },
      { id: 'redis', text: bi('Redis `cache` с другим числом экземпляров', 'Redis `cache` with a different number of instances'), correct: true, why: bi('Изменение приложения каталога разрешено тому же уровню, что и заказ.', 'Changing a catalog application is allowed to the same level as ordering one.') },
      { id: 'tenant', text: bi('дочерний тенант `reports-team`', 'a child tenant `reports-team`'), why: bi('Дочерние тенанты создаёт только уровень `super-admin`, и Flux с kubeconfig уровня `admin` получит отказ.', 'Only the level `super-admin` creates child tenants, and Flux with an `admin` kubeconfig gets a refusal.') },
      { id: 'hr', text: bi('HelmRelease `postgres-audit`', 'the HelmRelease `postgres-audit`'), why: bi('Ни один уровень доступа тенанта не работает с HelmRelease напрямую: их создаёт cozystack-api из объектов приложений.', 'No tenant access level works with HelmReleases directly: cozystack-api creates them from application objects.') },
    ],
    concepts: ['cozy.platform-from-git', 'cozy.access-level'],
  },
  mcq(
    'cozy.q.c1-m11-prune',
    bi('В папке `platform` лежит манифест Postgres `orders` с рабочими данными, у Kustomization `platform` включён `prune: true`. Как сделать так, чтобы случайное удаление этого файла из репозитория не удалило базу?', 'The folder `platform` holds the manifest of Postgres `orders` with production data, and the Kustomization `platform` has `prune: true`. How do you make sure that deleting this file from the repository by accident does not delete the database?'),
    options(
      [bi('Поставить в манифесте базы аннотацию `kustomize.toolkit.fluxcd.io/prune: disabled`', 'Put the annotation `kustomize.toolkit.fluxcd.io/prune: disabled` into the database’s manifest'), bi('Объект с этой аннотацией Flux не удаляет, даже когда его файл исчез из Git, а остальные объекты папки продолжают удаляться как обычно.', 'Flux does not delete an object with this annotation even when its file left Git, while the other objects of the folder are still pruned as usual.')],
      [bi('Увеличить `interval` у Kustomization до суток, чтобы успеть вернуть файл в репозиторий', 'Raise the Kustomization’s `interval` to a day, to have time to bring the file back into the repository'), bi('Удаление случится позже, но при первой же сверке база всё равно пропадёт.', 'The deletion happens later, but the database is still gone at the first reconciliation.')],
      [bi('Выключить `prune` у всей Kustomization', 'Turn `prune` off for the whole Kustomization'), bi('Тогда в кластере будут оставаться и все другие объекты, удалённые из Git, и Git перестанет описывать тенант целиком.', 'Then every other object removed from Git stays in the cluster too, and Git no longer describes the whole tenant.')],
    ),
    ['cozy.flux-kustomization', 'cozy.platform-from-git'],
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
      name: academy-kubeconfig     # key "value": the kubeconfig of tenant academy's administrator
  sourceRef:
    kind: GitRepository
    name: team`;

const STATUS = `$ flux get sources git
$ flux get kustomizations
$ flux reconcile kustomization front-apps --with-source
$ flux suspend kustomization front-apps
$ flux resume kustomization front-apps`;

export const gitSource = lesson({
  slug: 'git-source',
  title: bi('Git как источник правды', 'Git as the source of truth'),
  summary: bi(
    'Flux в кластере команды скачивает репозиторий объектом GitRepository и применяет его папки объектами Kustomization, а раз в интервал возвращает всё, что поменяли в обход Git. Тот же Flux с kubeconfig администратора тенанта заказывает приложения платформы, поэтому база и фронтенд описаны в одном репозитории.',
    'Flux in the team’s cluster downloads the repository with a GitRepository object and applies its folders with Kustomization objects, and every interval it restores whatever was changed bypassing Git. The same Flux with the tenant administrator’s kubeconfig orders platform applications, so the database and the frontend share one repository.',
  ),
  introduces: ['cozy.gitops', 'cozy.git-repository', 'cozy.flux-kustomization', 'cozy.platform-from-git'],
  uses: ['cozy.flux', 'cozy.tenant', 'cozy.application', 'cozy.access-level', 'cozy.tenant-kubernetes', 'k8s.deployment', 'k8s.kubeconfig', 'k8s.secret', 'k8s.desired-state', 'k8s.helm-release'],
  minutes: 25,
  sources: src([S.fluxInstall, S.gitRepository, S.kustomization, S.fluxRemote, S.workshopGitops, S.tenantApp]),
  sections: [
    text(
      'hook',
      'В модуле 10 вы опубликовали фронтенд, применяя манифесты командой `kubectl apply`. Пока в кластере `front` работает один человек, этого хватает. Теперь там работают трое: один ночью во время сбоя поменял число подов, другой поправил Ingress, а третий не знает ни о том, ни о другом. Через месяц никто не ответит, почему настройки такие и какими они должны быть. В этом уроке репозиторий Git становится единственным местом, где записано, что должно работать в кластере `front` и в тенанте academy, а кластер сам приводит себя к записанному. После урока вы установите Flux в свой кластер, направите его на репозиторий команды и сможете объяснить, почему ручная правка в кластере через минуту пропадает.',
      'In module 10 you published the frontend by applying manifests with `kubectl apply`. While one person works in cluster `front`, that is enough. Now three people work there: one changed the number of pods at night during an outage, another adjusted the Ingress, and the third knows about neither. In a month nobody will be able to say why the settings are what they are and what they should be. In this lesson the Git repository becomes the only place that records what should run in cluster `front` and in tenant academy, and the cluster brings itself to that record. After the lesson you will install Flux in your cluster, point it at the team’s repository and be able to explain why a manual change in the cluster disappears a minute later.',
      'hook',
    ),
    text(
      'idea',
      '[[cozy.flux|Flux]] вы уже встречали в курсе «Основы Cozystack»: его контроллер Helm устанавливает чарты всех приложений платформы по объектам HelmRelease. Сейчас вы поставите другие контроллеры того же Flux в свой кластер `front`, где вы администратор и платформу ни о чём просить не нужно.\n\nПодход, при котором желаемое состояние системы хранится в Git, а программа в кластере постоянно сверяет с ним настоящее состояние и устраняет расхождения, называют [[cozy.gitops|GitOps]]. Flux делит эту работу между двумя контроллерами. Контроллер источников (source-controller) по объекту [[cozy.git-repository|GitRepository]] раз в интервал скачивает свежую версию ветки и ничего не применяет. Контроллер kustomize-controller по объекту [[cozy.flux-kustomization|Kustomization]] берёт из скачанной версии одну папку и применяет её манифесты в кластер. Команда `flux install --components=source-controller,kustomize-controller` ставит в пространство имён `flux-system` только эти два контроллера. Для фронтенда команды оба объекта выглядят так:',
      'You already met [[cozy.flux|Flux]] in the course Cozystack Fundamentals: its Helm controller installs the charts of every platform application from HelmRelease objects. Now you will install other controllers of the same Flux into your cluster `front`, where you are the administrator and need nothing from the platform.\n\nThe approach in which the desired state of a system is kept in Git, while a program in the cluster keeps comparing the real state with it and removes any difference, is called [[cozy.gitops|GitOps]]. Flux splits this work between two controllers. The source-controller downloads a fresh revision of a branch every interval, as a [[cozy.git-repository|GitRepository]] object tells it, and applies nothing. The kustomize-controller takes one folder of the downloaded revision, as a [[cozy.flux-kustomization|Kustomization]] object tells it, and applies its manifests to the cluster. The command `flux install --components=source-controller,kustomize-controller` installs only these two controllers into the namespace `flux-system`. For the team’s frontend the two objects look like this:',
    ),
    figure('flux', FLUX),
    text(
      'flux-fields',
      'GitRepository `team` раз в минуту скачивает ветку `main` из репозитория команды. Kustomization `front-apps` применяет из этой версии папку `front`, где лежат Deployment, Service и Ingress `web`. Поле `wait: true` велит считать применение законченным, только когда объекты стали готовы, поэтому условие Ready у Kustomization говорит, что фронтенд работает, а не только что манифесты отправлены.',
      'The GitRepository `team` downloads the branch `main` of the team’s repository every minute. The Kustomization `front-apps` applies the folder `front` of that revision, which holds Deployment, Service and Ingress `web`. The field `wait: true` makes the apply count as finished only once the objects are ready, so the Ready condition of the Kustomization says that the frontend works, not just that the manifests were sent.',
    ),
    quiz('check-branch', 'cozy.q.c1-m11-branch'),
    text(
      'drift',
      'Сверка идёт не только после нового коммита. Раз в интервал kustomize-controller применяет манифесты снова, и если кто-то поменял в кластере поле, записанное в Git, Flux возвращает значение из Git. Инженер, который ночью увеличил Deployment `web` до пяти подов, увидит вот что:',
      'Reconciliation does not wait for a new commit. Every interval kustomize-controller applies the manifests again, and if someone changed a field in the cluster that is recorded in Git, Flux restores the value from Git. The engineer who scaled Deployment `web` up to five pods at night will see this:',
    ),
    figure('drift-out', DRIFT),
    text(
      'drift-why',
      'Ручную правку Flux не считает ошибкой и ни о чём не предупреждает: он приводит кластер к тому, что записано в Git. Поэтому срочную правку во время сбоя делают в три шага. Сначала сверку приостанавливают командой `flux suspend kustomization front-apps` и правят кластер. Затем вносят то же изменение в Git. В конце сверку возвращают командой `flux resume kustomization front-apps`. Если забыть про последний шаг, Git перестанет описывать кластер, и следующий инженер снова не узнает, почему настройки такие.',
      'Flux does not treat a manual change as an error and gives no warning: it brings the cluster to what Git records. So an urgent change during an outage is made in three steps. First the reconciliation is suspended with `flux suspend kustomization front-apps`, and the cluster is changed. Then the same change goes into Git. Last, the reconciliation is resumed with `flux resume kustomization front-apps`. If the last step is forgotten, Git stops describing the cluster, and the next engineer again cannot tell why the settings are what they are.',
    ),
    quiz('check-drift', 'cozy.q.c1-m11-drift'),
    text(
      'platform',
      'Заказы платформы тоже можно держать в Git. Приложение Cozystack — объект API `apps.cozystack.io`, поэтому Flux применяет манифест Postgres так же, как Deployment; нужно только направить его на API-сервер платформы, а не на кластер `front`. Для этого у Kustomization есть поле `kubeConfig.secretRef`. Оно называет Secret в кластере `front`, в ключе `value` которого лежит kubeconfig администратора тенанта academy. С этим kubeconfig Flux работает с правами администратора тенанта, и [[cozy.platform-from-git|заказы платформы из Git]] проходят тот же путь, что и заказы из консоли: cozystack-api проверяет права и схему, создаёт HelmRelease, а дальше работает оператор приложения.',
      'Platform orders can live in Git too. A Cozystack application is an object of the `apps.cozystack.io` API, so Flux applies a Postgres manifest the same way as a Deployment; it only has to be pointed at the platform’s API server instead of cluster `front`. The Kustomization field `kubeConfig.secretRef` does that. It names a Secret in cluster `front` whose key `value` holds the kubeconfig of tenant academy’s administrator. With this kubeconfig Flux works with the tenant administrator’s rights, and [[cozy.platform-from-git|platform orders from Git]] take the same path as orders from the console: cozystack-api checks the rights and the schema and creates the HelmRelease, and then the application’s operator does its work.',
    ),
    figure('platform-yaml', PLATFORM),
    text(
      'platform-rights',
      'Права тенанта ограничивают и то, что Flux может заказать. Kustomization `platform` заказывает и меняет приложения каталога, потому что это разрешено уровню `admin`. Дочерний тенант она создать не сможет, потому что это право есть только у уровня `super-admin`. HelmRelease в папку `platform` класть бессмысленно, потому что ни один уровень доступа тенанта не работает с HelmRelease напрямую, и cozystack-api создаёт их сам из объектов приложений.',
      'The tenant’s rights also limit what Flux can order. The Kustomization `platform` orders and changes catalog applications, because the level `admin` is allowed to. It cannot create a child tenant: only the level `super-admin` has that right. Putting a HelmRelease into the folder `platform` makes no sense, because no tenant access level works with HelmReleases directly, and cozystack-api creates them itself from application objects.',
    ),
    quiz('check-rights', 'cozy.q.c1-m11-rights'),
    text(
      'prune',
      'Поле `prune: true` замыкает круг в другую сторону. Flux помечает каждый созданный объект метками `kustomize.toolkit.fluxcd.io/name` и `kustomize.toolkit.fluxcd.io/namespace`, и если файл объекта исчез из репозитория, Flux удаляет помеченный объект из кластера; объекты, созданные руками, он не трогает. Cozystack хранит метки приложения и умеет выбирать приложения по ним, поэтому так же удаляются и заказы платформы. Для базы это значит, что неосторожный коммит удалит приложение вместе с экземплярами и томами, то есть с данными. Базы, которые нельзя потерять, помечают аннотацией `kustomize.toolkit.fluxcd.io/prune: disabled`: объект с ней остаётся, даже когда его файл исчез из Git.',
      'The field `prune: true` closes the loop the other way. Flux labels every object it creates with `kustomize.toolkit.fluxcd.io/name` and `kustomize.toolkit.fluxcd.io/namespace`, and when an object’s file leaves the repository, Flux deletes the labeled object from the cluster; it leaves objects created by hand alone. Cozystack keeps an application’s labels and can select applications by them, so platform orders are pruned the same way. For a database this means that a careless commit deletes the application together with its instances and volumes, that is, with the data. Databases that must not be lost carry the annotation `kustomize.toolkit.fluxcd.io/prune: disabled`: an object with it stays even when its file has left Git.',
    ),
    quiz('check-prune', 'cozy.q.c1-m11-prune'),
    ...more(
      text(
        'status',
        'Состояние Flux удобно смотреть его собственной командой. `flux get sources git` показывает, какую версию скачал каждый GitRepository, а `flux get kustomizations` — какая версия применена и готова ли Kustomization. Чтобы не ждать интервала после коммита, сверку запускают сразу командой `flux reconcile` с ключом `--with-source`: он велит сначала скачать свежую версию из Git. Команды `suspend` и `resume` приостанавливают и возвращают сверку:',
        'Flux’s own command is the handy way to see its state. `flux get sources git` shows which revision each GitRepository downloaded, and `flux get kustomizations` shows which revision is applied and whether the Kustomization is ready. To avoid waiting for the interval after a commit, a reconciliation is started at once with `flux reconcile` and the flag `--with-source`, which makes it download a fresh revision from Git first. The commands `suspend` and `resume` pause the reconciliation and bring it back:',
      ),
      figure('status-cmds', STATUS),
    ),
    summary(
      'Flux в кластере команды скачивает репозиторий объектом GitRepository и применяет его папки объектами Kustomization. Раз в интервал он применяет их снова, поэтому изменение в обход Git держится только до следующей сверки, а срочную правку делают через `flux suspend`, коммит и `flux resume`. С `prune: true` Flux удаляет объекты, файлы которых исчезли из Git, и базы с ценными данными защищают аннотацией `kustomize.toolkit.fluxcd.io/prune: disabled`. Kustomization с `kubeConfig.secretRef` заказывает приложения платформы с правами администратора тенанта, так что фронтенд и базы команды описаны в одном репозитории.',
      'Flux in the team’s cluster downloads the repository with a GitRepository object and applies its folders with Kustomization objects. Every interval it applies them again, so a change made bypassing Git lasts only until the next reconciliation, and an urgent change goes through `flux suspend`, a commit and `flux resume`. With `prune: true` Flux deletes the objects whose files left Git, and databases with valuable data are protected by the annotation `kustomize.toolkit.fluxcd.io/prune: disabled`. A Kustomization with `kubeConfig.secretRef` orders platform applications with the tenant administrator’s rights, so the team’s frontend and databases are described in one repository.',
    ),
  ],
});
