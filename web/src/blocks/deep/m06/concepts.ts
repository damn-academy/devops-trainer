// Concepts of module 6 «Хранение данных и резервные копии». The card text
// (`short`) is the first paragraph of the entity's description in the
// module's reference ~/projects/damn-academy/deep/module-06/entities.ru.md.
// As in module 1, the route-wide glossary scan is off, and the order inside
// the course is checked by tests/deep-content.test.ts and tests/deep-m06.test.ts.

import { bi } from '../../../core/i18n';
import type { Concept } from '../../../core/types';

const c = (id: string, introducedIn: string, term: [string, string], short: [string, string], forms?: Concept['forms']): Concept => ({
  id,
  term: bi(term[0], term[1]),
  short: bi(short[0], short[1]),
  introducedIn,
  scan: false,
  ...(forms ? { forms } : {}),
});

export const M06_CONCEPTS: Concept[] = [
  // ── pod volumes ──
  c('deep.pod-dir', 'deep.pod-volumes', ['каталог пода', 'pod directory'], [
    'Каталог пода — каталог `/var/lib/kubelet/pods/<UID пода>/` на узле, где kubelet держит всё, что принадлежит поду: тома `emptyDir`, файлы ConfigMap и Secret, точки подключения постоянных томов. Тома лежат в подкаталогах `volumes/<тип тома>/<имя тома>`, и контейнерная среда подключает их оттуда в контейнеры. Когда под удаляют, kubelet удаляет и его каталог, поэтому данные `emptyDir` хранятся ровно столько, сколько существует под.',
    'The pod directory is `/var/lib/kubelet/pods/<pod UID>/` on the node, where the kubelet keeps everything that belongs to the pod: `emptyDir` volumes, ConfigMap and Secret files, the mount points of persistent volumes. Volumes lie in subdirectories `volumes/<volume type>/<volume name>`, and the container runtime mounts them from there into the containers. When the pod is deleted, the kubelet deletes its directory too, so `emptyDir` data lasts exactly as long as the pod.',
  ]),
  c('deep.hostpath', 'deep.pod-volumes', ['том hostPath', 'hostPath volume'], [
    'Том `hostPath` подключает в под каталог или файл самого узла, например `/var/log`. Данные переживают под, но остаются на том узле, где их записали: под, попавший на другой узел, увидит там другой каталог. Кроме того, через такой том под получает доступ к файлам узла, поэтому `hostPath` оставляют системным агентам вроде сборщиков журналов и узловых плагинов CSI.',
    'A `hostPath` volume mounts a directory or file of the node itself into the pod, for example `/var/log`. The data outlives the pod but stays on the node where it was written: a pod that lands on another node sees a different directory there. Besides, such a volume gives the pod access to the node’s files, so `hostPath` is left to system agents such as log collectors and CSI node plugins.',
  ]),
  c('deep.ephemeral-volume', 'deep.pod-volumes', ['временный том', 'ephemeral volume'], [
    'Временный том существует столько же, сколько под: создаётся вместе с ним и удаляется вместе с ним. Это `emptyDir`, тома ConfigMap, Secret и `downwardAPI`, а также общий временный том (`ephemeral`), для которого Kubernetes создаёт заявку на время жизни пода. Перезапуск контейнера временный том переживает, удаление пода — нет.',
    'An ephemeral volume lasts as long as the pod: it is created with it and deleted with it. These are `emptyDir`, ConfigMap, Secret and `downwardAPI` volumes, and the generic ephemeral volume (`ephemeral`), for which Kubernetes creates a claim for the pod’s lifetime. An ephemeral volume survives a container restart, but not the deletion of the pod.',
  ]),
  // ── persistent volumes ──
  c('deep.pv', 'deep.pv-pvc', ['PersistentVolume (PV)', 'PersistentVolume (PV)'], [
    'PersistentVolume, или PV, — объект на весь кластер, который описывает один настоящий диск: его размер, режимы доступа, класс, политику возврата и то, где он лежит (раздел облака, том Ceph, каталог узла). PV не принадлежит ни одному пространству имён, его создаёт администратор вручную или провизионер по заявке.',
    'A PersistentVolume, or PV, is a cluster-wide object that describes one real disk: its size, access modes, class, reclaim policy and where it lies (a cloud disk, a Ceph volume, a node directory). A PV belongs to no namespace; it is created by an administrator by hand or by a provisioner for a claim.',
  ]),
  c('deep.pvc', 'deep.pv-pvc', ['заявка на том (PVC)', 'PersistentVolumeClaim (PVC)'], [
    'PersistentVolumeClaim, или PVC, — просьба приложения о диске в своём пространстве имён: «нужно 10 ГиБ с записью с одного узла класса `fast`». Под ссылается на заявку по имени и не знает, какой диск за ней стоит. Привязанная заявка держит свой PV, пока её не удалят, и под, пересозданный на другом узле, получает тот же диск.',
    'A PersistentVolumeClaim, or PVC, is an application’s request for a disk in its own namespace: “I need 10 GiB writable from one node, class `fast`”. A pod refers to the claim by name and does not know which disk stands behind it. A bound claim holds its PV until it is deleted, and a pod recreated on another node gets the same disk.',
  ], { ru: ['заявка', 'заявки', 'заявку', 'заявкой', 'заявке', 'заявок'], en: ['claim', 'claims', 'PVCs'] }),
  c('deep.pv-binder', 'deep.pv-pvc', ['контроллер томов', 'persistent volume controller'], [
    'Контроллер томов в kube-controller-manager связывает заявки с дисками. Для каждой заявки без диска он ищет свободный PV того же класса, с нужными режимами доступа и не меньше запрошенного размера, выбирает самый маленький из подходящих и записывает ссылки в обе стороны: `spec.volumeName` в заявку и `spec.claimRef` в PV. Связь один к одному: один PV достаётся только одной заявке.',
    'The persistent volume controller in kube-controller-manager binds claims to disks. For every claim without a disk it looks for a free PV of the same class, with the right access modes and no smaller than requested, picks the smallest that fits and writes the references both ways: `spec.volumeName` into the claim and `spec.claimRef` into the PV. The binding is one to one: a PV goes to only one claim.',
  ]),
  c('deep.access-mode', 'deep.pv-pvc', ['режим доступа', 'access mode'], [
    'Режим доступа говорит, со скольких узлов том можно смонтировать одновременно. `ReadWriteOnce` — на запись с одного узла, но несколько подов этого узла могут писать вместе. `ReadOnlyMany` — на чтение со многих узлов, `ReadWriteMany` — на запись со многих узлов, как у сетевой файловой системы. `ReadWriteOncePod` — на запись только одним подом во всём кластере. Какие режимы доступны, решает система хранения: блочные диски облаков обычно не поддерживают `ReadWriteMany`.',
    'An access mode says from how many nodes a volume can be mounted at once. `ReadWriteOnce` is writable from one node, though several pods of that node may write together. `ReadOnlyMany` is readable from many nodes, `ReadWriteMany` writable from many nodes, like a network filesystem. `ReadWriteOncePod` is writable by one pod only in the whole cluster. Which modes are available depends on the storage system: cloud block disks usually cannot be `ReadWriteMany`.',
  ]),
  c('deep.reclaim-policy', 'deep.pv-pvc', ['политика возврата', 'reclaim policy'], [
    'Политика возврата в поле `persistentVolumeReclaimPolicy` говорит, что сделать с диском, когда удалили его заявку. `Delete` удаляет и PV, и настоящий диск в системе хранения. `Retain` оставляет всё как есть: PV переходит в состояние `Released`, данные целы, но новой заявке он не достанется, пока администратор не уберёт из него старую ссылку `claimRef`.',
    'The reclaim policy in the field `persistentVolumeReclaimPolicy` says what to do with a disk when its claim is deleted. `Delete` deletes both the PV and the real disk in the storage system. `Retain` leaves everything as it is: the PV goes into the state `Released`, the data is intact, but no new claim gets it until an administrator removes the old reference `claimRef` from it.',
  ]),
  // ── dynamic provisioning ──
  c('deep.storageclass', 'deep.storage-class', ['класс хранения (StorageClass)', 'StorageClass'], [
    'StorageClass — объект на весь кластер, который описывает вид дисков: какой провизионер их создаёт, с какими параметрами (тип диска, число копий), что делать с диском после удаления заявки, можно ли его увеличивать и когда его создавать. Заявка называет класс в поле `storageClassName`, а заявка без этого поля получает класс, помеченный аннотацией `storageclass.kubernetes.io/is-default-class`.',
    'A StorageClass is a cluster-wide object that describes a kind of disk: which provisioner creates them, with which parameters (disk type, number of copies), what to do with the disk after the claim is deleted, whether it can be grown and when to create it. A claim names the class in the field `storageClassName`, and a claim without that field gets the class annotated with `storageclass.kubernetes.io/is-default-class`.',
  ], { ru: ['класса хранения', 'классу хранения', 'классом хранения', 'классы хранения'], en: ['storage class', 'storage classes'] }),
  c('deep.provisioner', 'deep.storage-class', ['провизионер', 'provisioner'], [
    'Провизионер — программа, которая создаёт диски по заявкам. Она следит за заявками своего класса, для которых нет готового PV, создаёт диск в системе хранения и PV для него, а контроллер томов привязывает заявку к этому PV. У драйверов CSI провизионер — вспомогательный контейнер external-provisioner, и имя провизионера в классе совпадает с именем драйвера.',
    'A provisioner is a program that creates disks for claims. It watches the claims of its class that have no ready PV, creates a disk in the storage system and a PV for it, and the volume controller binds the claim to that PV. For CSI drivers the provisioner is the sidecar container external-provisioner, and the provisioner’s name in the class is the driver’s name.',
  ]),
  c('deep.volume-expansion', 'deep.storage-class', ['расширение тома', 'volume expansion'], [
    'Расширение тома: если в классе стоит `allowVolumeExpansion: true`, запрос привязанной заявки можно увеличить, и диск вырастет. Сначала система хранения увеличивает сам диск, потом kubelet на узле пода увеличивает файловую систему, и только после этого новый размер появляется в `status.capacity` заявки. Уменьшить том нельзя.',
    'Volume expansion: if the class has `allowVolumeExpansion: true`, the request of a bound claim can be raised, and the disk grows. First the storage system grows the disk itself, then the kubelet on the pod’s node grows the filesystem, and only after that the new size appears in the claim’s `status.capacity`. A volume cannot be shrunk.',
  ]),
  c('deep.volume-claim-template', 'deep.storage-class', ['шаблон заявки StatefulSet', 'volume claim template'], [
    'Шаблон заявки в поле `volumeClaimTemplates` StatefulSet описывает заявку, которую контроллер создаёт для каждого пода отдельно, с именем `<шаблон>-<имя StatefulSet>-<номер>`, например `data-db-0`. Под с тем же номером после пересоздания получает ту же заявку и те же данные. При уменьшении числа реплик заявки по умолчанию не удаляются.',
    'A claim template in the field `volumeClaimTemplates` of a StatefulSet describes a claim that the controller creates for every pod separately, named `<template>-<StatefulSet name>-<ordinal>`, for example `data-db-0`. A pod with the same ordinal gets the same claim and the same data after it is recreated. When replicas are scaled down, the claims are not deleted by default.',
  ]),
  // ── CSI ──
  c('deep.csi', 'deep.csi-inside', ['CSI', 'CSI'], [
    'CSI (Container Storage Interface) — общий стандарт, по которому оркестратор говорит с системой хранения. Это набор вызовов gRPC по сокету: `CreateVolume`, `ControllerPublishVolume`, `NodeStageVolume`, `NodePublishVolume`, `CreateSnapshot` и другие. Драйвер CSI выполняет их на языке своей системы хранения, поэтому новое хранилище подключают к Kubernetes, не меняя сам Kubernetes.',
    'CSI (Container Storage Interface) is a common standard by which an orchestrator talks to a storage system. It is a set of gRPC calls over a socket: `CreateVolume`, `ControllerPublishVolume`, `NodeStageVolume`, `NodePublishVolume`, `CreateSnapshot` and others. A CSI driver performs them in its storage system’s language, so a new storage system is connected to Kubernetes without changing Kubernetes itself.',
  ]),
  c('deep.csi-controller', 'deep.csi-inside', ['контроллерная часть драйвера CSI', 'CSI controller plugin'], [
    'Контроллерная часть драйвера CSI работает одним подом (Deployment или StatefulSet) на кластер и говорит с API системы хранения: создаёт и удаляет диски, подключает их к узлам и отключает, снимает снимки, увеличивает диски. Рядом с драйвером в её поде работают вспомогательные контейнеры, которые следят за объектами Kubernetes и вызывают драйвер.',
    'The controller part of a CSI driver runs as one pod (a Deployment or StatefulSet) per cluster and talks to the storage system’s API: it creates and deletes disks, attaches them to nodes and detaches them, takes snapshots, grows disks. Beside the driver in its pod run sidecar containers that watch Kubernetes objects and call the driver.',
  ]),
  c('deep.csi-node', 'deep.csi-inside', ['узловой плагин CSI', 'CSI node plugin'], [
    'Узловой плагин CSI работает на каждом узле подом DaemonSet и выполняет вызовы `NodeStageVolume` и `NodePublishVolume`: форматирует подключённое устройство, монтирует его в общий каталог узла и подключает в каталог тома пода. Вызывает его kubelet по сокету в `/var/lib/kubelet/plugins/`. Плагин работает в поде, поэтому его каталоги подключены с распространением монтирований `Bidirectional`, чтобы монтирования выходили на узел.',
    'The CSI node plugin runs on every node as a DaemonSet pod and serves the calls `NodeStageVolume` and `NodePublishVolume`: it formats the attached device, mounts it at the node-wide directory and puts it into the pod’s volume directory. The kubelet calls it over a socket in `/var/lib/kubelet/plugins/`. The plugin runs in a pod, so its directories are mounted with `Bidirectional` mount propagation, for its mounts to reach the node.',
  ]),
  c('deep.csi-sidecar', 'deep.csi-inside', ['вспомогательные контейнеры CSI', 'CSI sidecars'], [
    'Вспомогательные контейнеры CSI из проекта kubernetes-csi переводят объекты Kubernetes в вызовы драйвера. external-provisioner вызывает `CreateVolume` по новой заявке, external-attacher — `ControllerPublishVolume` по объекту VolumeAttachment, external-resizer — `ControllerExpandVolume` по выросшей заявке, а csi-snapshotter из проекта external-snapshotter — `CreateSnapshot` по снимку. В поде драйвера эти контейнеры называются `csi-provisioner`, `csi-attacher`, `csi-resizer` и `csi-snapshotter`. На узле node-driver-registrar регистрирует сокет драйвера у kubelet.',
    'The CSI sidecar containers of the kubernetes-csi project turn Kubernetes objects into driver calls. external-provisioner calls `CreateVolume` for a new claim, external-attacher calls `ControllerPublishVolume` for a VolumeAttachment object, external-resizer calls `ControllerExpandVolume` for a grown claim, and the csi-snapshotter sidecar (from the external-snapshotter project) calls `CreateSnapshot` for a snapshot. In the driver’s pod these containers are named `csi-provisioner`, `csi-attacher`, `csi-resizer` and `csi-snapshotter`. On the node, node-driver-registrar registers the driver’s socket with the kubelet.',
  ]),
  c('deep.volume-attachment', 'deep.csi-inside', ['VolumeAttachment', 'VolumeAttachment'], [
    'VolumeAttachment — объект на весь кластер с просьбой «подключи этот диск к этому узлу». Его создаёт контроллер подключений в kube-controller-manager, когда под с диском драйвера, которому нужно подключение (`attachRequired: true`), назначен на узел. external-attacher выполняет подключение и ставит в объекте `status.attached: true`, а kubelet до этого диск не монтирует.',
    'A VolumeAttachment is a cluster-wide object with the request “attach this disk to this node”. The attach/detach controller in kube-controller-manager creates it when a pod with a disk of a driver that needs attaching (`attachRequired: true`) is assigned to a node. external-attacher performs the attach and sets `status.attached: true` in the object, and the kubelet does not mount the disk before that.',
  ]),
  c('deep.node-stage', 'deep.csi-inside', ['NodeStage и NodePublish', 'NodeStage and NodePublish'], [
    'Монтирование диска CSI на узле идёт в два шага. `NodeStageVolume` готовит диск для всего узла: при необходимости создаёт файловую систему и монтирует её в общий каталог `…/plugins/kubernetes.io/csi/<драйвер>/<хеш>/globalmount`. `NodePublishVolume` подключает этот каталог через bind mount в каталог тома пода `/var/lib/kubelet/pods/<UID>/volumes/kubernetes.io~csi/<PV>/mount`. Первый шаг драйвер может не поддерживать.',
    'Mounting a CSI disk on a node takes two steps. `NodeStageVolume` prepares the disk for the whole node: it makes a filesystem if needed and mounts it at the node-wide directory `…/plugins/kubernetes.io/csi/<driver>/<hash>/globalmount`. `NodePublishVolume` bind-mounts that directory into the pod’s volume directory `/var/lib/kubelet/pods/<UID>/volumes/kubernetes.io~csi/<PV>/mount`. A driver may not support the first step.',
  ]),
  // ── topology ──
  c('deep.volume-topology', 'deep.volume-topology', ['топология томов', 'volume topology'], [
    'Топология томов — сведения о том, с каких узлов диск доступен. В PV они записаны полем `nodeAffinity`: например, метка `topology.kubernetes.io/zone` равна `eu-1a` или имя узла равно `worker-1`. Планировщик ставит под с таким диском только на подходящие узлы, а если таких нет, пишет событие `didn\'t match PersistentVolume\'s node affinity`.',
    'Volume topology describes which nodes can reach a disk. In a PV it is written in the field `nodeAffinity`: for example, the label `topology.kubernetes.io/zone` equals `eu-1a`, or the node name equals `worker-1`. The scheduler places a pod with such a disk only on fitting nodes, and if there are none, it writes the event `didn\'t match PersistentVolume\'s node affinity`.',
  ]),
  c('deep.wffc', 'deep.volume-topology', ['WaitForFirstConsumer', 'WaitForFirstConsumer'], [
    '`WaitForFirstConsumer` — режим привязки класса хранения (`volumeBindingMode`), при котором диск создаётся не по заявке, а по первому поду с этой заявкой. Планировщик выбирает узел с учётом всех требований пода, пишет его в аннотацию заявки `volume.kubernetes.io/selected-node`, и провизионер создаёт диск там. Противоположный режим `Immediate` создаёт диск сразу.',
    '`WaitForFirstConsumer` is a storage class binding mode (`volumeBindingMode`) in which the disk is created not for the claim but for the first pod with that claim. The scheduler chooses a node with all of the pod’s requirements in mind, writes it into the claim’s annotation `volume.kubernetes.io/selected-node`, and the provisioner creates the disk there. The opposite mode `Immediate` creates the disk at once.',
  ]),
  // ── snapshots ──
  c('deep.volume-snapshot', 'deep.volume-snapshots', ['снимок тома (VolumeSnapshot)', 'VolumeSnapshot'], [
    'VolumeSnapshot — просьба в пространстве имён снять снимок заявки: состояние её диска на одно мгновение. Снимок создаёт драйвер CSI в системе хранения, обычно без копирования данных, и когда он готов, в состоянии объекта появляется `readyToUse: true`. Из снимка создают новую заявку с полем `dataSource`, которое на него ссылается.',
    'A VolumeSnapshot is a request in a namespace to snapshot a claim: its disk’s state at one instant. The CSI driver creates the snapshot in the storage system, usually without copying data, and when it is ready the object’s status shows `readyToUse: true`. A new claim is created from the snapshot with a `dataSource` field referring to it.',
  ], { ru: ['снимок', 'снимка', 'снимки', 'снимков', 'снимком'], en: ['snapshot', 'snapshots'] }),
  c('deep.snapshot-content', 'deep.volume-snapshots', ['VolumeSnapshotContent', 'VolumeSnapshotContent'], [
    'VolumeSnapshotContent — объект на весь кластер, за которым стоит настоящий снимок в системе хранения, с его идентификатором в поле `status.snapshotHandle`. С VolumeSnapshot он связан так же, как PV с заявкой: контроллер снимков создаёт пару и записывает ссылки в обе стороны.',
    'A VolumeSnapshotContent is a cluster-wide object backed by the real snapshot in the storage system, with its identifier in the field `status.snapshotHandle`. It is bound to a VolumeSnapshot the way a PV is bound to a claim: the snapshot controller creates the pair and writes the references both ways.',
  ]),
  c('deep.snapshot-class', 'deep.volume-snapshots', ['VolumeSnapshotClass', 'VolumeSnapshotClass'], [
    'VolumeSnapshotClass — класс снимков: какой драйвер их снимает, с какими параметрами и что делать со снимком в системе хранения, когда удаляют его объект (`deletionPolicy: Delete` или `Retain`). Снимок называет класс в поле `volumeSnapshotClassName`.',
    'A VolumeSnapshotClass is a class of snapshots: which driver takes them, with which parameters and what to do with the snapshot in the storage system when its object is deleted (`deletionPolicy: Delete` or `Retain`). A snapshot names the class in the field `volumeSnapshotClassName`.',
  ]),
  c('deep.group-snapshot', 'deep.volume-snapshots', ['групповой снимок', 'group snapshot'], [
    'VolumeGroupSnapshot снимает несколько заявок, выбранных по метке, в одну точку времени: драйвер ставит запись на всех томах на паузу на одно мгновение. Это нужно приложениям, которые держат связанные данные на нескольких томах, например данные базы и её журнал. API групповых снимков называется `groupsnapshot.storage.k8s.io/v1` и считается стабильным начиная с Kubernetes 1.36.',
    'A VolumeGroupSnapshot takes several claims selected by label at one point in time: the driver pauses writing on all the volumes for one instant. Applications that keep related data on several volumes need it, for example a database’s data and its log. The group snapshot API is `groupsnapshot.storage.k8s.io/v1`, generally available since Kubernetes 1.36.',
  ]),
  c('deep.crash-consistent', 'deep.volume-snapshots', ['согласованность на момент сбоя', 'crash consistency'], [
    'Снимок согласован на момент сбоя, если на нём то же, что осталось бы на диске при внезапном выключении питания: всё, что приложение успело записать на диск, и ничего из того, что оно держало в памяти. Базы данных восстанавливаются после такого состояния по своему журналу. Согласованность на уровне приложения требует ещё сбросить данные из памяти перед съёмкой.',
    'A snapshot is crash-consistent if it holds what would remain on the disk after a sudden power cut: everything the application had written to disk, and nothing it kept in memory. Databases recover from such a state by their log. Application consistency also requires flushing the data from memory before the snapshot.',
  ]),
  // ── backups ──
  c('deep.velero', 'deep.velero-backup', ['Velero', 'Velero'], [
    'Velero — программа резервного копирования для Kubernetes. Через API она читает объекты выбранных пространств имён, складывает их вместе с данными томов в хранилище объектов вне кластера и восстанавливает их в этот или другой кластер. Копии, восстановления и расписания — её собственные объекты `Backup`, `Restore` и `Schedule` в пространстве имён `velero`, а работает с ними команда `velero`.',
    'Velero is a backup program for Kubernetes. Through the API it reads the objects of chosen namespaces, puts them together with the volumes’ data into an object store outside the cluster and restores them into this or another cluster. Backups, restores and schedules are its own objects `Backup`, `Restore` and `Schedule` in the namespace `velero`, and the `velero` command works with them.',
  ]),
  c('deep.backup-location', 'deep.velero-backup', ['место хранения копий', 'backup storage location'], [
    'Место хранения копий (BackupStorageLocation) — объект Velero с адресом хранилища объектов, куда кладутся копии: провайдер (S3, Azure, GCS), корзина, адрес и ключи доступа. Хранилище должно быть вне кластера, который защищают: иначе потеря кластера унесёт и копии.',
    'A backup storage location (BackupStorageLocation) is a Velero object with the address of the object store that backups go to: the provider (S3, Azure, GCS), the bucket, the endpoint and the access keys. The store must be outside the cluster being protected: otherwise losing the cluster takes the backups with it.',
  ]),
  c('deep.fs-backup', 'deep.velero-backup', ['копирование томов через файловую систему', 'file system backup'], [
    'Копирование через файловую систему — способ Velero сохранить данные тома без снимков: агент node-agent на узле пода читает файлы тома из каталога пода и кладёт их в хранилище объектов программой Kopia. Включается флагом `--default-volumes-to-fs-backup` или аннотацией пода `backup.velero.io/backup-volumes`. Работает с любым томом, но файлы работающего приложения копируются не в одно мгновение.',
    'File system backup is Velero’s way to save a volume’s data without snapshots: the node-agent on the pod’s node reads the volume’s files from the pod directory and puts them into the object store with the program Kopia. It is turned on with the flag `--default-volumes-to-fs-backup` or the pod annotation `backup.velero.io/backup-volumes`. It works with any volume, but a running application’s files are not copied at one instant.',
  ]),
];
