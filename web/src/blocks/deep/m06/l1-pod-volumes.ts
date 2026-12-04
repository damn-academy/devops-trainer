// Module 6, lesson 1 «Тома пода: где лежат данные и сколько они хранятся». The
// core idea first, as a hotel: notes on the room's whiteboard (the
// container's own layer), the room's safe (emptyDir), the storeroom of one
// building (hostPath), your own suitcase (a PersistentVolumeClaim). Then two
// steps in the simulator: an emptyDir lasts as long as its pod, a hostPath
// directory belongs to its node. Where a volume lies on the node is shown on
// a real machine in the lesson deep.csi-inside.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson, QuizItem } from '../../../core/types';
import { mcq, more, options, quiz } from '../shared';
import { cluster, created, file, live, obj, practice, prior, ready, sawOut, term, text, type StepTask } from './shared';
import { V, srcs } from './sources';

const CACHE = `apiVersion: v1
kind: Pod
metadata:
  name: cache
spec:
  containers:
  - name: app
    image: busybox:1.37
    command: ["sleep", "3600"]
    volumeMounts:
    - name: cache
      mountPath: /cache
  volumes:
  - name: cache
    emptyDir: {}
`;

const pinned = (name: string, node: string) => `apiVersion: v1
kind: Pod
metadata:
  name: ${name}
spec:
  nodeName: ${node}
  containers:
  - name: app
    image: busybox:1.37
    command: ["sleep", "3600"]
    volumeMounts:
    - name: shop
      mountPath: /data
  volumes:
  - name: shop
    hostPath:
      path: /var/lib/shop
      type: DirectoryOrCreate
`;

const EMPTY_SETUP = cluster({ nodes: ['cp-1', 'worker-1', 'worker-2'], manifests: [CACHE] }, [file('cache.yaml', CACHE)]);
const HOST_SETUP = cluster(
  { nodes: ['cp-1', 'worker-1', 'worker-2'], manifests: [pinned('writer', 'worker-1')], kubectl: [`kubectl exec writer -- sh -c "echo order-1 > /data/orders.txt"`] },
  [file('reader.yaml', pinned('reader', 'worker-2'))],
);

const pod = (f: Facts, name: string) => obj(f, 'Pod', name);

export const EMPTY_TASKS: StepTask[] = [
  {
    id: 'write',
    prompt: bi(
      'Запишите в том пода `cache` файл `/cache/visits` со строкой `visits: 1` и прочитайте его обратно.',
      'Write a file `/cache/visits` with the line `visits: 1` into the volume of pod `cache` and read it back.',
    ),
    check: { when: (f) => ready(pod(f, 'cache')) && sawOut(f, /visits: 1/) },
    chips: `kubectl exec cache -- sh -c "echo visits: 1 > /cache/visits" && kubectl exec cache -- cat /cache/visits`,
  },
  {
    id: 'gone',
    prompt: bi(
      'Удалите под `cache`, создайте его заново из файла `cache.yaml` и снова прочитайте `/cache/visits`.',
      'Delete pod `cache`, create it again from `cache.yaml` and read `/cache/visits` once more.',
    ),
    check: {
      when: (f) => ready(pod(f, 'cache')) && sawOut(f, /No such file or directory/),
      fail: [{ if: (f) => ready(pod(f, 'cache')) && !sawOut(f, /No such file or directory/), say: bi('Под на месте. Прочитайте файл командой `kubectl exec cache -- cat /cache/visits` и посмотрите, что ответит `cat`.', 'The pod is there. Read the file with `kubectl exec cache -- cat /cache/visits` and see what `cat` answers.') }],
    },
    chips: 'kubectl delete pod cache && kubectl apply -f cache.yaml && kubectl exec cache -- cat /cache/visits',
    explain: bi(
      'Новый под получил новый идентификатор, а kubelet создал для него новый пустой каталог тома. Старый каталог он удалил вместе со старым подом.',
      'The new pod got a new identifier, and the kubelet created a new empty volume directory for it. It removed the old directory together with the old pod.',
    ),
  },
];

export const HOST_TASKS: StepTask[] = [
  {
    id: 'other-node',
    prompt: bi(
      'Под `writer` на узле worker-1 записал строку `order-1` в файл `/data/orders.txt` своего тома hostPath. Создайте под `reader` из файла `reader.yaml` (он стоит на worker-2) и прочитайте тот же файл.',
      'Pod `writer` on worker-1 wrote the line `order-1` into `/data/orders.txt` of its hostPath volume. Create pod `reader` from `reader.yaml` (it is on worker-2) and read the same file.',
    ),
    check: { when: (f) => ready(pod(f, 'reader')) && pod(f, 'reader')?.spec?.nodeName === 'worker-2' && sawOut(f, /No such file or directory/) },
    chips: 'kubectl apply -f reader.yaml && kubectl exec reader -- cat /data/orders.txt',
  },
  {
    id: 'same-node',
    prompt: bi(
      'Перенесите `reader` на узел worker-1: поду нельзя сменить узел, поэтому удалите его, поправьте `nodeName` в файле и создайте заново. Прочитайте файл ещё раз.',
      'Move `reader` to worker-1: a pod cannot change its node, so delete it, fix `nodeName` in the file and create it again. Read the file once more.',
    ),
    check: {
      when: (f) => ready(pod(f, 'reader')) && pod(f, 'reader')?.spec?.nodeName === 'worker-1' && sawOut(f, /order-1/),
      fail: [{ if: (f) => !!pod(f, 'reader') && pod(f, 'reader')?.spec?.nodeName === 'worker-2' && live(pod(f, 'reader')!) && created(pod(f, 'reader')) > 0, say: bi('Под `reader` всё ещё на worker-2. Узел пода задаётся при создании, поэтому под нужно удалить и создать из исправленного файла.', 'Pod `reader` is still on worker-2. A pod’s node is set at creation, so the pod has to be deleted and created from the fixed file.') }],
    },
    chips: "kubectl delete pod reader && sed -i 's/worker-2/worker-1/' reader.yaml && kubectl apply -f reader.yaml && kubectl exec reader -- cat /data/orders.txt",
  },
];

export const POD_VOLUMES_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m06-emptydir-restart',
    bi(
      'Контейнер пода упал и был перезапущен kubelet на том же узле, а сам под не удалялся. Что осталось от файлов, которые контейнер записал в свой том `emptyDir` и в `/tmp` своей файловой системы?',
      'A pod’s container crashed and the kubelet restarted it on the same node; the pod itself was not deleted. What is left of the files the container wrote into its `emptyDir` volume and into `/tmp` of its own filesystem?',
    ),
    options(
      [bi('Файлы в `emptyDir` на месте, а в `/tmp` пропали.', 'The files in `emptyDir` are there, and those in `/tmp` are gone.'), bi('Каталог `emptyDir` принадлежит поду и существует, пока под на узле, а `/tmp` лежит в верхнем слое контейнера, который при перезапуске создаётся заново.', 'The `emptyDir` directory belongs to the pod and lasts while the pod is on the node, while `/tmp` lies in the container’s upper layer, which is created anew at a restart.')],
      [bi('Пропали и те и другие: перезапуск контейнера очищает все его каталоги.', 'Both are gone: a container restart clears all of its directories.'), bi('Так было бы при удалении пода, а перезапуск контейнера каталог тома не трогает.', 'That would happen if the pod were deleted, while a container restart does not touch the volume directory.')],
      [bi('Остались и те и другие, потому что под с узла никуда не уходил.', 'Both are still there, because the pod never left the node.'), bi('Верхний слой overlayfs принадлежит одному запуску контейнера, и новый запуск получает пустой слой.', 'The overlayfs upper layer belongs to one run of the container, and a new run gets an empty layer.')],
    ),
    ['deep.volume', 'deep.pod-dir'],
  ),
  mcq(
    'deep.q.m06-hostpath-why',
    bi(
      'Команда хочет хранить загруженные пользователями картинки в томе hostPath, чтобы они пережили пересоздание пода. Что пойдёт не так?',
      'A team wants to keep user-uploaded pictures in a hostPath volume so that they survive the pod being recreated. What goes wrong?',
    ),
    options(
      [bi('Новый под может встать на другой узел и не увидит картинок, а в кластере окажется несколько разных наборов файлов.', 'The new pod may land on another node and not see the pictures, and the cluster ends up with several different sets of files.'), bi('Каталог hostPath принадлежит узлу, а планировщик не знает, что поду нужен именно этот узел.', 'A hostPath directory belongs to a node, and the scheduler does not know the pod needs that particular node.')],
      [bi('Ничего: hostPath для этого и придуман.', 'Nothing: hostPath was made for this.'), bi('hostPath придуман для системных агентов, которым нужны файлы самого узла.', 'hostPath was made for system agents that need the node’s own files.')],
      [bi('Файлы пропадут при перезапуске контейнера.', 'The files vanish when the container restarts.'), bi('Каталог узла перезапуск контейнера не трогает.', 'A container restart does not touch the node’s directory.')],
    ),
    ['deep.hostpath'],
  ),
];

export const podVolumes: Lesson = {
  id: 'deep.pod-volumes',
  block: 'deep',
  title: bi('Тома пода: где лежат данные и сколько они хранятся', 'Pod volumes: where data lies and how long it lasts'),
  summary: bi(
    'Файлы, которые контейнер пишет к себе, пропадают при каждом перезапуске. Тома пода хранят данные дольше: в emptyDir они хранятся, пока под находится на узле, в hostPath — пока работает узел, а заявка на постоянный том отдаёт поду диск, который переживает и под, и узел.',
    'Files a container writes into itself vanish at every restart. Pod volumes keep data longer: an emptyDir lasts as long as the pod stays on its node, a hostPath as long as the node runs, and a persistent volume claim gives the pod a disk that outlives both the pod and the node.',
  ),
  introduces: ['deep.pod-dir', 'deep.hostpath', 'deep.ephemeral-volume'],
  uses: ['deep.volume', 'deep.overlayfs', 'deep.mount', 'deep.pod', 'deep.kubelet', 'deep.cgroup', ...prior('deep.emptydir', 'deep.pod-spec', 'deep.scheduler')],
  tier: 'core',
  minutes: 35,
  sources: srcs([V.volumes, V.ephemeral], [V.ruVolumes]),
  sections: [
    text('hook',
      'В первом модуле вы видели, что контейнер пишет в верхний слой [[deep.overlayfs|overlayfs]], а этот слой принадлежит одному запуску контейнера. Упал процесс базы данных, [[deep.kubelet|kubelet]] запустил его заново, и всё, что база успела записать к себе в файлы, исчезло. Приложению нужно место, где данные переживут контейнер. Kubernetes даёт несколько таких мест, и выбирать между ними приходится по одному вопросу: как долго данные должны храниться.',
      'In the first module you saw that a container writes into the [[deep.overlayfs|overlayfs]] upper layer, and that this layer belongs to one run of the container. A database process crashed, the [[deep.kubelet|kubelet]] started it again, and everything the database had written into its files is gone. An application needs a place where data outlasts the container. Kubernetes offers several such places, and choosing between them comes down to one question: how long the data must be kept.',
      'hook'),
    text('idea',
      'Представьте гостиницу. Записи на доске в номере горничная стирает при каждой уборке: так пропадает собственный слой контейнера, когда контейнер перезапускается. Сейф в номере общий для всех, кто в нём живёт, и уборка его не трогает, но при выезде гостей его освобождают: это [[deep.volume|том]] `emptyDir`, общий для контейнеров пода, который существует, пока под находится на узле. Кладовая конкретного здания гостиницы хранит вещи сколько угодно, но достать их можно, только вернувшись в это же здание, и там лежат вещи других гостей: это том [[deep.hostpath|hostPath]], каталог самого узла. А свой чемодан вы забираете с собой в любую гостиницу: это заявка на постоянный том, диск, который переходит за подом на любой узел и переживает его удаление.',
      'Picture a hotel. The maid wipes the room’s whiteboard at every cleaning: that is how the container’s own layer disappears when the container restarts. The room’s safe is shared by everyone staying in the room, and cleaning leaves it alone, but it is emptied when the guests check out: that is an `emptyDir` [[deep.volume|volume]], shared by the pod’s containers and existing as long as the pod stays on its node. The storeroom of a particular hotel building keeps things as long as you like, but you can get them only by coming back to the same building, and other guests’ things lie there too: that is a [[deep.hostpath|hostPath]] volume, a directory of the node itself. Your own suitcase, though, goes with you to any hotel: that is a persistent volume claim, a disk that follows the pod to any node and outlives its deletion.'),
    {
      id: 'fig-lifetimes',
      kind: 'text',
      step: 'explain',
      body: bi(
        '| Где лежат данные | Сколько хранятся | Кто их видит |\n|---|---|---|\n| слой контейнера | до перезапуска контейнера | один контейнер |\n| `emptyDir` | пока под на узле | все контейнеры пода |\n| `hostPath` | пока работает узел | любой под на этом узле |\n| заявка на постоянный том | пока заявку не удалили | под на любом узле |',
        '| Where the data lies | How long it lasts | Who sees it |\n|---|---|---|\n| the container’s layer | until the container restarts | one container |\n| `emptyDir` | while the pod is on the node | all containers of the pod |\n| `hostPath` | while the node runs | any pod on that node |\n| a persistent volume claim | until the claim is deleted | a pod on any node |',
      ),
    },
    text('emptydir',
      'Том [[deep.emptydir|`emptyDir`]] вы уже встречали во втором модуле: через него контейнеры одного пода обменивались файлами. Теперь посмотрим, как его описывают в манифесте и где он лежит на узле. Том описывают в манифесте пода дважды. В списке `volumes` пода том получает имя и источник, например `emptyDir: {}`, а в списке `volumeMounts` контейнера сказано, в какой каталог контейнера этот том подключить. Когда под попадает на узел, kubelet заводит ему [[deep.pod-dir|каталог пода]] `/var/lib/kubelet/pods/<uid пода>/` и в нём по каталогу на каждый том, а контейнерная среда подключает эти каталоги в контейнер мимо overlayfs. Каталог `emptyDir` пустой в начале и удаляется, когда под уходит с узла. Если указать `emptyDir: {medium: Memory}`, kubelet подключит на его место файловую систему tmpfs в памяти, и всё записанное туда засчитается в [[deep.cgroup|лимит памяти]] контейнера.',
      'You met the [[deep.emptydir|`emptyDir`]] volume in the second module: the containers of one pod exchanged files through it. Now let us see how it is described in the manifest and where it lies on the node. A volume is described in the pod manifest twice. In the pod’s `volumes` list the volume gets a name and a source, for example `emptyDir: {}`, and in a container’s `volumeMounts` list you say into which directory of the container to mount it. When a pod lands on a node, the kubelet creates a [[deep.pod-dir|pod directory]] `/var/lib/kubelet/pods/<pod uid>/` for it, with a directory per volume inside, and the container runtime mounts these directories into the container past overlayfs. An `emptyDir` directory is empty at the start and is removed when the pod leaves the node. With `emptyDir: {medium: Memory}` the kubelet mounts an in-memory tmpfs filesystem in its place, and everything written there counts against the container’s [[deep.cgroup|memory limit]].'),
    ...term('try-emptydir', EMPTY_SETUP, EMPTY_TASKS, bi(
      'В кластере работает под `cache` с томом `emptyDir`, подключённым в каталог `/cache`. Его манифест лежит в файле `cache.yaml`.',
      'Pod `cache` runs in the cluster with an `emptyDir` volume mounted at `/cache`. Its manifest is in the file `cache.yaml`.',
    )),
    text('hostpath',
      'Том [[deep.hostpath|hostPath]] подключает в контейнер каталог самого узла, например `/var/log` или `/var/lib/shop`. Он нужен системным агентам: сборщику журналов, который читает файлы узла, или драйверу хранилища, которому нужен доступ к устройствам. Для данных приложения он плох по двум причинам. [[deep.scheduler|Планировщик]] ничего не знает о том, что лежит в каталоге узла, поэтому новый под может попасть на другой узел и увидеть пустой каталог. И контейнер с доступом к каталогу узла может прочитать или испортить файлы самого узла, поэтому политики безопасности кластера обычно запрещают hostPath обычным приложениям.',
      'A [[deep.hostpath|hostPath]] volume mounts a directory of the node itself into the container, for example `/var/log` or `/var/lib/shop`. System agents need it: a log collector that reads the node’s files, or a storage driver that needs access to devices. For application data it is poor for two reasons. The [[deep.scheduler|scheduler]] knows nothing about what lies in a node’s directory, so a new pod may land on another node and see an empty directory. And a container with access to a node’s directory can read or damage the node’s own files, which is why cluster security policies usually forbid hostPath to ordinary applications.'),
    ...term('try-hostpath', HOST_SETUP, HOST_TASKS, bi(
      'Под `writer` стоит на узле worker-1, у него том hostPath с каталогом узла `/var/lib/shop`, подключённым в `/data`. В файле `reader.yaml` описан под `reader` с таким же томом, но на узле worker-2. Поле `nodeName` ставит под на узел в обход планировщика: в этом шаге так удобнее.',
      'Pod `writer` is on worker-1 and has a hostPath volume with the node’s directory `/var/lib/shop` mounted at `/data`. The file `reader.yaml` describes pod `reader` with the same volume, but on worker-2. The `nodeName` field places a pod on a node past the scheduler, which is handy in this step.',
    )),
    quiz('quiz-lifetimes', 'deep.q.m06-emptydir-restart', 'deep.q.m06-hostpath-why'),
    text('claim',
      'Остаётся четвёртое место, чемодан, который едет за подом. В манифесте пода это том `persistentVolumeClaim: {claimName: data}`: под ссылается не на диск, а на заявку с именем `data`, а какой диск стоит за заявкой и где он, решает кластер. Заявки и диски — тема двух следующих уроков. Есть и промежуточный вариант, [[deep.ephemeral-volume|временный том]] (`ephemeral`): в манифесте пода пишут шаблон заявки, Kubernetes создаёт по нему настоящий диск при создании пода и удаляет вместе с подом. Он нужен, когда данные временные, но места или скорости `emptyDir` на узле не хватает.',
      'That leaves the fourth place, the suitcase that travels with the pod. In the pod manifest it is the volume `persistentVolumeClaim: {claimName: data}`: the pod refers not to a disk but to a claim named `data`, and the cluster decides which disk stands behind the claim and where. Claims and disks are the subject of the next two lessons. There is also an option in between, an [[deep.ephemeral-volume|ephemeral volume]] (`ephemeral`): the pod manifest holds a claim template, and Kubernetes creates a real disk from it when the pod is created and deletes it with the pod. It is for data that is temporary while the node’s space or speed is not enough for an `emptyDir`.'),
    ...more(text('other-types',
      'Кроме этих четырёх, в списке `volumes` встречаются источники, которые kubelet собирает из объектов API: `configMap`, `secret`, `downwardAPI` (поля самого пода, например его метки) и `projected`, который складывает несколько таких источников в один каталог. Их kubelet пишет в каталог пода и обновляет сам, когда объект в API меняется, а контейнер получает их только для чтения. Старые источники вроде `nfs` и `iscsi` ещё работают, а встроенные в Kubernetes драйверы облачных дисков заменены драйверами CSI, о которых пойдёт речь в уроке о CSI.',
      'Besides these four, the `volumes` list holds sources that the kubelet builds from API objects: `configMap`, `secret`, `downwardAPI` (fields of the pod itself, its labels for example) and `projected`, which puts several such sources into one directory. The kubelet writes them into the pod directory and updates them itself when the object in the API changes, and the container gets them read-only. Old sources like `nfs` and `iscsi` still work, while the cloud disk drivers built into Kubernetes have been replaced by CSI drivers, which the CSI lesson covers.',
    )),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Слой контейнера существует до перезапуска, `emptyDir` — пока под на узле, `hostPath` привязан к узлу и подходит системным агентам, а данные приложения, которые должны пережить под, хранят на томе по заявке. Каталоги томов kubelet держит в каталоге пода `/var/lib/kubelet/pods/<uid>/volumes/`.',
        'The container’s layer lasts until a restart, `emptyDir` while the pod is on the node, `hostPath` is tied to the node and suits system agents, and application data that must outlive the pod is kept on a claimed volume. The kubelet keeps volume directories in the pod directory `/var/lib/kubelet/pods/<uid>/volumes/`.',
      ),
    },
    practice(),
  ],
};
