// Lab c1.backup-orders «Копия базы заказов» (module 7, lesson
// cozystack-app-teams.lab-backup-orders), as the administrator of tenant
// academy. Facts: packages/apps/postgres of v1.8.0 (backup.enabled,
// backup.useSystemBucket; the first BackupJob attaches the barman-cloud plugin,
// and CloudNativePG restarts the instances one by one), backups.cozystack.io
// v1alpha1 (BackupJob phases, Backup status.artifact.uri and sizeBytes, Plan
// with schedule.type cron), packages/system/backupstrategy-controller
// (BackupClass cozy-default, strategy cozy-default-cnpg, the platform bucket
// cozy-backups in tenant-root with the user `system`), golden 11-backup.txt.

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab, PrepareStep } from '../../../../engine/cozystack-kw/lab-types';
import { NS, ACADEMY, app, release, typedOk, BROKERS_QUOTA, ensureQuotaAtLeast } from './apps-common';
import { OWNER_PASSWORD, ownerPgpass } from './common';

/**
 * The platform team's part, as in backupstrategy-controller templates/bucket.yaml:
 * SeaweedFS in the root tenant and the platform bucket cozy-backups, whose keys
 * the backup controller projects for the class cozy-default.
 */
export const ROOT_SEAWEEDFS: NonNullable<CozyLab['preparePatches']> = [{ resource: 'tenants.apps.cozystack.io', name: 'root', namespace: 'tenant-root', patch: { spec: { seaweedfs: true } } }];
export const SYSTEM_BUCKET: (string | PrepareStep)[] = [
  `apiVersion: apps.cozystack.io/v1alpha1
kind: Bucket
metadata:
  name: cozy-backups
  namespace: tenant-root
spec:
  users:
    system:
      readonly: false
`,
  { wait: { args: ['secrets', '-n', 'tenant-root', 'bucket-cozy-backups-system-credentials'], match: '^bucket-cozy-backups-system-credentials\\s', timeoutSec: 600 } },
];

/** Postgres `orders` as the labs of modules 2 and 3 left it (size 4Gi, preset t1.small, users web and report). */
export const ORDERS = `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: orders
  namespace: tenant-academy
spec:
  replicas: 2
  size: 4Gi
  resourcesPreset: t1.small
  users:
    web: {}
    report: {}
  databases:
    orders:
      roles:
        admin: [web]
        readonly: [report]
`;

/** The table of orders in the owner's database, with three orders, when it is not there yet. */
export const SEED_ORDERS: PrepareStep = { sql: { cluster: `${NS}/postgres-orders`, sql: "CREATE TABLE IF NOT EXISTS orders (id serial PRIMARY KEY, item text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()); INSERT INTO orders (item) SELECT unnest(ARRAY['notebook', 'pen', 'stapler']) WHERE NOT EXISTS (SELECT 1 FROM orders);" } };

const ORDERS_BACKUP_BLANK = bi(`${ORDERS}  backup:
    enabled: ""           # впишите: true, архив журнала включён
    useSystemBucket: ""   # впишите: true, копии в системный бакет платформы
`, `${ORDERS}  backup:
    enabled: ""           # fill in: true, the WAL archive is on
    useSystemBucket: ""   # fill in: true, backups go to the platform's system bucket
`);

const BACKUPJOB_BLANK = bi(`apiVersion: backups.cozystack.io/v1alpha1
kind: BackupJob
metadata:
  name: orders-adhoc
  namespace: tenant-academy
spec:
  applicationRef:
    apiGroup: apps.cozystack.io
    kind: ""              # впишите: вид приложения
    name: ""              # впишите: имя приложения
  backupClassName: ""     # впишите: класс, который вы нашли в первой части
`, `apiVersion: backups.cozystack.io/v1alpha1
kind: BackupJob
metadata:
  name: orders-adhoc
  namespace: tenant-academy
spec:
  applicationRef:
    apiGroup: apps.cozystack.io
    kind: ""              # fill in: the application's kind
    name: ""              # fill in: the application's name
  backupClassName: ""     # fill in: the class you found in the first part
`);

const rows = (c: CozyFacts, cluster = 'postgres-orders') => c.sql[`${NS}/${cluster}`]?.orders ?? 0;
const job = (c: CozyFacts, name: string) => c.backupJobs?.find((j) => j.namespace === NS && j.name === name);
const backup = (c: CozyFacts, name: string) => c.backups?.find((b) => b.namespace === NS && b.name === name && b.kind === 'Backup.backups.cozystack.io');
/** A five-field cron expression that fires once a day at 02:00 (the descriptors have no hour). */
const dailyAtTwo = (cron: string) => /^0+\s+0*2\s+\*\s+\*\s+\*$/.test(cron.trim());

export const backupOrders: CozyLab = {
  id: 'c1.backup-orders',
  title: bi('Копия базы заказов', 'A backup of the orders database'),
  intro: bi(
    'Команда «Заказы» готовит новую версию сервиса и хочет сначала сделать копию базы. Вы найдёте класс резервного копирования, включите базе `orders` архив журнала, закажете разовую копию, найдёте её адрес и размер в объекте Backup и заведёте расписание ночных копий.',
    'The Orders team is preparing a new version of its service and wants a backup of the database first. You will find the backup class, turn on the WAL archive for the database `orders`, order a one-off backup, find its address and size in the Backup object, and set up a schedule of nightly backups.',
  ),
  identity: 'academy-admin',
  panel: 'terminal',
  preparePatches: ROOT_SEAWEEDFS,
  prepare: [...ACADEMY, ...SYSTEM_BUCKET, ORDERS, SEED_ORDERS],
  // From module 5 on, the quota the platform team raised before the module (apps-common.ts BROKERS_QUOTA).
  async setup(s) {
    await ensureQuotaAtLeast(s, BROKERS_QUOTA);
    await ownerPgpass(s);
    // The draft is the order as the learner's platform holds it: a learner who went on from module 1
    // has orders on t1.micro with 2Gi, and a draft with module 2's t1.small and 4Gi changed both
    // without a word (personas C1 round 2, 18.12.2026). A draft the learner edited stays as it is.
    const r = await s.kubectl(['get', 'postgreses.apps.cozystack.io', 'orders', '-n', NS, '-o', 'jsonpath={.spec.replicas} {.spec.size} {.spec.resourcesPreset}']);
    const [replicas, size, preset] = r.stdout.trim().split(/\s+/);
    const draft = s.files['orders.yaml'];
    if (r.code === 0 && replicas && size && preset && [ORDERS_BACKUP_BLANK.ru, ORDERS_BACKUP_BLANK.en].includes(draft)) {
      s.files['orders.yaml'] = draft.replace(/^  replicas: \d+$/m, `  replicas: ${replicas}`).replace(/^  size: \S+$/m, `  size: ${size}`).replace(/^  resourcesPreset: \S+$/m, `  resourcesPreset: ${preset}`);
    }
  },
  files: { 'orders.yaml': ORDERS_BACKUP_BLANK, 'backupjob-orders.yaml': BACKUPJOB_BLANK },
  sample: {
    command: 'kubectl get backupjobs.backups.cozystack.io -n tenant-academy',
    output: 'NAME           PHASE       AGE\norders-adhoc   Succeeded   41s',
  },
  parts: [
    {
      id: 'class',
      title: bi('Класс резервного копирования', 'The backup class'),
      minutes: '0–5',
      body: [
        bi(
          'Вы работаете как `erin@example.org`, администратор тенанта academy. Кто сохраняет копию и куда, решает класс резервного копирования, который настроил администратор платформы. Выведите классы командой `kubectl get backupclasses.backups.cozystack.io` и посмотрите, какую стратегию класс `cozy-default` назначает Postgres: `kubectl get backupclasses.backups.cozystack.io cozy-default -o yaml`. В списке `strategies` у вида Postgres стоит стратегия `cozy-default-cnpg`: копию снимет CloudNativePG своим инструментом barman-cloud.',
          'You work as `erin@example.org`, the administrator of tenant academy. Who saves a backup and where is decided by the backup class the platform administrator set up. List the classes with `kubectl get backupclasses.backups.cozystack.io` and see which strategy the class `cozy-default` assigns to Postgres: `kubectl get backupclasses.backups.cozystack.io cozy-default -o yaml`. In the `strategies` list the kind Postgres has the strategy `cozy-default-cnpg`: CloudNativePG takes the backup with its barman-cloud tool.',
        ),
        bi(
          'В модуле 6 собственное хранилище получил только тенант academy, а у корневого тенанта его не было. С тех пор платформенная команда включила SeaweedFS в корневом тенанте и заказала там системный бакет `cozy-backups`, в который класс `cozy-default` складывает копии всех тенантов. Ключей этого бакета тенант не видит, и вписывать их в заказ не нужно.',
          'In module 6 only tenant academy got a store of its own, and the root tenant had none. Since then the platform team turned on SeaweedFS in the root tenant and ordered the system bucket `cozy-backups` there, where the class `cozy-default` keeps the backups of all tenants. The tenant does not see the keys of this bucket and does not need to put them into the order.',
        ),
      ],
      goals: [
        {
          id: 'class-seen',
          text: bi('Найден класс cozy-default', 'The class `cozy-default` is found'),
          hint: bi('Наберите `kubectl get backupclasses.backups.cozystack.io`.', 'Type `kubectl get backupclasses.backups.cozystack.io`.'),
          check: (f) => !!typedOk(f.c, /\bget\s+backupclass(es)?(\.backups\.cozystack\.io)?\b/, ['cozy-default']),
        },
      ],
    },
    {
      id: 'archive',
      title: bi('Архив журнала', 'The WAL archive'),
      minutes: '5–12',
      body: [
        bi(
          'Копия базы состоит из двух слоёв: базовой копии файлов базы и архива журнала предзаписи, в который Postgres пишет каждое изменение. Базовая копия даёт состояние на момент копирования, а архив позволяет потом восстановить базу на любой момент после неё. В заготовке `orders.yaml` записан заказ базы `orders` в том виде, в каком его оставили прошлые лабораторные, и пустой раздел `backup`. Откройте её командой `nano orders.yaml`, впишите `enabled: true` и `useSystemBucket: true` и примените файл командой `kubectl apply -f orders.yaml`.',
          'A database backup has two layers: a base backup of the database files and the archive of the write-ahead log, where Postgres records every change. The base backup gives the state at the moment of the backup, and the archive lets you later restore the database to any moment after it. The draft `orders.yaml` holds the order of the database `orders` as the previous labs left it, with an empty `backup` section. Open it with `nano orders.yaml`, fill in `enabled: true` and `useSystemBucket: true`, and apply the file with `kubectl apply -f orders.yaml`.',
        ),
        bi(
          'Дождитесь, пока `kubectl get postgreses.apps.cozystack.io -n tenant-academy orders` снова покажет True в столбце READY.',
          'Wait until `kubectl get postgreses.apps.cozystack.io -n tenant-academy orders` shows True under READY again.',
        ),
      ],
      goals: [
        {
          id: 'backup-enabled',
          text: bi('У базы orders включены архив журнала и системный бакет', 'The database `orders` has the WAL archive and the system bucket turned on'),
          hint: bi('Впишите в `orders.yaml` значения `enabled: true` и `useSystemBucket: true` и наберите `kubectl apply -f orders.yaml`.', 'Put `enabled: true` and `useSystemBucket: true` into `orders.yaml` and type `kubectl apply -f orders.yaml`.'),
          check: (f) => {
            const b = app(f.c, 'Postgres', 'orders')?.spec.backup as { enabled?: unknown; useSystemBucket?: unknown } | undefined;
            return String(b?.enabled) === 'true' && String(b?.useSystemBucket) === 'true' && release(f.c, 'postgres-orders')?.ready?.status === 'True';
          },
        },
      ],
    },
    {
      id: 'rows',
      title: bi('Строки, которые попадут в копию', 'Rows that go into the backup'),
      minutes: '12–16',
      body: [
        OWNER_PASSWORD,
        bi(
          'Подключитесь к базе владельцем `app`, как в курсе «Основы Cozystack»: `psql -h postgres-orders-rw.tenant-academy app`. В таблице `orders` уже есть три заказа, их покажет запрос `SELECT * FROM orders;`. Добавьте ещё два запросом `INSERT INTO orders (item) VALUES (\'lamp\'), (\'desk\');`. Эти пять строк должны оказаться в копии. Выйдите из psql командой `\\q`.',
          'Connect to the database as the owner `app`, as in Cozystack Fundamentals: `psql -h postgres-orders-rw.tenant-academy app`. The table `orders` already holds three orders; the query `SELECT * FROM orders;` shows them. Add two more: `INSERT INTO orders (item) VALUES (\'lamp\'), (\'desk\');`. These five rows must end up in the backup. Leave psql with `\\q`.',
        ),
      ],
      goals: [
        {
          id: 'rows-added',
          text: bi('В таблице orders не меньше пяти строк', 'The table `orders` has at least five rows'),
          hint: bi('В `psql -h postgres-orders-rw.tenant-academy app` наберите `INSERT INTO orders (item) VALUES (\'lamp\'), (\'desk\');`.', 'In `psql -h postgres-orders-rw.tenant-academy app` type `INSERT INTO orders (item) VALUES (\'lamp\'), (\'desk\');`.'),
          check: (f) => rows(f.c) >= 5,
        },
      ],
    },
    {
      id: 'job',
      title: bi('Разовая копия', 'A one-off backup'),
      minutes: '16–26',
      body: [
        bi(
          'Разовую копию заказывают объектом BackupJob. Откройте заготовку командой `nano backupjob-orders.yaml`, впишите вид приложения `Postgres`, его имя `orders` и класс `cozy-default` и примените файл командой `kubectl apply -f backupjob-orders.yaml`.',
          'A one-off backup is ordered with a BackupJob object. Open the draft with `nano backupjob-orders.yaml`, fill in the application kind `Postgres`, its name `orders` and the class `cozy-default`, and apply the file with `kubectl apply -f backupjob-orders.yaml`.',
        ),
        bi(
          'Следите за заданием командой `kubectl get backupjobs.backups.cozystack.io -n tenant-academy -w`: фаза пройдёт Running и станет Succeeded. Первая копия подключает к кластеру базы модуль barman-cloud, поэтому CloudNativePG перезапускает экземпляры по одному, начиная с реплики, и команда `kubectl get pods -n tenant-academy` в это время покажет новые поды `postgres-orders-…`. Когда задание завершится, контроллер создаст объект Backup с тем же именем, его покажет команда `kubectl get backups.backups.cozystack.io -n tenant-academy`.',
          'Watch the job with `kubectl get backupjobs.backups.cozystack.io -n tenant-academy -w`: the phase goes through Running and becomes Succeeded. The first backup attaches the barman-cloud plugin to the database cluster, so CloudNativePG restarts the instances one by one, the replica first, and `kubectl get pods -n tenant-academy` shows new `postgres-orders-…` pods meanwhile. Once the job is done, the controller creates a Backup object with the same name, which `kubectl get backups.backups.cozystack.io -n tenant-academy` shows.',
        ),
      ],
      goals: [
        {
          id: 'job-created',
          text: bi('BackupJob orders-adhoc заказан для Postgres orders по классу cozy-default', 'The BackupJob `orders-adhoc` is ordered for Postgres `orders` with the class `cozy-default`'),
          hint: bi('Впишите в `backupjob-orders.yaml` значения `kind: Postgres`, `name: orders` и `backupClassName: cozy-default` и наберите `kubectl apply -f backupjob-orders.yaml`.', 'Put `kind: Postgres`, `name: orders` and `backupClassName: cozy-default` into `backupjob-orders.yaml` and type `kubectl apply -f backupjob-orders.yaml`.'),
          check: (f) => {
            const j = job(f.c, 'orders-adhoc');
            return !!j && j.kind === 'Postgres' && j.app === 'orders' && j.backupClassName === 'cozy-default';
          },
        },
        {
          id: 'job-succeeded',
          text: bi('Задание завершилось фазой Succeeded, объект Backup готов', 'The job finished with the phase Succeeded, and the Backup object is ready'),
          hint: bi('Наберите `kubectl get backupjobs.backups.cozystack.io -n tenant-academy -w` и дождитесь фазы Succeeded.', 'Type `kubectl get backupjobs.backups.cozystack.io -n tenant-academy -w` and wait for the phase Succeeded.'),
          check: (f) => job(f.c, 'orders-adhoc')?.phase === 'Succeeded' && backup(f.c, 'orders-adhoc')?.phase === 'Ready'
            && f.c.typed.some((t) => [0, 130, -1].includes(t.exit) && /\bget\s+backupjobs?(\.backups\.cozystack\.io)?\b/.test(t.line) && /^orders-adhoc\s+Succeeded\b/m.test(t.out)),
        },
      ],
    },
    {
      id: 'files',
      title: bi('Файлы копии в бакете', 'The backup’s files in the bucket'),
      minutes: '26–30',
      body: [
        bi(
          'Объект Backup описывает готовую копию. Выведите его адрес и размер: `kubectl get backups.backups.cozystack.io -n tenant-academy orders-adhoc -o jsonpath=\'{.status.artifact.uri}{"\\n"}{.status.artifact.sizeBytes}{"\\n"}\'`. Адрес начинается с `s3://`, имени системного бакета и пути `tenant-academy/orders/…`. Имя бакета в хранилище не совпадает с именем приложения `cozy-backups`: его выдаёт драйвер хранилища, когда исполняет заявку на бакет, поэтому в адресе стоит выданное имя. Размер контроллер измерил, перечислив файлы базовой копии в бакете. Ненулевой размер и значит, что файлы копии лежат в бакете.',
          'The Backup object describes the finished backup. Print its address and size: `kubectl get backups.backups.cozystack.io -n tenant-academy orders-adhoc -o jsonpath=\'{.status.artifact.uri}{"\\n"}{.status.artifact.sizeBytes}{"\\n"}\'`. The address starts with `s3://`, the system bucket’s name and the path `tenant-academy/orders/…`. The bucket’s name in the store is not the application name `cozy-backups`: the storage driver assigns it when it fulfils the bucket claim, so the address carries the assigned name. The controller measured the size by listing the base backup’s files in the bucket. A non-zero size is what tells you that the backup’s files are in the bucket.',
        ),
      ],
      goals: [
        {
          id: 'files-seen',
          text: bi('Выведены адрес и размер копии', 'The backup’s address and size are printed'),
          hint: bi('Наберите команду с `-o jsonpath` из текста шага или выведите объект Backup целиком с `-o yaml`.', 'Type the `-o jsonpath` command of the step’s text, or print the whole Backup object with `-o yaml`.'),
          check: (f) => !!backup(f.c, 'orders-adhoc')?.bucket && (f.c.clients?.buckets?.[backup(f.c, 'orders-adhoc')!.bucket] ?? []).some((o) => o.size > 0)
            && !!typedOk(f.c, /\bget\s+backups?(\.backups\.cozystack\.io)?\b.*\borders-adhoc\b/, [/s3:\/\/\S+/, /\b[1-9]\d*\b/]),
        },
      ],
    },
    {
      id: 'plan',
      title: bi('Копия каждую ночь', 'A backup every night'),
      minutes: '30–35',
      body: [
        bi(
          'Сами, без подсказки команды, заведите расписание `orders-daily`, которое каждую ночь в 02:00 делает копию базы `orders` по классу `cozy-default`.',
          'On your own, with no command given, set up the schedule `orders-daily` that backs up the database `orders` every night at 02:00 with the class `cozy-default`.',
        ),
      ],
      goals: [
        {
          id: 'plan-daily',
          text: bi('Расписание orders-daily копирует orders каждую ночь в 02:00', 'The schedule `orders-daily` backs up `orders` every night at 02:00'),
          hint: bi('Расписание — это объект Plan той же группы, что и BackupJob. Ссылка на приложение и класс в нём такие же, как в разовой копии, а расписание задаётся видом `cron` и выражением из пяти полей: минута, час, день месяца, месяц, день недели.', 'A schedule is a Plan object of the same group as the BackupJob. Its application reference and class are the same as in the one-off backup, and the schedule is given by the type `cron` and an expression of five fields: minute, hour, day of month, month, day of week.'),
          check: (f) => (f.c.plans ?? []).some((p) => p.namespace === NS && p.name === 'orders-daily' && p.kind === 'Postgres' && p.app === 'orders' && p.backupClassName === 'cozy-default' && p.scheduleType === 'cron' && dailyAtTwo(p.cron)),
        },
      ],
    },
  ],
};

