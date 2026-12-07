// Module 6, lesson 4 «CSI изнутри: как диск доходит до контейнера». The core
// idea first: one plug standard for every storage system (like USB), and a
// driver made of two halves, an office that orders and delivers disks and an
// installer on every node. Then the objects in the cluster (the simulator),
// and the five calls of a volume's life by hand on a real Linux machine,
// continuing module 1's mount trees.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson, QuizItem } from '../../../core/types';
import { diagram, dHowto, more, quiz, step } from '../shared';
import { CSI_LAB } from './tasks-csi';
import { IMG, PUB, STAGE } from './csi-node';
import { DATA } from './l3-storage-class';
import { cluster, file, objs, practice, ready, obj, sawOut, term, text, type StepTask } from './shared';
import { V, srcs } from './sources';

const WEB = `apiVersion: v1
kind: Pod
metadata:
  name: web
spec:
  containers:
  - name: web
    image: busybox:1.37
    command: ["sleep", "3600"]
    volumeMounts:
    - name: data
      mountPath: /data
  volumes:
  - name: data
    persistentVolumeClaim:
      claimName: data
`;

const OBJ_SETUP = cluster({ addons: ['csi-hostpath'], manifests: [DATA] }, [file('web.yaml', WEB)]);

const attachments = (f: Facts) => objs(f, 'VolumeAttachment', '');

export const OBJ_TASKS: StepTask[] = [
  {
    id: 'driver',
    prompt: bi(
      'Найдите, какой драйвер обслуживает класс `csi-hostpath-sc`, и посмотрите на объект CSIDriver этого драйвера: нужно ли его дискам подключение к узлу перед монтированием?',
      'Find which driver serves the class `csi-hostpath-sc` and look at that driver’s CSIDriver object: do its disks need attaching to a node before mounting?',
    ),
    check: { when: (f) => sawOut(f, /attachRequired:\s*true/) },
    chips: 'kubectl get storageclass csi-hostpath-sc && kubectl get csidriver hostpath.csi.k8s.io -o yaml',
  },
  {
    id: 'attachment',
    prompt: bi(
      'Создайте под `web` из файла `web.yaml` с заявкой `data` и найдите объект, которым кластер попросил подключить диск к узлу пода.',
      'Create pod `web` from `web.yaml` with the claim `data` and find the object through which the cluster asked for the disk to be attached to the pod’s node.',
    ),
    check: {
      when: (f) => ready(obj(f, 'Pod', 'web')) && attachments(f).some((a) => a.spec?.nodeName === obj(f, 'Pod', 'web')?.spec?.nodeName && a.status?.attached === true) && sawOut(f, /csi-[0-9a-f]{8,}/),
    },
    chips: 'kubectl apply -f web.yaml && kubectl get volumeattachment',
  },
];

export const CSI_QUIZ: QuizItem[] = [
  {
    id: 'deep.q.m06-csi-order',
    kind: 'order',
    prompt: bi('Расставьте вызовы CSI в том порядке, в каком они происходят от создания тома до его появления в контейнере.', 'Put the CSI calls in the order in which they happen from creating a volume to its appearance in a container.'),
    steps: [
      { id: 'create', text: bi('CreateVolume', 'CreateVolume') },
      { id: 'cpub', text: bi('ControllerPublishVolume', 'ControllerPublishVolume') },
      { id: 'stage', text: bi('NodeStageVolume', 'NodeStageVolume') },
      { id: 'npub', text: bi('NodePublishVolume', 'NodePublishVolume') },
    ],
    explain: bi(
      'Диск сначала создают, потом подключают к узлу, потом монтируют в общий каталог узла и только затем подключают в каталог пода. Первые два вызова делает контроллерная часть драйвера, последние два — узловой плагин по просьбе kubelet.',
      'A disk is first created, then attached to the node, then mounted at the node-wide directory, and only then put into the pod’s directory. The driver’s controller part makes the first two calls, and the node plugin serves the last two at the kubelet’s request.',
    ),
    concepts: ['deep.csi', 'deep.node-stage'],
  },
  {
    id: 'deep.q.m06-who-calls',
    kind: 'match',
    prompt: bi('Кто вызывает каждый метод драйвера CSI?', 'Who calls each method of a CSI driver?'),
    pairs: [
      { id: 'create', left: bi('CreateVolume', 'CreateVolume'), right: bi('external-provisioner, увидев заявку', 'external-provisioner, on seeing a claim') },
      { id: 'cpub', left: bi('ControllerPublishVolume', 'ControllerPublishVolume'), right: bi('external-attacher, увидев VolumeAttachment', 'external-attacher, on seeing a VolumeAttachment') },
      { id: 'stage', left: bi('NodeStageVolume', 'NodeStageVolume'), right: bi('kubelet на узле пода', 'the kubelet on the pod’s node') },
      { id: 'expand', left: bi('ControllerExpandVolume', 'ControllerExpandVolume'), right: bi('external-resizer, увидев выросшую заявку', 'external-resizer, on seeing a grown claim') },
    ],
    concepts: ['deep.csi-sidecar', 'deep.csi-controller', 'deep.csi-node'],
  },
];

export const csiInside: Lesson = {
  id: 'deep.csi-inside',
  block: 'deep',
  title: bi('CSI изнутри: как диск доходит до контейнера', 'CSI from the inside: how a disk reaches a container'),
  summary: bi(
    'CSI — единый стандарт, по которому Kubernetes говорит с любым хранилищем. Контроллерная часть драйвера создаёт диски и подключает их к узлам, узловой плагин форматирует и монтирует их на узле, а kubelet просит подключить диск в каталог пода, откуда контейнерная среда передаёт его в контейнер.',
    'CSI is one standard by which Kubernetes talks to any storage. The driver’s controller part creates disks and attaches them to nodes, the node plugin formats and mounts them on the node, and the kubelet asks for the disk to be put into the pod’s directory, from where the container runtime passes it into the container.',
  ),
  introduces: ['deep.csi', 'deep.csi-controller', 'deep.csi-node', 'deep.csi-sidecar', 'deep.volume-attachment', 'deep.node-stage'],
  uses: ['deep.pv', 'deep.pvc', 'deep.provisioner', 'deep.storageclass', 'deep.pod-dir', 'deep.mount', 'deep.propagation', 'deep.volume', 'deep.kubelet', 'deep.namespace', 'deep.daemonset', 'deep.kcm', 'deep.sidecar'],
  tier: 'core',
  minutes: 50,
  sources: srcs([V.csiSpec, V.csiDocs, V.csiSidecars, V.csiVolumes, V.hostpath, V.propagation, V.losetup, V.mount]),
  sections: [
    text('hook',
      'Системы хранения у всех разные: диски облаков, массивы с подключением по iSCSI, Ceph, локальные диски узлов. Раньше код подключения каждой из них был встроен в сам Kubernetes, и чтобы поддержать новое хранилище или исправить ошибку в старом, приходилось ждать выпуска Kubernetes. Теперь между Kubernetes и хранилищем стоит один стандарт, и в этом уроке вы пройдёте весь путь диска по этому стандарту руками. Урок лучше проходить с ноутбука: в его второй половине вы набираете команды в терминале настоящей машины Linux, и на телефоне это неудобно.',
      'Storage systems differ: cloud disks, arrays attached over iSCSI, Ceph, local node disks. The code for attaching each of them used to be built into Kubernetes itself, and supporting a new storage system or fixing a bug in an old one meant waiting for a Kubernetes release. Now one standard stands between Kubernetes and storage, and in this lesson you will walk a disk’s whole path along that standard by hand. Take this lesson on a laptop: in its second half you type commands in the terminal of a real Linux machine, which is awkward on a phone.',
      'hook'),
    text('idea',
      'Вспомните разъём USB: компьютеру неважно, флешка в нём, принтер или камера, потому что все они говорят по одному стандарту, а особенности устройства прячет его драйвер. [[deep.csi|CSI]] (Container Storage Interface) — такой разъём для хранилищ: короткий список вызовов вроде «создай диск», «подключи диск к узлу», «смонтируй диск сюда», которые Kubernetes отправляет драйверу по сокету, а драйвер переводит на язык своей системы хранения.\n\nДрайвер CSI состоит из двух половин. Представьте компанию, которая продаёт и ставит сейфы. Офис принимает заказы, заказывает сейф на заводе и привозит его к нужному дому: это [[deep.csi-controller|контроллерная часть]], одна на кластер, она говорит с API системы хранения. В каждом доме работает монтажник, который ставит привезённый сейф в квартиру: это [[deep.csi-node|узловой плагин]], по экземпляру на каждом узле, он форматирует и монтирует диск в ядре узла.',
      'Think of a USB port: the computer does not care whether a flash drive, a printer or a camera is plugged in, because they all speak one standard, and each device’s driver hides its peculiarities. [[deep.csi|CSI]] (Container Storage Interface) is such a port for storage: a short list of calls such as “create a disk”, “attach the disk to a node”, “mount the disk here”, which Kubernetes sends to the driver over a socket and the driver translates into the language of its storage system.\n\nA CSI driver has two halves. Picture a company that sells and installs safes. The office takes orders, orders a safe from the factory and delivers it to the right building: that is the [[deep.csi-controller|controller part]], one per cluster, which talks to the storage system’s API. In every building an installer puts the delivered safe into the flat: that is the [[deep.csi-node|node plugin]], one instance on every node, which formats and mounts the disk in the node’s kernel.'),
    {
      id: 'fig-calls',
      kind: 'text',
      step: 'explain',
      body: bi(
        '```\n заявка ──▶ CreateVolume            диск создан в системе хранения   (контроллерная часть)\n под на узле ──▶ ControllerPublishVolume   диск подключён к узлу    (контроллерная часть)\n kubelet ──▶ NodeStageVolume       файловая система смонтирована\n                                   в общий каталог узла             (узловой плагин)\n kubelet ──▶ NodePublishVolume     общий каталог подключён\n                                   в каталог тома пода              (узловой плагин)\n containerd ──▶ контейнер          каталог тома пода виден в /data\n```',
        '```\n claim ──▶ CreateVolume             disk created in the storage system   (controller part)\n pod on a node ──▶ ControllerPublishVolume   disk attached to the node    (controller part)\n kubelet ──▶ NodeStageVolume       filesystem mounted at the\n                                   node-wide directory                  (node plugin)\n kubelet ──▶ NodePublishVolume     node-wide directory put into\n                                   the pod’s volume directory           (node plugin)\n containerd ──▶ container          the pod’s volume directory at /data\n```',
      ),
    },
    text('sidecars',
      'Сам драйвер ничего не знает об объектах Kubernetes: он умеет только отвечать на вызовы CSI. За объектами следят [[deep.csi-sidecar|вспомогательные контейнеры]] из проекта kubernetes-csi, которые ставят в под контроллерной части рядом с драйвером; по своей роли это [[deep.sidecar|контейнеры-спутники]] из второго модуля. external-provisioner видит новую заявку своего класса и вызывает CreateVolume; он и есть провизионер из прошлого урока. external-attacher вызывает ControllerPublishVolume, external-resizer — ControllerExpandVolume, а csi-snapshotter из проекта external-snapshotter — CreateSnapshot. В списке контейнеров пода они называются с приставкой `csi-`: `csi-provisioner`, `csi-attacher`, `csi-resizer`, `csi-snapshotter`. На каждом узле рядом с узловым плагином работает node-driver-registrar: он сообщает [[deep.kubelet|kubelet]], где лежит сокет драйвера, и после этого kubelet вызывает узловые методы сам. Драйвер о себе рассказывает объектом CSIDriver, а для каждого узла kubelet ведёт объект CSINode со списком драйверов этого узла.\n\nУчебный драйвер `hostpath.csi.k8s.io`, с которым вы будете работать, держит обе половины в одном поде: это StatefulSet `csi-hostpathplugin` с подом `csi-hostpathplugin-0`. У драйверов для настоящих кластеров контроллерная часть работает как Deployment или StatefulSet, а узловой плагин — как [[deep.daemonset|DaemonSet]] на каждом узле.',
      'The driver itself knows nothing about Kubernetes objects: it only answers CSI calls. The objects are watched by [[deep.csi-sidecar|sidecar containers]] from the kubernetes-csi project, placed into the controller part’s pod beside the driver; in their role they are the [[deep.sidecar|sidecar containers]] of the second module. external-provisioner sees a new claim of its class and calls CreateVolume; it is the provisioner of the previous lesson. external-attacher calls ControllerPublishVolume, external-resizer calls ControllerExpandVolume, and the csi-snapshotter sidecar (from the external-snapshotter project) calls CreateSnapshot. In the pod’s container list they carry the prefix `csi-`: `csi-provisioner`, `csi-attacher`, `csi-resizer`, `csi-snapshotter`. On every node node-driver-registrar runs beside the node plugin: it tells the [[deep.kubelet|kubelet]] where the driver’s socket is, and from then on the kubelet calls the node methods itself. The driver describes itself with a CSIDriver object, and for every node the kubelet keeps a CSINode object listing that node’s drivers.\n\nThe sample driver `hostpath.csi.k8s.io` you will work with keeps both halves in one pod: the StatefulSet `csi-hostpathplugin` with the pod `csi-hostpathplugin-0`. Drivers for production clusters run the controller part as a Deployment or StatefulSet and the node plugin as a [[deep.daemonset|DaemonSet]] on every node.'),
    text('attach',
      'Шаг подключения к узлу нужен не всем драйверам. Облачный диск сначала подключают к виртуальной машине через API облака, а сетевой файловой системе это не нужно: узел сам смонтирует её по сети. Драйвер говорит об этом полем `attachRequired` в своём CSIDriver. Если подключение нужно, контроллер подключений в [[deep.kcm|kube-controller-manager]], увидев под с таким диском на узле, создаёт объект [[deep.volume-attachment|VolumeAttachment]] «подключи этот диск к этому узлу», external-attacher вызывает ControllerPublishVolume и отмечает в объекте `attached: true`, а kubelet ждёт этой отметки, прежде чем монтировать.',
      'Not every driver needs the attach step. A cloud disk is first attached to a virtual machine through the cloud’s API, while a network filesystem does not need it: the node mounts it over the network itself. A driver says so with the field `attachRequired` of its CSIDriver. If attaching is needed, the attach/detach controller in [[deep.kcm|kube-controller-manager]], on seeing a pod with such a disk on a node, creates a [[deep.volume-attachment|VolumeAttachment]] object “attach this disk to this node”, external-attacher calls ControllerPublishVolume and marks `attached: true` in the object, and the kubelet waits for that mark before mounting.'),
    ...diagram('deep.d.csi', bi(
      'Схема собирает всех участников в одну картину: слева объекты API, посередине под контроллерной части с драйвером и вспомогательными контейнерами, справа узел с kubelet, узловым плагином и каталогами. Начните с заявки слева вверху и идите по подписанным стрелкам: каждая стрелка — один вызов или одно изменение объекта.',
      'The diagram puts all the parties into one picture: API objects on the left, the controller part’s pod with the driver and its sidecars in the middle, the node with the kubelet, the node plugin and the directories on the right. Start with the claim at the top left and follow the labelled arrows: every arrow is one call or one change of an object.',
    ), dHowto()),
    ...term('try-objects', OBJ_SETUP, OBJ_TASKS, bi(
      'В кластере установлен драйвер `hostpath.csi.k8s.io`, и заявка `data` уже привязана к диску. Сам драйвер в симуляторе изображён объектами, без настоящих вызовов CSI; вызовы вы сделаете руками на машине Linux в следующих шагах.',
      'A cluster with the driver `hostpath.csi.k8s.io` and the claim `data`, already bound to a disk. The driver is represented in the simulator by its objects, without real CSI calls; you will make the calls by hand on a Linux machine in the next steps.',
    )),
    text('by-hand',
      'Теперь станьте всеми участниками по очереди на настоящей машине Linux. Она играет узел кластера: на ней есть каталоги kubelet, а «системой хранения» служит каталог с файлами-дисками. Каждый вызов CSI вы выполните теми же средствами ядра, что и настоящий драйвер локальных дисков: устройство loop вместо подключения облачного диска, `mkfs` и `mount` для монтирования. Начнём с вызовов контроллерной части.',
      'Now become every party in turn on a real Linux machine. It plays a cluster node: it has the kubelet’s directories, and a directory of disk files serves as the “storage system”. You will perform every CSI call with the same kernel tools a real local-disk driver uses: a loop device in place of attaching a cloud disk, `mkfs` and `mount` for mounting. Start with the controller part’s calls.'),
    step('try-create', CSI_LAB, ['create', 'attach'], { intro: bi(
      `Машина урока — узел кластера. Каталоги kubelet уже созданы: общий каталог диска \`${STAGE}\` и каталог тома пода \`${PUB}\`. У настоящего kubelet в первом пути вместо \`vol-1\` стоит хеш идентификатора диска, а во втором вместо \`pod-web\` — идентификатор пода.`,
      `The lesson machine is a cluster node. The kubelet’s directories already exist: the disk’s node-wide directory \`${STAGE}\` and the pod’s volume directory \`${PUB}\`. A real kubelet has a hash of the disk’s identifier in place of \`vol-1\` in the first path, and the pod’s identifier in place of \`pod-web\` in the second.`,
    ) }),
    text('stage',
      'Дальше работает узловой плагин, и делает он это в два шага. NodeStageVolume готовит диск для всего узла: создаёт файловую систему, если диск пустой, и монтирует её в общий каталог `globalmount`. NodePublishVolume подключает этот каталог в каталог [[deep.volume|тома]] конкретного пода через [[deep.mount|bind mount]], знакомый по первому модулю. Два шага нужны потому, что один диск в режиме `ReadWriteOnce` могут использовать несколько подов одного узла: монтируется он один раз, а в каталог каждого пода попадает своим bind mount.',
      'Next the node plugin works, and it does so in two steps. NodeStageVolume prepares the disk for the whole node: it makes a filesystem if the disk is empty and mounts it at the node-wide directory `globalmount`. NodePublishVolume puts that directory into a particular pod’s [[deep.volume|volume]] directory with a [[deep.mount|bind mount]], familiar from the first module. Two steps are needed because one `ReadWriteOnce` disk may be used by several pods of one node: it is mounted once and gets into each pod’s directory with a bind mount of its own.'),
    step('try-stage', CSI_LAB, ['stage', 'publish']),
    text('container',
      'Каталог тома пода готов, и kubelet просит containerd запустить контейнер, передав в описании контейнера: «каталог тома пода подключить в `/data`». Контейнерная среда создаёт контейнеру своё [[deep.namespace|пространство имён MNT]] и делает в нём ещё один bind mount. На узле в итоге одна файловая система видна в трёх местах: в `globalmount`, в каталоге пода и в `/data` контейнера, а сам контейнер видит только последнее. Узловой плагин сам работает в поде, поэтому его монтирования должны выходить из его пространства имён на узел: для этого у его каталогов в манифесте стоит `mountPropagation: Bidirectional`, то есть [[deep.propagation|распространение монтирований]] в режиме `shared` из первого модуля.',
      'The pod’s volume directory is ready, and the kubelet asks containerd to start the container, saying in the container’s description: “mount the pod’s volume directory at `/data`”. The runtime gives the container its own [[deep.namespace|MNT namespace]] and makes one more bind mount in it. In the end one filesystem is visible on the node in three places: in `globalmount`, in the pod’s directory and at the container’s `/data`, while the container itself sees only the last one. The node plugin itself runs in a pod, so its mounts have to leave its namespace for the node: that is why its directories have `mountPropagation: Bidirectional` in the manifest, which is [[deep.propagation|mount propagation]] in `shared` mode from the first module.'),
    step('try-container', CSI_LAB, ['container']),
    text('teardown',
      'Когда под удаляют, всё разбирается в обратном порядке: kubelet вызывает NodeUnpublishVolume, а когда на узле не остаётся подов с этим диском, ещё и NodeUnstageVolume. Контроллер подключений удаляет VolumeAttachment, и external-attacher вызывает ControllerUnpublishVolume. Диск при этом цел: DeleteVolume вызывают, только когда удаляют заявку с политикой `Delete`.',
      'When the pod is deleted, everything is taken apart in reverse: the kubelet calls NodeUnpublishVolume, and once no pods with this disk are left on the node, NodeUnstageVolume too. The attach/detach controller deletes the VolumeAttachment, and external-attacher calls ControllerUnpublishVolume. The disk stays intact: DeleteVolume is called only when a claim with the `Delete` policy is deleted.'),
    step('try-teardown', CSI_LAB, ['teardown']),
    quiz('quiz-order', 'deep.q.m06-csi-order', 'deep.q.m06-who-calls'),
    ...more(text('stage-optional',
      `Этап NodeStageVolume необязателен: драйвер объявляет, поддерживает ли он его, в ответе на вызов NodeGetCapabilities. Учебный драйвер \`hostpath.csi.k8s.io\` его объявляет, но на этом этапе только проверяет, что диск подключён к узлу, а каталог диска при NodePublishVolume подключает через bind mount сразу в каталог пода: его «диски» — каталоги на узле, и форматировать им нечего. Драйверам блочных дисков, например облачных, этап нужен, потому что файловую систему на устройстве монтируют на узле один раз. Найти оба пути на своём узле можно командой \`findmnt | grep kubernetes.io/csi\`; файл диска \`${IMG}\` на учебной машине — аналог тома в системе хранения.`,
      `The NodeStageVolume step is optional: a driver declares whether it supports it in its answer to NodeGetCapabilities. The sample driver \`hostpath.csi.k8s.io\` declares it, but at this step it only checks that the disk is attached to the node, and it bind-mounts the disk’s directory straight into the pod’s directory at NodePublishVolume: its “disks” are directories on the node, with nothing to format. Block-disk drivers, the cloud ones for example, need the step, because a filesystem on a device is mounted on the node once. On your own node both paths can be found with \`findmnt | grep kubernetes.io/csi\`; the disk file \`${IMG}\` on the lab machine stands for a volume in a storage system.`,
    )),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Драйвер CSI — контроллерная часть со вспомогательными контейнерами и узловой плагин на каждом узле. CreateVolume создаёт диск, ControllerPublishVolume по объекту VolumeAttachment подключает его к узлу, NodeStageVolume монтирует в общий каталог узла, NodePublishVolume подключает в каталог тома пода, а контейнерная среда передаёт этот каталог в пространство имён MNT контейнера. Разборка идёт в обратном порядке, и диск при этом не удаляется.',
        'A CSI driver is a controller part with sidecar containers plus a node plugin on every node. CreateVolume creates a disk, ControllerPublishVolume attaches it to a node through a VolumeAttachment object, NodeStageVolume mounts it at the node-wide directory, NodePublishVolume puts it into the pod’s volume directory, and the runtime passes that directory into the container’s MNT namespace. Teardown runs in reverse, and the disk is not deleted by it.',
      ),
    },
    practice(),
  ],
};
