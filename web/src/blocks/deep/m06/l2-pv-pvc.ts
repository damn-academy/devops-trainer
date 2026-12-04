// Module 6, lesson 2 «PersistentVolume и PersistentVolumeClaim: заявка и
// диск». The core idea first, as storage units: a claim says what is needed,
// a unit with a number is what exists, and the dispatcher pairs them for good.
// Then the steps on a cluster where the administrator has prepared disks by
// hand: binding, access modes, what happens to a disk when its claim goes.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson, QuizItem } from '../../../core/types';
import { mcq, options, quiz } from '../shared';
import { bound, cluster, file, obj, onReal, practice, pvc, term, text, type StepTask } from './shared';
import { V, srcs } from './sources';

export const pv = (name: string, size: string, modes: string[], path: string) => `apiVersion: v1
kind: PersistentVolume
metadata:
  name: ${name}
spec:
  capacity:
    storage: ${size}
  accessModes: [${modes.join(', ')}]
  persistentVolumeReclaimPolicy: Retain
  storageClassName: manual
  hostPath:
    path: ${path}
`;

export const claim = (name: string, size: string, mode: string, cls = 'manual') => `apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: ${name}
spec:
  storageClassName: ${cls}
  accessModes: [${mode}]
  resources:
    requests:
      storage: ${size}
`;

export const PV_MANUAL = pv('pv-manual', '1Gi', ['ReadWriteOnce'], '/mnt/disks/pv-manual');
const PV_REPORTS = pv('pv-reports', '2Gi', ['ReadWriteOnce'], '/mnt/disks/pv-reports');

const BIND_SETUP = cluster({ manifests: [PV_MANUAL, PV_REPORTS] }, [file('data.yaml', claim('data', '500Mi', 'ReadWriteOnce'))]);
const ACCESS_SETUP = cluster({ manifests: [PV_REPORTS, claim('reports', '1Gi', 'ReadWriteMany')] }, [file('reports.yaml', claim('reports', '1Gi', 'ReadWriteMany'))]);
const RELEASE_SETUP = cluster({ manifests: [PV_MANUAL, claim('data', '500Mi', 'ReadWriteOnce')] });

const pvObj = (f: Facts, name: string) => obj(f, 'PersistentVolume', name, '');

export const BIND_TASKS: StepTask[] = [
  {
    id: 'bind',
    prompt: bi(
      'Посмотрите, какие диски администратор приготовил в кластере, и создайте заявку `data` из файла `data.yaml`. К какому диску её привязали?',
      'See which disks the administrator has prepared in the cluster and create the claim `data` from `data.yaml`. Which disk was it bound to?',
    ),
    check: { when: (f) => bound(pvc(f, 'data')) && pvc(f, 'data')?.spec?.volumeName === 'pv-manual' },
    chips: 'kubectl get pv && kubectl apply -f data.yaml && kubectl get pvc data',
    explain: bi(
      'Заявке на 500 МиБ подходят оба диска, и контроллер выбрал наименьший подходящий, `pv-manual` на 1 ГиБ. Весь этот гигабайт теперь принадлежит заявке, хотя она просила половину: диск не делится между заявками.',
      'Both disks fit a claim for 500 MiB, and the controller chose the smallest that fits, the 1 GiB `pv-manual`. That whole gigabyte now belongs to the claim although it asked for half: a disk is not shared between claims.',
    ),
  },
];

export const ACCESS_TASKS: StepTask[] = [
  {
    id: 'access',
    prompt: bi(
      'Заявка `reports` ждёт в Pending, хотя свободный диск `pv-reports` на 2 ГиБ есть. Сравните заявку с диском: диск покажет `kubectl get pv`, а что просит заявка, видно в её манифесте, `kubectl get pvc reports -o yaml`. Исправьте заявку: её читает и пишет один под.',
      'The claim `reports` is stuck in Pending although the free 2 GiB disk `pv-reports` exists. Compare the claim with the disk: `kubectl get pv` shows the disk, and what the claim asks for is in its manifest, `kubectl get pvc reports -o yaml`. Fix the claim: one pod reads and writes it.',
    ),
    check: {
      when: (f) => bound(pvc(f, 'reports')) && pvc(f, 'reports')?.spec?.volumeName === 'pv-reports',
      fail: [
        { if: (f) => !!obj(f, 'StorageClass', 'manual', ''), say: bi('Класс `manual` создавать не нужно: здесь это только метка, которой администратор связывает свои диски с заявками. Удалите созданный класс `manual` и сравните режимы доступа заявки и диска.', 'There is no need to create the class `manual`: here it is only a label by which the administrator links the prepared disks with claims. Delete the class `manual` you created and compare the access modes of the claim and the disk.') },
        { if: (f) => (pvc(f, 'reports')?.spec?.accessModes ?? []).includes('ReadWriteMany'), say: bi('Заявка всё ещё просит `ReadWriteMany`, а диск умеет только `ReadWriteOnce`. Режим доступа в заявке менять нельзя: удалите её и создайте заново с `ReadWriteOnce`.', 'The claim still asks for `ReadWriteMany`, and the disk offers only `ReadWriteOnce`. A claim’s access mode cannot be changed: delete it and create it again with `ReadWriteOnce`.') },
      ],
    },
    chips: "kubectl get pv && kubectl get pvc reports -o yaml && kubectl delete pvc reports && sed -i 's/ReadWriteMany/ReadWriteOnce/' reports.yaml && kubectl apply -f reports.yaml",
    explain: bi(
      'В событиях заявки вы видели `storageclass.storage.k8s.io "manual" not found`. Контроллер не нашёл подходящего диска и попробовал создать новый по классу `manual`, а объекта StorageClass с таким именем нет: здесь `manual` — только метка, которой администратор связывает свои диски с заявками. Настоящая причина видна, если сравнить заявку с диском: заявка просит `ReadWriteMany`, а диск объявил только `ReadWriteOnce`. Режим доступа у созданной заявки не меняется: на такую правку API-сервер отвечает `spec: Forbidden: spec is immutable after creation except resources.requests and volumeAttributesClassName for bound claims`, поэтому заявку удаляют и создают заново.',
      'In the claim’s events you saw `storageclass.storage.k8s.io "manual" not found`. The controller found no suitable disk and tried to create a new one by the class `manual`, and there is no StorageClass object with that name: here `manual` is only a label by which the administrator links the prepared disks with claims. The real reason shows when you compare the claim with the disk: the claim asks for `ReadWriteMany`, while the disk declared only `ReadWriteOnce`. The access mode of an existing claim does not change: the API server answers such an edit with `spec: Forbidden: spec is immutable after creation except resources.requests and volumeAttributesClassName for bound claims`, so the claim is deleted and created again.',
    ),
  },
];

export const RELEASE_TASKS: StepTask[] = [
  {
    id: 'release',
    prompt: bi(
      'Удалите заявку `data` и посмотрите, в каком состоянии остался диск `pv-manual` и какая заявка в нём по-прежнему записана.',
      'Delete the claim `data` and see which state the disk `pv-manual` is left in and which claim is still recorded in it.',
    ),
    check: { when: (f) => !pvc(f, 'data') && pvObj(f, 'pv-manual')?.status?.phase === 'Released' },
    chips: 'kubectl delete pvc data && kubectl get pv pv-manual && kubectl get pv pv-manual -o jsonpath="{.spec.claimRef}"',
  },
  {
    id: 'reuse',
    prompt: bi(
      'Данные на диске больше не нужны. Верните `pv-manual` в число свободных, чтобы его могла взять новая заявка.',
      'The data on the disk is no longer needed. Put `pv-manual` back among the free disks so that a new claim can take it.',
    ),
    check: {
      when: (f) => pvObj(f, 'pv-manual')?.status?.phase === 'Available' && !pvObj(f, 'pv-manual')?.spec?.claimRef,
      fail: [{ if: (f) => pvObj(f, 'pv-manual')?.status?.phase === 'Released', say: bi('Диск помнит прежнюю заявку в поле `spec.claimRef`. Пока это поле на месте, новой заявке его не отдадут.', 'The disk remembers its previous claim in `spec.claimRef`. While that field is there, the disk is not given to a new claim.') }],
    },
    chips: `kubectl patch pv pv-manual --type json -p '[{"op":"remove","path":"/spec/claimRef"}]' && kubectl get pv pv-manual`,
    hints: { H1: bi('Удалите из диска поле `spec.claimRef` командой `kubectl patch` с патчем JSON.', 'Remove the field `spec.claimRef` from the disk with `kubectl patch` and a JSON patch.') },
  },
];

export const PV_PVC_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m06-rwo',
    bi(
      'Заявка `data` в режиме `ReadWriteOnce`. Deployment с двумя репликами монтирует её в оба пода. Что произойдёт?',
      'The claim `data` is in `ReadWriteOnce` mode. A Deployment with two replicas mounts it into both pods. What happens?',
    ),
    options(
      [bi('Если оба пода на одном узле, оба запустятся и смогут писать; второй под на другом узле не запустится.', 'If both pods are on one node, both start and can write; a second pod on another node does not start.'), bi('`ReadWriteOnce` ограничивает узлы, а не поды. Чтобы писать мог только один под, есть режим `ReadWriteOncePod`.', '`ReadWriteOnce` limits nodes, not pods. To let only one pod write there is the mode `ReadWriteOncePod`.')],
      [bi('Второй под не запустится никогда.', 'The second pod never starts.'), bi('Так ведёт себя `ReadWriteOncePod`, а `ReadWriteOnce` пускает все поды одного узла.', 'That is how `ReadWriteOncePod` behaves, while `ReadWriteOnce` lets in all pods of one node.')],
      [bi('Оба пода запустятся на любых узлах кластера и будут писать на один диск одновременно, как в общую сетевую папку.', 'Both pods start on any nodes of the cluster and write to one disk at once, like a shared network folder.'), bi('Так было бы с `ReadWriteMany`. Диск в режиме `ReadWriteOnce` подключается к одному узлу.', 'That would happen with `ReadWriteMany`. A disk in `ReadWriteOnce` mode is attached to one node.')],
    ),
    ['deep.access-mode'],
  ),
  mcq(
    'deep.q.m06-retain',
    bi(
      'У диска политика `Retain`. Заявку на него удалили. Что стало с данными на диске?',
      'A disk has the policy `Retain`. Its claim was deleted. What happened to the data on the disk?',
    ),
    options(
      [bi('Данные на месте, а диск в состоянии Released ждёт решения администратора.', 'The data is there, and the disk in Released state waits for the administrator’s decision.'), bi('Kubernetes не стирает диск и не отдаёт его новой заявке, пока администратор не уберёт ссылку на прежнюю заявку.', 'Kubernetes neither wipes the disk nor gives it to a new claim until the administrator removes the reference to the previous claim.')],
      [bi('Диск очищен и сразу свободен для новой заявки.', 'The disk was wiped and is free for a new claim at once.'), bi('Так работала старая политика `Recycle`, от которой отказались.', 'That is how the old `Recycle` policy worked, which has been abandoned.')],
      [bi('Диск удалён вместе с данными.', 'The disk was deleted with its data.'), bi('Это политика `Delete`.', 'That is the `Delete` policy.')],
    ),
    ['deep.reclaim-policy'],
  ),
];

export const pvPvc: Lesson = {
  id: 'deep.pv-pvc',
  block: 'deep',
  title: bi('PersistentVolume и PersistentVolumeClaim: заявка и диск', 'PersistentVolume and PersistentVolumeClaim: the claim and the disk'),
  summary: bi(
    'Приложение не называет диск, а пишет заявку: сколько места и какой доступ. Диски даёт администратор или драйвер, а контроллер в kube-controller-manager связывает заявку с подходящим диском один к одному. Политика возврата решает, что станет с диском, когда заявку удалят.',
    'An application does not name a disk; it files a claim: how much space and which access. An administrator or a driver provides disks, and a controller in kube-controller-manager binds a claim to a suitable disk one to one. The reclaim policy decides what becomes of the disk when the claim is deleted.',
  ),
  introduces: ['deep.pv', 'deep.pvc', 'deep.pv-binder', 'deep.access-mode', 'deep.reclaim-policy'],
  uses: ['deep.pod-dir', 'deep.hostpath', 'deep.kcm', 'deep.k8s-controller', 'deep.reconcile', 'deep.k8s-namespace', 'deep.api-object', 'deep.label', 'deep.selector', 'deep.events'],
  tier: 'core',
  minutes: 35,
  sources: srcs([V.pv], [V.ruPv]),
  sections: [
    text('hook',
      'Разработчик знает, что его базе нужен гигабайт места и что писать в него будет один под. Какие в кластере диски, где они стоят и как подключаются, ему знать не нужно: сегодня это диск облака, завтра массив в своём ЦОДе. Kubernetes разделяет эти два знания на два объекта.',
      'A developer knows that the database needs a gigabyte of space and that one pod will write to it. Which disks the cluster has, where they stand and how they are attached, the developer does not need to know: today it is a cloud disk, tomorrow an array in your own data centre. Kubernetes splits these two kinds of knowledge into two objects.',
      'hook'),
    text('idea',
      'Представьте склад с ячейками для хранения. Клиент пишет заявку: «нужна ячейка не меньше кубометра, ключ выдать на наш офис». На складе есть ячейки с номерами и размерами. Диспетчер подбирает к заявке подходящую ячейку и закрепляет её за клиентом: пока заявка действует, ячейку никому другому не дадут, даже если клиент занял только половину. Когда клиент отказывается от заявки, склад по своим правилам решает, что делать с ячейкой и вещами в ней.\n\nЯчейка — это [[deep.pv|PersistentVolume]] (PV), диск в кластере с размером, режимами доступа и адресом, по которому его подключить. Заявка — это [[deep.pvc|PersistentVolumeClaim]] (PVC) в [[deep.k8s-namespace|пространстве имён]] приложения. Диспетчер — [[deep.pv-binder|контроллер томов]] в [[deep.kcm|kube-controller-manager]]: он находит заявке подходящий свободный диск и записывает их друг в друга.',
      'Picture a storage warehouse with units. A customer files a claim: “I need a unit of at least one cubic metre, and the key goes to our office.” The warehouse has units with numbers and sizes. The dispatcher picks a suitable unit for the claim and assigns it to the customer: while the claim is in force, nobody else gets the unit, even if the customer filled only half of it. When the customer gives up the claim, the warehouse decides by its rules what to do with the unit and the things in it.\n\nThe unit is a [[deep.pv|PersistentVolume]] (PV), a disk in the cluster with a size, access modes and an address to attach it by. The claim is a [[deep.pvc|PersistentVolumeClaim]] (PVC) in the application’s [[deep.k8s-namespace|namespace]]. The dispatcher is the [[deep.pv-binder|volume controller]] in [[deep.kcm|kube-controller-manager]]: it finds a suitable free disk for a claim and writes them into each other.'),
    {
      id: 'fig-bind',
      kind: 'text',
      step: 'explain',
      body: {
        ru: '```\n пространство имён shop              весь кластер\n ┌──────────────────────┐            ┌────────────────────────┐\n │ PVC data             │  привязка  │ PV pv-manual           │\n │ 500Mi, ReadWriteOnce │◀──────────▶│ 1Gi, ReadWriteOnce     │\n │ volumeName: pv-manual│            │ claimRef: shop/data    │\n └──────────▲───────────┘            │ hostPath: /mnt/disks/… │\n            │ claimName: data        └────────────────────────┘\n ┌──────────┴───────────┐\n │ под db               │\n └──────────────────────┘\n```',
        en: '```\n namespace shop                       the whole cluster\n ┌──────────────────────┐            ┌────────────────────────┐\n │ PVC data             │  binding   │ PV pv-manual           │\n │ 500Mi, ReadWriteOnce │◀──────────▶│ 1Gi, ReadWriteOnce     │\n │ volumeName: pv-manual│            │ claimRef: shop/data    │\n └──────────▲───────────┘            │ hostPath: /mnt/disks/… │\n            │ claimName: data        └────────────────────────┘\n ┌──────────┴───────────┐\n │ pod db               │\n └──────────────────────┘\n```',
      },
    },
    text('binding',
      'Заявка находится в пространстве имён, а диск принадлежит всему кластеру, поэтому `kubectl get pv` показывает диски без пространства имён. [[deep.k8s-controller|Контроллер]] сравнивает заявку с каждым свободным диском по пяти условиям: имя класса хранения `storageClassName` совпадает, размер не меньше запрошенного, режимы доступа заявки есть у диска, режим тома `volumeMode` (файловая система или блочное устройство) одинаков, а [[deep.label|метки]] диска подходят к [[deep.selector|селектору]] заявки, если он задан. Из подходящих он берёт наименьший. Связь записывается с двух сторон: в заявке поле `spec.volumeName`, в диске поле `spec.claimRef`, и обе стороны переходят в состояние Bound. Под ссылается только на заявку, а kubelet по ней находит диск.\n\nЕсли заявка ждёт в Pending, хотя свободный диск есть, сравните их по этим пяти условиям: диски показывает `kubectl get pv`, а что просит заявка, видно в её манифесте, `kubectl get pvc <имя> -o yaml`. [[deep.events|События]] заявки причину не назовут: в них контроллер пишет только о том, что попробовал сделать дальше, например создать диск по классу.',
      'A claim belongs to a namespace, while a disk belongs to the whole cluster, which is why `kubectl get pv` shows disks without a namespace. The [[deep.k8s-controller|controller]] compares a claim with every free disk on five conditions: the storage class name `storageClassName` matches, the size is not less than requested, the claim’s access modes are among the disk’s, the volume mode `volumeMode` (a filesystem or a block device) is the same, and the disk’s [[deep.label|labels]] match the claim’s [[deep.selector|selector]] if one is given. Of the suitable disks it takes the smallest. The link is written on both sides: `spec.volumeName` in the claim, `spec.claimRef` in the disk, and both sides go to the Bound state. A pod refers only to the claim, and the kubelet finds the disk through it.\n\nIf a claim is stuck in Pending while a free disk exists, compare the two on these five conditions: `kubectl get pv` shows the disks, and what the claim asks for is in its manifest, `kubectl get pvc <name> -o yaml`. The claim’s [[deep.events|events]] will not name the reason: the controller writes there only what it tried next, for example creating a disk by the class.'),
    ...term('try-bind', BIND_SETUP, onReal(BIND_TASKS), bi(
      'Администратор кластера заранее создал два диска с классом `manual`: это каталоги узла, которые выдают за диски. Так делают на учебных кластерах, а на настоящем на их месте стоят сетевые или облачные диски.',
      'The cluster administrator has created two disks with the class `manual` in advance: node directories passed off as disks. That is how it is done on training clusters; a real one has network or cloud disks in their place.',
    )),
    text('access',
      '[[deep.access-mode|Режим доступа]] описывает, сколько узлов может подключить диск одновременно. `ReadWriteOnce` (RWO) означает чтение и запись на одном узле. Ограничение касается узла, а не пода: два пода на одном узле оба смогут писать. Так и ключ от ячейки выдают на адрес офиса, а не на человека, и пользоваться ячейкой могут все сотрудники этого офиса. `ReadOnlyMany` (ROX) разрешает чтение на многих узлах, `ReadWriteMany` (RWX) — запись на многих узлах; такой режим поддерживают сетевые файловые системы вроде NFS или CephFS, а блочные диски облаков обычно не поддерживают. `ReadWriteOncePod` (RWOP) пускает к диску ровно один под во всём кластере. Режим доступа — это обещание драйвера, а не запрет на уровне устройства: диск `hostPath` из этого урока физически пустил бы кого угодно, но контроллер выдаст его только заявке, режимы которой диск объявил.',
      'An [[deep.access-mode|access mode]] says how many nodes may attach the disk at once. `ReadWriteOnce` (RWO) means read and write on one node. The limit applies to the node, not the pod: two pods on one node can both write. In the same way the key to a storage unit is issued to an office address rather than to a person, and everyone working at that address can use the unit. `ReadOnlyMany` (ROX) allows reading on many nodes, `ReadWriteMany` (RWX) writing on many nodes; network filesystems like NFS or CephFS can do that, while cloud block disks usually cannot. `ReadWriteOncePod` (RWOP) lets exactly one pod in the whole cluster at the disk. The modes are the driver’s promise, not a lock: the `hostPath` disk of this lesson would physically let anyone in, but the controller gives it only to a claim whose modes the disk declared.'),
    ...term('try-access', ACCESS_SETUP, onReal(ACCESS_TASKS), bi(
      'В кластере свободен диск `pv-reports` на 2 ГиБ с классом `manual`. Заявку `reports` кто-то уже создал из файла `reports.yaml`.',
      'The 2 GiB disk `pv-reports` with the class `manual` is free in the cluster. Somebody has already created the claim `reports` from `reports.yaml`.',
    )),
    quiz('quiz-rwo', 'deep.q.m06-rwo'),
    text('reclaim',
      'Когда заявку удаляют, судьбу диска решает его [[deep.reclaim-policy|политика возврата]] `persistentVolumeReclaimPolicy`. При `Delete` диск удаляется вместе с данными: для дисков, которые драйвер создал под заявку, это значение по умолчанию. При `Retain` диск остаётся с данными и переходит в состояние Released. Новой заявке такой диск не отдадут, потому что в его `claimRef` записана прежняя: администратор сначала решает, что делать с данными, и только потом убирает эту ссылку.\n\nУдалить заявку, которой пользуется работающий под, сразу не получится. Заявка получает отметку об удалении, но остаётся в API, пока в её списке `metadata.finalizers` стоит запись `kubernetes.io/pvc-protection`. Такую запись называют finalizer: пока она есть, API-сервер не удаляет объект до конца, а снимает её контроллер, когда под исчезнет. Так же запись `kubernetes.io/pv-protection` держит диск, пока он привязан. Подробно finalizer разобран в восьмом модуле, о расширении API и операторах.',
      'When a claim is deleted, the disk’s fate is decided by its [[deep.reclaim-policy|reclaim policy]] `persistentVolumeReclaimPolicy`. With `Delete` the disk is deleted together with the data: that is the default for disks a driver created for a claim. With `Retain` the disk stays with the data and goes to the Released state. Such a disk is not given to a new claim, because its `claimRef` still holds the previous one: the administrator first decides what to do with the data and only then removes that reference.\n\nA claim that a running pod uses cannot be deleted at once. The claim gets a deletion mark but stays in the API while its list `metadata.finalizers` holds the entry `kubernetes.io/pvc-protection`. Such an entry is called a finalizer: while it is there, the API server does not delete the object for good, and a controller removes it once the pod is gone. In the same way the entry `kubernetes.io/pv-protection` holds a disk while it is bound. Finalizers are covered in detail in module 8, on extending the API and operators.'),
    ...term('try-release', RELEASE_SETUP, onReal(RELEASE_TASKS), bi(
      'Диск `pv-manual` с политикой `Retain` привязан к заявке `data`.',
      'The disk `pv-manual` with the policy `Retain` is bound to the claim `data`.',
    )),
    quiz('quiz-retain', 'deep.q.m06-retain'),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'PVC — заявка приложения в его пространстве имён, PV — диск кластера. Контроллер томов связывает их один к одному по классу, размеру, режимам доступа, режиму тома и селектору. `ReadWriteOnce` ограничивает узлы, а не поды. Политика `Retain` оставляет диск с данными в состоянии Released до решения администратора, `Delete` удаляет его вместе с заявкой.',
        'A PVC is an application’s claim in its namespace, a PV is a disk of the cluster. The volume controller binds them one to one by class, size, access modes, volume mode and selector. `ReadWriteOnce` limits nodes, not pods. The `Retain` policy leaves the disk with its data in the Released state until the administrator decides, `Delete` removes it together with the claim.',
      ),
    },
    practice(),
  ],
};
