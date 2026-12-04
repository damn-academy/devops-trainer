// Concepts of module 2 «От контейнера к поду: kubelet и жизнь пода». The card
// text is the first paragraph of the entity in
// ~/projects/damn-academy/deep/module-02/entities.ru.md. Like module 1's
// concepts, the words already appear in earlier blocks, so the route-wide
// glossary scan is off; the order inside the course is checked by
// tests/deep-m02-content.test.ts.

import { bi } from '../../../core/i18n';
import type { Concept } from '../../../core/types';

const c = (id: string, introducedIn: string, term: [string, string], short: [string, string]): Concept => ({
  id,
  term: bi(term[0], term[1]),
  short: bi(short[0], short[1]),
  introducedIn,
  scan: false,
});

export const M02_CONCEPTS: Concept[] = [
  // ── lesson 1: the pod from a file ──
  c('deep.manifest', 'deep.static-pod', ['манифест', 'manifest'], [
    'Манифест — это текстовый файл в формате YAML (иногда JSON), который описывает объект Kubernetes: под, ConfigMap, Secret и всё остальное. В начале манифеста стоят поля `apiVersion` и `kind`, которые говорят, что это за объект, затем раздел `metadata` с именем, а затем описание самого объекта. Манифест описывает желаемое состояние, а не действия: в нём сказано, каким под должен быть, а не как его запускать.',
    'A manifest is a text file in YAML (sometimes JSON) that describes a Kubernetes object: a pod, a ConfigMap, a Secret and everything else. It starts with the `apiVersion` and `kind` fields, which say what the object is, then the `metadata` section with the name, then the description of the object itself. A manifest describes the desired state, not actions: it says what the pod should be, not how to start it.',
  ]),
  c('deep.pod-spec', 'deep.static-pod', ['описание пода', 'pod spec'], [
    'Описание пода — раздел `spec` манифеста пода: список контейнеров и всё, что относится к поду целиком. У каждого контейнера есть имя, образ (`image`), команда (`command`) и её аргументы (`args`), переменные окружения (`env`), порты (`ports`), подключённые тома (`volumeMounts`), ресурсы и проверки. К поду целиком относятся тома (`volumes`), политика перезапуска (`restartPolicy`), срок остановки (`terminationGracePeriodSeconds`), init-контейнеры и имя узла.',
    'The pod spec is the `spec` section of a pod manifest: the list of containers and everything that belongs to the pod as a whole. Each container has a name, an image (`image`), a command (`command`) and its arguments (`args`), environment variables (`env`), ports (`ports`), mounted volumes (`volumeMounts`), resources and probes. The pod as a whole has volumes (`volumes`), a restart policy (`restartPolicy`), a termination grace period (`terminationGracePeriodSeconds`), init containers and the node name.',
  ]),
  c('deep.static-pod', 'deep.static-pod', ['статический под', 'static pod'], [
    'Статический под — это под, описанный файлом в каталоге, который kubelet читает сам, без API-сервера. Путь к каталогу задан в настройке kubelet полем `staticPodPath`, обычно это `/etc/kubernetes/manifests`. Kubelet запускает такой под, пока файл лежит в каталоге, останавливает, когда файл удалили, и пересоздаёт, когда файл изменили.',
    'A static pod is a pod described by a file in a directory that the kubelet reads on its own, without the API server. The directory is set in the kubelet configuration by the `staticPodPath` field, usually `/etc/kubernetes/manifests`. The kubelet runs such a pod while the file is in the directory, stops it when the file is removed and recreates it when the file changes.',
  ]),
  c('deep.sandbox', 'deep.static-pod', ['песочница пода', 'pod sandbox'], [
    'Песочница пода (pod sandbox) — это то, что контейнерная среда создаёт для пода до его контейнеров: контейнер `pause`, который держит сетевое пространство имён, пространства IPC и UTS пода, вместе с сетью от модуля CNI и общей контрольной группой пода. Все контейнеры пода, включая init-контейнеры и ephemeral-контейнеры, запускаются внутри песочницы и входят в её пространства имён.',
    'The pod sandbox is what the container runtime creates for a pod before its containers: the `pause` container, which holds the pod’s network, IPC and UTS namespaces, together with the network from the CNI plugin and the pod’s common cgroup. All containers of the pod, init and ephemeral containers included, start inside the sandbox and join its namespaces.',
  ]),
  c('deep.crictl', 'deep.static-pod', ['crictl', 'crictl'], [
    'Crictl — это клиент интерфейса CRI для человека. Он подключается к сокету контейнерной среды (у containerd это `/run/containerd/containerd.sock`) и отправляет те же вызовы, что и kubelet: перечислить песочницы и контейнеры, показать их подробности, прочитать журнал, выполнить команду в контейнере. С crictl разбирают узел, когда kubelet или API-сервер не работают и `kubectl` ничего не показывает.',
    'crictl is a CRI client for humans. It connects to the container runtime’s socket (`/run/containerd/containerd.sock` for containerd) and sends the same calls as the kubelet: list sandboxes and containers, show their details, read a log, run a command in a container. crictl is how you look at a node when the kubelet or the API server is down and `kubectl` shows nothing.',
  ]),
  c('deep.container-logs', 'deep.static-pod', ['журнал контейнера', 'container log'], [
    'Журнал контейнера — это всё, что процесс контейнера вывел в стандартный вывод и стандартный поток ошибок. Containerd записывает каждую строку в файл на узле `/var/log/pods/<пространство>_<под>_<uid>/<контейнер>/<номер запуска>.log`, добавляя время, имя потока и признак целой строки. Kubelet делает на эти файлы ссылки из каталога `/var/log/containers`.',
    'A container log is everything the container’s process wrote to standard output and standard error. containerd writes each line to a file on the node, `/var/log/pods/<namespace>_<pod>_<uid>/<container>/<restart number>.log`, adding the time, the stream name and a full-line flag. The kubelet links these files from `/var/log/containers`.',
  ]),
  // ── lesson 2: the life of a pod ──
  c('deep.pod-phase', 'deep.pod-life', ['фаза пода', 'pod phase'], [
    'Фаза пода — одно слово в поле `status.phase`, которым kubelet описывает, на каком этапе жизни под. `Pending` значит, что под принят, но ещё не все его контейнеры запущены. `Running` значит, что под на узле и хотя бы один контейнер работает или перезапускается. `Succeeded` значит, что все контейнеры завершились успешно и перезапускаться не будут, а `Failed` — что все завершились и хотя бы один из них с ошибкой. `Unknown` значит, что о состоянии пода ничего не известно, обычно потому, что узел не отвечает.',
    'The pod phase is one word in the `status.phase` field with which the kubelet says what stage of life the pod is at. `Pending`: the pod is accepted, but not all containers are running yet. `Running`: the pod is on a node and at least one container is running or restarting. `Succeeded`: all containers exited successfully and will not restart. `Failed`: all containers exited, at least one with an error. `Unknown`: nothing is known about the pod, usually because its node does not answer.',
  ]),
  c('deep.mirror-pod', 'deep.pod-life', ['зеркальный под', 'mirror pod'], [
    'Зеркальный под — копия статического пода в API, которую kubelet создаёт, когда подключён к API-серверу. По ней `kubectl get pods` показывает статический под и его состояние, но управлять им через API нельзя: если удалить зеркальный под, kubelet создаст его снова, а сам под на узле продолжит работать, пока его файл лежит в каталоге `staticPodPath`. Так в кластере kubeadm видны поды control plane.',
    'A mirror pod is a copy of a static pod in the API, which the kubelet creates when it is connected to an API server. Thanks to it, `kubectl get pods` shows the static pod and its state, but the pod cannot be managed through the API: if you delete the mirror pod, the kubelet creates it again, and the pod itself keeps running on the node as long as its file is in the `staticPodPath` directory. This is how the control plane pods of a kubeadm cluster show up.',
  ]),
  c('deep.pod-condition', 'deep.pod-life', ['условие пода', 'pod condition'], [
    'Условие пода — запись в поле `status.conditions` со значением `True` или `False`, временем последней перемены и причиной. Kubelet ведёт четыре условия: `PodScheduled` (под назначен узлу), `Initialized` (init-контейнеры отработали), `ContainersReady` (все контейнеры готовы) и `Ready` (под готов принимать запросы). На условие `Ready` смотрят колонка READY, команда `kubectl wait --for=condition=Ready` и все, кто решает, слать ли поду запросы.',
    'A pod condition is an entry in the `status.conditions` field with the value `True` or `False`, the time of the last change and a reason. The kubelet keeps four conditions: `PodScheduled` (the pod has been assigned a node), `Initialized` (the init containers have finished), `ContainersReady` (all containers are ready) and `Ready` (the pod is ready to take requests). The `Ready` condition is what the READY column, the `kubectl wait --for=condition=Ready` command and everyone deciding whether to send requests to the pod look at.',
  ]),
  c('deep.container-state', 'deep.pod-life', ['состояние контейнера', 'container state'], [
    'Состояние контейнера — поле `state` в `status.containerStatuses[]`, одно из трёх. `Waiting` значит, что контейнер не работает и чего-то ждёт, а причина записана в поле `reason`: `ContainerCreating`, `ErrImagePull`, `CreateContainerConfigError`, `CrashLoopBackOff`. `Running` значит, что процесс контейнера работает. `Terminated` значит, что процесс завершился, и в полях записаны код выхода, причина (`Completed`, `Error`, `OOMKilled`) и время.',
    'The container state is the `state` field in `status.containerStatuses[]`, one of three. `Waiting`: the container is not running and is waiting, with the reason in the `reason` field: `ContainerCreating`, `ErrImagePull`, `CreateContainerConfigError`, `CrashLoopBackOff`. `Running`: the process is running. `Terminated`: the process has exited, and the fields hold the exit code, the reason (`Completed`, `Error`, `OOMKilled`) and the times.',
  ]),
  c('deep.restart-policy', 'deep.pod-life', ['restartPolicy', 'restartPolicy'], [
    'Политика перезапуска — поле описания пода `restartPolicy`, которое говорит kubelet, что делать с завершившимся контейнером. Значение `Always`, которое ставится по умолчанию, велит перезапускать контейнер всегда, `OnFailure` — только после ненулевого кода выхода, а `Never` — не перезапускать вовсе. Поле относится ко всему поду, а исключение составляют встроенные спутники: у них `restartPolicy: Always` записывают в самом контейнере.',
    'The restart policy is the pod spec field `restartPolicy`, which tells the kubelet what to do with a container that has exited. `Always` (the default) restarts it every time, `OnFailure` only after a non-zero exit code, `Never` not at all. The field belongs to the whole pod; the exception is native sidecars, whose `restartPolicy: Always` is set on the container itself.',
  ]),
  c('deep.backoff', 'deep.pod-life', ['задержка перезапуска', 'restart back-off'], [
    'Экспоненциальная задержка перезапуска (back-off) — пауза, которую kubelet выжидает перед тем, как снова запустить упавший контейнер. Первая пауза — десять секунд, каждая следующая вдвое длиннее, и рост останавливается на пяти минутах: 10, 20, 40, 80, 160, 300 секунд. Если контейнер после перезапуска проработал без сбоев десять минут, задержка возвращается к начальной.',
    'The exponential restart back-off is the pause the kubelet waits before starting a crashed container again. The first pause is ten seconds, each next one is twice as long, and the growth stops at five minutes: 10, 20, 40, 80, 160, 300 seconds. If the container runs ten minutes without a crash after a restart, the delay goes back to the start.',
  ]),
  c('deep.crashloop', 'deep.pod-life', ['CrashLoopBackOff', 'CrashLoopBackOff'], [
    'CrashLoopBackOff — причина ожидания контейнера, которую kubelet выставляет, пока выжидает задержку перед очередным перезапуском упавшего контейнера. Это не фаза пода и не ошибка сама по себе, а знак того, что контейнер уже завершался, и не один раз. Фаза пода при этом `Running`.',
    'CrashLoopBackOff is the waiting reason the kubelet sets on a container while it waits out the delay before restarting it once more. It is not a pod phase and not an error in itself, but a sign that the container has already exited, more than once. The pod phase meanwhile is `Running`.',
  ]),
  c('deep.events', 'deep.pod-life', ['события', 'events'], [
    'Событие (Event) — объект API с короткой записью о том, что произошло с другим объектом: причина (`Pulled`, `Created`, `Started`, `Unhealthy`, `BackOff`, `Killing`, `FailedMount`), сообщение, сколько раз это повторилось, когда впервые и когда в последний раз, кто сообщил. События пишут kubelet, планировщик, контроллеры и другие компоненты.',
    'An Event is an API object with a short record of what happened to another object: the reason (`Pulled`, `Created`, `Started`, `Unhealthy`, `BackOff`, `Killing`, `FailedMount`), a message, how many times it repeated, when it happened first and last, and who reported it. The kubelet, the scheduler, controllers and other components write events.',
  ]),
  c('deep.liveness', 'deep.pod-life', ['проверка жизнеспособности', 'liveness probe'], [
    'Проверка жизнеспособности (livenessProbe) решает, не пора ли перезапустить контейнер. Если она не проходит `failureThreshold` раз подряд, kubelet завершает контейнер так же, как при остановке пода, пишет событие `Unhealthy` с сообщением проверки и дальше действует по `restartPolicy`.',
    'The liveness probe decides whether it is time to restart the container. If it fails `failureThreshold` times in a row, the kubelet stops the container the same way as when a pod is stopped, writes an `Unhealthy` event with the probe’s message and then acts on `restartPolicy`.',
  ]),
  c('deep.readiness', 'deep.pod-life', ['проверка готовности', 'readiness probe'], [
    'Проверка готовности (readinessProbe) решает, можно ли отправлять контейнеру запросы. Если она не проходит, kubelet ставит контейнеру `ready: false`, а поду условие `Ready: False`, и контейнер никто не перезапускает. Когда проверка снова проходит, под возвращается в число готовых.',
    'The readiness probe decides whether requests may be sent to the container. If it fails, the kubelet sets `ready: false` on the container and the `Ready: False` condition on the pod, and nobody restarts the container. When the probe passes again, the pod is counted as ready again.',
  ]),
  c('deep.startup-probe', 'deep.pod-life', ['проверка запуска', 'startup probe'], [
    'Проверка запуска (startupProbe) откладывает две другие проверки, пока приложение запускается. Пока она не прошла, kubelet не выполняет проверки жизнеспособности и готовности; когда она прошла один раз, kubelet больше её не выполняет. Если она не прошла `failureThreshold` раз подряд, kubelet перезапускает контейнер.',
    'The startup probe holds back the other two probes while the application starts. Until it passes, the kubelet runs neither the liveness nor the readiness probe; once it has passed, the kubelet does not run it again. If it fails `failureThreshold` times in a row, the kubelet restarts the container.',
  ]),
  // ── lesson 3: settings and shared files ──
  c('deep.configmap', 'deep.pod-config', ['ConfigMap', 'ConfigMap'], [
    'ConfigMap — объект API с набором пар «ключ — значение», где значение — строка или содержимое файла. В нём хранят настройки приложения отдельно от образа, чтобы одна сборка работала в разных окружениях. Под получает значения переменными окружения или файлами тома `configMap`, где каждый ключ становится файлом.',
    'A ConfigMap is an API object with key–value pairs, where a value is a string or the contents of a file. It keeps an application’s settings apart from the image, so that one build runs in different environments. A pod gets the values as environment variables or as files of a `configMap` volume, where each key becomes a file.',
  ]),
  c('deep.secret', 'deep.pod-config', ['Secret', 'Secret'], [
    'Secret — объект API для паролей, ключей и сертификатов, устроенный так же, как ConfigMap. Значения в нём записаны в кодировке base64, которая позволяет хранить двоичные данные, но не шифрует их. Файлы тома Secret kubelet кладёт в память узла (tmpfs), а не на диск.',
    'A Secret is an API object for passwords, keys and certificates, built like a ConfigMap. Its values are written in base64, which allows binary data but does not encrypt anything. The kubelet puts the files of a Secret volume in the node’s memory (tmpfs), not on disk.',
  ]),
  c('deep.emptydir', 'deep.pod-config', ['emptyDir', 'emptyDir'], [
    'EmptyDir — том пода, который начинается с пустого каталога. Kubelet создаёт его, когда под запускается на узле, и удаляет, когда под удаляют. Перезапуск контейнера каталог не трогает. Через emptyDir контейнеры одного пода обмениваются файлами.',
    'emptyDir is a pod volume that starts as an empty directory. The kubelet creates it when the pod starts on the node and deletes it when the pod is deleted. A container restart leaves it alone. Containers of one pod exchange files through an emptyDir.',
  ]),
  // ── lesson 4: start and stop order ──
  c('deep.init-container', 'deep.pod-order', ['init-контейнер', 'init container'], [
    'Init-контейнер — контейнер из списка `initContainers` описания пода, который kubelet запускает до основных контейнеров. Init-контейнеры запускаются по одному в порядке списка, и каждый следующий ждёт, пока предыдущий завершится с кодом 0. Основные контейнеры запускаются, только когда завершились все init-контейнеры.',
    'An init container is a container from the `initContainers` list of the pod spec that the kubelet runs before the main containers. Init containers run one at a time in list order, and each waits until the previous one exits with code 0. The main containers start only when all init containers have finished.',
  ]),
  c('deep.sidecar', 'deep.pod-order', ['контейнер-спутник', 'sidecar container'], [
    'Контейнер-спутник (sidecar) — вспомогательный контейнер, который работает рядом с приложением всё время жизни пода: отправляет журналы, обновляет сертификаты, проксирует соединения. Встроенный спутник записывают в список `initContainers` с полем `restartPolicy: Always`: kubelet запускает его раньше основных контейнеров, не ждёт его завершения, а останавливает после них.',
    'A sidecar container is a helper container that runs next to the application for the pod’s whole life: it ships logs, renews certificates, proxies connections. A native sidecar is written into the `initContainers` list with `restartPolicy: Always`: the kubelet starts it before the main containers, does not wait for it to exit, and stops it after them.',
  ]),
  c('deep.grace-period', 'deep.pod-order', ['terminationGracePeriodSeconds', 'terminationGracePeriodSeconds'], [
    'Срок остановки — поле описания пода `terminationGracePeriodSeconds`, число секунд, которое kubelet даёт контейнерам на аккуратное завершение, когда под удаляют. По умолчанию тридцать секунд. В этот срок входит и хук preStop, и обработка сигнала TERM; когда срок вышел, kubelet посылает KILL, и контейнер завершается с кодом 137.',
    'The termination grace period is the pod spec field `terminationGracePeriodSeconds`: the number of seconds the kubelet gives the containers to finish cleanly when the pod is deleted. The default is thirty seconds. Both the preStop hook and handling TERM count against it; when it runs out, the kubelet sends KILL and the container exits with code 137.',
  ]),
  c('deep.prestop', 'deep.pod-order', ['хук preStop', 'preStop hook'], [
    'Хук preStop — действие, которое kubelet выполняет в контейнере перед тем, как послать ему TERM: команда внутри контейнера (`exec`), HTTP-запрос (`httpGet`) или пауза (`sleep`). Хук описывают в поле контейнера `lifecycle.preStop`. Пока хук не закончился, контейнер не получает TERM, но срок остановки уже идёт.',
    'The preStop hook is an action the kubelet runs in a container before sending it TERM: a command inside the container (`exec`), an HTTP request (`httpGet`) or a pause (`sleep`). It is set in the container’s `lifecycle.preStop` field. Until the hook has finished the container gets no TERM, but the grace period is already running.',
  ]),
  // ── lesson 5: debugging ──
  c('deep.ephemeral', 'deep.pod-debug', ['ephemeral-контейнер', 'ephemeral container'], [
    'Ephemeral-контейнер — временный контейнер, который добавляют в уже работающий под для отладки. Его описание отправляют в API отдельным запросом к подресурсу `ephemeralcontainers`, обычно командой `kubectl debug -it <под> --image=<образ>`, и kubelet запускает его в существующей песочнице пода. Поэтому он делит с подом сеть, но приносит свой образ с инструментами.',
    'An ephemeral container is a temporary container added to a running pod for debugging. Its spec is sent to the API as a separate request to the `ephemeralcontainers` subresource, usually with `kubectl debug -it <pod> --image=<image>`, and the kubelet starts it in the pod’s existing sandbox. So it shares the pod’s network and volumes but brings its own image with tools.',
  ]),
];
