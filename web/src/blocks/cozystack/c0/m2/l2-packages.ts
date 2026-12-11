// Module 2, lesson 2 «Пакеты и Flux: как платформа ставит саму себя». The
// installer chart puts cozystack-operator into cozy-system; the operator
// installs Flux; the administrator's Package cozystack.cozystack-platform
// picks a variant; the platform chart creates the other Packages; each
// Package becomes HelmReleases from its PackageSource, and Flux installs them
// in the order of dependsOn. ApplicationDefinitions describe the catalog's
// kinds; who touches which layer. Practice on the real output of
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
      'Установка начинается с одного чарта и одного объекта Package, а всё остальное платформа выводит из них сама. Поэтому обновление Cozystack сводится к обновлению того же чарта: оператор и Flux доведут остальное до нового описания.',
      'The installation starts from one chart and one Package object, and the platform derives everything else from them. That is why upgrading Cozystack comes down to upgrading the same chart: the operator and Flux bring the rest up to the new description.',
    ),
    concepts: ['cozy.cozystack-operator', 'cozy.package', 'cozy.flux'],
  },
  mcq(
    'cozy.q.m2-variant',
    bi(
      'У команды платформы уже есть кластер Kubernetes от другого поставщика, с его хранилищем и сетью. Команда хочет добавить к нему только каталог управляемых баз данных Cozystack. Какой вариант платформы подходит?',
      'A platform team already has a Kubernetes cluster from another provider, with its storage and networking. The team wants to add only Cozystack’s catalog of managed databases to it. Which platform variant fits?',
    ),
    options(
      ['isp-hosted', bi('`isp-hosted` ставит приложения каталога на чужой кластер и не трогает хранилище, сеть и виртуализацию, которые там уже есть.', '`isp-hosted` installs the catalog applications on someone else’s cluster and leaves the storage, networking and virtualization that are already there alone.')],
      ['isp-full', bi('`isp-full` рассчитан на узлы с Talos и ставит собственные хранилище, сеть и виртуализацию.', '`isp-full` expects Talos nodes and installs its own storage, networking and virtualization.')],
      ['isp-full-generic', bi('`isp-full-generic` обходится без Talos, но всё равно ставит полный стек со своим хранилищем и сетью, а они в этом кластере уже есть.', '`isp-full-generic` does without Talos but still installs the full stack with its own storage and networking, which this cluster already has.')],
    ),
    ['cozy.variant'],
  ),
  mcq(
    'cozy.q.m2-generated',
    bi(
      'Администратор вывел пакеты платформы:\n\n```\n$ kubectl get packages.cozystack.io | head -20\nNAME                                        VARIANT          READY   STATUS\n...\ncozystack.cozystack-engine                  default          True    reconciliation succeeded, generated 5 helmrelease(s)\ncozystack.cozystack-platform                isp-full         True    reconciliation succeeded, generated 1 helmrelease(s)\n...\n```\n\nЧто означают слова `generated 5 helmrelease(s)` у пакета `cozystack.cozystack-engine`?',
      'An administrator listed the platform’s packages:\n\n```\n$ kubectl get packages.cozystack.io | head -20\nNAME                                        VARIANT          READY   STATUS\n...\ncozystack.cozystack-engine                  default          True    reconciliation succeeded, generated 5 helmrelease(s)\ncozystack.cozystack-platform                isp-full         True    reconciliation succeeded, generated 1 helmrelease(s)\n...\n```\n\nWhat do the words `generated 5 helmrelease(s)` mean for the package `cozystack.cozystack-engine`?',
    ),
    options(
      [bi('В варианте пакета пять компонентов, на каждый создан HelmRelease', 'The package’s variant has five components, each with a HelmRelease'), bi('PackageSource перечисляет компоненты варианта, а cozystack-operator создаёт по одному HelmRelease на компонент; ставит их Flux.', 'The PackageSource lists the variant’s components, and cozystack-operator creates one HelmRelease per component; Flux installs them.')],
      [bi('Пакет пять раз пытался установиться, и удалась только пятая попытка', 'The package tried to install five times, and only the fifth attempt succeeded'), bi('Число в статусе — это число созданных HelmRelease, а не число попыток. Неудачные попытки видны в условиях самих HelmRelease.', 'The number in the status is the number of HelmReleases created, not of attempts. Failed attempts show in the HelmReleases’ own conditions.')],
      [bi('У пакета пять вариантов, и все они установлены', 'The package has five variants, and all of them are installed'), bi('Package выбирает один вариант, его видно в столбце VARIANT: здесь это default.', 'A Package picks one variant, shown in the VARIANT column: here it is default.')],
    ),
    ['cozy.package', 'cozy.package-source'],
  ),
  {
    id: 'cozy.q.m2-who',
    kind: 'match',
    prompt: bi('Сопоставьте участника с тем, что он делает в установке Cozystack.', 'Match each participant with what it does in a Cozystack installation.'),
    pairs: [
      { id: 'admin', left: bi('администратор платформы', 'platform administrator'), right: bi('выбирает вариант и значения главного пакета, обновляет Cozystack и Talos', 'chooses the variant and the main package’s values, upgrades Cozystack and Talos') },
      { id: 'operator', left: 'cozystack-operator', right: bi('превращает пакеты в HelmRelease по их PackageSource', 'turns packages into HelmReleases according to their PackageSource') },
      { id: 'flux', left: 'Flux', right: bi('ставит и обновляет Helm-чарты в порядке зависимостей', 'installs and upgrades Helm charts in dependency order') },
      { id: 'team', left: bi('команда клиента', 'client team'), right: bi('заказывает приложения каталога в своём пространстве', 'orders catalog applications in its own space') },
    ],
    concepts: ['cozy.cozystack-operator', 'cozy.flux'],
  },
  mcq(
    'cozy.q.m2-appdef',
    bi(
      'Администратор посмотрел описание приложения `postgres`:\n\n```\n$ kubectl get applicationdefinitions postgres -o jsonpath=\'{.spec.application.kind}{" -> chart "}{.spec.release.chartRef}{"\\n"}{.spec.release.prefix}{"\\n"}\'\nPostgres -> chart {"kind":"ExternalArtifact","name":"cozystack-postgres-application-default-postgres","namespace":"cozy-system"}\npostgres-\n```\n\nКлиент заказал Postgres с именем `orders`. Как будет называться HelmRelease этого заказа?',
      'An administrator looked at the description of the `postgres` application:\n\n```\n$ kubectl get applicationdefinitions postgres -o jsonpath=\'{.spec.application.kind}{" -> chart "}{.spec.release.chartRef}{"\\n"}{.spec.release.prefix}{"\\n"}\'\nPostgres -> chart {"kind":"ExternalArtifact","name":"cozystack-postgres-application-default-postgres","namespace":"cozy-system"}\npostgres-\n```\n\nA client ordered Postgres named `orders`. What will the HelmRelease of this order be called?',
    ),
    options(
      ['postgres-orders', bi('Приставка из `spec.release.prefix` плюс имя заказа. В модуле 4 вы найдёте этот HelmRelease командой `kubectl get hr`.', 'The prefix from `spec.release.prefix` plus the order’s name. In module 4 you will find this HelmRelease with `kubectl get hr`.')],
      ['orders', bi('Это имя самого приложения `Postgres`, а HelmRelease получает к нему приставку.', 'That is the name of the `Postgres` application itself, and the HelmRelease adds a prefix to it.')],
      ['cozystack-postgres-application-default-postgres', bi('Так называется артефакт с чартом, общий для всех заказов Postgres, а не HelmRelease одного заказа.', 'That is the name of the chart artifact shared by every Postgres order, not of one order’s HelmRelease.')],
    ),
    ['cozy.application-definition'],
  ),
];

export const packages: Lesson = {
  id: `${C0}.packages`,
  block: C0,
  title: bi('Пакеты и Flux: как платформа ставит саму себя', 'Packages and Flux: how the platform installs itself'),
  summary: bi(
    'Установка Cozystack начинается с одного Helm-чарта, который запускает cozystack-operator, и одного объекта Package с вариантом платформы. Дальше оператор превращает пакеты в HelmRelease по их PackageSource, Flux ставит чарты в порядке зависимостей, а ApplicationDefinition описывают приложения каталога.',
    'A Cozystack installation starts from one Helm chart, which starts cozystack-operator, and one Package object with the platform variant. Then the operator turns packages into HelmReleases according to their PackageSource, Flux installs the charts in dependency order, and ApplicationDefinitions describe the catalog’s applications.',
  ),
  introduces: ['cozy.cozystack-operator', 'cozy.flux', 'cozy.package', 'cozy.package-source', 'cozy.variant', 'cozy.application-definition'],
  uses: ['cozy.cozystack', 'cozy.catalog', 'cozy.apps-api', 'cozy.console', 'cozy.talos', 'cozy.management-cluster', 'cozy.linstor', 'cozy.kubevirt', 'k8s.helm', 'k8s.helm-release', 'k8s.operator', 'k8s.crd', 'k8s.namespace'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.install, S.variants, S.packages, S.operator, S.flux, S.apps, S.api]),
  sections: [
    text(
      'hook',
      'Команда «Веллума» поставила Cozystack на три тестовых сервера и решила пересчитать, что установилось. Команда `kubectl get hr -A` вывела больше сотни строк: на эталонной установке курса их 121. Каждая строка описывает установку одного Helm-чарта, от сети и хранилища до консоли. Ставить столько чартов руками и в правильном порядке, а потом так же их обновлять, никто не захочет. В этом уроке вы разберёте, кто их ставит, в каком порядке и откуда платформа знает, что ставить.',
      'Vellum’s team installed Cozystack on three test servers and decided to count what got installed. `kubectl get hr -A` printed more than a hundred lines: on the course’s reference installation there are 121. Each line describes the installation of one Helm chart, from networking and storage to the console. Nobody wants to install that many charts by hand in the right order and then upgrade them the same way. In this lesson you find out who installs them, in which order, and how the platform knows what to install.',
      'hook',
    ),
    text(
      'operator',
      'Установка начинается с одного Helm-чарта `cozy-installer` ([урок о Helm](#/lesson/k8s-1.helm)). Он ставит в пространство имён `cozy-system` один [[k8s.operator|оператор]], [[cozy.cozystack-operator|cozystack-operator]]. На эталонной установке его образ выглядит так:\n\n```\n$ kubectl get deploy -n cozy-system cozystack-operator -o jsonpath=\'{.spec.template.spec.containers[0].image}{"\\n"}\'\nghcr.io/cozystack/cozystack/cozystack-operator:v1.8.0@sha256:9cd065d158b8c12f43b3ae63f2c235c4304da115edcc2ab215603952b22e0f27\n```\n\nЗапустившись, оператор ставит [[cozy.flux|Flux]], набор контроллеров для доставки конфигурации. Из Flux в этом курсе важен helm-controller, контроллер Helm: он ставит и обновляет Helm-чарты по объектам HelmRelease. Вы помните [[k8s.helm-release|релиз Helm]] из блока Kubernetes; HelmRelease — это тот же релиз, описанный объектом API, и контроллер раз за разом сверяет установленный чарт с описанием, как любой цикл согласования.\n\nПотом администратор создаёт один объект [[cozy.package|Package]] с именем `cozystack.cozystack-platform`. В нём он выбирает [[cozy.variant|вариант платформы]] и задаёт её основные значения: сети подов и сервисов, адрес, по которому опубликованы консоль и API. Так выглядит этот пакет на эталонной установке:\n\n```\n$ kubectl get packages.cozystack.io cozystack.cozystack-platform -o yaml | sed -n \'/^spec:/,$p\'\nspec:\n  components:\n    platform:\n      values:\n        networking:\n          joinCIDR: 100.64.0.0/16\n          podCIDR: 10.244.0.0/16\n          podGateway: 10.244.0.1\n          serviceCIDR: 10.96.0.0/16\n        publishing:\n          apiServerEndpoint: https://api.185-126-159-236.sslip.io:443\n          exposedServices:\n          - dashboard\n          - api\n          host: 185-126-159-236.sslip.io\n...\n  variant: isp-full\n```',
      'The installation starts from one Helm chart, `cozy-installer` ([the lesson on Helm](#/lesson/k8s-1.helm)). It puts one [[k8s.operator|operator]], [[cozy.cozystack-operator|cozystack-operator]], into the `cozy-system` namespace. On the reference installation its image looks like this:\n\n```\n$ kubectl get deploy -n cozy-system cozystack-operator -o jsonpath=\'{.spec.template.spec.containers[0].image}{"\\n"}\'\nghcr.io/cozystack/cozystack/cozystack-operator:v1.8.0@sha256:9cd065d158b8c12f43b3ae63f2c235c4304da115edcc2ab215603952b22e0f27\n```\n\nOnce started, the operator installs [[cozy.flux|Flux]], a set of controllers for delivering configuration. The part of Flux that matters in this course is helm-controller, Flux’s Helm controller: it installs and upgrades Helm charts from HelmRelease objects. You remember the [[k8s.helm-release|Helm release]] from the Kubernetes block; a HelmRelease is the same release described as an API object, and the controller compares the installed chart with the description again and again, like any reconcile loop.\n\nThen the administrator creates one [[cozy.package|Package]] object named `cozystack.cozystack-platform`. In it the administrator chooses the [[cozy.variant|platform variant]] and sets the platform’s main values: the pod and service networks and the address where the console and the API are published. This is the package on the reference installation:\n\n```\n$ kubectl get packages.cozystack.io cozystack.cozystack-platform -o yaml | sed -n \'/^spec:/,$p\'\nspec:\n  components:\n    platform:\n      values:\n        networking:\n          joinCIDR: 100.64.0.0/16\n          podCIDR: 10.244.0.0/16\n          podGateway: 10.244.0.1\n          serviceCIDR: 10.96.0.0/16\n        publishing:\n          apiServerEndpoint: https://api.185-126-159-236.sslip.io:443\n          exposedServices:\n          - dashboard\n          - api\n          host: 185-126-159-236.sslip.io\n...\n  variant: isp-full\n```',
    ),
    text(
      'sources',
      'Как оператор узнаёт, что ставить по этому пакету? Для каждого имени пакета в платформе есть [[cozy.package-source|PackageSource]], описание того, что можно установить под этим именем. В нём перечислены варианты, для каждого варианта компоненты, то есть Helm-чарты с пространствами имён, куда они ставятся, и зависимости от других пакетов. Например, PackageSource `cozystack.linstor` в варианте `default` состоит из трёх компонентов, `piraeus-operator-crds`, `piraeus-operator` и `linstor`, в пространстве имён `cozy-linstor` и зависит, среди прочего, от пакетов сети `cozystack.networking` и сертификатов `cozystack.cert-manager`: хранилище не ставится, пока нет сети и сертификатов.\n\nДальше пакеты разворачиваются цепочкой, и каждый порождает следующие. Пакет `cozystack.cozystack-platform` в варианте `isp-full` ставит чарт платформы, а тот создаёт остальные пакеты: сеть, хранилище, виртуализацию, операторы, приложения каталога. Оператор превращает каждый пакет в HelmRelease по компонентам выбранного варианта, и в столбце `STATUS` у пакета видно, сколько HelmRelease он породил. Flux ставит их, соблюдая поле `dependsOn`: релиз ждёт, пока те, от которых он зависит, станут готовы. Вот зависимость на эталонной установке: HelmRelease `monitoring` ставит мониторинг в корневое пространство платформы `tenant-root` (что это за пространство, рассказывает модуль 3) и ждёт оператора VictoriaMetrics.\n\n```\n$ kubectl get hr -n tenant-root monitoring -o jsonpath=\'{.spec.dependsOn}{"\\n"}\'\n[{"name":"victoria-metrics-operator","namespace":"cozy-victoria-metrics-operator"}]\n```',
      'How does the operator know what to install for a package? For every package name the platform has a [[cozy.package-source|PackageSource]], a description of what can be installed under that name. It lists the variants and, for each variant, the components, that is, the Helm charts with the namespaces they go into, and the dependencies on other packages. For example, the PackageSource `cozystack.linstor` in the `default` variant consists of three components, `piraeus-operator-crds`, `piraeus-operator` and `linstor`, in the `cozy-linstor` namespace, and depends, among others, on the networking package `cozystack.networking` and the certificates package `cozystack.cert-manager`: storage is not installed until networking and certificates are in place.\n\nThen the packages unfold in a chain, each producing the next ones. The package `cozystack.cozystack-platform` in the `isp-full` variant installs the platform chart, and that chart creates the other packages: networking, storage, virtualization, operators, catalog applications. The operator turns each package into HelmReleases from the components of the chosen variant, and the package’s `STATUS` column shows how many HelmReleases it produced. Flux installs them following the `dependsOn` field: a release waits until the ones it depends on are ready. Here is a dependency on the reference installation: the HelmRelease `monitoring` installs monitoring into the platform’s root space `tenant-root` (module 3 explains what that space is) and waits for the VictoriaMetrics operator.\n\n```\n$ kubectl get hr -n tenant-root monitoring -o jsonpath=\'{.spec.dependsOn}{"\\n"}\'\n[{"name":"victoria-metrics-operator","namespace":"cozy-victoria-metrics-operator"}]\n```',
    ),
    quiz('order-check', 'cozy.q.m2-install-order', 'cozy.q.m2-generated'),
    text(
      'variants',
      'Вариант главного пакета решает, какие слои из прошлого урока платформа поставит сама. В этом курсе вам встретятся два варианта. Вариант `isp-full` рассчитан на узлы с Talos и ставит всё: хранилище, сеть, виртуализацию и каталог; на нём работают эталонная установка и лабораторные курса. Вариант `isp-hosted` нужен, когда кластер с хранилищем и сетью уже есть у другого поставщика: он ставит только приложения каталога и не трогает нижние слои, поэтому виртуальных машин в нём нет. Остальные варианты рассчитаны на особые случаи, и их список собран в разделе «Подробнее» ниже.',
      'The main package’s variant decides which of the previous lesson’s layers the platform installs itself. Two variants appear in this course. The `isp-full` variant expects Talos nodes and installs everything: storage, networking, virtualization and the catalog; the reference installation and the course labs run on it. The `isp-hosted` variant is for when another provider already has a cluster with storage and networking: it installs only the catalog applications and leaves the lower layers alone, so it has no virtual machines. The other variants are meant for special cases and are listed under “More detail” below.',
    ),
    ...more(
      text(
        'variants-more',
        'Кроме `isp-full` и `isp-hosted`, в версии 1.8 есть ещё несколько вариантов платформы:\n\n| Вариант | Для чего он нужен |\n|---|---|\n| `isp-full-generic` | ставит то же, что `isp-full`, но на готовый кластер Kubernetes без Talos, например на k3s или kubeadm, и с сетью Cilium вместо пары Kube-OVN и Cilium |\n| `isp-slim`, `isp-slim-generic`, `isp-hosted-slim` | облегчённые варианты для небольших установок |\n| `default` | ставит только описания пакетов, из которых администратор собирает платформу сам |\n\nНа варианте `isp-full` отдельно выбирается сеть: `kubeovn-cilium` по умолчанию или экспериментальный `cozyplane`, появившийся в 1.8, на котором сетевая изоляция тенантов пока не действует.',
        'Besides `isp-full` and `isp-hosted`, version 1.8 has several more platform variants:\n\n| Variant | What it is for |\n|---|---|\n| `isp-full-generic` | installs the same as `isp-full`, but on an existing Kubernetes cluster without Talos, such as k3s or kubeadm, and with Cilium networking instead of the Kube-OVN and Cilium pair |\n| `isp-slim`, `isp-slim-generic`, `isp-hosted-slim` | lighter variants for small installations |\n| `default` | installs only the package descriptions, from which the administrator assembles the platform by hand |\n\nOn `isp-full` the network is chosen separately: `kubeovn-cilium` by default or the experimental `cozyplane`, added in 1.8, on which tenant network isolation does not work yet.',
      ),
    ),
    quiz('variant-check', 'cozy.q.m2-variant'),
    text(
      'appdef',
      'Среди пакетов, которые ставит платформа, есть особые: они кладут в кластер описания приложений каталога. Каждое такое описание — объект [[cozy.application-definition|ApplicationDefinition]] из группы `cozystack.io`, тот самый, который вы выводили списком в лабораторной модуля 1. В нём записаны имя вида в группе `apps.cozystack.io`, схема параметров, которые клиент может задать, Helm-чарт, который ставится при заказе, и приставка имени будущего HelmRelease. По этим описаниям cozystack-api обслуживает группу `apps.cozystack.io`, а консоль строит карточки каталога и формы заказа, поэтому новое приложение появляется в каталоге, как только появилось его описание. Заказ клиента тоже превращается в HelmRelease, и его ставит тот же Flux, что и саму платформу.\n\nТеперь видно, кто отвечает за какой слой. Администратор платформы отвечает за серверы, Talos и главный пакет: выбирает вариант, задаёт значения, обновляет Cozystack и Talos. Программа cozystack-operator и Flux ставят и держат в порядке всё, что описано пакетами, и человеку не нужно ставить чарты руками. Команда клиента работает только на верхнем слое: заказывает приложения каталога в своём пространстве и не видит ни пакетов, ни HelmRelease платформы.',
      'Among the packages the platform installs are special ones: they put the descriptions of the catalog applications into the cluster. Each description is an [[cozy.application-definition|ApplicationDefinition]] object from the `cozystack.io` group, the same one you listed in the module 1 lab. It holds the kind name in the `apps.cozystack.io` group, the schema of the parameters a client may set, the Helm chart installed on order, and the prefix of the future HelmRelease name. From these descriptions cozystack-api serves the `apps.cozystack.io` group, and the console builds the catalog cards and order forms, so a new application appears in the catalog as soon as its description appears. A client’s order also becomes a HelmRelease, installed by the same Flux that installs the platform itself.\n\nNow it is clear who is responsible for which layer. The platform administrator looks after the servers, Talos and the main package: choosing the variant, setting the values, and upgrading Cozystack and Talos. cozystack-operator and Flux install and maintain everything the packages describe, and no person has to install charts by hand. A client team works only on the top layer: it orders catalog applications in its own space and sees neither the packages nor the platform’s HelmReleases.',
    ),
    quiz('appdef-check', 'cozy.q.m2-appdef', 'cozy.q.m2-who'),
    ...more(
      text(
        'upgrade',
        'Такое устройство определяет и то, как обновляют Cozystack. Администратор проверяет состояние платформы, ставит новую версию того же чарта `cozy-installer` и проверяет состояние снова. Вместе с новым cozystack-operator в кластер попадают новые PackageSource, оператор пересоздаёт HelmRelease по новым описаниям, и Flux обновляет чарты в порядке зависимостей. Перед обновлением выполняются миграции; номер последней применённой миграции платформа хранит в ConfigMap `cozystack-version`, и на эталонной установке 1.8.0 это 65. Если установка пакета не продвигается, в условиях объекта Package обычно указана причина `DependenciesNotReady`, и искать неисправность нужно в тех пакетах, от которых он зависит. У самого HelmRelease, который ждёт релизы из своего `dependsOn`, Flux пишет похожую причину в единственном числе, `DependencyNotReady`.',
        'This design also defines how Cozystack is upgraded. The administrator checks the platform’s state, installs the new version of the same `cozy-installer` chart and checks the state again. The new cozystack-operator brings new PackageSources into the cluster, the operator recreates the HelmReleases from the new descriptions, and Flux upgrades the charts in dependency order. Migrations run before the upgrade; the platform keeps the number of the last applied migration in the `cozystack-version` ConfigMap, and on the 1.8.0 reference installation it is 65. If a package install makes no progress, the conditions of the Package object usually give the reason `DependenciesNotReady`, and the fault lies in the packages it depends on. On a HelmRelease that waits for the releases in its `dependsOn`, Flux writes a similar reason in the singular, `DependencyNotReady`.',
      ),
    ),
    text(
      'summary',
      'Cozystack ставит сам себя. Чарт `cozy-installer` запускает cozystack-operator, оператор ставит Flux, а администратор создаёт один Package с вариантом платформы. Дальше пакеты порождают другие пакеты, оператор превращает их в HelmRelease по описаниям PackageSource, а Flux ставит чарты в порядке `dependsOn`. ApplicationDefinition описывают приложения каталога, и по ним работают cozystack-api и консоль.',
      'Cozystack installs itself. The `cozy-installer` chart starts cozystack-operator, the operator installs Flux, and the administrator creates one Package with the platform variant. From there packages produce other packages, the operator turns them into HelmReleases from the PackageSource descriptions, and Flux installs the charts in `dependsOn` order. ApplicationDefinitions describe the catalog applications, and cozystack-api and the console work from them.',
      'review',
      ['Итог урока', 'Lesson summary'],
    ),
  ],
};
