// Module 2, lesson 3 «Варианты платформы и каталог приложений». The variant
// of the main package decides which layers the platform installs itself
// (isp-full, isp-full-generic, isp-hosted, the slim variants); the catalog
// applications are described by ApplicationDefinitions, from which
// cozystack-api serves the apps.cozystack.io group and the console builds its
// cards; who is responsible for which layer. Split out of the lesson on
// packages so that each lesson introduces no more than four concepts.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { C0, S, VERIFIED, mcq, more, options, quiz, src, text } from '../m1/shared';

export const VARIANTS_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.m2-variant',
    bi(
      'У платформенной команды уже есть кластер Kubernetes от другого поставщика, с его хранилищем и сетью. Команда хочет добавить к нему только каталог управляемых баз данных Cozystack. Какой вариант платформы подходит?',
      'A platform team already has a Kubernetes cluster from another provider, with its storage and networking. The team wants to add only Cozystack’s catalog of managed databases to it. Which platform variant fits?',
    ),
    options(
      ['isp-hosted', bi('`isp-hosted` ставит приложения каталога на чужой кластер и не трогает хранилище, сеть и виртуализацию, которые там уже есть.', '`isp-hosted` installs the catalog applications on someone else’s cluster and leaves the storage, networking and virtualization that are already there alone.')],
      ['isp-full', bi('`isp-full` рассчитан на узлы с Talos и ставит собственные хранилище, сеть и виртуализацию.', '`isp-full` expects Talos nodes and installs its own storage, networking and virtualization.')],
      ['isp-full-generic', bi('`isp-full-generic` обходится без Talos, но всё равно ставит полный стек со своим хранилищем и сетью, а они в этом кластере уже есть.', '`isp-full-generic` does without Talos but still installs the full stack with its own storage and networking, which this cluster already has.')],
    ),
    ['cozy.variant'],
  ),
  {
    id: 'cozy.q.m2-variant-match',
    kind: 'match',
    prompt: bi('Сопоставьте установку с вариантом платформы, который ей подходит.', 'Match each installation with the platform variant that suits it.'),
    pairs: [
      { id: 'full', left: bi('три своих сервера, на которые загрузят Talos, и нужны машины, базы и кластеры Kubernetes', 'three servers of your own that will boot Talos, with machines, databases and Kubernetes clusters needed'), right: 'isp-full' },
      { id: 'generic', left: bi('готовый кластер kubeadm без Talos, на который нужно поставить весь стек Cozystack со своими хранилищем и сетью', 'an existing kubeadm cluster without Talos that needs the whole Cozystack stack with its own storage and networking'), right: 'isp-full-generic' },
      { id: 'hosted', left: bi('кластер другого поставщика со своими хранилищем и сетью, к которому нужен только каталог баз данных', 'another provider’s cluster with its own storage and networking that needs only the database catalog'), right: 'isp-hosted' },
      { id: 'slim', left: bi('небольшая площадка на Talos, где хватит базовой платформы с сетью на одном Cilium', 'a small Talos site where the base platform with networking on Cilium alone is enough'), right: 'isp-slim' },
    ],
    explain: bi(
      'Варианты отличаются тем, какие слои платформа ставит сама. Полные варианты ставят хранилище, сеть и виртуализацию, вариант `isp-hosted` полагается на слои чужого кластера, а `isp-slim` ставит минимум, к которому администратор добавляет нужные приложения.',
      'The variants differ in which layers the platform installs itself. The full variants install storage, networking and virtualization, the `isp-hosted` variant relies on the layers of someone else’s cluster, and `isp-slim` installs a minimum to which the administrator adds the applications needed.',
    ),
    concepts: ['cozy.variant'],
  },
  mcq(
    'cozy.q.m2-appdef',
    bi(
      'Администратор посмотрел описание приложения `postgres`:\n\n```\n$ kubectl get applicationdefinitions postgres -o jsonpath=\'{.spec.application.kind}{" -> chart "}{.spec.release.chartRef}{"\\n"}{.spec.release.prefix}{"\\n"}\'\nPostgres -> chart {"kind":"ExternalArtifact","name":"cozystack-postgres-application-default-postgres","namespace":"cozy-system"}\npostgres-\n```\n\nКлиент заказал Postgres с именем `orders`. Как будет называться HelmRelease этого заказа?',
      'An administrator looked at the description of the `postgres` application:\n\n```\n$ kubectl get applicationdefinitions postgres -o jsonpath=\'{.spec.application.kind}{" -> chart "}{.spec.release.chartRef}{"\\n"}{.spec.release.prefix}{"\\n"}\'\nPostgres -> chart {"kind":"ExternalArtifact","name":"cozystack-postgres-application-default-postgres","namespace":"cozy-system"}\npostgres-\n```\n\nA client ordered Postgres named `orders`. What will the HelmRelease of this order be called?',
    ),
    options(
      ['postgres-orders', bi('Префикс из `spec.release.prefix` плюс имя заказа. В модуле 4 вы найдёте этот HelmRelease командой `kubectl get hr`.', 'The prefix from `spec.release.prefix` plus the order’s name. In module 4 you will find this HelmRelease with `kubectl get hr`.')],
      ['orders', bi('Это имя самого приложения `Postgres`, а HelmRelease получает к нему префикс.', 'That is the name of the `Postgres` application itself, and the HelmRelease adds a prefix to it.')],
      ['cozystack-postgres-application-default-postgres', bi('Так называется артефакт с чартом, общий для всех заказов Postgres, а не HelmRelease одного заказа.', 'That is the name of the chart artifact shared by every Postgres order, not of one order’s HelmRelease.')],
    ),
    ['cozy.application-definition'],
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
    explain: bi(
      'Установка идёт по цепочке: администратор платформы задаёт вариант и значения главного пакета, cozystack-operator делает из пакетов HelmRelease, Flux ставит по ним чарты, а команда клиента пользуется готовым каталогом и в установку не вмешивается.',
      'The installation goes down a chain: the platform administrator sets the variant and the main package’s values, cozystack-operator makes HelmReleases from the packages, Flux installs the charts from them, and the client team uses the finished catalog without taking part in the installation.',
    ),
    concepts: ['cozy.cozystack-operator', 'cozy.flux'],
  },
];

export const variants: Lesson = {
  id: `${C0}.variants`,
  block: C0,
  title: bi('Варианты платформы и каталог приложений', 'Platform variants and the application catalog'),
  summary: bi(
    'Вариант главного пакета решает, какие слои платформа ставит сама: всё вместе с Talos, тот же стек на готовом кластере, только каталог на чужом кластере или минимальную платформу. Приложения каталога описаны объектами ApplicationDefinition, по которым cozystack-api обслуживает группу `apps.cozystack.io`, а консоль строит карточки и формы заказа.',
    'The main package’s variant decides which layers the platform installs itself: everything together with Talos, the same stack on an existing cluster, only the catalog on someone else’s cluster, or a minimal platform. Catalog applications are described by ApplicationDefinition objects, from which cozystack-api serves the `apps.cozystack.io` group and the console builds its cards and order forms.',
  ),
  introduces: ['cozy.variant', 'cozy.application-definition'],
  uses: ['cozy.package', 'cozy.package-source', 'cozy.cozystack-operator', 'cozy.flux', 'cozy.cozystack', 'cozy.catalog', 'cozy.apps-api', 'cozy.console', 'cozy.talos', 'cozy.management-cluster', 'cozy.linstor', 'cozy.kubeovn-cilium', 'cozy.kubevirt', 'k8s.helm-release', 'k8s.crd'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.variants, S.apps, S.api, S.packages]),
  sections: [
    text(
      'hook',
      'Платформенная команда «Веллума» теперь знает, как Cozystack ставит себя из пакетов. Остаются два вопроса, которые задаст любой, кто планирует установку. Первый: поставит ли платформа свои хранилище и сеть или будет работать на том, что уже есть в кластере? Второй: откуда в каталоге берутся приложения, которые будут заказывать команды? На первый вопрос отвечает вариант платформы в главном пакете, на второй — описания приложений. В этом уроке вы выберете вариант под задачу и проследите путь от описания приложения до карточки в каталоге.',
      'Vellum’s platform team now knows how Cozystack installs itself from packages. Two questions remain that anyone planning an installation will ask. First, will the platform install its own storage and networking or work on what the cluster already has? Second, where do the catalog applications the teams will order come from? The platform variant in the main package answers the first question, and the application descriptions answer the second. In this lesson you choose a variant for a task and follow the path from an application description to a catalog card.',
      'hook',
    ),
    text(
      'variants',
      'Вариант главного пакета решает, какие слои из урока о слоях платформа поставит сама. В этом курсе вам встретятся два варианта. [[cozy.variant|Вариант]] `isp-full` рассчитан на узлы с Talos и ставит всё: хранилище, сеть, виртуализацию и каталог; на нём работают эталонная установка и лабораторные курса. Вариант `isp-hosted` нужен, когда кластер с хранилищем и сетью уже есть у другого поставщика: он ставит только приложения каталога и не трогает нижние слои, поэтому виртуальных машин в нём нет. Ещё два варианта нужно знать, чтобы выбирать вариант под площадку. `isp-full-generic` ставит тот же полный стек, что `isp-full`, со своими хранилищем и сетью, но на готовый кластер Kubernetes без Talos, например на kubeadm. `isp-slim` рассчитан на небольшие площадки на Talos: он ставит базовую платформу с хранилищем LINSTOR и сетью на одном Cilium, без Kube-OVN, а приложения каталога администратор включает по одному. Остальные варианты нужны в особых случаях, и их список собран в разделе «Подробнее» ниже.',
      'The main package’s variant decides which of the layers from the lesson on layers the platform installs itself. Two variants appear in this course. The `isp-full` [[cozy.variant|variant]] expects Talos nodes and installs everything: storage, networking, virtualization and the catalog; the reference installation and the course labs run on it. The `isp-hosted` variant is for when another provider already has a cluster with storage and networking: it installs only the catalog applications and leaves the lower layers alone, so it has no virtual machines. Two more variants are worth knowing in order to pick a variant for a site. `isp-full-generic` installs the same full stack as `isp-full`, with its own storage and networking, but on an existing Kubernetes cluster without Talos, such as kubeadm. `isp-slim` is meant for small Talos sites: it installs the base platform with LINSTOR storage and networking on Cilium alone, without Kube-OVN, and the administrator turns on catalog applications one by one. The remaining variants serve special cases and are listed under “More detail” below.',
    ),
    ...more(
      text(
        'variants-more',
        'Кроме `isp-full`, `isp-hosted`, `isp-full-generic` и `isp-slim`, в версии 1.8 есть ещё несколько вариантов платформы, а в таблице для полноты повторены и два последних:\n\n| Вариант | Для чего он нужен |\n|---|---|\n| `isp-full-generic` | ставит то же, что `isp-full`, включая сеть из Kube-OVN и Cilium, но на готовый кластер Kubernetes без Talos, например на k3s или kubeadm |\n| `isp-slim`, `isp-slim-generic` | минимальные варианты для небольших установок, например кластеров на arm64 и удалённых площадок: базовая платформа с хранилищем LINSTOR и сетью на одном Cilium, без Kube-OVN, а приложения каталога администратор включает по одному; `isp-slim-generic` ставится на готовый кластер без Talos |\n| `isp-hosted-slim` | минимальный вариант для чужого кластера, без своего хранилища и сети |\n| `default` | ставит только описания пакетов, из которых администратор собирает платформу сам |\n\nНа варианте `isp-full` отдельно выбирается сеть: `kubeovn-cilium` по умолчанию или экспериментальный `cozyplane`, появившийся в 1.8, на котором сетевая изоляция тенантов пока не действует.',
        'Besides `isp-full`, `isp-hosted`, `isp-full-generic` and `isp-slim`, version 1.8 has several more platform variants; the table repeats the last two for completeness:\n\n| Variant | What it is for |\n|---|---|\n| `isp-full-generic` | installs the same as `isp-full`, Kube-OVN and Cilium networking included, but on an existing Kubernetes cluster without Talos, such as k3s or kubeadm |\n| `isp-slim`, `isp-slim-generic` | minimal variants for small installations such as arm64 clusters and edge sites: the base platform with LINSTOR storage and networking on Cilium alone, without Kube-OVN, while the administrator turns on catalog applications one by one; `isp-slim-generic` goes on an existing cluster without Talos |\n| `isp-hosted-slim` | the minimal variant for someone else’s cluster, with no storage or networking of its own |\n| `default` | installs only the package descriptions, from which the administrator assembles the platform by hand |\n\nOn `isp-full` the network is chosen separately: `kubeovn-cilium` by default or the experimental `cozyplane`, added in 1.8, on which tenant network isolation does not work yet.',
      ),
    ),
    quiz('variant-check', 'cozy.q.m2-variant', 'cozy.q.m2-variant-match'),
    text(
      'appdef',
      'Среди пакетов, которые ставит платформа, есть особые: они кладут в кластер описания приложений каталога. Каждое такое описание — объект [[cozy.application-definition|ApplicationDefinition]] из группы `cozystack.io`, тот самый, который вы выводили списком в лабораторной модуля 1. В нём записаны имя вида в группе `apps.cozystack.io`, схема параметров, которые клиент может задать, Helm-чарт, который ставится при заказе, и префикс имени будущего HelmRelease. По этим описаниям cozystack-api обслуживает группу `apps.cozystack.io`, а консоль строит карточки каталога и формы заказа, поэтому новое приложение появляется в каталоге, как только появилось его описание. Заказ клиента тоже превращается в HelmRelease, и его ставит тот же Flux, что и саму платформу.\n\nТеперь видно, кто отвечает за какой слой. Администратор платформы отвечает за серверы, Talos и главный пакет: выбирает вариант, задаёт значения, обновляет Cozystack и Talos. Программа cozystack-operator и Flux ставят всё, что описано пакетами, и поддерживают его в описанном состоянии, и человеку не нужно ставить чарты руками. Команда клиента работает только на верхнем слое: заказывает приложения каталога в своём пространстве и не видит ни пакетов, ни HelmRelease платформы.',
      'Among the packages the platform installs are special ones: they put the descriptions of the catalog applications into the cluster. Each description is an [[cozy.application-definition|ApplicationDefinition]] object from the `cozystack.io` group, the same one you listed in the module 1 lab. It holds the kind name in the `apps.cozystack.io` group, the schema of the parameters a client may set, the Helm chart installed on order, and the prefix of the future HelmRelease name. From these descriptions cozystack-api serves the `apps.cozystack.io` group, and the console builds the catalog cards and order forms, so a new application appears in the catalog as soon as its description appears. A client’s order also becomes a HelmRelease, installed by the same Flux that installs the platform itself.\n\nNow it is clear who is responsible for which layer. The platform administrator looks after the servers, Talos and the main package: choosing the variant, setting the values, and upgrading Cozystack and Talos. cozystack-operator and Flux install and maintain everything the packages describe, and no person has to install charts by hand. A client team works only on the top layer: it orders catalog applications in its own space and sees neither the packages nor the platform’s HelmReleases.',
    ),
    quiz('appdef-check', 'cozy.q.m2-appdef', 'cozy.q.m2-who'),
    text(
      'summary',
      'Вариант главного пакета решает, какие слои платформа ставит сама: `isp-full` ставит всё на узлы с Talos, `isp-full-generic` — тот же стек на готовом кластере, `isp-hosted` — только каталог на чужом кластере, а варианты `isp-slim` — минимальную платформу. Приложения каталога описаны объектами ApplicationDefinition, по ним cozystack-api обслуживает группу `apps.cozystack.io`, а консоль строит каталог. Заказ клиента становится HelmRelease, и его ставит тот же Flux, что и саму платформу.',
      'The main package’s variant decides which layers the platform installs itself: `isp-full` installs everything on Talos nodes, `isp-full-generic` the same stack on an existing cluster, `isp-hosted` only the catalog on someone else’s cluster, and the `isp-slim` variants a minimal platform. Catalog applications are described by ApplicationDefinition objects, from which cozystack-api serves the `apps.cozystack.io` group and the console builds the catalog. A client’s order becomes a HelmRelease, installed by the same Flux that installs the platform itself.',
      'review',
      ['Итог урока', 'Lesson summary'],
    ),
  ],
};
