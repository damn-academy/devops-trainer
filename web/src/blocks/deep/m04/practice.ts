// The consolidated practice of module 4 (deep.m04.practice): one key
// hands-on step of every lesson again, from scratch: the statements name the
// result in their own words, without commands, chips or hints. Every terminal is a cluster of its own, as in the
// lessons, so the tasks can be done in any order.

import { bi, type Bi } from '../../../core/i18n';
import type { Lesson, Section, Task, TerminalSetup } from '../../../core/types';
import * as SU from './setups';
import { BROKEN_TASKS, rollout } from './l-rollout';
import { PARTITION_TASKS, stateful } from './l-stateful';
import { CRON_TASKS, JOB_TASKS, batch } from './l-batch';
import { TAINT_TASKS, scheduling } from './l-scheduling';
import { ANTI_TASKS, spread } from './l-spread';
import { PRIORITY_TASKS, priority } from './l-priority';
import { STUCK_TASKS, drain } from './l-drain';
import { PRESSURE_TASKS, pressure } from './l-pressure';
import { modulePractice, term } from './shared';
import { M, srcs } from './sources';

/** The practice asks for the result in its own words: no ready commands and no hints. */
const PROMPTS: Record<string, Bi> = {
  'rollout/broken': bi('Выложите в `web` образ `trainer/web:2.0` и выясните, сколько подов при этом продолжают отвечать пользователям и почему.', 'Roll out the image `trainer/web:2.0` to `web` and find out how many pods keep answering users meanwhile, and why.'),
  'rollout/deadline': bi('Дождитесь, пока Deployment сам сообщит, что выкладка провалилась, и найдите это сообщение.', 'Wait until the Deployment itself reports that the rollout failed, and find that report.'),
  'rollout/undo': bi('Верните сервису прошлую версию и дождитесь, пока все реплики станут доступны.', 'Bring the previous version back and wait until all replicas are available.'),
  'stateful/partition': bi('Обновите до `trainer/web:1.1` только под `db-2`; `db-0` и `db-1` должны остаться на прежней версии.', 'Update only the pod `db-2` to `trainer/web:1.1`; `db-0` and `db-1` must stay on the old version.'),
  'stateful/finish': bi('Доведите обновление до всех трёх подов и заметьте, в каком порядке они обновляются.', 'Carry the update through to all three pods and note in which order they are updated.'),
  'job/complete': bi('Запустите работу из `report.yaml` и дождитесь её окончания. Сколько подов работало одновременно и сколько их было всего?', 'Run the work from `report.yaml` and wait until it finishes. How many pods ran at once, and how many were there in total?'),
  'job/fail': bi('Запустите работу из `import.yaml`, которая всегда завершается с ошибкой, и выясните, сколько попыток она сделала и почему остановилась.', 'Run the work from `import.yaml`, which always fails, and find out how many attempts it made and why it stopped.'),
  'cron/every-minute': bi('Уборка из `cleanup.yaml` должна запускаться каждую минуту. Добейтесь двух завершённых запусков.', 'The cleanup from `cleanup.yaml` must run every minute. Get two finished runs.'),
  'cron/manual': bi('Проведите уборку вне расписания разовым запуском `manual-1`, а затем остановите запуски по расписанию, не удаляя CronJob.', 'Run the cleanup outside its schedule as a one-off run `manual-1`, then stop the scheduled runs without deleting the CronJob.'),
  'taints/dedicate': bi('Отдайте worker-2 обучению моделей: посторонние поды на него больше не встают, а оба пода `train` из `train.yaml` работают только там. Для запрета и для метки узла используйте пару `gpu=true`.', 'Give worker-2 over to model training: no other pods land on it any more, and both `train` pods from `train.yaml` run only there. Use the pair `gpu=true` for both the taint and the node label.'),
  'taints/noexecute': bi('Поды `web`, которые оказались на worker-2 раньше запрета, должны уйти с узла, а поды `train` остаться.', 'The `web` pods that were on worker-2 before the taint must leave the node, and the `train` pods must stay.'),
  'anti/pending': bi('Разверните `web.yaml`, где три реплики и никакие две не должны оказаться на одном узле. Сколько подов запустилось на двух рабочих узлах и почему остальные ждут?', 'Deploy `web.yaml`: three replicas, no two on one node. How many pods started on the two workers, and why do the others wait?'),
  'anti/preferred': bi('Сделайте так, чтобы работали все три реплики, а разносить их по узлам планировщик старался, но не был обязан. Такое правило уже записано в `web-soft.yaml`.', 'Get all three replicas running, with the scheduler trying to spread them over the nodes but not obliged to. Such a rule is already written in `web-soft.yaml`.'),
  'priority/class': bi('Платёжный сервис из `payments.yaml` важнее пакетной нагрузки `batch`, которая заняла кластер, и обе его реплики должны заработать. Класс приоритета назовите `critical` и задайте ему значение 1000000.', 'The payments service from `payments.yaml` matters more than the batch load `batch` that filled the cluster, and both its replicas must run. Name the priority class `critical`, with the value 1000000.'),
  'priority/never': bi('Отчёты из `reports.yaml` должны стоять в очереди выше `batch`, но не вытеснять её: под отчётов ждёт места. Класс назовите `background` и задайте ему значение 500000.', 'The reports from `reports.yaml` must queue above `batch` but must not preempt it: the reports pod waits for room. Name the class `background`, with the value 500000.'),
  'drain/stuck': bi('Попробуйте освободить worker-1 для обслуживания, ограничив попытку тридцатью секундами, и найдите в выводе, что этому мешает.', 'Try to clear worker-1 for maintenance, limiting the attempt to thirty seconds, and find in the output what stands in the way.'),
  'drain/fix': bi('Освободите worker-1 до конца, сохранив бюджет перебоев: при обслуживании у `web` может отсутствовать не больше одного пода.', 'Clear worker-1 completely and keep the disruption budget: during maintenance `web` may lack at most one pod.'),
  'pressure/evict': bi('Разверните `hog.yaml` и дождитесь, пока kubelet выселит кого-нибудь с worker-1, а обе реплики `web` при этом продолжат работать.', 'Deploy `hog.yaml` and wait until the kubelet evicts something from worker-1, while both `web` replicas keep running.'),
  'pressure/read': bi('Найдите выселенный под и выясните, почему kubelet выбрал для выселения этот под.', 'Find the evicted pod and read why the kubelet chose it.'),
  'pressure/limit': bi('Сделайте так, чтобы при росте потребления памяти под `hog` завершало ядро внутри его собственной контрольной группы, а узел не испытывал нехватки памяти.', 'Make `hog`, when its memory grows, get killed by the kernel inside its own cgroup, so that the node feels no shortage.'),
  'pressure/cleanup': bi('Уберите из списка все поды, которые остались в фазе `Failed`.', 'Remove all pods left in phase `Failed` from the list.'),
};

/** The lesson's tasks with the practice's own statements, without chips and hints; the checks stay the lesson's. */
const bare = (id: string, ts: Task[]): Task[] => ts.map(({ chips: _chips, hints: _hints, ...t }) => ({ ...t, prompt: PROMPTS[`${id}/${t.id}`] ?? t.prompt }));
const step = (id: string, setup: TerminalSetup, tasks: Task[], intro: Bi): Section => term(id, setup, bare(id, tasks), intro);

export const m04Practice: Lesson = modulePractice({
  id: 'deep.m04.practice',
  title: bi('Практика модуля 4: нагрузки и планирование', 'Module 4 practice: workloads and scheduling'),
  summary: bi('По одному ключевому заданию к каждому уроку модуля: выкладка, StatefulSet, Job и CronJob, запреты на узлах, размещение подов рядом и порознь, приоритет, обслуживание узла и нехватка памяти.', 'One key task for every lesson of the module: rollouts, StatefulSets, Jobs and CronJobs, node taints, inter-pod affinity, priority, node maintenance and memory pressure.'),
  theory: [rollout, stateful, batch, scheduling, spread, priority, drain, pressure],
  minutes: 90,
  sources: srcs([M.deployment, M.statefulset, M.job, M.cronjob, M.scheduler, M.taints, M.spread, M.priority, M.drain, M.pressure]),
  intro: bi(
    'Здесь собрано по одному ключевому заданию к каждому уроку модуля. Условие описывает результат, а не команды, и каждый терминал начинается на своём свежем кластере, поэтому задания можно решать в любом порядке.',
    'This lesson gathers one key task for every lesson of the module. The statement describes the result, not the commands, and every terminal starts on a fresh cluster of its own, so the tasks can be done in any order.',
  ),
  sections: [
    step('rollout', SU.ROLLOUT_BROKEN, BROKEN_TASKS, bi('Сломанная выкладка. Deployment `web` работает в четырёх репликах версии 1.1 с настройками `maxSurge: 1`, `maxUnavailable: 0`, `minReadySeconds: 10` и `progressDeadlineSeconds: 60`. Образ `trainer/web:2.0` три секунды отвечает, а потом завершается с ошибкой.', 'A broken rollout. The Deployment `web`: four replicas of version 1.1, `maxSurge: 1`, `maxUnavailable: 0`, `minReadySeconds: 10`, `progressDeadlineSeconds: 60`. The image `trainer/web:2.0` answers for three seconds and then exits with an error.')),
    step('stateful', SU.STS_UP, PARTITION_TASKS, bi('Обновление StatefulSet по частям. StatefulSet `db` работает в трёх репликах версии 1.0.', 'Updating a StatefulSet in parts. The StatefulSet `db` is running: three replicas of version 1.0.')),
    step('job', SU.JOB_LAB, JOB_TASKS, bi('Job до нужного числа завершений и Job, который сдаётся. Файлы `report.yaml` и `import.yaml` лежат в домашнем каталоге.', 'A Job up to its completions and a Job that gives up. The files `report.yaml` and `import.yaml` are in the home directory.')),
    step('cron', SU.CRON_LAB, CRON_TASKS, bi('Расписание и запуск вне расписания. Файл `cleanup.yaml` лежит в домашнем каталоге.', 'A schedule and a run outside it. The file `cleanup.yaml` is in the home directory.')),
    step('taints', SU.SCHED_TAINTS, TAINT_TASKS, bi('Узел для одной нагрузки. На двух рабочих узлах работает Deployment `web`, а файл `train.yaml` лежит в домашнем каталоге.', 'A node for one workload. The Deployment `web` runs on two workers, and `train.yaml` is in the home directory.')),
    step('anti', SU.SPREAD_ANTI, ANTI_TASKS, bi('Реплики на разных узлах. В кластере два рабочих узла, а файлы `web.yaml` и `web-soft.yaml` лежат в домашнем каталоге.', 'Replicas on different nodes. Two workers; the files `web.yaml` and `web-soft.yaml` are in the home directory.')),
    step('priority', SU.PRIORITY_LAB, PRIORITY_TASKS, bi('Приоритет и вытеснение. Кластер занят Deployment `batch`, а файлы `payments.yaml` и `reports.yaml` лежат в домашнем каталоге.', 'Priority and preemption. The cluster is full of the Deployment `batch`; `payments.yaml` and `reports.yaml` are in the home directory.')),
    step('drain', SU.DRAIN_STUCK, STUCK_TASKS, bi('Застрявшее обслуживание узла. У сервиса `web` бюджет `minAvailable: 3`.', 'A stuck node maintenance. The service `web` has a budget of `minAvailable: 3`.')),
    step('pressure', SU.PRESSURE_LAB, PRESSURE_TASKS, bi('Нехватка памяти на узле. На worker-1 работают две реплики `web`, а файл `hog.yaml` лежит в домашнем каталоге.', 'A node short of memory. Two `web` replicas run on worker-1; `hog.yaml` is in the home directory.')),
  ],
});
