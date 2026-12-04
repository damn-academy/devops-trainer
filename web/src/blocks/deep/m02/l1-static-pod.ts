// Module 2, lesson 1 «Под из файла: kubelet без управляющего слоя»
// (.m02src/text-1.ru.md, Урок 1). Portions: the manifest with the write step;
// the pod spec; static pods; the sandbox and CRI calls with the crictl step;
// logs with the logs step; removal with the restart and remove steps.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { STATIC_LAB } from './tasks-static-pod';
import { M, src } from './sources';
import { look, mcq, options, quiz, step, text } from './shared';

export const STATIC_POD_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m02-static-api',
    bi(
      'На узле кластера kubeadm остановили API-сервер. Что будет с подом etcd, описанным файлом в `/etc/kubernetes/manifests`?',
      'On a node of a kubeadm cluster the API server has been stopped. What happens to the etcd pod described by a file in `/etc/kubernetes/manifests`?',
    ),
    options(
      [bi('Продолжит работать: статические поды не зависят от API-сервера.', 'It keeps running: static pods do not depend on the API server.'), bi('Kubelet читает статические поды из каталога и без API-сервера.', 'The kubelet reads static pods from the directory even without the API server.')],
      [
        bi('Под остановится, потому что kubelet потерял связь с API-сервером.', 'The pod stops because the kubelet has lost contact with the API server.'),
        bi('Kubelet не останавливает поды, когда пропадает API-сервер, а статические поды вообще от него не зависят.', 'The kubelet does not stop pods when the API server goes away, and static pods do not depend on it at all.'),
      ],
      [
        bi('Под перезапустится на другом узле.', 'The pod restarts on another node.'),
        bi('Статический под привязан к узлу, где лежит файл, и на другой узел его никто не переносит.', 'A static pod is bound to the node where its file lies, and nobody moves it to another node.'),
      ],
    ),
    ['deep.static-pod'],
  ),
  {
    id: 'deep.q.m02-cri-order',
    kind: 'order',
    prompt: bi(
      'Расставьте вызовы CRI по порядку запуска пода с одним контейнером, образа которого на узле нет',
      'Put the CRI calls in the order of starting a pod with one container whose image is not on the node',
    ),
    steps: [
      { id: 'sandbox', text: bi('`RunPodSandbox`', '`RunPodSandbox`') },
      { id: 'pull', text: bi('`PullImage`', '`PullImage`') },
      { id: 'create', text: bi('`CreateContainer`', '`CreateContainer`') },
      { id: 'start', text: bi('`StartContainer`', '`StartContainer`') },
    ],
    concepts: ['deep.sandbox', 'deep.cri'],
  },
  mcq(
    'deep.q.m02-logs',
    bi('Где хранится то, что показывает `crictl logs`?', 'Where is what `crictl logs` shows stored?'),
    options(
      [bi('В файлах `/var/log/pods` на узле.', 'In files under `/var/log/pods` on the node.'), bi('Containerd пишет по файлу на каждый запуск контейнера.', 'containerd writes one file per run of the container.')],
      [
        bi('В хранилище etcd.', 'In the etcd store.'),
        bi('Журналы контейнеров никогда не попадают в etcd: их пишет containerd в файлы на узле.', 'Container logs never get into etcd: containerd writes them to files on the node.'),
      ],
      [
        bi('В памяти процесса shim, пока контейнер работает.', 'In the memory of the shim process while the container runs.'),
        bi('Shim только передаёт вывод дальше; containerd записывает его в файл, и файл остаётся после завершения контейнера.', 'The shim only passes the output on; containerd writes it to a file, and the file stays after the container exits.'),
      ],
    ),
    ['deep.container-logs'],
  ),
];

export const staticPod: Lesson = {
  id: 'deep.static-pod',
  block: 'deep',
  title: bi('Под из файла: kubelet без управляющего слоя', 'A pod from a file: the kubelet without a control plane'),
  summary: bi(
    'Под описывают манифестом YAML, и главное в нём — описание `spec` со списком контейнеров, их образами, командами, переменными и портами. Kubelet получает описания из API-сервера и из каталога `staticPodPath`; под из каталога называют статическим, и так kubeadm запускает сам управляющий слой.',
    'A pod is described by a YAML manifest, and its main part is the `spec` with the list of containers, their images, commands, variables and ports. The kubelet gets descriptions from the API server and from the `staticPodPath` directory; a pod from the directory is called static, and that is how kubeadm runs the control plane itself.',
  ),
  introduces: [],
  uses: ['deep.pod', 'deep.kubelet', 'deep.cri', 'deep.containerd', 'deep.shim', 'deep.runc', 'deep.cni', 'deep.veth', 'deep.namespace'],
  tier: 'core',
  minutes: 55,
  sources: src([M.staticPod, M.k8sCri, M.crictl, M.logging, M.k8sPods], [M.ruStaticPod, M.ruK8sPods, M.k8sCri, M.crictl]),
  sections: [
    text(
      'hook',
      'На машине кластера, собранного kubeadm, в каталоге `/etc/kubernetes/manifests` лежат четыре файла: `etcd.yaml`, `kube-apiserver.yaml`, `kube-controller-manager.yaml` и `kube-scheduler.yaml`. По ним работает управляющий слой кластера, и запускает его не сам Kubernetes, а kubelet, которому ещё никто не может ничего поручить, потому что API-сервера пока нет. Kubelet читает файлы из каталога, запускает по ним контейнеры и следит, чтобы они работали. В этом уроке вы сделаете то же самое на узле, где нет ничего, кроме kubelet и containerd, и увидите, что kubelet делает с описанием пода.',
      'On a machine of a cluster built with kubeadm, the directory `/etc/kubernetes/manifests` holds four files: `etcd.yaml`, `kube-apiserver.yaml`, `kube-controller-manager.yaml` and `kube-scheduler.yaml`. The cluster’s control plane runs from them, and it is started not by Kubernetes itself but by the kubelet, which nobody can give any orders yet, because there is no API server so far. The kubelet reads the files in the directory, starts containers from them and makes sure they keep running. In this lesson you will do the same on a node that has nothing but the kubelet and containerd, and see what the kubelet does with a pod spec.',
      'hook',
    ),
    text(
      'idea',
      'Kubelet похож на прораба на стройке. Прорабу дают чертёж, и сам он кирпичи не кладёт: он поручает работу бригаде, а потом регулярно обходит стройку и сравнивает то, что построено, с чертежом. Если стена обвалилась, прораб велит построить её снова; если чертёж убрали, велит разобрать постройку; если чертёж поменяли, прораб не переделывает стену, а сносит постройку и строит новую по новому чертежу. Чертёж для kubelet — описание пода, текстовый файл, в котором сказано, какие контейнеры должны работать. Бригада — containerd, которую вы знаете по модулю 1: kubelet просит её создать под и контейнеры, а потом раз за разом сверяет, работает ли то, что описано.\n\nГлавное, что нужно запомнить из этого урока: kubelet ничего не запускает по команде «запусти». Он получает описание того, что должно быть, и сам приводит узел к этому описанию. Поэтому под, который вы удалите руками, kubelet создаст снова, пока его описание на месте.\n\nСхема ниже показывает это раньше, чем вы сделаете то же на узле: положите в каталог файл и посмотрите, какие вызовы kubelet пошлёт containerd.',
      'The kubelet is like a foreman on a building site. The foreman is given a blueprint and does not lay bricks himself: he hands the work to a crew, then regularly walks around the site and compares what has been built with the blueprint. If a wall has collapsed, the foreman has it built again; if the blueprint has been taken away, he has the building taken down; if the blueprint has been changed, he does not rework the wall but has the building torn down and a new one built to the new blueprint. The kubelet’s blueprint is the pod spec, a text file that says which containers must be running. The crew is containerd, which you know from module 1: the kubelet asks it to create the pod and the containers, and then checks again and again whether what is described is running.\n\nThe main thing to remember from this lesson: the kubelet starts nothing on a “start it” command. It gets a description of what should exist and brings the node to that description by itself. That is why the kubelet will create again a pod you delete by hand, as long as its spec is in place.\n\nThe diagram below shows this before you do the same on the node: put a file into the directory and see which calls the kubelet sends to containerd.',
      'hook',
    ),
    ...look(
      'deep.kubelet-sync',
      bi(
        'Схема ниже показывает узел глазами kubelet. Слева каталог манифестов с файлами, посередине kubelet, справа containerd и то, что он запустил: песочницы с контейнером `pause` и контейнеры приложений. Вызовы CRI летят от kubelet к containerd конвертами, на которых написано имя вызова. Положите в каталог новый файл, поменяйте файл или удалите его и посмотрите, какие вызовы kubelet отправляет в ответ.',
        'The diagram below shows a node through the kubelet’s eyes. On the left is the manifest directory with its files, in the middle the kubelet, on the right containerd and what it has started: sandboxes with the `pause` container and the application containers. CRI calls fly from the kubelet to containerd as envelopes with the name of the call written on them. Put a new file in the directory, change a file or remove it, and see which calls the kubelet sends in response.',
      ),
      bi(
        'Кнопки над схемой меняют файл в каталоге или завершают процесс. Нажмите „Проиграть“ и следите за конвертами между kubelet и containerd: на каждом написано имя вызова CRI. Колонки „описано“ и „работает“ показывают, какую разницу kubelet заметил при сверке. Щелчок по любому элементу открывает карточку.',
        'The buttons above the diagram change a file in the directory or end a process. Press “Play” and watch the envelopes between the kubelet and containerd: each one carries the name of a CRI call. The “described” and “running” columns show what difference the kubelet noticed at its check. Clicking any element opens its card.',
      ),
    ),
    text(
      'manifest',
      'В модуле 1 вы собирали под руками: запускали держатель пространств имён, потом контейнеры, входящие в его сеть, и подключали общий каталог. Kubernetes делает то же по описанию. Описание пода пишут текстом в формате YAML, и такой файл называют [[deep.manifest|манифестом]]. Вот самый маленький манифест пода:\n\n```yaml\napiVersion: v1\nkind: Pod\nmetadata:\n  name: web\nspec:\n  containers:\n  - name: web\n    image: busybox:1.37\n    command: ["sh", "-c", "while true; do echo tick $(date +%T); sleep 5; done"]\n```\n\nПервые две строки говорят, что это за документ: под из основной версии API Kubernetes. Как устроены эти поля и откуда берётся версия, разберёт модуль 3, а пока их пишут всегда одинаково. Раздел `metadata` содержит имя пода. Главное лежит в разделе `spec`, то есть в [[deep.pod-spec|описании пода]]: в нём перечислены контейнеры, и у каждого контейнера есть имя, образ и команда.\n\nФайл на узле удобнее всего записать одной командой: `cat > /etc/kubernetes/manifests/web.yaml <<\'EOF\'`, затем строки манифеста, затем строка `EOF`. Всё, что стоит между двумя `EOF`, попадёт в файл как есть, с отступами. Если файл захочется потом поправить, на узле есть редактор `vi`.\n\nУзел, на котором вы будете работать, — настоящая машина с Linux, containerd и kubelet, но её процессор эмулирует ваш браузер, и работает он в десятки раз медленнее настоящего. Поэтому команды здесь идут секунды, а не доли секунды: `crictl` отвечает за одну-три секунды, `kubectl` в следующих уроках — за две–пятнадцать, а от записи файла до работающего контейнера проходит около сорока секунд; столько же занимает удаление пода. На настоящем узле всё это происходит быстрее, но в том же порядке. Первый запуск узла скачивает его снимок, около 90 МБ в этом уроке и около 160 МБ в следующих, а самому узлу нужно около 800 МБ памяти, поэтому модуль проходят на компьютере, а не на телефоне. В интернет узел не ходит: образы `busybox:1.37`, `pause` и `lab/noshell:1`, которые понадобятся в модуле, уже лежат на нём, и `crictl images` их покажет.',
      'In module 1 you assembled a pod by hand: you started the namespace holder, then containers that joined its network, and attached a shared directory. Kubernetes does the same from a description. A pod description is written as YAML text, and such a file is called a [[deep.manifest|manifest]]. Here is the smallest pod manifest:\n\n```yaml\napiVersion: v1\nkind: Pod\nmetadata:\n  name: web\nspec:\n  containers:\n  - name: web\n    image: busybox:1.37\n    command: ["sh", "-c", "while true; do echo tick $(date +%T); sleep 5; done"]\n```\n\nThe first two lines say what kind of document this is: a pod from the core version of the Kubernetes API. How these fields work and where the version comes from is covered in module 3; for now they are always written the same way. The `metadata` section holds the pod’s name. The main part is in the `spec` section, that is, the [[deep.pod-spec|pod spec]]: it lists the containers, and each container has a name, an image and a command.\n\nThe easiest way to write a file on the node is a single command: `cat > /etc/kubernetes/manifests/web.yaml <<\'EOF\'`, then the lines of the manifest, then a line `EOF`. Everything between the two `EOF` goes into the file as it is, indentation included. To edit a file afterwards, the node has the `vi` editor.\n\nThe node you will work on is a real machine with Linux, containerd and the kubelet, but its processor is emulated by your browser and runs dozens of times slower than a real one. That is why commands here take seconds rather than fractions of a second: `crictl` answers in one to three seconds, `kubectl` in the following lessons in two to fifteen, and from writing a file to a running container about forty seconds pass; deleting a pod takes about as long. On a real node all of this happens faster, but in the same order. The first start of the node downloads its snapshot, about 90 MB in this lesson and about 160 MB in the following ones, and the node itself needs about 800 MB of memory, so the module is taken on a computer, not on a phone. The node has no internet access: the images `busybox:1.37`, `pause` and `lab/noshell:1` that the module needs are already on it, and `crictl images` shows them.',
    ),
    step('try-write', STATIC_LAB, ['write']),
    text(
      'spec',
      'Поля контейнера в описании пода соответствуют тому, что вы задавали в `docker run` и в `config.json` для runc. Поле `image` называет образ. Поле `command` заменяет точку входа образа (`ENTRYPOINT` в Dockerfile), а поле `args` заменяет его аргументы по умолчанию (`CMD`); если ни одно из них не задано, контейнер запускает то, что записано в образе. Поле `env` задаёт переменные окружения списком пар `name` и `value`. Поле `ports` перечисляет порты, которые слушает приложение, но ничего не открывает и не пробрасывает: оно служит справкой для людей и для других частей Kubernetes, а слушать порт приложение может и без него. Поле `resources` задаёт запросы и пределы памяти и процессора; во что kubelet их превращает, вы видели в модуле 1, в уроке о контрольных группах. На учебном узле предел процессора не применяется: kubelet настроен без квот CFS.\n\n```yaml\n  containers:\n  - name: web\n    image: busybox:1.37\n    command: ["nc", "-lk", "-p", "8080", "-e", "echo", "hello"]\n    env:\n    - name: GREETING\n      value: hello\n    ports:\n    - containerPort: 8080\n```\n\nЕсли в описании есть ошибка, kubelet не запустит под и напишет причину в свой журнал. Отступы в YAML важны так же, как в Python: поле `image` с неверным отступом окажется не внутри контейнера, а рядом с ним, и такое описание kubelet не примет.',
      'The container fields in the pod spec match what you set in `docker run` and in runc’s `config.json`. The `image` field names the image. The `command` field replaces the image’s entry point (`ENTRYPOINT` in a Dockerfile), and the `args` field replaces its default arguments (`CMD`); if neither is set, the container runs what the image specifies. The `env` field sets environment variables as a list of `name` and `value` pairs. The `ports` field lists the ports the application listens on, but it opens and forwards nothing: it serves as a reference for people and for other parts of Kubernetes, and the application can listen on a port without it. The `resources` field sets requests and limits for memory and CPU; what the kubelet turns them into you saw in module 1, in the lesson on control groups. On the lab node the CPU limit is not applied: the kubelet is configured without CFS quotas.\n\n```yaml\n  containers:\n  - name: web\n    image: busybox:1.37\n    command: ["nc", "-lk", "-p", "8080", "-e", "echo", "hello"]\n    env:\n    - name: GREETING\n      value: hello\n    ports:\n    - containerPort: 8080\n```\n\nIf the spec has a mistake, the kubelet will not start the pod and will write the reason to its log. Indentation matters in YAML as much as in Python: an `image` field with the wrong indentation ends up not inside the container but next to it, and the kubelet will not accept such a spec.',
    ),
    text(
      'static',
      'Kubelet получает описания подов из нескольких источников. Главный источник — API-сервер, и о нём пойдёт речь в следующем уроке. Но kubelet умеет читать описания и из каталога на диске, путь к которому задан в его настройке полем `staticPodPath`. Под, описанный файлом в этом каталоге, называют [[deep.static-pod|статическим]]: его не создаёт и не удаляет никто, кроме kubelet, и существует он, пока существует файл.\n\nKubelet следит за каталогом и замечает новый, изменённый или удалённый файл почти сразу, а раз в двадцать секунд на всякий случай перечитывает его целиком. Имя статического пода kubelet дополняет именем узла через дефис: из файла с подом `web` на узле `node-1` получается под `web-node-1`, поэтому поды из одинаковых файлов на разных узлах не путаются между собой.',
      'The kubelet gets pod specs from several sources. The main source is the API server, which the next lesson covers. But the kubelet can also read pod manifests from a directory on disk, whose path is set in its configuration by the `staticPodPath` field. A pod described by a file in this directory is called a [[deep.static-pod|static pod]]: nobody but the kubelet creates or deletes it, and it exists as long as the file exists.\n\nThe kubelet watches the directory and notices a new, changed or removed file almost at once; every twenty seconds it also rereads the directory in full, just in case. The kubelet appends the node name to a static pod’s name with a hyphen: a file with the pod `web` on the node `node-1` gives the pod `web-node-1`, so pods from identical files on different nodes do not get mixed up.',
    ),
    quiz('quiz-static-api', 'deep.q.m02-static-api'),
    text(
      'sandbox',
      'Получив описание пода, kubelet сам ничего не запускает. Он обращается к контейнерной среде по интерфейсу [[deep.cri|CRI]], который вы видели в модуле 1, и делает это несколькими вызовами по порядку. Первый вызов, `RunPodSandbox`, просит containerd создать [[deep.sandbox|песочницу пода]]: контейнер `pause`, который держит сетевое пространство имён, созданное для пода containerd, и пространства IPC и UTS. Создавая сетевое пространство, containerd вызывает сетевой модуль CNI, и тот проводит в сетевое пространство пода пару veth и выдаёт поду адрес. Затем kubelet для каждого контейнера проверяет, есть ли на узле образ, и при необходимости просит его скачать вызовом `PullImage`. После этого вызов `CreateContainer` создаёт контейнер внутри песочницы, а вызов `StartContainer` запускает его. Ниже containerd всё происходит так, как в модуле 1: shim, среда нижнего уровня (на этом узле crun, родственник runc), процесс.\n\nТот же интерфейс доступен человеку. Программа [[deep.crictl|crictl]] — клиент CRI, который подключается к сокету containerd так же, как kubelet. Команда `crictl pods` показывает песочницы, `crictl ps` — контейнеры, `crictl inspectp` — подробности песочницы, в том числе её сетевое пространство и адрес. Команда `docker` здесь бесполезна: Docker на узле Kubernetes не участвует в запуске подов, а часто его там нет вовсе.',
      'Having received a pod spec, the kubelet starts nothing itself. It turns to the container runtime through the [[deep.cri|CRI]] interface, which you saw in module 1, and does so with several calls in order. The first call, `RunPodSandbox`, asks containerd to create the [[deep.sandbox|pod sandbox]]: the `pause` container, which holds the network namespace that containerd created for the pod, and the IPC and UTS namespaces. While creating the network namespace, containerd calls the CNI network plugin, which runs a veth pair into the pod’s network namespace and gives the pod an address. Then, for each container, the kubelet checks whether the image is on the node and, if needed, asks for it to be downloaded with the `PullImage` call. After that the `CreateContainer` call creates the container inside the sandbox, and the `StartContainer` call starts it. Below containerd everything happens as in module 1: the shim, the low-level runtime (on this node crun, a relative of runc), the process.\n\nThe same interface is available to a human. The [[deep.crictl|crictl]] program is a CRI client that connects to the containerd socket just as the kubelet does. The command `crictl pods` shows sandboxes, `crictl ps` shows containers, and `crictl inspectp` shows the details of a sandbox, including its network namespace and address. The `docker` command is useless here: on a Kubernetes node Docker takes no part in starting pods, and often it is not there at all.',
    ),
    step('try-crictl', STATIC_LAB, ['pods', 'pause']),
    quiz('quiz-cri-order', 'deep.q.m02-cri-order'),
    text(
      'logs',
      'Приложение в контейнере пишет сообщения в стандартный вывод, а дальше о них заботится контейнерная среда. Shim принимает вывод контейнера, а containerd дописывает каждую строку в файл на узле, добавив в начало время, имя потока (`stdout` или `stderr`) и признак того, целая ли это строка. Файлы лежат в каталоге `/var/log/pods/<пространство>_<под>_<идентификатор>/<контейнер>/`, где пространство — это пространство имён Kubernetes, а не ядра (о нём пойдёт речь в модуле 3, здесь оно всегда `default`), и у каждого запуска контейнера свой файл: `0.log`, после перезапуска `1.log` и так далее. Для удобства сборщиков журналов kubelet делает в каталоге `/var/log/containers` ссылки на эти файлы с именами, по которым видно под и контейнер.\n\nКоманда `crictl logs` читает этот же файл, а команда `crictl exec <контейнер> <команда>` выполняет команду внутри работающего контейнера, как `docker exec`. `kubectl logs` в следующих уроках будет читать его же через kubelet. Из этого следует, что [[deep.container-logs|журнал контейнера]] хранится на узле, а не в Kubernetes. Kubelet следит за размером файлов и по умолчанию оставляет не больше пяти файлов по 10 МиБ на контейнер, а когда под удаляют, удаляет и его журналы. Если сообщения нужно хранить долго, их забирает отдельный сборщик, который читает каталог `/var/log/pods` на каждом узле.',
      'The application in a container writes its messages to standard output, and from there the container runtime takes care of them. The shim receives the container’s output, and containerd appends each line to a file on the node, prefixing it with the time, the stream name (`stdout` or `stderr`) and a flag saying whether it is a full line. The files are in `/var/log/pods/<namespace>_<pod>_<ID>/<container>/`, where the namespace is a Kubernetes namespace, not a kernel one (module 3 covers it; here it is always `default`), and each run of the container has its own file: `0.log`, after a restart `1.log`, and so on. For the convenience of log collectors, the kubelet makes links to these files in `/var/log/containers`, with names that show the pod and the container.\n\nThe `crictl logs` command reads this same file, and `crictl exec <container> <command>` runs a command inside a running container, like `docker exec`. `kubectl logs` in the next lessons will read it too, through the kubelet. It follows that the [[deep.container-logs|container log]] is stored on the node, not in Kubernetes. The kubelet watches the size of the files and by default keeps no more than five files of 10 MiB per container, and when the pod is deleted, it deletes its logs as well. If the messages have to be kept for long, a separate collector picks them up by reading `/var/log/pods` on every node.',
    ),
    step('try-logs', STATIC_LAB, ['logs']),
    quiz('quiz-logs', 'deep.q.m02-logs'),
    text(
      'remove',
      'Kubelet всё время сравнивает то, что описано, с тем, что работает на узле, и исправляет разницу. Если файл манифеста удалить, kubelet остановит контейнеры пода вызовом `StopContainer` (сначала TERM, по истечении срока KILL), а потом песочницу вызовом `StopPodSandbox`. Остановленная песочница ещё около минуты видна в `crictl pods` в состоянии `NotReady`: удаляет её сборщик мусора kubelet, который проходит раз в минуту. Если файл изменить, например поменять команду, kubelet посчитает его описанием другого пода: остановит старый под и запустит новый с новым идентификатором. А если завершить процесс контейнера, kubelet заметит это при следующей сверке и запустит контейнер снова, потому что в описании сказано, что под должен работать. Как kubelet перезапускает контейнеры и почему иногда выжидает, разберём в следующем уроке.',
      'The kubelet constantly compares what is described with what is running on the node and fixes the difference. If the manifest file is removed, the kubelet stops the pod’s containers with the `StopContainer` call (TERM first, KILL when the grace period is over), then the sandbox with `StopPodSandbox`. The stopped sandbox stays visible in `crictl pods` as `NotReady` for about a minute: the kubelet’s garbage collector, which runs once a minute, removes it. If the file is changed, for example the command is altered, the kubelet treats it as the spec of a different pod: it stops the old pod and starts a new one with a new ID. And if the container’s process is ended, the kubelet notices it at the next check and starts the container again, because the spec says the pod must be running. How the kubelet restarts containers and why it sometimes waits is covered in the next lesson.',
    ),
    step('try-remove', STATIC_LAB, ['restart', 'remove']),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Под описывают манифестом YAML, и главное в нём — описание `spec` со списком контейнеров, их образами, командами, переменными и портами. Kubelet получает описания из API-сервера и из каталога `staticPodPath`; под из каталога называют статическим, и так kubeadm запускает сам управляющий слой. По описанию kubelet вызывает CRI: `RunPodSandbox` создаёт песочницу с контейнером `pause` и сетью, `PullImage`, `CreateContainer` и `StartContainer` запускают контейнеры. Те же вызовы доступны человеку через `crictl`. Вывод контейнеров containerd пишет в файлы `/var/log/pods` на узле.',
        'A pod is described by a YAML manifest, and its main part is the `spec` with the list of containers, their images, commands, variables and ports. The kubelet gets descriptions from the API server and from the `staticPodPath` directory; a pod from the directory is called static, and that is how kubeadm runs the control plane itself. From the description the kubelet makes CRI calls: `RunPodSandbox` creates the sandbox with the `pause` container and the network, and `PullImage`, `CreateContainer` and `StartContainer` start the containers. The same calls are available to a human through `crictl`. containerd writes the containers’ output to files in `/var/log/pods` on the node.',
      ),
    },
  ],
};
