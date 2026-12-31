// Module 2, lab lesson «Осмотр платформы» (lab c0.inspect). Before the lab the
// lesson introduces the storage classes local and replicated, which the learner
// then finds in the cluster. The learner finds
// the storage classes local and replicated, the CRDs of the cozystack.io
// group, the HelmRelease tenant-root and its Ready condition, and the schema
// of the Postgres application through `kubectl explain postgres.spec`. After
// the lab a folded section explains the result with the real 1.8.0 output,
// and one question checks what the learner saw.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { C0, S, VERIFIED, lab, mcq, more, options, quiz, src, text } from '../m1/shared';

export const LAB_INSPECT_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.m2-replicated',
    bi(
      'Виртуальная машина клиента должна продолжить работу на другом узле, если её узел выключат. Какой класс хранения подходит для её диска?',
      'A client’s virtual machine must keep running on another node if its node is shut down. Which storage class suits its disk?',
    ),
    options(
      [bi('`replicated`: копии тома лежат на нескольких узлах', '`replicated`: copies of the volume sit on several nodes'), bi('Копия на другом узле позволяет запустить машину там с теми же данными.', 'A copy on another node lets the machine start there with the same data.')],
      [bi('`local`: том лежит на диске того узла, где работает машина', '`local`: the volume sits on the disk of the node where the machine runs'), bi('Том `local` лежит на одном узле и не выдаётся в режиме ReadWriteMany, нужном диску машины, поэтому машина не запустится.', 'A `local` volume sits on one node and is not provided in the ReadWriteMany mode a machine’s disk needs, so the machine will not start.')],
      [bi('Любой: Kubernetes сам скопирует диск на другой узел при выключении', 'Either: Kubernetes copies the disk to another node itself on shutdown'), bi('Kubernetes не копирует данные томов. Копии тома хранит хранилище, и только для томов класса `replicated`.', 'Kubernetes does not copy volume data. Storage keeps the copies, and only for `replicated` volumes.')],
    ),
    ['cozy.storage-class-local-replicated'],
  ),
  mcq(
    'cozy.q.m2-lab-crd',
    bi(
      'В выводе `kubectl get crd | grep cozystack.io` есть `applicationdefinitions.cozystack.io` и `packages.cozystack.io`, но нет определения для вида `Postgres`. Почему его там нет, хотя Postgres можно заказать командой `kubectl apply`?',
      'The output of `kubectl get crd | grep cozystack.io` has `applicationdefinitions.cozystack.io` and `packages.cozystack.io` but no definition for the `Postgres` kind. Why is it missing, even though Postgres can be ordered with `kubectl apply`?',
    ),
    options(
      [bi('Группу `apps.cozystack.io` обслуживает cozystack-api через API Aggregation Layer, и CRD ей не нужны', 'cozystack-api serves the `apps.cozystack.io` group through the API Aggregation Layer, and the group needs no CRDs'), bi('cozystack-api сам отвечает на запросы к виду `Postgres` по схеме из ApplicationDefinition `postgres`, поэтому определения CRD для этого вида нет.', 'cozystack-api responds to requests for the `Postgres` kind itself, using the schema from the `postgres` ApplicationDefinition, so there is no CRD for this kind.')],
      [bi('Postgres ещё никто не заказал, а CRD появляется только после первого заказа', 'Nobody has ordered Postgres yet, and a CRD appears only after the first order'), bi('Определения видов не зависят от заказов: `kubectl explain postgres.spec` работает и тогда, когда ни одной базы ещё нет.', 'Kind definitions do not depend on orders: `kubectl explain postgres.spec` works even before any database exists.')],
      [bi('Вид `Postgres` принадлежит оператору CloudNativePG и лежит в его группе', 'The `Postgres` kind belongs to the CloudNativePG operator and lives in its group'), bi('У CloudNativePG свой вид Cluster в группе `postgresql.cnpg.io`. Вид `Postgres`, который заказывают команды, лежит в группе `apps.cozystack.io`.', 'CloudNativePG has its own Cluster kind in the `postgresql.cnpg.io` group. The `Postgres` kind that teams order lives in the `apps.cozystack.io` group.')],
    ),
    ['cozy.application-definition', 'cozy.apps-api'],
  ),
];

export const labInspect: Lesson = {
  id: `${C0}.lab-inspect`,
  block: C0,
  title: bi('Лабораторная работа «Осмотр платформы»', 'Lab: inspecting the platform'),
  summary: bi(
    'Вы проходите по слоям Cozystack командами kubectl: находите классы хранения `local` и `replicated`, служебные виды группы `cozystack.io`, HelmRelease `tenant-root`, по которому платформа создаёт корневой тенант, место для первых клиентов, и схему параметров приложения Postgres.',
    'You walk through the layers of Cozystack with kubectl: you find the storage classes `local` and `replicated`, the platform’s own kinds in the `cozystack.io` group, the `tenant-root` HelmRelease, from which the platform creates the root tenant, the place for its first clients, and the parameter schema of the Postgres application.',
  ),
  introduces: ['cozy.storage-class-local-replicated'],
  uses: ['cozy.linstor', 'cozy.package', 'cozy.package-source', 'cozy.application-definition', 'cozy.flux', 'cozy.apps-api', 'k8s.storageclass', 'k8s.crd', 'k8s.helm-release'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.install, S.storage, S.api, S.flux, S.apps]),
  sections: [
    text(
      'why',
      'Модель пирога показала, как слои зависят друг от друга, а в этой лабораторной вы найдёте каждый из них в настоящем API. Это та же работа, которую дежурный платформенной команды «Веллума» делает в начале любого расследования: прежде чем искать неисправность, нужно знать, где в кластере лежит каждая часть платформы и как выглядит её исправное состояние. Всё, что вы увидите, складывается из объектов Kubernetes, поэтому хватит команд `kubectl get`, `kubectl describe` и `kubectl explain`.',
      'The cake model showed how the layers depend on each other, and in this lab you find each of them in the real API. It is the same work the on-call engineer of Vellum’s platform team does at the start of any investigation: before looking for a fault, you need to know where in the cluster each part of the platform lives and what its healthy state looks like. Everything you will see is made of Kubernetes objects, so `kubectl get`, `kubectl describe` and `kubectl explain` are enough.',
      'hook',
      ['Зачем эта лабораторная', 'Why this lab'],
    ),
    text(
      'classes',
      'Первое, что вы найдёте в лабораторной, — классы хранения. В уроке о слоях вы видели, что тома подам и машинам выдаёт LINSTOR, а какой том получит приложение, решает [[k8s.storageclass|StorageClass]] в его заявке ([урок о хранилище](/ru/lesson/k8s-1.storage)). При установке Cozystack администратор создаёт по документации [[cozy.storage-class-local-replicated|два класса хранения]], `local` и `replicated`. Том класса `local` лежит на диске одного узла рядом с подом: он быстрый, но, когда узел выключен, данные недоступны. Том класса `replicated` хранит копии на нескольких узлах, поэтому машина может продолжить работу на другом узле. Базы данных с двумя и более экземплярами обычно получают тома `local`, потому что копии данных у них и так есть на других экземплярах, а машинам нужен `replicated`, и диск виртуальной машины получает этот класс по умолчанию. Подробнее о выборе класса рассказывает модуль 6.',
      'The first thing you find in the lab is the storage classes. In the lesson on layers you saw that LINSTOR provides volumes to pods and machines, and the [[k8s.storageclass|StorageClass]] in an application’s claim decides which volume it gets ([the lesson on storage](/en/lesson/k8s-1.storage)). While installing Cozystack, the administrator follows the documentation and creates [[cozy.storage-class-local-replicated|two storage classes]], `local` and `replicated`. A `local` volume sits on one node’s disk next to the pod: it is fast, but when the node is off, the data is unavailable. A `replicated` volume keeps copies on several nodes, so a machine can keep running on another node. Databases with two or more instances usually get `local` volumes, because their data already has replicas on the other instances, while machines need `replicated`, and a virtual machine’s disk gets this class by default. Module 6 explains how to choose a class in more detail.',
    ),
    quiz('classes-check', 'cozy.q.m2-replicated'),
    text(
      'plan',
      'Лабораторная открывается кнопкой «Запустить лабораторную»; если вы уже запускали платформу в этом визите, она откроется сразу. Работайте от имени администратора кластера. Сначала вы найдёте классы хранения и посмотрите, какой из них стоит по умолчанию. Затем выведете служебные виды объектов, которые платформа добавила в группу `cozystack.io`, среди них Package, PackageSource и ApplicationDefinition из прошлого урока. Потом найдёте HelmRelease `tenant-root` в пространстве имён `tenant-root` и проверите его условие Ready: по этому релизу платформа создаёт корневой тенант, место для первых клиентов, и подробно о нём расскажет модуль 3. В конце командой `kubectl explain` вы посмотрите, какие параметры клиент может задать при заказе Postgres.',
      'The lab opens with the “Start the lab” button; if you already started the platform during this visit, it opens at once. Work as the cluster administrator. First you find the storage classes and see which one is the default. Then you list the platform’s own kinds that it added to the `cozystack.io` group, among them Package, PackageSource and ApplicationDefinition from the previous lesson. Then you find the `tenant-root` HelmRelease in the `tenant-root` namespace and check its Ready condition: from this release the platform creates the root tenant, the place for its first clients, and module 3 covers it in detail. At the end, with `kubectl explain`, you see which parameters a client can set when ordering Postgres.',
      'try',
      ['Что вы сделаете', 'What you will do'],
    ),
    lab('c0.inspect'),
    ...more(
      text(
        'seen',
        'Классов хранения два, и оба выдаёт один драйвер, `linstor.csi.linbit.com`. Класс `local` помечен как класс по умолчанию, поэтому заявка на том, в которой класс не указан, получает том на одном узле. Так классы выглядят на установке, сделанной по документации:\n\n```\n$ kubectl get storageclasses\nNAME              PROVISIONER              RECLAIMPOLICY   VOLUMEBINDINGMODE      ALLOWVOLUMEEXPANSION   AGE\nlocal (default)   linstor.csi.linbit.com   Delete          WaitForFirstConsumer   true                   12d\nreplicated        linstor.csi.linbit.com   Delete          Immediate              true                   12d\n```\n\nКласс по умолчанию действует, только если заявку создают без класса. Приложение может подставить свой класс само: чарт диска виртуальной машины VMDisk, если клиент не указал класс, ставит `replicated`, а чарт Postgres оставляет поле пустым, и тома базы получают `local`.\n\nВ группе `cozystack.io` лежат определения служебных видов платформы. Package и PackageSource описывают, что установлено и что можно установить, ApplicationDefinition описывает приложения каталога, а остальные виды, например WorkloadMonitor, платформа использует, чтобы следить за состоянием заказанных приложений; о нём расскажет модуль 4. Заказываемых клиентами видов вроде `Postgres` среди этих CRD нет: их обслуживает cozystack-api в отдельной группе `apps.cozystack.io`, и определения CRD им не нужны.\n\nHelmRelease `tenant-root` устроен так же, как любой релиз платформы: его ставит Flux, и условие Ready со значением True означает, что чарт установлен. Если бы оно было False, причина стояла бы в столбце `STATUS`, как у любого HelmRelease.\n\nКоманда `kubectl explain postgres.spec` читает схему из ApplicationDefinition `postgres`. Поле `replicas` задаёт число экземпляров базы, по умолчанию два, а поле `size` задаёт размер тома под данные, по умолчанию 10Gi. Те же поля консоль показывает в форме заказа, потому что строит её по той же схеме. В модуле 4 вы закажете базу и зададите эти поля сначала в консоли, а потом в манифесте для kubectl.',
        'There are two storage classes, and one driver, `linstor.csi.linbit.com`, serves both. The `local` class is marked as the default, so a volume claim that names no class gets a volume on one node. This is how the classes look on an installation made by the documentation:\n\n```\n$ kubectl get storageclasses\nNAME              PROVISIONER              RECLAIMPOLICY   VOLUMEBINDINGMODE      ALLOWVOLUMEEXPANSION   AGE\nlocal (default)   linstor.csi.linbit.com   Delete          WaitForFirstConsumer   true                   12d\nreplicated        linstor.csi.linbit.com   Delete          Immediate              true                   12d\n```\n\nThe default class applies only when a claim is created without a class. An application can set its own class: the chart of a virtual machine disk, VMDisk, sets `replicated` when the client names no class, while the Postgres chart leaves the field empty, and the database volumes get `local`.\n\nThe `cozystack.io` group holds the definitions of the platform’s own kinds. Package and PackageSource describe what is installed and what can be installed, ApplicationDefinition describes the catalog applications, and the platform uses the other kinds, such as WorkloadMonitor, to watch the state of ordered applications; module 4 covers WorkloadMonitor. The kinds clients order, such as `Postgres`, are not among these CRDs: cozystack-api serves them in the separate `apps.cozystack.io` group, and they need no CRD definitions.\n\nThe HelmRelease `tenant-root` works like any release of the platform: Flux installs it, and a Ready condition with the value True means the chart is installed. Had it been False, the reason would be in the `STATUS` column, as for any HelmRelease.\n\n`kubectl explain postgres.spec` reads the schema from the `postgres` ApplicationDefinition. The `replicas` field sets the number of database instances, two by default, and the `size` field sets the size of the data volume, 10Gi by default. The console shows the same fields in its order form, because it builds the form from the same schema. In module 4 you will order a database and set these fields, first in the console and then in a manifest for kubectl.',
        'review',
        ['После лабораторной: что вы увидели', 'After the lab: what you saw'],
      ),
    ),
    quiz('seen-check', 'cozy.q.m2-lab-crd'),
  ],
};
