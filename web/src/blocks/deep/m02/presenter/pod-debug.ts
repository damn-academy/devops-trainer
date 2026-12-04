// Presenter layer of lesson deep.pod-debug.

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const POD_DEBUG_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 2 },
  idea: {
    minutes: 2,
    note: bi(
      'Аналогия с техником перестаёт работать, когда работа закончена. Техник забирает ящик и уходит из цеха, а отладочный контейнер из пода убрать нельзя: после выхода из оболочки он остаётся в описании пода завершённым, пока под не создадут заново.',
      'The technician analogy breaks when the work is done. The technician takes his toolbox and leaves the shop, while a debugging container cannot be removed from the pod: after you leave its shell it stays in the pod spec as finished until the pod is created again.',
    ),
  },
  ladder: {
    minutes: 3,
    note: bi(
      'Частый вопрос: «Почему бы не зайти в контейнер через `kubectl exec` и не поставить нужные инструменты через `apt install`?» В минимальном образе нет ни оболочки, ни менеджера пакетов, а в обычном установка меняет работающий контейнер: при следующем перезапуске изменения пропадут, а до того под отличается от своего образа. Отладочный контейнер приносит инструменты со стороны и ничего в приложении не меняет.',
      'A frequent question: “Why not get into the container with `kubectl exec` and install the tools with `apt install`?” A minimal image has neither a shell nor a package manager, and in an ordinary one an installation changes the running container: the changes are lost on the next restart, and until then the pod differs from its image. A debugging container brings the tools from outside and changes nothing in the application.',
    ),
  },
  'quiz-ladder': {
    minutes: 2,
    answer: bi('В `kubectl logs web --previous`. Во втором вопросе процесс превысил лимит памяти, и ядро завершило его сигналом KILL.', 'In `kubectl logs web --previous`. In the second question the process went over its memory limit, and the kernel ended it with the KILL signal.'),
  },
  ephemeral: { minutes: 4 },
  'try-debug': {
    minutes: 12,
    note: bi('Каждая команда `kubectl debug` на узле в браузере идёт десять–двадцать секунд, пока kubelet создаёт отладочный контейнер. Предупредите группу, чтобы команду не прерывали.', 'Every `kubectl debug` command on the node in the browser takes ten to twenty seconds while the kubelet creates the debugging container. Warn the group not to interrupt the command.'),
    answer: bi(
      'Kubectl сообщает, что `sh` в контейнере не найден. Отладочный контейнер без `--target` видит только свои процессы, а его адрес совпадает с колонкой IP пода. В описании пода у `UPSTREAM` только ссылка на ConfigMap `quiet-config`, а сам ConfigMap уже хранит новый адрес. С `--target=web` процесс номер 1 — `/server`, и в его `/proc/1/environ` прежний адрес, с которым приложение запустилось.',
      'kubectl reports that `sh` is not found in the container. A debugging container without `--target` sees only its own processes, and its address matches the pod’s IP column. In the pod spec `UPSTREAM` has only a reference to the ConfigMap `quiet-config`, and the ConfigMap itself already holds the new address. With `--target=web` process number 1 is `/server`, and its `/proc/1/environ` holds the earlier address the application was started with.',
    ),
  },
  'quiz-ephemeral': { minutes: 1, answer: bi('Только сеть пода.', 'Only the pod’s network.') },
  summary: { minutes: 1 },
};
