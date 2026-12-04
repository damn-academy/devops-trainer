// Module 6, lesson 7 «Резервное копирование: Velero». The core idea first: a
// backup has to be kept away from what it protects, like a copy of documents
// kept in another building. etcd keeps the whole cluster's objects but not the
// data of volumes; Velero keeps the objects of chosen namespaces together with
// the data of their volumes in an object store. Then a backup, a disaster and
// a restore of the namespace `shop` in the simulator.

import type { AddonId } from '../../../engine/kube-lite/addons';
import { bi } from '../../../core/i18n';
import type { Facts, Lesson, QuizItem } from '../../../core/types';
import { mcq, options, quiz } from '../shared';
import { pvcYaml, SNAP_CLASS } from './l6-snapshots';
import { bound, cluster, live, model, obj, objs, practice, pvc, ready, sawOut, term, text, type StepTask } from './shared';
import { V, srcs } from './sources';

const SHOP_NS = `apiVersion: v1
kind: Namespace
metadata:
  name: shop
`;

/** The database `db` of the shop: a Deployment with one pod on the claim `orders`, and its Service. */
export const DB_DEPLOY = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: db
  namespace: shop
spec:
  replicas: 1
  strategy:
    type: Recreate
  selector:
    matchLabels:
      app: db
  template:
    metadata:
      labels:
        app: db
    spec:
      containers:
      - name: db
        image: busybox:1.37
        command: ["sleep", "3600"]
        volumeMounts:
        - name: data
          mountPath: /data
      volumes:
      - name: data
        persistentVolumeClaim:
          claimName: orders
`;

const DB_SVC = `apiVersion: v1
kind: Service
metadata:
  name: db
  namespace: shop
spec:
  selector:
    app: db
  ports:
  - port: 5432
`;

/** The namespace `shop`: the claim `orders`, the Deployment `db` whose pod wrote two orders into it, and the Service `db`. */
export const SHOP = [SHOP_NS, pvcYaml('orders').replace(/^metadata:\n/m, 'metadata:\n  namespace: shop\n'), DB_DEPLOY, DB_SVC];
export const SHOP_WRITE = [
  'kubectl -n shop exec deploy/db -- sh -c "echo order-1 > /data/orders.txt"',
  'kubectl -n shop exec deploy/db -- sh -c "echo order-2 >> /data/orders.txt"',
];

/** The live pod of the database `db` in `ns` (the Deployment's pod has a generated name). */
export const dbPod = (f: Facts, ns = 'shop') => objs(f, 'Pod', ns).find((p) => p.metadata?.labels?.app === 'db' && live(p));

/** The VolumeSnapshotClass Velero picks for CSI snapshots (by label). */
export const VELERO_SNAP_CLASS = SNAP_CLASS.replace('  name: csi-hostpath-snapclass\n', '  name: csi-hostpath-snapclass\n  labels:\n    velero.io/csi-volumesnapshot-class: "true"\n');

const ADDONS: AddonId[] = ['csi-hostpath', 'snapshot-controller', 'velero'];

export const VELERO_SETUP = cluster({ addons: ADDONS, manifests: [VELERO_SNAP_CLASS, ...SHOP], kubectl: SHOP_WRITE });

export const backup = (f: Facts, name: string) => obj(f, 'Backup', name, 'velero');
export const restores = (f: Facts) => objs(f, 'Restore', 'velero');
export const done = (o?: { status?: { phase?: string } }) => o?.status?.phase === 'Completed';
const fsBackup = (f: Facts, name: string) => backup(f, name)?.spec?.defaultVolumesToFsBackup === true || objs(f, 'PodVolumeBackup', 'velero').some((p) => p.metadata?.labels?.['velero.io/backup-name'] === name);

export const VELERO_TASKS: StepTask[] = [
  {
    id: 'plain',
    prompt: bi(
      'Сделайте резервную копию `shop-plain` пространства имён `shop` командой `velero backup create` с флагом `--snapshot-volumes=false`, который запрещает снимать тома, дождитесь её завершения и посмотрите в описании копии, попали ли в неё данные тома.',
      'Make a backup `shop-plain` of the namespace `shop` with `velero backup create` and the flag `--snapshot-volumes=false`, which forbids snapshotting volumes, wait for it to finish and look in the backup’s description at whether the volume’s data got into it.',
    ),
    check: { when: (f) => done(backup(f, 'shop-plain')) && sawOut(f, /Phase:\s+Completed/) },
    chips: 'velero backup create shop-plain --include-namespaces shop --snapshot-volumes=false --wait && velero backup describe shop-plain --details',
  },
  {
    id: 'fs',
    prompt: bi(
      'Теперь сделайте копию `shop-full`, в которую войдут и файлы тома: попросите Velero копировать тома подов через файловую систему.',
      'Now make a backup `shop-full` that includes the volume’s files as well: ask Velero to back up pod volumes through the filesystem.',
    ),
    check: { when: (f) => done(backup(f, 'shop-full')) && fsBackup(f, 'shop-full') },
    chips: 'velero backup create shop-full --include-namespaces shop --default-volumes-to-fs-backup --wait && velero backup describe shop-full --details',
    hints: { H1: bi('Нужный флаг называется `--default-volumes-to-fs-backup`.', 'The flag you need is `--default-volumes-to-fs-backup`.') },
  },
  {
    id: 'disaster',
    prompt: bi(
      'Авария: кто-то удалил пространство имён `shop` вместе с базой и её заявкой. Удалите его сами и убедитесь, что диска с заказами больше нет.',
      'A disaster: someone deleted the namespace `shop` together with the database and its claim. Delete it yourself and make sure the disk with the orders is gone.',
    ),
    check: { when: (f) => !obj(f, 'Namespace', 'shop', '') && !objs(f, 'PersistentVolume', '').some((pv) => pv.spec?.claimRef?.namespace === 'shop') },
    chips: 'kubectl delete namespace shop && kubectl get pv',
    explain: bi(
      'У класса `csi-hostpath-sc` политика возврата `Delete`, поэтому вместе с заявкой удалился и диск с данными. Ни снимков, ни копии в самом кластере не осталось: данные теперь только в хранилище объектов, куда Velero сложил копию.',
      'The class `csi-hostpath-sc` has the policy `Delete`, so the disk with the data went away together with the claim. Neither snapshots nor a copy remained in the cluster: the data is now only in the object store where Velero put the backup.',
    ),
  },
  {
    id: 'restore',
    prompt: bi(
      'Восстановите `shop` из копии `shop-full`, дождитесь завершения и прочитайте `/data/orders.txt` в поде базы `db`.',
      'Restore `shop` from the backup `shop-full`, wait for it to finish and read `/data/orders.txt` in the pod of the database `db`.',
    ),
    check: {
      when: (f) => restores(f).some((r) => r.spec?.backupName === 'shop-full' && done(r)) && bound(pvc(f, 'orders', 'shop')) && ready(dbPod(f)) && sawOut(f, /order-2/),
      fail: [{ if: (f) => restores(f).some((r) => r.spec?.backupName === 'shop-plain'), say: bi('В копии `shop-plain` нет файлов тома: заявка вернётся, а данные нет. Восстанавливайте из `shop-full`.', 'The backup `shop-plain` has no volume files: the claim comes back, the data does not. Restore from `shop-full`.') }],
    },
    chips: 'velero restore create --from-backup shop-full --wait && kubectl -n shop get pvc,pod && kubectl -n shop exec deploy/db -- cat /data/orders.txt',
  },
];

export const VELERO_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m06-etcd-vs-velero',
    bi(
      'В кластере есть свежий снимок etcd. Вечером удалили пространство имён `shop` с базой на томе Ceph RBD. Что вернёт восстановление etcd из этого снимка?',
      'The cluster has a fresh etcd snapshot. In the evening the namespace `shop` with a database on a Ceph RBD volume was deleted. What does restoring etcd from that snapshot bring back?',
    ),
    options(
      [bi('Объекты `shop`, включая заявку и PV, но не данные: диск в Ceph уже удалён.', 'The objects of `shop`, the claim and the PV included, but not the data: the disk in Ceph is already deleted.'), bi('etcd хранит только объекты API. Данные тома лежат в системе хранения, и при политике `Delete` диск удалили вместе с заявкой.', 'etcd keeps only API objects. The volume’s data lies in the storage system, and with the `Delete` policy the disk was deleted together with the claim.')],
      [bi('Всё пространство имён вместе с данными базы.', 'The whole namespace together with the database’s data.'), bi('Данные томов в etcd не попадают никогда.', 'Volume data never gets into etcd.')],
      [bi('Ничего: снимок etcd восстанавливают только при потере control plane.', 'Nothing: an etcd snapshot is only restored when the control plane is lost.'), bi('Восстановить можно, но откатится весь кластер, а не одно пространство имён, и без данных томов.', 'It can be restored, but the whole cluster rolls back, not one namespace, and without volume data.')],
    ),
    ['deep.velero', 'deep.backup-location'],
  ),
  mcq(
    'deep.q.m06-fs-or-move',
    bi(
      'Копия Velero должна пережить потерю всей системы хранения кластера. Какой способ копирования томов для этого не подходит?',
      'A Velero backup has to survive the loss of the cluster’s whole storage system. Which way of backing up volumes does not fit?',
    ),
    options(
      [bi('Только снимки CSI без переноса данных.', 'CSI snapshots alone, without moving the data.'), bi('Снимок хранится в той же системе хранения и пропадёт вместе с ней; в хранилище объектов попадёт лишь ссылка на него.', 'The snapshot is kept in the same storage system and is lost with it; only a reference to it gets into the object store.')],
      [bi('Копирование через файловую систему (`--default-volumes-to-fs-backup`).', 'Filesystem backup (`--default-volumes-to-fs-backup`).'), bi('Агент узла читает файлы тома и кладёт их в хранилище объектов, вне кластера.', 'The node agent reads the volume’s files and puts them into the object store, outside the cluster.')],
      [bi('Снимок CSI с переносом данных (`--snapshot-move-data`).', 'A CSI snapshot with data movement (`--snapshot-move-data`).'), bi('Данные снимка переносятся в хранилище объектов, и снимок после этого не нужен.', 'The snapshot’s data is moved to the object store, and the snapshot is no longer needed afterwards.')],
    ),
    ['deep.fs-backup', 'deep.volume-snapshot'],
  ),
];

export const veleroBackup: Lesson = {
  id: 'deep.velero-backup',
  block: 'deep',
  title: bi('Резервные копии: etcd и Velero', 'Backups: etcd and Velero'),
  summary: bi(
    'Резервная копия хранится отдельно от того, что защищает. Снимок etcd спасает объекты всего кластера, но не данные томов. Velero копирует объекты выбранных пространств имён вместе с данными их томов в хранилище объектов и восстанавливает их в этот или другой кластер.',
    'A backup is kept apart from what it protects. An etcd snapshot saves the objects of the whole cluster but not the data of volumes. Velero copies the objects of chosen namespaces together with their volumes’ data into an object store and restores them into this or another cluster.',
  ),
  introduces: ['deep.velero', 'deep.backup-location', 'deep.fs-backup'],
  uses: ['deep.pv', 'deep.pvc', 'deep.reclaim-policy', 'deep.volume-snapshot', 'deep.csi', 'deep.etcd', 'deep.api-object', 'deep.k8s-namespace', 'deep.daemonset', 'deep.init-container'],
  tier: 'core',
  minutes: 40,
  sources: srcs([V.velero, V.veleroFsb, V.veleroCsi, V.veleroRestore, V.etcdBackup]),
  sections: [
    text('hook',
      'Снимки из прошлого урока хранятся в той же системе хранения, что и диски, а объекты кластера — в его [[deep.etcd|etcd]]. Если сломается система хранения или кто-то удалит [[deep.k8s-namespace|пространство имён]], диски которого созданы с политикой `Delete`, пропадёт и то, и другое. Резервную копию поэтому держат вне кластера, и в этом уроке вы сделаете такую копию, устроите аварию и восстановитесь из копии.',
      'The snapshots of the previous lesson are kept in the same storage system as the disks, and the cluster’s objects in its [[deep.etcd|etcd]]. If the storage system breaks or someone deletes a [[deep.k8s-namespace|namespace]] under the `Delete` policy, both are lost. A backup is therefore kept outside the cluster, and in this lesson you will make such a backup, cause a disaster and recover from the backup.',
      'hook'),
    text('idea',
      'Копию важных документов хранят не в том же шкафу, что и оригиналы, а в другом здании: пожар уносит шкаф целиком. У приложения в Kubernetes два вида «документов»: [[deep.api-object|объекты API]] (Deployment, Service, Secret, заявки) и данные на дисках. Объекты лежат в etcd, данные — в системе хранения, и копировать нужно и то, и другое, причём в место за пределами кластера.\n\nСнимок etcd копирует объекты всего кластера разом. Он нужен, когда теряют control plane, но восстановить из него одно пространство имён нельзя, и данных томов в нём нет. [[deep.velero|Velero]] работает на уровень выше: через API он читает объекты выбранных пространств имён, складывает их в [[deep.backup-location|хранилище объектов]] вроде S3 и отдельно копирует данные их томов. Восстанавливает он тоже через API, поэтому копию можно развернуть в другом кластере или под другим именем пространства имён.',
      'Copies of important documents are kept not in the same cabinet as the originals but in another building: a fire takes the whole cabinet. An application in Kubernetes has two kinds of “documents”: [[deep.api-object|API objects]] (Deployments, Services, Secrets, claims) and data on disks. The objects lie in etcd, the data in the storage system, and both have to be copied, and copied to a place outside the cluster.\n\nAn etcd snapshot copies the objects of the whole cluster at once. It is needed when the control plane is lost, but one namespace cannot be restored from it, and it holds no volume data. [[deep.velero|Velero]] works one level higher: through the API it reads the objects of chosen namespaces, puts them into an [[deep.backup-location|object store]] such as S3 and copies the data of their volumes separately. It restores through the API too, so a backup can be brought up in another cluster or under another namespace name.'),
    {
      id: 'fig-what',
      kind: 'text',
      step: 'explain',
      body: bi(
        '| | Снимок etcd | Velero |\n|---|---|---|\n| Что копирует | все объекты кластера | объекты выбранных пространств имён и данные их томов |\n| Данные томов | нет | через файловую систему или снимки CSI |\n| Что можно восстановить | только весь кластер разом | пространство имён, отдельные ресурсы, в другой кластер |\n| Когда нужен | потерян control plane | удалили или испортили приложение, переезд |',
        '| | etcd snapshot | Velero |\n|---|---|---|\n| What it copies | all objects of the cluster | objects of chosen namespaces and their volumes’ data |\n| Volume data | no | through the filesystem or CSI snapshots |\n| What can be restored | only the whole cluster at once | a namespace, single resources, into another cluster |\n| When it is needed | the control plane is lost | an application was deleted or broken, a migration |',
      ),
    },
    text('volumes',
      'Данные томов Velero копирует одним из двух способов. При [[deep.fs-backup|копировании через файловую систему]] агент узла node-agent, который работает как [[deep.daemonset|DaemonSet]] на каждом узле, читает файлы из каталога тома пода, того самого, что вы собирали руками в уроке о CSI, и складывает их в хранилище объектов программой Kopia. Этот способ работает с любым томом, но копирует файлы работающего приложения не в один момент. Второй способ снимает том снимком CSI, а с флагом `--snapshot-move-data` переносит данные снимка в хранилище объектов, после чего снимок удаляется. Без этого флага в копии останется только ссылка на снимок в той же системе хранения. Снимки CSI Velero делает, если сервер установлен с поддержкой CSI (`velero install --features=EnableCSI`) и в кластере есть класс снимков с меткой `velero.io/csi-volumesnapshot-class`; в нашем кластере Velero установлен так. Флаг `--snapshot-volumes=false` запрещает снимки, и тогда Velero сохранит заявку и PV только как объекты, без файлов тома. Чтобы файлы тома попали в копию без снимков, копию создают с флагом `--default-volumes-to-fs-backup`.\n\nКопию пространства имён `shop` вместе с файлами тома создают и восстанавливают двумя командами. Флаг `--include-namespaces` выбирает пространства имён, которые попадут в копию, а `--wait` заставляет команду дождаться конца работы и напечатать её итог:\n\n```\nvelero backup create shop-full --include-namespaces shop --default-volumes-to-fs-backup --wait\nvelero restore create --from-backup shop-full --wait\n```',
      'Velero copies volume data in one of two ways. With [[deep.fs-backup|filesystem backup]] node-agent, a [[deep.daemonset|DaemonSet]] that runs on every node, reads a pod volume’s files from the kubelet’s directory, the very pod volume directory from the CSI lesson, and puts them into the object store with the program Kopia. This works with any volume, but copies a running application’s files not all at one moment. The second way takes the volume with a CSI snapshot and, with the flag `--snapshot-move-data`, moves the snapshot’s data into the object store, after which the snapshot is deleted. Without that flag the backup keeps only a reference to the snapshot in the same storage system. Velero takes CSI snapshots when its server runs with CSI support (`velero install --features=EnableCSI`) and the cluster has a snapshot class labelled `velero.io/csi-volumesnapshot-class`; our cluster is set up that way. The flag `--snapshot-volumes=false` forbids snapshots, and then Velero saves the claim and the PV only as objects, without the volume’s files. To get the volume’s files into a backup without snapshots, the backup is created with the flag `--default-volumes-to-fs-backup`.\n\nA backup of the namespace `shop` with the volume’s files is created and restored with two commands. The flag `--include-namespaces` chooses the namespaces that go into the backup, and `--wait` makes the command wait until the work is done and print its result:\n\n```\nvelero backup create shop-full --include-namespaces shop --default-volumes-to-fs-backup --wait\nvelero restore create --from-backup shop-full --wait\n```'),
    ...model('look', 'deep.m06-backup', bi(
      'Модель показывает кластер с пространством имён `shop`, где база `db` записала файл `orders.txt` на диск заявки `orders`, и хранилище объектов за пределами кластера. При резервном копировании объекты улетают в хранилище карточками, а файлы тома летят отдельным зелёным предметом, если их копируют. При копировании снимком CSI без переноса данных в хранилище попадает только ссылка на снимок. Сделайте копию без копирования томов, устройте аварию и восстановитесь, затем повторите то же с каждым способом копирования тома и посмотрите, что возвращается в кластер. Под конец выберите аварию, при которой теряется весь кластер, и сравните снимок без переноса данных со снимком с переносом.',
      'The model shows a cluster with the namespace `shop`, where the database `db` has written `orders.txt` onto the disk of the claim `orders`, and an object store outside the cluster. During a backup the objects fly to the store as cards, and the volume’s files fly as a separate green item when they are copied. With a CSI snapshot without data movement only a reference to the snapshot gets into the store. Make a backup without volume backup, cause the disaster and restore, then repeat with each way of copying the volume and see what comes back into the cluster. Finally choose the disaster that loses the whole cluster and compare a snapshot without data movement with one that has it.',
    ), bi(
      'В поле «Как Velero копирует данные тома orders» выберите способ, а в поле «Что теряется при аварии» выберите аварию. Затем нажимайте по очереди «Сделать копию», «Устроить аварию» и «Восстановить из копии», а кнопка «Начать сначала» возвращает кластер в исходное состояние. Перед копированием и перед восстановлением модель спрашивает, что произойдёт. Щёлкните по карточке в хранилище, чтобы узнать, из какого объекта она получена. Под схемой виден вывод команд velero и kubectl.',
      'In the control “How Velero copies the data of the volume orders” choose the way, and in the control “What the disaster takes away” choose the disaster. Then press in turn “Back up”, “Cause the disaster” and “Restore from the backup”; “Start over” returns the cluster to the initial state. Before the backup and before the restore the model asks what will happen. Click a card in the store to see which object it came from. Under the drawing is the output of the velero and kubectl commands.',
    )),
    ...term('try-velero', VELERO_SETUP, VELERO_TASKS, bi(
      'В кластере установлен Velero 1.19 с агентом узла, хранилище объектов MinIO подключено как место хранения копий `default`. В пространстве имён `shop` работает база `db`: Deployment с одним подом и сервисом, и её под записал два заказа в файл `/data/orders.txt` на заявке `orders`.',
      'The cluster has Velero 1.19 with the node agent installed, and a MinIO object store is configured as the backup location `default`. In the namespace `shop` runs the database `db`, a Deployment with one pod and a Service, and its pod has written two orders into `/data/orders.txt` on the claim `orders`.',
    )),
    quiz('quiz-velero', 'deep.q.m06-etcd-vs-velero', 'deep.q.m06-fs-or-move'),
    text('restore-how',
      'При восстановлении Velero создаёт объекты в порядке зависимостей: сначала пространства имён, потом заявки и тома, потом поды. Заявка получает новый диск от провизионера, а при копировании через файловую систему Velero добавляет в под служебный [[deep.init-container|init-контейнер]], который до запуска приложения записывает файлы из хранилища обратно на диск. Объекты, которые уже есть в кластере, Velero по умолчанию не перезаписывает. Флаг `--namespace-mappings shop:shop-test` восстанавливает копию под другим именем, рядом с работающим приложением, и так удобно проверять копии. Регулярные копии ставит `velero schedule create` с расписанием в формате cron и сроком хранения `--ttl`:\n\n```\nvelero restore create --from-backup shop-full --namespace-mappings shop:shop-test --wait\nvelero schedule create shop-weekly --schedule "0 1 * * 0" --include-namespaces shop --default-volumes-to-fs-backup --ttl 720h\n```\n\nПервая команда разворачивает копию `shop-full` в пространстве имён `shop-test`. Вторая каждое воскресенье в 01:00 делает копию `shop` с файлами тома и хранит каждую такую копию 720 часов, то есть 30 дней.',
      'When restoring, Velero creates objects in dependency order: namespaces first, then claims and volumes, then pods. The claim gets a new disk from the provisioner, and with filesystem backup Velero adds a helper [[deep.init-container|init container]] to the pod that writes the files from the store back onto the disk before the application starts. Objects already present in the cluster are not overwritten by default. The flag `--namespace-mappings shop:shop-test` restores a backup under another name, next to the running application, which is a convenient way to test backups. Regular backups are set up with `velero schedule create` with a cron schedule and a retention time `--ttl`:\n\n```\nvelero restore create --from-backup shop-full --namespace-mappings shop:shop-test --wait\nvelero schedule create shop-weekly --schedule "0 1 * * 0" --include-namespaces shop --default-volumes-to-fs-backup --ttl 720h\n```\n\nThe first command brings the backup `shop-full` up in the namespace `shop-test`. The second backs up `shop` with the volume’s files every Sunday at 01:00 and keeps each such backup for 720 hours, that is 30 days.'),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Снимок etcd хранит объекты всего кластера без данных томов и восстанавливает только весь кластер. Velero копирует объекты выбранных пространств имён в хранилище объектов, а данные томов — через файловую систему агентом узла или снимком CSI с переносом данных; без этого файлов тома в копии нет. Восстановление идёт через API и может выполняться в другой кластер или под другим именем.',
        'An etcd snapshot keeps the objects of the whole cluster without volume data and restores only the whole cluster. Velero copies the objects of chosen namespaces into an object store, and the volumes’ data through the filesystem with the node agent or with a CSI snapshot and data movement; without that the backup holds no volume files. A restore goes through the API and can be done into another cluster or under another name.',
      ),
    },
    practice(),
  ],
};
