// Module 6, lesson «Объектное хранилище в тенанте». Why a team wants a bucket
// for exports; SeaweedFS as an inherited service (reminder of C0's storage
// lesson) and who turns it on; what the Bucket chart creates through COSI
// (BucketClaim bucket-<name> with the class named after the SeaweedFS tenant,
// a BucketAccess per user with the `-readonly` class for read-only users), the
// per-user keys Secret bucket-<name>-<user>-credentials with accessKey,
// secretKey, endpoint and bucketName read through tenantsecrets; object lock
// (locking, lockingDefaultRetention); Harbor in one sentence. Facts:
// packages/apps/bucket/values.yaml and templates/bucketclaim.yaml,
// packages/system/bucket/templates/user-credentials.yaml,
// packages/system/bucket-rd/cozyrds/bucket.yaml, packages/apps/harbor/
// templates/bucket.yaml, the tenant roles in packages/system/
// cozystack-basics/templates/clusterroles.yaml (no objectstorage.k8s.io).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, mcq, more, options, quiz, S, src, summary, text } from '../m4/shared';

export const STORAGE_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m6-whose',
    bi(`Команда заказала бакет \`exports\` в тенанте academy. Ниже вывод двух команд, который прислал ей администратор платформы.

\`\`\`
$ kubectl get tenants.apps.cozystack.io -n tenant-root academy -o jsonpath='{.spec.seaweedfs}{"\\n"}'
false
$ kubectl get namespace tenant-academy -o jsonpath='{.metadata.labels.namespace\\.cozystack\\.io/seaweedfs}{"\\n"}'
tenant-root
\`\`\`

Какое хранилище будет хранить файлы бакета?`, `The team ordered the \`exports\` bucket in the academy tenant. The platform administrator sent it the output of two commands:

\`\`\`
$ kubectl get tenants.apps.cozystack.io -n tenant-root academy -o jsonpath='{.spec.seaweedfs}{"\\n"}'
false
$ kubectl get namespace tenant-academy -o jsonpath='{.metadata.labels.namespace\\.cozystack\\.io/seaweedfs}{"\\n"}'
tenant-root
\`\`\`

Which store will keep the bucket’s files?`),
    options(
      [bi('SeaweedFS корневого тенанта, если он там включён', 'the SeaweedFS of the root tenant, if it is turned on there'), bi('У academy `seaweedfs` выключен, поэтому своего хранилища нет. SeaweedFS — наследуемый сервис: тенант без своего хранилища пользуется хранилищем того родительского тенанта, на пространство имён которого указывает метка.', 'Academy has `seaweedfs` off, so it has no store of its own. SeaweedFS is an inherited service: a tenant without its own store uses the store of the parent tenant whose namespace the label points to.')],
      [bi('SeaweedFS, который платформа запустит в academy при первом заказе бакета', 'a SeaweedFS that the platform starts in academy on the first bucket order'), bi('Заказ бакета хранилище не запускает. Своё хранилище тенант получает, только когда в его объекте Tenant включают `seaweedfs: true`.', 'Ordering a bucket does not start a store. A tenant gets its own store only when `seaweedfs: true` is turned on in its Tenant object.')],
      [bi('тома LINSTOR в тенанте academy, как у баз данных', 'LINSTOR volumes in the academy tenant, as with databases'), bi('Тома LINSTOR хранят данные баз и машин. Файлы бакетов хранит SeaweedFS.', 'LINSTOR volumes keep the data of databases and machines. Bucket files are kept by SeaweedFS.')],
    ),
    ['cozy.seaweedfs', 'cozy.inherited-service'],
  ),
  {
    id: 'cozy.q.c1-m6-keys',
    kind: 'fill-command',
    prompt: bi('Задание ночной выгрузки загружает файлы в бакет `exports` от имени пользователя `uploader`. Допишите имя секрета, из которого администратор тенанта возьмёт ключ доступа.', 'The nightly export job uploads files to the `exports` bucket as the `uploader` user. Complete the name of the secret from which the tenant administrator takes the access key.'),
    template: "kubectl get tenantsecret -n tenant-academy ___ -o jsonpath='{.data.accessKey}'",
    answers: ['bucket-exports-uploader-credentials'],
    misconceptions: [
      { match: '^\\s*bucket-exports-uploader\\s*$', why: bi('Секрет `bucket-exports-uploader` записывает драйвер COSI, и тенанту он не виден: через `tenantsecrets` видны только секреты, которые ApplicationDefinition бакета открывает тенанту, а открывает она секрет ключей, который платформа делает из секрета драйвера.', 'The `bucket-exports-uploader` secret is written by the COSI driver and is not visible to the tenant: `tenantsecrets` shows only the secrets the bucket’s ApplicationDefinition opens to the tenant, and it opens the keys secret that the platform makes from the driver’s secret.') },
      { match: '^\\s*bucket-exports-credentials', why: bi('Ключи выдаются каждому пользователю отдельно, поэтому имя пользователя входит в имя секрета, например `bucket-exports-uploader-credentials`.', 'Keys are issued to each user separately, so the user name is part of the secret name: `bucket-exports-uploader-credentials`.') },
      { match: '^\\s*exports', why: bi('Имена объектов складываются из имени HelmRelease `bucket-exports`, к которому добавляется имя пользователя и суффикс `-credentials`.', 'Object names are built from the HelmRelease name `bucket-exports`, followed by the user name and the suffix `-credentials`.') },
    ],
    explain: bi('В том же секрете лежат `secretKey`, адрес хранилища `endpoint` и настоящее имя бакета `bucketName`, которое назначил драйвер.', 'The same secret holds `secretKey`, the store address `endpoint` and the bucket’s real name `bucketName`, assigned by the driver.'),
    concepts: ['cozy.bucket-keys'],
  },
  mcq(
    'cozy.q.c1-m6-lock',
    bi('Аудиторы требуют, чтобы выгрузки платёжных отчётов нельзя было удалить или подменить в течение года, даже имея ключи с правом записи. Что команда указывает при заказе бакета `reports-archive`?', 'Auditors require that exports of payment reports cannot be deleted or replaced for a year, even with keys that may write. What does the team set when ordering the `reports-archive` bucket?'),
    options(
      [bi('`locking: true`', '`locking: true`'), bi('Бакет создаётся из класса с блокировкой объектов и сроком хранения 365 дней в режиме COMPLIANCE: удалить или изменить сохранённую версию объекта раньше срока не может никто.', 'The bucket is created from the class with object lock and a 365-day retention in COMPLIANCE mode: no one can delete or change a stored version of an object before its retention period ends.')],
      [bi('`readonly: true` у всех пользователей', '`readonly: true` for every user'), bi('Тогда в бакет не сможет писать и задание выгрузки. Право записи у одного пользователя остаётся, а защиту от удаления даёт блокировка объектов.', 'Then the export job could not write to the bucket either. One user keeps write access, and protection from deletion comes from object lock.')],
      [bi('`locking: true` вместе с `lockingDefaultRetention: false`', '`locking: true` together with `lockingDefaultRetention: false`'), bi('Тогда бакет создаётся с блокировкой, но без срока хранения по умолчанию, и объект, которому программа выгрузки не задала срок при загрузке, удалить можно в любой момент.', 'Then the bucket is created with object lock but without a default retention, and an object for which the export job set no retention on upload can be deleted at any time.')],
    ),
    ['cozy.object-lock'],
  ),
];

const BUCKET = `apiVersion: apps.cozystack.io/v1alpha1
kind: Bucket
metadata:
  name: exports
  namespace: tenant-academy
spec:
  users:
    uploader: {}
    auditor:
      readonly: true`;

export const objectStorage: Lesson = {
  id: 'cozystack-app-teams.object-storage',
  block: BLOCK,
  title: bi('Объектное хранилище в тенанте', 'Object storage in a tenant'),
  summary: bi(
    'Бакет S3 хранит файлы, которые сервис отдаёт другим программам и людям. Урок показывает, чьё хранилище хранит файлы бакетов тенанта, что платформа создаёт по заказу Bucket, где лежат ключи каждого пользователя и как заказать бакет, файлы в котором нельзя удалить.',
    'An S3 bucket keeps files that a service hands to other programs and people. The lesson shows whose store keeps a tenant’s bucket files, what the platform creates for a Bucket order, where each user’s keys are, and how to order a bucket whose files cannot be deleted.',
  ),
  introduces: ['cozy.cosi', 'cozy.bucket-keys', 'cozy.object-lock'],
  uses: ['cozy.bucket', 'cozy.seaweedfs', 'cozy.inherited-service', 'cozy.tenant', 'cozy.access-level', 'cozy.app-credentials-secret', 'cozy.application', 'k8s.secret'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.bucket, S.bucketChart, S.bucketSystemChart, S.objectStorage, S.cosi, S.seaweedfs, S.harbor]),
  sections: [
    text(
      'hook',
      'Каждую ночь сервис заказов выгружает заказы за прошедший день в файл, и партнёры компании «Веллум» забирают эти файлы утром. Хранить такие файлы в базе неудобно, а на томе пода их не сможет забрать никто снаружи. Для этого есть объектное хранилище S3: программа загружает в бакет файл по имени, а другая программа с ключами скачивает его по тому же имени. Из урока вы узнаете, откуда в тенанте берётся хранилище, что Cozystack создаёт по заказу бакета, где лежат ключи и как заказать бакет, файлы в котором никто не удалит раньше срока.',
      'Every night the order service exports the past day’s orders to a file, and Vellum’s partners pick these files up in the morning. Keeping such files in a database is awkward, and on a pod’s volume no one outside could pick them up. This is what S3 object storage is for: a program uploads a file into a bucket under a name, and another program with keys downloads it by the same name. From the lesson you will learn where a tenant’s store comes from, what Cozystack creates for a bucket order, where the keys are, and how to order a bucket whose files no one can delete before their time.',
      'hook',
    ),
    text(
      'where',
      'Файлы бакетов хранит [[cozy.seaweedfs|SeaweedFS]], распределённое хранилище с доступом по протоколу S3. В курсе «Основы Cozystack» ([урок о хранилище](#/lesson/cozystack-fundamentals.storage)) вы видели, что это [[cozy.inherited-service|наследуемый сервис]]: тенант, у которого своего SeaweedFS нет, пользуется хранилищем ближайшего родительского тенанта, у которого есть своё хранилище, а метка `namespace.cozystack.io/seaweedfs` на пространстве имён тенанта называет, чьим. Своё хранилище тенант получает, когда в его объекте Tenant включают `seaweedfs: true`. Объект Tenant лежит в пространстве имён родителя, поэтому включает хранилище не команда тенанта, а пользователь с уровнем доступа `super-admin` в родительском тенанте или платформенная команда: уровень `admin` объекты Tenant не меняет.',
      'Bucket files are kept by [[cozy.seaweedfs|SeaweedFS]], a distributed store reached over the S3 protocol. In the Cozystack Fundamentals lesson on [storage](#/lesson/cozystack-fundamentals.storage) you saw that it is an [[cozy.inherited-service|inherited service]]: a tenant without its own SeaweedFS uses the store of its nearest parent tenant that has one, and the `namespace.cozystack.io/seaweedfs` label on the tenant’s namespace names whose. A tenant gets its own store when `seaweedfs: true` is turned on in its Tenant object. The Tenant object lives in the parent’s namespace, so the store is turned on by a user with the `super-admin` access level in the parent tenant or by the platform team: the `admin` level does not change Tenant objects.',
    ),
    quiz('check-whose', 'cozy.q.c1-m6-whose'),
    text(
      'cosi',
      'Бакет заказывают приложением [[cozy.bucket|Bucket]]. В заказе ниже бакет `exports` и два пользователя: `uploader` для задания выгрузки, которое пишет файлы, и `auditor`, который только читает:\n\n```yaml\n' + BUCKET + '\n```\n\nДальше работает [[cozy.cosi|COSI]], стандарт Kubernetes для заказа бакетов. Чарт создаёт заявку BucketClaim `bucket-exports` на сам бакет и по заявке BucketAccess на каждого пользователя: `bucket-exports-uploader` и `bucket-exports-auditor`. Класс заявки назван по пространству имён тенанта, чей SeaweedFS обслуживает academy, например `tenant-root`, а у пользователя с `readonly: true` класс доступа заканчивается на `-readonly`. Драйвер этого SeaweedFS создаёт бакет, выдаёт каждому пользователю ключи и записывает их в Secret. Объекты COSI тенанту не видны: о ходе заказа он узнаёт из условий приложения и событий своего пространства имён. Условие Ready у бакета говорит только о том, что чарт установился, а сам бакет готов, когда условие WorkloadsReady равно True; следующий урок разбирает, что делать, если это не так.',
      'A bucket is ordered with the [[cozy.bucket|Bucket]] application. The order below has the `exports` bucket and two users: `uploader` for the export job, which writes files, and `auditor`, which only reads:\n\n```yaml\n' + BUCKET + '\n```\n\nFrom there [[cozy.cosi|COSI]], the Kubernetes standard for ordering buckets, takes over. The chart creates a BucketClaim `bucket-exports` for the bucket itself and a BucketAccess for each user: `bucket-exports-uploader` and `bucket-exports-auditor`. The claim’s class is named after the namespace of the tenant whose SeaweedFS serves academy, for example `tenant-root`, and for a user with `readonly: true` the access class ends with `-readonly`. That SeaweedFS’s driver creates the bucket, issues keys to each user and writes them into a Secret. COSI objects are not visible to the tenant: it learns how the order is going from the application’s conditions and the events of its namespace. The Ready condition of a bucket says only that the chart installed, while the bucket itself is ready when WorkloadsReady is True; the next lesson covers what to do when it is not.',
    ),
    text(
      'keys',
      'Из секрета драйвера платформа делает для каждого пользователя секрет [[cozy.bucket-keys|ключей бакета]] `bucket-exports-<пользователь>-credentials`, который тенант читает через `tenantsecrets`. В нём четыре ключа: `accessKey` и `secretKey` подписывают запросы S3, `endpoint` содержит адрес хранилища, а `bucketName` — настоящее имя бакета. Это имя назначает драйвер, и оно не совпадает с `exports`, поэтому программы берут имя бакета из секрета, а не из заказа.',
      'From the driver’s secret the platform makes a [[cozy.bucket-keys|bucket keys]] the `bucket-exports-<user>-credentials` secret for each user, which the tenant reads through `tenantsecrets`. It has four keys: `accessKey` and `secretKey` sign S3 requests, `endpoint` holds the store’s address, and `bucketName` holds the bucket’s real name. The driver assigns this name, and it differs from `exports`, so programs take the bucket name from the secret rather than from the order.',
    ),
    quiz('check-keys', 'cozy.q.c1-m6-keys'),
    text(
      'lock',
      'Некоторые файлы нельзя терять даже по ошибке собственного сервиса: платёжные отчёты, журналы аудита, резервные копии. Для них бакет заказывают с `locking: true`. Такой бакет создаётся из класса с [[cozy.object-lock|блокировкой объектов]], и в нём включены версии объектов. Каждую сохранённую версию объекта нельзя удалить или изменить 365 дней, причём в режиме COMPLIANCE этого не может сделать никто, включая владельца ключей. По правилам S3 загрузка под тем же именем не стирает прежний файл, а создаёт новую версию, а удаление без номера версии ставит пометку об удалении, и прежняя версия остаётся в бакете до конца срока. Если срок по умолчанию не подходит, `lockingDefaultRetention: false` создаёт бакет с блокировкой, но без срока, и срок задают сами программы при загрузке. Оба поля читаются только при создании бакета.',
      'Some files must not be lost even through a mistake of your own service: payment reports, audit logs, backups. For them the bucket is ordered with `locking: true`. Such a bucket is created from a class with [[cozy.object-lock|object lock]], and object versioning is on in it. No stored version of an object can be deleted or changed for 365 days, and in COMPLIANCE mode no one can do it, including the holder of the keys. Under the S3 rules an upload under the same name does not erase the earlier file but creates a new version, and a delete without a version number only adds a delete marker, while the earlier version stays in the bucket until its retention period ends. If the default period does not fit, `lockingDefaultRetention: false` creates a locked bucket without a period, and the programs set the period themselves when they upload. Both fields are read only when the bucket is created.',
    ),
    quiz('check-lock', 'cozy.q.c1-m6-lock'),
    ...more(
      text(
        'harbor',
        'На бакетах тенанта работают и другие приложения каталога. Harbor, реестр образов контейнеров, при заказе сам заводит себе бакет в SeaweedFS тенанта и хранит в нём слои образов, поэтому без хранилища в тенанте он тоже не заработает.',
        'Other catalog applications run on the tenant’s buckets too. Harbor, a container image registry, sets up a bucket for itself in the tenant’s SeaweedFS when it is ordered and keeps image layers there, so without a store in the tenant it does not work either.',
      ),
    ),
    summary(
      'Файлы бакетов хранит SeaweedFS, наследуемый сервис: тенант без своего хранилища пользуется хранилищем родительского тенанта, а своё получает, когда пользователь с уровнем `super-admin` в родительском тенанте или платформенная команда включает ему `seaweedfs: true`. По заказу Bucket чарт создаёт заявки COSI BucketClaim и BucketAccess, драйвер SeaweedFS создаёт бакет и ключи, а платформа кладёт ключи каждого пользователя в секрет `bucket-<имя>-<пользователь>-credentials` с `accessKey`, `secretKey`, `endpoint` и `bucketName`, который тенант читает через `tenantsecrets`. Пользователь с `readonly: true` только читает. Бакет с `locking: true` не даёт удалить или изменить сохранённые версии объектов 365 дней, и задают это только при создании.',
      'Bucket files are kept by SeaweedFS, an inherited service: a tenant without its own store uses a parent tenant’s store and gets its own when a user with the `super-admin` access level in the parent tenant or the platform team turns on `seaweedfs: true` for it. For a Bucket order the chart creates the COSI claims BucketClaim and BucketAccess, the SeaweedFS driver creates the bucket and the keys, and the platform puts each user’s keys into the `bucket-<name>-<user>-credentials` secret with `accessKey`, `secretKey`, `endpoint` and `bucketName`, which the tenant reads through `tenantsecrets`. A user with `readonly: true` only reads. A bucket with `locking: true` keeps stored object versions from being deleted or changed for 365 days, and this is set only at creation.',
    ),
  ],
};
