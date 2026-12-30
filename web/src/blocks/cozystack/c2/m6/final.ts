// Module 6, the final lesson: a recap and the module test. Outputs are those
// of stand-c2-2026-12-24/03, workshop-2026-12-23/14, stand-luks-2026-12-24/04
// and 09 and workshop-labs-2026-12-24/01. The target question follows
// internal/backupcontroller/cnpgstrategy_controller.go:2021–2047 (major version)
// and :2596–2602 (users and databases from the backup); the storage question
// packages/system/backupstrategy-controller/values.yaml:77–96 and
// api/backups/v1alpha1/plan_types.go:66–79.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, finalTitle, mcq, moduleQuiz, options, S, src, text } from '../shared';

/** stand-c2-2026-12-24/03: the restore into the sibling's namespace. */
const SIB = `$ sleep 20; kubectl get restorejob -n tenant-c2rec-acme legacy-to-sib -o jsonpath='{.status.phase}  {.status.message}{"\\n"}'
Failed  target namespace "tenant-c2rec-orders" is not within tenant "tenant-c2rec-acme"; a cross-tenant restore is not allowed`;

export const M6_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c2-m6f-bug',
    kind: 'bugfind',
    prompt: bi('Этот план должен копировать базу Nordline каждую ночь в 01:00 по времени клиента, пояс UTC+3. Найдите строку с ошибкой.', 'This plan should back up Nordline’s database every night at 01:00 the customer’s time, zone UTC+3. Find the line with the mistake.'),
    lang: 'yaml',
    code: `apiVersion: backups.cozystack.io/v1alpha1
kind: Plan
metadata: {name: shop-nightly, namespace: tenant-vellum-nordline}
spec:
  applicationRef: {apiGroup: apps.cozystack.io, kind: Postgres, name: shop}
  backupClassName: cozy-default
  schedule:
    type: cron
    cron: "0 1 * * *"`,
    bug: [9],
    why: {
      9: bi('Расписание читается по UTC, и `0 1` запустит копию в 04:00 по времени клиента. Нужно расписание `0 22 * * *`.', 'The schedule is read in UTC, and `0 1` starts the backup at 04:00 the customer’s time. It should be `0 22 * * *`.'),
      6: bi('Класс `cozy-default` существует и копирует Postgres стратегией CloudNativePG.', 'The class `cozy-default` exists and backs up Postgres through CNPG.'),
      5: bi('Ссылка на приложение записана верно.', 'The reference to the application is written correctly.'),
    },
    concepts: ['cozy.backup-plan'],
  },
  mcq(
    'cozy.q.c2-m6f-sib',
    bi(`Администратор Nordline прислал этот вывод, в котором тенант Nordline называется \`acme\`, тенант «Веллума» — \`c2rec\`, а тенант «Заказов» — \`orders\`, и спрашивает, как всё же отдать копию машины команде «Заказы». Что ответить?\n\n\`\`\`\n${SIB}\n\`\`\``, `Nordline’s administrator sent this output, in which Nordline’s tenant is called \`acme\`, Vellum’s \`c2rec\` and Orders’ \`orders\`, and asks how he can still give the machine’s copy to the Orders team. What is the answer?\n\n\`\`\`\n${SIB}\n\`\`\``),
    options(
      [bi('Через платформу никак, потому что стратегия не пускает копию за границу тенанта', 'Not through the platform, because the strategy does not let a backup across the tenant boundary'), bi('Копию можно восстановить только в тенант Nordline или его потомков, например в `dev`.', 'A backup can be restored only into Nordline’s tenant or its descendants, such as `dev`.')],
      [bi('Выдать администратору Nordline права в тенанте «Заказов» и повторить восстановление', 'Give Nordline’s administrator rights in the Orders tenant and repeat the restore'), bi('Проверку делает стратегия по дереву тенантов, а не по правам пользователя.', 'The strategy makes the check by the tenant tree, not by the user’s rights.')],
      [bi('Заранее создать в «Заказах» пространство имён с тем же именем', 'Create a namespace of the same name in Orders beforehand'), bi('Пространство имён уже существует: стратегия отказала из-за границы тенанта, а не потому, что пространства имён нет.', 'The namespace exists; the refusal is about the tenant boundary, not about its absence.')],
    ),
    ['cozy.tenant-restore-boundary'],
  ),
  {
    id: 'cozy.q.c2-m6f-order',
    kind: 'order',
    prompt: bi('Расставьте по порядку состояния RestoreJob, которые платформа Cozystack 1.8.0 показала при восстановлении `shop` в пустую базу.', 'Put in order the RestoreJob states Cozystack 1.8.0 showed while restoring `shop` into an empty database.'),
    steps: [
      { id: 'running', text: bi('фаза `Running`, старый под базы завершается', 'Running, the old database pod terminating') },
      { id: 'purged', text: bi('`TargetPurged` с причиной `ClusterPurged`', '`TargetPurged` with the reason `ClusterPurged`') },
      { id: 'recovery', text: bi('под `full-recovery` работает и завершается', 'the `full-recovery` pod running and completing') },
      { id: 'done', text: bi('фаза `Succeeded` с причиной `RestoreCompletedCredentialsPending`', 'Succeeded with the reason `RestoreCompletedCredentialsPending`') },
    ],
    explain: bi('Восстановление очищает цель, записывает в неё данные копии отдельным подом и только потом запускает базу заново.', 'The restore purges the target, loads the backup into it with a separate pod and only then starts the database again.'),
    concepts: ['cozy.restore-target'],
  },
  {
    id: 'cozy.q.c2-m6f-match',
    kind: 'match',
    prompt: bi('Сопоставьте приложение с тем, что сохраняет его копия классом `cozy-default`.', 'Match each application with what its backup with the class `cozy-default` saves.'),
    pairs: [
      { id: 'kafka', left: bi('Kafka', 'Kafka'), right: bi('описания топиков без сообщений', 'topic descriptions without messages') },
      { id: 'rabbit', left: bi('RabbitMQ', 'RabbitMQ'), right: bi('пользователей, права и очереди без сообщений', 'users, permissions and queues without messages') },
      { id: 'redis', left: bi('Redis', 'Redis'), right: bi('снимок RDB', 'an RDB snapshot') },
      { id: 'fdb', left: bi('FoundationDB', 'FoundationDB'), right: bi('ничего, маршрута нет', 'nothing, there is no route') },
    ],
    explain: bi('Обещание клиенту сверяют не только со списком маршрутов, но и с тем, что каждая стратегия сохраняет в копию.', 'A promise to a customer is checked not only against the list of routes but also against what each strategy puts into a backup.'),
    concepts: ['cozy.backup-strategy', 'cozy.backup-class'],
  },
  {
    id: 'cozy.q.c2-m6f-fill',
    kind: 'fill-command',
    prompt: bi('Допишите RestoreJob, который восстановит машину `legacy` из копии `legacy-1` в тенант `dev` клиента Nordline.', 'Complete the RestoreJob that restores the machine `legacy` from the backup `legacy-1` into Nordline’s tenant `dev`.'),
    template: 'spec: {backupRef: {name: legacy-1}, options: {___: tenant-vellum-nordline-dev}}',
    answers: ['targetNamespace'],
    misconceptions: [
      { match: '^\\s*targetApplicationRef', why: bi('Поле `targetApplicationRef` выбирает приложение-цель, а пространство имён задаёт `options.targetNamespace`.', 'The field `targetApplicationRef` picks the target application, while the namespace is set by `options.targetNamespace`.') },
      { match: '^\\s*namespace', why: bi('Поле `namespace` в метаданных задаёт, где лежит сам RestoreJob, а он остаётся в пространстве имён клиента.', 'The `namespace` field in the metadata sets where the RestoreJob itself lives, and it stays in the customer’s namespace.') },
    ],
    explain: bi('Копия появится в `dev` с новым адресом и займёт квоту дочернего тенанта.', 'The copy appears in `dev` with a new address and takes the child tenant’s quota.'),
    concepts: ['cozy.tenant-restore-boundary'],
  },
  {
    id: 'cozy.q.c2-m6f-signs',
    kind: 'multi',
    prompt: bi('По каким признакам платформенная команда находит план или заказ копии, который не работает?', 'By which signs does the platform team find a plan or a backup order that does not work?'),
    options: [
      { id: 'jobs', text: bi('план давно не создавал новых BackupJob', 'the plan has not created new BackupJobs for a long time'), correct: true, why: bi('У плана нет статуса, поэтому главный признак неверного расписания — то, что план давно не создаёт новых BackupJob.', 'A plan has no status, so the main sign of a wrong schedule is that the plan has not created new BackupJobs for a long time.') },
      { id: 'log', text: bi('журнал `backup-controller` пишет «could not parse cron»', 'the `backup-controller` log writes “could not parse cron”'), correct: true, why: bi('Только журнал называет ошибку расписания.', 'Only the log names the schedule error.') },
      { id: 'class', text: bi('BackupJob с условием `BackupClassNotFound` и пустой фазой', 'a BackupJob with the condition `BackupClassNotFound` and an empty phase'), correct: true, why: bi('Так выглядит заказ с несуществующим классом.', 'This is what an order with a class that does not exist looks like.') },
      { id: 'status', text: bi('`Ready=False` в статусе плана', '`Ready=False` in the plan’s status'), why: bi('У плана нет статуса вовсе.', 'The plan has no status at all.') },
      { id: 'events', text: bi('события Warning о плане', 'Warning events about the plan'), why: bi('На платформе Cozystack 1.8.0 событий о плане не было.', 'There were no events about the plan on Cozystack 1.8.0.') },
    ],
    concepts: ['cozy.backup-plan', 'cozy.backup-job'],
  },
  mcq(
    'cozy.q.c2-m6f-target',
    bi('Почему удалённую базу `shop` заказывают заново с прежними значениями, а не с удобными новыми?', 'Why is the deleted database `shop` ordered again with the same values rather than with convenient new ones?'),
    options(
      [bi('Чтобы цель повторяла исходное приложение, копию которого восстанавливают', 'So that the target repeats the source application whose backup is restored'), bi('Восстановление записывает данные копии и переносит из неё пользователей и базы, а мажорную версию PostgreSQL, размер тома и пресет цель берёт из своего заказа. Поэтому заказ повторяет исходный по версии и пресету, том делают не меньше прежнего, и база возвращается прежней.', 'The restore loads the backup’s data and carries over its users and databases, while the target takes the PostgreSQL major version, volume size and preset from its own order. So the order repeats the source one in version and preset, the volume is made no smaller than before, and the database comes back as it was.')],
      [bi('Иначе API-сервер не примет заказ, у которого значения отличаются от копии', 'Otherwise the API server refuses an order whose values differ from the backup'), bi('API-сервер примет заказ с любыми допустимыми значениями, а дело в том, что база должна вернуться прежней.', 'The API server accepts an order with any valid values; the point is that the database has to come back as it was.')],
      [bi('Так копия загрузится в новую базу быстрее', 'That way the backup loads into the new database faster'), bi('Скорость загрузки копии от значений заказа не зависит, а прежние значения нужны, чтобы база вернулась такой же.', 'The backup’s load speed does not depend on the order’s values, and the same values are needed so that the database comes back the same.')],
    ),
    ['cozy.restore-target'],
  ),
  {
    id: 'cozy.q.c2-m6f-storage',
    kind: 'multi',
    prompt: bi('Nordline хочет записать в договор, что копии его приложений хранятся год. Что верно о копиях на платформе Cozystack 1.8.0 с настройками по умолчанию?', 'Nordline wants its contract to say that the backups of its applications are kept for a year. What is true about backups on a Cozystack 1.8.0 platform with default settings?'),
    options: [
      { id: 'bucket', text: bi('копии лежат в бакете `cozy-backups` хранилища SeaweedFS той же платформы', 'the backups live in the bucket `cozy-backups` of the SeaweedFS storage of the same platform'), correct: true, why: bi('Бакет заказывает сама платформа в тенанте `tenant-root`, и с потерей платформы копии пропадут. Внешний S3 задают значением `backupStorage` пакета платформы.', 'The platform itself orders the bucket in the tenant `tenant-root`, and with the platform lost the backups are lost too. An external S3 is set with the value `backupStorage` of the platform package.') },
      { id: 'plan', text: bi('объект Plan не удаляет старые копии', 'a Plan does not delete old backups'), correct: true, why: bi('У плана нет поля срока хранения, и он только создаёт BackupJob.', 'A plan has no retention field: it only creates BackupJobs.') },
      { id: 'cnpg', text: bi('архив Postgres стратегия CloudNativePG хранит 30\u00a0дней', 'the CNPG strategy keeps the Postgres archive for 30 days'), correct: true, why: bi('В стратегии `cozy-default-cnpg` задано `retentionPolicy: "30d"`, поэтому год по умолчанию не получится.', 'The strategy `cozy-default-cnpg` sets `retentionPolicy: "30d"`, so a year does not come by default.') },
      { id: 'year', text: bi('срок хранения задают полем `retention` плана', 'the retention is set with the plan’s field `retention`'), why: bi('Такого поля у плана в 1.8.0 нет, у него только `applicationRef`, `backupClassName` и `schedule`.', 'The 1.8.0 plan has no such field, only `applicationRef`, `backupClassName` and `schedule`.') },
      { id: 'tenant', text: bi('копии лежат в отдельном бакете в тенанте самого клиента', 'the backups live in a separate bucket in the customer’s own tenant'), why: bi('Стратегии класса `cozy-default` пишут в общий бакет платформы, а клиент видит только объекты Backup.', 'The strategies of the class `cozy-default` write into the platform’s shared bucket, and the customer sees only the Backup objects.') },
    ],
    concepts: ['cozy.backup-class', 'cozy.backup-plan', 'cozy.backup-strategy'],
  },
];

export const m6Final: Lesson = {
  id: `${BLOCK}.m6-final`,
  block: BLOCK,
  title: finalTitle(6),
  summary: bi('Тест модуля проверяет, что копирует класс `cozy-default`, как работают планы по UTC, как найти неработающий план и как восстановить удалённое приложение и копию машины в другой тенант.', 'The module quiz checks what the class `cozy-default` backs up, how plans work in UTC, how to find a plan that does not work and how to restore a deleted application and a machine’s copy into another tenant.'),
  introduces: [],
  uses: ['cozy.backup-strategy', 'cozy.restore-target', 'cozy.tenant-restore-boundary', 'cozy.backup-plan', 'cozy.backup-class', 'cozy.restore-job'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.backupClassDefault, S.planController, S.restoreJobTypes, S.veleroStrategy, S.backupDocs]),
  sections: [
    text(
      'recap',
      'В этом модуле вы вели резервное копирование как услугу. Класс `cozy-default` связывает двенадцать видов приложений со стратегиями, и всё, чего в нём нет, не копируется, а для Kafka и RabbitMQ копия хранит только описания. Планы читают расписание по UTC и не имеют статуса, поэтому их проверяют по новым BackupJob и журналу контроллера, а заказ с неверным классом пересоздают. Копии по умолчанию лежат в бакете `cozy-backups` той же платформы, и план их не удаляет. Удалённое приложение восстанавливают в заказанную заново пустую цель с прежними значениями, а копию машины в другое пространство имён того же тенанта или его потомков полем `options.targetNamespace`.',
      'In this module you ran backups as a service. The class `cozy-default` ties twelve application kinds to strategies, and whatever it lacks is not backed up, while for Kafka and RabbitMQ the backup keeps only descriptions. Plans read their schedule in UTC and have no status, so they are checked by new BackupJobs and the controller log, and an order with a wrong class is recreated. By default the backups live in the bucket `cozy-backups` of the same platform, and a plan does not delete them. A deleted application is restored into an empty target ordered again with the same values, and a machine’s copy into another namespace of the same tenant or its descendants with the field `options.targetNamespace`.',
      'review',
    ),
    moduleQuiz(6, M6_FINAL_QUIZ.map((q) => q.id)),
    text(
      'transfer',
      'Прежде чем идти дальше, посмотрите на копии своей платформы. Какие приложения клиентов не покрыты классом? Когда каждый план в последний раз создавал BackupJob? Когда команда в последний раз восстанавливала базу из копии? В следующем модуле вы научитесь видеть здоровье платформы целиком, а не по одному объекту.',
      'Before you go on, look at the backups of your own platform. Which customer applications does the class not cover? When did each plan last create a BackupJob? When did the team last restore a database from a backup? In the next module you will learn to see the platform’s health as a whole, not one object at a time.',
      'review',
    ),
  ],
};
