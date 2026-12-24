// Module 2, the final lesson: a recap and the module test. Items mix the
// theory lessons and both labs; outputs from goldens/1.8.0 transcript 10.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, finalTitle, mcq, moduleQuiz, options, S, src, text } from '../m1/shared';

const CONDITIONS = `Ready=Unknown Progressing: Running 'upgrade' action with timeout of 10m0s
Released=False UpgradeFailed: Helm upgrade failed for release tenant-academy/postgres-orders with chart postgres@0.0.0+746fab0ad290: pre-upgrade hooks failed: failed early due to stalled resources: [Job/tenant-academy/postgres-orders-preflight status: 'Failed']
WorkloadsReady=True WorkloadMonitorCheck: All workloads are operational`;

export const M2_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c1-m2f-order',
    kind: 'order',
    prompt: bi('Администратор поменял пресет базы `orders` с `t1.micro` на `t1.small`, и квоты хватает. Расставьте по порядку то, что происходит дальше.', 'The administrator changed the preset of the `orders` database from `t1.micro` to `t1.small`, and the quota is enough. Put what happens next in order.'),
    steps: [
      { id: 'patch', text: bi('cozystack-api принимает изменённый объект Postgres', 'cozystack-api accepts the changed Postgres object') },
      { id: 'pre', text: bi('HelmRelease начинает обновление и запускает задание preflight', 'the HelmRelease starts an upgrade and runs the preflight job') },
      { id: 'replicas', text: bi('CloudNativePG по одному пересоздаёт реплики с новыми лимитами', 'CloudNativePG recreates the replicas one at a time with the new limits') },
      { id: 'primary', text: bi('CloudNativePG перезапускает основной экземпляр', 'CloudNativePG restarts the primary') },
      { id: 'post', text: bi('после обновления запускается задание проверки сортировки строк, и приложение становится Ready', 'after the upgrade the collation repair job runs, and the application becomes Ready') },
    ],
    explain: bi('Правка идёт по пути заказа, а между установкой чарта и готовностью стоят задания обновления и замена экземпляров. Основной экземпляр оператор трогает последним, чтобы запись прерывалась как можно короче.', 'A change follows the order path, and the upgrade jobs and the replacement of instances stand between the chart install and readiness. The operator touches the primary last, so that writes stop for as short a time as possible.'),
    concepts: ['cozy.upgrade-hooks', 'cozy.cloudnative-pg'],
  },
  {
    id: 'cozy.q.c1-m2f-bug',
    kind: 'bugfind',
    prompt: bi('Команда хотела, чтобы каждый экземпляр базы отчётов получил размер `t1.small`, но поды просят по 4 процессора и не проходят квоту. Найдите строку, из-за которой это происходит.', 'The team wanted each instance of the reports database to get the size `t1.small`, but the pods ask for 4 CPUs each and do not pass the quota. Find the line that causes this.'),
    lang: 'yaml',
    code: `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: reports
  namespace: tenant-academy
spec:
  replicas: 2
  size: 4Gi
  resourcesPreset: t1.small
  resources:
    cpu: "4"
    memory: 1Gi`,
    bug: [10, 11],
    why: {
      10: bi('Явные `resources` переопределяют процессор и память пресета, поэтому экземпляр получает 4 процессора, а от `t1.small` не остаётся ничего. Уберите блок `resources`, и останется пресет.', 'Explicit `resources` override the preset’s CPU and memory, so the instance gets 4 CPUs and nothing of `t1.small` is left. Remove the `resources` block, and the preset remains.'),
      11: bi('Здесь задан процессор, который заменяет пресет: 4 вместо одного у `t1.small`.', 'This line sets the CPU that replaces the preset: 4 instead of the one of `t1.small`.'),
      9: bi('Пресет записан верно, но оба его значения переопределены ключами `cpu` и `memory` из `resources`.', 'The preset is written correctly, but both its values are overridden by the keys `cpu` and `memory` of `resources`.'),
      8: bi('Размер тома не влияет на процессор пода.', 'The volume size does not affect the pod’s CPU.'),
      12: bi('Эта строка заменяет 512\u00a0МиБ памяти пресета на 1\u00a0ГиБ, но процессора не касается: 4\u00a0процессора задаёт строка `cpu` над ней.', 'This line replaces the preset’s 512 MiB of memory with 1 GiB but does not touch the CPU: the `cpu` line above it sets the 4 CPUs.'),
    },
    concepts: ['cozy.resources-preset'],
  },
  mcq(
    'cozy.q.c1-m2f-conditions',
    bi(`Через 15 минут после смены пресета условия базы \`orders\` выглядят так. В каком состоянии база?\n\n\`\`\`\n${CONDITIONS}\n\`\`\``, `Fifteen minutes after a preset change the conditions of the \`orders\` database look like this. What is going on with the database?\n\n\`\`\`\n${CONDITIONS}\n\`\`\``),
    options(
      [bi('Экземпляры работают, а обновление релиза остановилось на задании preflight', 'The instances are running, while the release upgrade stopped at the preflight job'), bi('WorkloadsReady=True говорит, что экземпляры работают. Released=False с `pre-upgrade hooks failed` говорит, что задание перед обновлением не завершилось, а Progressing у Ready — что HelmRelease начал новую попытку. Причину ищут в событиях задания.', 'WorkloadsReady=True says the instances are running. Released=False with `pre-upgrade hooks failed` says the job before the upgrade did not finish, and Progressing on Ready says the HelmRelease started a new attempt. The cause is in the job’s events.')],
      [bi('База остановлена, и до конца обновления данные недоступны', 'The database is stopped, and the data is unavailable until the upgrade ends'), bi('Условие WorkloadsReady=True означает, что экземпляры работают и отвечают.', 'WorkloadsReady=True means that the instances are running and responding.')],
      [bi('Обновление прошло, а сообщение об ошибке осталось от прошлой попытки', 'The upgrade went through, and the error message is left over from an earlier attempt'), bi('Тогда Ready было бы True с причиной UpgradeSucceeded.', 'Then Ready would be True with reason UpgradeSucceeded.')],
      [bi('Оператор CloudNativePG отказал в новом пресете', 'The CloudNativePG operator rejected the new preset'), bi('До оператора дело не дошло: остановилось задание перед обновлением, а отказ оператора выглядел бы как ошибка admission webhook.', 'Things never reached the operator: the job before the upgrade stopped, and an operator rejection would look like an admission webhook error.')],
    ),
    ['cozy.app-conditions', 'cozy.upgrade-hooks'],
  ),
  {
    id: 'cozy.q.c1-m2f-quota',
    kind: 'multi',
    prompt: bi('Администратор меняет пресет двух экземпляров базы `orders` с `t1.micro` на `t1.small`. Что из этого займёт лимиты процессора в квоте тенанта во время обновления?', 'The administrator changes the preset of the two instances of the `orders` database from `t1.micro` to `t1.small`. Which of these take CPU limits in the tenant’s quota during the upgrade? Select all that apply.'),
    options: [
      { id: 'inst', text: bi('экземпляры базы, по 1 процессору каждый после замены', 'the database instances, 1 CPU each after the replacement'), correct: true, why: bi('Пресет `t1.small` даёт каждому экземпляру лимит в один процессор.', 'The `t1.small` limit is one CPU per instance.') },
      { id: 'pre', text: bi('задание preflight', 'the preflight job'), correct: true, why: bi('Заданию preflight нужен целый процессор лимитов.', 'The preflight job needs a whole CPU in limits.') },
      { id: 'post', text: bi('задание проверки сортировки строк', 'the collation repair job'), correct: true, why: bi('Задание проверки сортировки запускается после обновления и тоже просит процессор.', 'The collation repair job runs after the upgrade and asks for a CPU too.') },
      { id: 'cred', text: bi('объекты Credential пользователей', 'the users’ Credential objects'), why: bi('Credential — объект API, а не под, и квоту процессора он не занимает.', 'A Credential is an API object, not a pod, and takes no CPU quota.') },
      { id: 'hr', text: bi('HelmRelease `postgres-orders`', 'the HelmRelease `postgres-orders`'), why: bi('HelmRelease — запись об установке, под за ним не стоит.', 'A HelmRelease is a record of an install, with no pod behind it.') },
    ],
    concepts: ['cozy.resources-preset', 'cozy.upgrade-hooks', 'cozy.tenant-quota'],
  },
  {
    id: 'cozy.q.c1-m2f-sizes',
    kind: 'match',
    prompt: bi('Сопоставьте запись в манифесте с тем, сколько процессора и памяти получит экземпляр.', 'Match each manifest entry with how much CPU and memory an instance gets.'),
    pairs: [
      { id: 't1', left: 'resourcesPreset: t1.small', right: bi('1 процессор, 512 МиБ', '1 CPU, 512 MiB') },
      { id: 's1', left: 'resourcesPreset: s1.small', right: bi('1 процессор, 2 ГиБ', '1 CPU, 2 GiB') },
      { id: 'u1', left: 'resourcesPreset: u1.small', right: bi('1 процессор, 4 ГиБ', '1 CPU, 4 GiB') },
      { id: 't1m', left: 'resourcesPreset: t1.medium', right: bi('2 процессора, 1 ГиБ', '2 CPUs, 1 GiB') },
    ],
    explain: bi('Серия задаёт память на процессор: в серии t1 на процессор приходится половина гибибайта, в s1 два гибибайта, в u1 четыре. Размер в имени пресета задаёт число процессоров, и small даёт один процессор, а medium два. У машин `instanceType: u1.small` означает другое, один процессор и 2 ГиБ, потому что это таблица KubeVirt.', 'The series sets the memory per CPU: t1 half a gibibyte, s1 two, u1 four. The size sets the CPUs: small is one, medium two. For machines `instanceType: u1.small` means something else, one CPU and 2 GiB, because that is the KubeVirt table.'),
    concepts: ['cozy.resources-preset'],
  },
  {
    id: 'cozy.q.c1-m2f-events',
    kind: 'fill-command',
    prompt: bi('Обновление базы `audit`, в заказе которой описаны пользователи, остановилось на первом задании, которое чарт запускает перед обновлением. Допишите команду, которая покажет события только этого задания.', 'The upgrade of the `audit` database, whose order describes users, is stuck on the first job the chart runs before an upgrade. Complete the command that shows the events of this job only.'),
    template: 'kubectl get events -n tenant-academy --field-selector involvedObject.name=___',
    answers: ['postgres-audit-preflight'],
    misconceptions: [
      { match: '^\\s*postgres-audit\\s*$', why: bi('Так называется HelmRelease и объект Cluster. События отказа пишутся у задания.', 'That is the name of the HelmRelease and the Cluster object. The rejection events are written on the job.') },
      { match: 'preflight-[a-z0-9]{5}', why: bi('Это имя пода, которого нет, потому что квота не дала его создать. События лежат у задания.', 'That is the name of a pod that does not exist: the quota did not let it be created. The events are on the job.') },
    ],
    explain: bi('Под, которому квота отказала, так и не появился, поэтому отказ записан в событиях его владельца, задания, с причиной FailedCreate и текстом exceeded quota.', 'The pod the quota rejected never appeared, so the rejection is written in the events of its owner, the job, with reason FailedCreate and the text exceeded quota.'),
    concepts: ['cozy.upgrade-hooks', 'cozy.pod-quota-refusal'],
  },
  mcq(
    'cozy.q.c1-m2f-delete',
    bi('Базу `audit` удалили двадцать минут назад, а в списке подов тенанта всё ещё есть строка `postgres-audit-collation-repair-start-…` со статусом Completed. Как к ней отнестись?', 'The `audit` database was deleted twenty minutes ago, and the tenant’s pod list still has a `postgres-audit-collation-repair-start-…` line with the status Completed. What should the team make of it?'),
    options(
      [bi('Это задание-хук, и Kubernetes удалит его сам', 'It is a hook job, and Kubernetes deletes it by itself'), bi('Хуки Helm не входят в список объектов релиза, и при удалении Helm их не трогает. У задания `collation-repair-start` задан срок жизни 3600\u00a0секунд после завершения, поэтому через час Kubernetes удалит его вместе с подом.', 'Helm hooks are not in the release inventory, so Helm does not touch them on deletion. The `collation-repair-start` job has a time to live of 3600 seconds after it finished, so an hour later Kubernetes deletes it together with its pod.')],
      [bi('Удаление застряло, и базу надо удалить ещё раз', 'The deletion got stuck, and the database has to be deleted again'), bi('Приложение, HelmRelease, Cluster и тома уже удалены. Завершённое задание удалению не мешает.', 'The application, the HelmRelease, the Cluster and the volumes are already deleted. A completed job does not block the deletion.')],
      [bi('Из этого пода ещё можно вернуть данные базы', 'The database’s data can still be brought back from this pod'), bi('Под задания данных базы не хранит, а тома удалены вместе с Cluster.', 'The job’s pod holds no database data, and the volumes were deleted with the Cluster.')],
    ),
    ['cozy.upgrade-hooks', 'cozy.application'],
  ),
];

export const m2Final: Lesson = {
  id: `${BLOCK}.m2-final`,
  block: BLOCK,
  title: finalTitle(2),
  summary: bi('Тест модуля проверяет, как вместе работают три двери к API, пресеты и квота, правка и удаление приложения и поиск причины, по которой обновление не идёт.', 'The quiz below checks the whole module together: the three doors to the API, presets and the quota, changing and deleting an application, and finding why an upgrade is stuck.'),
  introduces: [],
  uses: ['cozy.three-doors', 'cozy.resources-preset', 'cozy.upgrade-hooks', 'cozy.app-conditions', 'cozy.tenant-quota', 'cozy.cloudnative-pg'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.postgres, S.presets, S.postgresHooks, S.resources]),
  sections: [
    text(
      'recap',
      'В этом модуле команда «Заказы» научилась менять свои приложения. Консоль, kubectl и Terraform меняют один и тот же объект, который не помнит, кто его менял, поэтому у каждого приложения одна дверь для правок, а Terraform с `field_manager { force_conflicts = true }` при следующем запуске вернёт к значениям из файла всё, что поменяли в обход него; без этого блока `terraform apply` на объекте приложения завершается конфликтом владельцев полей. Размер экземпляра задаёт пресет `<серия>.<размер>` или явные `resources`, которые переопределяют его по ключам, и в квоту идут лимиты всех экземпляров и задания обновления, которым нужен процессор сверх того. Работающую базу оператор меняет по одному экземпляру, основной экземпляр последним, тома растут на месте, а уменьшить том нельзя, и отказ webhook CloudNativePG виден в условии Released приложения. Удаление уносит тома с данными, а остаются только завершённые задания-хуки. Если обновление не завершается, путь к причине ведёт от условий приложения к событиям заданий и к квоте `tenant-quota-allocated`. Тест ниже проверяет всё это вместе, а следующий модуль займётся пользователями и паролями Postgres.',
      'In this module the Orders team learned to change its applications. The console, kubectl and Terraform change one and the same object, which does not remember who changed it, so each application has one door for changes, and on its next run Terraform with `field_manager { force_conflicts = true }` reverts everything that was changed outside its file; without that block, `terraform apply` on an application object fails with a field manager conflict. An instance’s size is set by a `<series>.<size>` preset or by explicit `resources`, which override it key by key, and the quota counts the limits of all instances plus the upgrade jobs, which need a CPU on top. The operator changes a running database one instance at a time, the primary last, volumes grow in place, and a volume cannot shrink: the CloudNativePG webhook’s rejection shows in the application’s Released condition. Deletion takes the volumes with the data, and only the completed hook jobs stay. If an upgrade is stuck, the path to the cause goes from the application’s conditions to the jobs’ events and the quota `tenant-quota-allocated`. The quiz below checks all of this together, and the next module deals with Postgres users and passwords.',
      'review',
    ),
    moduleQuiz(2, M2_FINAL_QUIZ.map((q) => q.id)),
    text(
      'transfer',
      'Теперь примерьте модуль к своей работе. Через какие двери меняют базы в вашей команде сейчас и кто из коллег узнает, что ночная правка пропала после утреннего `terraform apply`? Хватило бы в вашей квоте запаса на ещё один процессор, если бы завтра понадобилось увеличить пресет основной базы? И кто в команде может удалить рабочую базу одной командой, а у кого для этого нет прав?',
      'Now try the module on your own work. Through which doors does your team change databases today, and who would notice that a night fix was lost after the morning `terraform apply`? Would your quota have room for one more CPU if you had to raise the preset of your main database tomorrow? And who on your team can delete a production database with one command, and who has no permissions for it?',
      'review',
    ),
  ],
};
