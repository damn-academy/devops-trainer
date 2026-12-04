// Lesson 4 «Порядок запуска и остановки пода» (module-02/text-2.ru.md, Урок 4).
// Portions: init containers and native sidecars with the init and sidecar
// steps; preStop, TERM and KILL within the grace period and the whole stop
// order with the prestop and grace steps; the living model deep.pod-order.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { ORDER_LAB } from './tasks-pod-order';
import { M, src } from './sources';
import { look, mcq, options, quiz, step, text } from './shared';

export const POD_ORDER_QUIZ: QuizItem[] = [
  {
    id: 'deep.q.m02-order-stop',
    kind: 'order',
    prompt: bi(
      'Расставьте события остановки пода с одним основным контейнером и одним встроенным спутником по порядку',
      'Put the events of stopping a pod with one main container and one native sidecar in order',
    ),
    steps: [
      { id: 'prestop', text: bi('хук preStop основного контейнера', 'the preStop hook of the main container') },
      { id: 'term-app', text: bi('сигнал TERM основному контейнеру', 'the TERM signal to the main container') },
      { id: 'app-exit', text: bi('основной контейнер завершился', 'the main container has exited') },
      { id: 'term-sidecar', text: bi('сигнал TERM спутнику', 'the TERM signal to the sidecar') },
      { id: 'pause', text: bi('остановка песочницы `pause`', 'stopping the `pause` sandbox') },
    ],
    concepts: ['deep.prestop', 'deep.sidecar'],
  },
  mcq(
    'deep.q.m02-order-grace',
    bi(
      'У пода `terminationGracePeriodSeconds: 30`, хук preStop — `sleep 25`, а приложению после TERM нужно десять секунд, чтобы закрыть соединения. Что произойдёт?',
      'A pod has `terminationGracePeriodSeconds: 30`, its preStop hook is `sleep 25`, and after TERM the application needs ten seconds to close its connections. What will happen?',
    ),
    options(
      bi('Через пять секунд после TERM kubelet пошлёт KILL, и контейнер завершится с кодом 137.', 'Five seconds after TERM the kubelet will send KILL, and the container will exit with code 137.'),
      [
        bi('Приложение успеет: у него свои тридцать секунд после TERM.', 'The application will make it: it has its own thirty seconds after TERM.'),
        bi('Срок один на всю остановку, и хук preStop тратит его так же, как обработка TERM.', 'There is one period for the whole stop, and the preStop hook uses it up just as handling TERM does.'),
      ],
      [
        bi('Kubelet не выполнит хук, потому что он слишком длинный.', 'The kubelet will not run the hook because it is too long.'),
        bi('Kubelet выполняет хук, а когда срок кончается, завершает контейнер сигналом KILL.', 'The kubelet runs the hook, and when the period runs out it ends the container with the KILL signal.'),
      ],
    ),
    ['deep.grace-period', 'deep.prestop'],
  ),
  mcq(
    'deep.q.m02-order-sidecar',
    bi(
      'Чем встроенный спутник (init-контейнер с `restartPolicy: Always`) отличается от второго контейнера в списке `containers`?',
      'How does a native sidecar (an init container with `restartPolicy: Always`) differ from a second container in the `containers` list?',
    ),
    options(
      [bi('Запускается раньше основных контейнеров и останавливается позже них.', 'It starts before the main ones and stops after.'), bi('Kubelet запускает его до основных контейнеров, а останавливает после них.', 'The kubelet starts it before the main containers and stops it after them.')],
      [
        bi('Он не перезапускается при падении.', 'It is not restarted when it crashes.'),
        bi('Наоборот, у встроенного спутника `restartPolicy: Always`, и kubelet перезапускает его всегда.', 'On the contrary, a native sidecar has `restartPolicy: Always`, and the kubelet always restarts it.'),
      ],
      [
        bi('Он работает в отдельной песочнице со своим адресом.', 'It runs in a separate sandbox with its own address.'),
        bi('Все контейнеры пода, включая init-контейнеры и спутников, работают в одной песочнице.', 'All containers of a pod, init containers and sidecars included, run in one sandbox.'),
      ],
    ),
    ['deep.sidecar'],
  ),
];

export const podOrder: Lesson = {
  id: 'deep.pod-order',
  block: 'deep',
  title: bi('Порядок запуска и остановки пода', 'The start and stop order of a pod'),
  summary: bi(
    'Init-контейнеры kubelet запускает по одному до основных и ждёт, пока каждый завершится с кодом 0; до тех пор под в фазе `Pending` и статусе `Init:…`. Встроенный спутник — init-контейнер с `restartPolicy: Always`: kubelet запускает его раньше основных контейнеров, не ждёт его завершения, а останавливает после них.',
    'The kubelet runs init containers one at a time before the main ones and waits for each to exit with code 0; until then the pod is in the `Pending` phase with the status `Init:…`. A native sidecar is an init container with `restartPolicy: Always`: the kubelet starts it before the main containers, does not wait for it to exit, and stops it after them.',
  ),
  introduces: [],
  uses: ['deep.pod', 'deep.kubelet', 'deep.signal', 'deep.pid1', 'deep.sandbox', 'deep.pod-spec', 'deep.pod-phase', 'deep.restart-policy', 'deep.backoff', 'deep.startup-probe', 'deep.emptydir'],
  tier: 'core',
  minutes: 50,
  sources: src([M.init, M.sidecar, M.hooks, M.k8sTermination], [M.ruInit, M.ruLifecycle, M.sidecar, M.hooks]),
  sections: [
    text(
      'hook',
      'Каждая выкладка новой версии приложения обрывает несколько запросов: пользователи видят ошибку 502 в те самые секунды, когда старые поды останавливаются. В другом приложении журнал последних секунд работы пропадает, потому что контейнер, отправлявший журнал, остановился раньше основного. В третьем приложение запускается раньше, чем готова его база данных, и падает. Все три истории о порядке, в котором kubelet запускает и останавливает контейнеры пода, и в этом уроке вы научитесь этим порядком управлять.',
      'Every rollout of a new version of an application cuts off a few requests: users see a 502 error during the seconds when the old pods are stopping. In another application the log of the last seconds of work disappears, because the container that shipped the log stopped before the main one. In a third, the application starts before its database is ready and crashes. All three stories are about the order in which the kubelet starts and stops the containers of a pod, and in this lesson you will learn to control that order.',
      'hook',
    ),
    text(
      'idea',
      'Вспомните спектакль. До выхода актёров рабочие сцены расставляют декорации, и пока они не закончили, занавес не поднимают. Суфлёр садится в будку раньше актёров и уходит последним, когда все актёры покинули сцену. А когда театр закрывается, зрителей сначала перестают пускать в зал, потом вежливо просят на выход, и только потом задержавшихся выводит охрана. Под устроен так же: init-контейнеры готовят сцену до приложения, контейнеры-спутники работают рядом с приложением и уходят после него, а остановка идёт в три шага — пауза, вежливая просьба TERM и принудительный KILL, когда срок истёк. В этом уроке вы научитесь управлять каждым из этих шагов.',
      'Think of a play. Before the actors come on, the stagehands set up the scenery, and until they have finished the curtain does not go up. The prompter takes the box before the actors and leaves last, when all the actors have left the stage. And when the theatre closes, the audience is first no longer let into the hall, then politely asked to leave, and only then does security see out those who linger. A pod works the same way: init containers prepare the stage before the application, sidecar containers work beside the application and leave after it, and stopping goes in three steps — a pause, the polite request TERM, and the forced KILL when the time is up. In this lesson you will learn to control each of these steps.',
      'hook',
    ),
    ...look(
      'deep.pod-order',
      bi(
        'Схема ниже показывает запуск и остановку пода. Слева init-контейнеры, посередине спутник, справа основной контейнер, вверху статус пода, а справа внизу при остановке появляются часы со сроком `terminationGracePeriodSeconds`. Нажмите «Проиграть» и проследите, кто кого ждёт при запуске. Потом нажмите «Удалить под» и посмотрите, в каком порядке контейнеры получают preStop, TERM и KILL и сколько секунд срока остаётся каждому.',
        'The diagram below shows a pod starting and stopping. On the left are the init containers, in the middle the sidecar, on the right the main container, at the top the pod’s status, and at the bottom right, when stopping, a clock appears with the `terminationGracePeriodSeconds` period. Press “Play” and follow who waits for whom at start. Then press “Delete the pod” and see in what order the containers get preStop, TERM and KILL and how many seconds of the period are left to each.',
      ),
      bi(
        'Нажмите „Проиграть“, чтобы увидеть запуск пода, а потом „Удалить под“, чтобы увидеть остановку. Часы отсчитывают срок terminationGracePeriodSeconds, конверты — хук preStop и сигналы TERM и KILL. Ручки меняют хук, срок, поведение приложения и вид спутника. В разделе „Сломать“ init-контейнер не дожидается базы данных.',
        'Press “Play” to see the pod start, and then “Delete the pod” to see it stop. The clock counts down the terminationGracePeriodSeconds period, and the envelopes are the preStop hook and the TERM and KILL signals. The controls change the hook, the period, the application’s behaviour and the kind of sidecar. In the “Break it” section the init container never sees the database.',
      ),
    ),
    text(
      'init',
      'Иногда до запуска приложения нужно что-то сделать: дождаться, пока откроется порт базы данных, скачать файлы, поменять права на каталоге. Для этого в описании пода есть второй список контейнеров, `initContainers`. [[deep.init-container|Init-контейнеры]] kubelet запускает по одному в том порядке, в котором они перечислены, и каждый следующий запускает только после того, как предыдущий завершился с кодом 0. Контейнеры из списка `containers` запускаются только после всех init-контейнеров.\n\nЕсли init-контейнер завершился с ошибкой, kubelet перезапускает его с той же растущей задержкой, что и обычный контейнер, и под остаётся в фазе `Pending`. Колонка STATUS в это время показывает `Init:0/2` (сколько из скольких init-контейнеров завершилось), `Init:Error` или `Init:CrashLoopBackOff`. Init-контейнеры работают в той же песочнице, что и остальные, поэтому видят тот же сетевой адрес и те же тома: файл, который init-контейнер положил в emptyDir, приложение найдёт на месте.\n\nБывают и вспомогательные контейнеры, которые должны работать всё время рядом с приложением: отправлять его журналы, обновлять сертификаты, проксировать соединения. Такие контейнеры называют спутниками (sidecar). Долгое время их записывали в общий список `containers`, и это создавало две проблемы. Kubernetes не гарантировал, что спутник запустится раньше приложения, и при остановке завершал все контейнеры одновременно, так что спутник, отправлявший журнал, мог уйти раньше, чем приложение напишет последние строки. А под с заданием, которое должно завершиться, не завершался никогда, потому что спутник работал вечно.\n\nУ Kubernetes есть [[deep.sidecar|встроенные контейнеры-спутники]]: с версии 1.29 они включены по умолчанию, а с 1.33 стабильны. Спутник записывают в список `initContainers` и ставят ему `restartPolicy: Always`. Kubelet запускает его в порядке init-контейнеров, но не ждёт, пока он завершится: как только спутник запущен (а если у него есть проверка запуска, то как только она прошла), kubelet переходит к следующему init-контейнеру. Спутник работает всё время жизни пода, kubelet перезапускает его при падении независимо от политики пода, а останавливает только после того, как остановились все основные контейнеры, и в обратном порядке запуска.\n\n```yaml\nspec:\n  initContainers:\n  - name: wait-db\n    image: busybox:1.37\n    command: ["sh", "-c", "until nc -z db 5432; do sleep 1; done"]\n  - name: shipper\n    image: busybox:1.37\n    restartPolicy: Always\n    command: ["sh", "-c", "tail -F /data/app.log"]\n  containers:\n  - name: app\n    image: busybox:1.37\n```',
      'Sometimes something has to be done before the application starts: wait for the database port to open, download files, change the permissions of a directory. For this the pod spec has a second list of containers, `initContainers`. The kubelet runs [[deep.init-container|init containers]] one at a time in the order they are listed, and starts each next one only after the previous one has exited with code 0. The containers from the `containers` list start only after all the init containers.\n\nIf an init container exits with an error, the kubelet restarts it with the same growing back-off as an ordinary container, and the pod stays in the `Pending` phase. Meanwhile the STATUS column shows `Init:0/2` (how many of how many init containers have finished), `Init:Error` or `Init:CrashLoopBackOff`. Init containers run in the same sandbox as the others, so they see the same network address and the same volumes: a file an init container put into an emptyDir will be there for the application.\n\nThere are also helper containers that have to run beside the application all the time: ship its logs, renew certificates, proxy connections. Such containers are called sidecars. For a long time they were written into the common `containers` list, and that caused two problems. Kubernetes did not guarantee that the sidecar would start before the application, and when stopping it ended all containers at once, so a sidecar shipping the log could leave before the application wrote its last lines. And a pod running a job that is meant to finish never finished, because the sidecar ran forever.\n\nKubernetes has [[deep.sidecar|native sidecar containers]]: they are enabled by default since version 1.29 and stable since 1.33. A sidecar is written into the `initContainers` list and given `restartPolicy: Always`. The kubelet starts it in its place among the init containers but does not wait for it to exit: as soon as the sidecar is started (and if it has a startup probe, as soon as the probe has passed), the kubelet moves on to the next init container. The sidecar runs for the pod’s whole life, the kubelet restarts it when it crashes regardless of the pod’s policy, and stops it only after all the main containers have stopped, in the reverse order of starting.\n\n```yaml\nspec:\n  initContainers:\n  - name: wait-db\n    image: busybox:1.37\n    command: ["sh", "-c", "until nc -z db 5432; do sleep 1; done"]\n  - name: shipper\n    image: busybox:1.37\n    restartPolicy: Always\n    command: ["sh", "-c", "tail -F /data/app.log"]\n  containers:\n  - name: app\n    image: busybox:1.37\n```',
    ),
    step('try-start', ORDER_LAB, ['init', 'sidecar']),
    quiz('quiz-sidecar', 'deep.q.m02-order-sidecar'),
    text(
      'stop',
      'Остановка пода начинается, когда его удаляют из API: API-сервер помечает под временем удаления, и kubelet начинает остановку. Сначала для каждого контейнера, у которого есть [[deep.prestop|хук preStop]], kubelet выполняет его: команду внутри контейнера или HTTP-запрос. Только когда хук закончился, kubelet просит контейнерную среду послать первому процессу контейнера сигнал TERM. Затем kubelet ждёт, пока процесс завершится, но не дольше, чем позволяет [[deep.grace-period|terminationGracePeriodSeconds]], по умолчанию тридцать секунд. Время хука входит в этот срок: если хук занял двадцать секунд, на обработку TERM останется десять. Если хук не уложился в срок, kubelet перестаёт его ждать, но всё же посылает приложению TERM и даёт ему ещё две секунды, а уже потом KILL. Когда срок вышел, kubelet посылает KILL, и контейнер завершается с кодом 137, как вы видели в первом модуле.\n\nХук preStop нужен для двух вещей. Первая — приложение, которое не умеет обрабатывать TERM, можно остановить аккуратно командой вроде `nginx -s quit`. Вторая — пауза перед остановкой. Когда под удаляют, Kubernetes параллельно убирает его адрес из списков, по которым балансировщики и другие узлы отправляют ему запросы, но это происходит не мгновенно. Если приложение закроет порт сразу, запросы, отправленные в эти секунды, получат ошибку, и это те самые ошибки 502 при каждой выкладке. Хук `preStop` с командой `sleep 5` даёт остальному кластеру время перестать слать поду запросы, и только потом приложение получает TERM. Эта пауза и есть шаг «перестать пускать зрителей в зал» из аналогии с театром.',
      'Stopping a pod begins when it is deleted from the API: the API server marks the pod with a deletion time, and the kubelet starts the stop. First, for each container that has a [[deep.prestop|preStop hook]], the kubelet runs it: a command inside the container or an HTTP request. Only when the hook has finished does the kubelet ask the container runtime to send the TERM signal to the container’s first process. Then the kubelet waits for the process to exit, but no longer than [[deep.grace-period|terminationGracePeriodSeconds]] allows, thirty seconds by default. The hook’s time counts against this period: if the hook took twenty seconds, ten are left for handling TERM. If the hook does not finish within the period, the kubelet stops waiting for it, but still sends the application TERM and gives it two more seconds before KILL. When the period is over, the kubelet sends KILL, and the container exits with code 137, as you saw in module 1.\n\nThe preStop hook is needed for two things. First, an application that cannot handle TERM can be stopped cleanly with a command such as `nginx -s quit`. Second, a pause before stopping. When a pod is deleted, Kubernetes at the same time removes its address from the lists by which load balancers and other nodes send it requests, but this does not happen instantly. If the application closes its port right away, requests sent in those seconds get an error, and those are the 502 errors on every rollout. A `preStop` hook with the command `sleep 5` gives the rest of the cluster time to stop sending requests to the pod, and only then does the application get TERM. This pause is the step of no longer letting the audience into the hall from the theatre analogy.',
    ),
    text(
      'order',
      'Порядок остановки пода целиком такой. Сначала останавливаются основные контейнеры, все одновременно: у каждого выполняется preStop, затем TERM, затем, если нужно, KILL. Когда все основные контейнеры завершились, kubelet останавливает встроенных спутников в порядке, обратном порядку запуска, и тоже с preStop и TERM. Последней останавливается песочница с контейнером `pause`, и под исчезает из API. Срок `terminationGracePeriodSeconds` один на весь под, поэтому если основной контейнер потратил почти всё время, спутникам останется совсем немного.',
      'The whole stop order of a pod is as follows. First the main containers stop, all at the same time: each gets its preStop, then TERM, then KILL if needed. When all the main containers have exited, the kubelet stops the native sidecars in the reverse order of starting, also with preStop and TERM. The sandbox with the `pause` container stops last, and the pod disappears from the API. There is one `terminationGracePeriodSeconds` for the whole pod, so if the main container used up almost all the time, very little is left for the sidecars.',
    ),
    step('try-stop', ORDER_LAB, ['prestop', 'grace']),
    quiz('quiz-stop', 'deep.q.m02-order-stop', 'deep.q.m02-order-grace'),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Init-контейнеры kubelet запускает по одному до основных и ждёт, пока каждый завершится с кодом 0; до тех пор под в фазе `Pending` и статусе `Init:…`. Встроенный спутник — init-контейнер с `restartPolicy: Always`: kubelet запускает его раньше основных контейнеров, не ждёт его завершения, а останавливает после них. Остановка контейнера — это хук preStop, затем TERM, затем KILL по истечении `terminationGracePeriodSeconds`, и хук тратит тот же срок. Пауза в preStop даёт кластеру перестать слать поду запросы и избавляет от ошибок при каждой выкладке.',
        'The kubelet runs init containers one at a time before the main ones and waits for each to exit with code 0; until then the pod is in the `Pending` phase with the status `Init:…`. A native sidecar is an init container with `restartPolicy: Always`: the kubelet starts it before the main containers, does not wait for it to exit, and stops it after them. Stopping a container means the preStop hook, then TERM, then KILL once `terminationGracePeriodSeconds` has run out, and the hook uses up the same period. A pause in preStop lets the cluster stop sending requests to the pod and saves you from errors on every rollout.',
      ),
    },
  ],
};
