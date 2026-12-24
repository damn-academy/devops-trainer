// Module 6, lesson «Почему бакет не создаётся». The golden 06-bucket.txt
// read as a route: the console's Ready and the honest WorkloadsReady, what
// the tenant sees itself (the application's conditions, the events of its
// namespace) and what only the platform team sees (the BucketClaim, the
// BucketClasses, the namespace label, the parent Tenant's spec.seaweedfs),
// then the fix and the two traps after it. The class name is not stored by the
// bucket: packages/apps/bucket/templates/bucketclaim.yaml takes it from
// .Values._namespace.seaweedfs on every render, the value comes from the
// tenant's Secret cozystack-values (packages/apps/tenant/templates/
// namespace.yaml, labeled reconcile.fluxcd.io/watch: Enabled) that the
// application's HelmRelease reads through valuesFrom (pkg/registry/apps/
// application/rest.go), and the BucketClaim CRD does not forbid changing
// spec.bucketClassName. So a store turned on in academy itself makes Flux
// rewrite the claim's class; whether the COSI controller (v0.2.2 with
// Cozystack's patches, source not in the tree) then provisions a claim that
// had already failed is not settled by the code, so the lesson tells the team
// to look at WorkloadsReady again and order the bucket again only if it is
// still False (review round 23.12.2026, ФАК-1/15). The keys Secret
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
    bi('Команда видит у бакета `exports` строку `WorkloadsReady=False BucketClaimNotReady: BucketClaim bucket-exports of bucket class tenant-root is not provisioned`. Что из неё следует?', 'The team sees this line for the `exports` bucket: `WorkloadsReady=False BucketClaimNotReady: BucketClaim bucket-exports of bucket class tenant-root is not provisioned`. What follows from it?'),
    options(
      [bi('чарт установился, а заявку на бакет хранилище `tenant-root` не выполнило, и ключей пока нет', 'the chart installed, but the store `tenant-root` has not fulfilled the bucket claim, and there are no keys yet'), bi('Класс `tenant-root` называет хранилище, от которого бакет ждёт выполнения заявки, а заявка не выполнена. Пока бакета нет, драйвер не выдаёт пользователям ключи.', 'The `tenant-root` class names the store the bucket expects to fulfill its claim, and the claim is not fulfilled. Until the bucket exists, the driver issues no keys to the users.')],
      [bi('бакет создан в хранилище, но пока пустой, и WorkloadsReady ждёт первого загруженного файла', 'the bucket is created in the store but is still empty, and WorkloadsReady waits for the first upload'), bi('Пустой бакет считается готовым. Здесь сама заявка на бакет не выполнена.', 'An empty bucket counts as ready. Here the claim for the bucket itself is not fulfilled.')],
      [bi('чарт `bucket` установился с ошибкой, и его нужно удалить и поставить заново командой `kubectl apply`', 'the `bucket` chart failed to install, and it must be deleted and installed again with `kubectl apply`'), bi('Чарт установился, и об этом говорит условие Ready с причиной InstallSucceeded. Повторная установка заявку не выполнит.', 'The chart installed: Ready with reason InstallSucceeded says so. Installing it again will not fulfill the claim.')],
    ),
    ['cozy.cosi', 'cozy.app-conditions'],
  ),
  {
    id: 'cozy.q.c1-m6-route',
    kind: 'order',
    prompt: bi('Бакет `exports` в консоли показывает Ready, а ключей у задания выгрузки нет. Расставьте шаги поиска и исправления причины в том порядке, в каком их проходят команда тенанта и платформенная команда: каждый следующий шаг опирается на то, что нашёл предыдущий.', 'The `exports` bucket shows Ready in the console, but the export job has no keys. Arrange the steps of finding and fixing the cause in the order the tenant’s team and the platform team go through them: each step relies on what the previous one found.'),
    steps: [
      { id: 'cond', text: bi('команда читает условия приложения и события своего пространства имён и находит, что заявка ждёт класса `tenant-root`, которого на платформе нет', 'the team reads the application’s conditions and the events of its namespace and finds that the claim waits for the `tenant-root` class, which the platform does not have') },
      { id: 'label', text: bi('по этому запросу платформенная команда проверяет, на чьё хранилище указывает метка пространства имён `tenant-academy`', 'on this request the platform team checks whose store the label of the `tenant-academy` namespace points to') },
      { id: 'tenant', text: bi('платформенная команда находит, что у названного меткой тенанта `seaweedfs` выключен, и включает хранилище, после чего заявка на бакет выполняется', 'the platform team finds that `seaweedfs` is off in the tenant the label names and turns the store on, after which the claim for the bucket is fulfilled') },
      { id: 'reorder', text: bi('команда видит, что бакет готов, а секрета ключей нет, и меняет заказ бакета, чтобы платформа заново установила `bucket-exports-system`', 'the team sees that the bucket is ready but there is no keys secret, and changes the bucket order so that the platform installs `bucket-exports-system` again') },
    ],
    explain: bi('Первый шаг команда тенанта делает сама, потому что ей видны условия приложения и события. Метку пространства имён и объект Tenant родителя видит только платформенная команда, и какой тенант проверять, она узнаёт из метки. Заказ меняют в конце, потому что секрет ключей создаёт HelmRelease `bucket-exports-system` при установке, а при его первой установке ключей у драйвера ещё не было.', 'The tenant’s team takes the first step itself: it can see the application’s conditions and the events. Only the platform team sees the namespace label and the parent’s Tenant object, and it learns from the label which tenant to check. The order is changed at the end because the keys secret is created by the `bucket-exports-system` HelmRelease when it is installed, and the driver had no keys yet when it was first installed.'),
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
      'A team orders a bucket, the console marks it ready, and the export job still has no keys. It happens on a real platform: the course reference was recorded on a platform where storage was turned on in no tenant, and the `artifacts` bucket behaved the same way there. In the Cozystack Fundamentals lesson on [application status](#/lesson/cozystack-fundamentals.app-status) you read its conditions. This lesson follows the whole route to the cause and shows what of it the tenant’s team sees itself, what it asks the platform team for, and what to do with the bucket once the store exists. In the lab after the lesson you will go this way yourself with the `exports` bucket.',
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
      'The tenant cannot read the BucketClaim itself: none of its access levels gives permissions on COSI objects. But the events of its namespace are visible to every level, and `kubectl get events -n tenant-academy` shows the FailedCreateBucket warning from `cosi-controller-manager` with the text `bucketclasses.objectstorage.k8s.io "tenant-root" not found`. That is enough to understand that the bucket is waiting for a store the platform does not have, and to send the platform team a precise request.',
    ),
    quiz('check-cond', 'cozy.q.c1-m6-read-cond'),
    text(
      'platform',
      'Дальше путь проходит платформенная команда с правами администратора кластера. Так он выглядел в эталонной записи: заявка ждёт класса `tenant-root`, классов бакетов на платформе нет вовсе, метка пространства имён `tenant-academy` отправляет academy к хранилищу корневого тенанта, а у корневого тенанта `seaweedfs` выключен:',
      'From here the route is covered by the platform team with cluster administrator permissions. This is how it looked in the reference recording: the claim waits for the `tenant-root` class, the platform has no bucket classes at all, the label of the `tenant-academy` namespace sends academy to the root tenant’s store, and the root tenant has `seaweedfs` turned off:',
    ),
    figure('platform-view', PLATFORM_VIEW),
    text(
      'fix',
      'Оба способа исправления меняют объект Tenant, а он лежит в пространстве имён родительского тенанта. Менять объекты Tenant может только пользователь с уровнем доступа `super-admin` в родительском тенанте, поэтому хранилище включает он или платформенная команда, а не администратор academy. Можно включить `seaweedfs: true` у корневого тенанта, и тогда хранилище получат все тенанты, которые его наследуют. Можно включить его в объекте Tenant самого academy, и тогда у команды будет своё хранилище, а метка пространства имён начнёт указывать на `tenant-academy`.\n\nПосле этого остаются две ловушки. Первая касается класса. Чарт бакета не хранит его имя у себя: он берёт его из значений тенанта при каждой установке и каждом обновлении релиза, а Flux обновляет релиз бакета, когда эти значения меняются. Если хранилище включили корневому тенанту, класс `tenant-root` появится, и заявка, которая его ждала, будет выполнена. Если же хранилище получил сам academy, значения тенанта начнут называть хранилище `tenant-academy`, и при обновлении релиза чарт перепишет класс в заявке BucketClaim. Возьмётся ли контроллер COSI за заявку, которая уже ждала другого класса, код платформы не гарантирует, поэтому после включения хранилища команда снова смотрит на условие WorkloadsReady и на события. Уже выполненная заявка при этом остаётся в прежнем хранилище, хотя в ней записан новый класс: на настоящей платформе бакеты, созданные в хранилище корневого тенанта, продолжили работать там же. Если условие так и осталось False, а предупреждения FailedCreateBucket продолжают появляться, бакет удаляют и заказывают заново. Файлов в нём нет, потому что бакет так и не был создан, поэтому удалять его безопасно.\n\nВторая ловушка касается ключей. Секрет `bucket-<имя>-<пользователь>-credentials` создаёт отдельный HelmRelease `bucket-<имя>-system`, и создаёт только для тех пользователей, чьи ключи драйвер уже записал в свой секрет к моменту установки этого HelmRelease. Если ключей тогда ещё не было, секрет сам не появится: контроллер Helm не устанавливает чарт повторно, пока не изменились его значения, и обычная сверка HelmRelease не помогает. Значения `bucket-<имя>-system` повторяют список пользователей и поле `ui` из заказа бакета, поэтому команда может сама добиться повторной установки, изменив в заказе одно из них. Платформенная команда может обновить этот HelmRelease принудительно, поставив на него аннотации `reconcile.fluxcd.io/forceAt` и `reconcile.fluxcd.io/requestedAt` с одинаковым значением.',
      'Both fixes change a Tenant object, and it lives in the parent tenant’s namespace. Only a user with the `super-admin` access level in the parent tenant may change Tenant objects, so the store is turned on by that user or by the platform team, not by the administrator of academy. You can turn on `seaweedfs: true` in the root tenant, and then every tenant that inherits it gets the store. Or you can turn it on in the Tenant object of academy itself, and then the team has a store of its own and the namespace label starts pointing to `tenant-academy`.\n\nTwo traps remain after that. The first is about the class. The bucket chart does not keep its name: it takes it from the tenant’s values at every install and every upgrade of the release, and Flux upgrades the bucket’s release when these values change. If the store was turned on in the root tenant, the `tenant-root` class appears, and the claim that was waiting for it is fulfilled. If academy itself got the store, the tenant’s values start naming the store `tenant-academy`, and on the release upgrade the chart rewrites the class in the BucketClaim. The platform’s code does not guarantee that the COSI controller picks up a claim that was already waiting for another class, so once the store is on, the team looks at the WorkloadsReady condition and at the events again. A claim that was already fulfilled stays in its old store, although the new class is written into it: on a real platform the buckets created in the root tenant’s store went on working there. If the condition is still False and FailedCreateBucket warnings keep appearing, the bucket is deleted and ordered again. It has no files, since the bucket was never created, so the team loses nothing.\n\nThe second trap is about the keys. The `bucket-<name>-<user>-credentials` secret is created by a separate HelmRelease, `bucket-<name>-system`, and only for the users whose keys the driver had already written into its own secret by the time this HelmRelease was installed. If there were no keys yet, the secret does not appear by itself: the Helm controller does not install a chart again until its values change, and a plain reconcile of the HelmRelease does not help. The values of `bucket-<name>-system` repeat the list of users and the `ui` field of the bucket order, so the team can bring about a new install itself by changing one of them in the order. The platform team can force an upgrade of this HelmRelease by setting the annotations `reconcile.fluxcd.io/forceAt` and `reconcile.fluxcd.io/requestedAt` on it to the same value.',
    ),
    quiz('check-route', 'cozy.q.c1-m6-route'),
    summary(
      'Ready у бакета значит только, что чарт установился, а о самом бакете говорит WorkloadsReady. Команда тенанта видит условие BucketClaimNotReady с именем класса и событие FailedCreateBucket в своём пространстве имён, а заявку, классы, метку пространства имён и объект Tenant родителя проверяет платформенная команда. Хранилище включает пользователь с уровнем `super-admin` в родительском тенанте или платформенная команда полем `seaweedfs: true` в объекте Tenant корневого тенанта или самого тенанта команды. После этого чарт перепишет класс в заявке при обновлении релиза, и если WorkloadsReady всё равно остался False, бакет без файлов заказывают заново. Если заявка выполнена, а секрета ключей нет, заказ бакета меняют, чтобы платформа заново установила HelmRelease `bucket-<имя>-system`, который создаёт секреты ключей.',
      'Ready on a bucket means only that the chart installed, while WorkloadsReady reports on the bucket itself. The tenant’s team sees the BucketClaimNotReady condition with the class name and the FailedCreateBucket event in its namespace, and the platform team checks the claim, the classes, the namespace label and the parent’s Tenant object. A user with the `super-admin` access level in the parent tenant or the platform team turns the store on with `seaweedfs: true` in the Tenant object of the root tenant or of the team’s own tenant. After that the chart rewrites the class in the claim when the release is upgraded, and if WorkloadsReady is still False, the bucket, which has no files, is ordered again. If the claim is fulfilled but there is no keys secret, the bucket order is changed so that the platform installs the `bucket-<name>-system` HelmRelease, which creates the keys secrets, again.',
    ),
  ],
};
