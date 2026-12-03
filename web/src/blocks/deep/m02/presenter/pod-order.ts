// Presenter layer of lesson deep.pod-order.

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const POD_ORDER_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 2 },
  idea: { minutes: 2 },
  init: { minutes: 3 },
  sidecar: { minutes: 3 },
  'try-start': {
    minutes: 8,
    answer: bi(
      'STATUS проходит `Init:0/2`, `Init:1/2`, `PodInitializing` и `Running`. READY показывает `2/2`, а `shipper` стоит в списке Init Containers с `Restart Policy: Always`.',
      'STATUS goes through `Init:0/2`, `Init:1/2`, `PodInitializing` and `Running`. READY shows `2/2`, and `shipper` is in the Init Containers list with `Restart Policy: Always`.',
    ),
  },
  'quiz-sidecar': { minutes: 1, answer: bi('Встроенный спутник стартует раньше основных контейнеров и уходит позже них.', 'A native sidecar starts before the main containers and leaves after them.') },
  stop: { minutes: 4 },
  order: { minutes: 1 },
  'try-stop': {
    minutes: 10,
    answer: bi(
      'От команды удаления до TERM проходит пять секунд хука preStop, а вся остановка занимает не больше двадцати секунд срока. Удаление заняло около семи-восьми секунд, и последняя строка в журнале спутника — `bye`.',
      'Five seconds of the preStop hook pass between the delete command and TERM, and the whole stop takes at most the twenty seconds of the grace period. The deletion took about seven to eight seconds, and the last line in the sidecar’s log is `bye`.',
    ),
  },
  'quiz-stop': {
    minutes: 3,
    answer: bi(
      'Порядок: preStop, TERM основному контейнеру, его завершение, TERM спутнику, остановка `pause`. Во втором вопросе kubelet пошлёт KILL через пять секунд после TERM, и код выхода будет 137.',
      'The order: preStop, TERM to the main container, its exit, TERM to the sidecar, stopping `pause`. In the second question the kubelet sends KILL five seconds after TERM, and the exit code is 137.',
    ),
    skip: bi('Второй вопрос можно разобрать на живой модели вместо отдельного ответа.', 'The second question can be worked through on the living model instead of a separate answer.'),
  },
  'look-intro': { minutes: 1 },
  look: {
    minutes: 7,
    note: bi('Поставьте на модели preStop 40 секунд и срок 30: приложение получает KILL, так и не дождавшись TERM. Затем переключите спутник в обычный контейнер и покажите, что последняя строка журнала теряется.', 'Set preStop to 40 seconds and the grace period to 30 in the model: the application gets KILL without ever getting TERM. Then switch the sidecar to an ordinary container and show that the last log line is lost.'),
  },
  summary: { minutes: 1 },
};
