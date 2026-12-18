// Module 6, lesson «Почему бакет не создаётся». The golden 06-bucket.txt
// read as a route: the console's Ready and the honest WorkloadsReady, what
// the tenant sees itself (the application's conditions, the events of its
// namespace) and what only the platform team sees (the BucketClaim, the
// BucketClasses, the namespace label, the parent Tenant's spec.seaweedfs),
// then the fix and the two traps after it. The class name is written into the
// BucketClaim when the bucket is installed (packages/apps/bucket/templates/
// bucketclaim.yaml), so a claim waiting for `tenant-root` is not moved to a
// store turned on in academy itself. The keys Secret
// bucket-<name>-<user>-credentials is rendered by the HelmRelease
// bucket-<name>-system only if the driver's Secret exists at render time, and
// an empty lookup is skipped until that release is really upgraded (comment
// and `if $existingSecret` in packages/system/bucket/templates/
// user-credentials.yaml; its values are users and ui, packages/apps/bucket/
// templates/helmrelease.yaml; no repair for tenant buckets in 1.8.0). No live
// stand for 1.8.0 was available, so the lesson states only what this code
// guarantees. The lesson comes before the lab c1.bucket-exports (review-01,
// item 4). C0's app-status lesson
// already showed the conditions of this golden; this lesson goes further and
// does not repeat that case study. The golden was recorded as cluster admin;
// tenant roles (packages/system/cozystack-basics/templates/clusterroles.yaml)
// read events but no objectstorage.k8s.io objects and no namespaces.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, mcq, options, quiz, S, src, summary, text } from '../m4/shared';

const TENANT_VIEW = `$ kubectl get buckets.apps.cozystack.io -n tenant-academy artifacts
NAME        READY   WORKLOADS   AGE     VERSION
artifacts   True    False       6m40s   05f500024cc2

$ kubectl get buckets.apps.cozystack.io -n tenant-academy artifacts -o jsonpath='{range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{"\\n"}{end}'
Ready=True InstallSucceeded: Helm install succeeded for release tenant-academy/bucket-artifacts.v1 with chart bucket@0.0.0+05f500024cc2
Released=True InstallSucceeded: Helm install succeeded for release tenant-academy/bucket-artifacts.v1 with chart bucket@0.0.0+05f500024cc2
WorkloadsReady=False BucketClaimNotReady: BucketClaim bucket-artifacts of bucket class tenant-root is not provisioned`;

const PLATFORM_VIEW = `$ kubectl describe bucketclaims.objectstorage.k8s.io -n tenant-academy 2>&1 | sed -n '/^Spec:/,$p'
Spec:
  Bucket Class Name:  tenant-root
  Protocols:
    s3
Events:
  Type     Reason              Age                   From                     Message
  ----     ------              ----                  ----                     -------
  Warning  FailedCreateBucket  19s (x21 over 6m41s)  cosi-controller-manager  bucketclasses.objectstorage.k8s.io "tenant-root" not found

$ kubectl get bucketclasses.objectstorage.k8s.io 2>&1
No resources found

$ kubectl get namespace tenant-academy -o jsonpath='{.metadata.labels.namespace\\.cozystack\\.io/seaweedfs}{"\\n"}'
tenant-root

$ kubectl get tenants.apps.cozystack.io -n tenant-root root -o jsonpath='{.spec.seaweedfs}{"\\n"}'
false`;

export const NOT_CREATED_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m6-read-cond',
    bi('Команда видит у бакета `exports` строку `WorkloadsReady=False BucketClaimNotReady: BucketClaim bucket-exports of bucket class tenant-root is not provisioned`. Что из неё следует?', 'The team sees this line for the bucket `exports`: `WorkloadsReady=False BucketClaimNotReady: BucketClaim bucket-exports of bucket class tenant-root is not provisioned`. What follows from it?'),
    options(
      [bi('чарт установился, но хранилище корневого тенанта бакет не создало, и ключей у пользователей пока нет', 'the chart installed, but the root tenant’s store has not created the bucket, and the users have no keys yet'), bi('Класс `tenant-root` называет хранилище, от которого бакет ждёт выполнения заявки, а заявка не выполнена.', 'The class `tenant-root` names the store the bucket expects to fulfil its claim, and the claim is not fulfilled.')],
      [bi('бакет создан, но ещё не заполнен файлами', 'the bucket was created but has no files yet'), bi('Пустой бакет считается готовым. Здесь сама заявка на бакет не выполнена.', 'An empty bucket counts as ready. Here the claim for the bucket itself is not fulfilled.')],
      [bi('чарт `bucket` установился с ошибкой и его нужно поставить заново', 'the `bucket` chart failed to install and must be installed again'), bi('Чарт установился, и об этом говорит условие Ready с причиной InstallSucceeded. Повторная установка заявку не выполнит.', 'The chart installed: Ready with reason InstallSucceeded says so. Installing it again will not fulfil the claim.')],
    ),
    ['cozy.cosi', 'cozy.app-conditions'],
  ),
  {
    id: 'cozy.q.c1-m6-route',
    kind: 'order',
    prompt: bi('Бакет `exports` в консоли показывает Ready, а ключей у задания выгрузки нет. Расставьте шаги поиска и исправления причины в том порядке, в каком их проходят команда тенанта и платформенная команда.', 'The bucket `exports` shows Ready in the console, but the export job has no keys. Arrange the steps of finding and fixing the cause in the order the tenant’s team and the platform team go through them.'),
    steps: [
      { id: 'cond', text: bi('команда читает условия приложения и находит WorkloadsReady=False с причиной BucketClaimNotReady', 'the team reads the application’s conditions and finds WorkloadsReady=False with reason BucketClaimNotReady') },
      { id: 'events', text: bi('команда выводит события своего пространства имён и видит, что класса `tenant-root` нет', 'the team lists the events of its namespace and sees that the class `tenant-root` does not exist') },
      { id: 'label', text: bi('платформенная команда проверяет, на чьё хранилище указывает метка пространства имён `tenant-academy`', 'the platform team checks whose store the label of the namespace `tenant-academy` points to') },
      { id: 'tenant', text: bi('платформенная команда находит, что у этого тенанта `seaweedfs` выключен, и включает хранилище, после чего заявка на бакет выполняется', 'the platform team finds that `seaweedfs` is off in that tenant and turns the store on, after which the claim for the bucket is fulfilled') },
      { id: 'reorder', text: bi('команда меняет заказ бакета, чтобы платформа заново установила `bucket-exports-system` и создала секреты ключей', 'the team changes the bucket order so that the platform installs `bucket-exports-system` again and creates the keys secrets') },
    ],
    explain: bi('Первые два шага команда тенанта делает сама, потому что ей видны условия приложения и события. Метку пространства имён и объект Tenant родителя видит только платформенная команда. Заказ меняют в конце, потому что секрет ключей создаёт HelmRelease `bucket-exports-system` при установке, а при его первой установке ключей у драйвера ещё не было.', 'The tenant’s team takes the first two steps itself: it can see the application’s conditions and the events. Only the platform team sees the namespace label and the parent’s Tenant object. The order is changed at the end because the keys secret is created by the HelmRelease `bucket-exports-system` when it is installed, and the driver had no keys yet when it was first installed.'),
    concepts: ['cozy.cosi', 'cozy.bucket-keys', 'cozy.inherited-service'],
  },
];

export const bucketNotCreated: Lesson = {
  id: 'cozystack-app-teams.bucket-not-created',
  block: BLOCK,
  title: bi('Почему бакет не создаётся', 'Why a bucket is not created'),
  summary: bi(
    'Бакет может показывать Ready и при этом не существовать. На записи настоящей платформы урок проходит путь от условия WorkloadsReady до выключенного хранилища, показывает, какую часть пути команда тенанта проходит сама, а какую — платформенная команда, и что делать с бакетом после того, как хранилище включили.',
    'A bucket can show Ready and still not exist. On a recording of a real platform the lesson follows the route from the WorkloadsReady condition to a store that is turned off, shows which part of the route the tenant’s team covers itself and which the platform team does, and what to do with the bucket once the store is on.',
  ),
  introduces: [],
  uses: ['cozy.bucket', 'cozy.cosi', 'cozy.bucket-keys', 'cozy.seaweedfs', 'cozy.inherited-service', 'cozy.app-conditions', 'cozy.workload-monitor', 'cozy.access-level'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.bucket, S.bucketChart, S.bucketSystemChart, S.objectStorage, S.cosi]),
  sections: [
    text(
      'hook',
      'Команда заказывает бакет, консоль отмечает его готовым, а ключей у задания выгрузки так и нет. Так бывает на настоящей платформе: эталон для курса записывали на платформе, где хранилище не было включено ни в одном тенанте, и бакет `artifacts` там вёл себя так же. В курсе «Основы Cozystack» ([урок о состоянии приложения](#/lesson/cozystack-fundamentals.app-status)) вы прочитали его условия. Этот урок проходит весь путь до причины и показывает, что из него команда тенанта видит сама, о чём просит платформенную команду и что делать с бакетом, когда хранилище появилось. В лабораторной после урока вы пройдёте этот путь сами на бакете `exports`.',
      'A team orders a bucket, the console marks it ready, and the export job still has no keys. It happens on a real platform: the course reference was recorded on a platform where storage was turned on in no tenant, and the bucket `artifacts` behaved the same way there. In the Cozystack Fundamentals lesson on [application status](#/lesson/cozystack-fundamentals.app-status) you read its conditions. This lesson follows the whole route to the cause and shows what of it the tenant’s team sees itself, what it asks the platform team for, and what to do with the bucket once the store exists. In the lab after the lesson you will go this way yourself with the bucket `exports`.',
      'hook',
    ),
    text(
      'tenant',
      'Команда тенанта начинает с того, что видит сама. Консоль показывает Ready, потому что чарт установился, а условие WorkloadsReady говорит правду: заявка на бакет не выполнена, и в ней назван класс хранилища `tenant-root`:',
      'The tenant’s team starts with what it can see itself. The console shows Ready because the chart installed, while the WorkloadsReady condition tells the truth: the claim for the bucket is not fulfilled, and it names the store class `tenant-root`:',
    ),
    figure('tenant-view', TENANT_VIEW),
    text(
      'events',
      'Саму заявку BucketClaim тенант прочитать не может: ни один его уровень доступа не даёт прав на объекты COSI. Зато события своего пространства имён видны любому уровню доступа тенанта, и команда `kubectl get events -n tenant-academy` покажет предупреждение FailedCreateBucket от `cosi-controller-manager` с текстом `bucketclasses.objectstorage.k8s.io "tenant-root" not found`. Этого достаточно, чтобы понять, что бакет ждёт хранилища, которого на платформе нет, и написать платформенной команде точный запрос.',
      'The tenant cannot read the BucketClaim itself: none of its access levels gives rights on COSI objects. But the events of its namespace are visible to every level, and `kubectl get events -n tenant-academy` shows the FailedCreateBucket warning from `cosi-controller-manager` with the text `bucketclasses.objectstorage.k8s.io "tenant-root" not found`. That is enough to understand that the bucket is waiting for a store the platform does not have, and to send the platform team a precise request.',
    ),
    quiz('check-cond', 'cozy.q.c1-m6-read-cond'),
    text(
      'platform',
      'Дальше путь проходит платформенная команда с правами администратора кластера. Так он выглядел в эталонной записи: заявка ждёт класса `tenant-root`, классов бакетов на платформе нет вовсе, метка пространства имён `tenant-academy` отправляет academy к хранилищу корневого тенанта, а у корневого тенанта `seaweedfs` выключен:',
      'From here the route is covered by the platform team with cluster administrator rights. This is how it looked in the reference recording: the claim waits for the class `tenant-root`, the platform has no bucket classes at all, the label of the namespace `tenant-academy` sends academy to the root tenant’s store, and the root tenant has `seaweedfs` turned off:',
    ),
    figure('platform-view', PLATFORM_VIEW),
    text(
      'fix',
      'Оба способа исправления меняют объект Tenant, а он лежит в пространстве имён родительского тенанта, поэтому выполняет их администратор родителя или платформенная команда, а не команда academy. Можно включить `seaweedfs: true` у корневого тенанта, и тогда хранилище получат все тенанты, которые его наследуют. Можно включить его в объекте Tenant самого academy, и тогда у команды будет своё хранилище, а метка пространства имён начнёт указывать на `tenant-academy`.\n\nПосле этого остаются две ловушки. Первая касается класса. Его имя чарт записывает в заявку BucketClaim при установке бакета, и сам по себе этот класс в заявке не меняется. Если хранилище включили корневому тенанту, класс `tenant-root` появится, и заявка, которая его ждала, будет выполнена. Если же хранилище получил сам academy, заявка по-прежнему ждёт класса `tenant-root`, поэтому такой бакет удаляют и заказывают заново. Файлов в нём нет, потому что бакет так и не был создан, поэтому команда удаляет его без потерь.\n\nВторая ловушка касается ключей. Секрет `bucket-<имя>-<пользователь>-credentials` создаёт отдельный HelmRelease `bucket-<имя>-system`, и создаёт только для тех пользователей, чьи ключи драйвер уже записал в свой секрет к моменту установки этого HelmRelease. Если ключей тогда ещё не было, секрет сам не появится: контроллер Helm не устанавливает чарт повторно, пока не изменились его значения, и обычная сверка HelmRelease не помогает. Значения `bucket-<имя>-system` повторяют список пользователей и поле `ui` из заказа бакета, поэтому команда может сама добиться повторной установки, изменив в заказе одно из них. Платформенная команда может обновить этот HelmRelease принудительно, поставив на него аннотации `reconcile.fluxcd.io/forceAt` и `reconcile.fluxcd.io/requestedAt` с одинаковым значением.',
      'Both fixes change a Tenant object, and it lives in the parent tenant’s namespace, so they are done by the parent’s administrator or by the platform team, not by the academy team. You can turn on `seaweedfs: true` in the root tenant, and then every tenant that inherits it gets the store. Or you can turn it on in the Tenant object of academy itself, and then the team has a store of its own and the namespace label starts pointing to `tenant-academy`.\n\nTwo traps remain after that. The first is about the class. The chart writes its name into the BucketClaim when it installs the bucket, and the class in the claim does not change by itself. If the store was turned on in the root tenant, the class `tenant-root` appears, and the claim that was waiting for it is fulfilled. If academy itself got the store, the claim still waits for the class `tenant-root`, so such a bucket is deleted and ordered again. It has no files, since the bucket was never created, so the team loses nothing.\n\nThe second trap is about the keys. The secret `bucket-<name>-<user>-credentials` is created by a separate HelmRelease, `bucket-<name>-system`, and only for the users whose keys the driver had already written into its own secret by the time this HelmRelease was installed. If there were no keys yet, the secret does not appear by itself: the Helm controller does not install a chart again until its values change, and a plain reconcile of the HelmRelease does not help. The values of `bucket-<name>-system` repeat the list of users and the `ui` field of the bucket order, so the team can bring about a new install itself by changing one of them in the order. The platform team can force an upgrade of this HelmRelease by setting the annotations `reconcile.fluxcd.io/forceAt` and `reconcile.fluxcd.io/requestedAt` on it to the same value.',
    ),
    quiz('check-route', 'cozy.q.c1-m6-route'),
    summary(
      'Ready у бакета значит только, что чарт установился, а о самом бакете говорит WorkloadsReady. Команда тенанта видит условие BucketClaimNotReady с именем класса и событие FailedCreateBucket в своём пространстве имён, а заявку, классы, метку пространства имён и объект Tenant родителя проверяет платформенная команда. Хранилище включает администратор родительского тенанта или платформенная команда полем `seaweedfs: true` в объекте Tenant корневого тенанта или самого тенанта команды. Если заявка после этого всё ещё ждёт класса чужого хранилища, бакет заказывают заново. Если заявка выполнена, а секрета ключей нет, заказ бакета меняют, чтобы платформа заново установила HelmRelease `bucket-<имя>-system`, который создаёт секреты ключей.',
      'Ready on a bucket means only that the chart installed, while WorkloadsReady reports on the bucket itself. The tenant’s team sees the BucketClaimNotReady condition with the class name and the FailedCreateBucket event in its namespace, and the platform team checks the claim, the classes, the namespace label and the parent’s Tenant object. The parent tenant’s administrator or the platform team turns the store on with `seaweedfs: true` in the Tenant object of the root tenant or of the team’s own tenant. If the claim still waits for another store’s class after that, the bucket is ordered again. If the claim is fulfilled but there is no keys secret, the bucket order is changed so that the platform installs the HelmRelease `bucket-<name>-system`, which creates the keys secrets, again.',
    ),
  ],
};
