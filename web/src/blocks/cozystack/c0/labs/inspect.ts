// Lab 2 «Осмотр платформы» (module 2): storage classes, the CRDs of
// cozystack.io, the HelmRelease of the root tenant and the schema of the
// Postgres application. Outputs: goldens/1.8.0 transcript 01.

import { bi } from '../../../../core/i18n';
import type { CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { release, typedOk } from './common';

export const inspect: CozyLab = {
  id: 'c0.inspect',
  title: bi('Осмотр платформы', 'Inspecting the platform'),
  intro: bi(
    'Вы пройдёте по слоям платформы снизу вверх: найдёте классы хранения, ресурсы самого Cozystack, HelmRelease корневого тенанта и схему приложения Postgres, по которой API проверяет каждый заказ.',
    'You will walk through the platform\'s layers from the bottom up: find the storage classes, the resources of Cozystack itself, the HelmRelease of the root tenant and the schema of the Postgres application, which the API checks every order against.',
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
          'Нижний слой платформы — хранилище. Команда `kubectl get storageclass` покажет два класса: `local` хранит данные на диске одного узла, а `replicated` держит копии тома на трёх узлах через LINSTOR и DRBD, поэтому том переживает потерю одного сервера.',
          'The lowest layer of the platform is storage. The command `kubectl get storageclass` shows two classes: `local` keeps data on the disk of one node, while `replicated` keeps copies of the volume on three nodes through LINSTOR and DRBD, so the volume survives the loss of one server.',
        ),
        bi(
          'Сам Cozystack добавляет в Kubernetes свои ресурсы. Выведите определения ресурсов группы `cozystack.io` командой `kubectl get crd | grep cozystack.io` и найдите среди них `applicationdefinitions.cozystack.io`, которые вы видели в первой лабораторной.',
          'Cozystack adds its own resources to Kubernetes. List the resource definitions of the group `cozystack.io` with `kubectl get crd | grep cozystack.io` and find `applicationdefinitions.cozystack.io` among them, which you saw in the first lab.',
        ),
      ],
      goals: [
        {
          id: 'storageclasses',
          text: bi('Найти классы хранения local и replicated', 'Find the storage classes local and replicated'),
          hint: bi('Наберите `kubectl get storageclass`.', 'Type `kubectl get storageclass`.'),
          check: (f) => f.c.storageClasses.includes('local') && f.c.storageClasses.includes('replicated') && !!typedOk(f.c, /\b(storageclass(es)?|sc)\b/, [/^local\s/m, /^replicated\s/m]),
        },
        {
          id: 'crds',
          text: bi('Вывести CRD группы cozystack.io', 'List the CRDs of the group cozystack.io'),
          hint: bi('Наберите `kubectl get crd | grep cozystack.io`.', 'Type `kubectl get crd | grep cozystack.io`.'),
          check: (f) => !!typedOk(f.c, /\b(crd|crds|customresourcedefinitions?)\b/, ['applicationdefinitions.cozystack.io']),
        },
      ],
    },
    {
      id: 'releases',
      title: bi('HelmRelease корневого тенанта', 'The HelmRelease of the root tenant'),
      minutes: '10–18',
      body: [
        bi(
          'Всё, что платформа разворачивает, она разворачивает чартами Helm через Flux: каждый тенант и каждое приложение — это HelmRelease. Корневой тенант описан HelmRelease `tenant-root` в одноимённом пространстве имён. Выведите его командой `kubectl get hr -n tenant-root tenant-root` и посмотрите на столбец READY: True означает, что чарт установлен.',
          'Everything the platform deploys, it deploys as Helm charts through Flux: every tenant and every application is a HelmRelease. The root tenant is the HelmRelease `tenant-root` in the namespace of the same name. Show it with `kubectl get hr -n tenant-root tenant-root` and look at the READY column: True means the chart is installed.',
        ),
      ],
      goals: [
        {
          id: 'hr-root',
          text: bi('Найти HelmRelease tenant-root и его условие Ready', 'Find the HelmRelease tenant-root and its Ready condition'),
          hint: bi('Наберите `kubectl get hr -n tenant-root tenant-root`.', 'Type `kubectl get hr -n tenant-root tenant-root`.'),
          check: (f) => release(f.c, 'tenant-root', 'tenant-root')?.ready?.status === 'True' && !!typedOk(f.c, /\b(hr|helmreleases?)\b/, [/tenant-root\s+\S+\s+True/]),
        },
      ],
    },
    {
      id: 'schema',
      title: bi('Схема приложения Postgres', 'The schema of the Postgres application'),
      minutes: '18–25',
      body: [
        bi(
          'У каждого приложения каталога есть схема параметров, и API проверяет по ней заказ до того, как платформа начнёт что-либо разворачивать. Команда `kubectl explain postgres.spec` покажет поля заказа базы данных. Найдите среди них `replicas`, число экземпляров, и `size`, размер тома каждого экземпляра: в модуле 4 вы зададите их сами.',
          'Every catalog application has a schema of parameters, and the API checks an order against it before the platform deploys anything. The command `kubectl explain postgres.spec` shows the fields of a database order. Find `replicas`, the number of instances, and `size`, the volume size of each instance, among them: in module 4 you will set them yourself.',
        ),
      ],
      goals: [
        {
          id: 'explain',
          text: bi('Найти поля replicas и size в схеме Postgres', 'Find the fields replicas and size in the Postgres schema'),
          hint: bi('Наберите `kubectl explain postgres.spec`.', 'Type `kubectl explain postgres.spec`.'),
          check: (f) => !!typedOk(f.c, /\bexplain\s+postgres(es)?(\.apps\.cozystack\.io)?(\.spec|\s)/, [/\breplicas\b/, /\bsize\b/]),
        },
      ],
    },
  ],
};
