// Presenter layer of lesson deep.pod-order.

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const POD_ORDER_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 2 },
  idea: {
    minutes: 2,
    note: bi(
      'Аналогия с театром неточна в том, что касается суфлёра. Суфлёру никто не подаёт сигнала, он видит, что актёры ушли. Спутник же получает от kubelet свой TERM, и если он этот сигнал не обрабатывает, то ждёт остаток срока и уходит по KILL. Поэтому спутник в задании урока ловит TERM командой `trap`.',
      'The theatre analogy breaks on the prompter. Nobody signals the prompter, he simply sees that the actors have left. A sidecar, however, gets its own TERM from the kubelet, and if it does not handle the signal, it waits out the rest of the period and leaves by KILL. That is why the sidecar in the lesson’s task catches TERM with `trap`.',
    ),
  },
  'look-intro': { minutes: 1 },
  look: {
    minutes: 7,
    note: bi(
      'Поставьте на модели preStop 40 секунд и срок 30. Срок кончается раньше хука: kubelet перестаёт ждать хук, посылает приложению TERM и даёт ему ещё две секунды, а уже потом KILL. Затем переключите спутник в обычный контейнер и покажите, что последняя строка журнала теряется.',
      'Set preStop to 40 seconds and the grace period to 30 on the model. The period runs out before the hook: the kubelet stops waiting for the hook, sends the application TERM and gives it two more seconds, and only then KILL. Then switch the sidecar to an ordinary container and show that the last log line is lost.',
    ),
  },
  init: {
    minutes: 6,
    note: bi(
      'Частый вопрос: «Зачем init-контейнер, если можно написать скрипт в точке входа приложения?» Init-контейнер берёт свой образ со своими инструментами, поэтому образ приложения остаётся маленьким. Ему можно дать права, которых нет у приложения, а kubelet перезапускает его отдельно и показывает его состояние в колонке STATUS как `Init:…`.',
      'A frequent question: “Why an init container, if a script can go into the application’s entry point?” An init container brings its own image with its own tools, so the application’s image stays small. It can be given permissions the application does not have, and the kubelet restarts it separately and shows its state in the STATUS column as `Init:…`.',
    ),
  },
  'try-start': {
    minutes: 8,
    note: bi('Init-контейнер `prepare` работает полминуты, чтобы группа успела увидеть `Init:0/2` в выводе `kubectl get pod web -w`. Слежение останавливают сочетанием Ctrl+C.', 'The init container `prepare` runs for half a minute so that the group has time to see `Init:0/2` in the output of `kubectl get pod web -w`. The watch is stopped with Ctrl+C.'),
    answer: bi(
      'STATUS проходит `Init:0/2`, `Init:1/2`, `PodInitializing` и `Running`. READY показывает `2/2`, а `shipper` стоит в списке Init Containers с `Restart Policy: Always`.',
      'STATUS goes through `Init:0/2`, `Init:1/2`, `PodInitializing` and `Running`. READY shows `2/2`, and `shipper` is in the Init Containers list with `Restart Policy: Always`.',
    ),
  },
  'quiz-sidecar': { minutes: 1, answer: bi('Встроенный спутник запускается раньше основных контейнеров и останавливается позже них.', 'A native sidecar starts before the main containers and leaves after them.') },
  stop: { minutes: 4 },
  order: { minutes: 1 },
  'try-stop': {
    minutes: 10,
    note: bi(
      'У машины один терминал, поэтому журнал спутника читают в фоне: `kubectl logs -f web -c shipper &`. Покажите это у себя до начала задания и объясните знак `&`: команда продолжает работать, а терминал возвращается к вам.',
      'The machine has one terminal, so the sidecar’s log is followed in the background: `kubectl logs -f web -c shipper &`. Show this on your own node before the task starts and explain the `&`: the command keeps running, and the terminal comes back to you.',
    ),
    answer: bi(
      'От команды удаления до TERM проходит пять секунд хука preStop. На настоящем узле удаление заняло бы около шести секунд, на узле в браузере вместе с временем `kubectl` выходит десять–двадцать. Последняя строка в журнале спутника — `bye`.',
      'Five seconds of the preStop hook pass between the delete command and TERM. On a real node the deletion would take about six seconds, and on the node in the browser, with the time of `kubectl` itself, ten to twenty. The last line in the sidecar’s log is `bye`.',
    ),
  },
  'quiz-stop': {
    minutes: 3,
    answer: bi(
      'Порядок: preStop, TERM основному контейнеру, его завершение, TERM спутнику, остановка `pause`. Во втором вопросе хук укладывается в срок, kubelet пошлёт KILL через пять секунд после TERM, и код выхода будет 137.',
      'The order: preStop, TERM to the main container, its exit, TERM to the sidecar, stopping `pause`. In the second question the hook fits in the period, the kubelet sends KILL five seconds after TERM, and the exit code is 137.',
    ),
    skip: bi('Второй вопрос можно разобрать на живой модели вместо отдельного ответа.', 'The second question can be worked through on the living model instead of a separate answer.'),
  },
  summary: { minutes: 1 },
};
