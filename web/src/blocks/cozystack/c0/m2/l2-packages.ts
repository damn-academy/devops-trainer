// Module 2, lesson 2 «Пакеты и Flux: как платформа ставит саму себя». The
// installer chart puts cozystack-operator into cozy-system; the operator
// installs Flux; the administrator's Package cozystack.cozystack-platform
// picks a variant; the platform chart creates the other Packages; each
// Package becomes HelmReleases from its PackageSource, and Flux installs them
// in the order of dependsOn. Variants and ApplicationDefinitions follow in
// lesson 3 (l3-variants.ts). Practice on the real output of
// cozystack/goldens/1.8.0/transcripts/01-platform-overview.txt.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { C0, S, VERIFIED, mcq, more, options, quiz, src, text } from '../m1/shared';

export const PACKAGES_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.m2-install-order',
    kind: 'order',
    prompt: bi('Расставьте шаги установки Cozystack в том порядке, в котором они происходят.', 'Put the steps of a Cozystack installation in the order in which they happen.'),
    steps: [
      { id: 'helm', text: bi('Администратор ставит Helm-чарт cozy-installer, и в cozy-system запускается cozystack-operator', 'The administrator installs the cozy-installer Helm chart, and cozystack-operator starts in cozy-system') },
      { id: 'flux', text: bi('cozystack-operator ставит Flux', 'cozystack-operator installs Flux') },
      { id: 'pkg', text: bi('Администратор создаёт Package cozystack.cozystack-platform с вариантом isp-full', 'The administrator creates the Package cozystack.cozystack-platform with the variant isp-full') },
      { id: 'more', text: bi('Чарт платформы создаёт остальные пакеты: сеть, хранилище, виртуализацию, операторы', 'The platform chart creates the other packages: networking, storage, virtualization, operators') },
      { id: 'hr', text: bi('Оператор превращает пакеты в HelmRelease, а Flux ставит чарты в порядке dependsOn', 'The operator turns the packages into HelmReleases, and Flux installs the charts in the order of dependsOn') },
    ],
    explain: bi(
      'Установка начинается с одного чарта и одного объекта Package, а всё остальное платформа выводит из них сама. Поэтому компоненты самой платформы обновляют новой версией того же чарта: оператор и Flux доведут остальные пакеты до нового описания. Talos Linux на серверах и Kubernetes кластера платформы обновляют отдельно, узел за узлом, и этот курс такое обновление не разбирает.',
      'The installation starts from one chart and one Package object, and the platform derives everything else from them. That is why the platform’s own components are upgraded with a new version of the same chart: the operator and Flux bring the other packages up to the new description. Talos Linux on the servers and the Kubernetes of the platform cluster are upgraded separately, node by node, and this course does not cover that upgrade.',
    ),
    concepts: ['cozy.cozystack-operator', 'cozy.package', 'cozy.flux'],
  },
  mcq(
    'cozy.q.m2-generated',
    bi(
      'Администратор вывел пакеты платформы:\n\n```\n$ kubectl get packages.cozystack.io | head -20\nNAME                                        VARIANT          READY   STATUS\n...\ncozystack.cozystack-engine                  default          True    reconciliation succeeded, generated 5 helmrelease(s)\ncozystack.cozystack-platform                isp-full         True    reconciliation succeeded, generated 1 helmrelease(s)\n...\n```\n\nЧто означают слова `generated 5 helmrelease(s)` у пакета `cozystack.cozystack-engine`?',
      'An administrator listed the platform’s packages:\n\n```\n$ kubectl get packages.cozystack.io | head -20\nNAME                                        VARIANT          READY   STATUS\n...\ncozystack.cozystack-engine                  default          True    reconciliation succeeded, generated 5 helmrelease(s)\ncozystack.cozystack-platform                isp-full         True    reconciliation succeeded, generated 1 helmrelease(s)\n...\n```\n\nWhat do the words `generated 5 helmrelease(s)` mean for the `cozystack.cozystack-engine` package?',
    ),
    options(
      [bi('В варианте пакета пять компонентов, на каждый создан HelmRelease', 'The package’s variant has five components, each with a HelmRelease'), bi('PackageSource перечисляет компоненты варианта, а cozystack-operator создаёт по одному HelmRelease на компонент; ставит их Flux.', 'The PackageSource lists the variant’s components, and cozystack-operator creates one HelmRelease per component; Flux installs them.')],
      [bi('Пакет пять раз пытался установиться, и удалась только пятая попытка', 'The package tried to install five times, and only the fifth attempt succeeded'), bi('Число в статусе — это число созданных HelmRelease, а не число попыток. Неудачные попытки видны в условиях самих HelmRelease.', 'The number in the status is the number of HelmReleases created, not of attempts. Failed attempts show in the HelmReleases’ own conditions.')],
      [bi('У пакета пять вариантов, и все они установлены', 'The package has five variants, and all of them are installed'), bi('Package выбирает один вариант, его видно в столбце VARIANT: здесь это default.', 'A Package picks one variant, shown in the VARIANT column: here it is default.')],
    ),
    ['cozy.package', 'cozy.package-source'],
  ),
];

export const packages: Lesson = {
  id: `${C0}.packages`,
  block: C0,
  title: bi('Пакеты и Flux: как платформа ставит саму себя', 'Packages and Flux: how the platform installs itself'),
  summary: bi(
    'Установка Cozystack начинается с одного Helm-чарта, который запускает cozystack-operator, и одного объекта Package с вариантом платформы. Дальше оператор превращает пакеты в HelmRelease по их PackageSource, а Flux ставит чарты в порядке зависимостей.',
    'A Cozystack installation starts from one Helm chart, which starts cozystack-operator, and one Package object with the platform variant. Then the operator turns packages into HelmReleases according to their PackageSource, and Flux installs the charts in dependency order.',
  ),
  introduces: ['cozy.package', 'cozy.cozystack-operator', 'cozy.flux', 'cozy.package-source'],
  uses: ['cozy.cozystack', 'cozy.catalog', 'cozy.apps-api', 'cozy.console', 'cozy.talos', 'cozy.management-cluster', 'cozy.linstor', 'cozy.kubevirt', 'k8s.helm', 'k8s.helm-release', 'k8s.operator', 'k8s.crd', 'k8s.namespace'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.install, S.packages, S.operator, S.flux]),
  sections: [
    text(
      'hook',
      'Команда «Веллума» поставила Cozystack на три тестовых сервера и решила пересчитать, что установилось. Команда `kubectl get hr -A` вывела больше сотни строк: на эталонной установке курса их 121. Каждая строка описывает установку одного Helm-чарта, от сети и хранилища до консоли. Ставить столько чартов руками и в правильном порядке, а потом так же их обновлять, никто не захочет. В этом уроке вы разберёте, кто их ставит, в каком порядке и откуда платформа знает, что ставить.',
      'Vellum’s team installed Cozystack on three test servers and decided to count what got installed. `kubectl get hr -A` printed more than a hundred lines: on the course’s reference installation there are 121. Each line describes the installation of one Helm chart, from networking and storage to the console. Nobody wants to install that many charts by hand in the right order and then upgrade them the same way. In this lesson you find out who installs them, in which order, and how the platform knows what to install.',
      'hook',
    ),
    text(
      'operator',
      'Установка начинается с одного Helm-чарта `cozy-installer` ([урок о Helm](/ru/lesson/k8s-1.helm)). Он ставит в пространство имён `cozy-system` один [[k8s.operator|оператор]], [[cozy.cozystack-operator|cozystack-operator]]. На эталонной установке его образ выглядит так:\n\n```\n$ kubectl get deploy -n cozy-system cozystack-operator -o jsonpath=\'{.spec.template.spec.containers[0].image}{"\\n"}\'\nghcr.io/cozystack/cozystack/cozystack-operator:v1.8.0@sha256:9cd065d158b8c12f43b3ae63f2c235c4304da115edcc2ab215603952b22e0f27\n```\n\nЗапустившись, оператор ставит [[cozy.flux|Flux]], набор контроллеров для доставки конфигурации. Из Flux в этом курсе важен helm-controller, контроллер Helm: он ставит и обновляет Helm-чарты по объектам HelmRelease. Helm-чарт, установленный в кластер, называют [[k8s.helm-release|релизом Helm]] ([урок о Helm](/ru/lesson/k8s-1.helm)); HelmRelease — это тот же релиз, описанный объектом API, и контроллер раз за разом сверяет установленный чарт с описанием, как любой цикл согласования.\n\nПотом администратор создаёт один объект [[cozy.package|Package]] с именем `cozystack.cozystack-platform`. В нём он выбирает вариант платформы, о котором рассказывает следующий урок, и задаёт её основные значения: сети подов и сервисов, адрес, по которому опубликованы консоль и API. Так выглядит этот пакет на эталонной установке:\n\n```\n$ kubectl get packages.cozystack.io cozystack.cozystack-platform -o yaml | sed -n \'/^spec:/,$p\'\nspec:\n  components:\n    platform:\n      values:\n        networking:\n          joinCIDR: 100.64.0.0/16\n          podCIDR: 10.244.0.0/16\n          podGateway: 10.244.0.1\n          serviceCIDR: 10.96.0.0/16\n        publishing:\n          apiServerEndpoint: https://api.example.org:443\n          exposedServices:\n          - dashboard\n          - api\n          host: example.org\n...\n  variant: isp-full\n```',
      'The installation starts from one Helm chart, `cozy-installer` ([the lesson on Helm](/en/lesson/k8s-1.helm)). It puts one [[k8s.operator|operator]], [[cozy.cozystack-operator|cozystack-operator]], into the `cozy-system` namespace. On the reference installation its image looks like this:\n\n```\n$ kubectl get deploy -n cozy-system cozystack-operator -o jsonpath=\'{.spec.template.spec.containers[0].image}{"\\n"}\'\nghcr.io/cozystack/cozystack/cozystack-operator:v1.8.0@sha256:9cd065d158b8c12f43b3ae63f2c235c4304da115edcc2ab215603952b22e0f27\n```\n\nOnce started, the operator installs [[cozy.flux|Flux]], a set of controllers for delivering configuration. The part of Flux that matters in this course is helm-controller, Flux’s Helm controller: it installs and upgrades Helm charts from HelmRelease objects. A Helm chart installed in a cluster is called a [[k8s.helm-release|Helm release]] ([the lesson on Helm](/en/lesson/k8s-1.helm)); a HelmRelease is the same release described as an API object, and the controller compares the installed chart with the description again and again, like any reconcile loop.\n\nThen the administrator creates one [[cozy.package|Package]] object named `cozystack.cozystack-platform`. In it the administrator chooses the platform variant, the subject of the next lesson, and sets the platform’s main values: the pod and service networks and the address where the console and the API are published. This is the package on the reference installation:\n\n```\n$ kubectl get packages.cozystack.io cozystack.cozystack-platform -o yaml | sed -n \'/^spec:/,$p\'\nspec:\n  components:\n    platform:\n      values:\n        networking:\n          joinCIDR: 100.64.0.0/16\n          podCIDR: 10.244.0.0/16\n          podGateway: 10.244.0.1\n          serviceCIDR: 10.96.0.0/16\n        publishing:\n          apiServerEndpoint: https://api.example.org:443\n          exposedServices:\n          - dashboard\n          - api\n          host: example.org\n...\n  variant: isp-full\n```',
    ),
    text(
      'sources',
      'Как оператор узнаёт, что ставить по этому пакету? Для каждого имени пакета в платформе есть [[cozy.package-source|PackageSource]], описание того, что можно установить под этим именем. В нём перечислены варианты, для каждого варианта компоненты, то есть Helm-чарты с пространствами имён, куда они ставятся, и зависимости от других пакетов. Например, PackageSource `cozystack.linstor` в варианте `default` состоит из трёх компонентов, `piraeus-operator-crds`, `piraeus-operator` и `linstor`, в пространстве имён `cozy-linstor` и зависит, среди прочего, от пакетов сети `cozystack.networking` и сертификатов `cozystack.cert-manager`: хранилище не ставится, пока нет сети и сертификатов.\n\nДальше пакеты разворачиваются цепочкой, и каждый порождает следующие. Пакет `cozystack.cozystack-platform` в варианте `isp-full` ставит чарт платформы, а тот создаёт остальные пакеты: сеть, хранилище, виртуализацию, операторы, приложения каталога. Оператор превращает каждый пакет в HelmRelease по компонентам выбранного варианта, и в столбце `STATUS` у пакета видно, сколько HelmRelease он породил. Flux ставит их, соблюдая поле `dependsOn`: релиз ждёт, пока те, от которых он зависит, станут готовы. Вот зависимость на эталонной установке: HelmRelease `monitoring` ставит мониторинг в корневое пространство платформы `tenant-root` (что это за пространство, рассказывает модуль 3) и ждёт оператора VictoriaMetrics.\n\n```\n$ kubectl get hr -n tenant-root monitoring -o jsonpath=\'{.spec.dependsOn}{"\\n"}\'\n[{"name":"victoria-metrics-operator","namespace":"cozy-victoria-metrics-operator"}]\n```',
      'How does the operator know what to install for a package? For every package name the platform has a [[cozy.package-source|PackageSource]], a description of what can be installed under that name. It lists the variants and, for each variant, the components, that is, the Helm charts with the namespaces they go into, and the dependencies on other packages. For example, the PackageSource `cozystack.linstor` in the `default` variant consists of three components, `piraeus-operator-crds`, `piraeus-operator` and `linstor`, in the `cozy-linstor` namespace, and depends, among others, on the networking package `cozystack.networking` and the certificates package `cozystack.cert-manager`: storage is not installed until networking and certificates are in place.\n\nThen the packages unfold in a chain, each producing the next ones. The `cozystack.cozystack-platform` package in the `isp-full` variant installs the platform chart, and that chart creates the other packages: networking, storage, virtualization, operators, catalog applications. The operator turns each package into HelmReleases from the components of the chosen variant, and the package’s `STATUS` column shows how many HelmReleases it produced. Flux installs them following the `dependsOn` field: a release waits until the ones it depends on are ready. Here is a dependency on the reference installation: the `monitoring` HelmRelease installs monitoring into the platform’s root space `tenant-root` (module 3 explains what that space is) and waits for the VictoriaMetrics operator.\n\n```\n$ kubectl get hr -n tenant-root monitoring -o jsonpath=\'{.spec.dependsOn}{"\\n"}\'\n[{"name":"victoria-metrics-operator","namespace":"cozy-victoria-metrics-operator"}]\n```',
    ),
    quiz('order-check', 'cozy.q.m2-install-order', 'cozy.q.m2-generated'),
    ...more(
      text(
        'upgrade',
        'Такое устройство определяет и то, как обновляют Cozystack. Администратор проверяет состояние платформы, ставит новую версию того же чарта `cozy-installer` и проверяет состояние снова. Вместе с новым cozystack-operator в кластер попадают новые PackageSource, оператор пересоздаёт HelmRelease по новым описаниям, и Flux обновляет чарты в порядке зависимостей. Перед обновлением выполняются миграции; номер последней применённой миграции платформа хранит в ConfigMap `cozystack-version`, и на эталонной установке 1.8.0 это 65. Если установка пакета не продвигается, в условиях объекта Package обычно указана причина `DependenciesNotReady`, и искать неисправность нужно в тех пакетах, от которых он зависит. У самого HelmRelease, который ждёт релизы из своего `dependsOn`, Flux пишет похожую причину в единственном числе, `DependencyNotReady`. Так обновляются компоненты самой платформы. Talos Linux на серверах обновляют отдельно, по одному узлу за раз, командой `talm upgrade`, и версию Kubernetes кластера платформы тоже меняют отдельно от чарта; этот курс такие обновления не разбирает: порядок описан в документации Cozystack, в разделе Upgrading Cozystack и в разделе об образах Talos из Image Factory.',
        'This design also defines how Cozystack is upgraded. The administrator checks the platform’s state, installs the new version of the same `cozy-installer` chart and checks the state again. The new cozystack-operator brings new PackageSources into the cluster, the operator recreates the HelmReleases from the new descriptions, and Flux upgrades the charts in dependency order. Migrations run before the upgrade; the platform keeps the number of the last applied migration in the `cozystack-version` ConfigMap, and on the 1.8.0 reference installation it is 65. If a package install makes no progress, the conditions of the Package object usually give the reason `DependenciesNotReady`, and the fault lies in the packages it depends on. On a HelmRelease that waits for the releases in its `dependsOn`, Flux writes a similar reason in the singular, `DependencyNotReady`. This is how the platform’s own components are upgraded. Talos Linux on the servers is upgraded separately, one node at a time, with `talm upgrade`, and the Kubernetes version of the platform cluster is also changed apart from the chart; this course does not cover these upgrades: the Cozystack documentation describes the procedure in its Upgrading Cozystack section and in the section on Talos images from Image Factory.',
      ),
    ),
    text(
      'summary',
      'Cozystack ставит сам себя. Чарт `cozy-installer` запускает cozystack-operator, оператор ставит Flux, а администратор создаёт один Package с вариантом платформы. Дальше пакеты порождают другие пакеты, оператор превращает их в HelmRelease по описаниям PackageSource, а Flux ставит чарты в порядке `dependsOn`. Какие слои поставит платформа и откуда берутся приложения каталога, разбирает следующий урок.',
      'Cozystack installs itself. The `cozy-installer` chart starts cozystack-operator, the operator installs Flux, and the administrator creates one Package with the platform variant. From there packages produce other packages, the operator turns them into HelmReleases from the PackageSource descriptions, and Flux installs the charts in `dependsOn` order. Which layers the platform installs and where the catalog applications come from is the subject of the next lesson.',
      'review',
      ['Итог урока', 'Lesson summary'],
    ),
  ],
};
