// Lab c2.backup-policy «Политика копирования для клиента» (module 6, lesson
// cozystack-platform-operator.lab-backup-policy; C2-DESIGN «Модуль 6»).
// Nordline has the Postgres shop, the Redis cache and the machine legacy and
// no backups. As the super-admin of Nordline the learner creates a Plan on
// cozy-default for each application with the schedule 02:00 UTC+3 written in
// UTC ("0 23 * * *"), gets the first backup of each through (BackupJob
// Succeeded), and names what Velero saves for the machine and what the Redis
// strategy saves.
// - cozy-default maps Postgres → CNPG/cozy-default-cnpg, Redis →
//   Redis/cozy-default-redis, VMInstance → Velero/cozy-default-velero-vminstance
//   (golden stand-c2-2026-12-24/03).
// - A Plan's cron is read in UTC (workshop-2026-12-23/14-plan-utc.txt;
//   internal/backupcontroller/plan_controller.go uses robfig/cron in UTC), and a
//   CRON_TZ= zone other than UTC never fires: the image has no time zone database
//   (stand-c2-2026-12-30/09).
// - backupClassName: default → Ready=False BackupClassNotFound, no phase, and
//   the field is immutable (workshop-labs-2026-12-24/01-backupjob-wrong-class.txt).
// - The Redis strategy dumps an RDB snapshot with a one-shot Job
//   (redisstrategy_controller.go of v1.8.0; no golden: the live run of a Redis
//   backup is listed as missing in C2-DESIGN).

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab, CozyStepFacts } from '../../../../engine/cozystack-kw/lab-types';
import { ROOT_SEAWEEDFS, SYSTEM_BUCKET } from '../../c1/labs/backup-orders';
import { answered, choice } from '../../c1/labs/common';
import { POSTGRES_SHOP, REDIS_CACHE, ROOM_FOR_NORDLINE, VMDISK_LEGACY, VM_LEGACY, backupJob } from './nordline-apps';
import { NORDLINE, TREE_FULL, clearLeftovers, noticeCleared, untilAppReady } from './vellum';

/** The applications this lab backs up (kind, name). */
const OWN: [string, string][] = [['Postgres', 'shop'], ['Redis', 'cache'], ['VMDisk', 'legacy'], ['VMInstance', 'legacy']];

const ID = 'c2.backup-policy';
const APPS = [['Postgres', 'shop'], ['Redis', 'cache'], ['VMInstance', 'legacy']] as const;

const PLAN = `apiVersion: backups.cozystack.io/v1alpha1
kind: Plan
metadata:
  name: shop-nightly
  namespace: ${NORDLINE}
spec:
  applicationRef:
    apiGroup: apps.cozystack.io
    kind: Postgres
    name: shop
  backupClassName: cozy-default
  schedule:
    type: cron
    cron: ""        # 02:00 UTC+3, written in UTC
`;

/**
 * The UTC hour and minute a daily cron fires at, or undefined for another shape. The plan controller parses the
 * schedule with cron.ParseStandard (internal/backupcontroller/plan_controller.go:49, v1.8.0); robfig/cron v3 takes a
 * `CRON_TZ=<zone>` or `TZ=<zone>` prefix there, but the controller's image has no time zone database, so only UTC
 * loads: a Plan with any other zone never fires and gets no status and no event, and only the controller's log says
 * «unknown time zone» (stand-c2-2026-12-30/09-redis-backup-plan-tls.txt). Such a plan does not count.
 */
export const daily = (cron: string) => {
  let rest = cron.trim();
  const tz = /^(?:CRON_TZ|TZ)=(\S*)\s+(.*)$/.exec(rest);
  if (tz) {
    if (tz[1] !== '' && tz[1] !== 'UTC') return undefined;
    rest = tz[2];
  }
  const f = rest.split(/\s+/);
  if (f.length !== 5 || f.slice(2).some((x) => x !== '*') || !/^\d+$/.test(f[0]) || !/^\d+$/.test(f[1])) return undefined;
  return { minute: Number(f[0]), hour: Number(f[1]) };
};
/** The zone of a `CRON_TZ=`/`TZ=` prefix other than UTC, which the backup controller of v1.8.0 cannot load. */
export const unknownZone = (cron: string) => {
  const tz = /^(?:CRON_TZ|TZ)=(\S*)\s/.exec(cron.trim())?.[1];
  return tz && tz !== 'UTC' ? tz : undefined;
};
const planFor = (c: CozyFacts, kind: string, app: string) => (c.plans ?? []).filter((p) => p.namespace === NORDLINE && p.kind === kind && p.app === app);
const goodPlan = (c: CozyFacts, kind: string, app: string) => planFor(c, kind, app).some((p) => { const d = daily(p.cron); return p.backupClassName === 'cozy-default' && p.scheduleType === 'cron' && d?.hour === 23 && d.minute === 0; });
const firstBackup = (c: CozyFacts, kind: string, app: string) => (c.backupJobs ?? []).some((j) => j.namespace === NORDLINE && j.kind === kind && j.app === app && j.backupClassName === 'cozy-default' && j.phase === 'Succeeded');

const planWhy = (f: CozyStepFacts) => {
  for (const [kind, app] of APPS) for (const p of planFor(f.c, kind, app)) {
    if (p.backupClassName !== 'cozy-default') return bi(`План \`${p.name}\` ссылается на класс \`${p.backupClassName}\`, а такого класса в платформе нет. Класс, который ставит платформа, называется \`cozy-default\`.`, `The plan \`${p.name}\` refers to the class \`${p.backupClassName}\`, and the platform has no such class. The class the platform ships is called \`cozy-default\`.`);
    const zone = unknownZone(p.cron);
    if (zone) return bi(`План \`${p.name}\` не сработает никогда: в образе контроллера копий нет базы часовых поясов, и пояс \`${zone}\` для него неизвестен. Статуса и событий у такого плана нет, а журнал контроллера пишет «unknown time zone ${zone}». Запишите расписание по UTC, переведя в него время клиента.`, `The plan \`${p.name}\` will never fire: the backup controller’s image has no time zone database, and the zone \`${zone}\` is unknown to it. Such a plan gets no status and no events, and the controller’s log says “unknown time zone ${zone}”. Write the schedule in UTC, converting the customer’s time into it.`);
    const d = daily(p.cron);
    if (d && !(d.hour === 23 && d.minute === 0)) {
      const local = `${String((d.hour + 3) % 24).padStart(2, '0')}:${String(d.minute).padStart(2, '0')}`;
      return bi(`Расписание плана \`${p.name}\` контроллер читает по UTC, и следующая копия пойдёт в ${local} по времени клиента, а не в 02:00. Переведите 02:00 UTC+3 в UTC.`, `The controller reads the schedule of the plan \`${p.name}\` in UTC, and the next backup will start at ${local} customer time, not at 02:00. Convert 02:00 UTC+3 to UTC.`);
    }
  }
  return undefined;
};
const jobWhy = (f: CozyStepFacts) => {
  const wrong = (f.c.backupJobs ?? []).find((j) => j.namespace === NORDLINE && j.reason === 'BackupClassNotFound');
  if (wrong) return bi(`BackupJob \`${wrong.name}\` остаётся с условием \`BackupClassNotFound\`: класса \`${wrong.backupClassName}\` нет. Поле \`backupClassName\` поменять нельзя: API ответит «backupClassName is immutable», поэтому заказ удаляют и создают заново с классом \`cozy-default\`.`, `The BackupJob \`${wrong.name}\` sits with the condition \`BackupClassNotFound\`: there is no class \`${wrong.backupClassName}\`. The field \`backupClassName\` cannot be changed: the API answers “backupClassName is immutable”, so the order is deleted and created again with the class \`cozy-default\`.`);
  return undefined;
};

const VELERO_SAVES = choice(`${ID}/velero`, bi('Что Velero сохраняет для машины `legacy`?', 'What does Velero save for the machine `legacy`?'), [
  { text: bi('Объекты машины (VirtualMachine, DataVolume, заявки на тома, HelmRelease) вместе с данными её дисков', 'The machine’s objects (VirtualMachine, DataVolume, volume claims, HelmRelease) together with its disks’ data'), right: true, why: bi('Стратегия `cozy-default-velero-vminstance` перечисляет ресурсы машины и включает `snapshotMoveData`, поэтому данные дисков уходят в хранилище копий вместе с объектами.', 'The strategy `cozy-default-velero-vminstance` lists the machine’s resources and turns on `snapshotMoveData`, so the disks’ data goes to the backup storage with the objects.') },
  { text: bi('Только описание машины, без данных дисков', 'Only the machine’s description, without its disks’ data'), right: false, why: bi('У стратегии включены `snapshotVolumes` и `snapshotMoveData`, поэтому данные дисков тоже попадают в копию.', 'The strategy turns on `snapshotVolumes` and `snapshotMoveData`, so the disks’ data goes into the backup too.') },
  { text: bi('Образ CirrOS, из которого машину создали', 'The CirrOS image the machine was created from'), right: false, why: bi('Образ служит лишь источником диска, а Velero сохраняет сам диск машины в его нынешнем состоянии.', 'The image is only the disk’s source, and Velero saves the machine’s disk itself as it is now.') },
]);
const REDIS_SAVES = choice(`${ID}/redis`, bi('Что сохраняет стратегия Redis?', 'What does the Redis strategy save?'), [
  { text: bi('Снимок RDB основного узла, выгруженный в хранилище копий', 'An RDB snapshot of the master, uploaded to the backup storage'), right: true, why: bi('Задание `<имя BackupJob>-backup` снимает дамп командой `redis-cli --rdb` и выгружает его под ключом `<пространство имён>/<приложение>/<BackupJob>.rdb`, который записан в объекте Backup.', 'The job `<BackupJob name>-backup` takes the dump with `redis-cli --rdb` and uploads it under the key `<namespace>/<application>/<BackupJob>.rdb`, which the Backup object records.') },
  { text: bi('Снимки томов всех узлов Redis', 'Snapshots of the volumes of all Redis nodes'), right: false, why: bi('Стратегия Redis тома не снимает: она запускает разовое задание, которое забирает дамп у основного узла.', 'The Redis strategy takes no volume snapshots; it runs a one-shot job that takes the dump from the master.') },
  { text: bi('Журнал AOF с начала работы', 'The AOF log since the start'), right: false, why: bi('Копия состоит из одного снимка RDB, снятого в момент задания.', 'A backup is one RDB snapshot taken at the time of the job.') },
]);

export const backupPolicy: CozyLab = {
  id: ID,
  title: bi('Политика копирования для клиента', 'A backup policy for a customer'),
  intro: bi(
    'От имени суперадминистратора Nordline вы ставите базу `shop`, Redis `cache` и машину `legacy` на ночное копирование в 02:00 по времени клиента, проверяете первую копию каждого приложения и разбираете, что сохраняет каждая стратегия.',
    'As Nordline’s super-admin you put the database `shop`, the Redis `cache` and the machine `legacy` on nightly backups at 02:00 customer time, check the first backup of each application and work out what each strategy saves.',
  ),
  identity: 'nordline-super-admin',
  panel: 'terminal',
  preparePatches: ROOT_SEAWEEDFS,
  // The room for Nordline comes before nordline-dev, which takes its share from Nordline's quota (r05 ПРА-1/1).
  prepare: [...SYSTEM_BUCKET, ...TREE_FULL.slice(0, -1), ROOM_FOR_NORDLINE, ...TREE_FULL.slice(-1), POSTGRES_SHOP, REDIS_CACHE, VMDISK_LEGACY, VM_LEGACY],
  async setup(s) {
    // Other labs' applications in Nordline (the machine of module 5, the cluster of module 9) would take the room the
    // three applications and their backup jobs need on the course platform (review round 30.12.2026, ПРА-1/1, Н-3).
    noticeCleared(s, await clearLeftovers(s, NORDLINE, (kind, o) => OWN.some(([k, name]) => k === kind && o.metadata.name === name)));
    await untilAppReady(s, 'postgreses', 'shop', NORDLINE, 600_000);
    await untilAppReady(s, 'redises', 'cache', NORDLINE, 600_000);
    await untilAppReady(s, 'vminstances', 'legacy', NORDLINE, 600_000);
  },
  files: { 'plan.yaml': PLAN, 'backup.yaml': backupJob('shop-first', NORDLINE, 'Postgres', 'shop') },
  sample: {
    command: "kubectl get backupclass cozy-default -o jsonpath='{range .spec.strategies[*]}{.application.kind}{\"  ->  \"}{.strategyRef.kind}/{.strategyRef.name}{\"\\n\"}{end}'",
    output: 'Postgres  ->  CNPG/cozy-default-cnpg\nMariaDB  ->  MariaDB/cozy-default-mariadb\nEtcd  ->  Etcd/cozy-default-etcd\nClickHouse  ->  Altinity/cozy-default-altinity\nMongoDB  ->  MongoDB/cozy-default-mongodb\nRabbitMQ  ->  Rabbitmq/cozy-default-rabbitmq\nRedis  ->  Redis/cozy-default-redis\nValkey  ->  Redis/cozy-default-redis\nKubernetes  ->  Kubernetes/cozy-default-kubernetes\nKafka  ->  Kafka/cozy-default-kafka\nVMInstance  ->  Velero/cozy-default-velero-vminstance\nVMDisk  ->  Velero/cozy-default-velero-vmdisk',
  },
  parts: [
    {
      id: 'plans',
      title: bi('Три плана', 'Three plans'),
      // 35 minutes of work in the 45 of the lesson: the other 10 are the preparation (r05 ПРА-12/1).
      minutes: '0–15',
      body: [
        bi(
          'Вы работаете суперадминистратором Nordline. Класс копирования `cozy-default` — объект уровня кластера: прочесть его может любой вошедший пользователь, а менять — только администратор кластера. Какой стратегией класс копирует каждый вид приложений, покажет `kubectl get backupclass cozy-default -o yaml`. Клиент просит копировать всё каждую ночь в 02:00 по своему времени, а его пояс UTC+3. Заготовка плана для базы лежит в `plan.yaml`: впишите расписание по UTC, примените её и сделайте такие же планы для Redis `cache` и машины `legacy`.',
          'You work as Nordline’s super-admin. The backup class `cozy-default` is a cluster-level object: any signed-in user can read it, and only the cluster administrator can change it. `kubectl get backupclass cozy-default -o yaml` shows which strategy the class uses for each kind of application. The customer asks to back up everything every night at 02:00 local time, and its time zone is UTC+3. The draft plan for the database is in `plan.yaml`: type the schedule in UTC, apply it and make the same plans for the Redis `cache` and the machine `legacy`.',
        ),
      ],
      goals: [
        {
          id: 'plans',
          text: bi('У `shop`, `cache` и `legacy` есть план с классом `cozy-default` на 02:00 по времени клиента', '`shop`, `cache` and `legacy` each have a plan with `cozy-default` at 02:00 customer time'),
          // The hint gives the method, the value only comes on a second request (r05 ПРА-13/1).
          hint: bi('Контроллер читает расписание по UTC. Вычтите из 02:00 сдвиг пояса клиента и помните, что время может уйти на предыдущие сутки. В плане для Redis укажите `kind: Redis`, для машины — `kind: VMInstance`.', 'The controller reads the schedule in UTC. Subtract the customer’s zone offset from 02:00 and keep in mind that the time can fall on the day before. In the plan for Redis put `kind: Redis`, for the machine `kind: VMInstance`.'),
          // A CRON_TZ= prefix other than UTC never fires on v1.8.0: the controller's image has no time zone database
          // (stand-c2-2026-12-30/09; state/backups.ts cronZone).
          answer: bi('02:00 UTC+3 — это 23:00 UTC предыдущих суток: `cron: "0 23 * * *"`. Пояс клиента в расписании указывать нельзя: в образе контроллера копий нет базы часовых поясов, и план с `CRON_TZ=Etc/GMT-3` не сработает ни разу.', '02:00 UTC+3 is 23:00 UTC of the day before: `cron: "0 23 * * *"`. The customer’s zone cannot go into the schedule: the backup controller’s image has no time zone database, and a plan with `CRON_TZ=Etc/GMT-3` never fires.'),
          why: planWhy,
          check: (f) => APPS.every(([kind, app]) => goodPlan(f.c, kind, app)),
        },
      ],
    },
    {
      id: 'first',
      title: bi('Первая копия каждого приложения', 'The first backup of each application'),
      minutes: '15–30',
      body: [
        bi(
          'План сработает только ночью, а политику проверяют сразу. Закажите первую копию каждого приложения разовым BackupJob: заготовка для базы лежит в `backup.yaml`. Сделайте такие же для `cache` и `legacy` и дождитесь, пока все три перейдут в `Succeeded`: `kubectl get backupjobs -n tenant-vellum-nordline`. Посмотрите и на объекты Backup, которые они оставили: `kubectl get backups -n tenant-vellum-nordline -o yaml`.',
          'The plan fires only at night, but a policy has to be checked now. Order the first backup of each application with a one-off BackupJob: the draft for the database is in `backup.yaml`. Make the same for `cache` and `legacy` and wait until all three reach `Succeeded`: `kubectl get backupjobs -n tenant-vellum-nordline`. Look at the Backup objects they left too: `kubectl get backups -n tenant-vellum-nordline -o yaml`.',
        ),
      ],
      goals: [
        {
          id: 'first',
          text: bi('Первая копия `shop`, `cache` и `legacy` прошла', 'The first backup of `shop`, `cache` and `legacy` has succeeded'),
          hint: bi('Для каждого приложения нужен BackupJob с `backupClassName: cozy-default` в фазе `Succeeded`.', 'Each application needs a BackupJob with `backupClassName: cozy-default` in the `Succeeded` phase.'),
          why: jobWhy,
          check: (f) => APPS.every(([kind, app]) => firstBackup(f.c, kind, app)),
        },
      ],
    },
    {
      id: 'what',
      title: bi('Что сохранила каждая стратегия', 'What each strategy saved'),
      minutes: '30–35',
      body: [
        bi(
          'Сравните объекты Backup машины и Redis: у машины в `driverMetadata` записано имя копии Velero, у Redis — ключ объекта в хранилище, записанный под именем `redis.strategy.backups.cozystack.io/object`, а полный адрес этого объекта показывает `status.artifact.uri`. Ответьте на два вопроса.',
          'Compare the Backup objects of the machine and of Redis: the machine’s `driverMetadata` records the name of the Velero backup, Redis’s records the object key in the storage under `redis.strategy.backups.cozystack.io/object`, while `status.artifact.uri` shows the full address of that object. Answer two questions.',
        ),
        VELERO_SAVES,
        REDIS_SAVES,
      ],
      goals: [
        {
          id: 'named',
          text: bi('Названо, что сохраняет Velero для машины и стратегия Redis', 'You named what Velero saves for the machine and what the Redis strategy saves'),
          hint: bi('Ответьте на оба вопроса этого шага.', 'Answer both questions of this step.'),
          check: () => answered(`${ID}/velero`) && answered(`${ID}/redis`),
        },
      ],
    },
  ],
};
