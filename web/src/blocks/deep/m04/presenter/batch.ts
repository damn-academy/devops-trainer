// Presenter layer of lesson deep.batch (module 4).

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const BATCH_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 1 },
  idea: {
    minutes: 1,
    note: bi('В этой аналогии наряд — это Job, а будильник — CronJob. Сразу оговорите, что будильник работу не делает, а каждый раз выписывает новый наряд, поэтому у CronJob в списке появляются Job с меткой времени в имени.', 'The work order is the Job, the alarm clock the CronJob. Say at once that the alarm clock does no work itself but writes a new order every time, which is why Jobs with a time stamp in their names appear for a CronJob.'),
  },
  'try-job': {
    minutes: 8,
    note: bi('Слушатель может спросить, почему в симуляторе новый под появляется сразу, а в тексте урока говорится о паузах в 10, 20 и 40 секунд. В симуляторе пауз между попытками нет, а на настоящем кластере при `backoffLimit: 2` пауза будет и перед вторым, и перед третьим подом.', 'A learner may ask why in the model a new pod appears at once while the text speaks of pauses of 10, 20 and 40 seconds. The model has no pauses between attempts; on a cluster with `backoffLimit: 2` there is a pause before the second and the third pod.'),
    answer: bi('Одновременно работают два пода, а всего их три, потому что у Job `parallelism: 2` и `completions: 3`. Эталонное решение (любое другое с тем же результатом тоже засчитывается): `complete`: `kubectl apply -f report.yaml`; `kubectl wait --for=condition=complete job/report --timeout=120s`; `fail`: `kubectl apply -f import.yaml`', 'The answer to the question: two pods run at once and three in total, because the Job has `parallelism: 2` and `completions: 3`. The reference solution (any other with the same result counts too): `complete`: `kubectl apply -f report.yaml`; `kubectl wait --for=condition=complete job/report --timeout=120s`; `fail`: `kubectl apply -f import.yaml`'),
  },
  counts: { minutes: 2 },
  limits: { minutes: 1 },
  'q-job': { minutes: 3 },
  cron: { minutes: 1 },
  'fig-cron': {
    minutes: 1,
    skip: bi('Можно пропустить, если группа знает формат crontab.', 'Can be skipped if the group knows the crontab format.'),
  },
  'try-cron': {
    minutes: 8,
    note: bi('Если кластер настоящий, минута до первого запуска по расписанию тянется долго: пока ждёте, разберите вывод `kubectl get cronjob`.', 'On a real cluster the minute until the first scheduled run feels long: while you wait, go through the output of `kubectl get cronjob`.'),
    answer: bi('Эталонное решение (любое другое с тем же результатом тоже засчитывается): `every-minute`: `sed -i \'s|0 3 \\* \\* \\*|* * * * *|\' cleanup.yaml`; `kubectl apply -f cleanup.yaml`; `manual`: `kubectl create job manual-1 --from=cronjob/cleanup`; `kubectl wait --for=condition=complete job/manual-1 --timeout=120s`', 'The reference solution (any other with the same result counts too): `every-minute`: `sed -i \'s|0 3 \\* \\* \\*|* * * * *|\' cleanup.yaml`; `kubectl apply -f cleanup.yaml`; `manual`: `kubectl create job manual-1 --from=cronjob/cleanup`; `kubectl wait --for=condition=complete job/manual-1 --timeout=120s`'),
  },
  'cron-policy': { minutes: 2 },
  'q-cron': { minutes: 2 },
  practice: { minutes: 1 },
};
