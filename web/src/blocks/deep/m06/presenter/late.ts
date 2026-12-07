// Presenter layer of lessons deep.volume-topology, deep.volume-snapshots and
// deep.velero-backup.

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';
import { AFTER_NOTE, PRACTICE_NOTE } from './early';

export const TOPOLOGY_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 2 },
  idea: {
    minutes: 3,
    note: bi(
      'Образ урока — встроенный холодильник: сначала выбирают квартиру, потом ставят в неё холодильник.\n\n**Где ломается аналогия.** Встроенный холодильник не переносят никогда, а диск сетевой системы хранения иногда переносят: диск облака из зоны a можно перенести в зону b через снимок, создав из него новый диск в нужной зоне. Это отдельная операция с остановкой приложения, сам Kubernetes её не делает, поэтому планировщик и провизионер исходят из того, что диск стоит на месте.',
      'The lesson’s picture is a built-in fridge: first the flat is chosen, then the fridge is put into it.\n\n**Where the analogy breaks.** A built-in fridge is never moved, while a disk of a network storage system sometimes is: a cloud disk in zone a can be moved to zone b through a snapshot, by creating a new disk from it in the zone needed. That is a separate operation with downtime, and Kubernetes does not do it by itself, so the scheduler and the provisioner assume the disk stays where it is.',
    ),
  },
  'look-intro': {
    minutes: 1,
    note: bi('Скажите группе, на что смотреть: в какой момент появляется зелёный прямоугольник диска и в какой зоне он ложится.', 'Tell the group what to watch: when the green rectangle of the disk appears and in which zone it lands.'),
  },
  look: {
    minutes: 6,
    note: bi('Попросите группу предсказать, что станет с подом в режиме `Immediate`, прежде чем нажимать «Создать под».', 'Ask the group to predict what happens to the pod in `Immediate` mode before pressing “Create pod”.'),
    answer: bi('В режиме `Immediate` диск появляется сразу после заявки в зоне, которую выбрал провизионер, и если это eu-1a, под с требованием зоны eu-1b остаётся в Pending. В режиме `WaitForFirstConsumer` заявка ждёт пода, планировщик выбирает узел в eu-1b, и диск появляется там.', 'In `Immediate` mode the disk appears right after the claim, in the zone the provisioner chose, and if that is eu-1a, the pod requiring zone eu-1b stays Pending. In `WaitForFirstConsumer` mode the claim waits for the pod, the scheduler picks a node in eu-1b, and the disk appears there.'),
  },
  how: {
    minutes: 3,
    note: bi(
      'Покажите, как читать событие планировщика по частям, на примере из шага ниже: `0/3 nodes are available: 1 node(s) didn\'t match PersistentVolume\'s node affinity, 2 node(s) didn\'t match Pod\'s node affinity/selector.` Начало говорит, сколько узлов подошло из скольких. Дальше через запятую идут группы узлов с причиной отказа, и сумма групп равна числу узлов: здесь worker-2 подходит поду, но на нём нельзя подключить диск, а два других узла не подходят под `nodeSelector` пода. Хвост `preemption: … Preemption is not helpful for scheduling` значит, что вытеснение других подов не поможет, потому что мешают не они.',
      'Show how to read the scheduler’s event part by part, on the example from the step below: `0/3 nodes are available: 1 node(s) didn\'t match PersistentVolume\'s node affinity, 2 node(s) didn\'t match Pod\'s node affinity/selector.` The start says how many nodes fit out of how many. Then come groups of nodes with the reason each was rejected, separated by commas, and the groups add up to the number of nodes: here worker-2 fits the pod but the disk cannot be attached there, and the other two nodes do not match the pod’s `nodeSelector`. The tail `preemption: … Preemption is not helpful for scheduling` means that evicting other pods would not help, because they are not what is in the way.',
    ),
  },
  'try-topology': {
    minutes: 9,
    note: bi('Пусть слушатели сначала найдут причину по событию пода и полю `nodeAffinity` диска `local-w1` и только потом чинят. Обратите внимание группы на момент, когда появился новый диск: не после создания заявки, а после создания пода.', 'Let learners first find the cause from the pod’s event and the `nodeAffinity` field of the disk `local-w1`, and only then fix it. Point the group to the moment the new disk appeared: not after the claim was created but after the pod was.'),
    answer: bi('В событиях пода `didn\'t match PersistentVolume\'s node affinity`: диск `local-w1` привязан к worker-1. С классом `WaitForFirstConsumer` заявка ждёт пода, а диск появляется на worker-2.', 'The pod’s events say `didn\'t match PersistentVolume\'s node affinity`: the disk `local-w1` is pinned to worker-1. With the `WaitForFirstConsumer` class the claim waits for the pod, and the disk appears on worker-2.'),
  },
  'try-topology-after': AFTER_NOTE,
  'quiz-topology': { minutes: 3, answer: bi('Под останется в Pending: привязанный диск в зоне a никто не перенесёт. Для заявки класса с `WaitForFirstConsumer` ничего делать не нужно: диск появится вместе с подом.', 'The pod stays Pending: nobody moves the bound disk in zone a. For a claim of a `WaitForFirstConsumer` class nothing needs doing: the disk appears with the pod.') },
  allowed: {
    minutes: 2,
    note: bi('Свяжите абзац с четвёртым модулем: правила распределения подов StatefulSet по зонам работают вместе с дисками только в режиме `WaitForFirstConsumer`. В режиме `Immediate` диски окажутся в зонах, которые выбрал провизионер, а поды — в зонах, которые требуют правила, и они не совпадут.', 'Tie the paragraph to module 4: the rules spreading StatefulSet pods over zones work together with disks only in `WaitForFirstConsumer` mode. In `Immediate` mode the disks end up in the zones the provisioner chose and the pods in the zones the rules require, and the two do not match.'),
  },
  summary: { minutes: 1 },
  practice: PRACTICE_NOTE,
};

export const SNAPSHOTS_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 2 },
  idea: {
    minutes: 4,
    note: bi(
      'Образ урока — фотография со вспышкой: на ней всё, что было в кадре в момент вспышки.\n\n**Где ломается аналогия.** Фотографию можно унести из дома, а снимок тома остаётся в той же системе хранения, что и диск: обычно это не копия данных, а пометка блоков, и система хранения хранит только блоки, изменённые после снимка. Если сломается система хранения, пропадут и диск, и все его снимки.',
      'The lesson’s picture is a flash photograph: it shows everything that was in the frame at the moment of the flash.\n\n**Where the analogy breaks.** A photograph can be carried out of the house, while a volume snapshot stays in the same storage system as the disk: usually it is not a copy of the data but a mark on the blocks, and the storage system keeps only the blocks changed after the snapshot. If the storage system breaks, the disk and all its snapshots are lost together.',
    ),
  },
  'fig-pairs': {
    minutes: 2,
    note: bi('Положите таблицу рядом с парой «заявка — диск» на доске: каждая строка снимков повторяет строку дисков.', 'Put the table next to the “claim — disk” pair on the board: every snapshot row repeats a disk row.'),
    skip: bi('Таблица повторяет второй абзац образа, и при нехватке времени её достаточно показать.', 'The table repeats the second paragraph of the picture, and when short of time it is enough to show it.'),
  },
  who: {
    minutes: 3,
    note: bi('Скажите одной фразой, откуда берутся новые виды объектов: проект external-snapshotter регистрирует их в API кластера, и после этого `kubectl get volumesnapshot` работает так же, как с заявками. Как устроены такие описания, разбирает модуль о расширении API. В поде драйвера вспомогательный контейнер снимков называется `csi-snapshotter`.', 'Say in one sentence where the new kinds of objects come from: the external-snapshotter project registers them in the cluster’s API, and after that `kubectl get volumesnapshot` works just as with claims. How such descriptions work is covered by the module on extending the API. In the driver’s pod the snapshot sidecar is named `csi-snapshotter`.'),
  },
  'try-crd': {
    minutes: 4,
    answer: bi('Обязательное поле в `spec` называется `source`. Сервер отказал с сообщением `exactly one of volumeSnapshotContentName and persistentVolumeClaimName must be set`, а исправленный снимок создан без состояния, потому что контроллера снимков нет.', 'The required field of `spec` is `source`. The server refused with `exactly one of volumeSnapshotContentName and persistentVolumeClaimName must be set`, and the fixed snapshot was created without a status, because there is no snapshot controller.'),
  },
  'try-crd-after': { minutes: 1 },
  'try-snapshot': {
    minutes: 8,
    note: bi('Снимок готов, когда в выводе `kubectl get volumesnapshot` в колонке `READYTOUSE` стоит `true`. Обратите внимание группы, что исходная заявка `data` не изменилась: восстановление создаёт новый диск, а не откатывает старый.', 'The snapshot is ready when the `READYTOUSE` column of `kubectl get volumesnapshot` says `true`. Point out to the group that the original claim `data` has not changed: a restore creates a new disk rather than rolling back the old one.'),
    answer: bi('В восстановленной заявке только `order-1`: `order-2` дописали после снимка.', 'The restored claim holds only `order-1`: `order-2` was appended after the snapshot.'),
  },
  'try-snapshot-after': AFTER_NOTE,
  consistency: {
    minutes: 3,
    note: bi(
      'Ответ на вопрос «что станет с базой при снимке без заморозки»: на снимке окажется то, что база успела записать на диск, как после внезапного выключения питания. PostgreSQL и MySQL с InnoDB при запуске восстанавливаются по своему журналу, подтверждённые транзакции остаются на месте, а незавершённые откатываются. Если нужна согласованность на уровне приложения, базу перед снимком просят приостановить запись, например командой `FLUSH TABLES WITH READ LOCK` в MySQL или функцией `pg_backup_start` в PostgreSQL, и снимают уже после этого.',
      'The answer to “what happens to a database snapshotted without freezing it”: the snapshot holds what the database had written to disk, as after a sudden power cut. PostgreSQL and MySQL with InnoDB recover from their log at start-up: committed transactions stay, unfinished ones are rolled back. If application-level consistency is needed, the database is asked to pause writing before the snapshot, for example with `FLUSH TABLES WITH READ LOCK` in MySQL or the function `pg_backup_start` in PostgreSQL, and the snapshot is taken after that.',
    ),
  },
  'look-intro': {
    minutes: 1,
    note: bi('Скажите группе, что сравнивать: какие строки попали в кадры и чем закончилась проверка базы.', 'Tell the group what to compare: which rows got into the frames and how the database check ended.'),
  },
  look: {
    minutes: 5,
    note: bi('Сначала покажите два отдельных снимка, потом групповой, и пусть группа заметит заказ без записи в журнале.', 'Show two separate snapshots first, then a group one, and let the group notice an order with no record in the log.'),
    answer: bi('Если первым снят журнал, в кадре таблицы окажутся заказы, которых нет в кадре журнала, и проверка не пройдёт; если первой снята таблица, проверка пройдёт, но в журнале будут записи о заказах, которых нет в таблице. Групповой снимок делает оба кадра в одну точку времени, и они совпадают.', 'If the log is taken first, the table’s frame holds orders missing from the log’s frame, and the check fails; if the table is taken first, the check passes, but the log holds records of orders missing from the table. A group snapshot takes both frames at one point in time, and they match.'),
  },
  'try-group': {
    minutes: 3,
    answer: bi('Групповой снимок `pg-group` готов, а `kubectl get volumesnapshot` показывает два новых снимка с именами `snapshot-…`, по одному на заявки `pg-data` и `pg-wal`. Эти снимки создал контроллер, их владелец — групповой снимок `pg-group`, а восстанавливают их в новые заявки так же, как обычные снимки.', 'The group snapshot `pg-group` is ready, and `kubectl get volumesnapshot` shows two new snapshots named `snapshot-…`, one for each of the claims `pg-data` and `pg-wal`. The controller created these snapshots, their owner is the group snapshot `pg-group`, and they are restored into new claims just like ordinary snapshots.'),
  },
  'quiz-snap': { minutes: 2, answer: bi('VolumeSnapshot играет роль заявки, а VolumeSnapshotContent — роль диска. Во втором вопросе отдельные снимки поймали тома в разные моменты; исправляет это групповой снимок, который снимает тома в одну точку времени.', 'VolumeSnapshot is like the claim, VolumeSnapshotContent like the disk. Separate snapshots caught the volumes at different moments; a group snapshot takes them at one point in time.') },
  limits: {
    minutes: 1,
    note: bi('На вопрос «а снимок — это резервная копия?» ответ отрицательный. Снимок хранится в той же системе хранения, что и диск, и пропадёт вместе с ней, а у некоторых систем хранения снимок зависит от исходного диска и мешает его удалить или удаляется вместе с ним. Снимок хорош как быстрый путь назад перед рискованным изменением, а резервная копия должна лежать отдельно, и об этом следующий урок.', 'To “is a snapshot a backup?” the answer is no. A snapshot is kept in the same storage system as the disk and is lost together with it, and in some storage systems a snapshot depends on its source disk and either blocks its deletion or is deleted with it. A snapshot is good as a quick way back before a risky change, while a backup must lie apart, which is the subject of the next lesson.'),
  },
  summary: { minutes: 1 },
  practice: PRACTICE_NOTE,
};

export const VELERO_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 2 },
  idea: {
    minutes: 4,
    note: bi(
      'Образ урока — копии документов, которые хранят в другом здании. Спросите, что из `shop` лежит в etcd, а что в системе хранения: в etcd лежат объекты, то есть Deployment `db` с его подом, сервис, заявка и PV, а в системе хранения — файл с заказами.\n\n**Где ломается аналогия.** Копия в другом здании ничего не стоит, пока из неё ни разу не восстанавливались: в ней может не оказаться томов или нужного пространства имён, а восстановление может прерваться на ошибке, о которой никто не знал. Поэтому копию проверяют восстановлением рядом с работающим приложением, и этому посвящена лабораторная модуля.',
      'The lesson’s picture is copies of documents kept in another building. Ask what of `shop` lies in etcd and what in the storage system: etcd holds the objects, the Deployment `db` with its pod, the Service, the claim and the PV, and the storage system holds the orders file.\n\n**Where the analogy breaks.** A copy in another building is worth nothing until it has been restored from at least once: it may lack the volumes or the namespace needed, and the restore may stop at an error nobody knew about. That is why a backup is tested by restoring it next to the running application, and the module’s lab is devoted to that.',
    ),
  },
  'fig-what': {
    minutes: 2,
    note: bi('Пройдите таблицу по строкам и задержитесь на строке «Данные томов»: в снимке etcd их нет совсем.', 'Go through the table row by row and stop at the row “Volume data”: an etcd snapshot has none at all.'),
    skip: bi('Таблица повторяет второй абзац образа, и при нехватке времени её достаточно показать.', 'The table repeats the second paragraph of the picture, and when short of time it is enough to show it.'),
  },
  volumes: {
    minutes: 4,
    note: bi(
      'Главное различие способов такое: копирование через файловую систему с флагом `--default-volumes-to-fs-backup` уносит файлы тома в хранилище объектов, а снимок CSI без переноса данных оставляет в копии только ссылку на снимок в той же системе хранения. Снимки CSI Velero 1.19 делает, только если сервер запущен с флагом `--features=EnableCSI` (при установке это `velero install --features=EnableCSI`) и в кластере есть класс снимков с меткой `velero.io/csi-volumesnapshot-class`; без этого флага сервер пропускает снимки CSI для заявок.\n\nНа вопрос «а если хранилище S3 стоит в том же кластере» ответ такой: тогда копия лежит в том же шкафу, что и оригинал. MinIO внутри кластера годится для учебного стенда и для проверки восстановления, но при потере кластера или его системы хранения копия пропадёт вместе с ним, поэтому рабочие копии держат в хранилище объектов за пределами кластера, лучше в другом ЦОДе или у другого провайдера.',
      'The main difference between the ways is this: filesystem backup with the flag `--default-volumes-to-fs-backup` carries the volume’s files into the object store, while a CSI snapshot without data movement leaves only a reference to the snapshot in the same storage system. Velero 1.19 takes CSI snapshots only if its server runs with the flag `--features=EnableCSI` (at install time, `velero install --features=EnableCSI`) and the cluster has a snapshot class labelled `velero.io/csi-volumesnapshot-class`; without that flag the server skips CSI snapshots for claims.\n\nTo “what if the S3 store is in the same cluster”: then the backup lies in the same cabinet as the original. MinIO inside the cluster suits a training stand and testing restores, but if the cluster or its storage system is lost the backup goes with it, so production backups are kept in an object store outside the cluster, preferably in another data centre or with another provider.',
    ),
  },
  'look-intro': {
    minutes: 1,
    note: bi('Скажите группе, что сравнивать: что возвращается в кластер после восстановления при каждом способе копирования тома.', 'Tell the group what to compare: what comes back into the cluster after a restore with each way of backing up the volume.'),
  },
  look: {
    minutes: 5,
    answer: bi('Без копирования томов в кластер возвращаются объекты с пустым диском. Копирование через файловую систему и снимок с переносом данных возвращают файлы при любой аварии из списка. Снимок без переноса данных возвращает файлы, пока цела система хранения, а при потере всего кластера в хранилище объектов остаётся только ссылка на пропавший снимок.', 'Without volume backup the objects come back with an empty disk. Filesystem backup and a snapshot with data movement bring the files back after any disaster on the list. A snapshot without data movement brings the files back while the storage system is intact, and when the whole cluster is lost the object store holds only a reference to a vanished snapshot.'),
  },
  'try-velero': {
    minutes: 15,
    note: bi(
      'Это главный шаг урока. Пусть каждый сравнит описание `shop-plain` и `shop-full`: в первом нет строк о копировании томов. Флаги шага работают так: `--include-namespaces shop` выбирает пространство имён, `--snapshot-volumes=false` запрещает снимки, `--default-volumes-to-fs-backup` включает копирование томов через файловую систему, а `--wait` ждёт завершения. Восстанавливают командой `velero restore create --from-backup shop-full --wait`.',
      'This is the main step of the lesson. Let everyone compare the descriptions of `shop-plain` and `shop-full`: the first has no lines about volume backup. The step’s flags work like this: `--include-namespaces shop` chooses the namespace, `--snapshot-volumes=false` forbids snapshots, `--default-volumes-to-fs-backup` turns on filesystem backup of volumes, and `--wait` waits for the end. The restore is `velero restore create --from-backup shop-full --wait`.',
    ),
    answer: bi('После восстановления из `shop-full` в `/data/orders.txt` снова `order-1` и `order-2`; из `shop-plain` заявка вернулась бы пустой.', 'After the restore from `shop-full`, `/data/orders.txt` again holds `order-1` and `order-2`; from `shop-plain` the claim would come back empty.'),
  },
  'try-velero-after': AFTER_NOTE,
  'quiz-velero': { minutes: 3, answer: bi('В первом вопросе снимок etcd вернёт объекты без данных, потому что диск к этому времени уже удалён. Во втором вопросе не подходит снимок CSI без переноса данных, потому что он хранится в той же системе хранения.', 'The etcd snapshot brings back the objects without the data: the disk is gone. A CSI snapshot without data movement does not fit, because it is kept in the same storage system.') },
  'restore-how': {
    minutes: 3,
    note: bi(
      'На вопрос «почему Velero, а не `etcdctl snapshot save`» ответ такой: снимок etcd возвращает в прошлое весь кластер разом, вместе со всеми чужими изменениями за это время, и не содержит данных томов. Velero восстанавливает одно пространство имён или отдельные ресурсы, переносит их в другой кластер и копирует данные томов. Нужны оба инструмента: снимок etcd — на случай потери control plane, Velero — на случай потери или порчи приложения. Проверку копии восстановлением под другим именем, `--namespace-mappings`, слушатели сделают в лабораторной.',
      'To “why Velero and not `etcdctl snapshot save`”: an etcd snapshot takes the whole cluster back in time at once, together with everybody else’s changes since, and holds no volume data. Velero restores one namespace or single resources, moves them into another cluster and copies the volume data. Both are needed: the etcd snapshot for losing the control plane, Velero for losing or breaking an application. Learners will test a backup by restoring it under another name, with `--namespace-mappings`, in the lab.',
    ),
  },
  summary: { minutes: 1 },
  practice: PRACTICE_NOTE,
};
