// Module 6, lesson 6 «Снимки томов и групповые снимки». The core idea first: a
// snapshot is a photograph of a disk at one moment, and a group snapshot is
// one photograph of the whole table instead of several taken at different
// moments. The objects repeat the claim/disk pair of lesson 2. Then the steps
// in the simulator: a snapshot, a restore into a new claim, a group snapshot.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson, QuizItem } from '../../../core/types';
import { mcq, options, quiz } from '../shared';
import { bound, cluster, file, model, obj, onReal, practice, pvc, ready, sawOut, term, text, type StepTask } from './shared';
import { V, srcs } from './sources';
import VS_CLASS_CRD from './crd/snapshot.storage.k8s.io_volumesnapshotclasses.yaml?raw';
import VS_CONTENT_CRD from './crd/snapshot.storage.k8s.io_volumesnapshotcontents.yaml?raw';
import VS_CRD from './crd/snapshot.storage.k8s.io_volumesnapshots.yaml?raw';

export const SNAP_CLASS = `apiVersion: snapshot.storage.k8s.io/v1
kind: VolumeSnapshotClass
metadata:
  name: csi-hostpath-snapclass
driver: hostpath.csi.k8s.io
deletionPolicy: Delete
`;

export const GROUP_CLASS = `apiVersion: groupsnapshot.storage.k8s.io/v1
kind: VolumeGroupSnapshotClass
metadata:
  name: csi-hostpath-groupsnapclass
driver: hostpath.csi.k8s.io
deletionPolicy: Delete
`;

export const pvcYaml = (name: string, labels = '', extra = '') => `apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: ${name}${labels ? `\n  labels:\n    ${labels}` : ''}
spec:
  accessModes: [ReadWriteOnce]
  resources:
    requests:
      storage: 1Gi${extra}
`;

export const podYaml = (name: string, claims: Record<string, string>) => `apiVersion: v1
kind: Pod
metadata:
  name: ${name}
spec:
  containers:
  - name: ${name}
    image: busybox:1.37
    command: ["sleep", "3600"]
    volumeMounts:
${Object.keys(claims).map((m) => `    - name: ${m.replace(/\W/g, '')}\n      mountPath: ${m}`).join('\n')}
  volumes:
${Object.entries(claims).map(([m, c]) => `  - name: ${m.replace(/\W/g, '')}\n    persistentVolumeClaim:\n      claimName: ${c}`).join('\n')}
`;

const SNAPSHOT = `apiVersion: snapshot.storage.k8s.io/v1
kind: VolumeSnapshot
metadata:
  name: data-snap
spec:
  volumeSnapshotClassName: csi-hostpath-snapclass
  source:
    persistentVolumeClaimName: data
`;

const RESTORED = pvcYaml('data-restored', '', `
  dataSource:
    apiGroup: snapshot.storage.k8s.io
    kind: VolumeSnapshot
    name: data-snap`);

const GROUP = `apiVersion: groupsnapshot.storage.k8s.io/v1
kind: VolumeGroupSnapshot
metadata:
  name: pg-group
spec:
  volumeGroupSnapshotClassName: csi-hostpath-groupsnapclass
  source:
    selector:
      matchLabels:
        app: pg
`;

const SNAP_SETUP = cluster(
  { addons: ['csi-hostpath', 'snapshot-controller'], manifests: [SNAP_CLASS, pvcYaml('data'), podYaml('writer', { '/data': 'data' })], kubectl: ['kubectl exec writer -- sh -c "echo order-1 > /data/orders.txt"'] },
  [file('snapshot.yaml', SNAPSHOT), file('restored.yaml', RESTORED), file('reader.yaml', podYaml('reader', { '/data': 'data-restored' }))],
);

const GROUP_SETUP = cluster(
  { addons: ['csi-hostpath', 'snapshot-controller'], manifests: [SNAP_CLASS, GROUP_CLASS, pvcYaml('pg-data', 'app: pg'), pvcYaml('pg-wal', 'app: pg'), podYaml('pg', { '/data': 'pg-data', '/wal': 'pg-wal' })] },
  [file('group.yaml', GROUP)],
);

const vs = (f: Facts, name: string) => obj(f, 'VolumeSnapshot', name);
/**
 * The restored file was read: after the last output that shows `order-2`
 * (the file of `writer`, which keeps both orders from then on) some output is
 * exactly `order-1`, the file of the restored claim.
 */
const readerRead = (f: Facts) => {
  const outs = ((f.term?.main ?? []) as { out?: string }[]).map((r) => r.out ?? '');
  const at = outs.map((o) => /order-2/.test(o)).lastIndexOf(true);
  return at >= 0 && outs.slice(at + 1).some((o) => o.trim() === 'order-1');
};

/**
 * The three snapshot CRDs of external-snapshotter v8.7.0 as upstream ships
 * them (client/config/crd), with their CEL rules, and no snapshot
 * controller: the object is checked by the API server and then just exists.
 */
export const SNAPSHOT_CRDS = [VS_CLASS_CRD, VS_CONTENT_CRD, VS_CRD];

const BAD_SNAPSHOT = `apiVersion: snapshot.storage.k8s.io/v1
kind: VolumeSnapshot
metadata:
  name: orders-snap
spec:
  source:
    persistentVolumeClaimName: orders
    volumeSnapshotContentName: orders-snap-content
`;

const CRD_SETUP = cluster(
  { namespace: 'shop', trainingDeployer: false, manifests: ['apiVersion: v1\nkind: Namespace\nmetadata:\n  name: shop\n', ...SNAPSHOT_CRDS] },
  [file('snapshot.yaml', BAD_SNAPSHOT)],
);

const ordersSnap = (f: Facts) => obj(f, 'VolumeSnapshot', 'orders-snap', 'shop');

export const CRD_TASKS: StepTask[] = [
  {
    id: 'explain',
    prompt: bi(
      'Посмотрите, из каких полей состоит `spec` снимка, командой `kubectl explain volumesnapshot.spec`. Какое поле обязательное?',
      'See which fields a snapshot’s `spec` consists of with `kubectl explain volumesnapshot.spec`. Which field is required?',
    ),
    check: { when: (f) => sawOut(f, /KIND:\s+VolumeSnapshot\b/) && sawOut(f, /source\s+<Object>\s+-required-/) },
    chips: 'kubectl explain volumesnapshot.spec && kubectl explain volumesnapshot.spec.source',
  },
  {
    id: 'reject',
    prompt: bi(
      'Создайте снимок `orders-snap` из файла `snapshot.yaml` и прочитайте, что ответил API-сервер.',
      'Create the snapshot `orders-snap` from `snapshot.yaml` and read what the API server answered.',
    ),
    check: { when: (f) => sawOut(f, /exactly one of volumeSnapshotContentName and persistentVolumeClaimName must be set/) && !ordersSnap(f) },
    chips: 'cat snapshot.yaml && kubectl apply -f snapshot.yaml',
  },
  {
    id: 'fix',
    prompt: bi(
      'Исправьте `snapshot.yaml` так, чтобы источником снимка была заявка `orders`, создайте снимок и посмотрите, что записано в его состоянии.',
      'Fix `snapshot.yaml` so that the snapshot’s source is the claim `orders`, create the snapshot and see what is written in its status.',
    ),
    check: {
      when: (f) => ordersSnap(f)?.spec?.source?.persistentVolumeClaimName === 'orders' && !ordersSnap(f)?.spec?.source?.volumeSnapshotContentName,
      fail: [{ if: (f) => !ordersSnap(f) && sawOut(f, /exactly one of/), say: bi('Сервер по-прежнему отказывает: в `source` должно остаться одно поле. Новому снимку заявки нужно поле `persistentVolumeClaimName`.', 'The server still refuses: `source` must keep one field. A new snapshot of a claim needs `persistentVolumeClaimName`.') }],
    },
    chips: "sed -i '/volumeSnapshotContentName/d' snapshot.yaml && kubectl apply -f snapshot.yaml && kubectl get volumesnapshot orders-snap -o yaml",
    explain: bi(
      'Отказ пришёл от самого API-сервера. Правило проверки записано в самой схеме CRD, и сервер проверяет его при каждой записи объекта, хотя контроллера снимков в кластере нет. Язык таких правил, CEL, разберут седьмой и восьмой модули. Исправленный снимок создан, но состояния у него нет: связать его с VolumeSnapshotContent и попросить драйвер снять снимок диска некому, поэтому столбец READYTOUSE в `kubectl get volumesnapshot` пустой. Так выглядит кластер, в котором установили CRD снимков, а контроллер снимков поставить забыли.',
      'The refusal came from the API server itself. The validation rule is written right in the CRD’s schema, and the server checks it on every write of the object, although the cluster has no snapshot controller. Modules 7 and 8 cover CEL, the language of such rules. The fixed snapshot is created, but it has no status: nobody is there to bind it to a VolumeSnapshotContent and ask a driver to take a snapshot of the disk, so the READYTOUSE column of `kubectl get volumesnapshot` is empty. That is what a cluster looks like when the snapshot CRDs were installed and the snapshot controller was forgotten.',
    ),
  },
];

export const SNAP_TASKS: StepTask[] = [
  {
    id: 'snap',
    prompt: bi(
      'В заявке `data` лежит файл с заказом `order-1`. Снимите её снимок `data-snap` из файла `snapshot.yaml` и дождитесь, пока он будет готов к использованию.',
      'The claim `data` holds a file with the order `order-1`. Snapshot it as `data-snap` with `snapshot.yaml` and wait until the snapshot is ready to use.',
    ),
    check: { when: (f) => vs(f, 'data-snap')?.status?.readyToUse === true },
    chips: 'kubectl apply -f snapshot.yaml && kubectl get volumesnapshot data-snap -w',
  },
  {
    id: 'restore',
    prompt: bi(
      'Допишите в `/data/orders.txt` пода `writer` строку `order-2` и выведите файл, чтобы убедиться, что заказов теперь два. Затем восстановите снимок в новую заявку `data-restored` из файла `restored.yaml`, запустите под `reader` из `reader.yaml` и прочитайте файл заказов в нём.',
      'Append the line `order-2` to `/data/orders.txt` in pod `writer` and print the file to make sure there are two orders now. Then restore the snapshot into a new claim `data-restored` from `restored.yaml`, start pod `reader` from `reader.yaml` and read the orders file in it.',
    ),
    check: {
      when: (f) => bound(pvc(f, 'data-restored')) && pvc(f, 'data-restored')?.spec?.dataSource?.name === 'data-snap' && ready(obj(f, 'Pod', 'reader')) && readerRead(f),
      fail: [{ if: (f) => bound(pvc(f, 'data-restored')) && ready(obj(f, 'Pod', 'reader')) && !readerRead(f), say: bi('Восстановленная заявка готова, и под `reader` работает. Выведите `/data/orders.txt` в поде `reader`, а если ещё не выводили файл пода `writer` после записи `order-2`, сначала сделайте это.', 'The restored claim is ready, and pod `reader` runs. Print `/data/orders.txt` in pod `reader`; if you have not printed the file of pod `writer` since writing `order-2`, do that first.') }],
    },
    chips: `kubectl exec writer -- sh -c "echo order-2 >> /data/orders.txt" && kubectl exec writer -- cat /data/orders.txt && kubectl apply -f restored.yaml && kubectl apply -f reader.yaml && kubectl exec reader -- cat /data/orders.txt`,
    explain: bi(
      'В восстановленной заявке только `order-1`: снимок запомнил диск в момент съёмки, а `order-2` появился позже. Исходная заявка `data` при этом не изменилась: восстановление создаёт новый диск, а не откатывает старый.',
      'The restored claim holds only `order-1`: the snapshot kept the disk as it was at the moment it was taken, and `order-2` appeared later. The original claim `data` did not change: a restore creates a new disk rather than rolling back the old one.',
    ),
  },
];

export const GROUP_TASKS: StepTask[] = [
  {
    id: 'group',
    prompt: bi(
      'База `pg` пишет данные в заявку `pg-data`, а журнал — в `pg-wal`, обе с меткой `app=pg`. Снимите их одним групповым снимком `pg-group` из файла `group.yaml` и посмотрите, какие снимки отдельных заявок он создал.',
      'The database `pg` writes its data into the claim `pg-data` and its log into `pg-wal`, both labelled `app=pg`. Take one group snapshot `pg-group` of them from `group.yaml` and see which snapshots of individual claims it created.',
    ),
    check: { when: (f) => obj(f, 'VolumeGroupSnapshot', 'pg-group')?.status?.readyToUse === true && sawOut(f, /snapshot-/) },
    chips: 'kubectl apply -f group.yaml && kubectl get volumegroupsnapshot pg-group && kubectl get volumesnapshot',
  },
];

export const SNAPSHOTS_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m06-snap-pair',
    bi(
      'Какая пара объектов снимков повторяет пару PVC и PV?',
      'Which pair of snapshot objects mirrors the pair of a PVC and a PV?',
    ),
    options(
      [bi('VolumeSnapshot — как заявка, в пространстве имён; VolumeSnapshotContent — как диск, на весь кластер.', 'VolumeSnapshot is like the claim, in a namespace; VolumeSnapshotContent is like the disk, cluster-wide.'), bi('Как и с дисками, пользователь просит снимок, а объект с настоящим снимком в системе хранения создаёт контроллер.', 'As with disks, the user asks for a snapshot, and a controller creates the object for the real snapshot in the storage system.')],
      [bi('VolumeSnapshotClass — как заявка, потому что его создаёт пользователь, а VolumeSnapshot — как диск на весь кластер.', 'VolumeSnapshotClass is like the claim, because the user creates it, and VolumeSnapshot is like a cluster-wide disk.'), bi('Класс снимков соответствует классу хранения: он говорит, какой драйвер снимает и что делать со снимком при удалении.', 'A snapshot class corresponds to a storage class: it says which driver takes snapshots and what to do with a snapshot on deletion.')],
      [bi('VolumeSnapshot — как диск, PVC с `dataSource` — как заявка.', 'VolumeSnapshot is like the disk, a PVC with `dataSource` is like the claim.'), bi('PVC с `dataSource` — это восстановление, новая заявка, а не часть пары снимка.', 'A PVC with `dataSource` is a restore, a new claim, not part of the snapshot pair.')],
    ),
    ['deep.volume-snapshot', 'deep.snapshot-content'],
  ),
  mcq(
    'deep.q.m06-group-why',
    bi(
      'Данные базы и её журнал лежат на двух заявках. Их сняли двумя отдельными снимками с разницей в секунду и восстановили. В восстановленной базе есть заказ, о котором нет записи в журнале. Почему, и как это исправить?',
      'A database’s data and its log are on two claims. They were taken with two separate snapshots a second apart and restored. The restored database has an order with no record in the log. Why, and how is it fixed?',
    ),
    options(
      [bi('Снимки поймали тома в разные моменты; групповой снимок снимает оба в одну точку времени.', 'The snapshots caught the volumes at different moments; a group snapshot takes both at one point in time.'), bi('Каждый снимок согласован сам по себе, но между ними база успела записать данные; групповой снимок ставит запись на всех томах на паузу на одно мгновение.', 'Each snapshot is consistent on its own, but between them the database managed to write data; a group snapshot pauses writing on all volumes for one instant.')],
      [bi('Драйвер испортил один из снимков при съёмке; нужно снимать каждый том дважды и сравнивать содержимое снимков.', 'The driver damaged one of the snapshots while taking it; take every volume twice and compare the snapshots’ contents.'), bi('Снимки не испорчены, они честно запомнили каждый свой момент.', 'The snapshots are not damaged; each faithfully kept its own moment.')],
      [bi('Снимок не сохраняет журнал; журнал нужно копировать отдельно.', 'A snapshot does not keep the log; the log must be copied separately.'), bi('Снимок сохраняет весь том, журнал на нём тоже.', 'A snapshot keeps the whole volume, the log on it included.')],
    ),
    ['deep.group-snapshot', 'deep.crash-consistent'],
  ),
];

export const volumeSnapshots: Lesson = {
  id: 'deep.volume-snapshots',
  block: 'deep',
  title: bi('Снимки томов и групповые снимки', 'Volume snapshots and group snapshots'),
  summary: bi(
    'Снимок запоминает диск в одно мгновение, и из него можно создать новую заявку с теми же данными. Объекты снимков повторяют пару заявки и диска: VolumeSnapshot в пространстве имён и VolumeSnapshotContent на весь кластер. Групповой снимок снимает несколько томов приложения в одну точку времени.',
    'A snapshot keeps a disk as it was at one instant, and a new claim with the same data can be created from it. Snapshot objects mirror the claim and disk pair: VolumeSnapshot in a namespace and VolumeSnapshotContent cluster-wide. A group snapshot takes several volumes of an application at one point in time.',
  ),
  introduces: ['deep.volume-snapshot', 'deep.snapshot-content', 'deep.snapshot-class', 'deep.group-snapshot', 'deep.crash-consistent'],
  uses: ['deep.pv', 'deep.pvc', 'deep.storageclass', 'deep.csi', 'deep.csi-sidecar', 'deep.reclaim-policy', 'deep.label', 'deep.selector', 'deep.k8s-controller', 'deep.k8s-namespace'],
  tier: 'core',
  minutes: 40,
  sources: srcs([V.snapshots, V.snapshotClasses, V.groupSnapshots, V.groupSnapshotGa, V.snapshotter]),
  sections: [
    text('hook',
      'Перед обновлением базы, которое меняет схему данных, хочется иметь путь назад. Копировать сотни гигабайт долго, а система хранения умеет запомнить состояние диска за доли секунды. Kubernetes даёт для этого общие объекты, которые работают с любым драйвером, поддерживающим снимки.',
      'Before a database upgrade that changes the data schema you want a way back. Copying hundreds of gigabytes takes long, while a storage system can remember a disk’s state in a fraction of a second. Kubernetes offers common objects for this that work with any driver capable of snapshots.',
      'hook'),
    text('idea',
      'Снимок — фотография диска: она показывает всё, что лежало на диске в момент вспышки, а то, что положили после, на фото не попадёт. Обычно это не копия: система хранения помечает блоки диска и дальше при записи сохраняет старую версию изменённого блока, поэтому снимок создаётся мгновенно и занимает место только под изменения.\n\nОбъекты снимков устроены по уже знакомой схеме. [[deep.volume-snapshot|VolumeSnapshot]] — просьба пользователя в [[deep.k8s-namespace|пространстве имён]]: «сними заявку `data`». [[deep.snapshot-content|VolumeSnapshotContent]] — объект на весь кластер, за которым стоит настоящий снимок в системе хранения, как PV за заявкой. [[deep.snapshot-class|VolumeSnapshotClass]] играет роль класса хранения: в нём записано, какой драйвер снимает снимки и что сделать со снимком в системе хранения, когда объект удалят (`deletionPolicy`).',
      'A snapshot is a photograph of a disk: it shows the disk exactly as it was when the flash went off; anything written later is not in the picture. Usually it is not a copy: the storage system marks the disk’s blocks and from then on keeps the old version of each block that is written, so a snapshot is created instantly and takes space only for the changes.\n\nThe snapshot objects follow a familiar pattern. [[deep.volume-snapshot|VolumeSnapshot]] is the user’s request in a [[deep.k8s-namespace|namespace]]: “take the claim `data`”. [[deep.snapshot-content|VolumeSnapshotContent]] is a cluster-wide object backed by the real snapshot in the storage system, as a PV backs a claim. [[deep.snapshot-class|VolumeSnapshotClass]] is like a storage class: which driver takes snapshots and what to do with the snapshot in the storage system when the object is deleted (`deletionPolicy`).'),
    {
      id: 'fig-pairs',
      kind: 'text',
      step: 'explain',
      body: bi(
        '| Диски | Снимки |\n|---|---|\n| StorageClass | VolumeSnapshotClass |\n| PersistentVolumeClaim | VolumeSnapshot |\n| PersistentVolume | VolumeSnapshotContent |\n| external-provisioner, CreateVolume | csi-snapshotter, CreateSnapshot |',
        '| Disks | Snapshots |\n|---|---|\n| StorageClass | VolumeSnapshotClass |\n| PersistentVolumeClaim | VolumeSnapshot |\n| PersistentVolume | VolumeSnapshotContent |\n| external-provisioner, CreateVolume | csi-snapshotter, CreateSnapshot |',
      ),
    },
    text('who',
      'Снимки не входят в сам Kubernetes. Их виды объектов добавляет в API проект external-snapshotter: он регистрирует в кластере описания новых видов, CustomResourceDefinition, после чего `kubectl get volumesnapshot` работает так же, как с PVC. Как устроены такие описания, разберём в восьмом модуле, о расширении API и операторах. Со снимками работают две программы этого проекта. [[deep.k8s-controller|Контроллер]] снимков, одна копия на кластер, связывает VolumeSnapshot с VolumeSnapshotContent, как контроллер томов связывает заявки с дисками. Вспомогательный контейнер csi-snapshotter в поде драйвера вызывает CreateSnapshot и записывает ответ в VolumeSnapshotContent. Когда снимок готов, в состоянии VolumeSnapshot появляется `readyToUse: true`. Восстанавливают снимок в новую заявку: в ней пишут поле `dataSource` со ссылкой на снимок, и провизионер создаёт диск уже с данными.',
      'Snapshots are not part of Kubernetes itself. The external-snapshotter project adds their kinds to the API: it registers descriptions of new kinds, CustomResourceDefinitions, in the cluster, after which `kubectl get volumesnapshot` works just as it does for PVCs. How such descriptions work is covered in module 8, on extending the API and operators. Two programs of that project work with snapshots. The snapshot [[deep.k8s-controller|controller]], one copy per cluster, binds a VolumeSnapshot to a VolumeSnapshotContent, as the volume controller binds claims to disks. The csi-snapshotter sidecar in the driver’s pod calls CreateSnapshot and writes the answer into the VolumeSnapshotContent. When the snapshot is ready, the VolumeSnapshot’s status shows `readyToUse: true`. A snapshot is restored into a new claim: it gets a `dataSource` field referring to the snapshot, and the provisioner creates a disk that already holds the data.'),
    ...term('try-crd', CRD_SETUP, onReal(CRD_TASKS), bi(
      'В этом кластере установлены только CRD снимков из external-snapshotter v8.7.0, без контроллера снимков и без драйвера. Терминал работает в пространстве имён `shop`, а в домашнем каталоге лежит файл `snapshot.yaml` с ошибкой.',
      'This cluster has only the snapshot CRDs of external-snapshotter v8.7.0, with no snapshot controller and no driver. The terminal works in the namespace `shop`, and the home directory holds the file `snapshot.yaml` with a mistake in it.',
    )),
    ...term('try-snapshot', SNAP_SETUP, SNAP_TASKS, bi(
      'В кластере установлены драйвер `hostpath.csi.k8s.io` и контроллер снимков и создан класс снимков `csi-hostpath-snapclass`. Под `writer` уже записал в заявку `data` файл `/data/orders.txt` со строкой `order-1`.',
      'A cluster with the driver `hostpath.csi.k8s.io`, the snapshot controller and the snapshot class `csi-hostpath-snapclass`. Pod `writer` has already written the file `/data/orders.txt` with the line `order-1` into the claim `data`.',
    )),
    text('consistency',
      'Снимок одного тома [[deep.crash-consistent|согласован на момент сбоя]]: на нём всё, что база успела записать на диск к мгновению съёмки, как если бы в это мгновение выключили питание. Базы данных переживают такое выключение по своему журналу. Но если база хранит данные и журнал на двух томах, два отдельных снимка поймают их в разные мгновения, и журнал не совпадёт с данными. Для этого есть [[deep.group-snapshot|групповой снимок]] VolumeGroupSnapshot: он выбирает заявки по [[deep.label|метке]] и просит драйвер снять их все в одну точку времени. В Kubernetes 1.36 групповые снимки вышли из бета-версии, и их API называется `groupsnapshot.storage.k8s.io/v1`.',
      'A snapshot of one volume is [[deep.crash-consistent|crash-consistent]]: it holds everything the database had written to disk by the instant it was taken, as if the power had been cut at that instant. Databases survive such a cut by their log. But if a database keeps its data and its log on two volumes, two separate snapshots catch them at different instants, and the log does not match the data. That is what a [[deep.group-snapshot|group snapshot]], VolumeGroupSnapshot, is for: it selects claims by [[deep.label|label]] and asks the driver to take them all at one point in time. In Kubernetes 1.36 group snapshots left beta, and their API is `groupsnapshot.storage.k8s.io/v1`.'),
    ...model('look', 'deep.m06-flash', bi(
      'Модель показывает базу shop-db с двумя томами. Каждый заказ база сначала записывает в журнал на томе `log`, а затем строкой в таблицу на томе `data`. Снимок изображён вспышкой: она замораживает содержимое тома в кадр рядом с ним, и дальше кадр не меняется, хотя база продолжает писать. Справа база, восстановленная из двух кадров, и проверка, у каждого ли заказа в таблице есть запись в журнале. Пройдите модель сначала с двумя отдельными снимками, потом с групповым снимком и сравните, какие строки попали в кадры и чем закончилась проверка.',
      'The model shows the database shop-db with two volumes. The database writes every order first into the log on the volume `log` and then as a row into the table on the volume `data`. A snapshot is shown as a flash: it freezes the volume’s contents into a frame beside it, and the frame does not change afterwards, although the database keeps writing. On the right is the database restored from the two frames, with a check of whether every order in the table has a record in the log. Go through the model first with two separate snapshots, then with a group snapshot, and compare which rows got into the frames and how the check ended.',
    ), bi(
      'В поле «Как снимать тома data и log» выберите отдельные снимки или групповой. Для отдельных снимков поле «Какой том снимается первым» и ползунок «Сколько заказов база записывает между двумя отдельными снимками» задают, насколько кадры разойдутся во времени. Листайте шаги кнопками «Шаг вперёд» и «Шаг назад» или нажмите «Проиграть», а перед проверкой модель спросит, пройдёт ли она. Щёлкните по тому, кадру или восстановленной базе, чтобы прочитать карточку. Таблица под схемой показывает, что заморожено в каждом снимке.',
      'In the field “How to snapshot the volumes data and log” choose separate snapshots or a group snapshot. For separate snapshots, the field “Which volume is snapped first” and the slider “How many orders the database writes between the two separate snapshots” set how far apart in time the frames get. Step with “Step forward” and “Step back” or press “Play”; before the check the model asks whether it will pass. Click a volume, a frame or the restored database to read its card. The table under the drawing shows what each snapshot froze.',
    )),
    ...term('try-group', GROUP_SETUP, GROUP_TASKS, bi(
      'Под `pg` пишет в две заявки с меткой `app=pg`; классы снимков и групповых снимков драйвера уже созданы.',
      'Pod `pg` writes into two claims labelled `app=pg`; the driver’s snapshot and group snapshot classes already exist.',
    )),
    quiz('quiz-snap', 'deep.q.m06-snap-pair', 'deep.q.m06-group-why'),
    text('limits',
      'Снимок — не резервная копия. Снимок хранится в той же системе хранения, что и диск, и пропадёт вместе с ней. Кроме того, у некоторых систем хранения снимок зависит от исходного диска: он мешает удалить диск или удаляется вместе с ним. Групповой снимок согласован на момент сбоя для группы, но не для приложения: базе, которая держит часть данных в памяти, нужно перед съёмкой сбросить их на диск. Как унести данные и объекты из кластера, рассказывает следующий урок.',
      'A snapshot is not a backup. A snapshot is kept in the same storage system as the disk and is lost together with it. Besides, in some storage systems a snapshot depends on its source disk: it either blocks deleting the disk or is deleted together with it. A group snapshot is crash-consistent for the group, not for the application: a database that keeps part of its data in memory has to flush it to disk before the snapshot. How to carry data and objects out of the cluster is the next lesson.'),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'VolumeSnapshot просит снимок заявки, VolumeSnapshotContent представляет настоящий снимок, VolumeSnapshotClass называет драйвер и политику удаления. Чтобы восстановить снимок, создают новую заявку с `dataSource`. Снимок согласован на момент сбоя; несколько томов одного приложения снимают одним VolumeGroupSnapshot по метке.',
        'A VolumeSnapshot asks for a snapshot of a claim, a VolumeSnapshotContent stands for the real snapshot, a VolumeSnapshotClass names the driver and the deletion policy. A restore is a new claim with `dataSource`. A snapshot is crash-consistent; several volumes of one application are taken with one VolumeGroupSnapshot by label.',
      ),
    },
    practice(),
  ],
};
