// deep.m06-topology — where a zonal disk appears. Two availability zones with
// two nodes each, a storage class whose disks attach only to nodes of their
// zone, a claim `data` and a pod `db` that requires zone eu-1b. The learner
// creates the claim, then the pod, with the class in Immediate or
// WaitForFirstConsumer mode. With Immediate the provisioner places the disk
// itself (zone eu-1a) as soon as the claim appears, and the pod stays Pending
// with the real kube-scheduler message; with WaitForFirstConsumer the claim
// waits, the scheduler picks worker-3 and writes the selected-node
// annotation, the disk appears in zone eu-1b, the claim binds and the pod
// runs. The disk is an object that flies out of the provisioner and lands in
// a zone, then moves into the node next to the pod.
//
// Event texts: persistentvolume-controller (pkg/controller/volume/persistentvolume),
// sig-storage-lib-external-provisioner, kube-scheduler v1.37 FitError and
// VolumeBinding binder.go (ErrReasonNodeConflict).

import { h } from '../../../../core/dom';
import { bi, t, type Bi } from '../../../../core/i18n';
import { el, mover, rect, text, type Act, type Frame, type Knob, type Params, type Pt, type Scene } from '../../explainers/kit';

export const NODES = ['worker-1', 'worker-2', 'worker-3', 'worker-4'];
export const ZONES = ['eu-1a', 'eu-1b'];
const zoneOf = (n: number) => (n < 2 ? 0 : 1);
const PV = 'pvc-7c2e91d4';
const PROV = 'disk.csi.example.com';

export const FAIL_MSG = "0/4 nodes are available: 2 node(s) didn't match PersistentVolume's node affinity, 2 node(s) didn't match Pod's node affinity/selector. preemption: 0/4 nodes are available: 4 Preemption is not helpful for scheduling.";
export const WAIT_MSG = 'waiting for first consumer to be created before binding';
export const SELECTED = 'volume.kubernetes.io/selected-node';

export interface TState {
  claim: 'none' | 'pending' | 'bound';
  /** The node written into the claim's selected-node annotation. */
  selected: number | null;
  disk: { zone: number; node: number | null } | null;
  /** Where the disk comes from in this frame (it flies out of the provisioner). */
  diskFrom: 'prov' | 'zone' | null;
  pod: { node: number | null; pending: boolean } | null;
  /** The scheduler's verdict per node: ok, pod (the pod's own rule), vol (the volume). */
  marks: ('ok' | 'pod' | 'vol' | null)[];
  claimEvents: string[];
  podEvents: string[];
}

const ev = (type: string, reason: string, from: string, msg: string) => `${type.padEnd(8)}${reason.padEnd(23)}${from.padEnd(29)}${msg}`;
const PVC_CTRL = 'persistentvolume-controller';
const PROV_SRC = `${PROV}_csi-controller-0_…`;
const provEvents = [
  ev('Normal', 'ExternalProvisioning', PVC_CTRL, `Waiting for a volume to be created either by the external provisioner '${PROV}' or manually by the system administrator. If volume creation is delayed, please verify that the provisioner is running and correctly registered.`),
  ev('Normal', 'Provisioning', PROV_SRC, 'External provisioner is provisioning volume for claim "default/data"'),
  ev('Normal', 'ProvisioningSucceeded', PROV_SRC, `Successfully provisioned volume ${PV}`),
];

export function run(p: Params): Frame<TState>[] {
  const wffc = p.mode === 'wffc';
  const phase = Number(p.phase);
  const frames: Frame<TState>[] = [];
  let st: TState = { claim: 'none', selected: null, disk: null, diskFrom: null, pod: null, marks: [null, null, null, null], claimEvents: [], podEvents: [] };
  const push = (id: string, caption: Bi, focus: string, patch: Partial<TState>, stop?: Frame<TState>['stop']) => {
    st = { ...st, diskFrom: null, ...patch };
    frames.push({ id, caption, focus, state: st, ...(stop ? { stop } : {}) });
  };

  push('start', bi(
    'В кластере две зоны доступности, eu-1a и eu-1b, и в каждой по два узла. Диск облака подключается только к узлам своей зоны, поэтому от того, в какой зоне он появится, зависит, где сможет работать под с этим диском.',
    'The cluster has two availability zones, eu-1a and eu-1b, with two nodes in each. A cloud disk attaches only to nodes of its own zone, so the zone it appears in decides where a pod with that disk can run.'), 'zone-1', {});
  push('class', wffc
    ? bi('Класс хранения zonal работает в режиме WaitForFirstConsumer. Провизионер не создаст диск по одной заявке: он дождётся, пока планировщик выберет узел для первого пода с этой заявкой.', 'The storage class zonal works in WaitForFirstConsumer mode. The provisioner will not create a disk for a claim alone: it waits until the scheduler has chosen a node for the first pod with that claim.')
    : bi('Класс хранения zonal работает в режиме Immediate. Провизионер создаст диск, как только появится заявка этого класса, и не будет ждать пода, который её использует.', 'The storage class zonal works in Immediate mode. The provisioner will create a disk as soon as a claim of this class appears, without waiting for a pod that uses it.'), 'class', {});
  if (phase < 1) return frames;

  push('claim', bi(
    'Вы создали заявку data на 10 ГиБ класса zonal. Контроллер томов ищет для неё свободный диск, но подходящего диска в кластере нет, и заявка пока в Pending.',
    'You created the claim data for 10 GiB of class zonal. The volume controller looks for a free disk for it, but the cluster has no fitting disk, and the claim is Pending for now.'), 'claim', { claim: 'pending' });
  if (wffc) {
    push('w-wait', bi(
      'Контроллер томов видит, что класс ждёт первого пода, и не передаёт заявку провизионеру. Заявка остаётся в Pending с событием WaitForFirstConsumer, а диска нет ни в одной зоне.',
      'The volume controller sees that the class waits for the first pod and does not hand the claim to the provisioner. The claim stays Pending with the event WaitForFirstConsumer, and there is no disk in either zone.'), 'binder', { claimEvents: [ev('Normal', 'WaitForFirstConsumer', PVC_CTRL, WAIT_MSG)] });
  } else {
    push('i-provision', bi(
      'Провизионер видит заявку без диска и вызывает у драйвера CreateVolume. О будущем поде он ничего не знает, поэтому зону выбирает драйвер, и диск появляется в зоне eu-1a. В PV записано поле nodeAffinity с зоной eu-1a.',
      'The provisioner sees a claim without a disk and calls CreateVolume on the driver. It knows nothing about the future pod, so the driver chooses the zone, and the disk appears in zone eu-1a. The PV gets a nodeAffinity field with zone eu-1a.'), 'prov', { disk: { zone: 0, node: null }, diskFrom: 'prov', claimEvents: provEvents });
    push('i-bind', bi(
      'Контроллер томов привязывает заявку data к новому PV, и заявка переходит в Bound. С этого момента диск закреплён за заявкой, и в другую зону его никто не перенесёт.',
      'The volume controller binds the claim data to the new PV, and the claim goes Bound. From now on the disk belongs to the claim, and nobody will move it to another zone.'), 'claim', { claim: 'bound' });
  }
  if (phase < 2) return frames;

  push('pod', bi(
    'Вы создали под db, который подключает заявку data и требует узел зоны eu-1b: так записано в его nodeAffinity по метке topology.kubernetes.io/zone. Под встаёт в очередь планировщика.',
    'You created the pod db, which mounts the claim data and requires a node of zone eu-1b: its nodeAffinity says so for the label topology.kubernetes.io/zone. The pod joins the scheduler’s queue.'), 'pod', { pod: { node: null, pending: false } });
  if (!wffc) {
    push('i-filter', bi(
      'Планировщик проверяет все четыре узла. Узлы worker-1 и worker-2 стоят в зоне eu-1a, а под требует eu-1b, поэтому они не подходят поду. Узлы worker-3 и worker-4 подходят поду, но диск заявки лежит в зоне eu-1a и к ним не подключится.',
      'The scheduler checks all four nodes. worker-1 and worker-2 are in zone eu-1a while the pod requires eu-1b, so they do not fit the pod. worker-3 and worker-4 fit the pod, but the claim’s disk lies in zone eu-1a and cannot attach to them.'), 'sched', { marks: ['pod', 'pod', 'vol', 'vol'] });
    push('i-pending', bi(
      'Подходящего узла нет, и под db остаётся в Pending с событием FailedScheduling. Планировщик будет повторять попытки, но ничего не изменится: диск уже привязан к заявке в зоне eu-1a.',
      'No node fits, and the pod db stays Pending with the event FailedScheduling. The scheduler keeps retrying, but nothing will change: the disk is already bound to the claim in zone eu-1a.'), 'pod',
    { pod: { node: null, pending: true }, podEvents: [ev('Warning', 'FailedScheduling', 'default-scheduler', FAIL_MSG)] },
    { tool: `$ kubectl describe pod db\n  Warning  FailedScheduling  default-scheduler  ${FAIL_MSG}`,
      note: bi('Две части события называют две причины сразу. Узлы зоны eu-1a не подходят самому поду, а к узлам зоны eu-1b не подключается его диск. Исправить это можно, только удалив заявку вместе с пустым диском и создав её заново в классе с режимом WaitForFirstConsumer.', 'The two parts of the event name two reasons at once. The nodes of zone eu-1a do not fit the pod itself, and its disk cannot attach to the nodes of zone eu-1b. The only fix is to delete the claim together with the empty disk and create it again in a class with WaitForFirstConsumer mode.') });
    return frames;
  }
  push('w-filter', bi(
    'Планировщик проверяет все четыре узла. Узлы зоны eu-1a не подходят поду. Для worker-3 и worker-4 он проверяет, может ли класс создать диск рядом с ними, и класс разрешает обе зоны, поэтому оба узла подходят.',
    'The scheduler checks all four nodes. The nodes of zone eu-1a do not fit the pod. For worker-3 and worker-4 it checks whether the class can create a disk next to them, and the class allows both zones, so both nodes fit.'), 'sched', { marks: ['pod', 'pod', 'ok', 'ok'] });
  push('w-select', bi(
    'Планировщик выбирает worker-3 и записывает его имя в аннотацию заявки volume.kubernetes.io/selected-node. Сам под он к узлу пока не привязывает, потому что у пода ещё нет диска.',
    'The scheduler picks worker-3 and writes its name into the claim’s annotation volume.kubernetes.io/selected-node. It does not bind the pod to the node yet, because the pod has no disk so far.'), 'sel', { selected: 2 });
  push('w-provision', bi(
    'Провизионер видит аннотацию и вызывает CreateVolume с требованием «доступен с узла worker-3», поэтому драйвер создаёт диск в зоне eu-1b. В PV записано поле nodeAffinity с зоной eu-1b.',
    'The provisioner sees the annotation and calls CreateVolume with the requirement “reachable from worker-3”, so the driver creates the disk in zone eu-1b. The PV gets a nodeAffinity field with zone eu-1b.'), 'prov', { disk: { zone: 1, node: null }, diskFrom: 'prov', claimEvents: [...st.claimEvents, ...provEvents] });
  push('w-bind', bi(
    'Контроллер томов привязывает заявку data к новому PV, и заявка переходит в Bound. Диск лежит в той же зоне, что и выбранный узел.',
    'The volume controller binds the claim data to the new PV, and the claim goes Bound. The disk lies in the same zone as the chosen node.'), 'claim', { claim: 'bound' });
  push('w-run', bi(
    'Все заявки пода привязаны, и планировщик привязывает под db к worker-3. Диск подключается к этому узлу, kubelet монтирует его в каталог пода, и под запускается.',
    'All the pod’s claims are bound, and the scheduler binds the pod db to worker-3. The disk attaches to that node, the kubelet mounts it into the pod’s directory, and the pod starts.'), 'node-2',
  { pod: { node: 2, pending: false }, disk: { zone: 1, node: 2 }, diskFrom: 'zone', podEvents: [ev('Normal', 'Scheduled', 'default-scheduler', 'Successfully assigned default/db to worker-3')] });
  return frames;
}

// ── scene ─────────────────────────────────────────────────────────────────

const knobs: Knob[] = [
  { id: 'mode', label: bi('Когда класс zonal создаёт диск (volumeBindingMode)', 'When the class zonal creates a disk (volumeBindingMode)'), kind: 'choice', default: 'immediate', group: bi('Класс хранения', 'Storage class'), options: [
    { id: 'immediate', label: bi('Сразу по заявке (Immediate)', 'At once for the claim (Immediate)') },
    { id: 'wffc', label: bi('Когда появится под (WaitForFirstConsumer)', 'When a pod appears (WaitForFirstConsumer)') },
  ] },
  { id: 'phase', label: bi('Шаг', 'Step'), kind: 'range', default: 0, hidden: true },
];

const actions: Act[] = [
  { id: 'claim', label: bi('Создать заявку data', 'Create the claim data'), apply: (p) => ({ ...p, phase: 1 }), when: (p) => Number(p.phase) === 0 },
  { id: 'pod', label: bi('Создать под db с требованием зоны eu-1b', 'Create the pod db requiring zone eu-1b'), apply: (p) => ({ ...p, phase: 2 }), when: (p) => Number(p.phase) === 1 },
  { id: 'reset', label: bi('Удалить под и заявку', 'Delete the pod and the claim'), apply: (p) => ({ ...p, phase: 0 }), when: (p) => Number(p.phase) > 0 },
];

const nodeCard = (n: number) => ({
  title: NODES[n],
  what: bi(`Узел зоны ${ZONES[zoneOf(n)]}. У него метка topology.kubernetes.io/zone=${ZONES[zoneOf(n)]}, и диск облака подключается к нему, только если лежит в той же зоне.`, `A node of zone ${ZONES[zoneOf(n)]}. It has the label topology.kubernetes.io/zone=${ZONES[zoneOf(n)]}, and a cloud disk attaches to it only if it lies in the same zone.`),
  who: bi('Узел регистрирует kubelet, метку зоны ставит облачный контроллер или администратор.', 'The kubelet registers the node; the cloud controller or an administrator sets the zone label.'),
  see: `kubectl get node ${NODES[n]} -L topology.kubernetes.io/zone`,
});
const zoneCard = (z: number) => ({
  title: bi(`Зона ${ZONES[z]}`, `Zone ${ZONES[z]}`),
  what: bi('Зона доступности — отдельная часть облака со своим питанием и сетью. Диск облака создаётся в одной зоне и к машинам других зон не подключается.', 'An availability zone is a separate part of a cloud with its own power and network. A cloud disk is created in one zone and does not attach to machines of other zones.'),
  who: bi('Зоны задаёт облако, узлы получают метку topology.kubernetes.io/zone.', 'The cloud defines the zones; nodes get the label topology.kubernetes.io/zone.'),
  see: 'kubectl get nodes -L topology.kubernetes.io/zone',
});

const mark = (m: TState['marks'][number]): Bi | null => m === 'ok' ? bi('подходит', 'fits') : m === 'pod' ? bi('не та зона для пода', 'wrong zone for the pod') : m === 'vol' ? bi('диск сюда не подключится', 'disk cannot attach here') : null;

export const topologyScene: Scene<TState> = {
  id: 'deep.m06-topology',
  title: bi('Где появится диск: Immediate и WaitForFirstConsumer', 'Where the disk appears: Immediate and WaitForFirstConsumer'),
  summary: bi(
    'Вверху объекты и программы control plane: класс хранения, заявка data, контроллер томов, провизионер и планировщик. Внизу две зоны по два узла. Зелёный прямоугольник изображает диск: он вылетает из провизионера, ложится в зону и переезжает в узел, когда под запускается. Пунктирная рамка означает, что объект ещё ждёт, а жёлтая плашка на заявке обозначает аннотацию с выбранным узлом. Под схемой выводятся события заявки и пода.',
    'At the top are the objects and programs of the control plane: the storage class, the claim data, the volume controller, the provisioner and the scheduler. At the bottom are two zones with two nodes each. The green box is the disk: it flies out of the provisioner, lands in a zone and moves into a node when the pod starts. A dashed frame means an object is still waiting; the yellow tag on the claim is the annotation with the chosen node. Under the drawing are the events of the claim and the pod.'),
  legend: [
    { cls: 'sw-x6-disk', text: bi('диск и его PV', 'the disk and its PV') },
    { cls: 'sw-x6-wait', text: bi('заявка ждёт диск (Pending)', 'the claim waits for a disk (Pending)') },
    { cls: 'sw-x6-ann', text: bi('аннотация volume.kubernetes.io/selected-node', 'the annotation volume.kubernetes.io/selected-node') },
    { cls: 'sw-x6-pod-wait', text: bi('под ещё не на узле', 'the pod is not on a node yet') },
    { cls: 'sw-x6-no', text: bi('узел не подошёл планировщику', 'the node did not fit the scheduler') },
  ],
  knobs,
  actions,
  asks: [
    {
      id: 'wffc-claim',
      prompt: bi('Класс zonal работает в режиме WaitForFirstConsumer. Вы создаёте заявку data, а ни одного пода с этой заявкой ещё нет. Когда появится диск?', 'The class zonal works in WaitForFirstConsumer mode. You create the claim data, and there is no pod with this claim yet. When does the disk appear?'),
      options: [
        { id: 'now', text: bi('Сразу, в зоне, которую выберет драйвер', 'At once, in the zone the driver chooses') },
        { id: 'later', text: bi('После того как планировщик выберет узел для пода', 'After the scheduler chooses a node for a pod') },
      ],
      trigger: (c, p) => c.kind === 'action' && c.id === 'claim' && p.mode === 'wffc',
      resolve: (f) => (f.some((x) => x.id === 'i-provision') ? 'now' : 'later'),
      why: bi('В режиме WaitForFirstConsumer контроллер томов не передаёт заявку провизионеру, пока нет пода. Узел выбирает планировщик, записывает его в аннотацию заявки, и только тогда провизионер создаёт диск рядом с этим узлом.', 'In WaitForFirstConsumer mode the volume controller does not hand the claim to the provisioner while there is no pod. The scheduler chooses the node, writes it into the claim’s annotation, and only then the provisioner creates the disk next to that node.'),
    },
    {
      id: 'immediate-pod',
      prompt: bi('Класс zonal работает в режиме Immediate, и диск заявки data уже создан и привязан в зоне eu-1a. Вы создаёте под db с этой заявкой, который требует узел зоны eu-1b. Что будет с подом?', 'The class zonal works in Immediate mode, and the disk of the claim data is already created and bound in zone eu-1a. You create the pod db with this claim, which requires a node of zone eu-1b. What happens to the pod?'),
      options: [
        { id: 'moved', text: bi('Провизионер пересоздаст диск в eu-1b, и под запустится там', 'The provisioner recreates the disk in eu-1b, and the pod starts there') },
        { id: 'zone-a', text: bi('Планировщик поставит под в зону eu-1a, рядом с диском', 'The scheduler puts the pod into zone eu-1a, next to the disk') },
        { id: 'pending', text: bi('Под останется в Pending: ни один узел не подходит', 'The pod stays Pending: no node fits') },
      ],
      trigger: (c, p) => c.kind === 'action' && c.id === 'pod' && p.mode === 'immediate',
      resolve: (f) => (f.at(-1)!.state.pod?.pending ? 'pending' : f.at(-1)!.state.pod?.node !== null && zoneOf(f.at(-1)!.state.pod!.node!) === 0 ? 'zone-a' : 'moved'),
      why: bi('Требование пода планировщик не нарушает, поэтому зона eu-1a отпадает. Привязанный диск провизионер не трогает, а диск зоны eu-1a к узлам зоны eu-1b не подключается, поэтому отпадает и зона eu-1b.', 'The scheduler never breaks the pod’s requirement, so zone eu-1a is out. The provisioner does not touch a bound disk, and a disk of zone eu-1a does not attach to nodes of zone eu-1b, so zone eu-1b is out too.'),
    },
  ],
  cards: {
    class: { title: 'StorageClass zonal', what: bi('Класс хранения называет провизионер дисков и поле volumeBindingMode. Immediate просит создать диск сразу по заявке, WaitForFirstConsumer — только когда планировщик выберет узел для пода.', 'The storage class names the disk provisioner and the field volumeBindingMode. Immediate asks for a disk at once for a claim, WaitForFirstConsumer only once the scheduler has chosen a node for a pod.'), who: bi('Администратор кластера.', 'The cluster administrator.'), see: 'kubectl get storageclass zonal -o yaml' },
    claim: { title: bi('Заявка data (PVC)', 'The claim data (PVC)'), what: bi('Заявка на диск 10 ГиБ класса zonal. Пунктирная рамка означает, что она в Pending, сплошная — что она привязана к PV (Bound).', 'A claim for a 10 GiB disk of class zonal. A dashed frame means it is Pending, a solid one that it is bound to a PV (Bound).'), who: bi('Владелец приложения, командой kubectl apply.', 'The application owner, with kubectl apply.'), see: 'kubectl describe pvc data' },
    sel: { title: 'volume.kubernetes.io/selected-node', what: bi('Аннотация заявки, в которую планировщик пишет выбранный для пода узел. Провизионер читает её и создаёт диск, доступный с этого узла.', 'An annotation of the claim into which the scheduler writes the node chosen for the pod. The provisioner reads it and creates a disk reachable from that node.'), who: bi('kube-scheduler, плагин VolumeBinding.', 'kube-scheduler, the VolumeBinding plugin.'), see: "kubectl get pvc data -o jsonpath='{.metadata.annotations}'" },
    binder: { title: bi('Контроллер томов', 'The volume controller'), what: bi('Связывает заявки с PV. Для заявки класса WaitForFirstConsumer он ждёт пода и пишет событие WaitForFirstConsumer, а для Immediate сразу передаёт её провизионеру.', 'Binds claims to PVs. For a claim of a WaitForFirstConsumer class it waits for a pod and writes the event WaitForFirstConsumer; for Immediate it hands the claim to the provisioner at once.'), who: bi('Работает в kube-controller-manager под именем persistentvolume-controller.', 'It runs in kube-controller-manager as persistentvolume-controller.'), see: 'kubectl get events --field-selector involvedObject.name=data' },
    prov: { title: bi('Провизионер', 'The provisioner'), what: bi('Вспомогательный контейнер external-provisioner драйвера CSI. Видит заявку своего класса без диска, вызывает у драйвера CreateVolume и создаёт PV с полем nodeAffinity, где записана зона диска.', 'The external-provisioner sidecar of the CSI driver. It sees a claim of its class without a disk, calls CreateVolume on the driver and creates a PV with a nodeAffinity field holding the disk’s zone.'), who: bi('Работает в поде контроллерной части драйвера CSI.', 'It runs in the pod of the CSI driver’s controller part.'), see: `kubectl logs -n kube-system csi-controller-0 -c csi-provisioner` },
    sched: { title: 'kube-scheduler', what: bi('Выбирает узел для пода. На этапе фильтрации он отбрасывает узлы, которые не подходят поду, и узлы, к которым не подключится диск пода, а для ещё не созданного диска спрашивает, разрешает ли класс создать его рядом с узлом.', 'Chooses a node for a pod. At its filtering step it drops nodes that do not fit the pod and nodes the pod’s disk cannot attach to, and for a disk not created yet it asks whether the class allows creating it next to the node.'), who: bi('Компонент control plane Kubernetes.', 'A component of the Kubernetes control plane.'), see: 'kubectl describe pod db' },
    pod: { title: bi('Под db', 'The pod db'), what: bi('Под подключает заявку data и в поле nodeAffinity требует узел с меткой topology.kubernetes.io/zone=eu-1b. Пунктирная рамка означает, что он ещё не привязан к узлу.', 'The pod mounts the claim data and in its nodeAffinity field requires a node labelled topology.kubernetes.io/zone=eu-1b. A dashed frame means it is not bound to a node yet.'), who: bi('Владелец приложения, командой kubectl apply.', 'The application owner, with kubectl apply.'), see: 'kubectl get pod db -o wide' },
    disk: { title: bi(`Диск и PV ${PV}`, `The disk and the PV ${PV}`), what: bi('Диск облака, созданный драйвером по вызову CreateVolume, и описывающий его PV. Поле nodeAffinity в PV говорит, с узлов какой зоны диск доступен; планировщик ставит под только туда.', 'A cloud disk created by the driver on CreateVolume, and the PV that describes it. The PV’s nodeAffinity field says from which zone’s nodes the disk is reachable; the scheduler places the pod only there.'), who: bi('Провизионер, когда заявке нужен диск.', 'The provisioner, when a claim needs a disk.'), see: `kubectl get pv ${PV} -o yaml` },
    'zone-0': zoneCard(0), 'zone-1': zoneCard(1),
    'node-0': nodeCard(0), 'node-1': nodeCard(1), 'node-2': nodeCard(2), 'node-3': nodeCard(3),
  },
  size: (narrow) => (narrow ? { w: 390, h: 760 } : { w: 800, h: 500 }),
  run: (p) => run(p),
  draw(g, f, v) {
    const st = f.state;
    const N = v.narrow;
    const B = N
      ? { cls: [6, 6, 185, 72], claim: [199, 6, 185, 86], binder: [6, 100, 120, 62], prov: [132, 100, 120, 62], sched: [258, 100, 126, 62], queue: [258, 170, 126, 48] }
      : { cls: [12, 12, 140, 76], claim: [162, 12, 170, 92], binder: [342, 12, 130, 76], prov: [482, 12, 140, 76], sched: [632, 12, 156, 76], queue: [632, 100, 156, 52] };
    const box = (id: string, r: number[], cls: string, title: string, sub: string, extra?: string) =>
      g.append(el(id, topologyScene, '', rect(r[0], r[1], r[2], r[3], cls, 6),
        text(r[0] + 8, r[1] + 18, title, 'dx-big', 0),
        text(r[0] + 8, r[1] + 34, sub, 'dx-small', N ? 22 : 26, 'start', 13),
        extra ? text(r[0] + 8, r[1] + r[3] - 10, extra, 'dx-small dx-mono') : null));
    const wffc = v.p.mode === 'wffc';
    box('class', B.cls, 'x6-obj', 'StorageClass zonal', wffc ? 'WaitForFirstConsumer' : 'Immediate');
    const claimCls = st.claim === 'pending' ? 'x6-obj-wait' : 'x6-obj';
    const claimSub = st.claim === 'none' ? t(bi('ещё не создана', 'not created yet')) : st.claim === 'pending' ? 'Pending' : `Bound → ${PV}`;
    g.append(el('claim', topologyScene, st.claim === 'none' ? 'pale' : '', rect(B.claim[0], B.claim[1], B.claim[2], B.claim[3], claimCls, 6),
      text(B.claim[0] + 8, B.claim[1] + 18, t(bi('Заявка data', 'Claim data')), 'dx-big'),
      text(B.claim[0] + 8, B.claim[1] + 34, claimSub, 'dx-small dx-mono')));
    if (st.selected !== null) {
      const ax = B.claim[0] + 6, ay = B.claim[1] + B.claim[3] - 36;
      g.append(el('sel', topologyScene, v.animate && f.id === 'w-select' ? 'dx-pop' : '', rect(ax, ay, B.claim[2] - 12, 30, 'x6-ann', 4),
        text(ax + 6, ay + 12, 'selected-node:', 'dx-small dx-mono'),
        text(ax + 6, ay + 25, NODES[st.selected], 'dx-small dx-mono')));
    }
    g.append(el('binder', topologyScene, '', rect(B.binder[0], B.binder[1], B.binder[2], B.binder[3], 'box-proc', 6),
      text(B.binder[0] + 8, B.binder[1] + 18, t(bi('Контроллер\nтомов', 'Volume\ncontroller')), 'dx-big', 0, 'start', 16),
      text(B.binder[0] + 8, B.binder[1] + 52, t(bi('привязывает', 'binds claims')), 'dx-small')));
    box('prov', B.prov, 'box-proc', t(bi('Провизионер', 'Provisioner')), 'CreateVolume');
    box('sched', B.sched, 'box-proc', 'kube-scheduler', t(bi('выбирает узел', 'chooses a node')));

    // zones and nodes
    const zr = (z: number) => (N ? [6, 228 + z * 266, 378, 256] : [12 + z * 396, 176, 380, 316]);
    const nr = (n: number) => {
      const [zx, zy] = zr(zoneOf(n));
      const i = n % 2;
      return N ? [zx + 8 + i * 185, zy + 26, 177, 160] : [zx + 10 + i * 185, zy + 28, 175, 200];
    };
    const diskSlot = (n: number): Pt => { const r = nr(n); return [r[0] + 10, r[1] + (N ? 92 : 112)]; };
    const shelf = (z: number): Pt => { const r = zr(z); return N ? [r[0] + 104, r[1] + 196] : [r[0] + 105, r[1] + 244]; };
    for (const z of [0, 1]) {
      const r = zr(z);
      g.append(el(`zone-${z}`, topologyScene, '', rect(r[0], r[1], r[2], r[3], 'x6-zone', 8), text(r[0] + 10, r[1] + 18, t(bi(`Зона ${ZONES[z]}`, `Zone ${ZONES[z]}`)), 'dx-big')));
    }
    for (let n = 0; n < 4; n++) {
      const r = nr(n);
      const m = st.marks[n];
      const cls = m === 'ok' ? 'x6-node-ok' : m ? 'x6-node-no' : 'x6-node';
      const lbl = mark(m);
      g.append(el(`node-${n}`, topologyScene, '', rect(r[0], r[1], r[2], r[3], cls, 6),
        text(r[0] + 8, r[1] + 17, NODES[n], 'dx-mono dx-big'),
        text(r[0] + 8, r[1] + 31, `zone=${ZONES[zoneOf(n)]}`, 'dx-small dx-mono dx-muted'),
        lbl ? text(r[0] + 8, r[1] + r[3] - 10, t(lbl), m === 'ok' ? 'dx-small dx-okt' : 'dx-small dx-errt') : null));
    }
    // the pod
    if (st.pod) {
      const W = N ? 157 : 155, H = 40;
      const queue: Pt = [B.queue[0] + (B.queue[2] - W) / 2, B.queue[1] + 4];
      const at: Pt = st.pod.node === null ? queue : [nr(st.pod.node)[0] + 10, nr(st.pod.node)[1] + (N ? 44 : 50)];
      const from = st.pod.node !== null && f.id === 'w-run' ? queue : undefined;
      const status = st.pod.node !== null ? 'Running' : st.pod.pending ? 'Pending' : t(bi('в очереди', 'queued'));
      g.append(el('pod', topologyScene, '', mover(from, at, v,
        rect(0, 0, W, H, st.pod.node !== null ? 'x6-pod' : 'x6-pod-wait', 5),
        text(8, 16, t(bi('под db', 'pod db')), 'dx-small dx-mono'),
        text(8, 31, `${status} · zone=eu-1b`, st.pod.pending ? 'dx-small dx-errt' : 'dx-small'))));
    }
    // the disk
    if (st.disk) {
      const W = N ? 157 : 170, H = 44;
      const to: Pt = st.disk.node !== null ? diskSlot(st.disk.node) : shelf(st.disk.zone);
      const from: Pt | undefined = st.diskFrom === 'prov' ? [B.prov[0], B.prov[1] + 20] : st.diskFrom === 'zone' ? shelf(st.disk.zone) : undefined;
      g.append(el('disk', topologyScene, '', mover(from, to, v,
        rect(0, 0, W, H, 'x6-disk', 8),
        text(8, 16, `PV ${PV}`, 'dx-small dx-mono'),
        text(8, 32, `10Gi · zone=${ZONES[st.disk.zone]}`, 'dx-small dx-mono'))));
    }
  },
  below(f) {
    const st = f.state;
    const parts: HTMLElement[] = [];
    if (st.claimEvents.length) parts.push(h('h5', {}, t(bi('События заявки: kubectl describe pvc data', 'Claim events: kubectl describe pvc data'))), h('pre.dx-term', {}, st.claimEvents.join('\n')));
    if (st.selected !== null || st.disk) {
      const lines: string[] = [];
      if (st.selected !== null) lines.push('# kubectl get pvc data -o yaml', 'metadata:', '  annotations:', `    ${SELECTED}: ${NODES[st.selected]}`);
      if (st.disk) lines.push(`# kubectl get pv ${PV} -o yaml`, 'spec:', '  nodeAffinity:', '    required:', '      nodeSelectorTerms:', '      - matchExpressions:', '        - key: topology.kubernetes.io/zone', '          operator: In', `          values: [${ZONES[st.disk.zone]}]`);
      parts.push(h('h5', {}, t(bi('Что записано в объектах', 'What the objects say'))), h('pre.dx-term', {}, lines.join('\n')));
    }
    if (st.podEvents.length) parts.push(h('h5', {}, t(bi('События пода: kubectl describe pod db', 'Pod events: kubectl describe pod db'))), h('pre.dx-term', {}, st.podEvents.join('\n')));
    return parts.length ? h('div.dx-below', {}, ...parts) : null;
  },
  delta(_prev, next, c, p0, p1) {
    if (c.kind !== 'param' || c.id !== 'mode' || p0.mode === p1.mode) return null;
    const ph = Number(p1.phase);
    const end = next.at(-1)!.state;
    if (p1.mode === 'wffc') {
      return ph === 0
        ? bi('Класс переключён на WaitForFirstConsumer: заявка этого класса будет ждать пода, и диск появится только рядом с выбранным для пода узлом.', 'The class is switched to WaitForFirstConsumer: a claim of this class will wait for a pod, and the disk will appear only next to the node chosen for the pod.')
        : end.pod?.node !== null && end.pod
          ? bi('Заявка создана заново в классе с WaitForFirstConsumer. Диск появился в зоне eu-1b рядом с узлом worker-3, и под db работает.', 'The claim is created again in a class with WaitForFirstConsumer. The disk appeared in zone eu-1b next to worker-3, and the pod db runs.')
          : bi('Заявка создана заново в классе с WaitForFirstConsumer, и теперь она ждёт пода, а диска пока нет ни в одной зоне.', 'The claim is created again in a class with WaitForFirstConsumer, and now it waits for a pod, with no disk in either zone so far.');
    }
    return ph === 0
      ? bi('Класс переключён на Immediate: провизионер создаст диск сразу по заявке и выберет зону сам, ничего не зная о будущем поде.', 'The class is switched to Immediate: the provisioner will create a disk at once for a claim and choose the zone itself, knowing nothing about the future pod.')
      : end.pod?.pending
        ? bi('Заявка создана заново в классе с Immediate. Диск сразу появился в зоне eu-1a, и под db, которому нужна зона eu-1b, остался в Pending.', 'The claim is created again in a class with Immediate. The disk appeared in zone eu-1a at once, and the pod db, which needs zone eu-1b, stayed Pending.')
        : bi('Заявка создана заново в классе с Immediate, и диск сразу появился в зоне eu-1a, хотя пода ещё нет.', 'The claim is created again in a class with Immediate, and the disk appeared in zone eu-1a at once, though there is no pod yet.');
  },
};
