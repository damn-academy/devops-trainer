// Presenter layer of deep.ns (session 1, after deep.intro).
import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const NS_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 1 },
  what: {
    minutes: 5,
    note: bi(
      'Аналогию с добавочными телефонными номерами стоит рассказать вслух: на ней держится ответ на вопрос «почему пространство имён». Если спросят, чем это отличается от контрольной группы, ответ в конце второго абзаца: пространство имён решает, что процесс видит, а не сколько он берёт.',
      'Tell the phone-extension analogy out loud: the answer to “why namespace” rests on it. If someone asks how this differs from a cgroup, the answer is at the end of the second paragraph: a namespace decides what a process sees, not how much it takes.',
    ),
  },
  'look-intro': { minutes: 1 },
  look: {
    minutes: 4,
    note: bi(
      'Включайте пространства имён по одному и после каждого нажимайте под схемой `hostname` или `ps` от имени оболочки контейнера, а потом от имени оболочки хоста.',
      'Turn the namespaces on one at a time, and after each press `hostname` or `ps` under the diagram on behalf of the container shell, then on behalf of the host shell.',
    ),
  },
  'try-uts': {
    minutes: 5,
    note: bi('У этого урока своя учебная машина: попросите запустить её сразу, пока вы показываете схему выше.', 'This lesson has its own machine: ask learners to start it right away, while you show the diagram above.'),
    answer: bi('После `unshare --uts sh` и `hostname box` команда `hostname` печатает `box`. После `exit` на хосте остаётся прежнее имя машины.', 'After `unshare --uts sh` and `hostname box`, `hostname` prints `box`. After `exit`, the host keeps its old hostname.'),
  },
  'pid-nesting': {
    minutes: 2,
    note: bi(
      'Нарисуйте на доске две вложенные рамки, хост и контейнер, и покажите стрелку видимости: снаружи внутрь она проходит, изнутри наружу нет.',
      'Draw two nested frames on the board, the host and a container, and show the arrow of visibility: it passes from outside in, but not from inside out.',
    ),
  },
  'd-pid-tree-intro': { minutes: 1 },
  'd-pid-tree': {
    minutes: 2,
    skip: bi('Скажите одной фразой: снаружи видно всё, что внутри, а изнутри наружу не видно ничего.', 'Say it in one sentence: from outside you see everything inside, and from inside you see nothing outside.'),
  },
  'pid-fork': {
    minutes: 1,
    note: bi(
      'Флаг `--fork` слушатели путают чаще всего. Спросите, кто станет процессом номер 1, если его не указать, и дайте ответить до того, как прочитаете абзац.',
      'The `--fork` flag is what learners confuse most often. Ask who becomes process 1 without it, and let them answer before you read the paragraph.',
    ),
  },
  'pid-proc': {
    minutes: 2,
    note: bi(
      'Подчеркните, что `ps` читает `/proc`, а не спрашивает ядро. Это объясняет, почему без `--mount-proc` в новом пространстве видны процессы хоста.',
      'Stress that `ps` reads `/proc` rather than asking the kernel. This explains why the host’s processes are visible in a new namespace without `--mount-proc`.',
    ),
  },
  'try-pid': {
    minutes: 4,
    answer: bi('Нужна команда `unshare --pid --fork --mount-proc sh`. В этой оболочке `echo $$` печатает 1, а `ps` показывает две-три строки: `sh` и сам `ps`.', 'The command is `unshare --pid --fork --mount-proc sh`. In this shell `echo $$` prints 1, and `ps` shows two or three lines: `sh` and `ps` itself.'),
  },
  'quiz-fork': {
    minutes: 1,
    answer: bi('Вызов unshare создаёт пространство PID только для будущих потомков, поэтому без `--fork` оболочка остаётся в старом пространстве.', 'The unshare call creates the PID namespace only for future descendants, so without `--fork` the shell stays in the old namespace.'),
  },
  kinds: {
    minutes: 3,
    note: bi(
      'Таблицу не зачитывайте целиком: назовите четыре пространства, которые встретятся в модуле чаще остальных, PID, NET, MNT и USER, и скажите, что TIME контейнерные среды почти не используют.',
      'Do not read the whole table aloud: name the four namespaces the module meets most often, PID, NET, MNT and USER, and say that container runtimes hardly use TIME.',
    ),
  },
  'look-ns-types-intro': { minutes: 1 },
  'look-ns-types': {
    minutes: 2,
    skip: bi('Достаточно таблицы выше: типов восемь, и Docker даёт контейнеру свои пространства шести из них.', 'The table above is enough: there are eight types, and Docker gives a container its own namespaces of six of them.'),
  },
  'quiz-kinds': {
    minutes: 1,
    answer: bi('PID — нумерация процессов, NET — интерфейсы, маршруты и правила iptables, MNT — дерево точек монтирования, UTS — имя машины, IPC — общая память и очереди сообщений System V.', 'PID: process numbering; NET: interfaces, routes and iptables rules; MNT: the tree of mount points; UTS: the hostname; IPC: System V shared memory and message queues.'),
  },
  pod: {
    minutes: 3,
    note: bi('Здесь слушатели обычно оживляются, потому что это то, что они видят в Kubernetes каждый день. Спросите зал, почему контейнеры одного пода видят друг друга по `localhost`.', 'Learners usually perk up here, because this is what they see in Kubernetes every day. Ask the room why the containers of one pod see each other at `localhost`.'),
  },
  'd-pod-intro': { minutes: 1 },
  'd-pod': { minutes: 2 },
  'quiz-pod': {
    minutes: 1,
    answer: bi('Сетевое: у контейнеров пода один адрес, а общее сетевое пространство держит контейнер pause.', 'The network namespace: the pod’s containers have one address, and the pause container holds the shared network namespace.'),
  },
  where: {
    minutes: 2,
    note: bi(
      'Если у вас есть машина с Docker, покажите `ls -l /proc/<номер>/ns` у процесса контейнера и у оболочки хоста рядом: разные числа у ссылок `net` видны сразу.',
      'If you have a machine with Docker, show `ls -l /proc/<pid>/ns` for a container process and for a host shell side by side: the different numbers of the `net` links stand out at once.',
    ),
  },
  'try-lsns': {
    minutes: 2,
    answer: bi('Если слушатель ещё не запускал `unshare --net`, сетевое пространство имён в списке одно: его создало ядро при загрузке.', 'If the learner has not run `unshare --net` yet, there is one network namespace in the list: the one the kernel created at boot.'),
  },
  nsenter: {
    minutes: 2,
    note: bi('Это рецепт для работы: так разбирают сеть пода на узле Kubernetes, когда в образе нет ни оболочки, ни сетевых утилит.', 'This is a recipe for work: this is how you investigate a pod’s network on a Kubernetes node when the image has neither a shell nor network tools.'),
  },
  'try-nsenter': {
    minutes: 3,
    answer: bi('`nsenter --target <номер> --net ip link` показывает один интерфейс `lo` в состоянии DOWN: новое сетевое пространство имён пустое.', '`nsenter --target <pid> --net ip link` shows one interface, `lo`, in state DOWN: a new network namespace is empty.'),
  },
  'quiz-nsenter': {
    minutes: 1,
    answer: bi('Найти номер процесса контейнера на хосте и выполнить `nsenter --target <номер> --net ip addr`: программа берётся с хоста, а пространство имён у контейнера.', 'Find the PID of the container’s process on the host and run `nsenter --target <pid> --net ip addr`: the program comes from the host, the namespace from the container.'),
  },
  summary: { minutes: 1 },
  flags: { minutes: 1 },
  'd-ns-types': { minutes: 3 },
  persist: { minutes: 2 },
  'try-persist': {
    minutes: 3,
    answer: bi('`nsenter --uts=/run/ns/uts hostname` печатает `keeper`: пространство имён существует без процессов, потому что на него ссылается точка монтирования.', '`nsenter --uts=/run/ns/uts hostname` prints `keeper`: the namespace lives without processes because a mount point refers to it.'),
  },
  'd-process-ns-intro': { minutes: 1 },
  'd-process-ns': { minutes: 3 },
};
