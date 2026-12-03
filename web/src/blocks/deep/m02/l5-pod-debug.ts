// Lesson 5 «Отладка пода: события, журналы и ephemeral-контейнер»
// (module-02/text-2.ru.md, Урок 5). Portions: what the kubelet has already
// recorded (phase, events, logs, lastState); the ephemeral container and
// --target with the noshell, debug and target steps; the structural diagram
// deep.d.debug.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { DEBUG_LAB } from './practice/tasks-debug';
import { M, src } from './sources';
import { detail, mcq, options, practice, quiz, step, text } from './shared';

export const POD_DEBUG_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m02-debug-previous',
    bi(
      'Контейнер падает сразу после запуска, и `kubectl logs web` ничего не показывает. Где искать сообщение об ошибке?',
      'A container crashes right after it starts, and `kubectl logs web` shows nothing. Where do you look for the error message?',
    ),
    options(
      [bi('В `kubectl logs web --previous`.', 'In `kubectl logs web --previous`.'), bi('Там журнал запуска, который упал.', 'It holds the log of the run that crashed.')],
      [
        bi('В `kubectl exec web -- cat /var/log/app.log`.', 'In `kubectl exec web -- cat /var/log/app.log`.'),
        bi('Контейнер не работает, войти в него нельзя, а файлы его корня пропали вместе с упавшим запуском.', 'The container is not running, you cannot get into it, and the files of its root went away with the run that crashed.'),
      ],
      [
        bi('В etcd.', 'In etcd.'),
        bi('Журналы контейнеров хранятся в файлах на узле, а не в etcd.', 'Container logs are kept in files on the node, not in etcd.'),
      ],
    ),
    ['deep.container-logs'],
  ),
  mcq(
    'deep.q.m02-debug-oom',
    bi(
      'Под завершился с `lastState.terminated.exitCode: 137` и `reason: OOMKilled`. Что произошло?',
      'A pod ended with `lastState.terminated.exitCode: 137` and `reason: OOMKilled`. What happened?',
    ),
    options(
      bi('Процесс превысил лимит памяти, и OOM killer ядра завершил его сигналом KILL.', 'The process went over its memory limit, and the kernel’s OOM killer ended it with the KILL signal.'),
      [
        bi('Не прошла проверка жизнеспособности.', 'The liveness probe failed.'),
        bi('Тогда код тоже мог бы быть 137, но причина была бы `Error`, а в событиях — сообщение о проверке.', 'Then the code could be 137 too, but the reason would be `Error`, and the events would have a message about the probe.'),
      ],
    ),
    ['deep.container-state'],
  ),
  mcq(
    'deep.q.m02-debug-target',
    bi(
      'Что видит ephemeral-контейнер, запущенный командой `kubectl debug` без флага `--target`?',
      'What does an ephemeral container started with `kubectl debug` without the `--target` flag see?',
    ),
    options(
      [bi('Только сеть пода.', 'Only the pod’s network.'), bi('Он входит в песочницу пода, а пространство PID у него своё, поэтому процессов приложения он не видит.', 'It joins the pod’s sandbox, but its PID namespace is its own, so it does not see the application’s processes.')],
      [
        bi('Процессы и файлы приложения.', 'The application’s processes and files.'),
        bi('Без `--target` у отладочного контейнера своё пространство PID и свой корень.', 'Without `--target` the debugging container has its own PID namespace and its own root.'),
      ],
      [
        bi('Только узел, без сети пода.', 'Only the node, without the pod’s network.'),
        bi('Ephemeral-контейнер запускается в песочнице пода и делит с подом сетевое пространство.', 'An ephemeral container starts in the pod’s sandbox and shares the network namespace with the pod.'),
      ],
    ),
    ['deep.ephemeral'],
  ),
];

export const podDebug: Lesson = {
  id: 'deep.pod-debug',
  block: 'deep',
  title: bi('Отладка пода: события, журналы и ephemeral-контейнер', 'Debugging a pod: events, logs and an ephemeral container'),
  summary: bi(
    'Отладку пода начинают с того, что записал kubelet: фаза и причина в `kubectl get pod`, события в `kubectl describe pod`, журнал прошлого запуска в `kubectl logs --previous` и код выхода в `lastState`. Если этого мало, команда `kubectl debug` добавляет в работающий под ephemeral-контейнер со своими инструментами.',
    'Debugging a pod starts with what the kubelet has recorded: the phase and reason in `kubectl get pod`, the events in `kubectl describe pod`, the log of the previous run in `kubectl logs --previous` and the exit code in `lastState`. If that is not enough, `kubectl debug` adds an ephemeral container with its own tools to the running pod.',
  ),
  introduces: [],
  uses: ['deep.pod', 'deep.kubelet', 'deep.namespace', 'deep.cri', 'deep.cgroup', 'deep.sandbox', 'deep.container-logs', 'deep.pod-phase', 'deep.container-state', 'deep.events', 'deep.liveness'],
  tier: 'core',
  minutes: 35,
  sources: src([M.ephemeral, M.debugPod, M.lifecycle], [M.ruLifecycle, M.ephemeral, M.debugPod]),
  sections: [
    text(
      'hook',
      'Под с приложением работает, но отвечает не то, что нужно, и вы хотите посмотреть на него изнутри. Команда `kubectl exec -it web -- sh` отвечает, что в контейнере нет оболочки: образ собран из одного исполняемого файла, без оболочки, `ps` и `cat`, как теперь делают многие, чтобы образ был меньше и в нём нечем было воспользоваться взломщику. Перезапускать под с другим образом нельзя, потому что тогда пропадёт состояние, которое вы хотите увидеть. Для такого случая у Kubernetes есть временный отладочный контейнер, который добавляют в работающий под.',
      'A pod with an application is running, but it answers the wrong thing, and you want to look at it from the inside. The command `kubectl exec -it web -- sh` replies that the container has no shell: the image is built from a single executable, without a shell, `ps` or `cat`, as many do now, so that the image is smaller and an attacker has nothing in it to use. Restarting the pod with a different image is not an option, because then the state you want to see would be lost. For this case Kubernetes has a temporary debugging container that is added to the running pod.',
      'hook',
    ),
    text(
      'idea',
      'Когда в работающем цехе ломается станок, его не выключают и не везут в мастерскую, иначе пропадёт то, что нужно увидеть. В цех пускают техника с собственным ящиком инструментов: он стоит рядом со станком и видит то же, что рабочие, но инструменты у него свои. Ephemeral-контейнер — такой техник для пода: временный контейнер со своим образом и инструментами, который kubelet добавляет в уже работающий под, не перезапуская его. Но прежде чем звать техника, читают журнал смены, то есть всё, что kubelet уже записал о поде.',
      'When a machine breaks down in a working shop, it is not switched off and taken to the repair room, or what needs to be seen would be lost. A technician with his own toolbox is let into the shop: he stands next to the machine and sees what the workers see, but the tools are his own. An ephemeral container is such a technician for a pod: a temporary container with its own image and tools that the kubelet adds to an already running pod without restarting it. But before calling the technician, you read the shift log, that is, everything the kubelet has already recorded about the pod.',
      'hook',
    ),
    text(
      'ladder',
      'Отладку пода начинают с того, что kubelet уже записал. Команда `kubectl get pod` показывает фазу и причину ожидания. Раздел Events в выводе `kubectl describe pod` показывает последние события пода: не скачался образ, не нашёлся ConfigMap, не прошла проверка, контейнер перезапущен. Команда `kubectl logs` показывает журнал текущего запуска контейнера, а `kubectl logs --previous` — журнал предыдущего, и это главный источник, когда контейнер падает: текущий запуск ещё ничего не успел написать. Если у пода несколько контейнеров, нужный выбирают флагом `-c`.\n\nКод выхода предыдущего запуска лежит в `status.containerStatuses[].lastState.terminated`: код 137 вместе с причиной `OOMKilled` говорит о лимите памяти, код 137 без неё — о сигнале KILL, например после неудачной проверки жизнеспособности или истёкшего срока остановки, а код 1 или другой небольшой код — об ошибке самого приложения.',
      'Debugging a pod starts with what the kubelet has already recorded. `kubectl get pod` shows the phase and the waiting reason. The Events section in the output of `kubectl describe pod` shows the pod’s latest events: the image did not pull, a ConfigMap was not found, a probe failed, the container was restarted. `kubectl logs` shows the log of the container’s current run, and `kubectl logs --previous` the log of the previous one, and that is the main source when a container crashes: the current run has not had time to write anything yet. If the pod has several containers, you choose the one you need with the `-c` flag.\n\nThe exit code of the previous run is in `status.containerStatuses[].lastState.terminated`: code 137 together with the reason `OOMKilled` points to the memory limit, code 137 without it to the KILL signal, for example after a failed liveness probe or an expired grace period, and code 1 or another small code to an error in the application itself.',
    ),
    quiz('quiz-ladder', 'deep.q.m02-debug-previous', 'deep.q.m02-debug-oom'),
    text(
      'ephemeral',
      'Если записанного kubelet не хватает, в под добавляют [[deep.ephemeral|ephemeral-контейнер]], то есть временный отладочный контейнер. Его описание не входит в исходное описание пода: команда `kubectl debug` отправляет его в API отдельным запросом, а kubelet запускает новый контейнер в уже работающей песочнице. Поэтому он видит тот же сетевой адрес и те же порты, что и приложение, а со своим образом приносит в под нужные инструменты. У ephemeral-контейнера нет портов, проверок и ресурсов, его нельзя перезапустить или удалить отдельно, и он исчезает вместе с подом.\n\nФлаг `--target` добавляет ещё одну возможность: ephemeral-контейнер входит в пространство имён PID указанного контейнера. Тогда `ps` показывает процессы приложения, а через `/proc/1/root` видна файловая система его контейнера, через `/proc/1/environ` — его переменные окружения. Вы делали то же самое в модуле 1, когда входили в пространства чужого процесса командой `nsenter`, и kubelet здесь просит контейнерную среду сделать то же самое.\n\n```\nkubectl debug -it web --image=busybox:1.37 --target=web -- sh\n```\n\nУ команды есть и другие режимы: `--copy-to` создаёт копию пода с изменённым описанием, например с другим образом или командой, а `kubectl debug node/<узел>` запускает под с доступом к файловой системе узла. Оба режима полезны, но первый не трогает работающий под, а второй смотрит на узел, а не в под.',
      'If what the kubelet has recorded is not enough, you add an [[deep.ephemeral|ephemeral container]], a temporary debugging container, to the pod. Its spec is not part of the pod’s original spec: `kubectl debug` sends it to the API as a separate request, and the kubelet starts a new container in the sandbox that is already running. That is why it sees the same network address and the same ports as the application, while its own image brings the tools you need into the pod. An ephemeral container has no ports, probes or resources, it cannot be restarted or removed on its own, and it disappears together with the pod.\n\nThe `--target` flag adds one more ability: the ephemeral container joins the PID namespace of the named container. Then `ps` shows the application’s processes, `/proc/1/root` shows the file system of its container, and `/proc/1/environ` its environment variables. You did the same in module 1 when you entered the namespaces of another process with `nsenter`, and here the kubelet asks the container runtime to do the same thing.\n\n```\nkubectl debug -it web --image=busybox:1.37 --target=web -- sh\n```\n\nThe command has other modes too: `--copy-to` creates a copy of the pod with a changed spec, for example with a different image or command, and `kubectl debug node/<node>` starts a pod with access to the node’s file system. Both modes are useful, but the first does not touch the running pod, and the second looks at the node rather than into the pod.',
    ),
    step('try-debug', DEBUG_LAB, ['noshell', 'debug', 'target']),
    quiz('quiz-ephemeral', 'deep.q.m02-debug-target'),
    ...detail(
      'deep.d.debug',
      bi(
        'Схема ниже показывает, куда попадает отладочный контейнер. Слева путь команды `kubectl debug`: она идёт в API-сервер, а оттуда описание нового контейнера получает kubelet. Справа под: наверху песочница, общая для всех контейнеров пода, ниже контейнер приложения из образа без оболочки и пунктиром отладочный контейнер со своими инструментами. Включите переключатель `--target=web` и посмотрите, что меняется в пространстве PID.',
        'The diagram below shows where the debugging container ends up. On the left is the path of `kubectl debug`: it goes to the API server, and from there the kubelet gets the spec of the new container. On the right is the pod: at the top the sandbox shared by all the pod’s containers, below it the application container from an image without a shell and, dashed, the debugging container with its own tools. Turn on the `--target=web` switch and see what changes in the PID namespace.',
      ),
      bi(
        'Переключатель над схемой добавляет флаг `--target=web`. Щелчок по любому элементу открывает карточку: что это, кто его создаёт и какой командой его увидеть на настоящем узле.',
        'The switch above the diagram adds the `--target=web` flag. Clicking any element opens a card: what it is, who creates it and which command shows it on a real node.',
      ),
    ),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Отладку пода начинают с того, что записал kubelet: фаза и причина в `kubectl get pod`, события в `kubectl describe pod`, журнал прошлого запуска в `kubectl logs --previous` и код выхода в `lastState`. Если этого мало, команда `kubectl debug` добавляет в работающий под ephemeral-контейнер со своими инструментами. Он делит с подом сеть, а с флагом `--target` входит в пространство PID приложения и через `/proc/1/root` видит его файлы, даже если в образе приложения нет оболочки.',
        'Debugging a pod starts with what the kubelet has recorded: the phase and reason in `kubectl get pod`, the events in `kubectl describe pod`, the log of the previous run in `kubectl logs --previous` and the exit code in `lastState`. If that is not enough, `kubectl debug` adds an ephemeral container with its own tools to the running pod. It shares the network with the pod, and with the `--target` flag it joins the application’s PID namespace and sees its files through `/proc/1/root`, even if the application’s image has no shell.',
      ),
    },
    practice('pod-debug'),
  ],
};
