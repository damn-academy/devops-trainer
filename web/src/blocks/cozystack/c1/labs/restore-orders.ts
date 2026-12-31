// Lab c1.restore-orders «Восстановление после ошибки» (module 7, lesson
// cozystack-app-teams.lab-restore-orders), as the administrator of tenant
// academy. Facts: backups.cozystack.io v1alpha1 RestoreJob (backupRef,
// targetApplicationRef, options.recoveryTime in RFC 3339; phases
// Pending/Running/Succeeded/Failed; RecoveryTargetUnreachable when the time is
// outside the archive), the CNPG strategy of 1.8.0 (an existing empty
// target is purged and recovered), CloudNativePG archive_timeout (a WAL
// segment reaches the bucket at the latest five minutes after a change); the
// owner `app` of a restored database gets a new password in the re-created
// Secret postgres-<name>-app, and the source's password fails (live run
// workshop-2026-12-23/17-restore-owner-password.txt). After a fresh mint, web of the restored database
// sees app and orders in \l, no tables in orders, and permission denied on the owner's table in app
// (live run workshop-2026-12-23/18-restore-web-rights.txt).

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab, CozyStepFacts, LabSetup, PrepareStep } from '../../../../engine/cozystack-kw/lab-types';
import { NS, ACADEMY, app, isTrue, psqlOutputs, BROKERS_QUOTA, ensureQuotaAtLeast } from './apps-common';
import { CREDENTIAL_REQUEST, OWNER_PASSWORD, getJson, ownerPgpass } from './common';
import { ORDERS, ROOT_SEAWEEDFS, SEED_ORDERS, SYSTEM_BUCKET } from './backup-orders';

const ORDERS_WITH_BACKUP = `${ORDERS}  backup:
    enabled: true
    useSystemBucket: true
`;

/** The state lab c1.backup-orders leaves: Postgres orders with the WAL archive and the backup orders-adhoc of five rows. */
const BACKED_UP: (string | PrepareStep)[] = [
  ORDERS_WITH_BACKUP,
  { kubectl: ['patch', 'postgreses.apps.cozystack.io', 'orders', '-n', NS, '--type=merge', '-p', '{"spec":{"backup":{"enabled":true,"useSystemBucket":true}}}'], required: true },
  SEED_ORDERS,
  { sql: { cluster: `${NS}/postgres-orders`, sql: "INSERT INTO orders (item) SELECT unnest(ARRAY['lamp', 'desk']) WHERE (SELECT count(*) FROM orders) < 5;" } },
  `apiVersion: backups.cozystack.io/v1alpha1
kind: BackupJob
metadata:
  name: orders-adhoc
  namespace: tenant-academy
spec:
  applicationRef:
    apiGroup: apps.cozystack.io
    kind: Postgres
    name: orders
  backupClassName: cozy-default
`,
  { wait: { args: ['backups.backups.cozystack.io', '-n', NS, 'orders-adhoc'], match: '^orders-adhoc\\s', timeoutSec: 900 } },
];

const TARGET_BLANK = bi(`apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: ""              # впишите: orders-restored
  namespace: tenant-academy
spec:
  replicas: 1
  size: ""              # впишите: тот же размер тома, что у orders
  resourcesPreset: t1.small
`, `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: ""              # fill in: orders-restored
  namespace: tenant-academy
spec:
  replicas: 1
  size: ""              # fill in: the same volume size as orders
  resourcesPreset: t1.small
`);

const RESTORE_BLANK = bi(`apiVersion: backups.cozystack.io/v1alpha1
kind: RestoreJob
metadata:
  name: orders-to-restored
  namespace: tenant-academy
spec:
  backupRef:
    name: ""            # впишите: резервная копия из прошлой лабораторной
  targetApplicationRef:
    apiGroup: apps.cozystack.io
    kind: Postgres
    name: ""            # впишите: база, в которую восстанавливаете
  options:
    recoveryTime: ""    # впишите: время, которое вы записали, в кавычках
`, `apiVersion: backups.cozystack.io/v1alpha1
kind: RestoreJob
metadata:
  name: orders-to-restored
  namespace: tenant-academy
spec:
  backupRef:
    name: ""            # fill in: the backup from the previous lab
  targetApplicationRef:
    apiGroup: apps.cozystack.io
    kind: Postgres
    name: ""            # fill in: the database you restore into
  options:
    recoveryTime: ""    # fill in: the time you noted, in quotes
`);

/** The Credential of `web` in the restored database: minted anew, and a sign-in with it went through. */
const restoredWeb = (c: CozyFacts) => (c.credentials ?? []).find((x) => x.ns === NS && x.app === 'orders-restored' && x.kind === 'Postgres' && x.user === 'web');
const MINT_RESTORED = 'kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/postgres-orders-restored.web/mint -f credential-request.json';
const rows = (c: CozyFacts, cluster: string) => c.sql[`${NS}/postgres-${cluster}`]?.orders;
const restoreJob = (c: CozyFacts, target: string, timed: boolean) => (c.restoreJobs ?? []).find((j) => j.namespace === NS && j.backup === 'orders-adhoc' && j.target === target && !!j.recoveryTime === timed);
/** The learner printed the rows of a restored database and saw the row added after the backup (or not). */
const selected = (c: CozyFacts, cluster: string, afterBackup: boolean, count = /\(\d+ rows?\)/) => psqlOutputs(c, new RegExp(`postgres-${cluster}-rw\\b`))
  .some((t) => /^psql> \s*select\b/i.test(t.line) && /\borders\b/i.test(t.line) && t.out.includes('after-backup') === afterBackup && count.test(t.out));
/** The row after-backup added in the working database. */
const inserted = (c: CozyFacts) => psqlOutputs(c, /postgres-orders-rw\b/).find((t) => /insert\s+into\s+orders\b.*after-backup/i.test(t.line) && /INSERT 0 1/.test(t.out));
/** The service's mistake: the first DELETE that removed rows of orders in the working database. */
const deleted = (c: CozyFacts) => psqlOutputs(c, /postgres-orders-rw\b/).find((t) => /delete\s+from\s+orders\b/i.test(t.line) && /DELETE [1-9]/.test(t.out));
/** The wall-clock time of a fact recorded at stage time `at` (the stage clock runs with Date.now). */
const wall = (f: CozyStepFacts, at: number) => Date.now() - (f.now - at);
/**
 * The time noted between the row after-backup and the mistake: a `date -u`
 * printed it or saved it in a variable (`export T=$(date -u …)`). A date
 * typed after the DELETE does not count: restoring to it brings the deletion
 * back (personas C1 round 2, 18.12.2026: any date counted, and a saved one did not).
 */
const timeNoted = (f: CozyStepFacts) => {
  const insert = inserted(f.c);
  const del = deleted(f.c);
  return !!insert && f.c.typed.some((t) => t.exit === 0 && /(^|\$\(|`)\s*date\b[^|;]*\s-u\b/.test(t.line) && t.at > insert.at && (!del || t.at < del.at));
};
/** A RestoreJob to orders-restored whose recovery time lies before the mistake. */
const timedBeforeMistake = (f: CozyStepFacts) => {
  const j = restoreJob(f.c, 'orders-restored', true);
  const del = deleted(f.c);
  const target = j ? Date.parse(j.recoveryTime) : NaN;
  return j && del && Number.isFinite(target) && target < wall(f, del.at) ? j : undefined;
};

/** The ~/.pgpass line of the owner `app` for one database host (`:` and `\\` escaped as libpq reads them). */
const pgpassLine = (host: string, password: string) => `${host}:5432:*:app:${password.replace(/[\\:]/g, (c) => `\\${c}`)}`;

/**
 * The platform team's part after a restore: once a RestoreJob of the lab has
 * succeeded, the new password of the restored database's owner (Secret
 * postgres-<target>-app, which the tenant's roles cannot read) goes into
 * ~/.pgpass as a line for that database's address, above the line for the
 * source. Runs while the lab's home files are the learner's current ones.
 */
function handOverRestoredOwners(s: LabSetup): void {
  const home = s.files;
  const sleep = (ms: number) => new Promise<void>((r) => { const t = setTimeout(r, ms) as unknown as { unref?: () => void }; t.unref?.(); });
  void (async () => {
    while (s.files === home) {
      const jobs = (await getJson(s, 'restorejobs.backups.cozystack.io', '-n', NS))?.items ?? [];
      for (const j of jobs) {
        const target = j?.spec?.targetApplicationRef?.name;
        if (j?.status?.phase !== 'Succeeded' || !target) continue;
        const secret = await getJson(s, 'secret', `postgres-${target}-app`, '-n', NS);
        const password = secret?.data?.password ? atob(secret.data.password) : '';
        if (!password) continue;
        const host = `postgres-${target}-rw.${NS}`;
        const line = pgpassLine(host, password);
        const lines = (home['.pgpass'] ?? '').split('\n').filter((l) => l.trim());
        if (lines.includes(line)) continue;
        home['.pgpass'] = [line, ...lines.filter((l) => !l.startsWith(`${host}:`))].join('\n') + '\n';
      }
      await sleep(2000);
    }
  })().catch(() => {});
}

export const restoreOrders: CozyLab = {
  id: 'c1.restore-orders',
  title: bi('Восстановление после ошибки', 'Restoring after a mistake'),
  intro: bi(
    'Новая версия сервиса заказов удалила старые заказы. Вы повторите эту ошибку на базе `orders`, восстановите резервную копию в отдельную базу `orders-restored` на момент перед ошибкой и найдёте в ней и строки из резервной копии, и строку, добавленную после копии, а затем восстановите ту же копию без времени и сравните результат.',
    'A new version of the order service deleted old orders. You will repeat this mistake on the database `orders`, restore the backup into a separate database `orders-restored` to the moment before the mistake, and find there both the rows from the backup and the row added after it, and then restore the same backup without a time and compare the result.',
  ),
  identity: 'academy-admin',
  panel: 'terminal',
  preparePatches: ROOT_SEAWEEDFS,
  prepare: [...ACADEMY, ...SYSTEM_BUCKET, ...BACKED_UP],
  // From module 5 on, the quota the platform team raised before the module (apps-common.ts BROKERS_QUOTA).
  async setup(s) { await ensureQuotaAtLeast(s, BROKERS_QUOTA); await ownerPgpass(s); handOverRestoredOwners(s); },
  files: { 'orders-restored.yaml': TARGET_BLANK, 'restorejob-orders.yaml': RESTORE_BLANK, 'credential-request.json': CREDENTIAL_REQUEST },
  sample: {
    command: 'kubectl get restorejobs.backups.cozystack.io -n tenant-academy',
    output: 'NAME                 PHASE\norders-to-restored   Succeeded',
  },
  parts: [
    {
      id: 'time',
      title: bi('Ещё одна строка и время', 'One more row and the time'),
      minutes: '0–6',
      body: [
        bi(
          'Вы работаете как `erin@example.org`, администратор тенанта academy. У базы `orders` есть резервная копия `orders-adhoc` с пятью заказами, её показывает `kubectl get backups.backups.cozystack.io -n tenant-academy`. Подключитесь к базе: `psql -h postgres-orders-rw.tenant-academy app` и добавьте заказ, которого в резервной копии нет: `INSERT INTO orders (item) VALUES (\'after-backup\');`. Выйдите из psql командой `\\q` и выполните `date -u +%Y-%m-%dT%H:%M:%SZ`. Скопируйте напечатанное время, потому что на этот момент вы будете восстанавливать базу. Команда берёт время с часов того компьютера, на котором её набрали, а платформа сравнивает его со временем записей в журнале базы, поэтому на работе так засекают время только на машине с синхронизированными часами.',
          'You work as `erin@example.org`, the administrator of the academy tenant. The `orders` database has the backup `orders-adhoc` with five orders; `kubectl get backups.backups.cozystack.io -n tenant-academy` shows it. Connect to the database with `psql -h postgres-orders-rw.tenant-academy app` and add an order that the backup does not have: `INSERT INTO orders (item) VALUES (\'after-backup\');`. Leave psql with `\\q` and run `date -u +%Y-%m-%dT%H:%M:%SZ`. Copy the printed time: you will restore the database to this moment. The command takes the time from the clock of the computer where you typed it, while the platform compares it with the time of the records in the database log, so at work you note the time this way only on a machine whose clock is synchronized.',
        ),
        OWNER_PASSWORD,
      ],
      goals: [
        {
          id: 'time-noted',
          text: bi('Добавлена строка after-backup, и записано время после неё', 'The `after-backup` row is added, and the time after it is noted'),
          hint: bi('Добавьте строку командой `INSERT INTO orders (item) VALUES (\'after-backup\');` в psql, выйдите и наберите `date -u +%Y-%m-%dT%H:%M:%SZ`. Время можно и сохранить в переменную, например `export T=$(date -u +%Y-%m-%dT%H:%M:%SZ)`. Засчитывается время, записанное после новой строки и до удаления строк в следующей части.', 'Add the row with `INSERT INTO orders (item) VALUES (\'after-backup\');` in psql, leave it and type `date -u +%Y-%m-%dT%H:%M:%SZ`. You may also keep the time in a variable, such as `export T=$(date -u +%Y-%m-%dT%H:%M:%SZ)`. A time noted after the new row and before the rows are deleted in the next part counts.'),
          check: timeNoted,
        },
      ],
    },
    {
      id: 'mistake',
      title: bi('Ошибка сервиса', 'The service’s mistake'),
      minutes: '6–9',
      body: [
        bi(
          'Ошибка в новой версии сервиса удалила все заказы, кроме сегодняшнего. Повторите её: подключитесь к `orders` снова и выполните `DELETE FROM orders WHERE item <> \'after-backup\';`. Запрос `SELECT * FROM orders;` покажет одну строку.',
          'The bug in the new version of the service deleted every order except today’s. Repeat it: connect to `orders` again and run `DELETE FROM orders WHERE item <> \'after-backup\';`. The query `SELECT * FROM orders;` shows one row.',
        ),
      ],
      goals: [
        {
          id: 'rows-deleted',
          text: bi('В рабочей базе осталась одна строка', 'One row is left in the working database'),
          hint: bi('В psql базы `orders` наберите `DELETE FROM orders WHERE item <> \'after-backup\';`. Строка `after-backup` должна быть одна: если вы добавили её дважды, `SELECT * FROM orders;` покажет две строки, и одну из них нужно удалить, например `DELETE FROM orders WHERE id = (SELECT max(id) FROM orders);`.', 'In the psql of the `orders` database type `DELETE FROM orders WHERE item <> \'after-backup\';`. There must be one `after-backup` row: if you added it twice, `SELECT * FROM orders;` shows two rows, and one of them has to go, for example with `DELETE FROM orders WHERE id = (SELECT max(id) FROM orders);`.'),
          check: (f) => f.done.has('time-noted') && rows(f.c, 'orders') === 1,
        },
      ],
    },
    {
      id: 'target',
      title: bi('База для восстановления', 'A database to restore into'),
      minutes: '9–14',
      body: [
        bi(
          'Резервную копию восстанавливают в отдельную базу, чтобы рабочая база и новые заказы в ней остались нетронутыми, пока команда не сравнит данные. Откройте заготовку командой `nano orders-restored.yaml`, впишите имя `orders-restored` и тот же размер тома, что у `orders` (его покажет `kubectl get postgreses.apps.cozystack.io -n tenant-academy orders -o jsonpath=\'{.spec.size}\'`), примените файл и дождитесь, пока приложение станет Ready.',
          'A backup is restored into a separate database, so that the working database and the new orders in it stay untouched until the team has compared the data. Open the draft with `nano orders-restored.yaml`, fill in the name `orders-restored` and the same volume size as `orders` has (`kubectl get postgreses.apps.cozystack.io -n tenant-academy orders -o jsonpath=\'{.spec.size}\'` shows it), apply the file and wait until the application is Ready.',
        ),
      ],
      goals: [
        {
          id: 'target-ready',
          text: bi('Postgres orders-restored того же размера, что orders, готов', 'Postgres `orders-restored` of the same size as `orders` is ready'),
          hint: bi('Впишите в `orders-restored.yaml` имя и размер, наберите `kubectl apply -f orders-restored.yaml`, затем `kubectl get postgreses.apps.cozystack.io -n tenant-academy orders-restored -w`. Если размер вышел больше, чем у `orders`, исправить его правкой нельзя, потому что том не уменьшается. Удалите базу командой `kubectl delete postgreses.apps.cozystack.io -n tenant-academy orders-restored`, дождитесь, пока она пропадёт из списка приложений, и примените исправленный файл снова.', 'Fill in the name and size in `orders-restored.yaml`, type `kubectl apply -f orders-restored.yaml`, then `kubectl get postgreses.apps.cozystack.io -n tenant-academy orders-restored -w`. If the size came out larger than that of `orders`, an edit cannot fix it, because a volume does not shrink. Delete the database with `kubectl delete postgreses.apps.cozystack.io -n tenant-academy orders-restored`, wait until it is gone from the list of applications, and apply the fixed file again.'),
          check: (f) => {
            const t = app(f.c, 'Postgres', 'orders-restored');
            return !!t && t.spec.size === app(f.c, 'Postgres', 'orders')?.spec.size && isTrue(t);
          },
        },
      ],
    },
    {
      id: 'restore',
      title: bi('Восстановление на записанное время', 'Restoring to the noted time'),
      minutes: '14–24',
      body: [
        bi(
          'Откройте заготовку командой `nano restorejob-orders.yaml` и впишите резервную копию `orders-adhoc`, базу `orders-restored` и записанное время в кавычках, например `"2026-12-17T09:41:05Z"`. Время должно лежать между копией и удалением строк: тогда в восстановленной базе будут пять заказов из копии и строка `after-backup`, а удаления не будет. Примените файл командой `kubectl apply -f restorejob-orders.yaml`.',
          'Open the draft with `nano restorejob-orders.yaml` and fill in the backup `orders-adhoc`, the `orders-restored` database and the noted time in quotes, for example `"2026-12-17T09:41:05Z"`. The time must lie between the backup and the deletion: then the restored database has the five orders from the backup and the `after-backup` row, and no deletion. Apply the file with `kubectl apply -f restorejob-orders.yaml`.',
        ),
        bi(
          'Следите за фазой командой `kubectl get restorejobs.backups.cozystack.io -n tenant-academy -w`. Пока задание в фазе Running, стратегия CNPG заменяет кластер базы `orders-restored` новым, собранным из базовой копии и архива журнала, который проигрывается до записанного времени. Журнал попадает в бакет сегментами, и CloudNativePG отправляет сегмент не позже чем через пять минут после изменения. Если записанное время позже последнего сегмента в бакете, задание останется в фазе Running, и причины в его статусе пока не будет. Когда нужный сегмент дойдёт до бакета, восстановление продолжится само, а если не дойдёт за 30 минут, задание завершится фазой Failed, и только тогда условие RecoveryConverged назовёт причину RecoveryTargetUnreachable. Базу `orders-restored` задание к этому времени уже очистит, и после такой ошибки её удаляют и восстанавливают заново. Срок ожидания сокращает поле `restoreTimeoutSeconds` в разделе `options`.',
          'Watch the phase with `kubectl get restorejobs.backups.cozystack.io -n tenant-academy -w`. While the job is Running, the CNPG strategy replaces the cluster of the `orders-restored` database with a new one built from the base backup and the WAL archive, replayed up to the noted time. The log reaches the bucket in segments, and CloudNativePG ships a segment at the latest five minutes after a change. If the noted time is later than the last segment in the bucket, the job stays in the phase Running, and its status gives no reason yet. Once the segment reaches the bucket the restore goes on by itself, and if it does not arrive within 30 minutes, the job ends with the phase Failed, and only then does the RecoveryConverged condition name the reason RecoveryTargetUnreachable. By then the job has already wiped `orders-restored`, so after such an error the database is deleted and restored anew. The `restoreTimeoutSeconds` field in the `options` section shortens the wait.',
        ),
      ],
      goals: [
        {
          id: 'restore-created',
          text: bi('RestoreJob восстанавливает orders-adhoc в orders-restored на записанное время', 'A RestoreJob restores `orders-adhoc` into `orders-restored` to the noted time'),
          hint: bi('Впишите в `restorejob-orders.yaml` резервную копию `orders-adhoc`, цель `orders-restored` и время из `date -u` и наберите `kubectl apply -f restorejob-orders.yaml`. Цель `orders` не годится, потому что восстановление перезаписало бы рабочую базу. Цель засчитывается, только если момент восстановления раньше удаления строк.', 'Put the backup `orders-adhoc`, the target `orders-restored` and the time from `date -u` into `restorejob-orders.yaml` and type `kubectl apply -f restorejob-orders.yaml`. The target `orders` does not fit: the restore would overwrite the working database. The goal counts only if the recovery target time is earlier than the deletion of the rows.'),
          check: (f) => !!timedBeforeMistake(f),
        },
        {
          id: 'restore-succeeded',
          text: bi('Восстановление завершилось фазой Succeeded', 'The restore finished with the phase Succeeded'),
          hint: bi('Наберите `kubectl get restorejobs.backups.cozystack.io -n tenant-academy -w` и дождитесь фазы Succeeded.', 'Type `kubectl get restorejobs.backups.cozystack.io -n tenant-academy -w` and wait for the phase Succeeded.'),
          check: (f) => timedBeforeMistake(f)?.phase === 'Succeeded',
        },
      ],
    },
    {
      id: 'check',
      title: bi('Строки на месте', 'The rows are back'),
      minutes: '24–28',
      body: [
        bi(
          'Пароль исходной базы к восстановленной не подходит. CloudNativePG создал базу `orders-restored` заново и вместе с ней заново создал секрет `postgres-orders-restored-app`, поэтому у владельца `app` теперь другой пароль. Как только восстановление завершилось, платформенная команда добавила этот пароль в `~/.pgpass` отдельной строкой для адреса `postgres-orders-restored-rw.tenant-academy`, и psql возьмёт его сам. Подключитесь к восстановленной базе: `psql -h postgres-orders-restored-rw.tenant-academy app` и выведите все заказы запросом `SELECT * FROM orders;`. Найдите пять заказов из резервной копии и строку `after-backup`, которую копия не содержала: её восстановил архив журнала.',
          'The password of the source database does not open the restored one. CloudNativePG created `orders-restored` anew and with it created the Secret `postgres-orders-restored-app` anew, so the owner `app` now has a different password. As soon as the restore finished, the platform team added this password to `~/.pgpass` as a separate line for the address `postgres-orders-restored-rw.tenant-academy`, and psql takes it from there. Connect to the restored database with `psql -h postgres-orders-restored-rw.tenant-academy app` and print every order with `SELECT * FROM orders;`. Find the five orders from the backup and the `after-backup` row, which the backup did not hold: the WAL archive restored it.',
        ),
        bi(
          `Сервис заказов подключается не владельцем \`app\`, а пользователем \`web\`, и для восстановленной базы ему нужен новый пароль. Задание восстановления записало в базу \`orders-restored\` пользователей и базы из резервной копии, и у неё появились свои объекты Credential: команда \`kubectl get credentials.core.cozystack.io -n tenant-academy\` покажет у \`postgres-orders-restored.web\` состояние NotIssued. Условие Ready задания, которое покажет \`kubectl get restorejobs.backups.cozystack.io -n tenant-academy orders-to-restored -o yaml\`, называет причину \`RestoreCompletedCredentialsPending\`: пароли восстановленным пользователям ещё не выданы. Пароль, который \`web\` получил для \`orders\`, к восстановленной базе не подходит. Выдайте пароль пользователю \`web\` восстановленной базы через Credentials API, как в модуле 3: \`${MINT_RESTORED}\`, и подключитесь с ним: \`psql -h postgres-orders-restored-rw.tenant-academy -U web orders\`. Восстановление копирует кластер базы целиком, поэтому команда \`\\l\` в этом сеансе покажет и базу \`orders\`, в которой \`web\` администратор, и базу \`app\` владельца. Заказы этой лабораторной лежат в базе \`app\`, а не в \`orders\`. На чистой платформе команда \`\\dt\` в базе \`orders\` не найдёт таблиц, а если вы проходите курс по порядку, покажет только таблицы, которые \`web\` создал там в прошлых лабораторных. Пользователь \`web\` проверяет здесь, что сервис снова может войти в восстановленную базу со своими правами, а строки вы уже проверили от имени владельца.`,
          `The order service does not connect as the owner \`app\` but as the user \`web\`, and for the restored database it needs a new password. The restore job wrote the users and databases of the backup into \`orders-restored\`, and the database got Credential objects of its own: \`kubectl get credentials.core.cozystack.io -n tenant-academy\` shows \`postgres-orders-restored.web\` as NotIssued. The job’s Ready condition, which \`kubectl get restorejobs.backups.cozystack.io -n tenant-academy orders-to-restored -o yaml\` shows, names the reason \`RestoreCompletedCredentialsPending\`: the restored users have no passwords yet. The password \`web\` got for \`orders\` does not fit the restored database. Mint a password for \`web\` of the restored database through the Credentials API, as in module 3: \`${MINT_RESTORED}\`, and connect with it: \`psql -h postgres-orders-restored-rw.tenant-academy -U web orders\`. A restore copies the whole database cluster, so \`\\l\` in this session lists both the \`orders\` database, where \`web\` is an administrator, and the owner’s \`app\` database. The orders of this lab live in the \`app\` database, not in \`orders\`. On a fresh platform \`\\dt\` in \`orders\` finds no tables, and if you take the course in order, it lists only the tables that \`web\` created there in earlier labs. Here the user \`web\` checks that the service can sign in to the restored database again with its own permissions; you have already checked the rows as the owner.`,
        ),
      ],
      goals: [
        {
          id: 'rows-back',
          text: bi('В orders-restored есть строки из резервной копии и строка after-backup', '`orders-restored` holds the rows from the backup and the `after-backup` row'),
          hint: bi('Наберите `psql -h postgres-orders-restored-rw.tenant-academy app`, затем `SELECT * FROM orders;`.', 'Type `psql -h postgres-orders-restored-rw.tenant-academy app`, then `SELECT * FROM orders;`.'),
          check: (f) => (rows(f.c, 'orders-restored') ?? 0) >= 6 && selected(f.c, 'orders-restored', true),
        },
        {
          id: 'restored-web',
          text: bi('Пользователь web получил пароль восстановленной базы и вошёл в неё', 'The user `web` got a password for the restored database and signed in to it'),
          hint: bi(`Наберите \`${MINT_RESTORED}\`, скопируйте пароль из ответа и подключитесь командой \`psql -h postgres-orders-restored-rw.tenant-academy -U web orders\`.`, `Type \`${MINT_RESTORED}\`, copy the password from the response and connect with \`psql -h postgres-orders-restored-rw.tenant-academy -U web orders\`.`),
          check: (f) => { const w = restoredWeb(f.c); return w?.state === 'Minted' && w.connections.some((x) => x.result === 'ok'); },
        },
      ],
    },
    {
      id: 'latest',
      title: bi('Восстановление на последний момент', 'A restore to the latest moment'),
      minutes: '28–35',
      body: [
        bi(
          'Сами, без подсказки команды, восстановите ту же резервную копию ещё раз, в новую базу `orders-latest` и без момента восстановления. Пароль владельца `app` новой базы платформенная команда тоже добавит в `~/.pgpass`, когда восстановление завершится. Сравните строки `orders-latest` со строками `orders-restored` и объясните себе разницу. Когда закончите, удалите `orders-restored` и `orders-latest`, чтобы они не занимали квоту тенанта.',
          'On your own, with no command given, restore the same backup once more, into a new database `orders-latest` and without a recovery target time. The platform team adds the password of the new database’s owner `app` to `~/.pgpass` too once the restore finishes. Compare the rows of `orders-latest` with those of `orders-restored` and work out the difference. When you are done, delete `orders-restored` and `orders-latest` so that they do not take up the tenant’s quota.',
        ),
      ],
      goals: [
        {
          id: 'latest-restored',
          text: bi('orders-latest восстановлена без времени, и её строки выведены', '`orders-latest` is restored without a time, and its rows are printed'),
          hint: bi('Нужны те же два объекта, что для `orders-restored`: пустая база и задание восстановления, только без раздела `options`. Без времени архив журнала проигрывается до конца, вместе с ошибкой сервиса.', 'You need the same two objects as for `orders-restored`: an empty database and a restore job, only without the `options` section. Without a time the WAL archive is replayed to its end, the service’s mistake included.'),
          check: (f) => restoreJob(f.c, 'orders-latest', false)?.phase === 'Succeeded' && rows(f.c, 'orders-latest') === 1 && selected(f.c, 'orders-latest', true, /\(1 row\)/),
        },
        {
          // The cleanup is a goal of its own: the platform is saved when the last
          // goal is reached, and a deletion after that save was lost when the
          // learner closed the browser (personas C1, 17.12.2026).
          id: 'cleaned-up',
          text: bi('Проверочные базы orders-restored и orders-latest удалены', 'The check databases `orders-restored` and `orders-latest` are deleted'),
          hint: bi('Базы удаляются так же, как любое приложение тенанта: командой удаления с видом приложения `postgreses.apps.cozystack.io` и именами обеих баз.', 'The databases are deleted like any application of the tenant: with a delete command naming the application kind `postgreses.apps.cozystack.io` and both databases.'),
          answer: bi('Наберите `kubectl delete postgreses.apps.cozystack.io -n tenant-academy orders-restored orders-latest`.', 'Type `kubectl delete postgreses.apps.cozystack.io -n tenant-academy orders-restored orders-latest`.'),
          check: (f) => f.done.has('latest-restored') && ['orders-restored', 'orders-latest'].every((n) => { const a = app(f.c, 'Postgres', n); return !a || a.deleting; }),
        },
      ],
    },
  ],
};
