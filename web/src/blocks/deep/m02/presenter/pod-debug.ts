// Presenter layer of lesson deep.pod-debug.

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const POD_DEBUG_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 2 },
  idea: { minutes: 1 },
  ladder: { minutes: 3 },
  'quiz-ladder': {
    minutes: 2,
    answer: bi('В `kubectl logs web --previous`. Во втором вопросе процесс превысил лимит памяти, и ядро завершило его сигналом KILL.', 'In `kubectl logs web --previous`. In the second question the process went over its memory limit, and the kernel ended it with KILL.'),
  },
  ephemeral: { minutes: 4 },
  'try-debug': {
    minutes: 12,
    answer: bi(
      'Kubectl сообщает, что `sh` в контейнере не найден. Отладочный контейнер без `--target` видит только свои процессы, а его адрес совпадает с колонкой IP пода. С `--target=web` процесс номер 1 — `/server`, и в его окружении `UPSTREAM=http://10.20.0.7:8200`.',
      'kubectl reports that `sh` is not found in the container. A debugging container without `--target` sees only its own processes, and its address matches the pod’s IP column. With `--target=web` process number 1 is `/server`, and its environment has `UPSTREAM=http://10.20.0.7:8200`.',
    ),
  },
  'quiz-ephemeral': { minutes: 1, answer: bi('Только сеть пода.', 'Only the pod’s network.') },
  summary: { minutes: 1 },
};
