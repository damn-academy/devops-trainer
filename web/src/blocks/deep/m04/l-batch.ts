// Lesson 3 of module 4 «Job и CronJob: работа, у которой есть конец».
// Order: the idea (a work order closed when done; an alarm clock that hands
// out work orders), the first Job, failures and attempts, then the CronJob.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson, QuizItem, Task } from '../../../core/types';
import type { Obj } from '../../../engine/kube-lite/util';
import { mcq, options } from '../shared';
import { CRON_LAB, JOB_LAB } from './setups';
import { cond, figure, obj, objs, owner, practice, quiz, term, text } from './shared';
import { M, srcs } from './sources';

const job = (f: Facts, name: string) => obj(f, 'Job', name);
const done = (j?: Obj) => cond(j, 'Complete')?.status === 'True';
const failed = (j?: Obj) => cond(j, 'Failed')?.status === 'True';
const cronJobs = (f: Facts) => objs(f, 'Job').filter((j) => owner(j) === 'cleanup');

export const JOB_TASKS: Task[] = [
  {
    id: 'complete',
    prompt: bi('Создайте Job `report` из файла `report.yaml` и следите за подами: `kubectl get pods -w`. Сколько подов работает одновременно и сколько их будет всего?', 'Create the Job `report` from `report.yaml` and watch the pods: `kubectl get pods -w`. How many pods run at once and how many will there be in total?'),
    check: { when: (f) => done(job(f, 'report')) && job(f, 'report')?.status?.succeeded === 3 },
    chips: 'kubectl apply -f report.yaml && kubectl get pods -w',
  },
  {
    id: 'fail',
    prompt: bi('Создайте Job `import` из файла `import.yaml`. Его контейнер завершается с кодом 1. Посмотрите, сколько попыток сделает Job и чем закончится, в `kubectl describe job import`.', 'Create the Job `import` from `import.yaml`. Its container exits with code 1. See how many attempts the Job makes and how it ends in `kubectl describe job import`.'),
    check: { when: (f) => failed(job(f, 'import')) && cond(job(f, 'import'), 'Failed')?.reason === 'BackoffLimitExceeded' },
    chips: 'kubectl apply -f import.yaml && kubectl get pods -w',
    hints: { H1: bi('На настоящем кластере попытки идут с растущей паузой, 10 секунд, 20, 40, поэтому подождите около минуты. В симуляторе пауз нет, и попытки идут одна за другой.', 'On a real cluster attempts come with a growing pause, 10 seconds, 20, 40, so wait about a minute. The model has no pauses, and the attempts follow one another.') },
  },
];

export const CRON_TASKS: Task[] = [
  {
    id: 'every-minute',
    prompt: bi('В файле `cleanup.yaml` CronJob запускается раз в сутки в три часа ночи. Поменяйте расписание на «каждую минуту», создайте CronJob и дождитесь двух завершённых запусков.', 'In `cleanup.yaml` the CronJob runs once a day at three in the morning. Change the schedule to “every minute”, create the CronJob and wait for two finished runs.'),
    check: {
      when: (f) => ['* * * * *', '*/1 * * * *'].includes(obj(f, 'CronJob', 'cleanup')?.spec?.schedule) && cronJobs(f).filter(done).length >= 2,
      fail: [{ if: (f) => obj(f, 'CronJob', 'cleanup')?.spec?.schedule === '0 3 * * *', say: bi('В CronJob всё ещё расписание `0 3 * * *`, то есть раз в сутки в 03:00. Расписание «каждую минуту» записывается как `* * * * *`.', 'The CronJob still has the schedule `0 3 * * *`, once a day at 03:00. Every minute is `* * * * *`.') }],
    },
    chips: `sed -i 's|0 3 \\* \\* \\*|* * * * *|' cleanup.yaml && kubectl apply -f cleanup.yaml && kubectl get jobs -w`,
  },
  {
    id: 'manual',
    prompt: bi('Запустите уборку вне расписания: создайте из CronJob разовый Job с именем `manual-1`. Затем приостановите расписание полем `suspend`.', 'Run the cleanup outside the schedule: create a one-off Job named `manual-1` from the CronJob. Then pause the schedule with the `suspend` field.'),
    check: { when: (f) => done(job(f, 'manual-1')) && obj(f, 'CronJob', 'cleanup')?.spec?.suspend === true },
    chips: `kubectl create job manual-1 --from=cronjob/cleanup && kubectl patch cronjob cleanup -p '{"spec":{"suspend":true}}'`,
  },
];

export const BATCH_QUIZ: QuizItem[] = [
  mcq('deep.q.job-parallel', bi('В Job `completions: 5` и `parallelism: 2`. Каждый под работает минуту и завершается успешно. Сколько примерно займёт весь Job?', 'A Job has `completions: 5` and `parallelism: 2`. Every pod works for a minute and succeeds. About how long does the whole Job take?'),
    options(
      [bi('Около трёх минут.', 'About three minutes.'), bi('Две пары подов по минуте и ещё один под: пятый запуск идёт в одиночку.', 'Two pairs of pods for a minute each and one more pod: the fifth run goes alone.')],
      [bi('Около минуты.', 'About a minute.'), bi('Одновременно работают только два пода, а успешных завершений нужно пять.', 'Only two pods run at once, and five successful completions are needed.')],
      [bi('Около пяти минут.', 'About five minutes.'), bi('Так было бы без параллельности, а здесь поды идут парами.', 'That would be so without parallelism, and here the pods go in pairs.')],
    ), ['deep.job']),
  mcq('deep.q.job-restart', bi('Почему в шаблоне пода Job нельзя написать `restartPolicy: Always`?', 'Why can’t a Job’s pod template say `restartPolicy: Always`?'),
    options(
      [bi('С таким правилом kubelet перезапускал бы контейнер и после успешного завершения, и Job никогда бы не закончился.', 'With that policy the kubelet would restart the container after a successful exit too, and the Job would never finish.'), bi('Job ждёт, что под завершится, а `Always` этого не допускает.', 'A Job waits for the pod to finish, and `Always` does not allow that.')],
      [bi('Потому что поды Job всегда запускаются заново на другом узле.', 'Because Job pods are always started again on another node.'), bi('Где запустить новую попытку, решает планировщик, а `restartPolicy` относится к контейнерам внутри пода.', 'The scheduler decides where a new attempt runs, and `restartPolicy` is about containers inside the pod.')],
      [bi('Потому что Job сам считает перезапуски в `backoffLimit`, и правило ему мешало бы только при `OnFailure`.', 'Because the Job counts restarts in `backoffLimit` itself, and the policy would get in its way only with `OnFailure`.'), bi('`OnFailure` как раз разрешено: контейнер перезапускается на месте, а Job считает эти перезапуски неудачами.', '`OnFailure` is allowed: the container restarts in place, and the Job counts those restarts as failures.')],
    ), ['deep.job']),
  mcq('deep.q.cron-forbid', bi('CronJob запускается каждые пять минут с `concurrencyPolicy: Forbid`. Очередной запуск длится семь минут. Что произойдёт в момент следующего запуска по расписанию?', 'A CronJob runs every five minutes with `concurrencyPolicy: Forbid`. One run lasts seven minutes. What happens at the next scheduled time?'),
    options(
      [bi('Этот запуск будет пропущен.', 'This run is skipped.'), bi('`Forbid` не даёт двум запускам работать одновременно и пропускает новый.', '`Forbid` does not let two runs work at once and skips the new one.')],
      [bi('Работающий Job будет остановлен, и запустится новый.', 'The running Job is stopped and a new one starts.'), bi('Так поступает `Replace`.', 'That is what `Replace` does.')],
      [bi('Новый Job запустится рядом со старым.', 'A new Job starts beside the old one.'), bi('Так поступает `Allow`, политика по умолчанию.', 'That is what `Allow`, the default policy, does.')],
    ), ['deep.cronjob']),
];

export const batch: Lesson = {
  id: 'deep.batch',
  block: 'deep',
  title: bi('Job и CronJob: работа, у которой есть конец', 'Jobs and CronJobs: work that finishes'),
  summary: bi(
    'Job запускает поды, пока не наберёт нужное число успешных завершений, и сдаётся после заданного числа неудач. CronJob создаёт Job по расписанию и решает, что делать, если прошлый запуск ещё не закончился.',
    'A Job runs pods until it has the required number of successful completions and gives up after a set number of failures. A CronJob creates Jobs on a schedule and decides what to do when the previous run has not finished yet.',
  ),
  introduces: [],
  uses: ['deep.pod', 'deep.restart-policy', 'deep.replicaset', 'deep.reconcile', 'deep.kcm'],
  tier: 'core',
  minutes: 45,
  sources: srcs([M.job, M.cronjob]),
  sections: [
    text('hook',
      'Все контроллеры, которые вы видели до сих пор, держат поды работающими: упал под — появился новый. Но в кластере работают и задачи, которые должны закончиться: ночной отчёт, перенос данных при обновлении схемы, резервная копия, очистка старых файлов. Если такую задачу запустить через Deployment, контроллер будет перезапускать её после каждого успешного завершения, и отчёт будет строиться бесконечно.',
      'Every controller you have seen so far keeps pods running: a pod falls, a new one appears. But a cluster also runs tasks that must end: a nightly report, a data migration during a schema update, a backup, a cleanup of old files. If such a task is run by a Deployment, the controller restarts it after every successful exit, and the report is built forever.',
      'hook'),
    text('idea',
      'Для такой работы нужен не надзиратель, который следит, чтобы все были на местах, а наряд на работу: в нём написано, что сделать и сколько раз, и когда работа сделана, наряд закрывается. Это и есть [[deep.job|Job]]. Он создаёт поды и считает их успешные завершения; набралось нужное число — Job получает условие `Complete`, и новых подов больше не будет. Если работа раз за разом не удаётся, Job после нескольких попыток сдаётся и получает условие `Failed`. Второй контроллер, [[deep.cronjob|CronJob]], похож на будильник, который в назначенное время выписывает новый наряд: по расписанию он создаёт Job.',
      'Such work needs not a supervisor who makes sure everyone is in place but a work order: it says what to do and how many times, and when the work is done, the order is closed. That is a [[deep.job|Job]]. It creates pods and counts their successful exits; once there are enough, the Job gets the `Complete` condition and no more pods appear. If the work fails again and again, the Job gives up after a few attempts and gets the `Failed` condition. The second controller, the [[deep.cronjob|CronJob]], is like an alarm clock that writes out a new work order at the set time: it creates Jobs on a schedule.'),
    term('try-job', JOB_LAB, JOB_TASKS, bi(
      'Образ `trainer/job:1.0` работает столько секунд, сколько записано в переменной `DURATION`, и завершается с кодом из переменной `EXIT_CODE`, по умолчанию с нулём. В файле `report.yaml` описан Job из трёх успешных запусков, не больше двух одновременно, а в `import.yaml` — Job, который всегда завершается с ошибкой.',
      'The image `trainer/job:1.0` works for as many seconds as the `DURATION` variable says and exits with the code from `EXIT_CODE`, zero by default. The file `report.yaml` describes a Job of three successful runs, at most two at once, and `import.yaml` a Job that always fails.',
    )),
    text('counts',
      'Два числа в спецификации Job задают, сколько работы и как быстро. `completions` — сколько успешных завершений нужно, по умолчанию одно. `parallelism` — сколько подов может работать одновременно, тоже по умолчанию один. У Job `report` три завершения и параллельность два, поэтому сначала работают два пода, а третий запускается, когда один из них закончил.\n\nВ шаблоне пода Job правило `restartPolicy` бывает только `OnFailure` или `Never`, потому что с `Always` контейнер перезапускался бы и после успешного завершения. С `OnFailure` kubelet перезапускает упавший контейнер внутри того же пода, а с `Never` под остаётся в статусе `Error`, и контроллер Job создаёт новый под; второй вариант удобнее разбирать, потому что журналы каждой попытки остаются в своём поде. В обоих случаях неудачи считаются. `backoffLimit` — число повторных попыток, по умолчанию шесть, а первая попытка идёт сверх него. Поэтому при `backoffLimit: 2` и `restartPolicy: Never` вы увидите три упавших пода, и после третьей неудачи Job сдастся с причиной `BackoffLimitExceeded`. С `Never` контроллер выжидает перед каждым новым подом паузу, которая удваивается: 10 секунд, 20, 40 и так до шести минут; с `OnFailure` паузу перед перезапуском контейнера выдерживает kubelet. В модели пауз между попытками нет, и новый под появляется сразу.',
      'Two numbers in a Job’s spec set how much work there is and how fast it goes. `completions` is how many successful exits are needed, one by default. `parallelism` is how many pods may run at once, also one by default. The Job `report` has three completions and a parallelism of two, so two pods run first, and the third starts when one of them has finished.\n\nIn a Job’s pod template `restartPolicy` is only `OnFailure` or `Never`, because with `Always` the container would be restarted after a successful exit too. With `OnFailure` the kubelet restarts the failed container inside the same pod, and with `Never` the pod stays in status `Error` and the Job controller creates a new pod; the second is easier to debug, because every attempt’s logs stay in their own pod. Either way failures are counted. `backoffLimit` is the number of retries, six by default, and the first attempt comes on top of it. So with `backoffLimit: 2` and `restartPolicy: Never` you will see three failed pods, and after the third failure the Job gives up with the reason `BackoffLimitExceeded`. With `Never` the controller waits before every new pod for a pause that doubles: 10 seconds, 20, 40 and so on up to six minutes; with `OnFailure` the kubelet waits before restarting the container. The model has no pauses between attempts, and the new pod appears at once.'),
    text('limits',
      'Ещё два поля ограничивают Job. `activeDeadlineSeconds` задаёт общий срок: когда он вышел, Job завершает свои поды и получает `Failed` с причиной `DeadlineExceeded`, сколько бы попыток ни осталось. `ttlSecondsAfterFinished` задаёт, через сколько секунд после окончания удалить сам Job вместе с подами; без этого поля законченные Job копятся в кластере, пока их не удалит человек.',
      'Two more fields limit a Job. `activeDeadlineSeconds` sets an overall deadline: when it runs out, the Job ends its pods and gets `Failed` with the reason `DeadlineExceeded`, however many attempts are left. `ttlSecondsAfterFinished` sets how many seconds after the end to delete the Job itself with its pods; without it finished Jobs pile up in the cluster until a person deletes them.'),
    quiz('q-job', 'deep.q.job-parallel', 'deep.q.job-restart'),
    text('cron',
      'CronJob добавляет к Job расписание в формате cron из пяти полей: минута, час, день месяца, месяц и день недели. Запись `0 3 * * *` означает «каждый день в 03:00», а `*/15 * * * *` — «каждые пятнадцать минут». Время считается по часам [[deep.kcm|kube-controller-manager]], обычно в UTC, а поле `timeZone` задаёт другой часовой пояс, например `Europe/Moscow`. Каждый Job получает имя из имени CronJob и времени запуска в минутах, поэтому два Job с одинаковым временем не появятся.',
      'A CronJob adds a cron schedule of five fields to a Job: minute, hour, day of the month, month and day of the week. `0 3 * * *` means “every day at 03:00”, and `*/15 * * * *` means “every fifteen minutes”. Time is kept by the clock of [[deep.kcm|kube-controller-manager]], usually UTC, and the `timeZone` field sets another time zone, for example `Europe/Berlin`. Every Job gets a name from the CronJob’s name and the start time in minutes, so two Jobs for the same time never appear.'),
    figure('fig-cron',
      `┌───────────── минута        (0–59)
│ ┌─────────── час           (0–23)
│ │ ┌───────── день месяца   (1–31)
│ │ │ ┌─────── месяц         (1–12)
│ │ │ │ ┌───── день недели   (0–6, 0 — воскресенье)
│ │ │ │ │
0 3 * * *      каждый день в 03:00
*/15 * * * *   каждые 15 минут
0 9 * * 1-5    по будням в 09:00`,
      `┌───────────── minute        (0–59)
│ ┌─────────── hour          (0–23)
│ │ ┌───────── day of month  (1–31)
│ │ │ ┌─────── month         (1–12)
│ │ │ │ ┌───── day of week   (0–6, 0 is Sunday)
│ │ │ │ │
0 3 * * *      every day at 03:00
*/15 * * * *   every 15 minutes
0 9 * * 1-5    weekdays at 09:00`),
    term('try-cron', CRON_LAB, CRON_TASKS, bi(
      'В файле `cleanup.yaml` описан CronJob `cleanup`, который раз в сутки запускает трёхсекундную уборку. Ждать до трёх часов ночи не нужно: поменяйте расписание.',
      'The file `cleanup.yaml` describes the CronJob `cleanup`, which runs a three-second cleanup once a day. There is no need to wait until three in the morning: change the schedule.',
    )),
    text('cron-policy',
      'Что делать, если прошлый запуск ещё работает, когда подошло время следующего, решает поле `concurrencyPolicy`. `Allow`, значение по умолчанию, запускает новый Job рядом со старым, и долгие запуски могут накапливаться. `Forbid` пропускает новый запуск, как в файле `cleanup.yaml`, а `Replace` останавливает старый Job и запускает новый. Если контроллер пропустил время запуска, например потому что kube-controller-manager перезапускался, поле `startingDeadlineSeconds` говорит, сколько секунд опоздания ещё допустимо.\n\nКонтроллер хранит три последних успешных Job и один неудачный (поля `successfulJobsHistoryLimit` и `failedJobsHistoryLimit`), остальные удаляет вместе с подами. Поле `suspend: true` приостанавливает расписание, не трогая уже работающие Job, а команда `kubectl create job --from=cronjob/<имя>` создаёт разовый Job из того же шаблона, когда работу нужно выполнить сейчас.',
      'What to do when the previous run is still going at the time of the next one is decided by `concurrencyPolicy`. `Allow`, the default, starts a new Job beside the old one, and long runs can pile up. `Forbid` skips the new run, as in `cleanup.yaml`, and `Replace` stops the old Job and starts a new one. If the controller missed a start time, for example because kube-controller-manager was restarting, `startingDeadlineSeconds` says how many seconds late a start may still be.\n\nThe controller keeps the three latest successful Jobs and one failed one (the fields `successfulJobsHistoryLimit` and `failedJobsHistoryLimit`) and deletes the rest with their pods. `suspend: true` pauses the schedule without touching Jobs already running, and `kubectl create job --from=cronjob/<name>` creates a one-off Job from the same template when the work must be done now.'),
    quiz('q-cron', 'deep.q.cron-forbid'),
    practice(),
  ],
};
