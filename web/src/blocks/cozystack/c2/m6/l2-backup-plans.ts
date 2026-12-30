// Module 6, lesson 2 «Планы клиентов». A Plan's cron is read in UTC
// (workshop-2026-12-23/14-plan-utc: "35 0 * * *" gave the BackupJob
// orders-nightly-29967875 at 00:35:00Z); a Plan keeps no status even when it
// works (14: empty status); a Plan with an hour of 25 is accepted, gets no
// status and no events, and only the controller log says "end of range (25)
// above maximum (23)" (stand-luks-2026-12-24/09;
// internal/backupcontroller/plan_controller.go); a BackupJob with a class that
// does not exist stays Ready=False BackupClassNotFound with an empty phase and
// no events, the class is immutable, and the way out is to delete and recreate
// (workshop-labs-2026-12-24/01; api/backups/v1alpha1/backupjob_types.go).
// A Plan has no retention field (api/backups/v1alpha1/plan_types.go:66–79:
// applicationRef, backupClassName, schedule); retention exists only where a
// strategy carries it: CNPG retentionPolicy "30d"
// (packages/system/backupstrategy-controller/templates/strategy-cnpg-default.yaml:22),
// Velero ttl 720h (strategy-velero-vminstance-default.yaml:57,
// strategy-velero-vmdisk-default.yaml:44); the other strategies set none and
// the documentation v1.8 (operations/services/backup-classes.md) advises an
// S3 lifecycle rule on cozy-backups.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, mcq, options, quiz, S, src, summary, text } from '../shared';

export const PLANS_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c2-plan-utc',
    kind: 'fill-command',
    prompt: bi('Nordline просит копировать базу каждую ночь в 02:00 по своему времени, а его часовой пояс UTC+3. Допишите расписание плана.', 'Nordline asks to back up its database every night at 02:00 local time, and its time zone is UTC+3. Complete the plan’s schedule.'),
    template: 'schedule: {type: cron, cron: "___"}',
    answers: ['0 23 * * *'],
    misconceptions: [
      { match: '^\\s*0 2 ', why: bi('Расписание плана читается по UTC, и `0 2` запустит копию в 05:00 по времени клиента.', 'A plan’s schedule is read in UTC, and `0 2` starts the backup at 05:00 customer time.') },
      { match: '^\\s*0 5 ', why: bi('Три часа нужно вычесть, а не прибавить, потому что время клиента опережает UTC.', 'Three hours are subtracted, not added, because the customer’s time is ahead of UTC.') },
    ],
    explain: bi('02:00 в поясе UTC+3 соответствует 23:00 по UTC предыдущего дня.', '02:00 in UTC+3 is 23:00 UTC of the previous day.'),
    concepts: ['cozy.backup-plan'],
  },
  mcq(
    'cozy.q.c2-plan-bad-cron',
    bi('Клиент создал план с расписанием `0 25 * * *`. Как платформенная команда заметит ошибку?', 'A customer created a plan with the schedule `0 25 * * *`. How does the platform team notice the mistake?'),
    options(
      [bi('По тому, что BackupJob плана не появляются, и по журналу контроллера', 'By the plan’s BackupJobs not appearing, and by the controller log'), bi('План принят, статуса и событий у него нет, а ошибку «end of range (25) above maximum (23)» пишет только журнал `backup-controller`.', 'The plan is accepted, it has no status and no events, and only the `backup-controller` log writes the error “end of range (25) above maximum (23)”.')],
      [bi('По отказу `kubectl apply`', 'By `kubectl apply` refusing'), bi('API-сервер расписание не проверяет и создаёт план.', 'The API server does not check the schedule and creates the plan.')],
      [bi('По условию `Ready=False` с причиной `InvalidSchedule` в статусе объекта плана', 'By the `Ready=False` condition with the reason `InvalidSchedule` in the plan’s status'), bi('Статуса у плана нет вовсе, даже у плана с верным расписанием.', 'The plan has no status at all, even a plan with a valid schedule.')],
    ),
    ['cozy.backup-plan'],
  ),
  mcq(
    'cozy.q.c2-plan-wrong-class',
    bi('BackupJob Nordline с `backupClassName: default` остаётся с условием `BackupClassNotFound`. Как его исправить?', 'Nordline’s BackupJob with `backupClassName: default` hangs with the condition `BackupClassNotFound`. How is it fixed?'),
    options(
      [bi('Удалить BackupJob и создать заново с `cozy-default`', 'Delete the BackupJob and create it again with `cozy-default`'), bi('Поле `backupClassName` нельзя менять после создания, поэтому заказ пересоздают.', 'The field `backupClassName` cannot be changed after creation, so the order is recreated.')],
      [bi('Поправить класс через `kubectl patch`', 'Fix the class with `kubectl patch`'), bi('API-сервер отклонит правку сообщением «backupClassName is immutable».', 'The API server refuses the edit with the message “backupClassName is immutable”.')],
      [bi('Подождать, пока платформа закончит загрузку и создаст класс `default`', 'Wait until the platform finishes bootstrapping and creates the `default` class'), bi('Сообщение упоминает загрузку платформы, но класса `default` нет, и через минуту условие было тем же.', 'The message mentions bootstrapping, but there is no class `default`, and a minute later the condition was the same.')],
    ),
    ['cozy.backup-job', 'cozy.backup-class'],
  ),
];

/** workshop-2026-12-23/14-plan-utc: the plan at 00:35 and the job it made. */
const UTC = `$ date -u
Thu Dec 24 12:32:02 AM UTC 2026

$ cat plan.yaml
apiVersion: backups.cozystack.io/v1alpha1
kind: Plan
metadata:
  name: orders-nightly
  namespace: tenant-cozycourse
spec:
  applicationRef:
    apiGroup: apps.cozystack.io
    kind: Postgres
    name: orders
  backupClassName: cozy-default
  schedule:
    type: cron
    cron: "35 0 * * *"

$ kubectl get backupjobs.backups.cozystack.io -n tenant-cozycourse -o custom-columns=NAME:.metadata.name,CREATED:.metadata.creationTimestamp,PHASE:.status.phase
NAME                      CREATED                PHASE
orders-adhoc              2026-12-23T23:55:11Z   Succeeded
orders-nightly-29967875   2026-12-24T00:35:00Z   Succeeded

$ kubectl get plans.backups.cozystack.io -n tenant-cozycourse orders-nightly -o yaml | sed -n '/^status:/,$p'`;

/** stand-luks-2026-12-24/09: a plan with an hour of 25, cut to the error field of the log. */
const BAD = `$ kubectl get plans.backups.cozystack.io -n tenant-cozystand-academy orders-nightly -o jsonpath='{.status}{"\\n"}'


$ kubectl get events -n tenant-cozystand-academy --field-selector involvedObject.kind=Plan
No resources found in tenant-cozystand-academy namespace.

$ kubectl logs -n cozy-backup-controller deploy/backup-controller --since=2m | grep -i -E 'orders-nightly|cron' | cut -c1-700 | tail -5
Found 2 pods, using pod/backup-controller-565c9958cf-5bhzq
{"level":"error","ts":"2026-12-24T07:39:38Z","msg":"could not parse cron","controller":"plan","controllerGroup":"backups.cozystack.io","controllerKind":"Plan","Plan":{"name":"orders-nightly","namespace":"tenant-cozystand-academy"},"namespace":"tenant-cozystand-academy","name":"orders-nightly","reconcileID":"0013c1d8-ae69-4840-9cb6-d34d89b8910d","cron":"0 25 * * *","error":"end of range (25) above maximum (23): 25","stacktrace":"github.com/cozystack/cozystack/internal/backupcontroller.(*PlanReconciler).Reconcile\\n\\t/workspace/internal/backupcontroller/plan_controller.go:52\\nsigs.k8s.io/controller-runtime/pkg/internal/controller.(*Controller[...]).Reconcile\\n\\t/go/pkg/mod/sigs.k8s.io/controlle
# …`;

/** workshop-labs-2026-12-24/01: a BackupJob with a class that does not exist. */
const CLASS = `$ kubectl get backupjobs.backups.cozystack.io -n tenant-labrun orders-adhoc -o jsonpath='{range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{"\\n"}{end}' --as=erin@example.org --as-group=tenant-labrun-admin --as-group=system:authenticated
Ready=False BackupClassNotFound: BackupClass "default" not found; the platform may still be bootstrapping

$ kubectl patch backupjobs.backups.cozystack.io -n tenant-labrun orders-adhoc --type=merge -p '{"spec":{"backupClassName":"cozy-default"}}' --as=erin@example.org --as-group=tenant-labrun-admin --as-group=system:authenticated
The BackupJob "orders-adhoc" is invalid: spec.backupClassName: Invalid value: "string": backupClassName is immutable
[exit code 1]`;

export const backupPlans: Lesson = {
  id: `${BLOCK}.backup-plans`,
  block: BLOCK,
  title: bi('Планы копирования клиентов и как найти неработающий план', 'Customers’ backup plans and how to find one that does not work'),
  summary: bi(
    'Расписание плана Plan читается по UTC, и время клиента пересчитывают. Статуса у плана нет, поэтому план с неверным расписанием заметен только по двум признакам: он не создаёт BackupJob, а журнал контроллера пишет ошибку разбора расписания. BackupJob с несуществующим классом остаётся с условием `BackupClassNotFound`, а исправляют его пересозданием.',
    'A Plan’s schedule is read in UTC, and the customer’s time is converted. A plan has no status, so a plan with a wrong schedule shows itself in only two ways: it creates no BackupJobs, and the controller log reports a schedule parse error. A BackupJob with a class that does not exist stays with the condition `BackupClassNotFound`, and it is fixed by recreating it.',
  ),
  introduces: [],
  uses: ['cozy.backup-plan', 'cozy.backup-job', 'cozy.backup-class'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.planController, S.backupJobTypes, S.cronUtc, S.backupDocs]),
  sections: [
    text(
      'hook',
      'Nordline заказал ночные копии на 02:00 и через неделю обнаружил, что копии делаются в 05:00, а у его соседа по платформе план не сделал ни одной копии за месяц, хотя никто не видел ошибок. Обе истории касаются планов, за которыми платформенная команда должна следить.',
      'Nordline ordered nightly backups at 02:00 and a week later found the backups being made at 05:00, while another customer on the platform had a plan that made not a single backup in a month, although nobody saw any errors. Both stories are about plans the platform team has to watch.',
      'hook',
    ),
    text(
      'utc',
      'План Plan создаёт BackupJob по расписанию cron, и контроллер читает это расписание по UTC, как часы подов и время в API. На платформе Cozystack 1.8.0 план с расписанием `35 0 * * *` создал BackupJob в 00:35:00 по UTC. Клиент же называет время по своему поясу, поэтому его пересчитывают: 02:00 в поясе UTC+3 становится `0 23 * * *`. Заметьте пустой статус плана в конце вывода: он ещё понадобится:',
      'A Plan creates BackupJobs on a cron schedule, and the controller reads that schedule in UTC, like the pods’ clocks and the time in the API. On Cozystack 1.8.0 a plan with the schedule `35 0 * * *` created a BackupJob at 00:35:00 UTC. The customer, however, names the time in their own zone, so it is converted: 02:00 in UTC+3 becomes `0 23 * * *`. Note the plan’s empty status at the end of the output; it will matter later:',
    ),
    figure('utc-out', UTC),
    quiz('check-utc', 'cozy.q.c2-plan-utc'),
    text(
      'keep',
      'План только создаёт BackupJob и никогда не удаляет старые копии: в объекте Plan в Cozystack 1.8.0 нет поля срока хранения, у него есть только `applicationRef`, `backupClassName` и `schedule`. Историю копий ограничивает сама стратегия, и делают это не все. Стратегия CloudNativePG хранит архив Postgres 30\u00a0дней (`retentionPolicy: "30d"`), а стратегии Velero хранят копии машин и дисков 720 часов (`ttl: 720h`). У остальных стратегий класса `cozy-default`, в том числе у Redis, RabbitMQ и etcd, срока хранения нет, и с каждым ночным запуском общий бакет копий растёт без предела. Поэтому платформенная команда сама следит за заполнением бакета, удаляет устаревшие объекты Backup и задаёт для бакета правило жизненного цикла S3, как советует документация 1.8.',
      'A plan only creates BackupJobs and never deletes old backups: the 1.8.0 Plan object has no retention field, only `applicationRef`, `backupClassName` and `schedule`. The history of backups is bounded by the strategy itself, and not every strategy does it. The CloudNativePG strategy keeps the Postgres archive for 30 days (`retentionPolicy: "30d"`), and the Velero strategies keep machine and disk backups for 720 hours (`ttl: 720h`). The other strategies of the class `cozy-default`, Redis, RabbitMQ and etcd among them, have no retention, and a nightly plan grows the shared backup bucket without limit. So the platform team itself watches how full the bucket is, deletes outdated Backup objects and sets an S3 lifecycle rule on the bucket, as the 1.8 documentation advises.',
    ),
    text(
      'bad-cron',
      'Статуса у плана нет даже тогда, когда он работает, поэтому по самому плану неверное расписание не видно. План с часом 25 API-сервер принял, условий и событий у него не появилось, и только журнал `backup-controller` каждые несколько секунд писал «could not parse cron». Для платформенной команды такой план заметен по двум признакам: он не создаёт BackupJob, а журнал контроллера пишет ошибку разбора расписания. Поэтому планы проверяют по времени последнего созданного ими BackupJob, а не по статусу:',
      'A plan has no status even when it works, so the plan itself does not show a wrong schedule. The API server accepted a plan with an hour of 25, no conditions or events appeared on it, and only the `backup-controller` log wrote “could not parse cron” every few seconds. For the platform team such a plan shows two signs: it creates no BackupJobs, and the controller’s log reports a schedule parse error. So plans are checked by the time of the last BackupJob they created, not by status:',
    ),
    figure('bad-cron-out', BAD),
    quiz('check-bad-cron', 'cozy.q.c2-plan-bad-cron'),
    text(
      'class',
      'Ошибка в имени класса видна лучше. BackupJob с `backupClassName: default` получил условие `Ready=False` с причиной `BackupClassNotFound`, пустую фазу и ни одного события. Сообщение упоминает загрузку платформы, но класс так и не появится. Поле `backupClassName` нельзя менять после создания, поэтому заказ удаляют и создают заново с классом `cozy-default`:',
      'A mistake in the class name shows better. A BackupJob with `backupClassName: default` got the condition `Ready=False` with the reason `BackupClassNotFound`, an empty phase and no events at all. The message mentions the platform bootstrapping, but the class will never appear. The field `backupClassName` cannot be changed after creation, so the order is deleted and created again with the class `cozy-default`:',
    ),
    figure('class-out', CLASS),
    quiz('check-class', 'cozy.q.c2-plan-wrong-class'),
    summary(
      'Расписание плана Plan читается по UTC, поэтому время клиента пересчитывают в UTC. У плана нет статуса, и неверное расписание видно только по тому, что новых BackupJob нет, и по журналу `backup-controller`, поэтому планы проверяют по времени последнего BackupJob. Срока хранения у плана нет: старые копии ограничивает стратегия, а там, где стратегия срока не задаёт, их удаляет платформенная команда. BackupJob с несуществующим классом остаётся с `BackupClassNotFound`, а поле класса неизменяемо, и заказ пересоздают.',
      'A Plan’s schedule is read in UTC, so the customer’s time is converted to UTC. A plan has no status, and a plan with a wrong schedule shows only through missing new BackupJobs and the `backup-controller` log, so plans are checked by the time of the last BackupJob. A plan has no retention, and old backups are bounded only by the strategy or, where it has none, by the platform team. A BackupJob with a class that does not exist stays with `BackupClassNotFound`, the class field is immutable, and the order is recreated.',
    ),
  ],
};
