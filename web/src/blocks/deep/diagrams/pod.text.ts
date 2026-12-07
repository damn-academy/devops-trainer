// Words of deep.d.pod. Entries with `src` quote the lead's entities.ru.md;
// other Russian follows the lead's lesson text or is the builder's draft.
import type { Bi } from '../../../core/i18n';
import type { ItemText } from './engine/types';

const b = (ru: string, en: string): Bi => ({ ru, en });

const POD = 'Под и контейнер pause';

export const text: Record<string, ItemText> = {
  pod: {
    label: b('Под web-7f9c', 'Pod web-7f9c'),
    sub: b('одна машина, один адрес 10.244.1.15', 'one machine, one address 10.244.1.15'),
    src: POD,
    what: b('Под — это группа контейнеров, которые Kubernetes всегда запускает вместе на одной машине. Контейнеры пода делят сетевое пространство, поэтому у них один адрес, и они обращаются друг к другу через `localhost`. Ещё они делят пространства IPC и UTS. Пространства монтирования и PID у каждого контейнера свои, если в описании пода не включено `shareProcessNamespace`.', 'A pod is a group of containers that Kubernetes always starts together on one machine. The containers of a pod share the network namespace, so they have one address and reach each other at `localhost`. They also share the IPC and UTS namespaces. Mount and PID namespaces are each container’s own unless the pod spec turns on `shareProcessNamespace`.'),
    who: b('kubelet по описанию пода; через CRI он просит containerd создать песочницу пода и контейнеры.', 'kubelet, from the pod spec; over CRI it asks containerd to create the pod sandbox and the containers.'),
    see: ['kubectl get pod web-7f9c -o wide', 'crictl pods', 'crictl ps --pod <pod-id>'],
  },
  pauseC: {
    label: 'pause',
    sub: b('спит и держит пространства пода', 'sleeps and holds the pod’s namespaces'),
    src: POD,
    what: b('Общие пространства кто-то должен держать, даже когда приложения перезапускаются. Для этого контейнерная среда первым запускает в поде крошечный контейнер `pause`. Он ничего не делает, только спит и забирает зомби, а его пространства NET, IPC и UTS остаются жить, пока жив под.', 'Someone has to hold the shared namespaces even while the applications restart. So the runtime starts a tiny `pause` container in the pod first. It does nothing but sleep and reap zombies, and its NET, IPC and UTS namespaces live as long as the pod does.'),
    who: b('containerd, когда kubelet просит создать песочницу пода (RunPodSandbox).', 'containerd, when kubelet asks it to create the pod sandbox (RunPodSandbox).'),
    see: ['crictl pods', 'ps -e | grep pause', 'crictl inspectp <pod-id>'],
  },
  webC: {
    label: 'web',
    sub: b('nginx, слушает порт 8080', 'nginx, listening on port 8080'),
    what: b('Контейнер с приложением. Его процессы входят в сетевое пространство, IPC и UTS контейнера pause, а корень и нумерация процессов у него свои.', 'An application container. Its processes join the network, IPC and UTS namespaces of the pause container, while its root and process numbering are its own.'),
    who: b('containerd по команде kubelet (CreateContainer в песочнице пода), runc по config.json.', 'containerd on kubelet’s request (CreateContainer in the pod sandbox), runc from config.json.'),
    see: ['crictl ps --pod <pod-id>', 'kubectl exec web-7f9c -c web -- ps'],
  },
  sideC: {
    label: 'sidecar',
    sub: b('забирает localhost:8080', 'fetches localhost:8080'),
    what: b('Второй контейнер пода. Он обращается к веб-серверу по адресу localhost, потому что сетевое пространство у них общее.', 'The pod’s second container. It reaches the web server at localhost because they share the network namespace.'),
    who: b('containerd по команде kubelet, runc по config.json.', 'containerd on kubelet’s request, runc from config.json.'),
    see: ['kubectl logs web-7f9c -c sidecar', 'kubectl exec web-7f9c -c sidecar -- wget -qO- localhost:8080'],
  },
  net: {
    label: b('NET: общее сетевое пространство', 'NET: the shared network namespace'),
    sub: b('eth0 10.244.1.15 и lo 127.0.0.1; порты общие на весь под', 'eth0 10.244.1.15 and lo 127.0.0.1; ports are shared by the whole pod'),
    what: b('Одно сетевое пространство на весь под: один адрес, одни интерфейсы, одна таблица портов. Поэтому два контейнера пода не могут слушать один и тот же порт.', 'One network namespace for the whole pod: one address, one set of interfaces, one table of ports. That is why two containers of a pod cannot listen on the same port.'),
    who: b('Его создаёт runc для контейнера pause, а сеть в него проводит сетевой модуль CNI: пару veth, адрес и маршрут.', 'runc creates it for the pause container, and the CNI plugin wires it up: a veth pair, an address and a route.'),
    see: ['crictl inspectp <pod-id> | grep netns', 'nsenter --target <pid pause> --net ip addr'],
  },
  ipc: {
    label: b('IPC: общее', 'IPC: shared'),
    sub: b('общая память и очереди сообщений System V и POSIX', 'System V and POSIX shared memory and message queues'),
    what: b('Пространство IPC пода: контейнеры могут обмениваться данными через общую память.', 'The pod’s IPC namespace: its containers can exchange data through shared memory.'),
    who: b('runc для контейнера pause; остальные контейнеры входят в него.', 'runc, for the pause container; the other containers join it.'),
    see: ['nsenter --target <pid pause> --ipc ipcs'],
  },
  uts: {
    label: b('UTS: общее', 'UTS: shared'),
    sub: 'hostname: web-7f9c',
    what: b('Пространство UTS пода: все контейнеры называют себя одним именем, именем пода.', 'The pod’s UTS namespace: all the containers call themselves by one name, the pod name.'),
    who: b('runc для контейнера pause; имя задаёт kubelet.', 'runc, for the pause container; kubelet sets the name.'),
    see: ['kubectl exec web-7f9c -c web -- hostname'],
  },
  pauseMnt: {
    label: b('MNT: своё', 'MNT: its own'),
    sub: b('корень из образа pause', 'root from the pause image'),
    what: b('Пространство монтирования контейнера pause с корнем из его крошечного образа.', 'The mount namespace of the pause container, with a root from its tiny image.'),
    who: b('runc для каждого контейнера отдельно.', 'runc, separately for each container.'),
    see: ['nsenter --target <pid pause> --mount ls /'],
  },
  webMnt: {
    label: b('MNT: своё', 'MNT: its own'),
    sub: b('корень из образа nginx', 'root from the nginx image'),
    what: b('Пространство монтирования контейнера web: корень из слоёв образа nginx и подключённые тома.', 'The mount namespace of the web container: a root made of the nginx image layers, plus mounted volumes.'),
    who: b('runc для каждого контейнера отдельно.', 'runc, separately for each container.'),
    see: ['kubectl exec web-7f9c -c web -- cat /proc/self/mountinfo'],
  },
  sideMnt: {
    label: b('MNT: своё', 'MNT: its own'),
    sub: b('корень из образа sidecar', 'root from the sidecar image'),
    what: b('Пространство монтирования контейнера sidecar: свой корень и тот же том, что у web.', 'The mount namespace of the sidecar container: its own root and the same volume as web.'),
    who: b('runc для каждого контейнера отдельно.', 'runc, separately for each container.'),
    see: ['kubectl exec web-7f9c -c sidecar -- cat /proc/self/mountinfo'],
  },
  vol: {
    label: b('Том emptyDir', 'emptyDir volume'),
    sub: b('каталог узла, существует столько же, сколько под', 'a node directory that lives as long as the pod'),
    src: 'Том',
    what: b('Том — это каталог, подключённый в контейнер мимо overlayfs, обычно через bind mount. Он не входит в верхний слой, поэтому переживает пересоздание контейнера. В Kubernetes томом может быть каталог узла, сетевой диск или временный каталог `emptyDir`, который существует столько же, сколько под.', 'A volume is a directory attached to the container past overlayfs, usually with a bind mount. It is not part of the upper layer, so it survives the container being recreated. In Kubernetes a volume can be a node directory, a network disk or a temporary `emptyDir` directory that lives as long as the pod.'),
    who: b('kubelet создаёт каталог в /var/lib/kubelet/pods/<uid>/volumes, а runc подключает его в контейнеры по разделу mounts.', 'kubelet creates the directory under /var/lib/kubelet/pods/<uid>/volumes, and runc mounts it into the containers from the mounts section.'),
    see: ['ls /var/lib/kubelet/pods/<uid>/volumes/kubernetes.io~empty-dir/', 'kubectl get pod web-7f9c -o jsonpath={.spec.volumes}'],
  },
  pausePid: {
    label: b('PID: своё', 'PID: its own'),
    sub: b('pause = PID 1', 'pause = PID 1'),
    what: b('У каждого контейнера пода своё пространство PID, и в каждом свой процесс номер 1.', 'Each container of the pod has its own PID namespace, with its own process 1.'),
    who: b('runc для каждого контейнера отдельно.', 'runc, separately for each container.'),
    see: ['kubectl exec web-7f9c -c web -- ps'],
  },
  webPid: { label: b('PID: своё', 'PID: its own'), sub: b('nginx = PID 1', 'nginx = PID 1'), cardOf: 'pausePid' },
  sidePid: { label: b('PID: своё', 'PID: its own'), sub: b('sh = PID 1', 'sh = PID 1'), cardOf: 'pausePid' },
  sharedPid: {
    label: b('PID: общее (shareProcessNamespace: true)', 'PID: shared (shareProcessNamespace: true)'),
    sub: b('PID 1 — pause, он забирает зомби; процессы контейнеров видят друг друга', 'PID 1 is pause, which reaps zombies; the containers see each other’s processes'),
    what: b('С настройкой shareProcessNamespace все контейнеры пода состоят в одном пространстве PID контейнера pause. Процессы видят и могут сигналить друг другу, а pause становится процессом номер 1 и забирает зомби.', 'With shareProcessNamespace all the pod’s containers live in the PID namespace of the pause container. Processes see and can signal each other, and pause becomes process 1 and reaps zombies.'),
    who: b('kubelet по полю shareProcessNamespace в описании пода.', 'kubelet, from the shareProcessNamespace field of the pod spec.'),
    see: ['kubectl get pod web-7f9c -o jsonpath={.spec.shareProcessNamespace}', 'kubectl exec web-7f9c -c sidecar -- ps'],
  },
  eHold: {
    label: b('создаёт и держит NET, IPC, UTS', 'creates and holds NET, IPC, UTS'),
    what: b('Пространства NET, IPC и UTS пода принадлежат контейнеру pause и существуют, пока он работает, даже если контейнеры приложений перезапускаются.', 'The pod’s NET, IPC and UTS namespaces belong to the pause container and live while it lives, even when the application containers restart.'),
    who: b('runc при запуске pause.', 'runc, when pause starts.'),
    see: ['lsns -p <pid pause>'],
  },
  eJoinWeb: {
    label: b('входит (setns)', 'joins (setns)'),
    src: 'Ссылки на пространства имён: nsproxy и /proc/PID/ns',
    what: b('Открыв такой файл, можно войти в пространство: так работает `nsenter`, и так же kubelet и containerd подключают новый контейнер к сети уже запущенного пода.', 'Opening such a file lets a process enter the namespace: this is how `nsenter` works, and how kubelet and containerd attach a new container to the network of a pod that is already running.'),
    who: b('runc по путям /proc/<pid pause>/ns/* в linux.namespaces из config.json.', 'runc, from the /proc/<pid pause>/ns/* paths in linux.namespaces of config.json.'),
    see: ['crictl inspect <container-id> | grep -A3 namespaces'],
  },
  eJoinSide: { label: b('входит (setns)', 'joins (setns)'), cardOf: 'eJoinWeb' },
  eLocal: {
    label: 'localhost:8080',
    what: b('Контейнеры пода видят друг друга по адресу localhost, потому что у них одно сетевое пространство имён.', 'The pod’s containers see each other at localhost because they share one network namespace.'),
    who: b('Сетевой стек ядра в пространстве пода; маршрута наружу этот трафик не проходит.', 'The kernel network stack in the pod’s namespace; this traffic never leaves through a route.'),
    see: ['kubectl exec web-7f9c -c sidecar -- wget -qO- localhost:8080'],
  },
  eVolWeb: {
    label: b('монтирует /data', 'mounts /data'),
    what: b('Том подключён в дерево монтирования контейнера поверх корня, поэтому записанное в него не попадает в верхний слой overlayfs.', 'The volume is mounted into the container’s tree on top of the root, so what is written there does not land in the overlayfs upper layer.'),
    who: b('runc по разделу mounts из config.json.', 'runc, from the mounts section of config.json.'),
    see: ['kubectl exec web-7f9c -c web -- findmnt /data'],
  },
  eVolSide: { label: b('монтирует /data', 'mounts /data'), cardOf: 'eVolWeb' },
};

// Invented numbers: the card says they are example values.
for (const id of ['pod', 'net']) text[id] = { ...text[id], example: true };
