// Module 2, lab lesson «Осмотр платформы» (lab c0.inspect). The learner finds
// the storage classes local and replicated, the CRDs of the cozystack.io
// group, the HelmRelease tenant-root and its Ready condition, and the schema
// of the Postgres application through `kubectl explain postgres.spec`.

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { C0, S, VERIFIED, lab, src, text } from '../m1/shared';

export const labInspect: Lesson = {
  id: `${C0}.lab-inspect`,
  block: C0,
  title: bi('Лабораторная: осмотр платформы', 'Lab: inspecting the platform'),
  summary: bi(
    'Вы проходите по слоям Cozystack командами kubectl: находите классы хранения `local` и `replicated`, служебные виды группы `cozystack.io`, HelmRelease, из которого платформа готовит место для первых клиентов, и схему параметров приложения Postgres.',
    'You walk through the layers of Cozystack with kubectl: you find the storage classes `local` and `replicated`, the platform’s own kinds in the `cozystack.io` group, the HelmRelease from which the platform prepares a place for its first clients, and the parameter schema of the Postgres application.',
  ),
  introduces: [],
  uses: ['cozy.storage-class-local-replicated', 'cozy.linstor', 'cozy.package', 'cozy.package-source', 'cozy.application-definition', 'cozy.flux', 'cozy.apps-api', 'k8s.storageclass', 'k8s.crd', 'k8s.helm-release'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.install, S.storage, S.api, S.flux, S.apps]),
  sections: [
    text(
      'why',
      'Модель пирога показала, как слои зависят друг от друга, а в этой лабораторной вы найдёте каждый из них в настоящем API. Это та же работа, которую дежурный «Веллума» делает в начале любого расследования: прежде чем искать неисправность, нужно знать, где в кластере лежит каждая часть платформы и как выглядит её исправное состояние. Всё, что вы увидите, складывается из объектов Kubernetes, поэтому хватит команд `kubectl get`, `kubectl describe` и `kubectl explain`.',
      'The cake model showed how the layers depend on each other, and in this lab you find each of them in the real API. It is the same work Vellum’s on-call engineer does at the start of any investigation: before looking for a fault, you need to know where in the cluster each part of the platform lives and what its healthy state looks like. Everything you will see is made of Kubernetes objects, so `kubectl get`, `kubectl describe` and `kubectl explain` are enough.',
      'hook',
      ['Зачем эта лабораторная', 'Why this lab'],
    ),
    text(
      'plan',
      'Лабораторная открывается кнопкой «Запустить лабораторную»; если вы уже запускали платформу в этом визите, она откроется сразу. Работайте от имени администратора платформы. Сначала вы найдёте классы хранения и посмотрите, какой из них стоит по умолчанию. Затем выведете служебные виды объектов, которые платформа добавила в группу `cozystack.io`, среди них Package, PackageSource и ApplicationDefinition из прошлого урока. Потом найдёте HelmRelease `tenant-root` в пространстве имён `tenant-root` и проверите его условие Ready: из этого релиза платформа готовит место для первых клиентов, и о нём подробно расскажет модуль 3. Наконец, командой `kubectl explain` вы посмотрите, какие параметры клиент может задать при заказе Postgres.',
      'The lab opens with the “Start the lab” button; if you already started the platform during this visit, it opens at once. Work as the platform administrator. First you find the storage classes and see which one is the default. Then you list the platform’s own kinds that it added to the `cozystack.io` group, among them Package, PackageSource and ApplicationDefinition from the previous lesson. Then you find the HelmRelease `tenant-root` in the `tenant-root` namespace and check its Ready condition: from this release the platform prepares a place for its first clients, and module 3 covers it in detail. Finally, with `kubectl explain` you see which parameters a client can set when ordering Postgres.',
      'try',
      ['Что вы сделаете', 'What you will do'],
    ),
    lab('c0.inspect'),
    text(
      'seen',
      'Классов хранения два, и оба выдаёт один драйвер, `linstor.csi.linbit.com`. Класс `local` помечен как класс по умолчанию, поэтому заявка на том без указания класса получит том на одном узле. На эталонной установке такой том получила база данных:\n\n```\n$ kubectl get pvc -n tenant-academy\nNAME                STATUS   VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS   VOLUMEATTRIBUTESCLASS   AGE\npostgres-orders-1   Bound    pvc-a7106207-f8c7-4d65-a573-5bb645f69d89   2Gi        RWO            local          <unset>                 21s\n```\n\nВ группе `cozystack.io` вы нашли определения служебных видов платформы. Package и PackageSource описывают, что установлено и что можно установить, ApplicationDefinition описывает приложения каталога, а остальные виды, например WorkloadMonitor, платформа использует, чтобы следить за состоянием заказанных приложений; о нём расскажет модуль 4. Обратите внимание, что заказываемых клиентами видов вроде `Postgres` среди этих CRD нет: их обслуживает cozystack-api в отдельной группе `apps.cozystack.io`, и определения CRD им не нужны.\n\nHelmRelease `tenant-root` устроен так же, как любой релиз платформы: его ставит Flux, и условие Ready со значением True означает, что чарт установлен. Если бы оно было False, причина стояла бы в столбце `STATUS`, как у любого HelmRelease.\n\nНаконец, `kubectl explain postgres.spec` прочитал схему из ApplicationDefinition `postgres`. Поле `replicas` задаёт число копий базы, по умолчанию две, а поле `size` задаёт размер тома под данные, по умолчанию 10Gi. Те же поля консоль показывает в форме заказа, потому что строит её по той же схеме. В модуле 4 вы закажете базу и зададите эти поля сначала в консоли, а потом в манифесте для kubectl.',
      'There are two storage classes, and one driver, `linstor.csi.linbit.com`, serves both. The `local` class is marked as the default, so a volume claim that names no class gets a volume on one node. On the reference installation the database got such a volume:\n\n```\n$ kubectl get pvc -n tenant-academy\nNAME                STATUS   VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS   VOLUMEATTRIBUTESCLASS   AGE\npostgres-orders-1   Bound    pvc-a7106207-f8c7-4d65-a573-5bb645f69d89   2Gi        RWO            local          <unset>                 21s\n```\n\nIn the `cozystack.io` group you found the definitions of the platform’s own kinds. Package and PackageSource describe what is installed and what can be installed, ApplicationDefinition describes the catalog applications, and the platform uses the other kinds, such as WorkloadMonitor, to watch the state of ordered applications; module 4 covers it. Note that the kinds clients order, such as `Postgres`, are not among these CRDs: cozystack-api serves them in the separate `apps.cozystack.io` group, and they need no CRD definitions.\n\nThe HelmRelease `tenant-root` works like any release of the platform: Flux installs it, and a Ready condition with the value True means the chart is installed. Had it been False, the reason would be in the `STATUS` column, as for any HelmRelease.\n\nFinally, `kubectl explain postgres.spec` read the schema from the `postgres` ApplicationDefinition. The `replicas` field sets the number of database copies, two by default, and the `size` field sets the size of the data volume, 10Gi by default. The console shows the same fields in its order form, because it builds the form from the same schema. In module 4 you will order a database and set these fields, first in the console and then in a manifest for kubectl.',
      'review',
      ['Что вы увидели', 'What you saw'],
    ),
  ],
};
