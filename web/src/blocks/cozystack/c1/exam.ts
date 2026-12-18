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
      `The team needs a PostgreSQL database \`${name}\` in tenant academy: two instances on \`2Gi\` volumes and the user \`${user}\`, who will administer the database \`${name}\`. When the database is ready, the data stops fitting: grow its volumes to \`3Gi\` and add the user \`audit\`, who only reads the database \`${name}\`. The database must not be recreated, and change the order with a full manifest or in the console, so as not to lose the users already set.`,
    ),
    ['cozy.application', 'cozy.pg-users', 'cozy.resources-preset'],
    [
      goal('pg-users', bi(`Postgres \`${name}\` из двух экземпляров с пользователями \`${user}\` (администратор) и \`audit\` (читатель).`, `Postgres \`${name}\` with two instances and the users \`${user}\` (administrator) and \`audit\` (reader).`), (c) => {
        const a = pg(c);
        const roles = (a?.spec.databases as Record<string, { roles?: { admin?: string[]; readonly?: string[] } }> | undefined)?.[name]?.roles;
        return !!a && Number(a.spec.replicas) === 2 && !!users(c)[user] && !!users(c).audit && !!roles?.admin?.includes(user) && !!roles?.readonly?.includes('audit');
      }, [
        { if: (c) => !!pg(c) && !users(c)[user], say: bi(`У базы \`${name}\` нет пользователя \`${user}\`: если вы меняли заказ коротким манифестом, \`kubectl apply\` убрал пользователей, которых в нём не было.`, `The database \`${name}\` has no user \`${user}\`: if you changed the order with a short manifest, \`kubectl apply\` removed the users it left out.`) },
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
      `Фронтенду нужен собственный кластер Kubernetes \`${name}\` с группой рабочих узлов из двух машин \`u1.medium\`. Кластер займёт около 17 процессоров квоты тенанта. Группу узлов в Cozystack 1.8.0 заказывает только уровень \`super-admin\` тенанта, поэтому для неё переключитесь на роль \`dana@example.org\`. Когда кластер будет готов, разверните в его пространстве имён \`default\` Deployment \`web\` из двух подов с образом \`nginx:1.27\`.`,
      `The frontend needs a Kubernetes cluster of its own, \`${name}\`, with a group of two \`u1.medium\` worker machines. The cluster takes about 17 CPUs of the tenant’s quota. In Cozystack 1.8.0 only the tenant’s \`super-admin\` level orders a node group, so switch to \`dana@example.org\` for it. When the cluster is ready, deploy Deployment \`web\` with two pods of the image \`nginx:1.27\` in its namespace \`default\`.`,
    ),
    ['cozy.tenant-kubernetes', 'cozy.kubernetes-nodes', 'cozy.cluster-kubeconfig'],
    [
      goal('cluster', bi(`Кластер \`${name}\` готов, и в нём два готовых узла.`, `Cluster \`${name}\` is ready with two ready nodes.`), (c) => app(c, 'Kubernetes', name)?.ready?.status === 'True' && cl(c)?.controlPlane === 'Ready' && (cl(c)?.nodes.filter((n) => n.ready).length ?? 0) >= 2, [
        { if: (c) => c.apps.some((a) => a.kind === 'KubernetesNodes' && a.ns === NS && a.spec.cluster === name && !a.name.startsWith(`${name}-`)), say: bi(`Группа узлов кластера должна называться \`${name}-<группа>\`, иначе чарт откажется её устанавливать.`, `A node group of the cluster must be named \`${name}-<group>\`, or the chart refuses to install it.`) },
      ]),
      goal('web', bi('В пространстве имён `default` кластера работает Deployment `web` из двух готовых подов.', 'Deployment `web` with two ready pods runs in the cluster’s namespace `default`.'), (c) => !!cl(c)?.inside.deployments.some((d) => d.name === 'web' && d.ns === 'default' && d.ready >= 2)),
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
    `The service needs a Redis cache \`${name}\` with two data instances. When it is ready, write the key \`${key}\` into it with the client \`redis-cli\`, using the password from the application’s secret.`,
  ),
  ['cozy.redis-sentinel', 'cozy.app-credentials-secret'],
  [
    goal('redis', bi(`Redis \`${name}\` из двух экземпляров готов, и в нём есть ключ \`${key}\`.`, `Redis \`${name}\` with two instances is ready and holds the key \`${key}\`.`), (c) =>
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
      `Службе аудита нужна очередь Kafka \`${name}\` с топиком \`audit\` из трёх разделов и трёх копий, в котором события хранятся ${daysRu} и потом удаляются. Как задать срок хранения топика, в курсе не разбиралось: найдите поле в схеме приложения Kafka командой \`kubectl explain\`, а нужный параметр — в документации Kafka (срок задаётся в миллисекундах). Приложение должно перейти в состояние Ready.`,
      `The audit service needs a Kafka queue \`${name}\` with the topic \`audit\` of three partitions and three copies, which keeps events for ${daysEn} and then deletes them. The course did not cover how to set a topic’s retention: find the field in the Kafka application schema with \`kubectl explain\`, and the parameter in the Kafka documentation (the period is set in milliseconds). The application must become Ready.`,
    ),
    ['cozy.kafka', 'cozy.kafka-partition'],
    [
      goal('topic', bi(`В Kafka \`${name}\` есть топик \`audit\` (три раздела, три копии) со сроком хранения ${daysRu}, и приложение готово.`, `Kafka \`${name}\` has the topic \`audit\` (three partitions, three copies) with a retention of ${daysEn}, and the application is ready.`), (c) => {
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
      `Старой программе расчёта нужна виртуальная машина. Создайте диск \`${disk}\` размером \`1Gi\` из образа CirrOS по ссылке \`${CIRROS}\` в классе хранения, который позволит машине пережить обслуживание узла, и машину \`${vm}\` с типом экземпляра \`u1.small\`, профилем \`cirros\` и этим диском. Машина должна работать на одном из узлов.`,
      `The old billing program needs a virtual machine. Create the \`1Gi\` disk \`${disk}\` from the CirrOS image at \`${CIRROS}\` in the storage class that lets a machine survive node maintenance, and the machine \`${vm}\` with instance type \`u1.small\`, profile \`cirros\` and this disk. The machine must run on one of the nodes.`,
    ),
    ['cozy.vmdisk', 'cozy.vminstance', 'cozy.storage-class-local-replicated'],
    [
      goal('disk', bi(`Диск \`${disk}\` в классе \`replicated\` наполнен и готов.`, `Disk \`${disk}\` in class \`replicated\` is filled and ready.`), (c) => ok(d(c)) && ((d(c)?.spec.storageClass as string | undefined) || 'replicated') === 'replicated', [
        { if: (c) => d(c)?.spec.storageClass === 'local', say: bi('Диск в классе `local` лежит на одном узле, и машина не сможет уйти с него живой миграцией.', 'A disk in the `local` class sits on one node, and the machine cannot leave it by live migration.') },
      ]),
      goal('vm', bi(`Машина \`${vm}\` с типом \`u1.small\` и диском \`${disk}\` готова и работает.`, `Machine \`${vm}\` with type \`u1.small\` and disk \`${disk}\` is ready and running.`), (c) => {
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
        return ok(app(c, 'Postgres', name)) && !!s && c.typed.some((t) => t.exit === 0 && /^(\S+=\S+\s+)*psql\b/.test(t.line) && s.addresses.some((ip) => t.line.includes(ip)));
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
    `Перед обновлением сервиса нужна копия базы. Закажите Postgres \`${name}\` из одного экземпляра так, чтобы его копии уходили в системный бакет платформы, и закажите разовую копию по классу \`cozy-default\`. Копия должна быть готова.`,
    `Before the service is upgraded, the database needs a backup. Order Postgres \`${name}\` with one instance so that its backups go to the platform’s system bucket, and order a one-off backup with the class \`cozy-default\`. The backup must be ready.`,
  ),
  ['cozy.backup-class', 'cozy.backup-job', 'cozy.wal-archive'],
  [
    goal('backup', bi(`Копия Postgres \`${name}\` готова (Backup в состоянии Ready).`, `A backup of Postgres \`${name}\` is ready (Backup in the state Ready).`), (c) => !!c.backups?.some((b) => b.kind === 'Backup.backups.cozystack.io' && b.namespace === NS && b.app === name && b.phase === 'Ready'), [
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
    'Команда хочет убедиться, что узнает о заторе в базе раньше пользователей. Смоделируйте в любой базе Postgres тенанта забытую транзакцию, за блокировкой которой встают в очередь сотни клиентов команды `load`, и дождитесь, пока в Alerta тенанта сработает правило CloudNativePG BackendsWaiting. Учтите, что правило срабатывает, когда ждут больше 300 соединений, а база по умолчанию принимает только 100.',
    'The team wants to make sure it learns about a jam in a database before the users do. In any Postgres database of the tenant, model a forgotten transaction behind whose lock hundreds of clients of the command `load` queue up, and wait until the CloudNativePG rule BackendsWaiting fires in the tenant’s Alerta. Keep in mind that the rule fires when more than 300 connections wait, while the database accepts only 100 by default.',
  ),
  ['cozy.alert-rule', 'cozy.alerta', 'cozy.tenant-monitoring'],
  [goal('fired', bi('На базе тенанта сработало правило BackendsWaiting.', 'The rule BackendsWaiting fired on a database of the tenant.'), (c) => !!c.alerts?.some((a) => a.ns === NS && a.rule === 'BackendsWaiting' && !!a.firedAt))],
  { pool: 'obs' },
);

const revokedTask: ExamTask = real(
  'obs-revoked',
  8,
  bi(
    'Сервис внезапно перестал входить в базу. Смоделируйте этот сбой: закажите Postgres с пользователем, выпустите ему пароль, войдите с ним, затем отзовите пароль и попробуйте войти снова. Найдите отказ в журналах базы в консоли.',
    'The service suddenly stopped signing in to the database. Model this failure: order a Postgres with a user, mint a password for the user, sign in with it, then revoke the password and try to sign in again. Find the refusal in the database’s logs in the console.',
  ),
  ['cozy.credential', 'cozy.console-logs'],
  [
    goal('refused', bi('Пароль пользователя Postgres отозван, и вход с ним получил отказ.', 'A Postgres user’s password is revoked, and a sign-in with it was refused.'), (c) =>
      !!c.credentials?.some((x) => x.ns === NS && x.state === 'Revoked' && x.connections.some((a) => a.result === 'ok') && x.connections.some((a) => a.result !== 'ok'))),
    goal('logs', bi('Вы открыли журналы тенанта в консоли.', 'You opened the tenant’s logs in the console.'), (c) => !!c.logs?.some((l) => l.ns === NS)),
  ],
  { pool: 'obs' },
);

// ── quiz items from the module banks ──

const BANK: QuizItem[] = [...M1_QUIZ, ...M2_QUIZ, ...M3_QUIZ, ...M4_QUIZ, ...M5_QUIZ, ...M6_QUIZ, ...M7_QUIZ, ...M8_QUIZ, ...M9_QUIZ, ...M10_QUIZ, ...M11_QUIZ, ...M12_QUIZ, ...FINAL_QUIZ];
const item = (id: string): QuizItem => {
  const x = BANK.find((q) => q.id === id);
  if (!x) throw new Error(`C1 exam: no quiz item ${id}`);
  return x;
};
const QUIZ_WEIGHT = 2;
const q = (id: string, pool: string): ExamTask => ({ id: id.replace('cozy.q.', 'q-'), weight: QUIZ_WEIGHT, pool, kind: 'quiz', item: item(id) });

/** Eight quiz pools, one question each per variant, by the areas of the design. */
export const QUIZ_POOLS: Record<string, string[]> = {
  'q-lifecycle-state': ['cozy.q.c1-m2f-conditions', 'cozy.q.c1-m2f-events', 'cozy.q.c1-doors-revert'],
  'q-lifecycle-change': ['cozy.q.c1-preset-headroom', 'cozy.q.c1-lab-change-shrink', 'cozy.q.c1-final-partial-apply'],
  'q-cluster-order': ['cozy.q.c1-m9-poolname', 'cozy.q.c1-m9-quota', 'cozy.q.c1-final-kubeconfig'],
  'q-cluster-git': ['cozy.q.c1-m11-drift', 'cozy.q.c1-m11-prune', 'cozy.q.c1-m11f-suspend'],
  'q-machines': ['cozy.q.c1-m8-restart', 'cozy.q.c1-m8-portlist', 'cozy.q.c1-m8-cloud-init'],
  'q-publish': ['cozy.q.c1-m10-503', 'cozy.q.c1-m10f-lb', 'cozy.q.c1-m10-sslmode'],
  'q-backups': ['cozy.q.c1-m7-replica', 'cozy.q.c1-final-backup-pending', 'cozy.q.c1-m6-keys'],
  'q-obs': ['cozy.q.c1-m12-alerta', 'cozy.q.c1-m12-logs-where', 'cozy.q.c1-final-symptoms'],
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
    'Экзамен идёт на свежей платформе Cozystack в этой вкладке, где для команды заведён тенант academy, а вы работаете его администратором. Восемь задач выполняются на платформе, и засчитывается её состояние: приложения, кластер, машины, копии и оповещения, а не набранные команды. Три задачи критические, и без любой из них экзамен не сдан: база, которую нужно заказать и изменить без пересоздания, свой кластер с развёрнутым приложением и копия базы в бакет платформы. Одна задача выходит за пределы уроков и требует найти поле командой `kubectl explain`. Восемь вопросов из тестов модулей проверяют, как вы понимаете платформу. Когда вы сдадите практику, экзамен задаст ещё два вопроса «объясните»: они не приносят баллов, но показывают, готовы ли вы рассказать о платформе коллеге. Экзамен сдан при 70 баллах из 100 и всех критических задачах; пересдать его можно через сутки, и тогда в задачах будут другие имена.',
    'The exam runs on a fresh Cozystack platform in this tab, where tenant academy is set up for the team and you act as its administrator. Eight tasks are done on the platform, and what counts is its state: applications, the cluster, machines, backups and alerts, not the commands you typed. Three tasks are critical, and the exam fails without any of them: a database to order and change without recreating it, a cluster of your own with an application deployed in it, and a backup of a database in the platform’s bucket. One task goes beyond the lessons and asks you to find a field with `kubectl explain`. Eight questions from the module quizzes check how you understand the platform. When you submit the practice, the exam asks two more questions of the “explain” kind: they earn no points but show whether you are ready to tell a colleague about the platform. You pass with 70 points of 100 and every critical task; you can retake the exam after a day, and the tasks will then use other names.',
  ),
  story: bi(
    'В «Веллуме» команда «Заказы» запустила сервис, и руководитель передаёт вам задачи соседних команд, которые переходят на платформу. Финансам нужна база с отдельным читателем для аудиторов, фронтенду магазина — свой кластер, службе аудита — очередь событий с ограниченным сроком хранения, а старая программа расчёта переезжает на виртуальную машину. Аналитикам нужна база, доступная снаружи, а перед обновлением сервиса — копия базы. В конце руководитель просит проверить, что команда узнаёт о сбоях раньше пользователей.',
    'At Vellum the Orders team has launched its service, and the lead hands you the tasks of neighbouring teams that are moving to the platform. Finance needs a database with a separate reader for the auditors, the shop’s frontend needs a cluster of its own, the audit service needs an event queue with a limited retention, and the old billing program is moving to a virtual machine. The analysts need a database reachable from outside, and before the service is upgraded a database needs a backup. At the end the lead asks you to check that the team learns about failures before the users do.',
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
        bi('отзыв сразу закрывает вход со старым паролем, поэтому утёкший пароль перестаёт работать', 'a revoke closes sign-in with the old password at once, so a leaked password stops working'),
        bi('смену пароля без простоя делают так: выпустить новый, переключить сервис, только потом отозвать старый', 'a password change without downtime goes like this: mint a new one, switch the service, and only then revoke the old one'),
      ],
    },
    {
      id: 'e-backup-replica',
      pool: 'e-data',
      prompt: bi('«У базы два экземпляра на разных серверах. Зачем нам ещё и копии в бакете?» — спрашивает руководитель.', '“The database has two instances on different servers. Why do we need backups in a bucket as well?” the lead asks.'),
      keyPoints: [
        bi('реплика защищает от отказа сервера, но повторяет за основным экземпляром любую ошибку в данных', 'a replica protects against a server failure, but repeats any mistake in the data after the primary'),
        bi('копия и архив журнала в бакете позволяют вернуть данные на момент до ошибки', 'a backup and the WAL archive in a bucket let you bring the data back to a moment before the mistake'),
        bi('восстанавливают в новую базу, чтобы не затереть рабочую, и проверяют восстановление заранее', 'you restore into a new database so as not to overwrite the working one, and you test the restore in advance'),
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
      prompt: bi('«Почему моя правка в кластере front пропала через минуту?» — спрашивает новый инженер.', '“Why did my change in cluster front disappear a minute later?” a new engineer asks.'),
      keyPoints: [
        bi('приложение в кластере ведёт Flux, и источник правды для него — репозиторий команды', 'Flux runs the application in the cluster, and its source of truth is the team’s repository'),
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
      bi('Пункты в карточках отмечаются сами, как только платформа придёт в нужное состояние. Когда закончите, нажмите «Сдать практику» внизу страницы.', 'The items on the cards tick themselves as soon as the platform reaches the required state. When you are done, press “Submit the practice” at the bottom of the page.'),
    ],
  },
};

export const C1_EXAMS: Exam[] = [C1_EXAM];
