// Presenter layer of lessons deep.csi-inside, deep.volume-topology,
// deep.volume-snapshots and deep.velero-backup.

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const CSI_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 2 },
  idea: { minutes: 4, note: bi('Разъём USB и компания, которая продаёт и ставит сейфы: офис и монтажник в каждом доме. Попросите слушателей запустить машину урока сейчас: её загрузка занимает время.', 'The USB port and the company that sells and installs safes: the office and an installer in every building. Ask learners to start the lesson machine now: it takes a while to boot.') },
  'fig-calls': { minutes: 2 },
  sidecars: { minutes: 3 },
  'd-csi-intro': { minutes: 1 },
  'd-csi': { minutes: 4, note: bi('Пройдите по схеме от заявки слева вверху до контейнера справа внизу и назовите на каждой стрелке вызов.', 'Walk the diagram from the claim at the top left to the container at the bottom right and name the call on each arrow.') },
  attach: { minutes: 3 },
  'try-objects': {
    minutes: 5,
    answer: bi('У драйвера `attachRequired: true`, поэтому после создания пода появился VolumeAttachment `csi-…` на узел пода со `status.attached: true`.', 'The driver has `attachRequired: true`, so once the pod was created a VolumeAttachment `csi-…` appeared for the pod’s node with `status.attached: true`.'),
  },
  'by-hand': { minutes: 1 },
  'try-create': { minutes: 4, answer: bi('Устройство получило имя `/dev/loop0`.', 'The device got the name `/dev/loop0`.') },
  stage: { minutes: 3 },
  'try-stage': { minutes: 5 },
  container: { minutes: 3 },
  'try-container': {
    minutes: 5,
    answer: bi('В дереве монтирования контейнера в `/data` смонтирована ext4 на `/dev/loop0`, а файл виден и в `globalmount` на узле.', 'In the container’s mount tree ext4 on `/dev/loop0` is mounted at `/data`, and the file is visible in `globalmount` on the node too.'),
  },
  teardown: { minutes: 2 },
  'try-teardown': { minutes: 2, answer: bi('Сначала контейнер, потом каталог пода, потом `globalmount`, потом устройство loop; файл диска остаётся.', 'First the container, then the pod directory, then `globalmount`, then the loop device; the disk file remains.') },
  'quiz-order': { minutes: 2, answer: bi('CreateVolume, ControllerPublishVolume, NodeStageVolume, NodePublishVolume; первые два вызова делает контроллерная часть, последние два — узловой плагин по просьбе kubelet.', 'CreateVolume, ControllerPublishVolume, NodeStageVolume, NodePublishVolume; the controller part makes the first two calls, the node plugin the last two at the kubelet’s request.') },
  summary: { minutes: 1 },
  practice: { minutes: 1 },
};

export const TOPOLOGY_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 2 },
  idea: { minutes: 3, note: bi('Встроенный холодильник: сначала квартира, потом холодильник.', 'The built-in fridge: the flat first, then the fridge.') },
  'look-intro': { minutes: 1 },
  look: { minutes: 6, note: bi('Попросите группу предсказать, что станет с подом в режиме `Immediate`, прежде чем нажимать «Создать под».', 'Ask the group to predict what happens to the pod in `Immediate` mode before pressing “Create pod”.') },
  how: { minutes: 3 },
  'try-topology': {
    minutes: 9,
    answer: bi('В событиях пода `didn\'t match PersistentVolume\'s node affinity`: диск `local-w1` привязан к worker-1. С классом `WaitForFirstConsumer` заявка ждёт пода, а диск появляется на worker-2.', 'The pod’s events say `didn\'t match PersistentVolume\'s node affinity`: the disk `local-w1` is pinned to worker-1. With the `WaitForFirstConsumer` class the claim waits for the pod, and the disk appears on worker-2.'),
  },
  'quiz-topology': { minutes: 3, answer: bi('Под останется в Pending: привязанный диск в зоне a никто не перенесёт. Для заявки класса с `WaitForFirstConsumer` ничего делать не нужно: диск появится вместе с подом.', 'The pod stays Pending: nobody moves the bound disk in zone a. For a claim of a `WaitForFirstConsumer` class nothing needs doing: the disk appears with the pod.') },
  allowed: { minutes: 2 },
  summary: { minutes: 1 },
  'try-topology-after': { minutes: 1 },
  practice: { minutes: 1 },
};

export const SNAPSHOTS_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 2 },
  idea: { minutes: 4, note: bi('Фотография со вспышкой: всё, что было в кадре в момент вспышки.', 'A flash photograph: everything that was in the frame at the moment of the flash.') },
  'fig-pairs': { minutes: 2 },
  who: { minutes: 3 },
  'try-crd': {
    minutes: 4,
    answer: bi('Обязательное поле `spec` — `source`. Сервер отказал с сообщением `exactly one of volumeSnapshotContentName and persistentVolumeClaimName must be set`, а исправленный снимок создан без состояния, потому что контроллера снимков нет.', 'The required field of `spec` is `source`. The server refused with `exactly one of volumeSnapshotContentName and persistentVolumeClaimName must be set`, and the fixed snapshot was created without a status, because there is no snapshot controller.'),
  },
  'try-crd-after': { minutes: 1 },
  'try-snapshot': {
    minutes: 8,
    answer: bi('В восстановленной заявке только `order-1`: `order-2` дописали после снимка.', 'The restored claim holds only `order-1`: `order-2` was appended after the snapshot.'),
  },
  consistency: { minutes: 3 },
  'look-intro': { minutes: 1 },
  look: { minutes: 5, note: bi('Сначала два отдельных снимка, потом групповой; пусть группа заметит заказ без записи в журнале.', 'First two separate snapshots, then a group one; let the group notice an order with no record in the log.') },
  'try-group': { minutes: 3 },
  'quiz-snap': { minutes: 2, answer: bi('VolumeSnapshot — как заявка, VolumeSnapshotContent — как диск. Отдельные снимки поймали тома в разные моменты, групповой снимок снимает их в одну точку времени.', 'VolumeSnapshot is like the claim, VolumeSnapshotContent like the disk. Separate snapshots caught the volumes at different moments; a group snapshot takes them at one point in time.') },
  limits: { minutes: 1 },
  summary: { minutes: 1 },
  'try-snapshot-after': { minutes: 1 },
  practice: { minutes: 1 },
};

export const VELERO_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 2 },
  idea: { minutes: 4, note: bi('Копии документов в другом здании. Спросите, что из `shop` лежит в etcd, а что в системе хранения.', 'Copies of documents in another building. Ask what of `shop` lies in etcd and what in the storage system.') },
  'fig-what': { minutes: 2 },
  volumes: { minutes: 4 },
  'look-intro': { minutes: 1 },
  look: { minutes: 5 },
  'try-velero': {
    minutes: 15,
    note: bi('Главный шаг урока. Пусть каждый сравнит описание `shop-plain` и `shop-full`: в первом нет строк о копировании томов.', 'The main step of the lesson. Let everyone compare the descriptions of `shop-plain` and `shop-full`: the first has no lines about volume backup.'),
    answer: bi('После восстановления из `shop-full` в `/data/orders.txt` снова `order-1` и `order-2`; из `shop-plain` заявка вернулась бы пустой.', 'After the restore from `shop-full`, `/data/orders.txt` again holds `order-1` and `order-2`; from `shop-plain` the claim would come back empty.'),
  },
  'quiz-velero': { minutes: 3, answer: bi('Снимок etcd вернёт объекты без данных: диск уже удалён. Не подходит снимок CSI без переноса данных, потому что он живёт в той же системе хранения.', 'The etcd snapshot brings back the objects without the data: the disk is gone. A CSI snapshot without data movement does not fit, because it lives in the same storage system.') },
  'restore-how': { minutes: 3 },
  summary: { minutes: 1 },
  'try-velero-after': { minutes: 1 },
  practice: { minutes: 1 },
};
