// Module 6, the final lesson: a recap and the module test (whose store serves
// a bucket, COSI objects, the keys Secret and its bucketName, read-only users,
// object lock, what the tenant sees when a bucket is not created). The item on
// real output quotes the WorkloadMonitor line of golden 06-bucket.txt; the
// tenant's visibility follows packages/system/cozystack-basics/templates/
// clusterroles.yaml and golden 09-access-levels.txt.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, finalTitle, mcq, moduleQuiz, options, S, src, text } from '../m4/shared';

// The recorded line keeps nine columns; on a phone OPERATIONAL went past the edge (personas 24.12.2026), so the
// prompt shows the same line cut to NAME, KIND, two counters and OPERATIONAL with awk, as its exact output.
const MONITOR = `$ kubectl get workloadmonitors -n tenant-academy | grep -E 'NAME|bucket' | awk '{print $1, $2, $5, $7, $NF}'
NAME KIND REPLICAS AVAILABLE OPERATIONAL
bucket-artifacts bucket 0 0 false`;

export const M6_FINAL_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m6f-monitor',
    bi(`На настоящей платформе у бакета \`artifacts\` в тенанте academy был такой объект наблюдения за нагрузкой:

\`\`\`
${MONITOR}
\`\`\`

Консоль при этом показывала бакет готовым. Что говорит эта строка?`, `On a real platform the \`artifacts\` bucket in the academy tenant had this workload monitor:

\`\`\`
${MONITOR}
\`\`\`

The console showed the bucket as ready at the same time. What does this line say?`),
    options(
      [bi('бакет не создан, потому что `OPERATIONAL` равно `false`, и WorkloadsReady тоже False', 'the bucket is not created: `OPERATIONAL` is `false`, so WorkloadsReady is False too'), bi('У бакета нет своих подов, поэтому `REPLICAS` и `MINREPLICAS` равны нулю, а о готовности говорит столбец `OPERATIONAL`.', 'A bucket has no pods of its own, so `REPLICAS` and `MINREPLICAS` are zero, and readiness is shown by the `OPERATIONAL` column.')],
      [bi('у бакета не запустились поды хранилища, и их нужно удалить, чтобы они перезапустились', 'the bucket’s store pods did not start, and they must be deleted so that they restart'), bi('Подов у бакета нет вовсе, поэтому `MINREPLICAS` и равно нулю. Бакет создаёт само хранилище SeaweedFS, а не под.', 'A bucket has no pods at all, which is why `MINREPLICAS` is zero. The bucket is created by the SeaweedFS store itself, not by a pod.')],
      [bi('всё в порядке: в бакете ещё нет файлов, поэтому все счётчики объекта наблюдения равны нулю', 'all is well: the bucket has no files yet, so every counter of the monitor is zero'), bi('Нули в счётчиках подов нормальны для бакета, но `OPERATIONAL` равно `false`, а это значит, что бакет не готов.', 'Zero pod counts are normal for a bucket, but `OPERATIONAL` is `false`, which means the bucket is not ready.')],
    ),
    ['cozy.workload-monitor', 'cozy.bucket'],
  ),
  {
    id: 'cozy.q.c1-m6f-bug',
    kind: 'bugfind',
    prompt: bi('Задание ночной выгрузки пишет файлы в бакет `exports` с ключами пользователя `uploader` и каждую ночь получает отказ AccessDenied, а аудитор читает бакет без ошибок. Найдите строку, из-за которой так выходит.', 'The nightly export job writes files to the `exports` bucket with the keys of the `uploader` user and is rejected with AccessDenied every night, while the auditor reads the bucket without errors. Find the line that causes it.'),
    lang: 'yaml',
    code: `apiVersion: apps.cozystack.io/v1alpha1
kind: Bucket
metadata:
  name: exports
  namespace: tenant-academy
spec:
  users:
    uploader:
      readonly: true
    auditor:
      readonly: true`,
    bug: [9],
    why: {
      9: bi('С `readonly: true` ключи `uploader` выдаются по классу доступа `-readonly`, и хранилище отказывает им в загрузке. Пишущему пользователю нужно `uploader: {}`.', 'With `readonly: true` the keys of `uploader` are issued with the `-readonly` access class, and the store rejects them on upload. A writing user needs `uploader: {}`.'),
      11: bi('Аудитор только читает, поэтому `readonly: true` у него на месте.', 'The auditor only reads, so `readonly: true` is right for it.'),
      4: bi('Имя приложения `exports` верно. Настоящее имя бакета в хранилище другое, но его задание берёт из секрета ключей.', 'The application name `exports` is right. The bucket’s real name in the store differs, but the job takes it from the keys secret.'),
    },
    concepts: ['cozy.bucket', 'cozy.cosi'],
  },
  {
    id: 'cozy.q.c1-m6f-name',
    kind: 'fill-command',
    prompt: bi('Задание выгрузки должно знать настоящее имя бакета в хранилище. Допишите ключ секрета, в котором оно лежит.', 'The export job must know the bucket’s real name in the store. Complete the key of the secret that holds it.'),
    template: "kubectl get tenantsecret -n tenant-academy bucket-exports-uploader-credentials -o jsonpath='{.data.___}'",
    answers: ['bucketName'],
    misconceptions: [
      { match: '^\\s*endpoint', why: bi('В `endpoint` лежит адрес хранилища, а имя бакета хранится отдельно, в `bucketName`.', '`endpoint` holds the store’s address, while the bucket name is kept separately, in `bucketName`.') },
      { match: '^\\s*(name|bucket)\\s*$', why: bi('Такого ключа в секрете нет. В секрете четыре ключа, и это `accessKey`, `secretKey`, `endpoint` и `bucketName`.', 'The secret has no such key. It has four: `accessKey`, `secretKey`, `endpoint` and `bucketName`.') },
    ],
    explain: bi('Имя бакета назначает драйвер COSI, и оно не совпадает с именем приложения `exports`, поэтому программы берут его из секрета.', 'The COSI driver assigns the bucket name, and it differs from the application name `exports`, so programs take it from the secret.'),
    concepts: ['cozy.bucket-keys'],
  },
  {
    id: 'cozy.q.c1-m6f-objects',
    kind: 'match',
    prompt: bi('Сопоставьте объект с тем, что он делает для бакета `exports`.', 'Match each object with what it does for the `exports` bucket.'),
    pairs: [
      { id: 'claim', left: 'BucketClaim bucket-exports', right: bi('заявка на сам бакет в хранилище', 'the claim for the bucket itself in the store') },
      { id: 'access', left: 'BucketAccess bucket-exports-auditor', right: bi('заявка на ключи одного пользователя', 'the claim for one user’s keys') },
      { id: 'class', left: 'BucketClass tenant-academy', right: bi('указывает, какое хранилище выполняет заявки', 'says which store fulfills the claims') },
      { id: 'keys', left: 'bucket-exports-uploader-credentials', right: bi('ключи пользователя, которые тенант читает через `tenantsecrets`', 'a user’s keys, which the tenant reads through `tenantsecrets`') },
    ],
    explain: bi('Первые три объекта относятся к COSI и тенанту не видны, а секрет ключей платформа делает видимым через `tenantsecrets`.', 'The first three objects belong to COSI and are not visible to the tenant, while the platform makes the keys secret visible through `tenantsecrets`.'),
    concepts: ['cozy.cosi', 'cozy.bucket-keys'],
  },
  {
    id: 'cozy.q.c1-m6f-sees',
    kind: 'multi',
    prompt: bi('Бакет `exports` не создаётся. Что администратор тенанта academy может посмотреть сам, без платформенной команды?', 'The `exports` bucket is not being created. What can the administrator of the academy tenant look at without the platform team? Select all that apply.'),
    options: [
      { id: 'cond', text: bi('условия приложения Bucket с причиной BucketClaimNotReady', 'the Bucket application’s conditions with reason BucketClaimNotReady'), correct: true, why: bi('Объекты приложений тенанта видны любому его уровню доступа.', 'The tenant’s application objects are visible to every access level of it.') },
      { id: 'events', text: bi('событие FailedCreateBucket в пространстве имён `tenant-academy`', 'the FailedCreateBucket event in the `tenant-academy` namespace'), correct: true, why: bi('События своего пространства имён тенант читает, и в событии назван недостающий класс.', 'The tenant reads the events of its namespace, and the event names the missing class.') },
      { id: 'claim', text: bi('объект BucketClaim `bucket-exports` командой `kubectl describe`', 'the `bucket-exports` BucketClaim with `kubectl describe`'), why: bi('Ни один уровень доступа тенанта не даёт прав на объекты COSI.', 'No tenant access level gives permissions on COSI objects.') },
      { id: 'root', text: bi('поле `seaweedfs` в объекте Tenant корневого тенанта', 'the `seaweedfs` field of the root tenant’s Tenant object'), why: bi('Объекты в `tenant-root` тенанту academy не видны, поэтому это поле проверяет платформенная команда.', 'Objects in `tenant-root` are not visible to the academy tenant, so the platform team checks this field.') },
    ],
    concepts: ['cozy.cosi', 'cozy.access-level'],
  },
  mcq(
    'cozy.q.c1-m6f-after',
    bi('Команда «Счета» заказала бакет `invoices-archive` с одним пользователем `writer` в пятницу вечером, когда ни в одном тенанте хранилища ещё не было. В понедельник утром платформенная команда включила SeaweedFS корневому тенанту, и к обеду условие WorkloadsReady у бакета стало True. Секрета `bucket-invoices-archive-writer-credentials` в `tenantsecrets` при этом нет и вечером. Почему он не появился сам?', 'The Billing team ordered the `invoices-archive` bucket with a single user `writer` on Friday evening, when no tenant had a store yet. On Monday morning the platform team turned on SeaweedFS in the root tenant, and by lunchtime the bucket’s WorkloadsReady condition was True. The `bucket-invoices-archive-writer-credentials` secret is still missing from `tenantsecrets` in the evening. Why did it not appear by itself?'),
    options(
      [bi('релиз `bucket-invoices-archive-system` устанавливался, когда драйвер ещё не выдал `writer` ключи, и с тех пор его значения не менялись', 'the release `bucket-invoices-archive-system` was installed before the driver issued keys to `writer`, and its values have not changed since'), bi('Контроллер Helm не устанавливает чарт повторно, пока не изменились его значения. Секрет появится, когда команда изменит в заказе список пользователей или поле `ui` или когда платформенная команда принудительно обновит HelmRelease.', 'The Helm controller does not install a chart again until its values change. The secret appears once the team changes the list of users or the `ui` field in the order, or once the platform team forces an upgrade of the HelmRelease.')],
      [bi('секрет появится сам при следующей плановой сверке HelmRelease, которая идёт раз в пять минут, и нужно только подождать', 'the secret appears by itself at the next scheduled reconcile of the HelmRelease, which runs every five minutes, so you only have to wait'), bi('Если значения не изменились, контроллер Helm не устанавливает чарт повторно, и пропущенный секрет сам не появится.', 'If the values have not changed, the Helm controller does not install the chart again, and the missing secret does not appear by itself.')],
      [bi('ключи остаются в секрете драйвера `bucket-invoices-archive-writer`, а секрета с суффиксом `-credentials` платформа не создаёт', 'the keys stay in the driver’s `bucket-invoices-archive-writer` secret, and the platform creates no secret with the `-credentials` suffix'), bi('Платформа создаёт секрет ключей из секрета драйвера. Сам секрет драйвера тенанту не виден: через `tenantsecrets` видны только секреты, которые открывает ApplicationDefinition бакета.', 'The platform creates the keys secret from the driver’s secret. The driver’s secret itself is not visible to the tenant: `tenantsecrets` shows only the secrets the bucket’s ApplicationDefinition opens.')],
    ),
    ['cozy.bucket-keys'],
  ),
  {
    id: 'cozy.q.c1-m6f-lock-bug',
    kind: 'bugfind',
    prompt: bi('Аудиторы потребовали, чтобы ни один отчёт в бакете `reports-archive` нельзя было удалить в течение года. Команда заказала бакет по этому манифесту, а программа выгрузки при загрузке срок хранения не задаёт. Через неделю выяснилось, что прежние версии отчётов удаляются безвозвратно. Найдите строку, из-за которой так выходит.', 'Auditors required that no report in the `reports-archive` bucket could be deleted for a year. The team ordered the bucket with this manifest, and the export program sets no retention on upload. A week later it turned out that earlier versions of the reports can be deleted for good. Find the line that causes it.'),
    lang: 'yaml',
    code: `apiVersion: apps.cozystack.io/v1alpha1
kind: Bucket
metadata:
  name: reports-archive
  namespace: tenant-academy
spec:
  locking: true
  lockingDefaultRetention: false
  users:
    uploader: {}`,
    bug: [8],
    why: {
      8: bi('С `lockingDefaultRetention: false` бакет создаётся из класса `-lock-noretention`: блокировка включена, но срока хранения по умолчанию нет, и версию, которой программа не задала срок, удалить можно. Строку нужно убрать, тогда действует срок класса `-lock`, 365 дней.', 'With `lockingDefaultRetention: false` the bucket is created from the `-lock-noretention` class: object lock is on, but there is no default retention, and a version for which the program set no retention can be deleted. Remove the line, and the 365-day retention of the `-lock` class applies.'),
      7: bi('`locking: true` включает блокировку объектов, и без неё защиты не было бы вовсе, так что эта строка на месте.', '`locking: true` turns on object lock, and without it there would be no protection at all, so this line is right.'),
      10: bi('Программе выгрузки нужно право записи, поэтому `uploader: {}` без `readonly` на месте.', 'The export program needs to write, so `uploader: {}` without `readonly` is right.'),
    },
    concepts: ['cozy.object-lock'],
  },
];

export const m6Final: Lesson = {
  id: 'cozystack-app-teams.m6-final',
  block: BLOCK,
  title: finalTitle(6),
  summary: bi('Тест модуля проверяет, чьё хранилище обслуживает бакет, что создаёт заказ Bucket, где взять ключи и настоящее имя бакета, как работают пользователи с правом только на чтение и как найти причину, когда бакет не создаётся.', 'The module quiz checks whose store serves a bucket, what a Bucket order creates, where to get the keys and the bucket’s real name, how read-only users work and how to find the cause when a bucket is not created.'),
  introduces: [],
  uses: ['cozy.bucket', 'cozy.cosi', 'cozy.bucket-keys', 'cozy.object-lock', 'cozy.seaweedfs', 'cozy.workload-monitor', 'cozy.access-level'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.bucket, S.bucketChart, S.bucketSystemChart, S.objectStorage]),
  sections: [
    text(
      'recap',
      'В этом модуле команда «Заказы» завела бакет для ночных выгрузок. Файлы бакетов хранит SeaweedFS, наследуемый сервис, и тенант без своего хранилища пользуется хранилищем родительского тенанта. По заказу Bucket чарт создаёт заявки COSI на бакет и на ключи каждого пользователя, драйвер хранилища выполняет их, а ключи вместе с адресом хранилища и настоящим именем бакета оказываются в секрете `bucket-<имя>-<пользователь>-credentials`, который тенант читает через `tenantsecrets`. Пользователь с `readonly: true` только читает, а бакет с `locking: true` не даёт год удалить или изменить сохранённые версии файлов. Когда хранилища нет, консоль всё равно показывает Ready, а правду говорят WorkloadsReady и события пространства имён. Хранилище включает пользователь с уровнем `super-admin` в родительском тенанте или платформенная команда. Если после этого WorkloadsReady у бакета так и не стал True, бакет без файлов заказывают заново, а если заявка выполнена, но секрета ключей нет, меняют заказ бакета, чтобы платформа заново установила HelmRelease `bucket-<имя>-system`. Тест ниже проверяет всё это вместе на задачах команды «Заказы». В следующем модуле команда будет сохранять в бакет резервные копии базы заказов.',
      'In this module the Orders team set up a bucket for the nightly exports. Bucket files are kept by SeaweedFS, an inherited service, and a tenant without its own store uses a parent tenant’s store. For a Bucket order the chart creates COSI claims for the bucket and for each user’s keys, the store’s driver fulfills them, and the keys, together with the store address and the bucket’s real name, end up in the `bucket-<name>-<user>-credentials` secret, which the tenant reads through `tenantsecrets`. A user with `readonly: true` only reads, and a bucket with `locking: true` keeps stored file versions from being deleted or changed for a year. When there is no store, the console still shows Ready, while WorkloadsReady and the namespace events tell the truth. A user with the `super-admin` access level in the parent tenant or the platform team turns the store on. If the bucket’s WorkloadsReady still does not become True after that, the bucket, which has no files, is ordered again, and if the claim is fulfilled but there is no keys secret, the bucket order is changed so that the platform installs the `bucket-<name>-system` HelmRelease again. The quiz below checks all of this together on the Orders team’s tasks. In the next module the team will save backups of the orders database to a bucket.',
      'review',
    ),
    moduleQuiz(6, M6_FINAL_QUIZ.map((q) => q.id)),
    text(
      'transfer',
      'Перенесите модуль на свою работу. Какие файлы ваш сервис сейчас хранит в базе или на томе пода, хотя их забирают другие программы или люди, и кому из них хватило бы ключей только на чтение? Включено ли объектное хранилище в вашем тенанте или в его родителе, и кого вы попросите его включить, если нет? Есть ли у вас файлы, которые по требованию аудиторов или закона нельзя удалять раньше срока, и какой срок вы бы указали?',
      'Apply the module to your own work. Which files does your service keep in a database or on a pod’s volume now, although other programs or people pick them up, and which of them would need only read-only keys? Is object storage turned on in your tenant or in its parent, and whom would you ask to turn it on if not? Do you have files that auditors or the law forbid you to delete before a certain time, and what retention period would you set?',
      'review',
    ),
  ],
};
