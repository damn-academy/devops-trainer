// deep.d.pod-config — where a container's settings and shared files come
// from: ConfigMap and Secret in the API, the kubelet that lays them out in
// the pod's directory on the node, and two containers with their mounts.
// The layer "the ConfigMap changed" shows that the file follows and the
// environment variable does not.

import type { Bi } from '../../../../core/i18n';
import type { DiagramSpec, Item, ItemText } from '../../diagrams/engine/types';

const b = (ru: string, en: string): Bi => ({ ru, en });

const items: Item[] = [
  { id: 'api', kind: 'group', x: 10, y: 10, w: 1180, h: 120, tone: 'k8s' },
  { id: 'cm', x: 40, y: 50, w: 420, h: 64, tone: 'k8s', notLayer: 'changed' },
  { id: 'cm2', x: 40, y: 50, w: 420, h: 64, tone: 'warn', layer: 'changed' },
  { id: 'sec', x: 700, y: 50, w: 460, h: 64, tone: 'sec' },
  { id: 'kubelet', x: 420, y: 160, w: 360, h: 56, tone: 'process' },
  // The volumes frame leaves a lane on the left for the environment variable's dashed line.
  { id: 'dir', kind: 'group', x: 50, y: 240, w: 1140, h: 150, tone: 'store' },
  { id: 'vcm', kind: 'chip', x: 70, y: 285, w: 340, h: 90, tone: 'store', mono: true },
  { id: 'vsec', kind: 'chip', x: 440, y: 285, w: 320, h: 90, tone: 'sec', mono: true },
  // emptyDir sits above the gap between the two containers, so both mount lines go down.
  { id: 'vempty', kind: 'chip', x: 790, y: 285, w: 300, h: 90, tone: 'store', mono: true },
  { id: 'web', kind: 'group', x: 40, y: 420, w: 790, h: 230, tone: 'process' },
  { id: 'mEtc', kind: 'chip', x: 100, y: 465, w: 280, h: 50, tone: 'store', mono: true },
  { id: 'mRun', kind: 'chip', x: 470, y: 465, w: 260, h: 50, tone: 'sec', mono: true },
  { id: 'env', x: 60, y: 560, w: 330, h: 70, tone: 'user', notLayer: 'changed' },
  { id: 'env2', x: 60, y: 560, w: 330, h: 70, tone: 'user', layer: 'changed' },
  { id: 'mData', kind: 'chip', x: 540, y: 570, w: 260, h: 50, tone: 'store', mono: true },
  { id: 'ship', kind: 'group', x: 870, y: 420, w: 320, h: 230, tone: 'process' },
  { id: 'sData', kind: 'chip', x: 900, y: 570, w: 270, h: 50, tone: 'store', mono: true },
  { id: 'eRead', kind: 'edge', from: 'cm', to: 'kubelet', fromAt: [250, 114], toAt: [500, 160] },
  { id: 'eReadSec', kind: 'edge', from: 'sec', to: 'kubelet', fromAt: [930, 114], toAt: [700, 160] },
  { id: 'eLay', kind: 'edge', from: 'kubelet', to: 'dir', fromAt: [600, 216], toAt: [600, 240] },
  { id: 'eEnv', kind: 'edge', from: 'kubelet', to: 'env', fromAt: [420, 188], via: [[25, 188], [25, 595]], toAt: [60, 595], labelAt: [250, 188], dashed: true },
  { id: 'eMEtc', kind: 'edge', from: 'vcm', to: 'mEtc', fromAt: [240, 375], toAt: [240, 465], labelAt: [240, 405] },
  { id: 'eMRun', kind: 'edge', from: 'vsec', to: 'mRun', fromAt: [600, 375], toAt: [600, 465], labelAt: [600, 405] },
  { id: 'eMData', kind: 'edge', from: 'vempty', to: 'mData', fromAt: [820, 375], toAt: [760, 570], labelAt: [810, 405] },
  { id: 'eSData', kind: 'edge', from: 'vempty', to: 'sData', fromAt: [1060, 375], toAt: [1060, 570], labelAt: [1060, 405] },
];

const text: Record<string, ItemText> = {
  api: { label: b('API-сервер', 'API server'), what: b('Объекты ConfigMap и Secret хранятся в API, отдельно от образа контейнера.', 'ConfigMap and Secret objects are kept in the API, apart from the container image.'), who: b('Их создаёт человек или программа выкладки командой kubectl apply или kubectl create.', 'A person or a deployment tool creates them with kubectl apply or kubectl create.'), see: ['kubectl get configmap,secret'] },
  cm: { label: 'ConfigMap web-config', sub: 'LOG_LEVEL=debug · app.conf', src: 'ConfigMap', what: b('Набор пар «ключ — значение» с настройками приложения. Значение может быть строкой или содержимым файла.', 'Key–value pairs with the application’s settings. A value can be a string or the contents of a file.'), who: b('kubectl create configmap web-config --from-literal=LOG_LEVEL=debug --from-file=app.conf', 'kubectl create configmap web-config --from-literal=LOG_LEVEL=debug --from-file=app.conf'), see: ['kubectl get configmap web-config -o yaml'] },
  cm2: { label: 'ConfigMap web-config', sub: b('LOG_LEVEL=info (изменили)', 'LOG_LEVEL=info (changed)'), cardOf: 'cm' },
  sec: { label: 'Secret web-secret', sub: 'password: aHVudGVyMg== (base64)', src: 'Secret', what: b('Объект для паролей и ключей. Значения закодированы base64, но не зашифрованы: base64 -d возвращает исходный текст.', 'An object for passwords and keys. The values are base64-encoded, not encrypted: base64 -d gives the original text back.'), who: b('kubectl create secret generic web-secret --from-literal=password=hunter2', 'kubectl create secret generic web-secret --from-literal=password=hunter2'), see: ["kubectl get secret web-secret -o jsonpath='{.data.password}' | base64 -d"] },
  kubelet: { label: 'kubelet', sub: b('читает объекты и раскладывает их по каталогам пода', 'reads the objects and lays them out in the pod’s directories'), what: b('Kubelet читает из API объекты, на которые ссылается под, кладёт их файлы в каталог пода на узле и записывает переменные в описание контейнера для containerd.', 'The kubelet reads the objects the pod refers to from the API, puts their files into the pod’s directory on the node and writes the variables into the container description for containerd.'), who: b('Служба узла.', 'A node service.'), see: ['tail /var/log/kubelet.log'] },
  dir: { label: '/var/lib/kubelet/pods/<uid>/volumes/', what: b('Каталог пода на узле. В нём по подкаталогу на каждый том пода.', 'The pod’s directory on the node. It holds one subdirectory per pod volume.'), who: b('Kubelet, когда запускает под; удаляет вместе с подом.', 'The kubelet, when it starts the pod; it deletes it with the pod.'), see: ['ls /var/lib/kubelet/pods/*/volumes/'] },
  vcm: { label: 'kubernetes.io~configmap/config/', sub: '..data -> ..2026_12_03_10_15_02\napp.conf -> ..data/app.conf', what: b('Файлы тома ConfigMap. Каждый ключ — ссылка через ..data на скрытый каталог текущей версии. Чтобы обновить содержимое, kubelet кладёт новую версию рядом и одним вызовом подменяет ссылку ..data, поэтому приложение никогда не читает половину старого файла.', 'The files of the ConfigMap volume. Each key is a link through ..data to the hidden directory of the current version. To update the contents, the kubelet puts the new version next to it and swaps the ..data link in one call, so the application never reads half an old file.'), who: b('Kubelet; обновляет примерно раз в минуту.', 'The kubelet; it refreshes about once a minute.'), see: ['ls -la /etc/web'] },
  vsec: { label: 'kubernetes.io~secret/creds/', sub: b('tmpfs: в памяти узла', 'tmpfs: in the node’s memory'), what: b('Файлы тома Secret. Kubelet монтирует сюда tmpfs, поэтому пароль не попадает на диск узла и исчезает вместе с подом.', 'The files of the Secret volume. The kubelet mounts a tmpfs here, so the password never lands on the node’s disk and goes away with the pod.'), who: b('Kubelet.', 'The kubelet.'), see: ['findmnt | grep secret'] },
  vempty: { label: 'kubernetes.io~empty-dir/shared/', sub: b('диск узла, пустой при запуске пода', 'the node’s disk, empty when the pod starts'), src: 'emptyDir', what: b('Том emptyDir: пустой каталог, который kubelet создаёт при запуске пода и удаляет вместе с подом. Перезапуск контейнера его не трогает.', 'The emptyDir volume: an empty directory the kubelet creates when the pod starts and deletes with the pod. A container restart leaves it alone.'), who: b('Kubelet.', 'The kubelet.'), see: ['ls /var/lib/kubelet/pods/*/volumes/kubernetes.io~empty-dir/'] },
  web: { label: b('Контейнер web', 'Container web'), what: b('Контейнер с приложением, которое получает настройки переменной окружения и файлами, а журнал пишет в общий том.', 'The application. It gets its settings as an environment variable and as files, and writes its log to the shared volume.'), who: b('Containerd по описанию, которое собрал kubelet.', 'containerd, from the description the kubelet put together.'), see: ['kubectl exec web -c web -- env', 'kubectl exec web -c web -- findmnt'] },
  env: { label: 'env: LOG_LEVEL=debug', sub: b('записано при создании контейнера', 'written when the container was created'), what: b('Переменная окружения из ConfigMap. Kubelet записал её в описание контейнера при создании, и процесс получил её один раз при запуске.', 'An environment variable from the ConfigMap. The kubelet wrote it into the container description at creation, and the process got it once at start.'), who: b('Kubelet по полю env[].valueFrom.configMapKeyRef.', 'The kubelet, from env[].valueFrom.configMapKeyRef.'), see: ['kubectl exec web -- printenv LOG_LEVEL'] },
  env2: { label: 'env: LOG_LEVEL=debug', sub: b('осталось старым до перезапуска', 'stays old until a restart'), cardOf: 'env' },
  mEtc: { label: '/etc/web ← configmap', what: b('Каталог тома ConfigMap, смонтированный в контейнер. Файлы в нём обновляются на месте.', 'The ConfigMap volume directory mounted into the container. The files in it are updated in place.'), who: b('Crun по разделу mounts, который собрал kubelet.', 'crun, from the mounts section the kubelet put together.'), see: ['kubectl exec web -- cat /etc/web/LOG_LEVEL'] },
  mRun: { label: '/run/creds ← secret', what: b('Каталог тома Secret, смонтированный в контейнер.', 'The Secret volume directory mounted into the container.'), who: b('Crun по разделу mounts.', 'crun, from the mounts section.'), see: ['kubectl exec web -- ls /run/creds'] },
  mData: { label: '/data ← emptyDir', what: b('Общий том, смонтированный в контейнер web. Сюда приложение пишет журнал.', 'The shared volume mounted into the web container. The application writes its log here.'), who: b('Crun по разделу mounts.', 'crun, from the mounts section.'), see: ['kubectl exec web -c web -- ls /data'] },
  ship: { label: b('Контейнер shipper', 'Container shipper'), what: b('Второй контейнер пода. Он видит тот же каталог /data и отправляет журнал дальше.', 'The pod’s second container. It sees the same /data directory and ships the log on.'), who: b('Containerd.', 'containerd.'), see: ['kubectl logs web -c shipper'] },
  sData: { label: '/data ← emptyDir', cardOf: 'mData' },
  eRead: { label: b('читает', 'reads'), what: b('Kubelet читает ConfigMap из API при запуске пода и потом время от времени.', 'The kubelet reads the ConfigMap from the API when the pod starts and from time to time afterwards.'), who: b('Kubelet.', 'The kubelet.'), see: ['kubectl get configmap web-config'] },
  eReadSec: { label: b('читает', 'reads'), cardOf: 'eRead' },
  eLay: { label: b('раскладывает файлы', 'lays out files'), what: b('Kubelet создаёт подкаталоги томов и кладёт в них файлы.', 'The kubelet creates the volume subdirectories and puts the files in.'), who: b('Kubelet.', 'The kubelet.'), see: ['ls -la /var/lib/kubelet/pods/*/volumes/*/*'] },
  eEnv: { label: b('переменная окружения', 'environment variable'), what: b('Переменные окружения попадают в config.json контейнера при его создании и больше не меняются.', 'Environment variables go into the container’s config.json when it is created and never change afterwards.'), who: b('Kubelet через CRI CreateContainer.', 'The kubelet, through CRI CreateContainer.'), see: ['crictl inspect <id> | grep -A3 env'] },
  eMEtc: { label: b('монтируется', 'mounted'), cardOf: 'mEtc' },
  eMRun: { label: b('монтируется', 'mounted'), cardOf: 'mRun' },
  eMData: { label: b('монтируется', 'mounted'), cardOf: 'mData' },
  eSData: { label: b('монтируется', 'mounted'), cardOf: 'mData' },
};
for (const id of ['vcm', 'sec']) text[id] = { ...text[id], example: true };

export const spec: DiagramSpec = {
  id: 'deep.d.pod-config',
  title: b('Откуда в контейнере настройки и общие файлы', 'Where a container’s settings and shared files come from'),
  summary: b(
    'Читайте сверху вниз. Наверху объекты в API: ConfigMap с настройками и Secret с паролем. Посередине kubelet, который их читает и раскладывает по каталогам пода на узле. Внизу два контейнера пода и то, что в них смонтировано. Переключатель «Изменили ConfigMap» показывает, что файл следует за объектом, а переменная окружения остаётся прежней.',
    'Read from top to bottom. At the top are the objects in the API: a ConfigMap with settings and a Secret with a password. In the middle is the kubelet, which reads them and lays them out in the pod’s directories on the node. At the bottom are the pod’s two containers and what is mounted into them. The “ConfigMap changed” switch shows that the file follows the object while the environment variable stays the same.'),
  width: 1200,
  height: 660,
  layers: [{ id: 'changed', label: b('Изменили ConfigMap', 'ConfigMap changed') }],
  items,
  text,
  concepts: ['deep.configmap', 'deep.secret', 'deep.emptydir'],
};
