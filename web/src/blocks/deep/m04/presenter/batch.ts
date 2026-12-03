// Presenter layer of lesson deep.batch (module 4).

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const BATCH_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 1 },
  idea: { minutes: 1 },
  'try-job': {
    minutes: 8,
    answer: bi('Эталонное решение (любое другое с тем же результатом тоже засчитывается): `complete`: `kubectl apply -f report.yaml`; `kubectl wait --for=condition=complete job/report --timeout=120s`; `fail`: `kubectl apply -f import.yaml`', 'The reference solution (any other with the same result counts too): `complete`: `kubectl apply -f report.yaml`; `kubectl wait --for=condition=complete job/report --timeout=120s`; `fail`: `kubectl apply -f import.yaml`'),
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
