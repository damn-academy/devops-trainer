// Module 6, lesson «Почему бакет не создаётся». The golden 06-bucket.txt
// read as a route: the console's Ready and the honest WorkloadsReady, what
// the tenant sees itself (the application's conditions, the events of its
// namespace) and what only the platform team sees (the BucketClaim, the
// BucketClasses, the namespace label, the parent Tenant's spec.seaweedfs),
// then the fix and the trap after it: the keys Secret
// bucket-<name>-<user>-credentials is rendered only at install
// (packages/system/bucket/templates/user-credentials.yaml), so a bucket
// ordered before its store existed is ordered again. C0's app-status lesson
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
    prompt: bi('Бакет `exports` в консоли показывает Ready, а ключей у задания выгрузки нет. Расставьте шаги поиска причины в том порядке, в каком их проходят команда тенанта и платформенная команда.', 'The bucket `exports` shows Ready in the console, but the export job has no keys. Arrange the steps of finding the cause in the order the tenant’s team and the platform team go through them.'),
    steps: [
      { id: 'cond', text: bi('команда читает условия приложения и находит WorkloadsReady=False с причиной BucketClaimNotReady', 'the team reads the application’s conditions and finds WorkloadsReady=False with reason BucketClaimNotReady') },
      { id: 'events', text: bi('команда выводит события своего пространства имён и видит, что класса `tenant-root` нет', 'the team lists the events of its namespace and sees that the class `tenant-root` does not exist') },
      { id: 'label', text: bi('платформенная команда проверяет, на чьё хранилище указывает метка пространства имён `tenant-academy`', 'the platform team checks whose store the label of the namespace `tenant-academy` points to') },
      { id: 'tenant', text: bi('платформенная команда находит, что у этого тенанта `seaweedfs` выключен, и включает хранилище', 'the platform team finds that `seaweedfs` is off in that tenant and turns the store on') },
      { id: 'reorder', text: bi('команда заказывает бакет заново и получает секреты ключей', 'the team orders the bucket again and gets the keys secrets') },
    ],
    explain: bi('Первые два шага команда тенанта делает сама, потому что ей видны условия приложения и события. Метку пространства имён и объект Tenant родителя видит только платформенная команда. Бакет заказывают заново, потому что секрет ключей создаётся только при установке бакета.', 'The tenant’s team takes the first two steps itself: it can see the application’s conditions and the events. Only the platform team sees the namespace label and the parent’s Tenant object. The bucket is ordered again because the keys secret is created only when the bucket is installed.'),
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
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.bucket, S.bucketChart, S.bucketSystemChart, S.objectStorage, S.cosi]),
  sections: [
    text(
      'hook',
      'В лабораторной первый заказ бакета `exports` не дал ключей, хотя консоль отметила бакет готовым. Так бывает и на настоящей платформе: эталон для курса записывали на платформе, где хранилище не было включено ни в одном тенанте, и бакет `artifacts` там вёл себя так же. В курсе «Основы Cozystack» ([урок о состоянии приложения](#/lesson/cozystack-fundamentals.app-status)) вы прочитали его условия. Этот урок проходит весь путь до причины и показывает, что из него команда тенанта видит сама, о чём просит платформенную команду и что делать с бакетом, когда хранилище появилось.',
      'In the lab the first order of the bucket `exports` gave no keys, although the console marked the bucket ready. It happens on a real platform too: the course reference was recorded on a platform where storage was turned on in no tenant, and the bucket `artifacts` behaved the same way there. In the course Cozystack Fundamentals ([the lesson on application status](#/lesson/cozystack-fundamentals.app-status)) you read its conditions. This lesson follows the whole route to the cause and shows what of it the tenant’s team sees itself, what it asks the platform team for, and what to do with the bucket once the store exists.',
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
      'Исправить это можно двумя способами, и оба делаются у родителя, а не в academy. Можно включить `seaweedfs: true` у корневого тенанта, и тогда хранилище получат все тенанты, которые его наследуют. Можно включить его у самого academy, и тогда у команды будет своё хранилище, а метка пространства имён начнёт указывать на `tenant-academy`. После этого остаётся одна ловушка. Секрет ключей `bucket-<имя>-<пользователь>-credentials` платформа создаёт в тот момент, когда устанавливает бакет, а при первой установке ключей ещё не было, и позже этот секрет сам не появится. Поэтому бакет, заказанный до того, как появилось хранилище, удаляют и заказывают заново. Файлов в нём нет, потому что бакет так и не был создан, так что команда удаляет его без потерь.',
      'There are two ways to fix this, and both are done in the parent, not in academy. You can turn on `seaweedfs: true` in the root tenant, and then every tenant that inherits it gets the store. Or you can turn it on in academy itself, and then the team has a store of its own and the namespace label starts pointing to `tenant-academy`. One trap remains after that. The platform creates the keys secret `bucket-<name>-<user>-credentials` at the moment it installs the bucket, there were no keys at the first install, and the secret does not appear later by itself. So a bucket ordered before the store existed is deleted and ordered again. It has no files, since the bucket was never created, so the team loses nothing.',
    ),
    quiz('check-route', 'cozy.q.c1-m6-route'),
    summary(
      'Ready у бакета значит только, что чарт установился, а о самом бакете говорит WorkloadsReady. Команда тенанта видит условие BucketClaimNotReady с именем класса и событие FailedCreateBucket в своём пространстве имён, а заявку, классы, метку пространства имён и объект Tenant родителя проверяет платформенная команда. Хранилище включают у родителя полем `seaweedfs: true`, у корневого тенанта или у самого тенанта команды. Бакет, заказанный до появления хранилища, заказывают заново, потому что секрет ключей пользователей создаётся только при установке бакета.',
      'Ready on a bucket means only that the chart installed, while WorkloadsReady speaks about the bucket itself. The tenant’s team sees the BucketClaimNotReady condition with the class name and the FailedCreateBucket event in its namespace, and the platform team checks the claim, the classes, the namespace label and the parent’s Tenant object. The store is turned on in the parent with `seaweedfs: true`, in the root tenant or in the team’s own tenant. A bucket ordered before the store existed is ordered again, because the users’ keys secret is created only when the bucket is installed.',
    ),
  ],
};
