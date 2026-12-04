// Presenter layer of lesson deep.static-pod.

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const STATIC_POD_PRESENTER: Record<string, PresenterNote> = {
  hook: {
    minutes: 2,
    note: bi(
      'Спросите зал, кто запускает контейнеры на узле, если API-сервер упал. Ответ дадут задания урока.',
      'Ask the room who runs the containers on a node when the API server is down. The tasks of the lesson give the answer.',
    ),
  },
  idea: {
    minutes: 2,
    note: bi(
      'Аналогия с прорабом ломается в одном месте, и об этом стоит сказать вслух. Прораб, получив новый чертёж, перестраивает дом по частям, а kubelet при изменённом файле сносит под целиком и создаёт новый, с новой песочницей и новым адресом. Группа увидит это в задании `remove`.',
      'The foreman analogy breaks in one place, and it is worth saying so aloud. A foreman given a new blueprint rebuilds the house piece by piece, while the kubelet, when the file changes, tears the pod down whole and creates a new one, with a new sandbox and a new address. The group sees this in the `remove` task.',
    ),
  },
  'look-intro': { minutes: 1 },
  look: {
    minutes: 4,
    note: bi(
      'Покажите на модели опечатку в имени образа: вызов PullImage не проходит, а песочница к этому времени уже создана. Пока вы показываете модель, узлы слушателей успевают загрузиться.',
      'Show a typo in the image name on the model: the PullImage call fails, while the sandbox has already been created by then. While you show the model, the learners’ nodes have time to boot.',
    ),
    skip: bi('Если времени мало, покажите модель только до первого запущенного контейнера.', 'If time is short, show the model only up to the first running container.'),
  },
  manifest: {
    minutes: 4,
    note: bi(
      'Порция заканчивается рассказом о том, почему узел в браузере работает медленно. Повторите это вслух: `crictl` отвечает за одну-три секунды, `kubectl` с урока 2 — за две-пятнадцать, а от записи файла до работающего контейнера проходит около сорока секунд. Покажите, как записать файл командой `cat > … <<\'EOF\'`: многие в группе пишут манифесты только в редакторе.',
      'The portion ends with why the node in the browser is slow. Repeat it aloud: `crictl` answers in one to three seconds, `kubectl` from lesson 2 on in two to fifteen, and about forty seconds pass from writing the file to a running container. Show how to write a file with `cat > … <<\'EOF\'`: many in the group write manifests only in an editor.',
    ),
  },
  'try-write': {
    minutes: 6,
    note: bi(
      'Kubelet замечает файл сразу, но на узле в браузере песочница и контейнер запускаются до минуты. Пока группа ждёт, покажите у себя `tail -f /var/log/kubelet.log`: в журнале видно, как kubelet прочитал файл и вызвал RunPodSandbox.',
      'The kubelet notices the file at once, but on the node in the browser the sandbox and the container take up to a minute to start. While the group waits, show `tail -f /var/log/kubelet.log` on your own node: the log shows the kubelet reading the file and calling RunPodSandbox.',
    ),
    answer: bi('`crictl pods` показывает песочницу `web-node-1` в состоянии Ready, а `crictl ps` — контейнер `web` в состоянии Running.', '`crictl pods` shows the sandbox `web-node-1` as Ready, and `crictl ps` shows the container `web` as Running.'),
  },
  spec: { minutes: 3 },
  static: {
    minutes: 2,
    note: bi(
      'Частый вопрос: «Чем статический под отличается от DaemonSet?» Ответ: статический под описан файлом на одном узле и живёт без API-сервера, а DaemonSet — объект в API, по которому контроллер создаёт обычный под на каждом узле; без API-сервера он ничего не создаст. Подробно о DaemonSet пойдёт речь в модуле 4.',
      'A frequent question: “How does a static pod differ from a DaemonSet?” The answer: a static pod is described by a file on one node and works without the API server, while a DaemonSet is an object in the API from which a controller creates an ordinary pod on every node; without the API server it creates nothing. Module 4 covers DaemonSets in detail.',
    ),
  },
  'quiz-static-api': {
    minutes: 1,
    answer: bi('Под etcd продолжит работать: статические поды не зависят от API-сервера.', 'The etcd pod keeps running: static pods do not depend on the API server.'),
  },
  sandbox: { minutes: 4 },
  'try-crictl': {
    minutes: 8,
    answer: bi(
      'Адрес пода из сети 10.88.0.0/16 виден в выводе `crictl inspectp`. Номера сетевых пространств имён у процесса `/pause` и у `sh` контейнера `web` одинаковые.',
      'The pod’s address from 10.88.0.0/16 is in the output of `crictl inspectp`. The network namespace numbers of the `/pause` process and of the `sh` of the `web` container are the same.',
    ),
  },
  'quiz-cri-order': {
    minutes: 1,
    answer: bi('RunPodSandbox, PullImage, CreateContainer, StartContainer.', 'RunPodSandbox, PullImage, CreateContainer, StartContainer.'),
    skip: bi('Вопрос можно пропустить: тот же порядок вызовов группа видела на модели в начале урока.', 'The question can be skipped: the group saw the same order of calls on the model at the start of the lesson.'),
  },
  logs: { minutes: 3 },
  'try-logs': {
    minutes: 5,
    answer: bi('В файле перед каждой строкой стоят время, имя потока `stdout` и буква `F`.', 'In the file every line starts with the time, the stream name `stdout` and the letter `F`.'),
  },
  'quiz-logs': { minutes: 1, answer: bi('В файлах каталога `/var/log/pods` на узле.', 'In the files under `/var/log/pods` on the node.') },
  remove: { minutes: 2 },
  'try-remove': {
    minutes: 7,
    note: bi(
      'Полминуты ожидания перезапуска удобно занять вопросом, изменится ли идентификатор песочницы. После удаления файла песочница сначала остаётся в списке в состоянии NotReady и исчезает примерно через минуту, когда её убирает сборщик мусора kubelet: предупредите группу, чтобы её не сочли поломкой.',
      'Use the half minute of waiting for the restart to ask whether the sandbox ID will change. After the file is removed, the sandbox first stays in the list as NotReady and disappears about a minute later, when the kubelet’s garbage collector removes it: warn the group so that nobody takes this for a fault.',
    ),
    answer: bi(
      'Колонка ATTEMPT у контейнера стала 1, а песочница осталась прежней. После удаления файла песочница сначала в состоянии NotReady, а через минуту исчезает из `crictl pods`.',
      'The container’s ATTEMPT column became 1, and the sandbox stayed the same. After the file is removed, the sandbox is NotReady at first and is gone from `crictl pods` a minute later.',
    ),
  },
  summary: { minutes: 1 },
};
