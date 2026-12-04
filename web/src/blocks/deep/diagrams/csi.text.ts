// Words of deep.d.csi. Russian card texts marked `src` follow the lead's
// entities.ru.md of module 6; everything else in Russian is the builder's draft.
import type { ItemText } from './engine/types';

const DRV = 'hostpath.csi.k8s.io';
// The sample driver runs as the StatefulSet csi-hostpathplugin in namespace default (csi-driver-host-path v1.19.0).
const POD = 'csi-hostpathplugin-0';
const POD_CONTAINERS = `kubectl get pod ${POD} -o jsonpath='{.spec.containers[*].name}'`;

export const text: Record<string, ItemText> = {
  // ── groups ──
  cp: {
    label: { ru: 'Объекты API', en: 'API objects' },
    what: {
      ru: 'Объекты, которые хранятся в etcd и меняются через API-сервер. По ним программы драйвера узнают, что от них нужно: создать диск, подключить его к узлу, увеличить или снять снимок.',
      en: 'Objects kept in etcd and changed through the API server. From them the driver’s programs learn what is wanted of them: create a disk, attach it to a node, grow it or snapshot it.',
    },
    who: { ru: 'Объекты создают пользователи, контроллеры kube-controller-manager и сами программы драйвера.', en: 'Users, the controllers of kube-controller-manager and the driver’s programs themselves create the objects.' },
    see: ['kubectl get pvc,pv,volumeattachment,csidriver,csinode'],
  },
  ctrl: {
    label: { ru: 'Под контроллерной части драйвера', en: 'The controller pod of the driver' },
    src: 'Контроллерная часть драйвера CSI',
    what: {
      ru: 'Контроллерная часть драйвера CSI работает одним подом на кластер и говорит с API системы хранения: создаёт и удаляет диски, подключает их к узлам, увеличивает их и снимает снимки. Рядом с драйвером в этом поде работают вспомогательные контейнеры, которые следят за объектами Kubernetes и вызывают драйвер по общему сокету.',
      en: 'The controller part of a CSI driver runs as one pod per cluster and talks to the storage system’s API: it creates and deletes disks, attaches them to nodes, grows them and takes snapshots. Beside the driver, sidecar containers in this pod watch Kubernetes objects and call the driver over a shared socket.',
    },
    who: { ru: 'Deployment или StatefulSet из манифестов драйвера.', en: 'A Deployment or StatefulSet from the driver’s manifests.' },
    see: [POD_CONTAINERS],
  },
  onePod: {
    label: { ru: 'Учебный драйвер держит обе части в одном поде', en: 'The sample driver keeps both parts in one pod' },
    sub: POD,
    what: {
      ru: 'У учебного драйвера ' + DRV + ' контроллерная часть и узловой плагин работают в одном поде ' + POD + ': в нём и сам драйвер, и все вспомогательные контейнеры, и node-driver-registrar. У драйверов для настоящих кластеров контроллерная часть работает в Deployment или StatefulSet, а узловой плагин — в DaemonSet с подом на каждом узле, как на схеме.',
      en: 'The sample driver ' + DRV + ' runs its controller part and its node plugin in one pod, ' + POD + ': it holds the driver itself, all the sidecars and node-driver-registrar. Drivers for real clusters run the controller part in a Deployment or StatefulSet and the node plugin in a DaemonSet with a pod on every node, as the diagram shows.',
    },
    who: { ru: 'StatefulSet csi-hostpathplugin в пространстве имён default из манифестов проекта csi-driver-host-path.', en: 'The StatefulSet csi-hostpathplugin in namespace default, from the manifests of the csi-driver-host-path project.' },
    see: [POD_CONTAINERS, 'kubectl get statefulset csi-hostpathplugin'],
  },
  node: {
    label: { ru: 'Узел worker-1', en: 'Node worker-1' },
    what: {
      ru: 'Узел, на который назначен под с диском. Здесь kubelet вызывает узловой плагин, а диск монтируется в каталоги узла и попадает в контейнер.',
      en: 'The node the pod with the disk is assigned to. Here the kubelet calls the node plugin, and the disk is mounted into the node’s directories and reaches the container.',
    },
    who: { ru: 'Узел регистрирует kubelet.', en: 'The kubelet registers the node.' },
    see: ['kubectl get node worker-1 -o wide'],
  },

  // ── API objects ──
  pvc: {
    label: 'PVC data',
    sub: { ru: 'заявка на диск', en: 'a claim for a disk' },
    src: 'PersistentVolumeClaim (PVC)',
    what: {
      ru: 'Заявка приложения на диск называет размер, режим доступа и класс хранения. Пока у неё нет диска, её подхватывает csi-provisioner того драйвера, который назван в классе.',
      en: 'An application’s request for a disk: size, access mode and storage class. While it has no disk, the csi-provisioner of the driver named in the class picks it up.',
    },
    who: { ru: 'Владелец приложения или шаблон заявки StatefulSet.', en: 'The application owner or a StatefulSet claim template.' },
    see: ['kubectl get pvc data', 'kubectl describe pvc data'],
  },
  pv: {
    label: 'PV pvc-…',
    sub: { ru: 'описание созданного диска', en: 'describes the created disk' },
    src: 'PersistentVolume (PV)',
    what: {
      ru: 'Объект на весь кластер, который описывает один настоящий диск. В поле `spec.csi` записаны имя драйвера и идентификатор диска (`volumeHandle`), который драйвер вернул из CreateVolume.',
      en: 'A cluster-wide object that describes one real disk. The field `spec.csi` holds the driver’s name and the disk’s identifier (`volumeHandle`) that the driver returned from CreateVolume.',
    },
    who: { ru: 'csi-provisioner после успешного CreateVolume.', en: 'csi-provisioner after a successful CreateVolume.' },
    see: ["kubectl get pv -o custom-columns=NAME:.metadata.name,HANDLE:.spec.csi.volumeHandle"],
  },
  va: {
    label: 'VolumeAttachment',
    sub: 'csi-<sha256>',
    src: 'VolumeAttachment',
    what: {
      ru: 'Объект на весь кластер с просьбой «подключи этот диск к этому узлу». Когда csi-attacher выполнит подключение, он ставит в объекте `status.attached: true`, и только после этого kubelet начинает монтировать диск.',
      en: 'A cluster-wide object with the request “attach this disk to this node”. When csi-attacher has done the attaching, it sets `status.attached: true` in the object, and only then does the kubelet start mounting the disk.',
    },
    who: { ru: 'Контроллер подключений в kube-controller-manager, если драйверу нужно подключение (`attachRequired: true`).', en: 'The attach/detach controller in kube-controller-manager, if the driver needs attaching (`attachRequired: true`).' },
    see: ['kubectl get volumeattachment'],
  },
  adc: {
    label: 'kube-controller-manager',
    sub: { ru: 'контроллер подключений', en: 'attach/detach controller' },
    what: {
      ru: 'Контроллер подключений замечает под с диском, назначенный на узел, и создаёт для пары «диск и узел» объект VolumeAttachment. Когда под уходит с узла, он удаляет этот объект, и диск отключается.',
      en: 'The attach/detach controller notices a pod with a disk assigned to a node and creates a VolumeAttachment object for the pair “disk and node”. When the pod leaves the node, it deletes the object, and the disk is detached.',
    },
    who: { ru: 'Компонент управляющего слоя Kubernetes.', en: 'A component of the Kubernetes control plane.' },
    see: ['kubectl -n kube-system logs -l component=kube-controller-manager | grep -i attach'],
  },
  sc: {
    label: 'StorageClass',
    sub: 'csi-hostpath-sc',
    src: 'StorageClass',
    what: {
      ru: 'Класс хранения называет провизионер (имя драйвера CSI) и параметры, которые csi-provisioner передаёт в CreateVolume. По полю `provisioner` каждый csi-provisioner узнаёт свои заявки.',
      en: 'The storage class names the provisioner (the CSI driver’s name) and the parameters csi-provisioner passes into CreateVolume. By the `provisioner` field each csi-provisioner recognises its own claims.',
    },
    who: { ru: 'Администратор кластера или манифесты драйвера.', en: 'The cluster administrator or the driver’s manifests.' },
    see: ['kubectl get storageclass csi-hostpath-sc -o yaml'],
  },
  csidriver: {
    label: 'CSIDriver',
    sub: DRV,
    what: {
      ru: 'Объект, которым драйвер рассказывает о себе кластеру. Поле `attachRequired` говорит, нужен ли шаг подключения и объект VolumeAttachment, а `podInfoOnMount` — передавать ли драйверу имя и пространство имён пода.',
      en: 'The object by which the driver describes itself to the cluster. The field `attachRequired` says whether the attach step and a VolumeAttachment are needed, and `podInfoOnMount` whether the driver gets the pod’s name and namespace.',
    },
    who: { ru: 'Манифесты драйвера при установке.', en: 'The driver’s manifests at installation.' },
    see: [`kubectl get csidriver ${DRV} -o yaml`],
  },
  csinode: {
    label: 'CSINode',
    sub: 'worker-1',
    what: {
      ru: 'Список драйверов CSI, зарегистрированных на узле, с идентификатором узла для каждого драйвера и ключами топологии, по которым планировщик понимает, где драйвер может создать диск.',
      en: 'The list of CSI drivers registered on the node, with the node’s identifier for each driver and the topology keys from which the scheduler learns where the driver can create a disk.',
    },
    who: { ru: 'kubelet, когда узловой плагин регистрируется на узле.', en: 'The kubelet, when a node plugin registers on the node.' },
    see: ['kubectl get csinode worker-1 -o yaml'],
  },

  // ── the controller pod ──
  provisioner: {
    label: 'csi-provisioner',
    sub: { ru: 'следит за заявками своего класса и создаёт для них диски', en: 'watches claims of its class and creates disks for them' },
    src: 'Вспомогательные контейнеры CSI',
    what: {
      ru: 'Вспомогательный контейнер, который видит новую заявку класса своего драйвера, вызывает CreateVolume и по ответу создаёт PV. Это и есть провизионер из урока о классах хранения. При удалении заявки с политикой `Delete` он вызывает DeleteVolume.',
      en: 'A sidecar that sees a new claim of its driver’s class, calls CreateVolume and creates a PV from the answer. It is the provisioner of the storage class lesson. When a claim with the `Delete` policy is deleted, it calls DeleteVolume.',
    },
    who: { ru: 'Контейнер csi-provisioner в поде контроллерной части; программа из проекта external-provisioner сообщества kubernetes-csi.', en: 'The csi-provisioner container in the controller pod; the program comes from the external-provisioner project of kubernetes-csi.' },
    see: ['kubectl logs csi-hostpathplugin-0 -c csi-provisioner'],
  },
  attacher: {
    label: 'csi-attacher',
    sub: { ru: 'подключает диск к узлу', en: 'attaches the disk to a node' },
    what: {
      ru: 'Следит за объектами VolumeAttachment своего драйвера, вызывает ControllerPublishVolume и отмечает в объекте `attached: true`. Для облачного диска это подключение диска к виртуальной машине узла.',
      en: 'Watches the VolumeAttachment objects of its driver, calls ControllerPublishVolume and marks `attached: true` in the object. For a cloud disk this is attaching the disk to the node’s virtual machine.',
    },
    who: { ru: 'Контейнер csi-attacher; программа из проекта external-attacher сообщества kubernetes-csi.', en: 'The csi-attacher container; the program comes from the external-attacher project of kubernetes-csi.' },
    see: ['kubectl logs csi-hostpathplugin-0 -c csi-attacher'],
  },
  resizer: {
    label: 'csi-resizer',
    sub: { ru: 'увеличивает диск по заявке', en: 'grows the disk for a claim' },
    what: {
      ru: 'Замечает, что в привязанной заявке подняли запрошенный размер, и вызывает ControllerExpandVolume. Файловую систему на узле потом растягивает kubelet через узловой плагин.',
      en: 'Notices that the requested size of a bound claim was raised and calls ControllerExpandVolume. The kubelet then grows the filesystem on the node through the node plugin.',
    },
    who: { ru: 'Контейнер csi-resizer; программа из проекта external-resizer сообщества kubernetes-csi.', en: 'The csi-resizer container; the program comes from the external-resizer project of kubernetes-csi.' },
    see: ['kubectl logs csi-hostpathplugin-0 -c csi-resizer'],
  },
  snapshotter: {
    label: 'csi-snapshotter',
    sub: { ru: 'снимает снимки томов', en: 'takes volume snapshots' },
    what: {
      ru: 'Следит за объектами VolumeSnapshotContent своего драйвера, вызывает CreateSnapshot и записывает идентификатор снимка в объект. Связывает VolumeSnapshot с VolumeSnapshotContent отдельный контроллер снимков.',
      en: 'Watches the VolumeSnapshotContent objects of its driver, calls CreateSnapshot and writes the snapshot’s identifier into the object. A separate snapshot controller binds a VolumeSnapshot to its VolumeSnapshotContent.',
    },
    who: { ru: 'Контейнер csi-snapshotter; программа из проекта external-snapshotter сообщества kubernetes-csi, в который входит и контроллер снимков.', en: 'The csi-snapshotter container; the program comes from the external-snapshotter project of kubernetes-csi, which also holds the snapshot controller.' },
    see: ['kubectl logs csi-hostpathplugin-0 -c csi-snapshotter'],
  },
  driverC: {
    label: { ru: 'драйвер CSI', en: 'CSI driver' },
    sub: { ru: 'контроллерная часть', en: 'controller part' },
    src: 'CSI',
    what: {
      ru: 'Сам драйвер ничего не знает об объектах Kubernetes: он слушает сокет gRPC и выполняет вызовы CSI на языке своей системы хранения. Вспомогательные контейнеры пода обращаются к нему по сокету в общем каталоге `/csi`.',
      en: 'The driver itself knows nothing about Kubernetes objects: it listens on a gRPC socket and performs CSI calls in its storage system’s language. The pod’s sidecars reach it over a socket in the shared directory `/csi`.',
    },
    who: { ru: 'Поставщик системы хранения; здесь учебный драйвер ' + DRV + '.', en: 'The storage vendor; here the training driver ' + DRV + '.' },
    see: ['kubectl logs csi-hostpathplugin-0 -c hostpath'],
  },

  // ── the node ──
  registrar: {
    label: 'node-driver-registrar',
    sub: { ru: 'сообщает kubelet, где сокет', en: 'tells the kubelet the socket' },
    what: {
      ru: 'Вспомогательный контейнер в поде узлового плагина. Он кладёт свой сокет в `/var/lib/kubelet/plugins_registry/`, kubelet находит его там и узнаёт, по какому сокету вызывать драйвер.',
      en: 'A sidecar in the node plugin’s pod. It places its socket into `/var/lib/kubelet/plugins_registry/`, the kubelet finds it there and learns which socket to call the driver on.',
    },
    who: { ru: 'Проект kubernetes-csi; контейнер DaemonSet узлового плагина.', en: 'The kubernetes-csi project; a container of the node plugin’s DaemonSet.' },
    see: ['ls /var/lib/kubelet/plugins_registry/'],
  },
  kubelet: {
    label: 'kubelet',
    sub: { ru: 'монтирует диски подов своего узла', en: 'mounts disks of its node’s pods' },
    what: {
      ru: 'Агент узла. Для пода с диском CSI он ждёт отметки `attached` в VolumeAttachment, затем вызывает у узлового плагина NodeStageVolume и NodePublishVolume и только потом просит containerd запустить контейнер.',
      en: 'The node agent. For a pod with a CSI disk it waits for the `attached` mark in the VolumeAttachment, then calls NodeStageVolume and NodePublishVolume on the node plugin, and only then asks containerd to start the container.',
    },
    who: { ru: 'systemd запускает kubelet на каждом узле.', en: 'systemd starts the kubelet on every node.' },
    see: ['journalctl -u kubelet | grep -i csi'],
  },
  nodePlugin: {
    label: { ru: 'драйвер CSI: узловой плагин', en: 'CSI driver: node plugin' },
    sub: { ru: 'под DaemonSet на каждом узле', en: 'a DaemonSet pod on every node' },
    src: 'Узловой плагин CSI',
    what: {
      ru: 'Узловой плагин выполняет вызовы NodeStageVolume и NodePublishVolume: форматирует подключённое устройство, монтирует его в общий каталог узла и подключает в каталог тома пода. Его каталоги смонтированы с `mountPropagation: Bidirectional`, чтобы монтирования из его пода были видны на узле.',
      en: 'The node plugin serves NodeStageVolume and NodePublishVolume: it formats the attached device, mounts it at the node-wide directory and puts it into the pod’s volume directory. Its directories are mounted with `mountPropagation: Bidirectional`, so that mounts made in its pod are visible on the node.',
    },
    who: { ru: 'DaemonSet из манифестов драйвера.', en: 'A DaemonSet from the driver’s manifests.' },
    see: ['ls /var/lib/kubelet/plugins/' + DRV + '/'],
  },
  globalmount: {
    label: 'globalmount',
    sub: { ru: 'общий каталог диска на узле', en: 'the disk’s node-wide directory' },
    src: 'NodeStage и NodePublish',
    what: {
      ru: 'Каталог `/var/lib/kubelet/plugins/kubernetes.io/csi/' + DRV + '/<хеш>/globalmount`, куда NodeStageVolume монтирует файловую систему диска один раз на весь узел.',
      en: 'The directory `/var/lib/kubelet/plugins/kubernetes.io/csi/' + DRV + '/<hash>/globalmount`, where NodeStageVolume mounts the disk’s filesystem once for the whole node.',
    },
    who: { ru: 'Путь выбирает kubelet, монтирует узловой плагин.', en: 'The kubelet chooses the path, the node plugin mounts it.' },
    see: ['findmnt | grep globalmount'],
  },
  podDir: {
    label: { ru: 'каталог тома пода', en: 'pod volume directory' },
    sub: 'pods/<UID>/volumes/…/mount',
    src: 'Каталог пода',
    what: {
      ru: 'Каталог `/var/lib/kubelet/pods/<UID пода>/volumes/kubernetes.io~csi/<имя PV>/mount`. NodePublishVolume подключает в него общий каталог globalmount через bind mount, отдельно для каждого пода.',
      en: 'The directory `/var/lib/kubelet/pods/<pod UID>/volumes/kubernetes.io~csi/<PV name>/mount`. NodePublishVolume bind-mounts the node-wide globalmount directory into it, separately for every pod.',
    },
    who: { ru: 'Путь выбирает kubelet, монтирует узловой плагин.', en: 'The kubelet chooses the path, the node plugin mounts it.' },
    see: ['findmnt | grep kubernetes.io~csi'],
  },
  container: {
    label: { ru: 'контейнер приложения', en: 'application container' },
    sub: { ru: 'видит диск в /data', en: 'sees the disk at /data' },
    what: {
      ru: 'Контейнер видит только `/data`: контейнерная среда сделала ещё один bind mount каталога тома пода в пространство имён MNT контейнера.',
      en: 'The container sees only `/data`: the runtime made one more bind mount of the pod’s volume directory into the container’s MNT namespace.',
    },
    who: { ru: 'containerd по просьбе kubelet.', en: 'containerd at the kubelet’s request.' },
    see: ['kubectl exec web -- findmnt /data'],
  },

  // ── edges ──
  eWatchPvc: {
    label: { ru: 'следит\nза заявками', en: 'watches\nclaims' },
    what: { ru: 'csi-provisioner следит за заявками без диска, у которых класс называет его драйвер.', en: 'csi-provisioner watches claims without a disk whose class names its driver.' },
    who: { ru: 'csi-provisioner.', en: 'csi-provisioner.' },
    see: ['kubectl get pvc -A -w'],
  },
  eMakePv: {
    label: { ru: 'создаёт PV', en: 'creates PV' },
    what: { ru: 'Получив ответ CreateVolume, csi-provisioner создаёт PV с идентификатором диска, а контроллер томов привязывает к нему заявку.', en: 'Having got the CreateVolume answer, csi-provisioner creates a PV with the disk’s identifier, and the volume controller binds the claim to it.' },
    who: { ru: 'csi-provisioner.', en: 'csi-provisioner.' },
    see: ['kubectl get pv'],
  },
  eCreate: {
    label: 'CreateVolume',
    what: { ru: 'Вызов CSI «создай диск такого размера с такими параметрами». Драйвер создаёт диск в системе хранения и возвращает его идентификатор.', en: 'The CSI call “create a disk of this size with these parameters”. The driver creates the disk in the storage system and returns its identifier.' },
    who: { ru: 'csi-provisioner вызывает, драйвер выполняет.', en: 'csi-provisioner calls it, the driver performs it.' },
    see: ['kubectl describe pvc data | grep -i provision'],
  },
  eMakeVa: {
    label: { ru: 'создаёт', en: 'creates' },
    what: { ru: 'Контроллер подключений создаёт VolumeAttachment, когда под с диском назначен на узел.', en: 'The attach/detach controller creates a VolumeAttachment when a pod with a disk is assigned to a node.' },
    who: { ru: 'kube-controller-manager.', en: 'kube-controller-manager.' },
    see: ['kubectl get volumeattachment -w'],
  },
  eWatchVa: {
    label: { ru: 'следит за\nподключениями', en: 'watches\nattachments' },
    what: { ru: 'csi-attacher следит за объектами VolumeAttachment своего драйвера и выполняет каждый.', en: 'csi-attacher watches the VolumeAttachment objects of its driver and carries out each one.' },
    who: { ru: 'csi-attacher.', en: 'csi-attacher.' },
    see: ['kubectl get volumeattachment -o wide'],
  },
  ePublishC: {
    label: 'ControllerPublishVolume',
    what: { ru: 'Вызов CSI «подключи этот диск к этому узлу». После него на узле появляется блочное устройство диска.', en: 'The CSI call “attach this disk to this node”. After it the disk’s block device appears on the node.' },
    who: { ru: 'csi-attacher вызывает, драйвер выполняет.', en: 'csi-attacher calls it, the driver performs it.' },
    see: ["kubectl get volumeattachment -o custom-columns=NAME:.metadata.name,ATTACHED:.status.attached"],
  },
  eExpand: {
    label: 'ControllerExpandVolume',
    what: { ru: 'Вызов CSI «увеличь диск до такого размера» в системе хранения.', en: 'The CSI call “grow the disk to this size” in the storage system.' },
    who: { ru: 'csi-resizer вызывает, драйвер выполняет.', en: 'csi-resizer calls it, the driver performs it.' },
    see: ['kubectl describe pvc data | grep -i resiz'],
  },
  eSnap: {
    label: 'CreateSnapshot',
    what: { ru: 'Вызов CSI «сними снимок этого диска». Драйвер возвращает идентификатор снимка.', en: 'The CSI call “snapshot this disk”. The driver returns the snapshot’s identifier.' },
    who: { ru: 'csi-snapshotter вызывает, драйвер выполняет.', en: 'csi-snapshotter calls it, the driver performs it.' },
    see: ['kubectl get volumesnapshotcontent'],
  },
  eRegister: {
    label: { ru: 'регистрирует сокет', en: 'registers the socket' },
    what: { ru: 'node-driver-registrar сообщает kubelet имя драйвера и путь к сокету узлового плагина через каталог `plugins_registry`.', en: 'node-driver-registrar tells the kubelet the driver’s name and the node plugin’s socket path through the `plugins_registry` directory.' },
    who: { ru: 'node-driver-registrar.', en: 'node-driver-registrar.' },
    see: ['ls /var/lib/kubelet/plugins_registry/'],
  },
  eStage: {
    label: 'NodeStageVolume',
    what: { ru: 'Вызов CSI «подготовь диск на узле»: при необходимости создать файловую систему и смонтировать её в globalmount.', en: 'The CSI call “prepare the disk on the node”: make a filesystem if needed and mount it at globalmount.' },
    who: { ru: 'kubelet вызывает, узловой плагин выполняет.', en: 'The kubelet calls it, the node plugin performs it.' },
    see: ['findmnt | grep globalmount'],
  },
  ePublishN: {
    label: 'NodePublishVolume',
    what: { ru: 'Вызов CSI «подключи диск в каталог тома этого пода»: bind mount из globalmount.', en: 'The CSI call “put the disk into this pod’s volume directory”: a bind mount from globalmount.' },
    who: { ru: 'kubelet вызывает, узловой плагин выполняет.', en: 'The kubelet calls it, the node plugin performs it.' },
    see: ['findmnt | grep kubernetes.io~csi'],
  },
  eMount: {
    label: { ru: 'монтирует диск', en: 'mounts the disk' },
    what: { ru: 'По вызову NodeStageVolume узловой плагин монтирует устройство диска в globalmount.', en: 'On NodeStageVolume the node plugin mounts the disk’s device at globalmount.' },
    who: { ru: 'Узловой плагин.', en: 'The node plugin.' },
    see: ['lsblk', 'findmnt | grep globalmount'],
  },
  eBind: {
    label: 'bind mount',
    what: { ru: 'По вызову NodePublishVolume узловой плагин подключает globalmount в каталог тома пода, не монтируя диск второй раз.', en: 'On NodePublishVolume the node plugin bind-mounts globalmount into the pod’s volume directory without mounting the disk a second time.' },
    who: { ru: 'Узловой плагин.', en: 'The node plugin.' },
    see: ['findmnt | grep kubernetes.io~csi'],
  },
  eData: {
    label: { ru: 'bind mount в /data', en: 'bind mount at /data' },
    what: { ru: 'Контейнерная среда подключает каталог тома пода в `/data` внутри пространства имён MNT контейнера.', en: 'The runtime bind-mounts the pod’s volume directory at `/data` inside the container’s MNT namespace.' },
    who: { ru: 'containerd по описанию контейнера от kubelet.', en: 'containerd from the container description sent by the kubelet.' },
    see: ['kubectl exec web -- findmnt /data'],
  },
  eCsiNode: {
    label: { ru: 'обновляет CSINode', en: 'updates CSINode' },
    what: { ru: 'После регистрации драйвера kubelet добавляет его в объект CSINode своего узла вместе с идентификатором узла и ключами топологии.', en: 'After a driver registers, the kubelet adds it to its node’s CSINode object together with the node’s identifier and the topology keys.' },
    who: { ru: 'kubelet.', en: 'The kubelet.' },
    see: ['kubectl get csinode worker-1 -o yaml'],
  },
};
