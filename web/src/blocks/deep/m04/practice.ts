// The consolidated practice of module 4 (deep.m04.practice): one key
// hands-on step of every lesson again, from scratch, without the commands
// offered as chips. Every terminal is a cluster of its own, as in the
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

/** The lesson's tasks without the ready commands: the practice asks for the result. */
const bare = (ts: Task[]): Task[] => ts.map(({ chips: _chips, ...t }) => t);
const step = (id: string, setup: TerminalSetup, tasks: Task[], intro: Bi): Section => term(id, setup, bare(tasks), intro);

export const m04Practice: Lesson = modulePractice({
  id: 'deep.m04.practice',
  title: bi('Практика модуля 4: нагрузки и планирование', 'Module 4 practice: workloads and scheduling'),
  summary: bi('По одному ключевому заданию к каждому уроку модуля: выкладка, StatefulSet, Job и CronJob, запреты на узлах, правила соседства, приоритет, обслуживание узла и нехватка памяти.', 'One key task for every lesson of the module: rollouts, StatefulSets, Jobs and CronJobs, node taints, neighbour rules, priority, node maintenance and memory pressure.'),
  theory: [rollout, stateful, batch, scheduling, spread, priority, drain, pressure],
  minutes: 90,
  sources: srcs([M.deployment, M.statefulset, M.job, M.cronjob, M.scheduler, M.taints, M.spread, M.priority, M.drain, M.pressure]),
  intro: bi(
    'Здесь собрано по одному ключевому заданию к каждому уроку модуля. Условие описывает результат, а не команды, и каждый терминал начинается на своём свежем кластере, поэтому задания можно решать в любом порядке.',
    'This lesson gathers one key task for every lesson of the module. The statement describes the result, not the commands, and every terminal starts on a fresh cluster of its own, so the tasks can be done in any order.',
  ),
  sections: [
    step('rollout', SU.ROLLOUT_BROKEN, BROKEN_TASKS, bi('Сломанная выкладка. Deployment `web`: четыре реплики версии 1.1, `maxSurge: 1`, `maxUnavailable: 0`, `minReadySeconds: 10`, `progressDeadlineSeconds: 60`. Образ `trainer/web:2.0` три секунды отвечает, а потом завершается с ошибкой.', 'A broken rollout. The Deployment `web`: four replicas of version 1.1, `maxSurge: 1`, `maxUnavailable: 0`, `minReadySeconds: 10`, `progressDeadlineSeconds: 60`. The image `trainer/web:2.0` answers for three seconds and then exits with an error.')),
    step('stateful', SU.STS_UP, PARTITION_TASKS, bi('Обновление StatefulSet по частям. StatefulSet `db` работает: три реплики версии 1.0.', 'Updating a StatefulSet in parts. The StatefulSet `db` is running: three replicas of version 1.0.')),
    step('job', SU.JOB_LAB, JOB_TASKS, bi('Job до нужного числа завершений и Job, который сдаётся. Файлы `report.yaml` и `import.yaml` лежат в домашнем каталоге.', 'A Job up to its completions and a Job that gives up. The files `report.yaml` and `import.yaml` are in the home directory.')),
    step('cron', SU.CRON_LAB, CRON_TASKS, bi('Расписание и запуск вне расписания. Файл `cleanup.yaml` лежит в домашнем каталоге.', 'A schedule and a run outside it. The file `cleanup.yaml` is in the home directory.')),
    step('taints', SU.SCHED_TAINTS, TAINT_TASKS, bi('Узел для одной нагрузки. На двух рабочих узлах работает Deployment `web`, файл `train.yaml` лежит в домашнем каталоге.', 'A node for one workload. The Deployment `web` runs on two workers, and `train.yaml` is in the home directory.')),
    step('anti', SU.SPREAD_ANTI, ANTI_TASKS, bi('Реплики на разных узлах. Два рабочих узла, файлы `web.yaml` и `web-soft.yaml` в домашнем каталоге.', 'Replicas on different nodes. Two workers; the files `web.yaml` and `web-soft.yaml` are in the home directory.')),
    step('priority', SU.PRIORITY_LAB, PRIORITY_TASKS, bi('Приоритет и вытеснение. Кластер занят Deployment `batch`, файлы `payments.yaml` и `reports.yaml` в домашнем каталоге.', 'Priority and preemption. The cluster is full of the Deployment `batch`; `payments.yaml` and `reports.yaml` are in the home directory.')),
    step('drain', SU.DRAIN_STUCK, STUCK_TASKS, bi('Застрявшее обслуживание узла. У сервиса `web` бюджет `minAvailable: 3`.', 'A stuck node maintenance. The service `web` has a budget of `minAvailable: 3`.')),
    step('pressure', SU.PRESSURE_LAB, PRESSURE_TASKS, bi('Нехватка памяти на узле. На worker-1 работают две реплики `web`, файл `hog.yaml` в домашнем каталоге.', 'A node short of memory. Two `web` replicas run on worker-1; `hog.yaml` is in the home directory.')),
  ],
});
