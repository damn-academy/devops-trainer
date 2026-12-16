// Task "stateful": run a database whose data outlives its pod, from a
// hostDir volume in 2014 to a StatefulSet with claims of a StorageClass and
// volume expansion. Stops and sources: data/tasks-stops.ts. The emulated
// nodes have no volume provisioner, so every stop uses static
// PersistentVolumes. Errors recorded on builds: v1.6 (no apps/v1), v1.11
// (hostPath cannot be resized) and v1.24 (resize accepted, no expander).

import { bi } from '../../../core/i18n';
import type { Goal, Task, TaskCommand, TaskFile } from './types';

const K = 'https://github.com/kubernetes/kubernetes';
const W = 'https://github.com/kubernetes/website/blob';
const db = { app: 'db' };

const podV1beta1: TaskFile = {
  name: 'pod.json',
  body: JSON.stringify({
    kind: 'Pod', apiVersion: 'v1beta1', id: 'db', labels: db,
    desiredState: {
      manifest: {
        version: 'v1beta1', id: 'db',
        volumes: [{ name: 'data', source: { hostDir: { path: '/var/lib/db' } } }],
        containers: [{ name: 'db', image: 'postgres', volumeMounts: [{ name: 'data', mountPath: '/var/lib/postgresql/data' }] }],
      },
    },
  }, null, 2) + '\n',
};

const volumesV1beta3: TaskFile = {
  name: 'volumes.json',
  body: JSON.stringify({
    kind: 'List', apiVersion: 'v1beta3',
    items: [
      { kind: 'PersistentVolume', apiVersion: 'v1beta3', metadata: { name: 'pv-0' }, spec: { capacity: { storage: '1Gi' }, accessModes: ['ReadWriteOnce'], hostPath: { path: '/var/lib/db-0' } } },
      { kind: 'PersistentVolumeClaim', apiVersion: 'v1beta3', metadata: { name: 'data' }, spec: { accessModes: ['ReadWriteOnce'], resources: { requests: { storage: '1Gi' } } } },
    ],
  }, null, 2) + '\n',
};

/** Two static hostPath volumes, one per copy; class only from v1.6 on. */
const pvs = (cls: string | null) => [0, 1].map((i) => `apiVersion: v1
kind: PersistentVolume
metadata:
  name: pv-${i}
spec:
${cls ? `  storageClassName: ${cls}\n` : ''}  capacity:
    storage: 1Gi
  accessModes:
  - ReadWriteOnce
  hostPath:
    path: /var/lib/db-${i}
`).join('---\n');

const storageClass = (expand: boolean) => `apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: local
provisioner: kubernetes.io/no-provisioner
${expand ? 'allowVolumeExpansion: true\n' : ''}`;

const headless = `apiVersion: v1
kind: Service
metadata:
  name: db
spec:
  clusterIP: None
  selector:
    app: db
  ports:
  - port: 5432
`;

const set = (kind: string, apiVersion: string, cls: string | null) => `apiVersion: ${apiVersion}
kind: ${kind}
metadata:
  name: db
spec:
  serviceName: db
  replicas: 2
${apiVersion === 'apps/v1' ? `  selector:
    matchLabels:
      app: db
` : ''}  template:
    metadata:
${kind === 'PetSet' ? `      annotations:
        pod.alpha.kubernetes.io/initialized: "true"
` : ''}      labels:
        app: db
    spec:
      containers:
      - name: db
        image: postgres
        volumeMounts:
        - name: data
          mountPath: /var/lib/postgresql/data
  volumeClaimTemplates:
  - metadata:
      name: data
    spec:
${cls ? `      storageClassName: ${cls}\n` : ''}      accessModes:
      - ReadWriteOnce
      resources:
        requests:
          storage: 1Gi
`;

const dbYaml = (parts: string[]): TaskFile => ({ name: 'db.yaml', body: parts.join('---\n') });

const runningGoal = (count: number): Goal => ({ id: 'running', text: count === 1 ? bi('Под db с меткой app=db работает.', 'The db pod labelled app=db is running.') : bi('Работают обе копии базы db-0 и db-1.', 'Both database copies, db-0 and db-1, are running.'), check: { type: 'running', labels: db, count } });
const boundGoal = (i: number): Goal => ({ id: `bound-${i}`, text: bi(`Заявка data-db-${i} привязана к постоянному тому.`, `The data-db-${i} claim is bound to a persistent volume.`), check: { type: 'field', kind: 'PersistentVolumeClaim', name: `data-db-${i}`, namespace: 'default', path: 'status.phase', equals: 'Bound' } });
/** The point of the task: db-0, recreated, comes back with its own claim. */
const recreateGoals: Goal[] = [
  { id: 'recovers', text: bi('После удаления пода db-0 снова работают обе копии.', 'After the db-0 pod is deleted, both copies run again.'), check: { type: 'recovers', labels: db, count: 2 } },
  { id: 'kept', after: 'recovers', text: bi('Новый под db-0 подключил ту же заявку data-db-0, а значит, и тот же диск.', 'The new db-0 pod mounts the same data-db-0 claim, and so the same disk.'), check: { type: 'field', kind: 'Pod', name: 'db-0', namespace: 'default', path: 'spec.volumes.*.persistentVolumeClaim.claimName', equals: 'data-db-0' } },
];
const deleteDb0: TaskCommand = { cmd: 'kubectl delete pod db-0', goal: 'recovers', note: bi('удаляет копию db-0; контроллер создаёт её заново под тем же именем', 'deletes the db-0 copy; the controller creates it again under the same name') };
const setGoals = [runningGoal(2), boundGoal(0), boundGoal(1), ...recreateGoals];

export const STATEFUL: Task = {
  id: 'stateful',
  title: bi('Запустить базу данных, данные которой переживают под', 'Run a database whose data outlives its pod'),
  situation: bi(
    'Команде нужна база данных в кластере. Когда под базы пересоздают, его данные должны оставаться на месте, а когда копий базы две, у каждой копии должно быть постоянное имя и свой диск, который не достанется соседней копии.',
    'The team needs a database in the cluster. When the database pod is recreated its data must stay in place, and when there are two copies of the database, each copy needs a stable name and a disk of its own that the other copy never gets.',
  ),
  features: ['host-path-volume', 'persistent-volumes', 'petset', 'statefulset', 'storage-class', 'dynamic-provisioning', 'volume-expansion'],
  stops: [
    {
      version: 'v0.2',
      title: bi('Каталог узла hostDir', 'A node directory with hostDir'),
      explain: bi(
        'В 2014 году данные переживают перезапуск контейнера, только если лежат в каталоге самого узла. Том hostDir в манифесте пода формата v1beta1 подключает каталог /var/lib/db узла в контейнер базы. Данные остаются на этом узле, поэтому под привязан к нему: если скедулер поставит новый под на другой узел, база начнёт с пустого каталога.',
        'In 2014 data survives a container restart only when it is stored in a directory on the node itself. The hostDir volume in a v1beta1 pod manifest mounts the node’s /var/lib/db directory into the database container. The data stays on that node, so the pod is tied to it: if the scheduler puts a new pod on another node, the database starts from an empty directory.',
      ),
      files: [podV1beta1],
      commands: [
        { cmd: 'kubecfg -c ~/pod.json create pods', goal: 'running', note: bi('создаёт под базы с каталогом узла', 'creates the database pod with a node directory') },
        { cmd: 'kubecfg list pods', note: bi('показывает поды и узел, на котором работает база', 'shows the pods and the node the database runs on') },
      ],
      goals: [runningGoal(1)],
      easier: bi(
        'По сравнению с данными внутри контейнера каталог узла переживает перезапуск и обновление образа базы.',
        'Compared with data inside the container, a node directory survives a restart and an update of the database image.',
      ),
      docs: [
        { label: bi('Тома в API v1beta1 (v0.4)', 'Volumes in the v1beta1 API (v0.4)'), url: `${K}/blob/v0.4/pkg/api/v1beta1/types.go` },
        { label: bi('Тома в документации v0.4', 'Volumes in the v0.4 docs'), url: `${K}/blob/v0.4/docs/volumes.md` },
      ],
    },
    {
      version: 'v0.15',
      title: bi('PersistentVolume и PersistentVolumeClaim в v1beta3', 'PersistentVolume and PersistentVolumeClaim in v1beta3'),
      explain: bi(
        'В v0.15 API-сервер обслуживает два новых объекта. PersistentVolume описывает конкретный диск, который администратор заранее подготовил в кластере, а PersistentVolumeClaim, то есть заявка на место, говорит, сколько места и какой доступ нужны приложению, не называя диска. В v1beta3 том каталога узла называется уже hostPath. Связывает заявку с подходящим томом контроллер, который появился в v0.16 и включается флагом --enable-alpha-pvclaimbinder менеджера контроллеров; в v0.15 его ещё нет, поэтому заявка остаётся в состоянии Pending.',
        'In v0.15 the API server serves two new objects. A PersistentVolume describes a specific disk that the administrator prepared in the cluster in advance, and a PersistentVolumeClaim says how much space and what access an application needs without naming a disk. In v1beta3 the node-directory volume is already called hostPath. A controller that binds a claim to a matching volume appeared in v0.16 and is turned on with the controller manager’s --enable-alpha-pvclaimbinder flag; v0.15 does not have it yet, so the claim stays Pending.',
      ),
      files: [volumesV1beta3],
      commands: [
        { cmd: 'kubectl create -f ~/volumes.json', goal: 'volume', note: bi('создаёт том pv-0 и заявку data', 'creates the pv-0 volume and the data claim') },
        { cmd: 'kubectl get pv', goal: 'volume', note: bi('показывает тома кластера', 'shows the cluster’s volumes') },
        { cmd: 'kubectl get pvc', goal: 'claim', note: bi('показывает заявки и их состояние', 'shows the claims and their state') },
      ],
      // verified: false. No v0.15 build yet; the kinds come from the tag's
      // pkg/master/master.go, the pv and pvc short names from
      // pkg/kubectl/kubectl.go. v1beta3 kinds outside the fixed table of
      // facts.ts are read through kubectl, hence the output checks.
      goals: [
        { id: 'volume', text: bi('В кластере есть том pv-0.', 'The cluster has the pv-0 volume.'), check: { type: 'output', cmd: 'kubectl get pv', matches: 'pv-0' } },
        { id: 'claim', text: bi('В кластере есть заявка data.', 'The cluster has the data claim.'), check: { type: 'output', cmd: 'kubectl get pvc', matches: '\\bdata\\b' } },
      ],
      easier: bi(
        'Приложение больше не знает, где лежит его диск: оно просит место заявкой, а какой диск ей подойдёт, решает кластер.',
        'The application no longer knows where its disk is: it asks for space with a claim, and the cluster decides which disk fits.',
      ),
      docs: [
        { label: bi('Ресурсы persistentVolumes в API-сервере v0.15', 'The persistentVolumes resources in the v0.15 API server'), url: `${K}/blob/v0.15.0/pkg/master/master.go` },
        { label: bi('Флаг связывания заявок в v0.16', 'The claim binder flag in v0.16'), url: `${K}/blob/v0.16.0/cmd/kube-controller-manager/app/controllermanager.go` },
      ],
    },
    {
      version: 'v1.3',
      title: bi('PetSet в apps/v1alpha1', 'PetSet in apps/v1alpha1'),
      explain: bi(
        'Контроллер репликации создаёт одинаковые поды со случайными именами, а базе данных нужны копии, которые различаются. PetSet из группы apps/v1alpha1 даёт копиям постоянные имена db-0 и db-1, запускает их по порядку и по шаблону volumeClaimTemplates создаёт каждой свою заявку, data-db-0 и data-db-1. Заявка переживает под, поэтому пересозданный db-0 получает тот же диск. Сервис db без адреса (clusterIP: None) даёт каждой копии собственное имя в DNS кластера. Следующую копию PetSet запускает, только когда у готовой предыдущей стоит аннотация pod.alpha.kubernetes.io/initialized: "true", поэтому она записана в шаблон пода. Выделять диски автоматически узлы песочницы не умеют, поэтому тома pv-0 и pv-1 созданы заранее.',
        'A replication controller creates identical pods with random names, while a database needs copies that differ. PetSet from the apps/v1alpha1 group gives the copies the stable names db-0 and db-1, starts them in order and, from the volumeClaimTemplates template, creates a claim for each of them, data-db-0 and data-db-1. A claim outlives its pod, so a recreated db-0 gets the same disk. The headless db service (clusterIP: None) gives every copy a name of its own in the cluster DNS. PetSet starts the next copy only once the previous one is ready and carries the annotation pod.alpha.kubernetes.io/initialized: "true", so the annotation is written into the pod template. The sandbox nodes cannot provision disks automatically, so the pv-0 and pv-1 volumes are created in advance.',
      ),
      // The fields come from the tag's pkg/apis/apps/v1alpha1/types.go; the
      // annotation is required by isHealthy in pkg/controller/petset/pet.go of
      // v1.3.0 and v1.4.0 (v1.5 only honours it when set to false).
      files: [dbYaml([pvs(null), headless, set('PetSet', 'apps/v1alpha1', null)])],
      commands: [
        { cmd: 'kubectl create -f ~/db.yaml', goal: 'running', note: bi('создаёт тома, сервис db и PetSet с двумя копиями', 'creates the volumes, the db service and a PetSet with two copies') },
        { cmd: 'kubectl get pods', note: bi('показывает копии db-0 и db-1', 'shows the db-0 and db-1 copies') },
        { cmd: 'kubectl get pvc', note: bi('показывает заявку каждой копии и том, к которому она привязана', 'shows each copy’s claim and the volume it is bound to') },
        deleteDb0,
      ],
      goals: setGoals,
      easier: bi(
        'Копии базы больше не нужно заводить отдельными подами с отдельными заявками: один объект создаёт их по порядку, и каждая копия всегда возвращается к своему диску.',
        'Database copies no longer have to be set up as separate pods with separate claims: one object creates them in order, and every copy always comes back to its own disk.',
      ),
      docs: [
        { label: bi('PetSet в документации v1.3', 'PetSet in the v1.3 docs'), url: `${W}/release-1.4/docs/user-guide/petset.md` },
        { label: bi('Список изменений v1.3', 'The v1.3 changelog'), url: `${K}/blob/master/CHANGELOG/CHANGELOG-1.3.md` },
      ],
    },
    {
      version: 'v1.5',
      title: bi('StatefulSet в apps/v1beta1', 'StatefulSet in apps/v1beta1'),
      explain: bi(
        'В v1.5 PetSet переименовали в StatefulSet и перевели в бета-версию группы apps/v1beta1. Поля остались прежними, поэтому в манифесте меняются только kind и apiVersion. Объектов PetSet API-сервер v1.5 больше не обслуживает.',
        'In v1.5 PetSet was renamed to StatefulSet and moved to beta in the apps/v1beta1 group. The fields stayed the same, so only kind and apiVersion change in the manifest. The v1.5 API server no longer serves PetSet objects.',
      ),
      // verified: false. No v1.5 build yet.
      files: [dbYaml([pvs(null), headless, set('StatefulSet', 'apps/v1beta1', null)])],
      commands: [
        { cmd: 'kubectl create -f ~/db.yaml', goal: 'running', note: bi('создаёт тома, сервис db и StatefulSet с двумя копиями', 'creates the volumes, the db service and a StatefulSet with two copies') },
        { cmd: 'kubectl get statefulsets', note: bi('показывает StatefulSet и число готовых копий', 'shows the StatefulSet and the number of ready copies') },
        { cmd: 'kubectl get pvc', note: bi('показывает заявки копий', 'shows the copies’ claims') },
        deleteDb0,
      ],
      goals: setGoals,
      easier: bi(
        'Объект перешёл в бета-версию, и манифест StatefulSet из apps/v1beta1 принимают несколько следующих версий подряд, а не только одна.',
        'The object moved to beta, and the StatefulSet manifest in apps/v1beta1 is accepted by several following versions, not by one only.',
      ),
      docs: [
        { label: bi('StatefulSet в документации v1.5', 'StatefulSet in the v1.5 docs'), url: `${W}/release-1.5/docs/concepts/workloads/controllers/statefulset.md` },
        { label: bi('Список изменений v1.5', 'The v1.5 changelog'), url: `${K}/blob/master/CHANGELOG/CHANGELOG-1.5.md` },
      ],
    },
    {
      version: 'v1.9',
      title: bi('StatefulSet в apps/v1 и класс дисков', 'StatefulSet in apps/v1 and a storage class'),
      explain: bi(
        'В v1.9 StatefulSet стал стабильным в группе apps/v1, где обязателен selector. С v1.6 диски описывает StorageClass из storage.k8s.io/v1: заявка указывает класс полем storageClassName, а поставщик класса создаёт для неё диск автоматически. У узлов песочницы поставщика дисков нет, поэтому класс local объявлен с provisioner: kubernetes.io/no-provisioner, а тома pv-0 и pv-1 того же класса созданы заранее; в облаке на их месте был бы поставщик облачных дисков, и тома не понадобились бы вовсе.',
        'In v1.9 StatefulSet became stable in the apps/v1 group, where selector is required. Since v1.6 disks are described by a StorageClass from storage.k8s.io/v1: a claim names the class with storageClassName, and the class’s provisioner creates a disk for it automatically. The sandbox nodes have no disk provisioner, so the local class is declared with provisioner: kubernetes.io/no-provisioner, and the pv-0 and pv-1 volumes of the same class are created in advance; in a cloud a cloud disk provisioner would take their place, and the volumes would not be needed at all.',
      ),
      files: [dbYaml([storageClass(false), pvs('local'), headless, set('StatefulSet', 'apps/v1', 'local')])],
      commands: [
        { cmd: 'kubectl create -f ~/db.yaml', goal: 'running', note: bi('создаёт класс local, тома, сервис db и StatefulSet', 'creates the local class, the volumes, the db service and the StatefulSet') },
        { cmd: 'kubectl get statefulsets', note: bi('показывает StatefulSet и число готовых копий', 'shows the StatefulSet and the number of ready copies') },
        { cmd: 'kubectl get pvc', note: bi('показывает заявки, их класс и привязанные тома', 'shows the claims, their class and the bound volumes') },
        deleteDb0,
      ],
      goals: setGoals,
      failsBefore: {
        version: 'v1.6',
        cmd: 'kubectl create -f ~/db.yaml',
        expect: 'no kind "StatefulSet" is registered for version "apps/v1"',
        explain: bi(
          'В v1.6 StatefulSet есть только в бета-группе apps/v1beta1. Класс, тома и сервис из файла создаются, а StatefulSet в версии apps/v1 API-сервер отклоняет: он не знает такого объекта в этой версии.',
          'In v1.6 StatefulSet exists only in the apps/v1beta1 beta group. The class, the volumes and the service from the file are created, while the API server rejects the StatefulSet in version apps/v1: it does not know that object in this version.',
        ),
      },
      easier: bi(
        'Заявка просит не просто место, а класс дисков, и в кластере с поставщиком дисков администратору больше не нужно заранее создавать тома под каждую копию базы.',
        'A claim asks not just for space but for a class of disks, and in a cluster with a disk provisioner the administrator no longer has to create volumes in advance for every database copy.',
      ),
      docs: [
        { label: bi('StatefulSet в документации v1.9', 'StatefulSet in the v1.9 docs'), url: `${W}/release-1.9/docs/concepts/workloads/controllers/statefulset.md` },
        { label: bi('Классы дисков в документации v1.9', 'Storage classes in the v1.9 docs'), url: `${W}/release-1.9/docs/concepts/storage/storage-classes.md` },
      ],
    },
    {
      version: 'v1.24',
      title: bi('Расширение тома через заявку', 'Expanding a volume through its claim'),
      explain: bi(
        'Когда базе становится тесно, размер увеличивают в самой заявке, если класс дисков разрешает это полем allowVolumeExpansion: true. Расширение томов появилось в v1.8 в альфа-версии, в v1.11 перешло в бета-версию, а в v1.24 стало стабильным. API-сервер v1.24 принимает новый размер, а сам диск увеличивает драйвер хранилища. У тома hostPath в песочнице такого драйвера нет. Поэтому заявка запоминает запрошенные 2Gi, контроллер расширения пишет в события, что ждёт внешний контроллер, а ёмкость тома остаётся 1Gi. В v1.11 тот же запрос для тома hostPath API-сервер отклонял сообщением «volume plugin does not support resize».',
        'When the database runs out of room, the size is raised in the claim itself, provided the storage class allows it with allowVolumeExpansion: true. Volume expansion appeared as alpha in v1.8, went to beta in v1.11 and became stable in v1.24. The v1.24 API server accepts the new size, and the storage driver enlarges the disk itself; the hostPath volume in the sandbox has no such driver, so the claim records the requested 2Gi, the expansion controller writes in the events that it is waiting for an external controller, and the volume’s capacity stays 1Gi. In v1.11 the API server rejected the same request for a hostPath volume with “volume plugin does not support resize”.',
      ),
      files: [dbYaml([storageClass(true), pvs('local'), headless, set('StatefulSet', 'apps/v1', 'local')])],
      commands: [
        { cmd: 'kubectl create -f ~/db.yaml', goal: 'running', note: bi('создаёт класс local с разрешённым расширением, тома, сервис и StatefulSet', 'creates the local class with expansion allowed, the volumes, the service and the StatefulSet') },
        { cmd: 'kubectl get pvc', note: bi('показывает, что заявки привязаны', 'shows that the claims are bound') },
        deleteDb0,
        { cmd: 'kubectl patch pvc data-db-0 -p \'{"spec":{"resources":{"requests":{"storage":"2Gi"}}}}\'', goal: 'resized', note: bi('просит для копии db-0 диск в 2Gi', 'asks for a 2Gi disk for the db-0 copy') },
        { cmd: 'kubectl describe pvc data-db-0', note: bi('показывает новый запрос и событие контроллера расширения', 'shows the new request and the expansion controller’s event') },
      ],
      goals: [
        ...setGoals,
        { id: 'resized', text: bi('Заявка data-db-0 просит 2Gi.', 'The data-db-0 claim requests 2Gi.'), check: { type: 'field', kind: 'PersistentVolumeClaim', name: 'data-db-0', namespace: 'default', path: 'spec.resources.requests.storage', equals: '2Gi' } },
      ],
      easier: bi(
        'Диск базы увеличивают одной правкой заявки, без переноса данных на новый том. Умеет ли хранилище расширяться, решает его драйвер, а не список, зашитый в API-сервер.',
        'A database disk is enlarged with one edit of the claim, without moving the data to a new volume, and the storage driver, not a list built into the API server, decides whether the storage can grow.',
      ),
      docs: [
        { label: bi('Расширение томов в документации v1.24', 'Volume expansion in the v1.24 docs'), url: `${W}/release-1.24/content/en/docs/concepts/storage/persistent-volumes.md` },
        { label: bi('Анонс версии v1.24 в блоге Kubernetes', 'The v1.24 release announcement on the Kubernetes blog'), url: 'https://kubernetes.io/blog/2022/05/03/kubernetes-1-24-release-announcement/' },
      ],
    },
  ],
};
