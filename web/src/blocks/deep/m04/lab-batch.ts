// Lab of module 4 (a practice lesson at the end of the module): a statement
// that describes the result, not the steps, on a cluster of its own; the
// goals read the cluster's state.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson } from '../../../core/types';
import { type Obj } from '../../../engine/kube-lite/util';
import { cluster, cond, obj, term } from './shared';
import { M, srcs } from './sources';
import { batch } from './l-batch';
import { practiceLesson } from '../practice';

// ── 4. A nightly export ──

const job = (f: Facts) => obj(f, 'CronJob', 'export');
const jt = (f: Facts): Obj | undefined => job(f)?.spec?.jobTemplate?.spec;

export const labBatch: Lesson = practiceLesson({
  id: 'deep.m04.lab-batch',
  title: bi('Лабораторная модуля 4: ночная выгрузка', 'Module 4 lab: a nightly export'),
  theory: { slug: 'batch', title: batch.title },
  summary: bi('Настроить ночную выгрузку как CronJob с ограничениями и запустить её вне расписания.', 'Set up a nightly export as a CronJob with limits and run it outside its schedule.'),
  minutes: 30,
  sources: srcs([M.job, M.cronjob]),
  intro: bi(
    'Нужна ночная выгрузка данных `export`: каждый день в 02:30 по берлинскому времени (`Europe/Berlin`) запускать образ `trainer/job:1.0` с переменной `DURATION=5` четыре раза, не больше двух запусков одновременно. Если прошлая выгрузка ещё идёт, новая не начинается. Выгрузка сдаётся после трёх неудач или через десять минут работы, законченные выгрузки удаляются через час, а хранятся пять последних удачных и две неудачные. Создайте CronJob и, не дожидаясь ночи, проверьте его разовым запуском `export-now`.',
    'A nightly data export `export` is needed: every day at 02:30 Berlin time (`Europe/Berlin`) run the image `trainer/job:1.0` with `DURATION=5` four times, at most two runs at once. If the previous export is still going, a new one does not start. An export gives up after three failures or after ten minutes of work, finished exports are deleted after an hour, and the five latest successful and two failed ones are kept. Create the CronJob and, without waiting for the night, test it with a one-off run `export-now`.',
  ),
  sections: [term('lab', cluster({}), [
    {
      id: 'cron',
      prompt: bi('CronJob `export` создан с расписанием, часовым поясом, политикой одновременных запусков, числом запусков и их параллельностью, пределами неудач и времени, сроком хранения и глубиной истории из условия.', 'The CronJob `export` exists with the schedule, time zone, concurrency policy, completions and parallelism, failure and time limits, retention and history depth from the statement.'),
      check: {
        when: (f) => {
          const c = job(f)?.spec;
          const j = jt(f);
          const ctr = j?.template?.spec?.containers?.[0];
          return c?.schedule === '30 2 * * *' && c?.timeZone === 'Europe/Berlin' && c?.concurrencyPolicy === 'Forbid' && c?.successfulJobsHistoryLimit === 5 && c?.failedJobsHistoryLimit === 2
            && j?.completions === 4 && j?.parallelism === 2 && j?.backoffLimit === 3 && j?.activeDeadlineSeconds === 600 && j?.ttlSecondsAfterFinished === 3600
            && ctr?.image === 'trainer/job:1.0' && (ctr?.env ?? []).some((e: Obj) => e.name === 'DURATION' && String(e.value) === '5');
        },
      },
    },
    {
      id: 'manual',
      prompt: bi('Разовый запуск `export-now`, созданный из CronJob, закончился четырьмя успешными завершениями.', 'The one-off run `export-now`, created from the CronJob, finished with four successful completions.'),
      check: { when: (f) => cond(obj(f, 'Job', 'export-now'), 'Complete')?.status === 'True' && obj(f, 'Job', 'export-now')?.status?.succeeded === 4 },
    },
  ], bi('Пустой кластер.', 'An empty cluster.'))],
});
