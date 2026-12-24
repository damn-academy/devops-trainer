// Lab 2 «Осмотр платформы» (module 2): storage classes, the CRDs of
// cozystack.io, the platform's Packages and PackageSources (the variant of
// the platform package, a dependency), the HelmRelease of the root tenant
// and the schema of the Postgres application.
// Outputs: goldens/1.8.0 transcript 01 and yaml/live/platform-package.yaml.

import { bi } from '../../../../core/i18n';
import type { CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { release, typedOk } from './common';

export const inspect: CozyLab = {
  id: 'c0.inspect',
  title: bi('Осмотр платформы', 'Inspecting the platform'),
  intro: bi(
    'Вы пройдёте по слоям платформы снизу вверх: найдёте классы хранения, ресурсы самого Cozystack, пакеты, из которых собрана платформа, HelmRelease корневого тенанта и схему приложения Postgres, которая описывает поля заказа.',
    'You will walk through the platform\'s layers from the bottom up: find the storage classes, the resources of Cozystack itself, the packages the platform is built from, the HelmRelease of the root tenant and the schema of the Postgres application, which describes the fields of an order.',
  ),
  identity: 'platform-admin',
  sample: {
    command: `kubectl get applicationdefinitions postgres -o jsonpath='{.spec.application.kind}{" -> chart "}{.spec.release.chartRef}{"\\n"}{.spec.release.prefix}{"\\n"}'`,
    output: 'Postgres -> chart {"kind":"ExternalArtifact","name":"cozystack-postgres-application-default-postgres","namespace":"cozy-system"}\npostgres-',
  },
  parts: [
    {
      id: 'storage',
      title: bi('Хранилище и ресурсы платформы', 'Storage and the platform\'s resources'),
      minutes: '0–10',
      body: [
        bi(
          'Нижний слой платформы — хранилище. Команда `kubectl get storageclass` покажет два класса: `local` хранит данные на диске одного узла, а `replicated` хранит копии тома на трёх узлах через LINSTOR и DRBD, поэтому том сохраняется при потере одного сервера.',
          'The lowest layer of the platform is storage. The command `kubectl get storageclass` shows two classes: `local` keeps data on the disk of one node, while `replicated` keeps copies of the volume on three nodes through LINSTOR and DRBD, so the volume survives the loss of one server.',
        ),
        bi(
          'Сам Cozystack добавляет в Kubernetes свои ресурсы. Выведите определения ресурсов группы `cozystack.io` командой `kubectl get crd | grep cozystack.io` и найдите среди них `applicationdefinitions.cozystack.io`: это определение описывает объекты ApplicationDefinition, которые вы видели в первой лабораторной.',
          'Cozystack adds its own resources to Kubernetes. List the resource definitions of the group `cozystack.io` with `kubectl get crd | grep cozystack.io` and find `applicationdefinitions.cozystack.io` among them: this definition describes the ApplicationDefinition objects you saw in the first lab.',
        ),
      ],
      goals: [
        {
          id: 'storageclasses',
          text: bi('Классы хранения local и replicated найдены', 'Find the storage classes local and replicated'),
          hint: bi('Наберите `kubectl get storageclass`.', 'Type `kubectl get storageclass`.'),
          check: (f) => f.c.storageClasses.includes('local') && f.c.storageClasses.includes('replicated') && !!typedOk(f.c, /\b(storageclass(es)?|sc)\b/, [/^local\s/m, /^replicated\s/m]),
        },
        {
          id: 'crds',
          text: bi('CRD группы cozystack.io выведены', 'List the CRDs of the group cozystack.io'),
          hint: bi('Наберите `kubectl get crd | grep cozystack.io`.', 'Type `kubectl get crd | grep cozystack.io`.'),
          check: (f) => !!typedOk(f.c, /\b(crd|crds|customresourcedefinitions?)\b/, ['applicationdefinitions.cozystack.io']),
        },
      ],
    },
    {
      id: 'packages',
      title: bi('Пакеты платформы', 'The platform\'s packages'),
      minutes: '10–18',
      body: [
        bi(
          'Платформа собрана из пакетов. PackageSource описывает, что можно установить: варианты пакета, его компоненты и зависимости. Package говорит, что установлено и в каком варианте, и по нему оператор Cozystack создаёт HelmRelease компонентов. Выведите пакеты командой `kubectl get packages.cozystack.io` и найдите главный пакет `cozystack.cozystack-platform`: в столбце VARIANT у него записан вариант `isp-full`, полный набор платформы с виртуальными машинами и приложениями каталога.',
          'The platform is built from packages. A PackageSource describes what can be installed: the variants of a package, its components and its dependencies. A Package says what is installed and in which variant, and the Cozystack operator creates the HelmReleases of the components from it. List the packages with `kubectl get packages.cozystack.io` and find the main package `cozystack.cozystack-platform`: its VARIANT column says `isp-full`, the full set of the platform with virtual machines and catalog applications.',
        ),
        bi(
          'Источники пакетов выводит команда `kubectl get packagesources.cozystack.io`. Зависимости записаны в источнике: команда `kubectl get packagesources.cozystack.io cozystack.postgres-application -o yaml` покажет, что пакет приложения Postgres в списке `dependsOn` ждёт сеть платформы и оператор Postgres. Пока зависимость не готова, Package ждёт её и сообщает об этом причиной DependenciesNotReady.',
          'The command `kubectl get packagesources.cozystack.io` lists the package sources. Dependencies are written in the source: `kubectl get packagesources.cozystack.io cozystack.postgres-application -o yaml` shows that the package of the Postgres application waits, in its `dependsOn` list, for the platform network and the Postgres operator. While a dependency is not ready, the Package waits for it and reports this with the reason DependenciesNotReady.',
        ),
      ],
      goals: [
        {
          id: 'platform-variant',
          text: bi('Вариант главного пакета cozystack.cozystack-platform найден', 'Find the variant of the main package `cozystack.cozystack-platform`'),
          hint: bi('Наберите `kubectl get packages.cozystack.io`.', 'Type `kubectl get packages.cozystack.io`.'),
          check: (f) => !!typedOk(f.c, /\bpackages(\.cozystack\.io)?\b/, [/cozystack\.cozystack-platform\s+isp-full\s+True/]),
        },
        {
          id: 'depends',
          text: bi('Зависимости пакета приложения Postgres найдены', 'Find the dependencies of the Postgres application package'),
          hint: bi('Наберите `kubectl get packagesources.cozystack.io cozystack.postgres-application -o yaml`.', 'Type `kubectl get packagesources.cozystack.io cozystack.postgres-application -o yaml`.'),
          check: (f) => !!typedOk(f.c, /\bpackagesources?(\.cozystack\.io)?\b.*postgres-application/, ['dependsOn', 'cozystack.postgres-operator']),
        },
      ],
    },
    {
      id: 'releases',
      title: bi('HelmRelease корневого тенанта', 'The HelmRelease of the root tenant'),
      minutes: '18–25',
      body: [
        bi(
          'Всё, что платформа разворачивает, она разворачивает чартами Helm через Flux: каждый тенант и каждое приложение — это HelmRelease. Корневой тенант описан HelmRelease `tenant-root` в одноимённом пространстве имён. Выведите его командой `kubectl get hr -n tenant-root tenant-root` и посмотрите на столбец READY: True означает, что чарт установлен.',
          'Everything the platform deploys, it deploys as Helm charts through Flux: every tenant and every application is a HelmRelease. The root tenant is the HelmRelease `tenant-root` in the namespace of the same name. Show it with `kubectl get hr -n tenant-root tenant-root` and look at the READY column: True means the chart is installed.',
        ),
      ],
      goals: [
        {
          id: 'hr-root',
          text: bi('HelmRelease tenant-root и его условие Ready найдены', 'Find the HelmRelease tenant-root and its Ready condition'),
          hint: bi('Наберите `kubectl get hr -n tenant-root tenant-root`.', 'Type `kubectl get hr -n tenant-root tenant-root`.'),
          check: (f) => release(f.c, 'tenant-root', 'tenant-root')?.ready?.status === 'True' && !!typedOk(f.c, /\b(hr|helmreleases?)\b/, [/tenant-root\s+\S+\s+True/]),
        },
      ],
    },
    {
      id: 'schema',
      title: bi('Схема приложения Postgres', 'The schema of the Postgres application'),
      minutes: '25–30',
      body: [
        bi(
          'У каждого приложения каталога есть схема параметров. По ней `kubectl explain` показывает поля заказа, а Helm проверяет значения, когда устанавливает чарт: если поле заполнено значением не того типа, API примет заказ, но приложение не станет готовым, и причину покажут его условия. Команда `kubectl explain postgres.spec` покажет поля заказа базы данных. Найдите среди них `replicas`, число экземпляров, и `size`, размер тома каждого экземпляра: в модуле 4 вы зададите их сами.',
          'Every catalog application has a schema of parameters. `kubectl explain` shows the fields of an order from it, and Helm checks the values when it installs the chart: if a field holds a value of the wrong type, the API accepts the order, but the application does not become ready, and its conditions show the cause. The command `kubectl explain postgres.spec` shows the fields of a database order. Find `replicas`, the number of instances, and `size`, the volume size of each instance, among them: in module 4 you will set them yourself.',
        ),
      ],
      goals: [
        {
          id: 'explain',
          text: bi('Поля replicas и size найдены в схеме Postgres', 'The fields replicas and size are found in the Postgres schema'),
          hint: bi('Наберите `kubectl explain postgres.spec`.', 'Type `kubectl explain postgres.spec`.'),
          check: (f) => !!typedOk(f.c, /\bexplain\s+postgres(es)?(\.apps\.cozystack\.io)?(\.spec|\s)/, [/\breplicas\b/, /\bsize\b/]),
        },
      ],
    },
  ],
};
