// Module 2, lesson 2 «Жизнь пода: фазы, перезапуски и проверки»
// (.m02src/text-1.ru.md, Урок 2). Portions: the API with the api and mirror
// steps; phases and container states; restarts and back-off with the crash and
// onfailure steps; events; probes with the liveness and readiness steps.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { LIFE_LAB } from './tasks-pod-life';
import { M, src } from './sources';
import { look, mcq, options, quiz, step, text } from './shared';

export const POD_LIFE_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m02-phase',
    bi('Под в состоянии `CrashLoopBackOff`. Какая у него фаза?', 'A pod is in `CrashLoopBackOff`. What is its phase?'),
    options(
      [bi('`Running`.', '`Running`.'), bi('Контейнер ждёт перезапуска, а `CrashLoopBackOff` — причина ожидания контейнера, а не фаза пода.', 'The container is waiting to be restarted, and `CrashLoopBackOff` is the container’s waiting reason, not the pod’s phase.')],
      [
        bi('`Failed`.', '`Failed`.'),
        bi('Фаза `Failed` бывает, только когда все контейнеры завершились и перезапускаться не будут.', 'The `Failed` phase happens only when all containers have exited and will not be restarted.'),
      ],
      [
        bi('`Pending`.', '`Pending`.'),
        bi('Контейнер уже запускался, значит, под давно вышел из `Pending`.', 'The container has already run, so the pod left `Pending` long ago.'),
      ],
    ),
    ['deep.pod-phase', 'deep.crashloop'],
  ),
  mcq(
    'deep.q.m02-backoff',
    bi(
      'Контейнер с `restartPolicy: Always` падает сразу после запуска. Сколько примерно kubelet выждет перед пятым запуском?',
      'A container with `restartPolicy: Always` crashes right after it starts. Roughly how long will the kubelet wait before the fifth start?',
    ),
    options(
      [bi('80 секунд.', '80 seconds.'), bi('Задержки идут 10, 20, 40, 80 секунд.', 'The delays go 10, 20, 40, 80 seconds.')],
      [
        bi('10 секунд, как и перед каждым запуском.', '10 seconds, as before every start.'),
        bi('Задержка удваивается после каждого сбоя.', 'The delay doubles after every crash.'),
      ],
      [
        bi('5 минут.', '5 minutes.'),
        bi('Пять минут — потолок, до которого задержка дорастает после шестого сбоя.', 'Five minutes is the ceiling the delay grows to after the sixth crash.'),
      ],
    ),
    ['deep.backoff'],
  ),
  mcq(
    'deep.q.m02-readiness',
    bi('Проверка готовности перестала проходить. Что сделает kubelet?', 'The readiness probe has started failing. What will the kubelet do?'),
    options(
      bi('Пометит контейнер и под неготовыми, а перезапускать не станет.', 'Mark the container and the pod as not ready, and not restart anything.'),
      [
        bi('Перезапустит контейнер.', 'Restart the container.'),
        bi('Перезапуск вызывает только проверка жизнеспособности.', 'Only the liveness probe causes a restart.'),
      ],
      [
        bi('Удалит под.', 'Delete the pod.'),
        bi('Kubelet не удаляет под из-за проверок.', 'The kubelet does not delete a pod because of probes.'),
      ],
    ),
    ['deep.readiness'],
  ),
  mcq(
    'deep.q.m02-startup',
    bi(
      'Приложение загружает данные три минуты, а потом работает. Как сделать так, чтобы kubelet не перезапускал его при старте и быстро замечал зависание потом?',
      'An application loads data for three minutes and then runs. How do you make the kubelet not restart it during startup and still notice a hang quickly afterwards?',
    ),
    options(
      [bi('Добавить проверку запуска на три минуты.', 'Add a startup probe covering three minutes.'), bi('Пока проверка запуска не прошла, kubelet не выполняет проверку жизнеспособности, а после неё короткая проверка жизнеспособности быстро замечает зависание.', 'Until the startup probe passes, the liveness probe stays silent, and after it a short liveness probe notices a hang quickly.')],
      [
        bi('Поставить проверке жизнеспособности `initialDelaySeconds: 180`.', 'Give the liveness probe `initialDelaySeconds: 180`.'),
        bi(
          'При старте перезапуска не будет, но каждый запуск будет ждать три минуты до первой проверки, даже если приложение загрузилось быстрее, а если загрузка затянется на четвёртую минуту, контейнер всё равно перезапустят.',
          'There will be no restart during startup, but every start will wait three minutes before the first check even if the application loaded faster, and if loading drags into the fourth minute, the container will be restarted anyway.',
        ),
      ],
      [
        bi('Убрать проверку жизнеспособности.', 'Remove the liveness probe.'),
        bi('Тогда зависшее приложение никто не перезапустит.', 'Then nobody will restart a hung application.'),
      ],
    ),
    ['deep.startup-probe', 'deep.liveness'],
  ),
];

export const podLife: Lesson = {
  id: 'deep.pod-life',
  block: 'deep',
  title: bi('Жизнь пода: фазы, перезапуски и проверки', 'The life of a pod: phases, restarts and probes'),
  summary: bi(
    'Kubelet докладывает в API фазу пода (`Pending`, `Running`, `Succeeded`, `Failed`, `Unknown`) и состояние каждого контейнера (`Waiting`, `Running`, `Terminated`) с причиной, кодом выхода и счётчиком перезапусков. Что делать с завершившимся контейнером, решает `restartPolicy`, а перезапускает kubelet с задержкой, которая удваивается от десяти секунд до пяти минут; пока он ждёт, контейнер находится в `CrashLoopBackOff`.',
    'The kubelet reports to the API the pod phase (`Pending`, `Running`, `Succeeded`, `Failed`, `Unknown`) and the state of each container (`Waiting`, `Running`, `Terminated`) with the reason, the exit code and the restart count. What to do with a container that has exited is decided by `restartPolicy`, and the kubelet restarts it with a delay that doubles from ten seconds up to five minutes; while it waits, the container is in `CrashLoopBackOff`.',
  ),
  introduces: [],
  uses: ['deep.pod', 'deep.kubelet', 'deep.signal', 'deep.manifest', 'deep.pod-spec', 'deep.static-pod', 'deep.sandbox', 'deep.container-logs'],
  tier: 'core',
  minutes: 60,
  sources: src([M.lifecycle, M.probes, M.events, M.staticPod], [M.ruLifecycle, M.ruProbes]),
  sections: [
    text(
      'hook',
      'Вы выкладываете новую версию приложения, и команда `kubectl get pods` показывает в колонке STATUS слово `CrashLoopBackOff`, а в колонке RESTARTS число, которое растёт каждые несколько минут. Под при этом не исчезает и не переезжает: kubelet снова и снова запускает контейнер, но с каждым разом ждёт всё дольше. В другой раз под выглядит работающим, но не получает запросов, или перезапускается каждую минуту, хотя приложение не падало. Все эти состояния kubelet выставляет по понятным правилам, и в этом уроке вы их увидите.',
      'You roll out a new version of an application, and `kubectl get pods` shows the word `CrashLoopBackOff` in the STATUS column and, in the RESTARTS column, a number that grows every few minutes. The pod meanwhile neither disappears nor moves: the kubelet keeps restarting the container, but waits longer each time. Another time the pod looks as if it is running but gets no requests, or restarts every minute although the application has not crashed. The kubelet sets all these states by clear rules, and in this lesson you will see them.',
      'hook',
    ),
    text(
      'idea',
      'Представьте дежурного в серверной, которому велено следить, чтобы программа работала. Если программа завершилась, дежурный запускает её снова, но если она падает раз за разом, он не перезапускает её каждую секунду, а выжидает всё дольше: так поступают, когда дозваниваются по занятому номеру. Кроме того, дежурный не верит одному факту, что процесс существует: время от времени он заглядывает в программу и спрашивает, жива ли она и готова ли принимать работу. Обо всём, что видит, он пишет в журнал смены, чтобы утренняя смена знала, что происходило ночью.\n\nKubelet и есть такой дежурный для каждого пода на узле. Он перезапускает контейнеры по правилу, которое записано в описании пода, выжидает между перезапусками всё дольше, выполняет проверки, которые вы ему задали, и докладывает в API состояние пода и события. В этом уроке вы увидите все четыре обязанности на одном узле.',
      'Picture an on-call engineer in a server room who has been told to make sure a program keeps running. If the program exits, the engineer starts it again, but if it crashes time after time, he does not restart it every second; he waits longer and longer, the way you do when calling a busy number. Besides, the engineer does not trust the mere fact that the process exists: from time to time he looks into the program and asks whether it is alive and ready to take work. He writes everything he sees in the shift log, so that the morning shift knows what happened at night.\n\nThe kubelet is such an on-call engineer for every pod on the node. It restarts containers by the rule written in the pod spec, waits longer and longer between restarts, runs the probes you have given it, and reports the pod’s state and events to the API. In this lesson you will see all four duties on one node.',
      'hook',
    ),
    text(
      'api',
      'До сих пор kubelet работал один. Теперь к узлу подключится control plane: хранилище etcd и API-сервер, которые работают на этой же машине. Команда `lab-api up` перезапустит kubelet с адресом API-сервера и настроит `kubectl`. На эмулируемом процессоре API-сервер запускается три-четыре минуты, поэтому машина урока восстанавливается из снимка, в котором etcd и API-сервер уже запущены, а `lab-api up` показывает, какими командами они запущены, и за минуту подключает к ним kubelet. Если снимка нет, машина запускает etcd и API-сервер сама при загрузке, и `lab-api up` сообщит `the machine is still starting etcd and kube-apiserver at boot` и дождётся их. Журналы запуска лежат в файлах `/var/log/etcd.log` и `/var/log/kube-apiserver.log`. Чтобы каждая команда `kubectl` не тратила секунды на новое защищённое соединение, `lab-api up` запускает `kubectl proxy`: он держит одно соединение с API-сервером, а `kubectl` обращается к нему по адресу `127.0.0.1:8001`. Но и так команда `kubectl` выполняется здесь от двух до пятнадцати секунд. Как устроен control plane, разберёт третий модуль, а здесь важно одно: kubelet начинает получать описания подов ещё и из API-сервера и докладывает туда, что происходит с подами на узле.\n\nKubelet сразу регистрирует узел в API, а для каждого статического пода создаёт его копию в API, которую называют [[deep.mirror-pod|зеркальным подом]]. По этой копии `kubectl get pods` показывает статический под, но управлять им через API нельзя: если удалить зеркальный под командой `kubectl delete pod`, kubelet создаст его снова, потому что файл в каталоге никуда не делся.\n\nОбычный под создают командой `kubectl apply -f <файл>`. API-сервер сохраняет описание в etcd, и поду назначается узел. В большом кластере узел выбирает планировщик, о котором пойдёт речь в третьем и четвёртом модулях, а на нашем единственном узле имя узла записано прямо в описании пода, в поле `nodeName`. Kubelet этого узла получает описание из API и дальше делает с ним то же, что со статическим подом.\n\nОписание пода после создания почти не меняется: можно поменять образ контейнера, а всё остальное API-сервер отвергнет с ошибкой `Forbidden: pod updates may not change fields…`. Чтобы поправить команду, переменную или проверку, под удаляют и создают заново из исправленного файла. В четвёртом модуле эту работу возьмёт на себя Deployment.',
      'Until now the kubelet has worked alone. Now a control plane will be connected to the node: the etcd store and the API server, which run on this same machine. The `lab-api up` command restarts the kubelet with the API server’s address and configures `kubectl`. On the emulated CPU the API server takes three to four minutes to start, so the lesson’s machine is restored from a snapshot in which etcd and the API server already run, and `lab-api up` shows the commands they were started with and attaches the kubelet to them within a minute. Without the snapshot the machine starts etcd and the API server itself at boot, and `lab-api up` reports `the machine is still starting etcd and kube-apiserver at boot` and waits for them. The start logs are in `/var/log/etcd.log` and `/var/log/kube-apiserver.log`. So that each `kubectl` command does not spend seconds on a new secure connection, `lab-api up` starts `kubectl proxy`: it keeps one connection to the API server, and `kubectl` talks to it at `127.0.0.1:8001`. Even so, a `kubectl` command takes two to fifteen seconds here. How the control plane works is covered in module 3; here only one thing matters: the kubelet starts getting pod specs from the API server as well, and reports there what is happening to the pods on the node.\n\nThe kubelet registers the node in the API at once, and for every static pod it creates a copy of it in the API, which is called a [[deep.mirror-pod|mirror pod]]. Thanks to this copy, `kubectl get pods` shows the static pod, but it cannot be managed through the API: if you delete the mirror pod with `kubectl delete pod`, the kubelet creates it again, because the file in the directory has not gone anywhere.\n\nAn ordinary pod is created with `kubectl apply -f <file>`. The API server stores the pod in etcd, and the pod is assigned a node. In a large cluster the node is chosen by the scheduler, which modules 3 and 4 cover, but on our single node the node name is written right in the pod spec, in the `nodeName` field. The kubelet of that node gets the pod from the API and then does with it the same as with a static pod.\n\nA pod’s spec hardly changes after creation: you may change a container’s image, and the API server rejects everything else with the error `Forbidden: pod updates may not change fields…`. To fix a command, a variable or a probe, you delete the pod and create it again from the corrected file. In module 4 a Deployment takes over this work.',
    ),
    step('try-api', LIFE_LAB, ['api', 'mirror']),
    text(
      'phases',
      'Чтобы человек и другие программы знали, что происходит с подом, kubelet пишет в API его состояние, раздел `status`. Самое общее в нём — [[deep.pod-phase|фаза пода]], одно слово из пяти. `Pending` значит, что под принят, но ещё не все его контейнеры запущены: kubelet создаёт песочницу или скачивает образ. `Running` значит, что под привязан к узлу и хотя бы один контейнер работает, запускается или перезапускается. `Succeeded` значит, что все контейнеры завершились с кодом 0 и перезапускаться не будут, а `Failed` — что все завершились и хотя бы один из них с ошибкой. `Unknown` бывает, когда узел перестал отвечать и о состоянии пода никто не знает.\n\nПодробнее kubelet описывает каждый контейнер, и у [[deep.container-state|контейнера]] состояний три. `Waiting` значит, что контейнер не работает и чего-то ждёт, а причина записана в поле `reason`: `ContainerCreating`, `ErrImagePull`, `CrashLoopBackOff`. `Running` значит, что процесс контейнера работает, и рядом записано время запуска. `Terminated` значит, что процесс завершился, и рядом записаны код выхода, причина (`Completed`, `Error`, `OOMKilled`) и время. Предыдущий запуск kubelet хранит в поле `lastState`, а число перезапусков — в поле `restartCount`.\n\nКолонка STATUS в выводе `kubectl get pods` показывает не фазу, а самое важное из всего этого: если какой-то контейнер ждёт, там будет причина ожидания. Поэтому `CrashLoopBackOff` — не фаза пода, а причина, по которой контейнер сейчас находится в состоянии `Waiting`, а фаза пода при этом `Running`. Для завершившегося контейнера колонка показывает причину завершения: `Completed` или `Error`.\n\nКроме фазы, kubelet пишет в `status.conditions` несколько [[deep.pod-condition|условий пода]], каждое со значением `True` или `False` и временем последней перемены. `PodScheduled` значит, что под назначен узлу, `Initialized` — что init-контейнеры отработали, `ContainersReady` — что все контейнеры готовы, `Ready` — что под готов принимать запросы. Условие `Ready` и есть та готовность, которую показывает колонка READY и которую ждёт команда `kubectl wait --for=condition=Ready`.',
      'So that people and other programs know what is happening to a pod, the kubelet writes its state to the API, the `status` section. The most general thing in it is the [[deep.pod-phase|pod phase]], one word out of five. `Pending` means the pod has been accepted, but not all of its containers are running yet: the kubelet is creating the sandbox or downloading the image. `Running` means the pod is bound to a node and at least one container is running, starting or restarting. `Succeeded` means all containers have exited with code 0 and will not be restarted, and `Failed` that all have exited and at least one of them with an error. `Unknown` happens when the node has stopped answering and nobody knows the pod’s state.\n\nThe kubelet describes each container in more detail, and a [[deep.container-state|container]] has three states. `Waiting` means the container is not running and is waiting for something, with the reason written in the `reason` field: `ContainerCreating`, `ErrImagePull`, `CrashLoopBackOff`. `Running` means the container’s process is running, with the start time written next to it. `Terminated` means the process has exited, with the exit code, the reason (`Completed`, `Error`, `OOMKilled`) and the times written next to it. The kubelet keeps the previous run in the `lastState` field and the number of restarts in the `restartCount` field.\n\nThe STATUS column in the output of `kubectl get pods` shows not the phase but the most important thing out of all this: if some container is waiting, it shows the waiting reason. That is why `CrashLoopBackOff` is not a pod phase but the reason the container is currently in the `Waiting` state, while the pod’s phase is `Running`. For a container that has exited, the column shows the reason it ended: `Completed` or `Error`.\n\nBesides the phase, the kubelet writes several [[deep.pod-condition|pod conditions]] to `status.conditions`, each with the value `True` or `False` and the time of the last change. `PodScheduled` means the pod has been assigned a node, `Initialized` that the init containers have finished, `ContainersReady` that all containers are ready, and `Ready` that the pod is ready to take requests. The `Ready` condition is the readiness that the READY column shows and that `kubectl wait --for=condition=Ready` waits for.',
    ),
    quiz('quiz-phase', 'deep.q.m02-phase'),
    ...look(
      'deep.pod-life',
      bi(
        'Схема ниже показывает жизнь одного контейнера на ленте времени. Наверху фаза пода, ниже состояние контейнера, под ним счётчик перезапусков, а внизу три дорожки проверок, на которых каждая попытка отмечена зелёной или красной точкой. Начните с контейнера, который падает через пять секунд после запуска, и посмотрите, как растут паузы между перезапусками. Потом включите медленный старт приложения и сравните, что происходит с проверкой запуска и без неё.',
        'The diagram below shows the life of one container on a timeline. At the top is the pod phase, below it the container state, under that the restart counter, and at the bottom three probe tracks, where each attempt is marked with a green or a red dot. Start with a container that crashes five seconds after it starts, and watch the pauses between restarts grow. Then turn on a slow application start and compare what happens with a startup probe and without one.',
      ),
      bi(
        'Ручки описывают приложение, под и проверки. Нажмите „Проиграть“ и следите за полосами сверху вниз: фаза, состояние, счётчик перезапусков и задержка. Точки на дорожках проверок показывают каждую попытку: зелёная прошла, красная нет. В разделе „Сломать“ проверка жизнеспособности начинает зависеть от базы данных.',
        'The knobs describe the application, the pod and the probes. Press “Play” and follow the bands from top to bottom: phase, state, restart counter and delay. The dots on the probe tracks show each attempt: green passed, red did not. In the “Break” section the liveness probe comes to depend on the database.',
      ),
    ),
    text(
      'restart',
      'Что делать с завершившимся контейнером, kubelet решает по полю пода [[deep.restart-policy|restartPolicy]]. Значение `Always`, которое ставится по умолчанию, велит перезапускать контейнер всегда, даже после кода 0. Значение `OnFailure` велит перезапускать только после ненулевого кода выхода, а `Never` — не перезапускать вовсе. Обычно поле задают для всего пода. С версии 1.35 его можно задать и отдельному контейнеру, и тогда для этого контейнера оно важнее поля пода; так устроены и контейнеры-спутники из урока 4.\n\nПерезапускает kubelet не сразу. После первого завершения он ждёт десять секунд, после второго двадцать, потом сорок, и так задержка удваивается, пока не дойдёт до пяти минут. Это [[deep.backoff|экспоненциальная задержка перезапуска]]; потолок в пять минут администратор узла может уменьшить настройкой kubelet `crashLoopBackOff.maxContainerRestartPeriod` (с версии 1.35). Если приложение падает из-за того, что недоступна база данных, частые перезапуски только нагрузят узел и базу, а редкие дадут базе время прийти в себя. Пока kubelet выжидает, контейнер находится в состоянии `Waiting` с причиной [[deep.crashloop|CrashLoopBackOff]]. Если контейнер после перезапуска проработает без сбоев десять минут, kubelet возвращает задержку к начальной.\n\nПерезапуск контейнера не пересоздаёт под. Песочница, адрес и тома остаются прежними, kubelet только заново вызывает `CreateContainer` и `StartContainer`, а файл журнала нового запуска получает следующий номер. Поэтому журнал прошлого запуска можно прочитать командой `kubectl logs --previous`.\n\nЕсли вы удалите под из этого урока, `kubectl delete` будет ждать около полуминуты. Процесс номер 1 его контейнера — оболочка без обработчика TERM, а такой процесс, как вы видели в первом модуле, сигнал TERM не получает. Kubelet ждёт срок остановки и только потом посылает KILL; как этот срок устроен, разберём в уроке 4.',
      'What to do with a container that has exited, the kubelet decides by the pod field [[deep.restart-policy|restartPolicy]]. The value `Always`, which is the default, says to restart the container every time, even after code 0. The value `OnFailure` says to restart only after a non-zero exit code, and `Never` not to restart at all. Usually the field is set for the whole pod. Since version 1.35 it can also be set for a single container, and then for that container it overrides the pod’s field; the sidecar containers of lesson 4 work this way.\n\nThe kubelet does not restart right away. After the first exit it waits ten seconds, after the second twenty, then forty, and so the delay doubles until it reaches five minutes. This is the [[deep.backoff|exponential restart back-off]]; the node’s administrator can lower the five-minute ceiling with the kubelet setting `crashLoopBackOff.maxContainerRestartPeriod` (since version 1.35). If an application crashes because the database is unavailable, frequent restarts only load the node and the database, while rare ones give the database time to recover. While the kubelet waits, the container is in the `Waiting` state with the reason [[deep.crashloop|CrashLoopBackOff]]. If the container runs ten minutes without a crash after a restart, the kubelet resets the delay to the initial one.\n\nRestarting a container does not recreate the pod. The sandbox, the address and the volumes stay the same; the kubelet only calls `CreateContainer` and `StartContainer` again, and the log file of the new run gets the next number. That is why the log of the previous run can be read with `kubectl logs --previous`.\n\nIf you delete a pod of this lesson, `kubectl delete` waits about half a minute. Process 1 of its container is a shell without a TERM handler, and such a process, as you saw in module 1, does not get TERM. The kubelet waits for the grace period and only then sends KILL; how that period works is covered in lesson 4.',
    ),
    step('try-crash', LIFE_LAB, ['crash', 'onfailure']),
    quiz('quiz-backoff', 'deep.q.m02-backoff'),
    text(
      'events',
      'Кроме состояния, kubelet и другие компоненты пишут в API [[deep.events|события]]: короткие записи о том, что произошло с объектом, с причиной, числом повторов и временем. Kubelet записывает событие, когда скачивает образ, создаёт и запускает контейнер, когда проверка не прошла, когда перезапускает контейнер и когда ждёт перед перезапуском (`Back-off restarting failed container`). События показывает раздел Events в конце вывода `kubectl describe pod` и команда `kubectl events`. API хранит события недолго, по умолчанию час, поэтому разбирать сбой лучше сразу, пока его события не исчезли.',
      'Besides the state, the kubelet and other components write [[deep.events|events]] to the API: short records of what happened to an object, with the reason, the number of repeats and the time. The kubelet records an event when it downloads an image, creates and starts a container, when a probe fails, when it restarts a container and when it waits before a restart (`Back-off restarting failed container`). Events are shown by the Events section at the end of the `kubectl describe pod` output and by the `kubectl events` command. The API keeps events only briefly, an hour by default, so it is better to look into a failure at once, before its events disappear.',
    ),
    text(
      'probes',
      'Код выхода говорит kubelet только о том, что процесс завершился. Но приложение может зависнуть и не завершаться или работать, но ещё не быть готовым отвечать. Поэтому у контейнера есть три проверки (probes), которые kubelet выполняет сам по расписанию. Проверка делается одним из способов: командой внутри контейнера (`exec`, успехом считается код 0), HTTP-запросом (`httpGet`, успехом считается код ответа от 200 до 399), попыткой открыть TCP-соединение (`tcpSocket`) или запросом gRPC.\n\n[[deep.liveness|Проверка жизнеспособности]] (`livenessProbe`) отвечает на вопрос, не пора ли перезапустить контейнер. Если она не проходит несколько раз подряд (`failureThreshold`, по умолчанию три), kubelet посылает контейнеру TERM, а если тот не завершился за срок остановки, KILL, и дальше действует по `restartPolicy`. [[deep.readiness|Проверка готовности]] (`readinessProbe`) отвечает на вопрос, можно ли слать контейнеру запросы. Если она не проходит, контейнер никто не перезапускает, а kubelet помечает его неготовым и ставит условию пода `Ready` значение `False`, и запросы через сервис, о котором пойдёт речь в пятом модуле, к этому поду идти перестают. Колонка READY в выводе `kubectl get pods` показывает эту готовность.\n\n[[deep.startup-probe|Проверка запуска]] (`startupProbe`) нужна приложениям, которые долго запускаются. Пока она не прошла, kubelet не выполняет две другие проверки, и проверка жизнеспособности не перезапускает приложение, которое ещё загружается. Без неё приходится ставить проверке жизнеспособности большую начальную задержку, и тогда зависание работающего приложения kubelet замечает слишком поздно.',
      'An exit code tells the kubelet only that the process has exited. But an application can hang without exiting, or be running but not yet ready to answer. That is why a container has three probes, which the kubelet runs itself on a schedule. A probe is done in one of several ways: a command inside the container (`exec`, where code 0 counts as success), an HTTP request (`httpGet`, where a response code from 200 to 399 counts as success), an attempt to open a TCP connection (`tcpSocket`), or a gRPC request.\n\nThe [[deep.liveness|liveness probe]] (`livenessProbe`) answers the question of whether it is time to restart the container. If it fails several times in a row (`failureThreshold`, three by default), the kubelet sends the container TERM, then KILL if it has not exited within the grace period, and then acts on `restartPolicy`. The [[deep.readiness|readiness probe]] (`readinessProbe`) answers the question of whether requests may be sent to the container. If it fails, nobody restarts the container; the kubelet marks it as not ready and sets the pod’s `Ready` condition to `False`, and requests through a service, which module 5 covers, stop going to this pod. The READY column in the output of `kubectl get pods` shows this readiness.\n\nThe [[deep.startup-probe|startup probe]] (`startupProbe`) is for applications that take long to start. Until it passes, the kubelet runs neither of the other two probes, and the liveness probe does not restart an application that is still loading. Without it you have to give the liveness probe a long initial delay, and then the kubelet notices a hang of the running application too late.',
    ),
    text(
      'probe-fields',
      'Расписание проверки задают несколько полей. Поле `initialDelaySeconds` говорит, сколько ждать после запуска контейнера до первой проверки, `periodSeconds` — как часто проверять (по умолчанию раз в десять секунд), `timeoutSeconds` — сколько ждать ответа, а `failureThreshold` и `successThreshold` — сколько неудач или успехов подряд нужно, чтобы kubelet поменял решение. Например, проверка запуска с `periodSeconds: 5` и `failureThreshold: 24` даёт приложению две минуты на старт.\n\n```yaml\n    startupProbe:\n      exec: {command: ["test", "-f", "/tmp/started"]}\n      periodSeconds: 5\n      failureThreshold: 24\n    livenessProbe:\n      exec: {command: ["test", "-f", "/tmp/alive"]}\n      periodSeconds: 5\n    readinessProbe:\n      exec: {command: ["test", "-f", "/tmp/ready"]}\n      periodSeconds: 5\n```\n\nЧастая ошибка — одна и та же проверка в роли проверки жизнеспособности и проверки готовности, которая обращается к базе данных. Когда база недоступна, все поды одновременно перестают проходить проверку жизнеспособности и начинают перезапускаться, хотя перезапуск ничего не исправит. Проверка жизнеспособности должна проверять только сам процесс.',
      'A probe’s schedule is set by several fields. The `initialDelaySeconds` field says how long to wait after the container starts before the first check, `periodSeconds` how often to check (every ten seconds by default), `timeoutSeconds` how long to wait for an answer, and `failureThreshold` and `successThreshold` how many failures or successes in a row are needed for the kubelet to change its decision. For example, a startup probe with `periodSeconds: 5` and `failureThreshold: 24` gives the application two minutes to start.\n\n```yaml\n    startupProbe:\n      exec: {command: ["test", "-f", "/tmp/started"]}\n      periodSeconds: 5\n      failureThreshold: 24\n    livenessProbe:\n      exec: {command: ["test", "-f", "/tmp/alive"]}\n      periodSeconds: 5\n    readinessProbe:\n      exec: {command: ["test", "-f", "/tmp/ready"]}\n      periodSeconds: 5\n```\n\nA common mistake is one and the same check, which queries the database, serving as both the liveness and the readiness probe. When the database is unavailable, all pods stop passing the liveness probe at the same time and start restarting, although a restart fixes nothing. The liveness probe must check only the process itself.',
    ),
    step('try-probes', LIFE_LAB, ['liveness', 'readiness']),
    quiz('quiz-probes', 'deep.q.m02-readiness', 'deep.q.m02-startup'),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Kubelet докладывает в API фазу пода (`Pending`, `Running`, `Succeeded`, `Failed`, `Unknown`) и состояние каждого контейнера (`Waiting`, `Running`, `Terminated`) с причиной, кодом выхода и счётчиком перезапусков. Что делать с завершившимся контейнером, решает `restartPolicy`, а перезапускает kubelet с задержкой, которая удваивается от десяти секунд до пяти минут; пока он ждёт, контейнер находится в `CrashLoopBackOff`. Проверка жизнеспособности перезапускает зависший контейнер, проверка готовности снимает под с приёма запросов, а проверка запуска откладывает обе, пока приложение запускается. О каждом таком шаге kubelet пишет событие, и события видно в выводе `kubectl describe pod`.',
        'The kubelet reports to the API the pod phase (`Pending`, `Running`, `Succeeded`, `Failed`, `Unknown`) and the state of each container (`Waiting`, `Running`, `Terminated`) with the reason, the exit code and the restart count. What to do with a container that has exited is decided by `restartPolicy`, and the kubelet restarts it with a delay that doubles from ten seconds up to five minutes; while it waits, the container is in `CrashLoopBackOff`. The liveness probe restarts a hung container, the readiness probe takes the pod out of receiving requests, and the startup probe holds both back while the application starts. The kubelet writes an event about each such step, and the events are visible in the output of `kubectl describe pod`.',
      ),
    },
  ],
};
