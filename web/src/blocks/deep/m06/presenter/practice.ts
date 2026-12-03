// Presenter layer of the module's practice: the three homework labs, the
// module quiz in deep.m06.final, and the notes on the module exam (how to
// review it, reference answers to its free questions). The labs are timed as
// if taught in class, which is the optional fourth session of the module.

import { bi, type Bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

/** The link back to the theory lesson at the top of every lab. */
const THEORY: PresenterNote = { minutes: 1 };

export const LAB_PENDING_PRESENTER: Record<string, PresenterNote> = {
  intro: {
    minutes: 4,
    note: bi('Если лабораторную делают на занятии, дайте группе прочитать условие и спросите, что менять нельзя: размер заявки отчётов и данные на диске `local-db`.', 'If the lab is done in class, let the group read the statement and ask what must not be changed: the size of the reports’ claim and the data on the disk `local-db`.'),
  },
  theory: THEORY,
  lab: {
    minutes: 30,
    note: bi(
      'Разберите лабораторную по целям. У цели `api` в событиях заявки `api-data` написано `storageclass.storage.k8s.io "fast" not found`, а класса `fast` в кластере нет. У цели `reports` событие заявки говорит о классе `manual`, но создавать класс не нужно: `manual` — метка дисков администратора, а настоящая причина видна в `kubectl get pv`, где единственный диск этого класса, `pv-reports`, вмещает 2 ГиБ при запросе 5 ГиБ. У цели `db` в событии пода стоит `didn\'t match PersistentVolume\'s node affinity`, а в `nodeAffinity` диска `local-db` записан worker-1, тогда как под требует worker-2. Если слушатель пересоздаст заявку `db-data`, она получит новый пустой диск, а данные останутся на `local-db`: под должен прийти к диску, а не наоборот.',
      'Go through the lab goal by goal. For the goal `api`, the events of the claim `api-data` say `storageclass.storage.k8s.io "fast" not found`, and the cluster has no class `fast`. For the goal `reports`, the claim’s event speaks of the class `manual`, but no class needs creating: `manual` is the label of the administrator’s disks, and the real cause shows in `kubectl get pv`, where the only disk of that class, `pv-reports`, holds 2 GiB against a request for 5 GiB. For the goal `db`, the pod’s event says `didn\'t match PersistentVolume\'s node affinity`, and the `nodeAffinity` of the disk `local-db` names worker-1, while the pod requires worker-2. If a learner recreates the claim `db-data`, it gets a new empty disk and the data stays on `local-db`: the pod has to come to the disk, not the other way round.',
    ),
    answer: bi(
      'Цель `api`: в файле `api-data.yaml` заменить класс `fast` на `csi-hostpath-sc` или удалить строку с классом, затем выполнить `kubectl delete pvc api-data` и `kubectl apply -f api-data.yaml`; под `api` ждёт заявку по имени и запустится, когда её привяжут. Цель `reports`: класс у заявки сменить нельзя, поэтому заявку пересоздают из `reports.yaml` с классом `csi-hostpath-sc` и прежним запросом 5 ГиБ; другой верный путь — создать диск класса `manual` не меньше 5 ГиБ, как это сделал бы администратор. Цель `db`: заявку не трогать, в `db.yaml` заменить worker-2 на worker-1 и пересоздать под командами `kubectl delete pod db` и `kubectl apply -f db.yaml`.',
      'Goal `api`: in `api-data.yaml` replace the class `fast` with `csi-hostpath-sc` or delete the class line, then run `kubectl delete pvc api-data` and `kubectl apply -f api-data.yaml`; pod `api` waits for the claim by name and starts once it is bound. Goal `reports`: a claim’s class cannot be changed, so the claim is recreated from `reports.yaml` with the class `csi-hostpath-sc` and the same 5 GiB request; another correct way is to create a disk of the class `manual` of at least 5 GiB, as an administrator would. Goal `db`: leave the claim alone, replace worker-2 with worker-1 in `db.yaml` and recreate the pod with `kubectl delete pod db` and `kubectl apply -f db.yaml`.',
    ),
  },
};

export const LAB_CSI_PRESENTER: Record<string, PresenterNote> = {
  intro: {
    minutes: 3,
    note: bi('Попросите слушателей запустить машину лабораторной сразу, пока читаете условие: при загрузке она сама готовит том и запускает контейнер `web` с двумя заказами.', 'Ask learners to start the lab machine at once, while you read the statement: as it boots it prepares the volume itself and starts the container `web` with two orders.'),
  },
  theory: THEORY,
  lab: {
    minutes: 21,
    note: bi(
      'Разберите лабораторную по целям. Цель `controller` — это ControllerExpandVolume: диск растёт в системе хранения, то есть файл диска увеличивают командой `truncate`, но устройство loop запомнило размер при подключении, и узел увидит новый размер только после `losetup -c`. Цель `node` — это NodeExpandVolume: устройство уже 128 МиБ, а ext4 на нём по-прежнему 64 МиБ, потому что размер файловой системы записан в ней самой, и `resize2fs` для устройства увеличивает её без размонтирования. Если контейнер перезапустили или заказы пропали, кнопка «Сбросить машины» возвращает лабораторную к началу. Машина та же, что в уроке о CSI, и если она не загрузилась, помогают те же шаги: перезагрузить страницу или работать в паре.',
      'Go through the lab goal by goal. The goal `controller` is ControllerExpandVolume: the disk grows in the storage system, that is, the disk file is enlarged with `truncate`, but the loop device remembered its size at attach time, and the node sees the new size only after `losetup -c`. The goal `node` is NodeExpandVolume: the device is already 128 MiB while ext4 on it is still 64 MiB, because a filesystem’s size is written inside it, and `resize2fs` on the device grows it without unmounting. If the container was restarted or the orders are lost, the “Reset the machines” button takes the lab back to the start. The machine is the one of the CSI lesson, and if it does not boot the same steps help: reload the page or work in pairs.',
    ),
    answer: bi(
      'Решение:\n\n```\nL=$(losetup -j /c/lab-csi/vol-1.img | cut -d: -f1)\ntruncate -s 128M /c/lab-csi/vol-1.img\nlosetup -c $L\nblockdev --getsize64 $L\nresize2fs $L\nlab-ctr exec web \'df -h /data; cat /data/orders.txt\'\n```\n\nПосле `losetup -c` размер устройства 134217728 байт, а после `resize2fs` контейнер видит в `/data` файловую систему больше 100 МиБ и оба заказа.',
      'The solution:\n\n```\nL=$(losetup -j /c/lab-csi/vol-1.img | cut -d: -f1)\ntruncate -s 128M /c/lab-csi/vol-1.img\nlosetup -c $L\nblockdev --getsize64 $L\nresize2fs $L\nlab-ctr exec web \'df -h /data; cat /data/orders.txt\'\n```\n\nAfter `losetup -c` the device’s size is 134217728 bytes, and after `resize2fs` the container sees a filesystem larger than 100 MiB at `/data` and both orders.',
    ),
  },
};

export const LAB_RESTORE_PRESENTER: Record<string, PresenterNote> = {
  intro: {
    minutes: 3,
    note: bi('Главное условие лабораторной — не трогать работающий магазин в `shop`. Спросите группу, как проверить копию, не задев его: восстановить её в другое пространство имён.', 'The lab’s main condition is to leave the running shop in `shop` alone. Ask the group how to test a backup without touching it: by restoring it into another namespace.'),
  },
  theory: THEORY,
  lab: {
    minutes: 26,
    note: bi(
      'Разберите лабораторную по целям. Для цели `backup` копия должна содержать файлы тома, поэтому нужен флаг `--default-volumes-to-fs-backup`; копия без него завершится, но тома в ней будут только объектами, и проверка попросит сделать её заново. Для цели `proof` восстановление с `--namespace-mappings shop:shop-test` создаёт копию магазина рядом с работающим, и в `shop-test` под `db` читает те же два заказа. Частая ошибка — восстановить копию без переименования: Velero не перезапишет существующие объекты, но проверка не засчитает такое восстановление, потому что оно направлено в работающий магазин. Для цели `schedule` нужны расписание в формате cron `0 3 * * *` и срок хранения семь дней, то есть `--ttl 168h`.',
      'Go through the lab goal by goal. For the goal `backup` the backup has to contain the volume’s files, so the flag `--default-volumes-to-fs-backup` is needed; a backup without it completes, but the volumes in it are objects only, and the check asks to make it again. For the goal `proof`, a restore with `--namespace-mappings shop:shop-test` creates a copy of the shop next to the running one, and pod `db` in `shop-test` reads the same two orders. A common mistake is restoring without renaming: Velero does not overwrite existing objects, but the check does not accept such a restore, because it targets the running shop. The goal `schedule` needs the cron schedule `0 3 * * *` and a retention of seven days, that is `--ttl 168h`.',
    ),
    answer: bi(
      'Решение:\n\n```\nvelero backup create shop-check --include-namespaces shop --default-volumes-to-fs-backup --wait\nvelero restore create --from-backup shop-check --namespace-mappings shop:shop-test --wait\nkubectl -n shop-test exec db -- cat /data/orders.txt\nvelero schedule create shop-nightly --schedule="0 3 * * *" --include-namespaces shop --default-volumes-to-fs-backup --ttl 168h\n```\n\nВ `shop-test` файл заказов содержит `order-1` и `order-2`, как и в `shop`, а `velero schedule get` показывает расписание `0 3 * * *` со сроком хранения `168h0m0s`.',
      'The solution:\n\n```\nvelero backup create shop-check --include-namespaces shop --default-volumes-to-fs-backup --wait\nvelero restore create --from-backup shop-check --namespace-mappings shop:shop-test --wait\nkubectl -n shop-test exec db -- cat /data/orders.txt\nvelero schedule create shop-nightly --schedule="0 3 * * *" --include-namespaces shop --default-volumes-to-fs-backup --ttl 168h\n```\n\nIn `shop-test` the orders file holds `order-1` and `order-2`, as in `shop`, and `velero schedule get` shows the schedule `0 3 * * *` with the retention `168h0m0s`.',
    ),
  },
};

/**
 * Notes on the module exam deep.exam.m06. The exam page has no presenter
 * layer of its own, so these notes sit on the exam portion of the final
 * lesson. Per-variant answers to the exam tasks are added here by task id.
 */
export const EXAM_NOTES: Record<string, Bi> = {
  review: bi(
    'Экзамен слушатели сдают сами, вне занятия. Задачи решаются на свежих кластерах, засчитывается состояние кластера, а не набранные команды, и проверка идёт автоматически; порог и обязательная задача названы во вступлении экзамена. До сдачи не разбирайте с группой задачи экзамена и не показывайте решений: пересдача через сутки получает другой вариант, но задачи в нём похожи. Разбор устройте после того, как сдали все: пройдите задачи, в которых чаще всего теряли баллы, и спросите, где в кластере слушатели нашли причину. В конце экзамена два свободных вопроса; их баллы в оценку не входят, слушатель сам сравнивает свой ответ с эталоном, и на разборе стоит обсудить два-три ответа группы.',
    'Learners take the exam on their own, outside the session. The tasks are solved on fresh clusters, the state of the cluster counts rather than the commands typed, and the checking is automatic; the pass mark and the required task are named in the exam’s introduction. Before the exam, do not go through its tasks with the group or show solutions: a retake a day later gets another variant, but its tasks are similar. Hold the review once everyone has taken it: go through the tasks where points were lost most often, and ask where in the cluster learners found the cause. The exam ends with two free questions; their points do not count towards the mark, the learner compares the answer with the reference themselves, and it is worth discussing two or three of the group’s answers at the review.',
  ),
  'why-wffc': bi(
    '**Опорный ответ на вопрос о режиме `WaitForFirstConsumer`.** Локальный диск можно подключить только к одному узлу, а зональный диск облака — только к узлам своей зоны, и это записано в `nodeAffinity` его PV. В режиме `Immediate` провизионер создаёт диск сразу после заявки и выбирает место сам, ещё не зная, куда встанет под; если требования пода к узлу или зоне не совпадут с местом диска, под останется в Pending с событием `didn\'t match PersistentVolume\'s node affinity`, а привязанный диск никто не перенесёт. В режиме `WaitForFirstConsumer` заявка ждёт первого пода, планировщик выбирает узел с учётом всех требований пода и пишет его в аннотацию `volume.kubernetes.io/selected-node`, и провизионер создаёт диск там. Хороший ответ называет три мысли: диск привязан к месту, `Immediate` выбирает место раньше пода, а `WaitForFirstConsumer` отдаёт выбор планировщику.',
    '**Reference answer to the question about `WaitForFirstConsumer`.** A local disk can be attached to one node only, and a zonal cloud disk only to the nodes of its zone, which is written in its PV’s `nodeAffinity`. In `Immediate` mode the provisioner creates the disk right after the claim and picks the place itself, not yet knowing where the pod will run; if the pod’s node or zone requirements do not match the disk’s place, the pod stays Pending with the event `didn\'t match PersistentVolume\'s node affinity`, and nobody moves the bound disk. In `WaitForFirstConsumer` mode the claim waits for the first pod, the scheduler picks a node with all of the pod’s requirements in mind and writes it into the annotation `volume.kubernetes.io/selected-node`, and the provisioner creates the disk there. A good answer makes three points: the disk is tied to a place, `Immediate` picks the place before the pod, and `WaitForFirstConsumer` leaves the choice to the scheduler.',
  ),
  'snap-vs-backup': bi(
    '**Опорный ответ на вопрос о снимке и резервной копии.** Снимок создаётся за доли секунды, потому что система хранения помечает блоки, а не копирует данные, но он хранится в той же системе хранения, что и диск, и пропадёт вместе с ней; объектов Kubernetes в нём тоже нет. Копия Velero уносит объекты выбранных пространств имён и данные их томов в хранилище объектов за пределами кластера, через файловую систему или снимком с переносом данных, и из неё можно восстановиться в другой кластер. Снимок нужен как быстрый путь назад перед рискованным изменением, например обновлением схемы базы, а копия Velero защищает от потери кластера, системы хранения или пространства имён. Хороший ответ говорит, где лежит каждое из двух и от какой аварии оно защищает.',
    '**Reference answer to the question about a snapshot and a backup.** A snapshot is created in a fraction of a second, because the storage system marks blocks rather than copying data, but it is kept in the same storage system as the disk and is lost together with it; it holds no Kubernetes objects either. A Velero backup carries the objects of chosen namespaces and their volumes’ data into an object store outside the cluster, through the filesystem or with a snapshot whose data is moved, and it can be restored into another cluster. A snapshot is a quick way back before a risky change, a database schema upgrade for example, while a Velero backup protects against losing the cluster, the storage system or a namespace. A good answer says where each of the two lies and which disaster it protects against.',
  ),
};

const join = (...xs: Bi[]): Bi => bi(xs.map((x) => x.ru).join('\n\n'), xs.map((x) => x.en).join('\n\n'));

export const FINAL_PRESENTER: Record<string, PresenterNote> = {
  intro: {
    minutes: 1,
    note: bi('Квиз удобно провести в конце третьего занятия: пять вопросов по всему модулю, около десяти минут.', 'The quiz fits the end of the third session: five questions on the whole module, about ten minutes.'),
  },
  quiz: {
    minutes: 8,
    note: bi('Дайте группе ответить самостоятельно, затем разберите вопрос с манифестом: в нём ошибка, которую на практике ищут дольше всего, потому что заявка не падает с ошибкой, а остаётся в Pending.', 'Let the group answer on their own, then go through the question with the manifest: its mistake is the one that takes longest to find in practice, because the claim does not fail with an error but stays Pending.'),
    answer: bi(
      'В вопросе с манифестом ошибка стоит в строке 13. Источник данных — снимок, поэтому нужен `kind: VolumeSnapshot`; с `kind: PersistentVolumeClaim` провизионер считает источник клонированием заявки `db-snap`, не находит такой заявки и пишет событие `ProvisioningFailed … claim in dataSource not bound or invalid`, а заявка `db-restored` остаётся в Pending. В вопросе с командой недостающая часть — `--namespace-mappings shop:shop-test`. При `WaitForFirstConsumer` события идут в таком порядке: заявка ждёт в Pending с событием WaitForFirstConsumer, планировщик пишет узел в аннотацию `selected-node`, провизионер вызывает CreateVolume для этого узла, заявка и под привязываются, и kubelet просит драйвер смонтировать диск. После пересоздания пода файл в слое контейнера и `emptyDir` пропали, `hostPath` на месте, если под попал на тот же узел, а заявка PVC на месте на любом узле, где диск можно подключить. Ночные снимки не переживут потерю кластера Ceph, на котором лежат и диски, и снимки.',
      'In the question with the manifest the mistake is on line 13. The data source is a snapshot, so it needs `kind: VolumeSnapshot`; with `kind: PersistentVolumeClaim` the provisioner treats the source as a clone of the claim `db-snap`, finds no such claim and writes the event `ProvisioningFailed … claim in dataSource not bound or invalid`, and the claim `db-restored` stays Pending. In the question with the command the missing part is `--namespace-mappings shop:shop-test`. With `WaitForFirstConsumer` the events go in this order: the claim waits in Pending with the event WaitForFirstConsumer, the scheduler writes the node into the `selected-node` annotation, the provisioner calls CreateVolume for that node, the claim and the pod are bound, and the kubelet asks the driver to mount the disk. After the pod is recreated, the file in the container’s layer and the `emptyDir` are gone, `hostPath` is in place if the pod landed on the same node, and a PVC claim is in place on any node where the disk can be attached. The nightly snapshots do not survive the loss of the Ceph cluster that holds both the disks and the snapshots.',
    ),
  },
  exam: {
    minutes: 1,
    note: join(EXAM_NOTES.review, EXAM_NOTES['why-wffc'], EXAM_NOTES['snap-vs-backup']),
  },
};
