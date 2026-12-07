// Presenter layer of lesson deep.runtime (session 5, after deep.boundaries).

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const RUNTIME_PRESENTER: Record<string, PresenterNote> = {
  hook: {
    minutes: 2,
    note: bi(
      'У этого урока своя машина: запустите её сейчас, пока идёт рассказ о цепочке программ, чтобы к заданию с `runc spec` она уже загрузилась.',
      'This lesson has its own machine: start it now, while you talk about the chain of programs, so that it has booted by the time of the `runc spec` task.',
    ),
  },
  chain: {
    minutes: 4,
    note: bi(
      'Если у вас есть машина с Docker, покажите цепочку живьём: запустите `docker run -d nginx` и выполните `ps -ef --forest`, где родителем процесса nginx стоит `containerd-shim-runc-v2`, а самого runc в списке уже нет. На учебной машине Docker нет.',
      'If you have a machine with Docker, show the chain live: run `docker run -d nginx` and then `ps -ef --forest`, where `containerd-shim-runc-v2` is the parent of the nginx process and runc itself is no longer in the list. There is no Docker on the lesson machine.',
    ),
  },
  'look-intro': { minutes: 1 },
  look: {
    minutes: 4,
    note: bi(
      'Проиграйте цепочку для Docker, затем переключите начало на kubelet и спросите зал, какие звенья исчезли. Кнопкой «Перезапустить containerd» покажите, что контейнер продолжает работать, потому что его держит shim.',
      'Play the chain for Docker, then switch the start to kubelet and ask the room which links disappeared. Use the “Restart containerd” button to show that the container keeps running because the shim holds it.',
    ),
  },
  'quiz-shim': {
    minutes: 2,
    answer: bi(
      'Runc только собирает среду, запускает процесс и завершается, а shim остаётся родителем, держит ввод и вывод контейнера и забирает его код выхода.',
      'The runc program only builds the environment, starts the process and exits, while the shim stays as the parent, holds the container’s input and output and collects its exit code.',
    ),
  },
  cri: {
    minutes: 2,
    note: bi(
      'Часто спрашивают, работает ли Docker в Kubernetes. Ответ: образы Docker работают, а dockerd в цепочке запуска с версии 1.24 нет.',
      'People often ask whether Docker works in Kubernetes. The answer: Docker images do, while dockerd has not been in the launch chain since version 1.24.',
    ),
  },
  'quiz-kubelet': {
    minutes: 1,
    answer: bi(
      'Нужна контейнерная среда с интерфейсом CRI, например containerd или CRI-O; dockerd для этого не нужен.',
      'A container runtime that speaks CRI, for example containerd or CRI-O; dockerd is not needed.',
    ),
  },
  oci: {
    minutes: 4,
    note: bi(
      'Пройдите по таблице и для каждой строки назовите урок модуля, где слушатели делали это руками. Так таблица становится повторением модуля.',
      'Go through the table and for each row name the lesson of the module where learners did this by hand. This makes the table a review of the module.',
    ),
  },
  'd-bundle-intro': { minutes: 1 },
  'd-bundle': {
    minutes: 3,
    skip: bi(
      'Таблица в предыдущей порции говорит то же самое; переходите сразу к заданию с `runc spec`.',
      'The table in the previous portion says the same; go straight to the `runc spec` task.',
    ),
  },
  'oci-history': { minutes: 2 },
  'd-runtime': { minutes: 3 },
  'try-spec': {
    minutes: 9,
    note: bi(
      'На машине урока нет ни Docker, ни containerd, есть только runc и готовый корень в `/lab/bundle/rootfs`. Чаще всего задание ломается на правке `config.json`: лишняя или пропущенная запятая делает файл неправильным JSON, и проверка об этом скажет.',
      'The lesson machine has neither Docker nor containerd, only runc and a ready root filesystem in `/lab/bundle/rootfs`. The task most often breaks on the edit of `config.json`: an extra or a missing comma makes the file invalid JSON, and the check says so.',
    ),
    answer: bi(
      'В `config.json` после `runc spec` в разделе `linux.namespaces` перечислены пространства имён pid, network, ipc, uts и mount (в новых версиях runc ещё cgroup), а в `process.args` стоит `["sh"]`.',
      'After `runc spec`, the `linux.namespaces` section of `config.json` lists the pid, network, ipc, uts and mount namespaces (newer versions of runc add cgroup), and `process.args` is `["sh"]`.',
    ),
  },
  'try-run': {
    minutes: 7,
    answer: bi(
      '`runc list` показывает контейнер `prior-box` в состоянии running и номер его процесса в столбце PID. По этому номеру `lsns -p` показывает собственные пространства имён контейнера, а `/proc/<номер>/cgroup` — его группу; после добавления лимита `memory.max` в ней равно 67108864.',
      '`runc list` shows the container `prior-box` as running, with its PID in the PID column. With this PID, `lsns -p` shows the container’s own namespaces, and `/proc/<PID>/cgroup` shows its group; after the limit is added, `memory.max` in that group equals 67108864.',
    ),
  },
  'quiz-order': {
    minutes: 2,
    answer: bi(
      'docker, dockerd, containerd, containerd-shim, runc, процесс контейнера.',
      'docker, dockerd, containerd, containerd-shim, runc, the container’s process.',
    ),
  },
  summary: { minutes: 1 },
};
