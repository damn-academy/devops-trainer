// Module 6, lesson 3 «StorageClass и динамическое выделение». The core idea
// first, as a price list: instead of units built in advance, the customer
// picks a line of the list and the warehouse builds a unit to order. Then the
// steps on a cluster with the CSI hostpath driver: a claim without a class
// gets the default one, a disk grows, a StatefulSet keeps a disk per pod.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson, QuizItem } from '../../../core/types';
import type { Obj } from '../../../engine/kube-lite/util';
import { mcq, more, options, quiz } from '../shared';
import { bound, cluster, file, k8s, obj, objs, practice, pvc, pvOf, ready, sawOut, term, text, type StepTask } from './shared';
import { V, srcs } from './sources';

export const DATA = `apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: data
spec:
  accessModes: [ReadWriteOnce]
  resources:
    requests:
      storage: 1Gi
`;

export const DB_STS = `apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: db
spec:
  serviceName: db
  replicas: 2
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
  volumeClaimTemplates:
  - metadata:
      name: data
    spec:
      accessModes: [ReadWriteOnce]
      resources:
        requests:
          storage: 100Mi
`;

const DYN_SETUP = cluster({ addons: ['csi-hostpath'] }, [file('data.yaml', DATA)]);
const USER = `apiVersion: v1
kind: Pod
metadata:
  name: app
spec:
  containers:
  - name: app
    image: busybox:1.37
    command: ["sleep", "3600"]
    volumeMounts:
    - name: data
      mountPath: /data
  volumes:
  - name: data
    persistentVolumeClaim:
      claimName: data
`;
const GROW_SETUP = cluster({ addons: ['csi-hostpath'], manifests: [DATA, USER] });
const STS_SETUP = cluster({ addons: ['csi-hostpath'] }, [file('db.yaml', DB_STS)]);

const size = (o?: Obj) => String(o?.status?.capacity?.storage ?? o?.spec?.capacity?.storage ?? '');
const dbPods = (f: Facts) => objs(f, 'Pod').filter((p) => /^db-\d+$/.test(p.metadata.name));
/** The pod `name` was deleted at some point and exists again: the change log of the cluster shows its deletion. */
const recreated = (f: Facts, name: string) => !!obj(f, 'Pod', name) && (k8s(f).timeline ?? []).some((e) => e.kind === 'Pod' && e.ns === 'default' && e.name === name && e.type === 'DELETED');

export const DYN_TASKS: StepTask[] = [
  {
    id: 'dynamic',
    prompt: bi(
      'Дисков в кластере нет. Создайте заявку `data` из файла `data.yaml`, в которой класс хранения не указан, и найдите, какой класс ей достался и откуда взялся её диск.',
      'The cluster has no disks. Create the claim `data` from `data.yaml`, which names no storage class, and find which class it got and where its disk came from.',
    ),
    check: { when: (f) => bound(pvc(f, 'data')) && pvc(f, 'data')?.spec?.storageClassName === 'csi-hostpath-sc' && pvOf(f, pvc(f, 'data'))?.metadata?.annotations?.['pv.kubernetes.io/provisioned-by'] === 'hostpath.csi.k8s.io' },
    chips: 'kubectl get storageclass && kubectl apply -f data.yaml && kubectl get pvc data && kubectl describe pvc data',
    explain: bi(
      'Класс `csi-hostpath-sc` помечен классом по умолчанию, и API-сервер вписал его в заявку при создании. Диск `pvc-<uid>` создал провизионер драйвера `hostpath.csi.k8s.io`: это видно по событиям `Provisioning` и `ProvisioningSucceeded` и по аннотации `pv.kubernetes.io/provisioned-by` у диска.',
      'The class `csi-hostpath-sc` is marked as the default, and the API server wrote it into the claim at creation. The disk `pvc-<uid>` was created by the provisioner of the driver `hostpath.csi.k8s.io`: the events `Provisioning` and `ProvisioningSucceeded` and the disk’s annotation `pv.kubernetes.io/provisioned-by` show it.',
    ),
  },
];

export const GROW_TASKS: StepTask[] = [
  {
    id: 'grow',
    prompt: bi(
      'Базе стало тесно. Увеличьте заявку `data` с 1 ГиБ до 2 ГиБ, не удаляя её, и дождитесь, пока новый размер появится в её состоянии.',
      'The database has run out of room. Grow the claim `data` from 1 GiB to 2 GiB without deleting it, and wait until the new size shows in its status.',
    ),
    check: { when: (f) => size(pvc(f, 'data')) === '2Gi' && String(pvOf(f, pvc(f, 'data'))?.spec?.capacity?.storage) === '2Gi' },
    chips: `kubectl patch pvc data -p '{"spec":{"resources":{"requests":{"storage":"2Gi"}}}}' && kubectl get pvc data -w`,
  },
];

export const STS_TASKS: StepTask[] = [
  {
    id: 'per-pod',
    prompt: bi(
      'Создайте StatefulSet `db` из файла `db.yaml` и посмотрите, какие заявки появились. Запишите в под `db-1` строку `replica-1` в файл `/data/whoami`.',
      'Create the StatefulSet `db` from `db.yaml` and see which claims appeared. Write the line `replica-1` into `/data/whoami` in pod `db-1`.',
    ),
    check: { when: (f) => bound(pvc(f, 'data-db-0')) && bound(pvc(f, 'data-db-1')) && sawOut(f, /replica-1/) },
    chips: `kubectl apply -f db.yaml && kubectl get pvc && kubectl exec db-1 -- sh -c "echo replica-1 > /data/whoami" && kubectl exec db-1 -- cat /data/whoami`,
  },
  {
    id: 'scale-back',
    prompt: bi(
      'Уменьшите StatefulSet до одной реплики, проверьте, что заявка `data-db-1` осталась, и верните две реплики. Убедитесь, что новый `db-1` видит свой файл.',
      'Scale the StatefulSet down to one replica, check that the claim `data-db-1` is still there, and scale back to two. Make sure the new `db-1` sees its file.',
    ),
    check: {
      when: (f) => dbPods(f).length === 2 && ready(obj(f, 'Pod', 'db-1')) && bound(pvc(f, 'data-db-1')) && (obj(f, 'StatefulSet', 'db')?.spec?.replicas === 2) && recreated(f, 'db-1') && sawOut(f, /replica-1/),
      fail: [{ if: (f) => obj(f, 'StatefulSet', 'db')?.spec?.replicas === 2 && !recreated(f, 'db-1'), say: bi('Под `db-1` ещё ни разу не пересоздавался. Уменьшите StatefulSet до одной реплики, дождитесь, пока `db-1` исчезнет, и только потом верните две.', 'Pod `db-1` has not been recreated yet. Scale the StatefulSet down to one replica, wait until `db-1` is gone, and only then scale back to two.') }],
    },
    chips: 'kubectl scale statefulset db --replicas=1 && kubectl get pvc && kubectl scale statefulset db --replicas=2 && kubectl exec db-1 -- cat /data/whoami',
  },
];

export const STORAGE_CLASS_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m06-no-class',
    bi(
      'В кластере нет класса хранения по умолчанию и нет свободных дисков. Вы создали заявку без `storageClassName`. Что с ней будет?',
      'The cluster has no default storage class and no free disks. You created a claim without `storageClassName`. What happens to it?',
    ),
    options(
      [bi('Она останется в Pending; если позже появится класс по умолчанию, контроллер впишет его в заявку, и диск создастся.', 'It stays Pending; if a default class appears later, the controller writes it into the claim and the disk is created.'), bi('Пустое поле значит «класс по умолчанию», и с версии 1.28 его дописывают и в уже созданные заявки.', 'An empty field means “the default class”, and since version 1.28 it is filled in for claims that already exist too.')],
      [bi('API-сервер отклонит заявку.', 'The API server rejects the claim.'), bi('Заявка без класса допустима: она ждёт подходящий диск или класс.', 'A claim without a class is valid: it waits for a suitable disk or class.')],
      [bi('Контроллер томов создаст для неё диск сам: возьмёт каталог на узле, где окажется первый под, и запишет его в PV.', 'The volume controller creates a disk for it by itself: it takes a directory on the node of the first pod and writes it into a PV.'), bi('Создавать диски умеет только провизионер класса, а самому контроллеру томов это не под силу.', 'Only a class’s provisioner can create disks, and the volume controller itself cannot.')],
    ),
    ['deep.storageclass', 'deep.provisioner'],
  ),
  mcq(
    'deep.q.m06-sts-claims',
    bi(
      'StatefulSet `db` с шаблоном заявки `data` уменьшили с трёх реплик до одной, а потом удалили сам StatefulSet. Какие заявки остались, если поле `persistentVolumeClaimRetentionPolicy` не задано?',
      'The StatefulSet `db` with the claim template `data` was scaled from three replicas to one and then the StatefulSet itself was deleted. Which claims are left if `persistentVolumeClaimRetentionPolicy` is not set?',
    ),
    options(
      [bi('Все три: `data-db-0`, `data-db-1` и `data-db-2`.', 'All three: `data-db-0`, `data-db-1` and `data-db-2`.'), bi('По умолчанию обе политики равны `Retain`: StatefulSet никогда не удаляет заявки сам, чтобы не потерять данные.', 'By default both policies are `Retain`: a StatefulSet never deletes claims by itself, so as not to lose data.')],
      [bi('Только `data-db-0`: остальные заявки удаляются вместе со своими подами при уменьшении.', 'Only `data-db-0`: the other claims are deleted together with their pods on scale-down.'), bi('Так было бы с `whenScaled: Delete`.', 'That would happen with `whenScaled: Delete`.')],
      [bi('Ни одной: StatefulSet удаляет все свои заявки, когда меняется число реплик.', 'None: a StatefulSet deletes all its claims when the replica count changes.'), bi('Так было бы с `whenDeleted: Delete` и `whenScaled: Delete` вместе.', 'That would happen with `whenDeleted: Delete` and `whenScaled: Delete` together.')],
    ),
    ['deep.volume-claim-template'],
  ),
];

export const storageClass: Lesson = {
  id: 'deep.storage-class',
  block: 'deep',
  title: bi('StorageClass и динамическое выделение дисков', 'StorageClass and dynamic provisioning'),
  summary: bi(
    'Класс хранения — строка в прайс-листе: какой драйвер создаёт диски этого класса, с какими параметрами и что делать с диском после заявки. Заявка с классом получает диск, созданный под неё, а StatefulSet по шаблону заводит каждому поду свою заявку.',
    'A storage class is a line in a price list: which driver creates disks of this class, with which parameters, and what to do with a disk after its claim. A claim with a class gets a disk created for it, and a StatefulSet uses a template to give every pod a claim of its own.',
  ),
  introduces: ['deep.storageclass', 'deep.provisioner', 'deep.volume-expansion', 'deep.volume-claim-template'],
  uses: ['deep.pv', 'deep.pvc', 'deep.pv-binder', 'deep.reclaim-policy', 'deep.access-mode', 'deep.statefulset', 'deep.kcm', 'deep.events'],
  tier: 'core',
  minutes: 35,
  sources: srcs([V.storageClasses, V.dynamic, V.statefulset]),
  sections: [
    text('hook',
      'В прошлом уроке администратор создавал диски руками и заранее. В кластере, где каждый день появляются новые приложения, так работать не получится: администратор не знает, сколько дисков и каких размеров понадобится завтра. Нужен способ создавать диск в тот момент, когда появилась заявка.',
      'In the previous lesson the administrator created disks by hand and in advance. In a cluster where new applications appear every day, that does not scale: the administrator does not know how many disks of which sizes will be needed tomorrow. A way is needed to create a disk at the moment a claim appears.',
      'hook'),
    text('idea',
      'Вернёмся на склад. Вместо того чтобы строить ячейки заранее, склад вывешивает прайс-лист: «быстрые ячейки», «дешёвые ячейки», «ячейки с охраной». В заявке клиент указывает строку прайс-листа и размер, а склад строит ячейку под заказ. Строка прайс-листа — это [[deep.storageclass|StorageClass]]: объект кластера, в котором записано, какой драйвер создаёт диски этого класса (`provisioner`), с какими параметрами (`parameters`), какую политику возврата получит диск и можно ли его потом увеличить. Тот, кто строит ячейку, — [[deep.provisioner|провизионер]]: программа драйвера, которая следит за заявками своего класса и для каждой создаёт настоящий диск и объект PV к нему.',
      'Back to the warehouse. Instead of building units in advance, the warehouse posts a price list: “fast units”, “cheap units”, “guarded units”. In a claim the customer names a line of the price list and a size, and the warehouse builds a unit to order. A line of the price list is a [[deep.storageclass|StorageClass]]: a cluster object that says which driver creates disks of this class (`provisioner`), with which parameters (`parameters`), which reclaim policy the disk gets and whether it can be grown later. The one who builds the unit is the [[deep.provisioner|provisioner]]: a program of the driver that watches the claims of its class and creates a real disk and a PV object for each.'),
    {
      id: 'fig-class',
      kind: 'text',
      step: 'explain',
      body: bi(
        '```\napiVersion: storage.k8s.io/v1\nkind: StorageClass\nmetadata:\n  name: csi-hostpath-sc\n  annotations:\n    storageclass.kubernetes.io/is-default-class: "true"   # класс по умолчанию\nprovisioner: hostpath.csi.k8s.io      # чей провизионер создаёт диски\nreclaimPolicy: Delete                 # политика возврата созданных дисков\nvolumeBindingMode: Immediate          # когда создавать диск (урок о топологии)\nallowVolumeExpansion: true            # можно ли увеличивать\n```',
        '```\napiVersion: storage.k8s.io/v1\nkind: StorageClass\nmetadata:\n  name: csi-hostpath-sc\n  annotations:\n    storageclass.kubernetes.io/is-default-class: "true"   # the default class\nprovisioner: hostpath.csi.k8s.io      # whose provisioner creates disks\nreclaimPolicy: Delete                 # reclaim policy of created disks\nvolumeBindingMode: Immediate          # when to create the disk (topology lesson)\nallowVolumeExpansion: true            # whether disks may grow\n```',
      ),
    },
    text('flow',
      'Путь заявки теперь такой. Если в заявке нет `storageClassName`, API-сервер вписывает класс, помеченный аннотацией `storageclass.kubernetes.io/is-default-class`. Контроллер томов не находит готового диска, видит класс и пишет в заявку, чей провизионер должен ею заняться; в [[deep.events|событиях]] это `ExternalProvisioning`. Провизионер драйвера создаёт диск в своей системе хранения, создаёт объект PV с `claimRef` на эту заявку, а контроллер томов связывает их, как в прошлом уроке. Диск называется `pvc-` и идентификатор заявки, а политику возврата берёт из класса, по умолчанию `Delete`, поэтому вместе с заявкой удаляется и диск.',
      'The path of a claim is now as follows. If the claim has no `storageClassName`, the API server writes in the class marked with the annotation `storageclass.kubernetes.io/is-default-class`. The volume controller finds no ready disk, sees the class and writes into the claim whose provisioner should deal with it; in the [[deep.events|events]] this is `ExternalProvisioning`. The driver’s provisioner creates a disk in its storage system, creates a PV object with a `claimRef` to this claim, and the volume controller binds them as in the previous lesson. The disk is named `pvc-` plus the claim’s identifier and takes its reclaim policy from the class, `Delete` by default: delete the claim, and the disk goes too.'),
    ...term('try-dynamic', DYN_SETUP, DYN_TASKS, bi(
      'В кластере установлен учебный драйвер CSI `hostpath.csi.k8s.io` с классом `csi-hostpath-sc`. Свои диски он делает из каталогов на узлах; в облаке на его месте стоит драйвер облачных дисков, а в своём ЦОДе, например, LINSTOR или Ceph.',
      'The cluster has the sample CSI driver `hostpath.csi.k8s.io` with the class `csi-hostpath-sc`. It makes its disks from directories on the nodes; in a cloud a cloud-disk driver stands in its place, and in your own data centre, for example, LINSTOR or Ceph.',
    )),
    text('expand',
      'Размер заявки можно увеличить, если в классе стоит `allowVolumeExpansion: true`. Это [[deep.volume-expansion|расширение тома]]: вы меняете `spec.resources.requests.storage` в заявке, контроллер расширения драйвера увеличивает диск в системе хранения и размер в PV, а kubelet на узле увеличивает файловую систему на диске, для ext4 — командой `resize2fs`. Новый размер появляется в `status.capacity` заявки, только когда закончены оба шага. Уменьшить заявку нельзя: API-сервер откажет, потому что безопасно уменьшить файловую систему с данными нельзя.',
      'A claim can be grown if its class has `allowVolumeExpansion: true`. That is [[deep.volume-expansion|volume expansion]]: you change `spec.resources.requests.storage` in the claim, the driver’s resizer grows the disk in the storage system and the size in the PV, and the kubelet on the node grows the filesystem on the disk, for ext4 with `resize2fs`. The new size shows in the claim’s `status.capacity` only once both steps are done. A claim cannot be shrunk: the API server refuses, because a filesystem with data cannot be shrunk safely.'),
    ...term('try-grow', GROW_SETUP, GROW_TASKS, bi(
      'Заявка `data` на 1 ГиБ привязана к диску класса `csi-hostpath-sc`, и её использует под `app`.',
      'The 1 GiB claim `data` is bound to a disk of the class `csi-hostpath-sc`, and pod `app` uses it.',
    )),
    quiz('quiz-class', 'deep.q.m06-no-class'),
    text('sts',
      'Теперь можно закончить историю [[deep.statefulset|StatefulSet]] из модуля о нагрузках: там было обещано, что под получает свой том по своему номеру. У StatefulSet есть поле [[deep.volume-claim-template|`volumeClaimTemplates`]] — шаблоны заявок. Для каждого пода контроллер создаёт заявку с именем шаблона, именем StatefulSet и номером пода: `data-db-0`, `data-db-1`. Когда под `db-1` пересоздают на любом узле, он снова получает заявку `data-db-1` и с ней свои данные. При уменьшении числа реплик заявки остаются: StatefulSet по умолчанию ничего не удаляет, чтобы не потерять данные базы. Поле `persistentVolumeClaimRetentionPolicy` с полями `whenScaled` и `whenDeleted` позволяет удалять заявки при уменьшении или при удалении StatefulSet.',
      'Now the [[deep.statefulset|StatefulSet]] story from the workloads module can be finished: there it was promised that a pod gets its own volume by its ordinal. A StatefulSet has the field [[deep.volume-claim-template|`volumeClaimTemplates`]], templates of claims. For every pod the controller creates a claim named after the template, the StatefulSet and the pod’s ordinal: `data-db-0`, `data-db-1`. When pod `db-1` is recreated, on any node, it gets the claim `data-db-1` again and its data with it. When the replica count goes down, the claims stay: by default a StatefulSet deletes nothing, so as not to lose the database’s data. The field `persistentVolumeClaimRetentionPolicy` with `whenScaled` and `whenDeleted` allows deleting claims on scale-down or when the StatefulSet is deleted.'),
    ...term('try-sts', STS_SETUP, STS_TASKS, bi(
      'Файл `db.yaml` описывает StatefulSet `db` на две реплики с шаблоном заявки `data` на 100 МиБ.',
      'The file `db.yaml` describes the StatefulSet `db` with two replicas and the claim template `data` for 100 MiB.',
    )),
    quiz('quiz-sts', 'deep.q.m06-sts-claims'),
    ...more(text('vac',
      'Класс выбирают один раз, при создании заявки, и сменить его у заявки нельзя. Параметры качества, которые хочется менять на ходу, например число операций в секунду, вынесены в отдельный объект VolumeAttributesClass: заявка ссылается на него полем `volumeAttributesClassName`, и драйвер, который это поддерживает, перенастраивает диск без пересоздания.',
      'A class is chosen once, when the claim is created, and cannot be changed for the claim. Parameters you may want to change on a live disk, the number of operations per second for example, are kept in a separate object, VolumeAttributesClass: a claim refers to it with `volumeAttributesClassName`, and a driver that supports it reconfigures the disk without recreating it.',
    )),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'StorageClass называет провизионер, параметры, политику возврата и разрешение на расширение. Заявка без класса получает класс по умолчанию. Провизионер создаёт диск `pvc-<uid>` под заявку, контроллер томов их связывает. Заявку можно увеличить, но не уменьшить. StatefulSet заводит каждому поду заявку `<шаблон>-<имя>-<номер>` и по умолчанию не удаляет её.',
        'A StorageClass names the provisioner, the parameters, the reclaim policy and whether expansion is allowed. A claim without a class gets the default class. The provisioner creates a disk `pvc-<uid>` for the claim, and the volume controller binds them. A claim can be grown, not shrunk. A StatefulSet gives every pod a claim `<template>-<name>-<ordinal>` and does not delete it by default.',
      ),
    },
    practice(),
  ],
};
