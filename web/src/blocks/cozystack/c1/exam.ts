// The exam of the course «Cozystack для команд приложений»: tasks judged on
// the facts of the in-tab platform (Exam.inTab, widget cozystack.lab with the
// lab c1.exam in mode 'exam', which always boots a fresh platform), the module
// quiz bank and explain items (design: cozystack/C1-DESIGN.ru.md, «Итоговый
// проект и экзамен»). The frame follows C0's exam (c0/exam.ts).
//
// Weights of one variant (100), by the areas of the design:
//   application lifecycle 20 — a Postgres ordered, then grown and given a
//     reader without being recreated (16, required) + 2 quiz items of 2;
//   tenant cluster 20 — a cluster with a node group and a Deployment in it
//     (16, required) + 2 quiz items;
//   databases and queues 15 — Redis with a key written by a client (5) and,
//     beyond the lessons, a Kafka topic with a retention period found with
//     `kubectl explain` (10);
//   machines 15 — a disk and a machine that runs (13) + 1 quiz item;
//   publishing 10 — a database opened outside and reached at its address
//     (8) + 1 quiz item;
//   buckets and backups 10 — a backup of a database in the platform bucket
//     (8, required) + 1 quiz item;
//   observability and troubleshooting 10 — BackendsWaiting fired behind a held lock,
//     or a revoked password found in the console logs (8) + 1 quiz item.
// Every real task has a pool of alternatives with other names, and a retake
// (after 24 hours) gets another variant of names in every pool
// (engine/quiz/exam.ts retakeSeed). The explain questions carry no weight:
// the learner ticks the key points they covered.
//
// Facts the tasks rest on: tenant levels cannot read HelmReleases or Jobs, so
// tasks are judged by the applications' conditions and the platform state;
// only super-admin writes tenants, so the tenant and its quota come from the
// platform team (the lab's prepare); a tenant cluster takes about 17 CPU of
// the quota; manifests sent with `kubectl apply` must be full.

import { bi, pluralRu, type Bi } from '../../../core/i18n';
import type { Exam, ExamTask, Facts, QuizItem, RealGoal } from '../../../core/types';
import type { AppFact, CozyFacts } from '../../../engine/cozystack-kw/lab-types';
import { cozy } from '../c0/m5/shared';
import { M1_QUIZ } from './m1';
import { M2_QUIZ } from './m2';
import { M3_QUIZ } from './m3';
import { M4_QUIZ } from './m4';
import { M5_QUIZ } from './m5';
import { M6_QUIZ } from './m6';
import { M7_QUIZ } from './m7';
import { M8_QUIZ } from './m8';
import { M9_QUIZ } from './m9';
import { M10_QUIZ } from './m10';
import { M11_QUIZ } from './m11';
import { M12_QUIZ } from './m12';
import { FINAL_QUIZ } from './final';
import { mcq, options } from './m7/shared';

const BLOCK = 'cozystack-app-teams';
const NS = 'tenant-academy';
const ON = 'cozystack';
const CIRROS = 'https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img';

const app = (c: CozyFacts, kind: string, name: string): AppFact | undefined => c.apps.find((a) => a.kind === kind && a.name === name && a.ns === NS && !a.deleting);
const ok = (a: AppFact | undefined) => a?.ready?.status === 'True' && a?.workloadsReady?.status === 'True';

const goal = (id: string, label: Bi, when: (c: CozyFacts) => boolean, fail: { if: (c: CozyFacts) => boolean; say: Bi }[] = []): RealGoal => ({
  id,
  label,
  on: ON,
  check: { when: (f: Facts) => when(cozy(f)), fail: fail.map((x) => ({ if: (f: Facts) => x.if(cozy(f)), say: x.say })) },
});

const real = (id: string, weight: number, prompt: Bi, concepts: string[], goals: RealGoal[], extra: Partial<ExamTask> = {}): ExamTask =>
  ({ id, weight, kind: 'real', real: { prompt, concepts, goals }, ...extra }) as ExamTask;

// ── application lifecycle (16, required) ──

export const lifecycleTask = (id: string, name: string, user: string): ExamTask => {
  const pg = (c: CozyFacts) => app(c, 'Postgres', name);
  const users = (c: CozyFacts) => (pg(c)?.spec.users as Record<string, unknown> | undefined) ?? {};
  const grown = (c: CozyFacts) => {
    const claims = c.pvcs.filter((p) => p.ns === NS && new RegExp(`^postgres-${name}-\\d+$`).test(p.name));
    return claims.length >= 2 && claims.every((p) => p.size === '3Gi');
  };
  return real(
    id,
    16,
    bi(
      `Команде нужна база PostgreSQL \`${name}\` в тенанте academy: два экземпляра на томах по \`2Gi\` и пользователь \`${user}\`, который будет администратором базы данных \`${name}\`. Когда база станет готова, данные перестанут помещаться: увеличьте её тома до \`3Gi\` и добавьте пользователя \`audit\`, который только читает базу данных \`${name}\`. Базу нельзя пересоздавать, а заказ меняйте полным манифестом или в консоли, чтобы не потерять уже заданных пользователей.`,
      `The team needs a PostgreSQL database \`${name}\` in the academy tenant: two instances on \`2Gi\` volumes and the \`${user}\` user, who will administer the \`${name}\` database. When the database is ready, the data stops fitting: grow its volumes to \`3Gi\` and add the \`audit\` user, who only reads the \`${name}\` database. The database must not be recreated, and change the order with a full manifest or in the console, so as not to lose the users already set.`,
    ),
    ['cozy.application', 'cozy.pg-users', 'cozy.resources-preset'],
    [
      goal('pg-users', bi(`Postgres \`${name}\` из двух экземпляров с пользователями \`${user}\` (администратор) и \`audit\` (читатель).`, `Postgres \`${name}\` with two instances and the users \`${user}\` (administrator) and \`audit\` (reader).`), (c) => {
        const a = pg(c);
        const roles = (a?.spec.databases as Record<string, { roles?: { admin?: string[]; readonly?: string[] } }> | undefined)?.[name]?.roles;
        return !!a && Number(a.spec.replicas) === 2 && !!users(c)[user] && !!users(c).audit && !!roles?.admin?.includes(user) && !!roles?.readonly?.includes('audit');
      }, [
        { if: (c) => !!pg(c) && !users(c)[user], say: bi(`У базы \`${name}\` нет пользователя \`${user}\`: если прошлую версию заказа применяли командой \`kubectl apply\`, а потом применили короткий манифест, \`kubectl apply\` убрал пользователей, которых в нём не было.`, `The \`${name}\` database has no \`${user}\` user: if the previous version of the order was applied with \`kubectl apply\` and then a short manifest was applied, \`kubectl apply\` removed the users it left out.`) },
      ]),
      goal('pg-grown', bi('Тома обоих экземпляров выросли до `3Gi`, и база снова готова (Ready и `WorkloadsReady`).', 'The volumes of both instances grew to `3Gi`, and the database is Ready and `WorkloadsReady` again.'), (c) => ok(pg(c)) && pg(c)?.spec.size === '3Gi' && grown(c)),
    ],
    { critical: true, pool: 'lifecycle' },
  );
};

// ── tenant cluster (16, required) ──

export const clusterTask = (id: string, name: string): ExamTask => {
  const cl = (c: CozyFacts) => c.clusters?.find((x) => x.name === name && x.ns === NS);
  return real(
    id,
    16,
    bi(
      `Фронтенду нужен собственный кластер Kubernetes \`${name}\` с группой рабочих узлов из двух машин \`u1.medium\`. Кластер займёт около 17 процессоров квоты тенанта. Группу узлов в Cozystack 1.8.0 заказывает только уровень \`super-admin\` тенанта, поэтому для неё выберите в строке «Работать как» пользователя \`dana@example.org\`. Когда кластер будет готов, разверните в его пространстве имён \`default\` Deployment \`web\` из двух подов с образом \`nginx:1.27\`.`,
      `The frontend needs a Kubernetes cluster of its own, \`${name}\`, with a group of two \`u1.medium\` worker machines. The cluster takes about 17 CPUs of the tenant’s quota. In Cozystack 1.8.0 only the tenant’s \`super-admin\` level orders a node group, so choose \`dana@example.org\` in the “Act as” list for it. When the cluster is ready, deploy Deployment \`web\` with two pods of the \`nginx:1.27\` image in its \`default\` namespace.`,
    ),
    ['cozy.tenant-kubernetes', 'cozy.kubernetes-nodes', 'cozy.cluster-kubeconfig'],
    [
      goal('cluster', bi(`Кластер \`${name}\` готов, и в нём два готовых узла.`, `The \`${name}\` cluster is ready with two ready nodes.`), (c) => app(c, 'Kubernetes', name)?.ready?.status === 'True' && cl(c)?.controlPlane === 'Ready' && (cl(c)?.nodes.filter((n) => n.ready).length ?? 0) >= 2, [
        { if: (c) => c.apps.some((a) => a.kind === 'KubernetesNodes' && a.ns === NS && a.spec.cluster === name && !a.name.startsWith(`${name}-`)), say: bi(`Группа узлов кластера должна называться \`${name}-<группа>\`, иначе чарт откажется её устанавливать.`, `A node group of the cluster must be named \`${name}-<group>\`, or the chart fails to install it.`) },
      ]),
      goal('web', bi('В пространстве имён `default` кластера работает Deployment `web` из двух готовых подов.', 'The `web` Deployment with two ready pods runs in the cluster’s `default` namespace.'), (c) => !!cl(c)?.inside.deployments.some((d) => d.name === 'web' && d.ns === 'default' && d.ready >= 2)),
    ],
    { critical: true, pool: 'cluster' },
  );
};

// ── databases and queues: Redis (5) and, beyond the lessons, a Kafka topic with a retention period (10) ──

export const redisTask = (id: string, name: string, key: string): ExamTask => real(
  id,
  5,
  bi(
    `Сервису нужен кэш Redis \`${name}\` из двух экземпляров данных. Когда он будет готов, запишите в него ключ \`${key}\` клиентом \`redis-cli\` с паролем из секрета приложения.`,
    `The service needs a Redis cache \`${name}\` with two data instances. When it is ready, write the \`${key}\` key into it with the client \`redis-cli\`, using the password from the application’s secret.`,
  ),
  ['cozy.redis-sentinel', 'cozy.app-credentials-secret'],
  [
    goal('redis', bi(`Redis \`${name}\` из двух экземпляров готов, и в нём есть ключ \`${key}\`.`, `Redis \`${name}\` with two instances is ready and holds the \`${key}\` key.`), (c) =>
      ok(app(c, 'Redis', name)) && Number(app(c, 'Redis', name)!.spec.replicas) === 2 &&
      Object.entries(c.clients?.redis ?? {}).some(([k, v]) => k.startsWith(`${NS}/`) && new RegExp(`/(redis-)?${name}$`).test(k) && key in v)),
  ],
  { pool: 'redis' },
);

/** A retention period in words, as the task text says it («три дня», "three days"). */
const DAYS: Record<number, [string, string]> = { 3: ['три дня', 'three days'], 7: ['семь дней', 'seven days'] };

export const kafkaTask = (id: string, name: string, days: number): ExamTask => {
  const ms = String(days * 24 * 3600 * 1000);
  const [daysRu, daysEn] = DAYS[days] ?? [`${days}\u00a0${pluralRu(days, ['день', 'дня', 'дней'])}`, `${days}\u00a0days`];
  return real(
    id,
    10,
    bi(
      `Службе аудита нужна очередь Kafka \`${name}\` с топиком \`audit\` из трёх партиций (partitions) с тремя репликами (replicas), в котором события хранятся ${daysRu} и потом удаляются. Как задать срок хранения топика, в курсе не разбиралось: найдите поле в схеме приложения Kafka командой \`kubectl explain\`, а нужный параметр — в документации Kafka (срок задаётся в миллисекундах). Приложение должно перейти в состояние Ready.`,
      `The audit service needs a Kafka queue \`${name}\` with the \`audit\` topic of three partitions with three replicas, which keeps events for ${daysEn} and then deletes them. The course did not cover how to set a topic’s retention: find the field in the Kafka application schema with \`kubectl explain\`, and the parameter in the Kafka documentation (the period is set in milliseconds). The application must become Ready.`,
    ),
    ['cozy.kafka', 'cozy.kafka-partition'],
    [
      goal('topic', bi(`В Kafka \`${name}\` есть топик \`audit\` (три партиции, три реплики) со сроком хранения ${daysRu}, и приложение готово.`, `The \`${name}\` Kafka has the \`audit\` topic (three partitions, three replicas) with a retention of ${daysEn}, and the application is ready.`), (c) => {
        const a = app(c, 'Kafka', name);
        const t = ((a?.spec.topics as { name: string; partitions?: number; replicas?: number; config?: Record<string, unknown> }[] | undefined) ?? []).find((x) => x.name === 'audit');
        return ok(a) && !!t && Number(t.partitions) === 3 && Number(t.replicas) === 3 && String(t.config?.['retention.ms']) === ms;
      }),
    ],
    { beyond: true, pool: 'kafka' },
  );
};

// ── machines (13) ──

export const vmTask = (id: string, disk: string, vm: string): ExamTask => {
  const d = (c: CozyFacts) => app(c, 'VMDisk', disk);
  const m = (c: CozyFacts) => app(c, 'VMInstance', vm);
  return real(
    id,
    13,
    bi(
      `Старой программе расчёта нужна виртуальная машина. Создайте диск \`${disk}\` размером \`1Gi\` из образа CirrOS по ссылке \`${CIRROS}\` в классе хранения, с которым машина продолжит работать при обслуживании узла, и машину \`${vm}\` с типом экземпляра \`u1.small\`, профилем \`cirros\` и этим диском. Машина должна работать на одном из узлов.`,
      `The old billing program needs a virtual machine. Create the \`1Gi\` the \`${disk}\` disk from the CirrOS image at \`${CIRROS}\` in the storage class that lets a machine survive node maintenance, and the \`${vm}\` machine with instance type \`u1.small\`, the \`cirros\` profile and this disk. The machine must run on one of the nodes.`,
    ),
    ['cozy.vmdisk', 'cozy.vminstance', 'cozy.storage-class-local-replicated'],
    [
      goal('disk', bi(`Диск \`${disk}\` в классе \`replicated\` наполнен и готов.`, `Disk \`${disk}\` in the \`replicated\` class is filled and ready.`), (c) => ok(d(c)) && ((d(c)?.spec.storageClass as string | undefined) || 'replicated') === 'replicated', [
        { if: (c) => d(c)?.spec.storageClass === 'local', say: bi('Диск в классе `local` не наполнится: для диска заказывается том в режиме ReadWriteMany, а этот класс такой том не выдаёт, поэтому машина не запустится.', 'A disk in the `local` class will not fill: a disk asks for a ReadWriteMany volume, and this class does not provide one, so the machine will not start.') },
      ]),
      goal('vm', bi(`Машина \`${vm}\` с типом \`u1.small\` и диском \`${disk}\` готова и работает.`, `Machine \`${vm}\` with the \`u1.small\` type and the \`${disk}\` disk is ready and running.`), (c) => {
        const a = m(c);
        const v = c.vms.find((x) => x.name === vm && x.ns === NS);
        return ok(a) && a!.spec.instanceType === 'u1.small' && ((a!.spec.disks as { name?: string }[] | undefined) ?? []).some((x) => x.name === disk) && v?.phase === 'Running' && !!v.node;
      }),
    ],
    { pool: 'vm' },
  );
};

// ── publishing (8) ──

export const publishTask = (id: string, name: string): ExamTask => {
  const svc = (c: CozyFacts) => (c.services ?? c.net?.services ?? []).find((s) => s.ns === NS && s.name === `postgres-${name}-external-write` && s.type === 'LoadBalancer' && s.addresses.length > 0);
  return real(
    id,
    8,
    bi(
      `Аналитики подключаются к базе извне кластера. Закажите Postgres \`${name}\` из одного экземпляра, откройте его для подключений снаружи и подключитесь к нему клиентом \`psql\` по внешнему адресу, который выдала платформа.`,
      `The analysts connect to the database from outside the cluster. Order Postgres \`${name}\` with one instance, open it for connections from outside and connect to it with the \`psql\` client at the external address the platform gave it.`,
    ),
    ['cozy.external-service', 'cozy.metallb'],
    [
      goal('external', bi(`У Postgres \`${name}\` есть внешний адрес, и к нему подключились по этому адресу.`, `Postgres \`${name}\` has an external address, and a client connected at that address.`), (c) => {
        const s = svc(c);
        // By the connection the client made, whatever the line looked like (the address in a shell variable
        // did not count; review round 24.12.2026, ПРА-4/2); the typed address stays a second way.
        return ok(app(c, 'Postgres', name)) && !!s && ((c.credentialConnections ?? []).some((x) => x.ns === NS && x.app === name && x.kind === 'Postgres' && x.result === 'ok' && !!x.address && s.addresses.includes(x.address))
          || c.typed.some((t) => t.exit === 0 && /^(\S+=\S+\s+)*psql\b/.test(t.line) && s.addresses.some((ip) => t.line.includes(ip))));
      }),
    ],
    { pool: 'publish' },
  );
};

// ── buckets and backups (8, required) ──

export const backupTask = (id: string, name: string): ExamTask => real(
  id,
  8,
  bi(
    `Перед обновлением сервиса нужна резервная копия базы. Закажите Postgres \`${name}\` из одного экземпляра так, чтобы его резервные копии уходили в системный бакет платформы, и закажите разовую резервную копию по классу \`cozy-default\`. Резервная копия должна быть готова.`,
    `Before the service is upgraded, the database needs a backup. Order Postgres \`${name}\` with one instance so that its backups go to the platform’s system bucket, and order a one-off backup with the \`cozy-default\` class. The backup must be ready.`,
  ),
  ['cozy.backup-class', 'cozy.backup-job', 'cozy.wal-archive'],
  [
    goal('backup', bi(`Резервная копия Postgres \`${name}\` готова (Backup в состоянии Ready).`, `A backup of Postgres \`${name}\` is ready (Backup in the state Ready).`), (c) => !!c.backups?.some((b) => b.kind === 'Backup.backups.cozystack.io' && b.namespace === NS && b.app === name && b.phase === 'Ready'), [
      { if: (c) => !!app(c, 'Postgres', name) && !(app(c, 'Postgres', name)!.spec.backup as { useSystemBucket?: boolean } | undefined)?.useSystemBucket, say: bi('У базы не включено резервное копирование в системный бакет.', 'The database does not have backups to the system bucket turned on.') },
    ]),
  ],
  { critical: true, pool: 'backup' },
);

// ── observability and troubleshooting (8) ──

const alertTask: ExamTask = real(
  'obs-alert',
  8,
  bi(
    'Команда хочет убедиться, что узнает о заторе в базе раньше пользователей. Смоделируйте в любой базе Postgres тенанта забытую транзакцию, за блокировкой которой встают в очередь сотни клиентов команды `load`, и дождитесь, пока в Alerta тенанта сработает правило CloudNativePG BackendsWaiting. Учтите, что правило срабатывает, когда ждут больше 300 соединений, а база по умолчанию принимает только 100. Пароль владельца `app` на экзамене не выдают, поэтому блокировку держит пользователь, которому вы выдали пароль через Credentials API и роль admin в базе приложения: команда `load postgres <приложение> -d <база>` пишет в таблицу `load_requests` этой базы.',
    'The team wants to make sure it learns about a jam in a database before the users do. In any Postgres database of the tenant, model a forgotten transaction behind whose lock hundreds of clients of the `load` command queue up, and wait until the CloudNativePG rule BackendsWaiting fires in the tenant’s Alerta. Keep in mind that the rule fires when more than 300 connections wait, while the database accepts only 100 by default. The exam does not hand out the password of the owner `app`, so the lock is held by a user to whom you minted a password through the Credentials API and gave the admin role in a database of the application: `load postgres <application> -d <database>` writes into the `load_requests` table of that database.',
  ),
  ['cozy.alert-rule', 'cozy.alerta', 'cozy.tenant-monitoring'],
  [goal('fired', bi('На базе тенанта сработало правило BackendsWaiting.', 'The rule BackendsWaiting fired on a database of the tenant.'), (c) => !!c.alerts?.some((a) => a.ns === NS && a.rule === 'BackendsWaiting' && !!a.firedAt))],
  { pool: 'obs' },
);

// After a revoke the service gets access back only with a new password: the task asks for the whole path,
// so it weighs as much as the alert task of the same pool.
const okThenRefusedThenOk = (xs: { result: string }[]): boolean => {
  const refused = xs.findIndex((a, i) => a.result !== 'ok' && xs.slice(0, i).some((b) => b.result === 'ok'));
  return refused >= 0 && xs.slice(refused + 1).some((a) => a.result === 'ok');
};

const revokedTask: ExamTask = real(
  'obs-revoked',
  8,
  bi(
    'Сервис внезапно перестал входить в базу. Смоделируйте этот сбой и устраните его: закажите Postgres с пользователем, выдайте ему пароль, войдите с ним, затем отзовите пароль и убедитесь, что вход получает отказ. Найдите этот отказ в журналах базы в консоли и верните пользователю вход новым паролем.',
    'The service suddenly stopped signing in to the database. Model this failure and fix it: order a Postgres with a user, mint a password for the user, sign in with it, then revoke the password and make sure a sign-in is rejected. Find the rejection in the database’s logs in the console and give the user sign-in back with a new password.',
  ),
  ['cozy.credential', 'cozy.console-logs'],
  [
    goal('refused', bi('Пароль пользователя Postgres отозван, вход с ним получил отказ, а с новым паролем вход снова прошёл.', 'A Postgres user’s password was revoked, a sign-in with it was rejected, and a sign-in with a new password went through again.'), (c) =>
      !!c.credentials?.some((x) => x.ns === NS && x.state === 'Minted' && okThenRefusedThenOk(x.connections))),
    goal('logs', bi('Вы открыли журналы тенанта в консоли.', 'You opened the tenant’s logs in the console.'), (c) => !!c.logs?.some((l) => l.ns === NS)),
  ],
  { pool: 'obs' },
);

// ── quiz items new to the exam: new situations, never shown in the lessons ──

const EXAM_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-exam-chart-check',
    bi(
      'Redis `sessions` не готов: подов нет, у приложения `Released` стоит False с причиной InstallFailed, а сообщение заканчивается текстом проверки чарта. Что делает команда?',
      'Redis `sessions` is not ready: it has no pods, its `Released` is False with the reason InstallFailed, and the message ends with the text of a chart check. What does the team do?',
    ),
    options(
      [bi('Исправляет значения, о которых говорит проверка, и ждёт повторной установки', 'Fixes the values the check names and waits for the install to be retried'), bi('Helm-контроллер сам повторяет установку, когда значения приложения изменились, поэтому пересоздавать ничего не нужно.', 'The Helm controller retries the install by itself once the application’s values change, so nothing has to be recreated.')],
      [bi('Удаляет HelmRelease и ждёт, пока платформа создаст его заново с теми же значениями', 'Deletes the HelmRelease and waits for the platform to create it again with the same values'), bi('HelmRelease роли тенанта не видят, и удалять его нечем; причина при этом в значениях, а не в самом релизе.', 'The tenant roles cannot see the HelmRelease, so there is nothing to delete it with; and the cause is in the values, not in the release itself.')],
      [bi('Просит родительский тенант увеличить квоту для Redis', 'Asks the parent tenant to raise the quota for Redis'), bi('Нехватку квоты показало бы событие FailedCreate с `exceeded quota`, а здесь отказала проверка чарта.', 'A quota that is too small would show as a FailedCreate event with `exceeded quota`, while here a chart check rejected.')],
    ),
    ['cozy.app-conditions', 'cozy.not-ready-causes'],
  ),
  mcq(
    'cozy.q.c1-exam-bucket-green',
    bi(
      'Консоль показывает бакет `invoices` зелёным: `Ready` стоит True. Но `WorkloadsReady` остаётся False, а в событиях BucketClaim написано, что класса бакетов нет. Что делает команда?',
      'The console shows the `invoices` bucket as green: `Ready` is True. But `WorkloadsReady` stays False, and the BucketClaim’s events say that the bucket class does not exist. What does the team do?',
    ),
    options(
      [bi('Передаёт текст события платформенной команде, потому что хранилище включает родительский тенант', 'Passes the event text to the platform team, because the parent tenant turns the storage on'), bi('Чарт бакета установился, но службы, от которой он зависит, в тенанте нет, а включить её команда сама не может.', 'The bucket’s chart installed, but the service it depends on is missing from the tenant, and the team cannot turn it on itself.')],
      [bi('Пересоздаёт бакет с другим именем, пока заявка не выполнится, и проверяет его снова', 'Recreates the bucket under another name until the claim is fulfilled, and checks it again'), bi('Новый бакет упрётся в тот же отсутствующий класс, потому что дело не в имени.', 'A new bucket runs into the same missing class, because the name is not the cause.')],
      [bi('Ничего: раз `Ready` стоит True, бакет уже работает', 'Nothing: since `Ready` is True, the bucket already works'), bi('`Ready` говорит только об установке чарта, а работает ли бакет, показывает `WorkloadsReady`.', '`Ready` says only that the chart installed, while `WorkloadsReady` shows whether the bucket works.')],
    ),
    ['cozy.app-conditions', 'cozy.not-ready-causes'],
  ),
  mcq(
    'cozy.q.c1-exam-third-replica',
    bi(
      'Базе `ledger` из двух экземпляров нужен третий, и администратор меняет в консоли `replicas` с 2 на 3. Что произойдёт с базой?',
      'The `ledger` database with two instances needs a third one, and the administrator changes `replicas` from 2 to 3 in the console. What happens to the database?',
    ),
    options(
      [bi('CloudNativePG добавит реплику к работающему кластеру, и данные останутся', 'CloudNativePG adds a replica to the running cluster, and the data stays'), bi('Число экземпляров меняется на месте: новый экземпляр копирует данные с основного и становится репликой.', 'The number of instances changes in place: the new instance copies the data from the primary and becomes a replica.')],
      [bi('Платформа пересоздаст базу из трёх экземпляров, и данные пропадут', 'The platform recreates the database with three instances, and the data is lost'), bi('Изменение числа экземпляров не пересоздаёт базу: это обычное обновление заказа.', 'Changing the number of instances does not recreate the database: it is an ordinary update of the order.')],
      [bi('Изменение будет ждать, пока кто-нибудь перезапустит приложение', 'The change waits until someone restarts the application'), bi('Перезапуск здесь не нужен: оператор добавляет экземпляр сам, как только заказ изменился.', 'No restart is needed: the operator adds the instance by itself as soon as the order changes.')],
    ),
    ['cozy.application', 'cozy.cloudnative-pg'],
  ),
  mcq(
    'cozy.q.c1-exam-bigger-preset',
    bi(
      'Команда сменила пресет базы `ledger` на больший, а в квоте тенанта почти не осталось места. Где она увидит, что изменение не прошло?',
      'The team switched the `ledger` database to a bigger preset, while the tenant’s quota has almost no room left. Where does it see that the change did not go through?',
    ),
    options(
      [bi('В событиях: FailedCreate с `exceeded quota` у подов или у задания проверки', 'In the events: FailedCreate with `exceeded quota` on the pods or the preflight Job'), bi('Заказ принимается, а отказ приходит от квоты, когда контроллер пытается создать под или задание проверки перед обновлением.', 'The order is accepted, and the rejection comes from the quota when a controller tries to create a pod or the preflight Job before the upgrade.')],
      [bi('API-сервер сразу откажет при отправке заказа и напишет в ответе об ошибке квоты', 'The API server rejects the order right away when it is sent and names the quota error in its reply'), bi('Квота считает поды и тома, а не заказ приложения, поэтому сам заказ проходит.', 'The quota counts pods and volumes, not the application order, so the order itself goes through.')],
      [bi('Нигде: платформа сама вернёт прежний пресет', 'Nowhere: the platform switches back to the old preset by itself'), bi('Платформа значения заказа не откатывает; отказ виден в событиях, пока команда не освободит место.', 'The platform does not roll back the order’s values; the rejection shows in the events until the team frees room.')],
    ),
    ['cozy.resources-preset', 'cozy.tenant-quota'],
  ),
  mcq(
    'cozy.q.c1-exam-no-workers',
    bi(
      'Администратор тенанта (уровень `admin`) заказал приложение Kubernetes `shop`, и control plane уже готов, но `kubectl get nodes` в новом кластере ничего не показывает. Что нужно сделать?',
      'A tenant administrator (the `admin` level) ordered the Kubernetes application `shop`, and the control plane is ready, but `kubectl get nodes` in the new cluster shows nothing. What has to be done?',
    ),
    options(
      [bi('Попросить суперадминистратора тенанта заказать группу узлов `shop-<имя>`', 'Ask the tenant’s super-admin to order a node group `shop-<name>`'), bi('Рабочие узлы даёт отдельное приложение KubernetesNodes, и создавать его может только уровень `super-admin`.', 'Worker nodes come from a separate KubernetesNodes application, and only the `super-admin` access level may create it.')],
      [bi('Дописать в приложение `shop` раздел `nodeGroups` с числом узлов', 'Add a `nodeGroups` section with a node count to the `shop` application'), bi('В Cozystack 1.8 группы узлов задаются не в приложении кластера, а отдельными приложениями KubernetesNodes.', 'In Cozystack 1.8 node groups are not set in the cluster application but as separate KubernetesNodes applications.')],
      [bi('Подождать, пока cluster-autoscaler сам создаст группу узлов', 'Wait until the cluster autoscaler creates a node group by itself'), bi('cluster-autoscaler выбирает число машин внутри существующей группы, а саму группу не создаёт.', 'The cluster autoscaler picks the number of machines inside an existing group and does not create the group itself.')],
    ),
    ['cozy.kubernetes-nodes', 'cozy.access-level'],
  ),
  mcq(
    'cozy.q.c1-exam-svc-kubeconfig',
    bi(
      'Разработчик взял из секрета `kubernetes-shop-admin-kubeconfig` файл `super-admin.svc`, и kubectl на его ноутбуке не может подключиться к кластеру. Почему?',
      'A developer took the `super-admin.svc` file from the `kubernetes-shop-admin-kubeconfig` secret, and kubectl on their laptop cannot connect to the cluster. Why?',
    ),
    options(
      [bi('Файлы `.svc` ведут к внутреннему адресу Service в кластере платформы', 'The `.svc` files point to the internal address of a Service in the platform cluster'), bi('Файлы `.svc` нужны программам, которые работают в самом кластере платформы; с ноутбука подключаются по файлу `.conf`, который ведёт к внешнему адресу.', 'The `.svc` files are meant for programs that run in the platform cluster itself; from a laptop you connect with a `.conf` file, which points to the external address.')],
      [bi('Файл `.svc` действует только час после создания кластера', 'The `.svc` file is valid only for an hour after the cluster is created'), bi('Срок у файлов секрета не ограничен часом; дело в адресе, к которому ведёт файл.', 'The files of the secret are not limited to an hour; the cause is the address the file points to.')],
      [bi('Файлы `.svc` может использовать только суперадминистратор тенанта, а не обычный администратор', 'Only the tenant’s super-admin may use the `.svc` files, not an ordinary administrator'), bi('Все файлы секрета дают одни и те же права, а различаются адресом API-сервера.', 'All files of the secret grant the same permissions and differ in the API server address.')],
    ),
    ['cozy.cluster-kubeconfig'],
  ),
  mcq(
    'cozy.q.c1-exam-flux-tenant',
    bi(
      'Kustomization `platform` применяет папку в API-сервер платформы по kubeconfig учётной записи `flux` с ролью `cozy:tenant:admin`. Коллега положил в эту папку манифест дочернего тенанта. Что случится?',
      'The `platform` Kustomization applies its directory to the platform’s API server with the kubeconfig of the `flux` account, which has the `cozy:tenant:admin` role. A colleague put the manifest of a child tenant into this directory. What happens?',
    ),
    options(
      [bi('Kustomization не станет Ready: роль `admin` не разрешает создавать тенанты', 'The Kustomization does not become Ready: the `admin` role does not allow creating tenants'), bi('Flux заказывает от имени своей учётной записи, а дочерние тенанты создаёт только уровень `super-admin`.', 'Flux orders on behalf of its account, and only the `super-admin` access level creates child tenants.')],
      [bi('Flux создаст тенант, потому что применяет всё, что лежит в Git', 'Flux creates the tenant, because it applies everything in Git'), bi('Flux ограничен правами учётной записи из kubeconfig, а у роли `admin` прав на тенанты нет.', 'Flux is limited by the permissions of the account in the kubeconfig, and the `admin` role has no permissions on tenants.')],
      [bi('Flux пропустит манифест тенанта, применит остальные объекты папки без ошибок, и Kustomization станет Ready', 'Flux skips the tenant manifest, applies the rest of the directory without errors, and the Kustomization becomes Ready'), bi('Отказ API делает всю сверку неуспешной, и Kustomization показывает его в своём состоянии.', 'The API’s rejection makes the whole reconciliation fail, and the Kustomization shows it in its state.')],
    ),
    ['cozy.platform-from-git', 'cozy.access-level'],
  ),
  mcq(
    'cozy.q.c1-exam-secret-git',
    bi(
      'Всё, что работает в кластере `shop`, описано в Git. Сервису фронтенда нужен пароль базы `ledger`. Как его передают?',
      'Everything that runs in the `shop` cluster is described in Git. The frontend service needs the password of the `ledger` database. How is it passed on?',
    ),
    options(
      [bi('Выдают через Credentials API и кладут в Secret кластера, не записывая в Git', 'Mint it through the Credentials API and put it into a Secret of the cluster, never into Git'), bi('Пароль в Git увидит каждый, кто читает репозиторий, и он останется в его истории даже после отзыва.', 'A password in Git is visible to everyone who reads the repository, and it stays in its history even after it is revoked.')],
      [bi('Записывают в манифест Deployment в Git переменной окружения', 'Write it into the Deployment manifest in Git as an environment variable'), bi('Так пароль окажется в репозитории открытым текстом и в его истории.', 'That puts the password into the repository in plain text and into its history.')],
      [bi('Кладут в Git в объекте Secret со значением в base64, потому что base64 уже шифрует пароль', 'Put it into Git in a Secret object with the value in base64, because base64 already encrypts the password'), bi('base64 — кодировка, а не шифрование: строку раскодирует кто угодно.', 'base64 is an encoding, not encryption: anyone can decode the string.')],
    ),
    ['cozy.gitops', 'cozy.credential'],
  ),
  mcq(
    'cozy.q.c1-exam-new-disk',
    bi(
      'Машине `ledger-vm` добавили второй диск `data`, и у VirtualMachine появилось условие RestartRequired. Что нужно, чтобы гостевая система увидела диск?',
      'A second disk `data` was added to the `ledger-vm` machine, and the VirtualMachine got the RestartRequired condition. What is needed for the guest to see the disk?',
    ),
    options(
      [bi('Перезапустить машину кнопкой «Restart» или `virtctl restart`', 'Restart the machine with the Restart button or `virtctl restart`'), bi('Список дисков гостевая система читает только при загрузке, поэтому изменение ждёт перезапуска.', 'The guest reads the disk list only at boot, so the change waits for a restart.')],
      [bi('Ничего: LiveUpdate подключит диск живой миграцией', 'Nothing: LiveUpdate attaches the disk by live migration'), bi('Живая миграция доносит память и процессоры, а диски ждут загрузки, о чём и говорит RestartRequired.', 'Live migration carries memory and CPUs, while disks wait for a boot, which is what RestartRequired says.')],
      [bi('Пересоздать машину из образа вместе с системным диском', 'Recreate the machine from the image together with the system disk'), bi('Пересоздавать системный диск не нужно, достаточно перезапуска.', 'There is no need to recreate the system disk; a restart is enough.')],
    ),
    ['cozy.restart-required'],
  ),
  mcq(
    'cozy.q.c1-exam-seed-no-restart',
    bi(
      'Команда дописала в `cloudInit` машины `ledger-vm` новый файл и сменила `cloudInitSeed`, но машину не перезапускала. Появится ли файл в гостевой системе?',
      'The team added a new file to the `cloudInit` of the `ledger-vm` machine and changed `cloudInitSeed`, but did not restart the machine. Does the file appear in the guest?',
    ),
    options(
      [bi('Нет, cloud-init применит описание при следующей загрузке', 'No, cloud-init applies the description at the next boot'), bi('Новый `cloudInitSeed` записан в объект машины, но гостевая система читает его только при загрузке.', 'The new `cloudInitSeed` is written into the machine object, but the guest reads it only at boot.')],
      [bi('Да, cloud-init сразу применит изменённое описание к работающей машине', 'Yes, cloud-init applies the changed description to the running machine at once'), bi('cloud-init работает при загрузке гостевой системы, а не следит за изменениями заказа.', 'cloud-init runs at the guest’s boot and does not watch the order for changes.')],
      [bi('Нет, и после перезапуска тоже не появится', 'No, and it does not appear after a restart either'), bi('После перезапуска с новым `cloudInitSeed` cloud-init считает запуск первым и применит описание.', 'After a restart with a new `cloudInitSeed`, cloud-init treats the boot as the first one and applies the description.')],
    ),
    ['cozy.cloud-init', 'cozy.restart-required'],
  ),
  mcq(
    'cozy.q.c1-exam-redis-outside',
    bi(
      'Аналитику нужно подключаться к Redis `cache` со своего ноутбука. Каким путём его публикуют?',
      'An analyst needs to connect to Redis `cache` from their laptop. Which way is it published?',
    ),
    options(
      [bi('Полем `external: true`: Redis получит свой адрес из пула', 'With `external: true`: Redis gets an address of its own from the pool'), bi('Протокол Redis — не HTTP, поэтому ingress ему не подходит, а внешний адрес из пула даёт Service типа LoadBalancer.', 'The Redis protocol is not HTTP, so ingress does not suit it, and a LoadBalancer Service gives it an external address from the pool.')],
      [bi('Через ingress тенанта, по отдельному имени в домене тенанта', 'Through the tenant’s ingress, by a separate name of its own in the tenant domain'), bi('Ingress разбирает HTTP и HTTPS, а соединения Redis через него не пройдут.', 'Ingress handles HTTP and HTTPS, and Redis connections do not get through it.')],
      [bi('Через список `addons.ingressNginx.hosts` кластера `shop`', 'Through the list `addons.ingressNginx.hosts` of the `shop` cluster'), bi('Этот список открывает имена для ingress-nginx кластера тенанта, а Redis работает в тенанте, а не в этом кластере.', 'That list opens names for the ingress-nginx of the tenant cluster, while Redis runs in the tenant, not in that cluster.')],
    ),
    ['cozy.external-service'],
  ),
  mcq(
    'cozy.q.c1-exam-require',
    bi(
      'Внешний клиент подключается к Postgres `ledger` по внешнему адресу с параметром `sslmode=require`. От чего этот режим не защищает?',
      'An external client connects to Postgres `ledger` at its external address with `sslmode=require`. What does this mode not protect against?',
    ),
    options(
      [bi('От подмены сервера на пути, потому что сертификат не проверяется', 'Against a server swapped on the way, because the certificate is not checked'), bi('`require` только шифрует канал; проверку сертификата по центру тенанта даёт `verify-full`.', '`require` only encrypts the channel; checking the certificate against the tenant’s authority takes `verify-full`.')],
      [bi('От перехвата пароля, который идёт открытым текстом', 'Against intercepting the password, which travels in plain text'), bi('С `require` соединение зашифровано, и пароль открытым текстом не идёт.', 'With `require` the connection is encrypted, and the password does not travel in plain text.')],
      [bi('От отказа сервера, который пускает только соединения с TLS и закрывает остальные', 'Against a rejection from a server that admits only TLS connections and closes the rest'), bi('С `require` клиент сам просит TLS, поэтому такой сервер его пустит.', 'With `require` the client asks for TLS itself, so such a server lets it in.')],
    ),
    ['cozy.external-service'],
  ),
  mcq(
    'cozy.q.c1-exam-plan-cron',
    bi(
      'У Plan базы `ledger` задано расписание `0 3 * * *`. Когда контроллер создаёт задания резервного копирования?',
      'The Plan of the `ledger` database has the schedule `0 3 * * *`. When does the controller create backup jobs?',
    ),
    options(
      [bi('Каждый день в 03:00 по часам контроллера, то есть в UTC', 'Every day at 03:00 by the controller’s clock, that is, in UTC'), bi('Расписание считается по часам контроллера, а контейнеры платформы работают в UTC.', 'The schedule follows the controller’s clock, and the platform containers run in UTC.')],
      [bi('Каждый день в 03:00 по времени на ноутбуке администратора тенанта', 'Every day at 03:00 by the time on the tenant administrator’s laptop'), bi('Ноутбук только отправил заказ; расписание выполняет контроллер в кластере платформы.', 'The laptop only sent the order; the controller in the platform cluster runs the schedule.')],
      [bi('Каждые три часа, начиная с полуночи', 'Every three hours, starting at midnight'), bi('Каждые три часа записали бы как `0 */3 * * *`; здесь второе поле — час, равный трём.', 'Every three hours would be written `0 */3 * * *`; here the second field is the hour, equal to three.')],
    ),
    ['cozy.backup-plan'],
  ),
  mcq(
    'cozy.q.c1-exam-restore-late',
    bi(
      'RestoreJob базы `ledger` двадцать минут стоит в фазе Running без причины, а момент восстановления задан позже последних изменений в архиве. Что будет дальше при настройках по умолчанию?',
      'The RestoreJob of the `ledger` database has been in the Running phase with no reason for twenty minutes, and the recovery target time is later than the last changes in the archive. What happens next with the default settings?',
    ),
    options(
      [bi('Через 30 минут от начала задание станет Failed с причиной RecoveryTargetUnreachable', 'Thirty minutes after the start the job turns Failed with the reason RecoveryTargetUnreachable'), bi('До срока контроллер причину не пишет, а на сроке отмечает, что точки восстановления не достичь.', 'Before the deadline the controller writes no reason, and at the deadline it records that the recovery target cannot be reached.')],
      [bi('Задание сразу станет Failed, как только архив закончится', 'The job turns Failed at once as soon as the archive runs out'), bi('Контроллер ждёт до срока, потому что архив за это время ещё может пополниться.', 'The controller waits until the deadline, because the archive may still grow in the meantime.')],
      [bi('База восстановится на последний момент архива и станет Succeeded', 'The database is restored to the last moment of the archive and turns Succeeded'), bi('Точку восстановления контроллер не подменяет: если её не достичь, задание завершается неуспехом.', 'The controller does not swap the recovery target: if it cannot be reached, the job fails.')],
    ),
    ['cozy.restore-job'],
  ),
  mcq(
    'cozy.q.c1-exam-pending-rule',
    bi(
      'Правило с `for: 5m` выполняется уже три минуты. Что команда видит в Alerta тенанта?',
      'A rule with `for: 5m` has been true for three minutes. What does the team see in the tenant’s Alerta?',
    ),
    options(
      [bi('Пока ничего: правило находится в состоянии pending', 'Nothing yet: the rule is in the pending state'), bi('Оповещение уходит, только когда выражение остаётся истинным дольше `for`, так что ждать ещё две минуты.', 'The alert is sent only once the expression stays true longer than `for`, so two more minutes remain.')],
      [bi('Оповещение уровня warning с пометкой о трёх минутах', 'A warning alert with a note about three minutes'), bi('До истечения `for` оповещения нет ни на каком уровне.', 'Until `for` runs out there is no alert at any level.')],
      [bi('Оповещение, которое закроется, если условие пропадёт', 'An alert that resolves if the condition goes away'), bi('Закрыться может только сработавшее оповещение, а это правило ещё не сработало.', 'Only an alert that fired can resolve, and this rule has not fired yet.')],
    ),
    ['cozy.alert-rule'],
  ),
  mcq(
    'cozy.q.c1-exam-crashloop-logs',
    bi(
      'Под базы `ledger` перезапускается в состоянии CrashLoopBackOff. Где администратор тенанта прочтёт его журнал?',
      'A pod of the `ledger` database keeps restarting in the CrashLoopBackOff state. Where does the tenant administrator read its log?',
    ),
    options(
      [bi('На странице «Logs» консоли, выбрав этот под', 'On the console’s Logs page, with this pod picked'), bi('Журналы подов тенанту открыты только через консоль: прокси наблюдаемости проверяет права и отдаёт строки из VictoriaLogs.', 'Pod logs are open to a tenant only through the console: the observability proxy checks the permissions and returns lines from VictoriaLogs.')],
      [bi('Командой `kubectl logs --previous` в пространстве имён тенанта', 'With `kubectl logs --previous` in the tenant’s namespace'), bi('Подресурс `pods/log` не дан ни одному уровню тенанта, поэтому команда получит отказ.', 'The subresource `pods/log` is granted to no tenant level, so the command is rejected.')],
      [bi('На панели `db/cloudnativepg` в Grafana тенанта', 'On the `db/cloudnativepg` dashboard in the tenant’s Grafana'), bi('Панели показывают метрики, а строк журнала на них нет.', 'Dashboards show metrics and hold no log lines.')],
    ),
    ['cozy.console-logs'],
  ),
];

// ── quiz items from the module banks ──

const BANK: QuizItem[] = [...EXAM_QUIZ, ...M1_QUIZ, ...M2_QUIZ, ...M3_QUIZ, ...M4_QUIZ, ...M5_QUIZ, ...M6_QUIZ, ...M7_QUIZ, ...M8_QUIZ, ...M9_QUIZ, ...M10_QUIZ, ...M11_QUIZ, ...M12_QUIZ, ...FINAL_QUIZ];
const item = (id: string): QuizItem => {
  const x = BANK.find((q) => q.id === id);
  if (!x) throw new Error(`C1 exam: no quiz item ${id}`);
  return x;
};
const QUIZ_WEIGHT = 2;
const q = (id: string, pool: string): ExamTask => ({ id: id.replace('cozy.q.', 'q-'), weight: QUIZ_WEIGHT, pool, kind: 'quiz', item: item(id) });

/**
 * Eight quiz pools, one question each per variant, by the areas of the design.
 * Every pool holds only questions written for the exam (EXAM_QUIZ), with
 * situations the lessons never showed: with lesson questions next to them a
 * learner met a question already seen with its explanation in 60–71 % of the
 * draws, one of them in the self-check right before the exam (re-check round
 * 24.12.2026, ЗАД-3/2).
 */
export const QUIZ_POOLS: Record<string, string[]> = {
  'q-lifecycle-state': ['cozy.q.c1-exam-chart-check', 'cozy.q.c1-exam-bucket-green'],
  'q-lifecycle-change': ['cozy.q.c1-exam-third-replica', 'cozy.q.c1-exam-bigger-preset'],
  'q-cluster-order': ['cozy.q.c1-exam-no-workers', 'cozy.q.c1-exam-svc-kubeconfig'],
  'q-cluster-git': ['cozy.q.c1-exam-flux-tenant', 'cozy.q.c1-exam-secret-git'],
  'q-machines': ['cozy.q.c1-exam-new-disk', 'cozy.q.c1-exam-seed-no-restart'],
  'q-publish': ['cozy.q.c1-exam-redis-outside', 'cozy.q.c1-exam-require'],
  'q-backups': ['cozy.q.c1-exam-plan-cron', 'cozy.q.c1-exam-restore-late'],
  'q-obs': ['cozy.q.c1-exam-pending-rule', 'cozy.q.c1-exam-crashloop-logs'],
};

const TASKS: ExamTask[] = [
  lifecycleTask('life-ledger', 'ledger', 'billing'),
  lifecycleTask('life-invoices', 'invoices', 'cashier'),
  clusterTask('cluster-shop', 'shop'),
  clusterTask('cluster-portal', 'portal'),
  redisTask('redis-sessions', 'sessions', 'session:42'),
  redisTask('redis-carts', 'carts', 'cart:7'),
  kafkaTask('kafka-audit-7', 'journal', 7),
  kafkaTask('kafka-audit-3', 'trail', 3),
  vmTask('vm-billing', 'legacy-disk', 'billing'),
  vmTask('vm-payroll', 'payroll-disk', 'payroll'),
  publishTask('publish-analytics', 'analytics'),
  publishTask('publish-metrics', 'figures'),
  backupTask('backup-stock', 'stock'),
  backupTask('backup-prices', 'prices'),
  alertTask,
  revokedTask,
  ...Object.entries(QUIZ_POOLS).flatMap(([pool, ids]) => ids.map((id) => q(id, pool))),
];

export const C1_EXAM: Exam = {
  id: `${BLOCK}.exam`,
  block: BLOCK,
  title: bi('Экзамен курса «Cozystack для команд приложений»', 'Course exam: Cozystack for Application Teams'),
  intro: bi(
    'Экзамен идёт на свежей платформе Cozystack в этой вкладке, где для команды заведён тенант academy, а вы работаете его администратором. Восемь задач выполняются на платформе, и засчитывается её состояние: приложения, кластер, машины, резервные копии и оповещения, а не набранные команды. Три задачи критические, и без любой из них экзамен не сдан: база, которую нужно заказать и изменить без пересоздания, свой кластер с развёрнутым приложением и копия базы в бакет платформы. Одна задача выходит за пределы уроков и требует найти поле командой `kubectl explain`. Восемь вопросов из тестов модулей проверяют, как вы понимаете платформу. Когда вы сдадите практику, экзамен задаст ещё два вопроса «объясните»: они не приносят баллов, но показывают, готовы ли вы рассказать о платформе коллеге. Экзамен сдан при 70 баллах из 100 и всех критических задачах; пересдать его можно через сутки, и тогда в задачах будут другие имена.',
    'The exam runs on a fresh Cozystack platform in this tab, where the academy tenant is set up for the team and you act as its administrator. Eight tasks are done on the platform, and what counts is its state: applications, the cluster, machines, backups and alerts, not the commands you typed. Three tasks are critical, and you fail the exam if any one of them is not done: a database to order and change without recreating it, a cluster of your own with an application deployed in it, and a backup of a database in the platform’s bucket. One task goes beyond the lessons and asks you to find a field with `kubectl explain`. Eight questions from the module quizzes check how you understand the platform. When you submit the practice, the exam asks two more questions of the “explain” kind: they earn no points but show whether you are ready to tell a colleague about the platform. You pass with 70 points of 100 and every critical task; you can retake the exam after a day, and the tasks will then use other names.',
  ),
  story: bi(
    'В «Веллуме» команда «Заказы» запустила сервис, и руководитель передаёт вам задачи соседних команд, которые переходят на платформу. Финансам нужна база с отдельным читателем для аудиторов, фронтенду магазина — свой кластер, службе аудита — очередь событий с ограниченным сроком хранения, а старая программа расчёта переезжает на виртуальную машину. Аналитикам нужна база, доступная снаружи, а перед обновлением сервиса — резервная копия базы. В конце руководитель просит проверить, что команда узнаёт о сбоях раньше пользователей.',
    'At Vellum the Orders team has launched its service, and the lead hands you the tasks of neighboring teams that are moving to the platform. Finance needs a database with a separate reader for the auditors, the shop’s frontend needs a cluster of its own, the audit service needs an event queue with a limited retention, and the old billing program is moving to a virtual machine. The analysts need a database reachable from outside, and before the service is upgraded a database needs a backup. At the end the lead asks you to check that the team learns about failures before the users do.',
  ),
  minutes: 120,
  pass: 0.7,
  retakeHours: 24,
  allowedDocs: ['kubectl-explain', 'help'],
  tasks: TASKS,
  explain: [
    {
      id: 'e-credentials',
      pool: 'e-data',
      prompt: bi('«Зачем получать пароль базы через Credentials API, если можно один раз прописать его в сервис?» — спрашивает разработчик.', '“Why mint a database password through the Credentials API if we can put it into the service once?” a developer asks.'),
      keyPoints: [
        bi('у каждого пользователя Postgres есть объект Credential, и команда сама выдаёт и отзывает пароль через API, не заходя в саму базу', 'every Postgres user has a Credential object, and the team mints and revokes the password without access to the database itself'),
        bi('отзыв сразу закрывает новые подключения со старым паролем, поэтому пароль, который стал известен посторонним, больше не пускает в базу; сессии, открытые до отзыва, продолжают работать, и после утечки команда завершает их сама: выдаёт этому пользователю новый пароль, входит в базу как он и завершает остальные его сессии через `pg_terminate_backend`, а затем снова отзывает пароль', 'a revoke at once rejects new connections with the old password, so a leaked password no longer lets anyone in; sessions opened before the revoke keep working, and after a leak the team ends them itself: it mints a new password for that user, signs in as the user, ends the user’s other sessions with `pg_terminate_backend` and then revokes the password again'),
        bi('повторный `mint` для того же пользователя сразу заменяет его пароль, поэтому для смены пароля без простоя команда заранее добавляет в манифест базы второго пользователя `web2` с теми же ролями, что у `web`, выдаёт `web2` пароль запросом `mint`, записывает `web2` и новый пароль в Secret сервиса и перезапускает поды командой `kubectl rollout restart`, а пароль `web` отзывает запросом `revoke` только после того, как все поды вошли в базу как `web2`', 'a repeated `mint` for the same user replaces its password at once, so to change a password without downtime the team first adds a second user `web2` with the same roles as `web` to the database manifest, mints a password for `web2`, writes `web2` and the new password into the service’s Secret and restarts the pods with `kubectl rollout restart`, and revokes the password of `web` with a `revoke` request only once every pod has signed in as `web2`'),
      ],
    },
    {
      id: 'e-backup-replica',
      pool: 'e-data',
      prompt: bi('«У базы два экземпляра на разных серверах. Зачем нам ещё и резервные копии в бакете?» — спрашивает руководитель.', '“The database has two instances on different servers. Why do we need backups in a bucket as well?” the lead asks.'),
      keyPoints: [
        bi('реплика защищает от отказа сервера, но повторяет за основным экземпляром любую ошибку в данных', 'a replica protects against a server failure, but repeats any mistake in the data after the primary'),
        bi('резервная копия и архив журнала в бакете позволяют вернуть данные на момент до ошибки', 'a backup and the WAL archive in a bucket let you bring the data back to a moment before the mistake'),
        bi('восстанавливают в новую базу, чтобы не перезаписать рабочую, и проверяют восстановление заранее', 'you restore into a new database so as not to overwrite the production one, and you test the restore in advance'),
      ],
    },
    {
      id: 'e-own-cluster',
      pool: 'e-cluster',
      prompt: bi('«Зачем команде свой кластер Kubernetes, если платформа и так работает на Kubernetes?» — спрашивает коллега.', '“Why does the team need a Kubernetes cluster of its own if the platform already runs on Kubernetes?” a colleague asks.'),
      keyPoints: [
        bi('в тенанте платформы команда может только заказывать приложения каталога, а свои Deployment и журналы подов ей недоступны', 'in the platform tenant the team can only order catalog applications, and its own Deployments and pod logs are out of reach'),
        bi('в своём кластере команда становится администратором, поэтому может развернуть что угодно, читать журналы подов и ставить Flux', 'in its own cluster the team is the administrator: it deploys anything, reads logs and installs Flux'),
        bi('control plane кластера работает подами в тенанте, а узлы — виртуальными машинами, и всё это занимает квоту тенанта', 'the cluster’s control plane runs as pods in the tenant and its nodes as virtual machines, and all of it takes the tenant’s quota'),
      ],
    },
    {
      id: 'e-gitops',
      pool: 'e-cluster',
      prompt: bi('«Почему моя правка в кластере front пропала через минуту?» — спрашивает новый инженер.', '“Why did my change in the front cluster disappear a minute later?” a new engineer asks.'),
      keyPoints: [
        bi('приложение в кластере ведёт Flux, и его состояние задаёт репозиторий команды', 'Flux runs the application in the cluster, and its source of truth is the team’s repository'),
        bi('Kustomization на каждой сверке применяет состояние из Git и возвращает правки, сделанные в обход него', 'the Kustomization applies the state from Git at every reconciliation and reverts changes made bypassing it'),
        bi('менять приложение нужно коммитом, а на время аварии сверку можно приостановить командой `flux suspend`', 'the application is changed with a commit, and during an incident the reconciliation can be paused with `flux suspend`'),
      ],
    },
  ],
  inTab: {
    widget: 'cozystack.lab',
    props: { lab: 'c1.exam', mode: 'exam' },
    // The exam mode of the widget boots a fresh platform by itself (engine/cozystack-kw/lab.ts, mountExam): there are no machines to start.
    how: [
      bi('Платформа Cozystack выше запускается сама, как только начинается попытка, и когда она готова, над консолью появляются её три узла. Задания выполняйте в консоли или в терминале платформы, а переключаются они кнопками «Консоль» и «Терминал» над окном.', 'The Cozystack platform above starts by itself when the attempt begins, and once it is ready its three nodes appear above the console. Do the tasks in the platform’s console or terminal; the buttons “Console” and “Terminal” above the window switch between them.'),
      bi('Пункты в карточках отмечаются сами, как только платформа придёт в нужное состояние. Когда закончите, нажмите «Сдать практику» внизу страницы.', 'The items on the cards tick themselves as soon as the platform reaches the required state. When you are done, press “Submit the practical part” at the bottom of the page.'),
    ],
  },
};

export const C1_EXAMS: Exam[] = [C1_EXAM];
