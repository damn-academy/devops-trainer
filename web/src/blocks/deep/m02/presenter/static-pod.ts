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
  idea: { minutes: 2 },
  manifest: { minutes: 3 },
  'try-write': {
    minutes: 6,
    note: bi('Сюда входит загрузка узла, около минуты. Kubelet замечает новый файл за пять-десять секунд.', 'This includes booting the node, about a minute. The kubelet notices a new file within five to ten seconds.'),
  },
  spec: { minutes: 3 },
  static: { minutes: 2 },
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
    skip: bi('Вопрос можно пропустить: тот же порядок вызовов показывает живая модель в конце урока.', 'The question can be skipped: the living model at the end of the lesson shows the same order of calls.'),
  },
  logs: { minutes: 3 },
  'try-logs': {
    minutes: 5,
    answer: bi('В файле перед каждой строкой стоят время, имя потока `stdout` и буква `F`.', 'In the file every line starts with the time, the stream name `stdout` and the letter `F`.'),
  },
  'quiz-logs': { minutes: 1, answer: bi('В файлах каталога `/var/log/pods` на узле.', 'In the files under `/var/log/pods` on the node.') },
  remove: { minutes: 2 },
  'try-remove': {
    minutes: 6,
    note: bi('Полминуты ожидания перезапуска удобно занять вопросом, изменится ли идентификатор песочницы.', 'Use the half minute of waiting for the restart to ask whether the sandbox ID will change.'),
    answer: bi('Колонка ATTEMPT у контейнера стала 1, а песочница осталась прежней. После удаления файла песочница исчезает из `crictl pods`.', 'The container’s ATTEMPT column became 1, and the sandbox stayed the same. After the file is removed, the sandbox disappears from `crictl pods`.'),
  },
  'look-intro': { minutes: 1 },
  look: {
    minutes: 4,
    note: bi('Покажите на модели опечатку в имени образа: вызов PullImage не проходит, а песочница к этому времени уже создана.', 'Show a typo in the image name on the model: the PullImage call fails, while the sandbox has already been created by then.'),
    skip: bi('Модель можно пропустить: она повторяет задания урока в обобщённом виде.', 'The model can be skipped: it repeats the lesson’s tasks in a general form.'),
  },
  summary: { minutes: 1 },
};
