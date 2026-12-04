// Module 6, lesson 5 «Топология: диск рядом с подом». The core idea first: a
// local disk is like a fridge built into a flat, it stays where it was
// installed; buying it before choosing the flat is the Immediate mode,
// choosing the flat first is WaitForFirstConsumer. Then the conflict on a
// cluster, the living model of the two modes, and the fix.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson, QuizItem } from '../../../core/types';
import { K8sSetup } from '../../../engine/kube-lite/state';
import { mcq, options, quiz } from '../shared';
import { nodeNamed } from '../../../engine/kube-lite/real-facts';
import { bound, cluster, file, k8s, model, obj, onReal, practice, pvc, pvNode, pvOf, ready, sawOut, term, text, type StepTask } from './shared';
import { V, srcs } from './sources';

/** Kube-lite cluster options of the module's topology steps: CSINode objects and PV node affinity from the hostpath driver. */
export const TOPO: K8sSetup = { nodes: ['cp-1', 'worker-1', 'worker-2'], controlPlaneTaint: true, addons: ['csi-hostpath'], storageTopology: true } as K8sSetup;

const LOCAL_CLASS = `apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: local
provisioner: kubernetes.io/no-provisioner
volumeBindingMode: Immediate
`;

const LOCAL_PV = `apiVersion: v1
kind: PersistentVolume
metadata:
  name: local-w1
spec:
  capacity:
    storage: 1Gi
  accessModes: [ReadWriteOnce]
  persistentVolumeReclaimPolicy: Retain
  storageClassName: local
  local:
    path: /mnt/disks/ssd1
  nodeAffinity:
    required:
      nodeSelectorTerms:
      - matchExpressions:
        - key: kubernetes.io/hostname
          operator: In
          values: [worker-1]
`;

const claim = (cls: string) => `apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: reports
spec:
  storageClassName: ${cls}
  accessModes: [ReadWriteOnce]
  resources:
    requests:
      storage: 1Gi
`;

export const REPORT_POD = `apiVersion: v1
kind: Pod
metadata:
  name: report
spec:
  nodeSelector:
    kubernetes.io/hostname: worker-2
  containers:
  - name: report
    image: busybox:1.37
    command: ["sleep", "3600"]
    volumeMounts:
    - name: data
      mountPath: /data
  volumes:
  - name: data
    persistentVolumeClaim:
      claimName: reports
`;

export const WFFC_CLASS = `apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: csi-hostpath-wffc
provisioner: hostpath.csi.k8s.io
reclaimPolicy: Delete
volumeBindingMode: WaitForFirstConsumer
allowVolumeExpansion: true
`;

// On the real clusters the step needs a second node (`workers: 2`): the
// scheduler names the volume's node affinity only for a node the pod could
// otherwise take, and worker-N in the manifests become kuberoot-00000N there.
const CONFLICT_SETUP = cluster(
  { ...TOPO, workers: 2, manifests: [LOCAL_CLASS, LOCAL_PV, claim('local'), REPORT_POD] },
  [file('report.yaml', REPORT_POD), file('reports.yaml', claim('csi-hostpath-wffc')), file('wffc-class.yaml', WFFC_CLASS)],
);

const pod = (f: Facts) => obj(f, 'Pod', 'report');

export const TOPO_TASKS: StepTask[] = [
  {
    id: 'why',
    prompt: bi(
      'Под `report` должен работать на узле worker-2, а ждёт в Pending. Найдите в его событиях, что мешает планировщику, и посмотрите, на каком узле стоит диск его заявки.',
      'Pod `report` has to run on worker-2 but is stuck in Pending. Find in its events what stops the scheduler, and see which node its claim’s disk is on.',
    ),
    // Events and binding, not readiness: on the real cluster the pod is never scheduled.
    check: { when: (f) => sawOut(f, /didn't match PersistentVolume's node affinity/) && sawOut(f, new RegExp(`\\b${nodeNamed(k8s(f), 'worker-1')}\\b`)) && bound(pvc(f, 'reports')) && !pod(f)?.spec?.nodeName },
    chips: 'kubectl describe pod report && kubectl get pv local-w1 -o yaml',
  },
  {
    id: 'wffc',
    prompt: bi(
      'Отчёты пока пустые, и диск на worker-1 им не нужен. Создайте класс `csi-hostpath-wffc` из файла `wffc-class.yaml`, пересоздайте заявку `reports` из файла `reports.yaml` с этим классом и под `report`. Посмотрите, в какой момент появился диск и на каком он узле.',
      'The reports are still empty, and the disk on worker-1 is not needed. Create the class `csi-hostpath-wffc` from `wffc-class.yaml`, recreate the claim `reports` from `reports.yaml` with that class and the pod `report`. See at what moment the disk appeared and on which node it is.',
    ),
    check: {
      when: (f) => ready(pod(f)) && pod(f)?.spec?.nodeName === 'worker-2' && pvc(f, 'reports')?.spec?.storageClassName === 'csi-hostpath-wffc' && pvNode(pvOf(f, pvc(f, 'reports'))) === 'worker-2',
      fail: [
        { if: (f) => pvc(f, 'reports')?.spec?.storageClassName === 'local', say: bi('Заявка всё ещё с классом `local` и держит диск на worker-1. Удалите под и заявку и создайте их заново.', 'The claim still has the class `local` and holds the disk on worker-1. Delete the pod and the claim and create them again.') },
        { if: (f) => pvc(f, 'reports')?.spec?.storageClassName === 'csi-hostpath-wffc' && !pod(f), say: bi('Заявка ждёт первого пода, который её использует: пока пода нет, диск не создаётся. Создайте под из `report.yaml`.', 'The claim waits for the first pod that uses it: until there is a pod, no disk is created. Create the pod from `report.yaml`.') },
      ],
    },
    chips: 'kubectl apply -f wffc-class.yaml && kubectl delete pod report && kubectl delete pvc reports && kubectl apply -f reports.yaml && kubectl get pvc reports && kubectl apply -f report.yaml && kubectl get pvc reports -o yaml',
    explain: bi(
      'Пока пода не было, заявка ждала в Pending с событием `WaitForFirstConsumer`. Планировщик выбрал для пода worker-2 и записал выбор в аннотацию заявки `volume.kubernetes.io/selected-node`, провизионер создал диск на этом узле, и только после привязки диска планировщик поставил под.',
      'While there was no pod, the claim waited in Pending with the event `WaitForFirstConsumer`. The scheduler chose worker-2 for the pod and wrote the choice into the claim’s annotation `volume.kubernetes.io/selected-node`, the provisioner created the disk on that node, and only after the disk was bound did the scheduler place the pod.',
    ),
  },
];

export const TOPOLOGY_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m06-immediate-zone',
    bi(
      'Класс хранения с `volumeBindingMode: Immediate` создаёт диски облака, которые находятся в одной зоне. Заявку создали, диск появился в зоне a. Под требует узел в зоне b. Что будет с подом?',
      'A storage class with `volumeBindingMode: Immediate` creates cloud disks that sit in one zone. The claim was created and the disk appeared in zone a. The pod requires a node in zone b. What happens to the pod?',
    ),
    options(
      [bi('Он останется в Pending: в событии сказано, что узлы не подходят под node affinity тома.', 'It stays Pending: the event says the nodes do not match the volume’s node affinity.'), bi('Диск в зоне a нельзя подключить к узлу зоны b, а диск уже создан и привязан, и переносить его никто не станет.', 'A disk in zone a cannot be attached to a node in zone b, and the disk is already created and bound, and nobody will move it.')],
      [bi('Планировщик поставит под в зону a, нарушив требование пода.', 'The scheduler puts the pod into zone a, breaking the pod’s requirement.'), bi('Требования пода планировщик не нарушает никогда: под просто не встанет.', 'The scheduler never breaks a pod’s requirements: the pod simply does not get placed.')],
      [bi('Провизионер пересоздаст диск в зоне b.', 'The provisioner recreates the disk in zone b.'), bi('Привязанный диск провизионер не трогает: он работает только с заявками без диска.', 'The provisioner does not touch a bound disk: it works only with claims that have no disk.')],
    ),
    ['deep.wffc', 'deep.volume-topology'],
  ),
  mcq(
    'deep.q.m06-wffc-pending',
    bi(
      'Новая заявка класса с `WaitForFirstConsumer` уже час в Pending, событие — `waiting for first consumer to be created before binding`. Что сделать?',
      'A new claim of a class with `WaitForFirstConsumer` has been Pending for an hour, with the event `waiting for first consumer to be created before binding`. What should be done?',
    ),
    options(
      [bi('Ничего: создайте под, который её использует, и диск появится.', 'Nothing: create a pod that uses it, and the disk will appear.'), bi('Это не поломка, а ожидание: узел для диска выберет планировщик вместе с подом.', 'That is not a fault but waiting: the scheduler chooses the disk’s node together with the pod.')],
      [bi('Переключить класс на `Immediate`, чтобы диск создался сразу, не дожидаясь пода.', 'Switch the class to `Immediate`, so that the disk is created at once without waiting for a pod.'), bi('Режим привязки у класса нельзя поменять, и для локальных дисков `Immediate` как раз создаёт конфликты.', 'A class’s binding mode cannot be changed, and for local disks `Immediate` is what creates conflicts.')],
      [bi('Перезапустить провизионер: он, видимо, завис и не видит новую заявку.', 'Restart the provisioner: it has probably hung and does not see the new claim.'), bi('Провизионер ждёт решения планировщика, ему перезапуск не поможет.', 'The provisioner waits for the scheduler’s decision; a restart does not help it.')],
    ),
    ['deep.wffc'],
  ),
];

export const volumeTopology: Lesson = {
  id: 'deep.volume-topology',
  block: 'deep',
  title: bi('Топология: диск рядом с подом и WaitForFirstConsumer', 'Topology: the disk next to the pod, and WaitForFirstConsumer'),
  summary: bi(
    'Многие диски доступны не со всех узлов: локальный диск находится на одном узле, облачный — в одной зоне. Если создать диск раньше, чем выбран узел пода, под может не встать нигде. Режим WaitForFirstConsumer откладывает создание диска, пока планировщик не выберет узел, и диск появляется рядом с подом.',
    'Many disks are not reachable from every node: a local disk sits on one node, a cloud disk in one zone. If the disk is created before the pod’s node is chosen, the pod may fit nowhere. The WaitForFirstConsumer mode postpones creating the disk until the scheduler has chosen a node, and the disk appears next to the pod.',
  ),
  introduces: ['deep.volume-topology', 'deep.wffc'],
  uses: ['deep.pv', 'deep.pvc', 'deep.storageclass', 'deep.provisioner', 'deep.csi', 'deep.csi-node', 'deep.scheduler', 'deep.node-affinity', 'deep.label', 'deep.selector', 'deep.filter-score', 'deep.topology-spread', 'deep.events'],
  tier: 'core',
  minutes: 30,
  sources: srcs([V.topology, V.storageClasses, V.pv]),
  sections: [
    text('hook',
      'Сеть в облаке быстрая, но диск облака подключается только к машинам своей зоны доступности, а локальный диск NVMe установлен в одном-единственном сервере. [[deep.scheduler|Планировщик подов]] и провизионер дисков — разные программы, и если каждая из них решает сама, легко может получиться под, которому нет места ни на одном узле.',
      'The network in a cloud is fast, but a cloud disk attaches only to machines of its availability zone, and a local NVMe disk sits in one server altogether. The [[deep.scheduler|pod scheduler]] and the disk provisioner are different programs, and if each decides on its own, they easily end up with a pod that has no place on any node.',
      'hook'),
    text('idea',
      'Представьте холодильник, встроенный в кухню. Вынести его в другую квартиру нельзя: где поставили, там он и стоит. Если сначала купить и встроить холодильник, а потом выбирать квартиру, жить придётся там, где холодильник, даже если хотели в другом доме. Разумнее сначала выбрать квартиру, а потом ставить холодильник в неё.\n\nТак устроена [[deep.volume-topology|топология томов]]. У диска, доступного не отовсюду, в PV есть поле [[deep.node-affinity|`nodeAffinity`]]: на каких узлах его можно подключить. Режим `volumeBindingMode: Immediate` в классе создаёт диск сразу, как только появилась заявка, и провизионер выбирает место сам. Режим [[deep.wffc|`WaitForFirstConsumer`]] ждёт первого пода с этой заявкой: планировщик выбирает узел с учётом всех требований пода, и только потом провизионер создаёт диск там, куда встанет под.',
      'Picture a fridge built into a kitchen. You cannot take it to another flat: where it was installed, there it stays. If you first buy and install the fridge and only then choose the flat, you have to live where the fridge is, even if you wanted a different building. It is wiser to choose the flat first and then put the fridge into it.\n\nThat is how [[deep.volume-topology|volume topology]] works. A disk that is not reachable from everywhere has the field [[deep.node-affinity|`nodeAffinity`]] in its PV: on which nodes it can be attached. The class mode `volumeBindingMode: Immediate` creates the disk as soon as a claim appears, and the provisioner picks the place itself. The mode [[deep.wffc|`WaitForFirstConsumer`]] waits for the first pod with this claim: the scheduler chooses a node with all of the pod’s requirements in mind, and only then the provisioner creates the disk where the pod will run.'),
    ...model('look', 'deep.m06-topology', bi(
      'Модель показывает кластер из двух зон доступности, eu-1a и eu-1b, по два узла в каждой, и класс хранения `zonal`, диски которого подключаются только к узлам своей зоны. Вверху стоят класс, заявка `data`, контроллер томов, провизионер и планировщик, внизу зоны с узлами. Диск изображён зелёным прямоугольником, и видно, в какой момент он появляется, в какой зоне ложится и к какому узлу подключается. Сначала пройдите сценарий в режиме `Immediate` и посмотрите, что станет с подом, которому нужна зона eu-1b. Затем повторите его в режиме `WaitForFirstConsumer` и сравните, когда и где появляется диск.',
      'The model shows a cluster of two availability zones, eu-1a and eu-1b, with two nodes each, and the storage class `zonal`, whose disks attach only to nodes of their own zone. At the top are the class, the claim `data`, the volume controller, the provisioner and the scheduler; at the bottom the zones with their nodes. The disk is a green box, and you can see when it appears, which zone it lands in and which node it attaches to. First go through the scenario in `Immediate` mode and see what becomes of a pod that needs zone eu-1b. Then repeat it in `WaitForFirstConsumer` mode and compare when and where the disk appears.',
    ), bi(
      'Выберите режим в поле «Когда класс zonal создаёт диск». Кнопка «Создать заявку data» создаёт заявку, кнопка «Создать под db с требованием зоны eu-1b» создаёт под, а кнопка «Удалить под и заявку» возвращает пустой кластер. Шаги листаются кнопками «Шаг вперёд» и «Шаг назад», а перед некоторыми шагами модель спрашивает, что будет дальше. Щёлкните по диску, поду, заявке или узлу, чтобы прочитать его карточку. Под схемой видны события заявки и пода и поля, записанные в объектах.',
      'Choose the mode in the field “When the class zonal creates a disk”. The “Create the claim data” button creates the claim, “Create the pod db requiring zone eu-1b” creates the pod, and “Delete the pod and the claim” brings back an empty cluster. Step with “Step forward” and “Step back”; before some steps the model asks what happens next. Click the disk, the pod, the claim or a node to read its card. Under the drawing are the events of the claim and the pod and the fields written into the objects.',
    )),
    text('how',
      'Механика ожидания такая. Контроллер томов видит заявку класса `WaitForFirstConsumer` и не ищет ей диск, а пишет [[deep.events|событие]] `WaitForFirstConsumer`. Когда появляется под с этой заявкой, планировщик на этапе [[deep.filter-score|фильтрации]] проверяет и узлы, и тома: для привязанных дисков — подходит ли узел под их `nodeAffinity`, для ещё не созданных — может ли драйвер создать диск на этом узле. Выбрав узел, планировщик пишет его имя в аннотацию заявки `volume.kubernetes.io/selected-node` и ждёт. Провизионер создаёт диск с `nodeAffinity` на этот узел или его зону, контроллер томов привязывает заявку, и только тогда планировщик привязывает под к узлу. Какие ключи топологии у драйвера, видно в объекте CSINode узла.\n\nВ следующем шаге конфликт тот же, что в модели, но диск уже создан и привязан: администратор заранее поставил локальный диск на worker-1. Узел такого диска выбран раз и навсегда, и `WaitForFirstConsumer` поможет только новой заявке.',
      'The waiting works like this. The volume controller sees a claim of a `WaitForFirstConsumer` class and does not look for a disk; it writes the [[deep.events|event]] `WaitForFirstConsumer`. When a pod with this claim appears, the scheduler at its [[deep.filter-score|filtering]] step checks both nodes and volumes: for bound disks whether the node fits their `nodeAffinity`, for disks not yet created whether the driver can create one on this node. Having chosen a node, the scheduler writes its name into the claim’s annotation `volume.kubernetes.io/selected-node` and waits. The provisioner creates a disk with `nodeAffinity` for that node or its zone, the volume controller binds the claim, and only then the scheduler binds the pod to the node. A driver’s topology keys are visible in the node’s CSINode object.\n\nThe next step has the same conflict as the model, but the disk already exists and is bound: the administrator put a local disk on worker-1 in advance. The node of such a disk is fixed for good, and `WaitForFirstConsumer` helps only a new claim.'),
    ...term('try-topology', CONFLICT_SETUP, onReal(TOPO_TASKS, 'why'), bi(
      'В кластере два узла, worker-1 и worker-2, и учебный драйвер `hostpath.csi.k8s.io`, у которого каждый диск находится на одном узле, как локальный. Администратор заранее создал локальный диск `local-w1` на worker-1 с классом `local`, к нему привязана заявка `reports`, а под `report` с этой заявкой требует узел worker-2.',
      'Nodes worker-1 and worker-2 and the sample driver `hostpath.csi.k8s.io`, whose disks each sit on a single node, like local disks. The administrator has created the local disk `local-w1` on worker-1 with the class `local` in advance, the claim `reports` is bound to it, and pod `report` with this claim requires worker-2.',
    )),
    quiz('quiz-topology', 'deep.q.m06-immediate-zone', 'deep.q.m06-wffc-pending'),
    text('allowed',
      'Ограничить, где класс вообще может создавать диски, можно полем `allowedTopologies`: например, только в зонах `eu-1a` и `eu-1b`. Для облачных и локальных дисков `WaitForFirstConsumer` — разумный выбор по умолчанию, а `Immediate` оставляют хранилищам, доступным со всех узлов, вроде Ceph или NFS. У StatefulSet это особенно заметно: с `WaitForFirstConsumer` [[deep.topology-spread|правила распределения подов по зонам]] из модуля о нагрузках работают, потому что диск каждого пода создаётся в той зоне, которую выбрал планировщик.',
      'Where a class may create disks at all can be limited with `allowedTopologies`: for example, only in the zones `eu-1a` and `eu-1b`. For cloud and local disks `WaitForFirstConsumer` is a sensible default, while `Immediate` is left for storage reachable from every node, such as Ceph or NFS. With a StatefulSet this is especially visible: with `WaitForFirstConsumer` the [[deep.topology-spread|rules for spreading pods over zones]] from the workloads module work, because each pod’s disk is created in the zone the scheduler chose.'),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'У диска, доступного не со всех узлов, в PV есть `nodeAffinity`, и планировщик ставит под только туда, где диск можно подключить, а иначе пишет в события пода `didn\'t match PersistentVolume\'s node affinity`. `Immediate` создаёт диск сразу, `WaitForFirstConsumer` ждёт пода: планировщик пишет выбранный узел в аннотацию `volume.kubernetes.io/selected-node`, и диск создаётся там.',
        'A disk that is not reachable from every node has `nodeAffinity` in its PV, and the scheduler places the pod only where the disk can be attached; otherwise the event says `didn\'t match PersistentVolume\'s node affinity`. `Immediate` creates the disk at once, `WaitForFirstConsumer` waits for a pod: the scheduler writes the chosen node into the annotation `volume.kubernetes.io/selected-node`, and the disk is created there.',
      ),
    },
    practice(),
  ],
};
