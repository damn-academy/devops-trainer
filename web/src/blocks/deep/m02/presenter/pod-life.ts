// Presenter layer of lesson deep.pod-life.

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const POD_LIFE_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 2 },
  idea: {
    minutes: 2,
    note: bi('Аналогия с дежурным, который перезапускает упавшую программу всё реже, хорошо работает и вслух: спросите зал, почему он не перезапускает её сразу.', 'The analogy of the on-call engineer who restarts a crashed program less and less often works well out loud: ask the room why he does not restart it at once.'),
  },
  api: { minutes: 3 },
  'try-api': {
    minutes: 8,
    note: bi('Команда `lab-api up` около минуты подключает kubelet к уже запущенному API-серверу (без снимка узла она ждёт ещё три-четыре минуты, пока API-сервер запустится): за это время расскажите, что такое зеркальный под. Каждая следующая команда `kubectl` идёт от двух до пятнадцати секунд, предупредите группу.', 'The command `lab-api up` takes about a minute to attach the kubelet to the API server that already runs (without the node snapshot it waits three to four more minutes for the API server to start): use that time to explain what a mirror pod is. Every following `kubectl` command takes two to fifteen seconds; warn the group.'),
    answer: bi('После `kubectl delete pod web-node-1` под через полминуту снова появляется в списке, а его контейнеры не перезапускались.', 'After `kubectl delete pod web-node-1` the pod is back in the list half a minute later, and its containers were not restarted.'),
  },
  phases: { minutes: 4 },
  'quiz-phase': { minutes: 1, answer: bi('Фаза `Running`.', 'The phase is `Running`.') },
  restart: { minutes: 3 },
  'try-crash': {
    minutes: 10,
    note: bi('До трёх перезапусков проходит около полутора минут: kubelet выжидает 10, 20 и 40 секунд.', 'It takes about a minute and a half to reach three restarts: the kubelet waits 10, 20 and 40 seconds.'),
    answer: bi('`kubectl logs crash --previous` показывает вывод прошлого запуска. Под `once` в фазе `Succeeded`, и его контейнер не перезапускается.', '`kubectl logs crash --previous` shows the output of the previous run. The pod `once` is in the phase `Succeeded`, and its container is not restarted.'),
    skip: bi('Вторую часть задания, под `once`, можно показать со своего экрана.', 'The second part of the task, the pod `once`, can be shown from your own screen.'),
  },
  'quiz-backoff': { minutes: 1, answer: bi('Около 80 секунд.', 'About 80 seconds.') },
  events: { minutes: 2 },
  probes: { minutes: 3 },
  'probe-fields': { minutes: 2 },
  'try-probes': {
    minutes: 8,
    answer: bi('В событиях пода есть `Liveness probe failed` и `Killing`, а счётчик перезапусков вырос. READY было `0/1`, а через десять секунд после `touch /tmp/ready` стало `1/1`.', 'The pod’s events show `Liveness probe failed` and `Killing`, and the restart count went up. READY was `0/1`, and ten seconds after `touch /tmp/ready` it became `1/1`.'),
  },
  'quiz-probes': {
    minutes: 2,
    answer: bi('Kubelet пометит под неготовым и перезапускать его не станет. Для долгой загрузки нужна проверка запуска на три минуты.', 'The kubelet marks the pod not ready and does not restart it. A long start needs a startup probe of three minutes.'),
  },
  'look-intro': { minutes: 1 },
  look: {
    minutes: 5,
    note: bi('Включите на модели недоступную базу и покажите, что проверка жизнеспособности, которая смотрит на базу, перезапускает здоровое приложение.', 'Turn on the unavailable database in the model and show that a liveness probe that looks at the database restarts a healthy application.'),
    skip: bi('Модель можно оставить на самостоятельный разбор.', 'The model can be left for self-study.'),
  },
  summary: { minutes: 1 },
};
