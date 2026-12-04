// deep.d.debug — an ephemeral container in a running pod: the request path
// from kubectl debug to the kubelet, the sandbox it joins, and with the layer
// --target the PID namespace of the application it shares.

import type { Bi } from '../../../../core/i18n';
import type { DiagramSpec, Item, ItemText } from '../../diagrams/engine/types';

const b = (ru: string, en: string): Bi => ({ ru, en });

const items: Item[] = [
  { id: 'kubectl', x: 10, y: 30, w: 250, h: 60, tone: 'user', mono: true },
  { id: 'api', x: 10, y: 150, w: 250, h: 60, tone: 'k8s' },
  { id: 'kubelet', x: 10, y: 270, w: 250, h: 60, tone: 'process' },
  { id: 'pod', kind: 'group', x: 300, y: 10, w: 890, h: 640, tone: 'k8s' },
  { id: 'sandbox', x: 330, y: 60, w: 830, h: 70, tone: 'ns' },
  { id: 'web', kind: 'group', x: 330, y: 170, w: 390, h: 280, tone: 'process' },
  // The PID cards are on top and narrower, so the "shared PID namespace" arrow between them
  // has room for its label and does not cross the "sees web's root" line below.
  { id: 'webPid', x: 350, y: 215, w: 300, h: 50, tone: 'ns' },
  { id: 'webBin', kind: 'chip', x: 350, y: 285, w: 350, h: 50, tone: 'store', mono: true },
  { id: 'dbg', kind: 'group', x: 760, y: 170, w: 400, h: 280, tone: 'process', dashed: true },
  { id: 'dbgPid', x: 830, y: 215, w: 310, h: 50, tone: 'ns', notLayer: 'target' },
  { id: 'sharedPid', x: 830, y: 215, w: 310, h: 50, tone: 'ns', layer: 'target' },
  { id: 'dbgBin', kind: 'chip', x: 780, y: 285, w: 360, h: 50, tone: 'store', mono: true },
  { id: 'procRoot', kind: 'chip', x: 780, y: 360, w: 360, h: 70, tone: 'kernel', mono: true, layer: 'target' },
  { id: 'lacks', kind: 'note', x: 330, y: 530, w: 830, h: 100 },
  { id: 'eReq', kind: 'edge', from: 'kubectl', to: 'api' },
  { id: 'eWatch', kind: 'edge', from: 'api', to: 'kubelet' },
  { id: 'eStart', kind: 'edge', from: 'kubelet', to: 'dbg', fromAt: [260, 300], via: [[280, 300], [280, 490], [960, 490]], toAt: [960, 450], labelAt: [560, 490] },
  { id: 'eJoinWeb', kind: 'edge', from: 'web', to: 'sandbox', fromAt: [525, 170], toAt: [525, 130] },
  { id: 'eJoinDbg', kind: 'edge', from: 'dbg', to: 'sandbox', fromAt: [960, 170], toAt: [960, 130] },
  { id: 'eSharePid', kind: 'edge', from: 'sharedPid', to: 'webPid', layer: 'target', fromAt: [830, 240], toAt: [650, 240], arrow: 'both' },
  { id: 'eRoot', kind: 'edge', from: 'procRoot', to: 'webBin', layer: 'target', via: [[740, 395], [740, 310]], toAt: [700, 310] },
];

const text: Record<string, ItemText> = {
  kubectl: { label: 'kubectl debug -it web --image=busybox:1.37', what: b('Команда, которая добавляет в работающий под ephemeral-контейнер и подключает к нему терминал.', 'The command that adds an ephemeral container to a running pod and attaches a terminal to it.'), who: b('Человек, который отлаживает под.', 'The person debugging the pod.'), see: ['kubectl debug --help'] },
  api: { label: b('API-сервер: подресурс ephemeralcontainers', 'API server: the ephemeralcontainers subresource'), what: b('Описание пода менять нельзя, поэтому ephemeral-контейнер добавляют отдельным запросом к подресурсу ephemeralcontainers. Описание попадает в spec.ephemeralContainers.', 'A pod spec cannot be changed, so an ephemeral container is added by a separate request to the ephemeralcontainers subresource. Its spec lands in spec.ephemeralContainers.'), who: b('kubectl debug отправляет запрос.', 'kubectl debug sends the request.'), see: ["kubectl get pod web -o jsonpath='{.spec.ephemeralContainers}'"] },
  kubelet: { label: 'kubelet', sub: b('видит новый контейнер в описании', 'sees the new container in the spec'), what: b('Kubelet замечает новый ephemeral-контейнер и запускает его вызовами CRI в уже существующей песочнице пода.', 'The kubelet notices the new ephemeral container and starts it with CRI calls in the pod’s existing sandbox.'), who: b('Служба узла.', 'A node service.'), see: ['crictl ps --pod <pod-id>'] },
  pod: { label: b('Под web, работает без перезапуска', 'Pod web, running without a restart'), what: b('Под с приложением. Добавление ephemeral-контейнера его не перезапускает, поэтому состояние, которое нужно увидеть, сохраняется.', 'The pod with the application. Adding an ephemeral container does not restart it, so the state you want to see is kept.'), who: b('Kubelet.', 'The kubelet.'), see: ['kubectl get pod web'] },
  sandbox: { label: b('Песочница: pause, сеть, IPC, UTS', 'Sandbox: pause, network, IPC, UTS'), src: 'Песочница пода', what: b('Общие пространства имён пода, которые держит контейнер pause. Ephemeral-контейнер входит в них, как любой контейнер пода, поэтому видит тот же адрес и те же порты.', 'The pod’s shared namespaces, held by the pause container. The ephemeral container joins them like any container of the pod, so it sees the same address and the same ports.'), who: b('Containerd по вызову RunPodSandbox.', 'containerd, on the RunPodSandbox call.'), see: ['crictl inspectp <pod-id>'] },
  web: { label: b('Контейнер web', 'Container web'), what: b('Приложение из образа без оболочки: kubectl exec web -- sh отвечает, что sh не найден.', 'The application from an image without a shell: kubectl exec web -- sh answers that sh is not found.'), who: b('Containerd.', 'containerd.'), see: ['kubectl exec web -- sh'] },
  webBin: { label: b('корень: только /server', 'root: only /server'), what: b('Корень контейнера web: в образе один исполняемый файл и больше ничего.', 'The root of the web container: the image holds one executable and nothing else.'), who: b('Containerd из слоёв образа.', 'containerd, from the image layers.'), see: ['crictl inspect <id>'] },
  webPid: { label: b('PID: своё, /server = PID 1', 'PID: its own, /server = PID 1'), what: b('Пространство PID контейнера web.', 'The PID namespace of the web container.'), who: b('Crun.', 'crun.'), see: ['crictl inspect <id> | grep pid'] },
  dbg: { label: b('Ephemeral-контейнер debugger', 'Ephemeral container debugger'), src: 'Ephemeral-контейнер', what: b('Временный отладочный контейнер со своим образом и инструментами. Он запускается в песочнице пода и исчезает вместе с подом.', 'A temporary debugging container with its own image and tools. It runs in the pod’s sandbox and goes away with the pod.'), who: b('Kubelet по описанию из spec.ephemeralContainers.', 'The kubelet, from spec.ephemeralContainers.'), see: ['kubectl describe pod web'] },
  dbgBin: { label: b('корень: busybox — sh, ps, cat, wget', 'root: busybox — sh, ps, cat, wget'), what: b('Свой корень ephemeral-контейнера из образа busybox с инструментами.', 'The ephemeral container’s own root from the busybox image with its tools.'), who: b('Containerd.', 'containerd.'), see: ['kubectl debug -it web --image=busybox:1.37 -- ls /bin'] },
  dbgPid: { label: b('PID: своё, sh = PID 1', 'PID: its own, sh = PID 1'), what: b('Без флага --target у ephemeral-контейнера своё пространство PID, и процессов приложения он не видит.', 'Without --target the ephemeral container has its own PID namespace and does not see the application’s processes.'), who: b('Crun.', 'crun.'), see: ['ps'] },
  sharedPid: { label: b('PID как у web: sh = PID 7', 'PID of web: sh = PID 7'), example: true, what: b('С флагом --target=web ephemeral-контейнер входит в пространство PID контейнера web: ps показывает процессы приложения.', 'With --target=web the ephemeral container joins the PID namespace of the web container: ps shows the application’s processes.'), who: b('Kubelet просит контейнерную среду войти в пространство PID указанного контейнера, как это делает nsenter.', 'The kubelet asks the container runtime to join the PID namespace of the named container, as nsenter does.'), see: ['ps', 'cat /proc/1/cmdline'] },
  procRoot: { label: '/proc/1/root  /proc/1/environ', what: b('Через /proc/1/root виден корень контейнера web, через /proc/1/environ — его переменные окружения, а через /proc/1/fd — открытые файлы.', 'Through /proc/1/root you see the web container’s root, through /proc/1/environ its environment variables, and through /proc/1/fd its open files.'), who: b('Ядро показывает это для каждого процесса в /proc.', 'The kernel shows this for every process in /proc.'), see: ["tr '\\0' '\\n' < /proc/1/environ", 'ls -l /proc/1/fd'] },
  lacks: { label: b('У ephemeral-контейнера нет портов, проверок и ресурсов; его нельзя перезапустить или удалить отдельно от пода', 'An ephemeral container has no ports, probes or resources; it cannot be restarted or deleted apart from the pod'), what: b('Ephemeral-контейнер служит только для отладки, поэтому Kubernetes не даёт задать ему то, что нужно рабочим контейнерам.', 'An ephemeral container is only for debugging, so Kubernetes does not let you give it what working containers need.'), who: b('Проверку делает API-сервер.', 'The API server enforces this.'), see: ['kubectl explain pod.spec.ephemeralContainers'] },
  eReq: { label: b('добавляет контейнер', 'adds a container'), cardOf: 'api' },
  eWatch: { label: b('новое описание', 'new spec'), cardOf: 'kubelet' },
  eStart: { label: 'CreateContainer, StartContainer', what: b('Kubelet создаёт и запускает контейнер в существующей песочнице; новой песочницы не появляется.', 'The kubelet creates and starts the container in the existing sandbox; no new sandbox appears.'), who: b('Kubelet через CRI.', 'The kubelet, through CRI.'), see: ['crictl ps --pod <pod-id>'] },
  eJoinWeb: { label: b('входит', 'joins'), cardOf: 'sandbox' },
  eJoinDbg: { label: b('входит', 'joins'), cardOf: 'sandbox' },
  eSharePid: { label: b('общее пространство PID', 'shared PID namespace'), cardOf: 'sharedPid' },
  eRoot: { label: b('видит корень web', 'sees web’s root'), cardOf: 'procRoot' },
};

export const spec: DiagramSpec = {
  id: 'deep.d.debug',
  title: b('Ephemeral-контейнер в работающем поде', 'An ephemeral container in a running pod'),
  summary: b(
    'Слева путь команды kubectl debug: API-сервер, затем kubelet. Справа под: наверху песочница с общей сетью, ниже контейнер приложения web из образа без оболочки и пунктиром ephemeral-контейнер debugger со своими инструментами. Переключатель --target=web показывает, как отладочный контейнер входит в пространство PID приложения и видит его файлы через /proc.',
    'On the left is the path of kubectl debug: the API server, then the kubelet. On the right is the pod: at the top the sandbox with the shared network, below it the application container web from an image without a shell and, dashed, the ephemeral container debugger with its own tools. The --target=web switch shows how the debugging container joins the application’s PID namespace and sees its files through /proc.'),
  width: 1200,
  height: 660,
  layers: [{ id: 'target', label: b('--target=web', '--target=web') }],
  items,
  text,
  concepts: ['deep.ephemeral'],
};
