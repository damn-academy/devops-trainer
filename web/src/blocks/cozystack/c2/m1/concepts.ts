// Concepts of module 1 «Как собрана платформа» of course C2: the platform
// package, the HelmRelease the Cozystack operator creates for a component, the
// release prefix of an application kind and the waiting of a package for its
// dependency packages. Checked on Cozystack 1.8.0 (stand-c2-2026-12-24/06, 07;
// transcripts/01, 03; the code paths in the lessons).

import type { Concept } from '../../../../core/types';
import { concept as c } from '../shared';

export const M1_CONCEPTS: Concept[] = [
  c('cozy.platform-package', 'packages', ['пакет платформы', 'platform package'], [
    'Пакет платформы `cozystack.cozystack-platform` — пакет, который оператор платформы задаёт при установке и через который описывает всю платформу: вариант набора пакетов (например, `isp-full`), домен, вход через Keycloak, списки `enabledPackages` и `disabledPackages`. Его чарт создаёт остальные объекты Package и ставит на каждый аннотацию `helm.sh/resource-policy: keep`, поэтому пакет, выпавший из набора, остаётся в кластере.',
    'The platform package `cozystack.cozystack-platform` is the package the platform operator sets at install time and through which they describe the whole platform: the variant of the package set (such as `isp-full`), the domain, sign-in through Keycloak, the lists `enabledPackages` and `disabledPackages`. Its chart creates the other Package objects and puts the annotation `helm.sh/resource-policy: keep` on each, so a package that drops out of the set stays in the cluster.',
  ], { ru: ['пакета платформы', 'пакете платформы', 'пакетом платформы'], en: ['platform packages'] }),
  c('cozy.package-helmrelease', 'package-helmrelease', ['HelmRelease компонента', 'component HelmRelease'], [
    'HelmRelease компонента — объект Flux, который оператор Cozystack создаёт по каждому компоненту варианта с разделом `install`: имя и пространство имён берутся из этого раздела, метка `cozystack.io/package` называет пакет, а `spec.dependsOn` собран из зависимостей компонента и всех компонентов пакетов, от которых зависит вариант. Flux не ставит его, пока зависимости не готовы, и пишет в статус первую неготовую.',
    'A component HelmRelease is the Flux object the Cozystack operator creates for every component of the variant with an `install` section: the name and namespace come from that section, the label `cozystack.io/package` names the package, and `spec.dependsOn` is built from the component’s dependencies and every component of the packages the variant depends on. Flux does not install it until the dependencies are ready, and writes the first one not ready into its status.',
  ], { ru: ['HelmRelease компонентов'], en: ['component HelmReleases'] }),
  c('cozy.release-prefix', 'appdef-to-pods', ['префикс HelmRelease вида', 'release prefix of a kind'], [
    'Префикс HelmRelease вида — поле `release.prefix` ApplicationDefinition, которое cozystack-api ставит перед именем объекта, называя HelmRelease заказа: база Postgres `orders` ставится HelmRelease `postgres-orders`, тенант `analytics` — HelmRelease `tenant-analytics`. Обратно к приложению HelmRelease ведут метки `apps.cozystack.io/application.kind`, `.group` и `.name`.',
    'The release prefix of a kind is the `release.prefix` field of the ApplicationDefinition that cozystack-api puts in front of the object’s name when it names an order’s HelmRelease: the Postgres database `orders` is installed by the HelmRelease `postgres-orders`, the tenant `analytics` by the HelmRelease `tenant-analytics`. The labels `apps.cozystack.io/application.kind`, `.group` and `.name` lead from the HelmRelease back to the application.',
  ], { ru: ['префикс вида', 'префикса вида', 'префиксом вида'], en: ['release prefix', 'kind’s prefix'] }),
  c('cozy.dependencies-not-ready', 'package-not-ready', ['DependenciesNotReady', 'DependenciesNotReady'], [
    '`DependenciesNotReady` — причина условия Ready=False у пакета, у которого хотя бы один пакет из `dependsOn` варианта не готов или не существует. В этом состоянии оператор Cozystack не создаёт его HelmRelease. Уровнем ниже то же ожидание видно у HelmRelease в сообщении `dependency \'<пространство имён>/<имя>\' is not ready`, а корень цепочки — HelmRelease с сообщением о собственной ошибке.',
    '`DependenciesNotReady` is the reason for the Ready=False condition of a package for which at least one package of the variant’s `dependsOn` is not ready or does not exist. In this state the Cozystack operator does not create its HelmReleases. One level down the same waiting shows on a HelmRelease as the message `dependency \'<namespace>/<name>\' is not ready`, and the root of the chain is the HelmRelease with a message about its own error.',
  ]),
];
