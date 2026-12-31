// Module 1, lesson 1 «Пакеты, источники пакетов и варианты». Package and
// PackageSource (cozystack.io/v1alpha1, cluster scope, short names pkg and
// pks: api/v1alpha1/package_types.go:25, packagesource_types.go:25), the
// variant (default «default»), components with enabled and values merged over
// the PackageSource defaults (package_types.go:58–81), the PackageSource of
// cozystack-engine with its variants default and oidc
// (packages/core/platform/sources/cozystack-engine.yaml), the platform
// package cozystack.cozystack-platform with variant isp-full that the
// operator applies by hand, and the Packages its chart creates with
// helm.sh/resource-policy: keep (packages/core/platform/templates/_helpers.tpl:23,
// :109). Outputs: goldens transcripts/01-platform-overview.txt (packages,
// packagesources), stand-c2-2026-12-24/06 (platform.yaml, engine variant oidc),
// stand-c2-2026-12-24/07 (the annotations of a Package),
// stand-luks-2026-12-24/03-ipsec-drbd.txt (networking variant kubeovn-cilium).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c0Link, figure, mcq, options, quiz, S, src, summary, text } from '../shared';

export const PACKAGES_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-pkg-variant',
    bi(
      'Оператор платформы хочет узнать, какой вариант движка Cozystack стоит на установке, и видит такую строку. О чём говорит слово `oidc` в ней?\n\n```\n$ kubectl get packages cozystack.cozystack-engine\nNAME                         VARIANT   READY   STATUS\ncozystack.cozystack-engine   oidc      True    reconciliation succeeded, generated 6 helmrelease(s)\n```',
      'A platform operator wants to know which variant of the Cozystack engine is installed and sees this line. What does the word `oidc` in it tell you?\n\n```\n$ kubectl get packages cozystack.cozystack-engine\nNAME                         VARIANT   READY   STATUS\ncozystack.cozystack-engine   oidc      True    reconciliation succeeded, generated 6 helmrelease(s)\n```',
    ),
    options(
      [bi('Это вариант `oidc` из PackageSource, в котором к движку добавлен `keycloak-configure`, а движок ждёт пакеты Keycloak', 'The `oidc` variant of the PackageSource, which adds `keycloak-configure` and makes the engine wait for the Keycloak packages'), bi('Вариант выбирает набор компонентов и зависимостей, описанный в PackageSource. У варианта `default` пять компонентов, у `oidc` шесть, поэтому в строке написано про шесть HelmRelease.', 'The variant picks a set of components and dependencies described in the PackageSource. The `default` variant has five components and `oidc` has six, which is why the line speaks of six HelmReleases.')],
      [bi('Так называется версия движка, которую оператор платформы поставил вместе с платформой', 'It is the name of the engine version the platform operator installed along with the platform'), bi('Версию в объекте Package не задают, потому что её определяет версия самой платформы. Поле VARIANT называет вариант из PackageSource.', 'A Package does not set a version: the platform’s own version decides it. The VARIANT field names a variant of the PackageSource.')],
      [bi('Так называется пространство имён, в которое оператор Cozystack поставил компоненты движка', 'It is the name of the namespace the Cozystack operator installed the engine’s components into'), bi('Пакет — объект уровня кластера, у него нет пространства имён. Где ставить каждый компонент, пишет PackageSource, и у движка в варианте `oidc` это `cozy-system`, `cozy-dashboard` и `cozy-keycloak`.', 'A Package is a cluster-level object with no namespace. The PackageSource says where to install each component, and for the engine in the `oidc` variant these are `cozy-system`, `cozy-dashboard` and `cozy-keycloak`.')],
    ),
    ['cozy.package', 'cozy.variant', 'cozy.package-source'],
  ),
  mcq(
    'cozy.q.c2-pkg-who',
    bi('Какой из пакетов платформы оператор платформы создаёт сам, своим файлом, а не получает от другого пакета?', 'Which of the platform’s packages does the platform operator create with a file of their own, rather than getting it from another package?'),
    options(
      ['cozystack.cozystack-platform', bi('Пакет платформы оператор платформы применяет при установке, и в его значениях описаны сеть, адреса и набор пакетов. Все остальные объекты Package создаёт чарт этого пакета.', 'The platform operator applies the platform package at install time, and its values describe the network, the addresses and the set of packages. The chart of this package creates every other Package object.')],
      ['cozystack.cozystack-engine', bi('Пакет движка создаёт чарт пакета платформы, как и почти все остальные пакеты.', 'The engine package is created by the chart of the platform package, like almost every other package.')],
      ['cozystack.postgres-application', bi('Пакеты видов приложений каталога тоже создаёт чарт пакета платформы, по спискам своего варианта.', 'The packages of the catalog’s application kinds are also created by the chart of the platform package, from the lists of its variant.')],
    ),
    ['cozy.platform-package'],
  ),
  mcq(
    'cozy.q.c2-pkg-keep',
    bi('У каждого пакета, который создал чарт пакета платформы, есть аннотация `helm.sh/resource-policy: keep`. Что из этого следует для оператора платформы?', 'Every package created by the chart of the platform package carries the annotation `helm.sh/resource-policy: keep`. What follows from it for the platform operator?'),
    options(
      [bi('Helm не удалит такой пакет, когда перестанет им управлять, и объект останется на месте', 'Helm does not delete such a package when it stops managing it, and the object stays in place'), bi('Аннотация запрещает Helm удалять объект при обновлении или удалении релиза. Поэтому пакет, который убрали из набора, продолжает работать, пока его не удалят вручную, и об этом подробно рассказывает модуль о каталоге.', 'The annotation forbids Helm to delete the object on an upgrade or an uninstall of the release. So a package taken out of the set keeps running until someone deletes it by hand, which the module on the catalog covers in detail.')],
      [bi('Пакет нельзя удалить командой `kubectl delete`, пока на нём стоит эта аннотация', 'The package cannot be deleted with `kubectl delete` while the annotation is on it'), bi('Аннотация действует только на Helm. Удаление вручную она не запрещает, для этого у платформы есть отдельная защита от удаления.', 'The annotation acts on Helm only. It does not forbid a deletion by hand; the platform has a separate deletion guard for that.')],
      [bi('Значения пакета нельзя менять после установки, потому что Helm их больше не обновляет', 'The package’s values cannot be changed after the install, since Helm no longer updates them'), bi('Значения меняют и после установки, и оператор Cozystack обновляет HelmRelease компонентов новыми значениями.', 'Values can be changed after the install: the Cozystack operator updates the components’ HelmReleases with the new values.')],
    ),
    ['cozy.platform-package', 'cozy.package'],
  ),
  // A question between prose sections, so three of them do not run in a row (review round 29.12.2026, v02-06 МЕТ-6/1).
  mcq(
    'cozy.q.c2-pkg-generated',
    bi('В списке пакетов у `cert-manager` в столбце STATUS написано «generated 3 helmrelease(s)». Что значит это число?', 'In the list of packages, the STATUS column of `cert-manager` says “generated 3 helmrelease(s)”. What does that number mean?'),
    options(
      [bi('Столько HelmRelease оператор Cozystack создал по этому пакету', 'How many HelmReleases the Cozystack operator created from this package'), bi('Оператор Cozystack создаёт по HelmRelease на каждый компонент выбранного варианта, и в варианте `cert-manager` их три.', 'The Cozystack operator creates one HelmRelease for each component of the chosen variant, and the variant of `cert-manager` has three.')],
      [bi('Столько вариантов описано в источнике `cert-manager`', 'How many variants the source of `cert-manager` describes'), bi('Варианты видны в списке источников, а у пакета выбран один вариант.', 'The variants show in the list of sources, while a package has one variant picked.')],
      [bi('Столько раз пакет устанавливали с начала работы платформы', 'How many times the package was installed since the platform started'), bi('Столбец говорит о созданных объектах, а не об истории установок.', 'The column speaks of the objects created, not of the history of installs.')],
      [bi('Столько подов `cert-manager` сейчас работает на платформе', 'How many `cert-manager` pods run on the platform now'), bi('Поды создают чарты этих HelmRelease, а оператор Cozystack считает только HelmRelease.', 'The pods are created by the charts of those HelmReleases, while the Cozystack operator counts only HelmReleases.')],
    ),
    ['cozy.package', 'cozy.package-source'],
  ),
];

/** transcripts/01-platform-overview.txt, cut to the lines the lesson reads. */
const PACKAGES = `$ kubectl get packagesources.cozystack.io
NAME                                        VARIANTS              READY   STATUS
cozystack.address-controller                default               True    reconciliation succeeded, generated 1 artifact(s)
cozystack.backup-controller                 default               True    reconciliation succeeded, generated 1 artifact(s)
…
cozystack.capi-provider-bootstrap-kubeadm   default,kubevirt      True    reconciliation succeeded, generated 2 artifact(s)
…

$ kubectl get packages.cozystack.io
NAME                                        VARIANT          READY   STATUS
cozystack.backup-controller                 default          True    reconciliation succeeded, generated 1 helmrelease(s)
cozystack.cert-manager                      default          True    reconciliation succeeded, generated 3 helmrelease(s)
cozystack.computeplane-application          kubevirt         True    reconciliation succeeded, generated 1 helmrelease(s)
cozystack.cozystack-engine                  default          True    reconciliation succeeded, generated 5 helmrelease(s)
cozystack.cozystack-platform                isp-full         True    reconciliation succeeded, generated 1 helmrelease(s)
cozystack.cozystack-scheduler               linstor          True    reconciliation succeeded, generated 1 helmrelease(s)
…`;

/** packages/core/platform/sources/cozystack-engine.yaml at v1.8.0, shortened: the default variant in full, the oidc variant's additions. */
const ENGINE_SOURCE = `apiVersion: cozystack.io/v1alpha1
kind: PackageSource
metadata:
  name: cozystack.cozystack-engine
spec:
  variants:
  - name: default
    dependsOn:
    - cozystack.networking
    - cozystack.cert-manager
    components:
    - name: application-definition-crd
      install: {namespace: cozy-system, releaseName: application-definition-crd}
    - name: cozystack-controller
      install: {namespace: cozy-system, releaseName: cozystack-controller,
                dependsOn: [application-definition-crd]}
    - name: cozystack-api
      install: {namespace: cozy-system, releaseName: cozystack-api,
                dependsOn: [cozystack-controller, application-definition-crd]}
    # … lineage-controller-webhook, dashboard
  - name: oidc
    dependsOn:
    - cozystack.networking
    - cozystack.cert-manager
    - cozystack.keycloak
    - cozystack.keycloak-operator
    # the same components plus keycloak-configure`;

/** stand-c2-2026-12-24/06, the platform Package as applied. */
const PLATFORM = `apiVersion: cozystack.io/v1alpha1
kind: Package
metadata:
  name: cozystack.cozystack-platform
spec:
  variant: isp-full
  components:
    platform:
      values:
        publishing:
          host: "c2stand.example.org"
          apiServerEndpoint: "https://10.244.7.87:6443"
          exposedServices: [dashboard, api]
        networking:
          podCIDR: "10.250.0.0/16"
          podGateway: "10.250.0.1"
          serviceCIDR: "10.98.0.0/16"
          joinCIDR: "100.66.0.0/16"
        authentication:
          oidc:
            enabled: true`;

/** stand-c2-2026-12-24/07: the head of a Package created by the platform's chart. */
const KEEP = `$ kubectl get package cozystack.nats-application -o yaml | head -13
apiVersion: cozystack.io/v1alpha1
kind: Package
metadata:
  annotations:
    helm.sh/resource-policy: keep
    meta.helm.sh/release-name: cozystack-platform
    meta.helm.sh/release-namespace: cozy-system
  creationTimestamp: "2026-12-24T18:30:39Z"
  generation: 1
  labels:
    app.kubernetes.io/managed-by: Helm
    helm.toolkit.fluxcd.io/name: cozystack-platform
    helm.toolkit.fluxcd.io/namespace: cozy-system`;

/** stand-luks-2026-12-24/03-ipsec-drbd.txt. */
const NETWORK = `$ kubectl get packages cozystack.networking -o jsonpath='{.spec.variant}{"\\n"}'
kubeovn-cilium`;

export const packages: Lesson = {
  id: `${BLOCK}.packages`,
  block: BLOCK,
  title: bi('Пакеты, источники пакетов и варианты', 'Packages, package sources and variants'),
  summary: bi(
    'Платформа ставит себя из объектов Package и PackageSource. Источник пакета описывает варианты, их зависимости и компоненты, а пакет выбирает вариант и меняет значения компонентов. Пакет платформы `cozystack.cozystack-platform` оператор платформы применяет сам, а остальные пакеты создаёт его чарт с аннотацией `helm.sh/resource-policy: keep`.',
    'The platform installs itself from Package and PackageSource objects. A package source describes variants, their dependencies and components, and a package picks a variant and changes the components’ values. The platform operator applies the platform package `cozystack.cozystack-platform` by hand, and its chart creates the other packages with the annotation `helm.sh/resource-policy: keep`.',
  ),
  introduces: ['cozy.platform-package'],
  uses: ['cozy.package', 'cozy.package-source', 'cozy.variant', 'cozy.cozystack-operator', 'k8s.helm-release', 'k8s.crd', 'k8s.controller'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.packageTypes, S.packageSourceTypes, S.platformValues, S.platformHelpers, S.helmKeep, S.installGuide]),
  sections: [
    text(
      'hook',
      'Утром команда «Заказы» пишет, что в консоли пропал Postgres, а вчера он был. Платформенная команда «Веллума», в которой вы теперь работаете оператором платформы, первым делом спрашивает не у команды, а у самой платформы: какие части Cozystack на ней стоят, в каком варианте и в каком они состоянии. Ответ на этот вопрос даёт одна команда `kubectl get packages`, и этот модуль учит читать её вывод так, как читает его оператор платформы. В терминале курса у вас две роли. В роли администратора кластера вы видите весь кластер и меняете пакеты платформы, а в роли суперадминистратора `vellum` строите поддерево компании и платформу целиком не трогаете. В этом модуле вы работаете в роли администратора кластера. К концу модуля вы будете находить по пакетам, их источникам и HelmRelease, что поставило компонент платформы, и устранять причину неготовой цепочки пакетов в её корне; это проверят лабораторные и тест модуля.',
      'In the morning the Orders team writes that Postgres has disappeared from the console, although it was there yesterday. The platform team of Vellum, where you now work, first asks the platform itself rather than the team: which parts of Cozystack are installed, in which variant and in what state. A single command, `kubectl get packages`, answers that question, and this module teaches you to read its output the way a platform operator reads it. In the course terminal you have two roles. As the cluster administrator you see the whole cluster and change the platform’s packages, while as the `vellum` super-admin you build the company’s subtree and do not touch the platform as a whole. In this module you work in the cluster administrator role. By the end of the module you will find from packages, their sources and HelmReleases what installed a platform component, and remove the cause of a package chain that is not ready at its root; the labs and the module quiz check this.',
      'hook',
    ),
    text(
      'two-objects',
      'В курсе «Основы Cozystack» вы видели, что платформа собрана из слоёв ([урок о слоях](' + c0Link('layers') + ')), а в [уроке о пакетах](' + c0Link('packages') + ') — что платформа ставит саму себя. Каждый слой ставится одинаково, из объектов двух типов группы `cozystack.io`, и оба типа относятся к уровню кластера. [[cozy.package-source|Источник пакета]] (PackageSource, короткое имя `pks`) описывает, что можно поставить: откуда брать чарты, какие варианты установки есть и какие компоненты входят в каждый вариант. [[cozy.package|Пакет]] (Package, короткое имя `pkg`) говорит, что поставить: он называет источник своим именем, выбирает вариант и при необходимости меняет значения отдельных компонентов. Источники появляются вместе с версией платформы, а пакеты решают, что из них стоит на этой установке.',
      'In the Cozystack Fundamentals course you saw that the platform is built of layers ([the lesson on layers](' + c0Link('layers') + ')), and in [the lesson on packages](' + c0Link('packages') + ') that the platform installs itself. Every layer is installed the same way, from two kinds of objects of the `cozystack.io` group, both cluster-level. A [[cozy.package-source|package source]] (PackageSource, short name `pks`) describes what can be installed: where to take the charts from, which install variants exist and which components each variant includes. A [[cozy.package|package]] (Package, short name `pkg`) says what to install: its name is the name of its source, it picks a variant and, if needed, changes the values of single components. Sources arrive with the platform version, while packages decide which of them are installed on this platform.',
    ),
    figure('packages', PACKAGES),
    text(
      'read-packages',
      'В первом списке у источника перечислены его варианты: у `capi-provider-bootstrap-kubeadm` их два, `default` и `kubevirt`. Во втором списке у пакета стоит один вариант, тот, который выбран. Столбец STATUS пишет оператор Cozystack (`cozystack-operator`), который устанавливает пакеты, и в строке «generated 3 helmrelease(s)» сказано, сколько HelmRelease он создал по пакету: у `cert-manager` их три, потому что в его варианте три компонента. Как пакет превращается в HelmRelease, разбирает следующий урок.',
      'In the first list a source shows its variants: `capi-provider-bootstrap-kubeadm` has two, `default` and `kubevirt`. In the second list a package shows one variant, the one that was picked. The STATUS column is written by the Cozystack operator (`cozystack-operator`), which installs the packages, and the line “generated 3 helmrelease(s)” says how many HelmReleases it created from the package: `cert-manager` has three, because its variant has three components. The next lesson shows how a package becomes HelmReleases.',
    ),
    quiz('check-generated', 'cozy.q.c2-pkg-generated'),
    text(
      'variant',
      'Вариант — это готовый набор компонентов и зависимостей внутри одного источника. Посмотрим на источник движка Cozystack; движком называют `cozystack-api`, `cozystack-controller`, CRD видов приложений и консоль. В варианте `default` движок ждёт сеть и cert-manager, а вариант `oidc` вдобавок ждёт пакеты Keycloak и ставит ещё один компонент, `keycloak-configure`, который заводит в Keycloak всё нужное консоли. Ниже источник движка показан по файлу `packages/core/platform/sources/cozystack-engine.yaml` из исходников Cozystack 1.8.0, сокращённому до варианта `default` и добавок варианта `oidc`:',
      'A variant is a predefined set of components and dependencies inside one source. Here is the source of the Cozystack engine, that is, `cozystack-api`, `cozystack-controller`, the CRDs of the application kinds and the console. In the `default` variant the engine waits for the network and cert-manager, while the `oidc` variant also waits for the Keycloak packages and installs one more component, `keycloak-configure`, which sets up in Keycloak what the console needs. Below is the engine source from `packages/core/platform/sources/cozystack-engine.yaml` in the Cozystack 1.8.0 sources, shortened to the `default` variant and the additions of the `oidc` variant:',
    ),
    figure('engine-source', ENGINE_SOURCE),
    quiz('check-variant', 'cozy.q.c2-pkg-variant'),
    text(
      'network-variant',
      'Так же выбирается и сеть платформы. Пакет `cozystack.networking` на большинстве установок стоит в варианте `kubeovn-cilium`, то есть Kube-OVN и Cilium вместе, как вы видели в [уроке о сети](' + c0Link('network-observability') + ') курса «Основы Cozystack». Узнать вариант любого пакета можно одним полем:',
      'The platform’s network is picked the same way. On most installations the package `cozystack.networking` runs the `kubeovn-cilium` variant, that is, Kube-OVN and Cilium together, as you saw in [the lesson on networking](' + c0Link('network-observability') + ') of the Cozystack Fundamentals course. The variant of any package is one field away:',
    ),
    figure('network', NETWORK),
    text(
      'platform-package',
      'Все эти пакеты оператор платформы не создаёт по одному. При установке он применяет один пакет, [[cozy.platform-package|пакет платформы]] `cozystack.cozystack-platform`, и в его значениях описывает установку целиком: адрес платформы, сети подов и сервисов, включён ли вход через Keycloak и какие пакеты включить или выключить сверх набора: их перечисляют списки `enabledPackages` и `disabledPackages`. Вариант пакета платформы называет готовый набор пакетов, и `isp-full` — полный набор для провайдера: виртуальные машины, кластеры Kubernetes клиентов и все приложения каталога. Так выглядит пакет платформы на установке Cozystack 1.8.0 с включённым входом через Keycloak:',
      'The platform operator does not create all these packages one by one. At install time they apply a single package, the [[cozy.platform-package|platform package]] `cozystack.cozystack-platform`, and its values describe the whole installation: the platform address, the pod and service networks, whether sign-in through Keycloak is on, and which packages to switch on or off beyond the set: the lists `enabledPackages` and `disabledPackages` name them. The platform package’s variant names a predefined set of packages, and `isp-full` is the full set for a provider: virtual machines, customers’ Kubernetes clusters and every application of the catalog. Here is the platform package of a Cozystack 1.8.0 installation with sign-in through Keycloak on:',
    ),
    figure('platform', PLATFORM),
    // The question on the platform package right after its figure, so seven sections do not run without the learner (v02-06 МЕТ-6/1).
    quiz('check-who', 'cozy.q.c2-pkg-who'),
    text(
      'keep',
      'Чарт пакета платформы создаёт остальные объекты Package, и у каждого из них стоят метаданные Helm и аннотация `helm.sh/resource-policy: keep`:',
      'The chart of the platform package creates the other Package objects, and each of them carries Helm metadata and the annotation `helm.sh/resource-policy: keep`:',
    ),
    figure('keep-out', KEEP),
    text(
      'keep-why',
      'Аннотация `keep` говорит Helm, что объект нельзя удалять, даже когда релиз перестаёт им управлять. Так платформа защищает себя от случайности: если в новой версии чарта пакет переименуют или ошибочно уберут из набора, то движок, сеть и базы клиентов не исчезнут вместе с ним. У этой защиты есть обратная сторона, которую вы встретите в модуле о каталоге: выключенный в наборе пакет тоже остаётся на месте, пока оператор платформы не удалит его вручную.',
      'The `keep` annotation tells Helm that the object must not be deleted, even when the release stops managing it. This is how the platform guards itself against accidents: if a new chart version renames a package or drops it from the set by mistake, the engine, the network and the customers’ databases do not disappear with it. This guard has a flip side that you will meet in the module on the catalog: a package switched off in the set also stays in place until the platform operator deletes it by hand.',
    ),
    quiz('check-keep', 'cozy.q.c2-pkg-keep'),
    summary(
      'Платформа ставит себя из объектов уровня кластера. PackageSource описывает варианты установки, их зависимости и компоненты, а Package выбирает вариант и меняет значения компонентов. Вариант узнают по столбцу VARIANT или полю `spec.variant`: движок стоит в `default` или `oidc`, сеть обычно в `kubeovn-cilium`. Оператор платформы применяет только пакет платформы `cozystack.cozystack-platform` (в варианте `isp-full` это полный набор провайдера), а остальные пакеты создаёт его чарт с аннотацией `helm.sh/resource-policy: keep`, поэтому Helm сам их не удаляет.',
      'The platform installs itself from cluster-level objects. A PackageSource describes install variants, their dependencies and components, and a Package picks a variant and changes the components’ values. You find the variant in the VARIANT column or the `spec.variant` field: the engine runs `default` or `oidc`, the network usually `kubeovn-cilium`. The platform operator applies only the platform package `cozystack.cozystack-platform`, which in the `isp-full` variant is a provider’s full set, and its chart creates the other packages with the annotation `helm.sh/resource-policy: keep`, so Helm never deletes them by itself.',
    ),
  ],
};
