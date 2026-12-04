// Presenter layer of lesson deep.pod-life.

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const POD_LIFE_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 2 },
  idea: {
    minutes: 2,
    note: bi(
      'Аналогия с дежурным, который перезапускает упавшую программу всё реже, удобна и для рассказа вслух: спросите зал, почему он не перезапускает её сразу. Неточна аналогия в одном месте: дежурный может перенести программу на другой сервер, а kubelet под никуда не переносит. Он отвечает только за свой узел, а куда поставить новый под, решают планировщик и контроллеры из третьего и четвёртого модулей.',
      'The analogy of the on-call engineer who restarts a crashed program less and less often works well aloud too: ask the room why he does not restart it at once. The analogy breaks in one place: the engineer can move the program to another server, while the kubelet moves the pod nowhere. It is responsible only for its own node, and where a new pod goes is decided by the scheduler and the controllers of modules 3 and 4.',
    ),
  },
  api: {
    minutes: 4,
    note: bi(
      'Частый вопрос: «Почему бы не перезапустить под вместо того, чтобы пересоздавать его?» Команды перезапуска пода нет, а описание пода после создания почти не меняется, поэтому под с исправлениями удаляют и создают заново. В четвёртом модуле эту работу возьмёт на себя Deployment, и команда `kubectl rollout restart` пересоздаёт его поды по одному.',
      'A frequent question: “Why not restart the pod instead of creating it again?” There is no command to restart a pod, and a pod’s spec hardly changes after creation, so a corrected pod is deleted and created again. In module 4 a Deployment takes over this work, and `kubectl rollout restart` recreates its pods one by one.',
    ),
  },
  'try-api': {
    minutes: 8,
    note: bi(
      'Команда `lab-api up` около минуты подключает kubelet к уже запущенному API-серверу (без снимка узла она ждёт ещё три-четыре минуты, пока API-сервер запустится): за это время расскажите, что такое зеркальный под. Каждая следующая команда `kubectl` идёт от двух до пятнадцати секунд, предупредите группу.',
      'The command `lab-api up` takes about a minute to attach the kubelet to the API server that already runs (without the node snapshot it waits three to four more minutes for the API server to start): use that time to explain what a mirror pod is. Every following `kubectl` command takes two to fifteen seconds; warn the group.',
    ),
    answer: bi('После `kubectl delete pod web-node-1` под через полминуту снова появляется в списке, а его контейнеры не перезапускались.', 'After `kubectl delete pod web-node-1` the pod is back in the list half a minute later, and its containers were not restarted.'),
  },
  phases: { minutes: 4 },
  'quiz-phase': { minutes: 1, answer: bi('Фаза `Running`.', 'The phase is `Running`.') },
  'look-intro': { minutes: 1 },
  look: {
    minutes: 5,
    note: bi('Включите на модели недоступную базу и покажите, что проверка жизнеспособности, которая смотрит на базу, перезапускает здоровое приложение.', 'Turn on the unavailable database in the model and show that a liveness probe that looks at the database restarts a healthy application.'),
    skip: bi('Модель можно оставить на самостоятельный разбор.', 'The model can be left for self-study.'),
  },
  restart: { minutes: 3 },
  'try-crash': {
    minutes: 10,
    note: bi(
      'На настоящем узле три перезапуска занимают около полутора минут, на узле в браузере вместе с ответами `kubectl` — две-три минуты. Пока группа ждёт, расскажите, как растёт пауза: 10, 20, 40 секунд и дальше вдвое, до пяти минут. В части с подом `once` группа увидит в колонке STATUS `Completed`, а не фазу: это причина завершения контейнера, а фаза `Succeeded` лежит в `status.phase`.',
      'On a real node three restarts take about a minute and a half, on the node in the browser, with the `kubectl` replies, two to three minutes. While the group waits, explain how the pause grows: 10, 20, 40 seconds and then twice as long each time, up to five minutes. In the part with the pod `once` the group sees `Completed` in the STATUS column, not the phase: it is the reason the container ended, and the phase `Succeeded` is in `status.phase`.',
    ),
    answer: bi(
      '`kubectl logs crash --previous` показывает вывод прошлого запуска. Под `once` в фазе `Succeeded`, колонка STATUS показывает `Completed`, и его контейнер не перезапускается.',
      '`kubectl logs crash --previous` shows the output of the previous run. The pod `once` is in the phase `Succeeded`, the STATUS column shows `Completed`, and its container is not restarted.',
    ),
    skip: bi('Вторую часть задания, под `once`, можно показать со своего экрана.', 'The second part of the task, the pod `once`, can be shown from your own screen.'),
  },
  'quiz-backoff': { minutes: 1, answer: bi('Около 80 секунд.', 'About 80 seconds.') },
  events: {
    minutes: 2,
    note: bi(
      'Частый вопрос: «Где взять события старше часа?» API-сервер по умолчанию хранит события час, поэтому их собирают заранее: экспортёром событий в систему журналов или в систему мониторинга. Без этого причина ночного сбоя к утру уже пропала.',
      'A frequent question: “Where do we get events older than an hour?” By default the API server keeps events for an hour, so they are collected beforehand: with an event exporter into a log system or a monitoring system. Without that, the cause of a night failure is gone by morning.',
    ),
  },
  probes: { minutes: 3 },
  'probe-fields': { minutes: 2 },
  'try-probes': {
    minutes: 8,
    note: bi(
      'Перезапуска по проверке жизнеспособности придётся ждать около сорока пяти секунд, а не пятнадцати. Пятнадцать секунд занимают три неудачные проверки, а потом ещё полминуты kubelet ждёт срок остановки, потому что процесс номер 1 контейнера — оболочка без обработчика, которая не получает TERM. Это повторение первого модуля, и его стоит назвать вслух.',
      'The restart by the liveness probe takes about forty-five seconds, not fifteen. Three failed probes take fifteen seconds, and then the kubelet waits another half minute of the grace period, because the container’s process 1 is a shell without a handler, which does not hear TERM. This repeats module 1, and it is worth saying aloud.',
    ),
    answer: bi('В событиях пода есть `Liveness probe failed` и `Killing`, а счётчик перезапусков вырос. READY было `0/1`, а через десять секунд после `touch /tmp/ready` стало `1/1`.', 'The pod’s events show `Liveness probe failed` and `Killing`, and the restart count went up. READY was `0/1`, and ten seconds after `touch /tmp/ready` it became `1/1`.'),
  },
  'quiz-probes': {
    minutes: 2,
    answer: bi('Kubelet пометит под неготовым и перезапускать его не станет. Для долгой загрузки нужна проверка запуска на три минуты.', 'The kubelet marks the pod not ready and does not restart it. A long start needs a startup probe of three minutes.'),
  },
  summary: { minutes: 1 },
};
