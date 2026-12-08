// deep.x.m09-heartbeat — the node's pulse. Three nodes; the kubelet of each
// renews its Lease in kube-node-lease every 10 s (a light on the node and a
// lease card whose renewTime ticks). The learner stops the kubelet of one
// node: its light goes dark, the renewTime freezes, and some 50 s later
// (node-monitor-grace-period) the node lifecycle controller in
// kube-controller-manager sets Ready=Unknown and puts the unreachable taints
// on the node. tolerationSeconds after the taint (300 s, from the
// DefaultTolerationSeconds admission plugin) the node's pods are evicted from
// the API and the ReplicaSet starts replacements elsewhere, while the old
// containers keep running on the silent node until its kubelet returns.
// Break: kube-controller-manager stopped, so nobody marks the node at all.

import { h } from '../../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import { type Act, type Frame, type Knob, type Params, type Scene } from '../../explainers/kit';
import type { Obj as Thing } from '../../../../engine/scene';

export const HB_NODES = ['cp-1', 'worker-1', 'worker-2'];
/** node-monitor-grace-period of kube-controller-manager (default 50 s since Kubernetes 1.32). */
export const GRACE = 50;
/** node-monitor-period: how often the node lifecycle controller looks (5 s). */
export const MONITOR = 5;
/** The kubelet renews its lease every 10 s (nodeLeaseDurationSeconds 40, renew interval a quarter of it). */
export const RENEW = 10;
/** nodeLeaseDurationSeconds of the kubelet (default 40 s); the renew interval is a quarter of it. */
export const LEASE = 40;
/** The wall clock at t = 0, when the kubelet stops (UTC). Lease.spec.renewTime is a timestamp; the model shows its time of day. */
export const T0 = 9 * 3600 + 12 * 60;
/** The time of day of a model second, as a Lease's renewTime shows it. */
export function wall(sec: number): string {
  const x = T0 + sec;
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(Math.floor(x / 3600) % 24)}:${p(Math.floor(x / 60) % 60)}:${p(x % 60)}Z`;
}

type PodSt = 'ready' | 'notready' | 'ghost' | 'starting' | 'gone';
export interface HPod { name: string; node: number; st: PodSt }
export interface HNode { kubelet: boolean; renew: number; ready: 'True' | 'Unknown'; taints: boolean }
export interface HState { t: number; nodes: HNode[]; pods: HPod[]; kcm: boolean; pulse: boolean }

/** When the node lifecycle controller marks a node whose last renewal was at `last` (first check after the grace period). */
export function markedAt(last: number): number {
  return Math.ceil((last + GRACE + 1) / MONITOR) * MONITOR;
}

const POD_NAMES = ['web-7c9d4-k2x8p', 'web-7c9d4-m5q7r', 'web-7c9d4-t3v9w'];
const NEW_POD = 'web-7c9d4-z8n4c';

export function run(p: Params, broken: Set<string>): Frame<HState>[] {
  const victim = p.node === 'worker-1' ? 1 : 2;
  const tol = Number(p.tol);
  const phase = Number(p.phase);
  const kcm = !broken.has('nokcm');
  const frames: Frame<HState>[] = [];
  let st: HState = {
    t: 0,
    nodes: HB_NODES.map(() => ({ kubelet: true, renew: 0, ready: 'True', taints: false })),
    pods: POD_NAMES.map((name, i) => ({ name, node: i, st: 'ready' as PodSt })),
    kcm,
    pulse: true,
  };
  const push = (id: string, caption: Bi, focus: string, patch: Partial<HState>, stop?: Frame<HState>['stop']) => {
    st = { ...st, ...patch };
    frames.push({ id, caption, focus, state: st, ...(stop ? { stop } : {}) });
  };
  const at = (sec: number) => st.nodes.map((n) => (n.kubelet ? { ...n, renew: Math.floor(sec / RENEW) * RENEW } : n));
  const vName = HB_NODES[victim];

  push('start', bi(
    'На каждом узле работает kubelet, и раз в десять секунд он продлевает аренду своего узла в пространстве имён kube-node-lease. Лампа на узле вспыхивает при каждом продлении, а время renewTime на карточке аренды растёт.',
    'A kubelet runs on every node, and every ten seconds it renews its node’s lease in the namespace kube-node-lease. The light on the node flashes on every renewal, and the renewTime on the lease card goes up.'), 'lease-0', {});
  push('watcher', kcm ? bi(
    'Внутри kube-controller-manager работает контроллер жизненного цикла узлов. Каждые пять секунд он смотрит на время последнего продления аренды каждого узла. Пока аренды свежие, все узлы в состоянии Ready.',
    'Inside kube-controller-manager the node lifecycle controller runs. Every five seconds it looks at the time each node last renewed its lease. While the leases are fresh, every node is Ready.')
    : bi(
      'В этом кластере kube-controller-manager остановлен, поэтому контроллер жизненного цикла узлов не работает. Аренды продлеваются, но смотреть на них некому.',
      'In this cluster kube-controller-manager is stopped, so the node lifecycle controller does not run. The leases are renewed, but nobody looks at them.'), 'kcm', {});
  if (phase === 0) return frames;

  push('stop', fmt(bi(
    'Kubelet на {n} остановлен, например командой systemctl stop kubelet. Контейнеры подов на узле продолжают работать, потому что их держит containerd, а не kubelet. Лампа {n} больше не вспыхивает.',
    'The kubelet on {n} is stopped, say with systemctl stop kubelet. The pod containers on the node keep running: containerd holds them, not the kubelet. The light of {n} no longer flashes.'), { n: vName }), `node-${victim}`,
  { nodes: st.nodes.map((n, i) => (i === victim ? { ...n, kubelet: false } : n)) });
  for (const sec of [20, 40]) {
    push(`t${sec}`, fmt(bi(
      'Прошло {s} секунд. Две другие аренды продлены, а renewTime у {n} не меняется с {r}. Узел всё ещё Ready, потому что с последнего продления прошло меньше 50 секунд.',
      '{s} seconds have passed. The two other leases have been renewed, while the renewTime of {n} is stuck at {r}. The node is still Ready, because less than 50 seconds have passed since the last renewal.'), { s: sec, n: vName, r: wall(0) }), `lease-${victim}`,
    { t: sec, nodes: at(sec) });
  }
  const mark = markedAt(0);
  if (!kcm) {
    push('nomark', fmt(bi(
      'Прошло {s} секунд, аренда {n} давно не продлевалась, но узел по-прежнему Ready. Отметить его должен контроллер жизненного цикла узлов, а kube-controller-manager остановлен.',
      '{s} seconds have passed and the lease of {n} has not been renewed for a long time, yet the node is still Ready. The node lifecycle controller should mark it, and kube-controller-manager is stopped.'), { s: 120, n: vName }), 'kcm',
    { t: 120, nodes: at(120) },
    { tool: `$ kubectl get nodes\nNAME       STATUS   ROLES           AGE   VERSION\ncp-1       Ready    control-plane   12d   v1.36.7\nworker-1   Ready    <none>          12d   v1.36.7\nworker-2   Ready    <none>          12d   v1.36.7`,
      note: bi('Состояние узла пишут двое: kubelet сообщает, что жив, а контроллер в kube-controller-manager отмечает молчащий узел. Без контроллера кластер не узнаёт о потере узла, и поды на нём числятся готовыми.', 'Two parties write a node’s state: the kubelet reports that it is alive, and the controller in kube-controller-manager marks a silent node. Without the controller the cluster never learns the node is lost, and its pods still count as ready.') });
    return frames;
  }
  push('notready', fmt(bi(
    'Через {s} секунд контроллер видит, что аренда {n} не продлевалась дольше 50 секунд. Он ставит условию Ready значение Unknown с причиной NodeStatusUnknown и вешает на узел два запрета node.kubernetes.io/unreachable, NoSchedule и NoExecute.',
    'At {s} seconds the controller sees that the lease of {n} has not been renewed for more than 50 seconds. It sets the Ready condition to Unknown with the reason NodeStatusUnknown and puts two node.kubernetes.io/unreachable taints, NoSchedule and NoExecute, on the node.'), { s: mark, n: vName }), `node-${victim}`,
  { t: mark, nodes: at(mark).map((n, i) => (i === victim ? { ...n, ready: 'Unknown', taints: true } : n)), pods: st.pods.map((x) => (x.node === victim ? { ...x, st: 'notready' } : x)) });
  push('endpoints', fmt(bi(
    'Под {p} на узле {n} больше не считается готовым, и сервис перестаёт слать ему запросы. Сам под пока остаётся в API: запрет NoExecute он терпит {tol} секунд, такой срок ему добавил плагин допуска DefaultTolerationSeconds.',
    'The pod {p} on {n} no longer counts as ready, and the Service stops sending it requests. The pod itself stays in the API for now: it tolerates the NoExecute taint for {tol} seconds, a term the DefaultTolerationSeconds admission plugin added to it.'), { p: POD_NAMES[victim], n: vName, tol }), `pod-${victim}`, {});
  const evict = mark + tol;
  if (phase >= 1) {
    push('evict', fmt(bi(
      'Через {tol} секунд после запрета, на {s}-й секунде, контроллер удаляет под {p} из API. На самом узле контейнер этого пода продолжает работать, потому что остановить его может только kubelet, а он молчит.',
      '{tol} seconds after the taint, at second {s}, the controller deletes the pod {p} from the API. On the node itself the container of that pod keeps running, because only the kubelet could stop it, and the kubelet is silent.'), { tol, s: evict, p: POD_NAMES[victim] }), `pod-${victim}`,
    { t: evict, nodes: at(evict), pods: st.pods.map((x) => (x.node === victim ? { ...x, st: 'ghost' } : x)) });
    const dest = victim === 2 ? 1 : 2;
    push('replace', fmt(bi(
      'ReplicaSet видит, что подов web стало меньше, и создаёт {q}. Планировщик ставит его на {d}: на {n} висит запрет NoSchedule. Через несколько секунд новый под готов, и у сервиса снова три адреса.',
      'The ReplicaSet sees one web pod missing and creates {q}. The scheduler puts it on {d}: {n} carries the NoSchedule taint. A few seconds later the new pod is ready, and the Service has three addresses again.'), { q: NEW_POD, d: HB_NODES[dest], n: vName }), 'rs',
    { t: evict + 5, nodes: at(evict + 5), pods: [...st.pods, { name: NEW_POD, node: dest, st: 'ready' }] });
  }
  if (phase >= 2) {
    const back = evict + 60;
    push('back', fmt(bi(
      'Kubelet на {n} снова запущен. Он сразу продлевает аренду, контроллер возвращает узлу Ready и снимает запреты. Kubelet сверяет контейнеры с API и останавливает контейнер пода, которого в API больше нет.',
      'The kubelet on {n} is started again. It renews the lease at once, the controller sets the node back to Ready and removes the taints. The kubelet compares its containers with the API and stops the container of the pod the API no longer has.'), { n: vName }), `node-${victim}`,
    { t: back, nodes: st.nodes.map((n, i) => (i === victim ? { kubelet: true, renew: back, ready: 'True', taints: false } : { ...n, renew: Math.floor(back / RENEW) * RENEW })), pods: st.pods.filter((x) => x.st !== 'ghost') });
  }
  return frames;
}

const NODE = bi('Узлы', 'The nodes');
const POD = bi('Поды', 'The pods');
const knobs: Knob[] = [
  { id: 'node', label: bi('На каком узле остановить kubelet', 'Which node’s kubelet to stop'), kind: 'choice', default: 'worker-2', group: NODE, options: [{ id: 'worker-1', label: bi('worker-1', 'worker-1') }, { id: 'worker-2', label: bi('worker-2', 'worker-2') }] },
  { id: 'tol', label: bi('Сколько секунд под терпит запрет unreachable', 'How many seconds a pod tolerates the unreachable taint'), kind: 'range', min: 60, max: 300, step: 60, default: 300, unit: bi('с', 's'), group: POD },
  // The whole story plays by default: the kubelet stops, the node is marked, the pod is replaced, the kubelet returns.
  { id: 'phase', label: bi('Ход событий', 'The course of events'), kind: 'range', default: 2, hidden: true },
];

const actions: Act[] = [
  // Shortcuts to the key moments of the story; Play and the step buttons walk through all of them.
  { id: 'stop', label: bi('Остановить kubelet', 'Stop the kubelet'), apply: (p) => p, goto: 'stop' },
  { id: 'wait', label: bi('Подождать, пока истечёт терпение подов', 'Wait until the pods’ toleration runs out'), apply: (p) => p, goto: 'evict' },
  { id: 'start', label: bi('Запустить kubelet снова', 'Start the kubelet again'), apply: (p) => p, goto: 'back' },
];

/** `kubectl get nodes` for a frame. */
export function getNodes(st: HState): string {
  const rows = HB_NODES.map((n, i) => `${n.padEnd(9)}${(st.nodes[i].ready === 'True' ? 'Ready' : 'NotReady').padEnd(9)}${(i === 0 ? 'control-plane' : '<none>').padEnd(16)}12d   v1.36.7`);
  return ['NAME     STATUS   ROLES           AGE   VERSION', ...rows].join('\n');
}

const leaseCard = (i: number) => ({
  title: `Lease ${HB_NODES[i]}`,
  what: bi('Аренда узла в пространстве имён kube-node-lease. Её поле renewTime показывает, когда kubelet в последний раз сообщил, что узел жив.', 'The node’s lease in the namespace kube-node-lease. Its renewTime field shows when the kubelet last reported the node alive.'),
  who: bi('Аренду создаёт и продлевает kubelet своего узла.', 'The kubelet of the node creates and renews it.'),
  see: `kubectl -n kube-node-lease get lease ${HB_NODES[i]} -o yaml`,
});
const nodeCard = (i: number) => ({
  title: HB_NODES[i],
  what: bi('Узел кластера. Лампа вспыхивает, когда kubelet продлевает аренду, а метка показывает условие Ready из `kubectl get nodes`.', 'A node of the cluster. The light flashes when the kubelet renews the lease, and the badge shows the Ready condition from `kubectl get nodes`.'),
  who: bi('Объект Node регистрирует kubelet, условие Unknown и запреты ставит контроллер жизненного цикла узлов.', 'The kubelet registers the Node object; the node lifecycle controller sets Unknown and the taints.'),
  see: `kubectl describe node ${HB_NODES[i]}`,
});
const podCard = (i: number) => ({
  title: POD_NAMES[i],
  what: bi('Под Deployment web. Серый пунктир значит, что под больше не готов; бледный контур значит, что под удалён из API, а его контейнер ещё работает на узле.', 'A pod of the web Deployment. A grey dashed frame means the pod is no longer ready; a pale outline means the pod is deleted from the API while its container still runs on the node.'),
  who: bi('ReplicaSet web; выселяет его контроллер жизненного цикла узлов.', 'The web ReplicaSet; the node lifecycle controller evicts it.'),
  see: 'kubectl get pods -o wide',
});

export const heartbeatScene: Scene<HState> = {
  id: 'deep.x.m09-heartbeat',
  title: bi('Пульс узла', 'The node’s pulse'),
  summary: bi(
    'Вверху kube-controller-manager с контроллером жизненного цикла узлов и три карточки аренд из kube-node-lease. Внизу три узла с лампой пульса, состоянием Ready и подами web. Остановите kubelet одного узла и следите за его арендой, состоянием и подами.',
    'At the top: kube-controller-manager with the node lifecycle controller and three lease cards from kube-node-lease. At the bottom: three nodes with a pulse light, the Ready state and the web pods. Stop the kubelet of one node and watch its lease, its state and its pods.'),
  legend: [
    { cls: 'sw-ok', text: bi('kubelet продлевает аренду, узел Ready', 'the kubelet renews the lease, the node is Ready') },
    { cls: 'sw-err', text: bi('узел NotReady, на нём запреты unreachable', 'the node is NotReady and carries the unreachable taints') },
    { cls: 'sw-pale', text: bi('под удалён из API, контейнер ещё работает', 'the pod is deleted from the API, its container still runs') },
  ],
  knobs,
  actions,
  breaks: [{ id: 'nokcm', label: bi('kube-controller-manager остановлен', 'kube-controller-manager is stopped') }],
  asks: [{
    id: 'hb-when',
    prompt: bi('Kubelet на узле остановлен. Что покажет kubectl get nodes для этого узла через 30 секунд и через 60 секунд?', 'The kubelet on a node is stopped. What does kubectl get nodes show for that node after 30 seconds and after 60 seconds?'),
    options: [
      { id: 'rr', text: bi('Ready и через 30, и через 60 секунд', 'Ready both after 30 and after 60 seconds') },
      { id: 'rn', text: bi('Через 30 секунд Ready, через 60 секунд NotReady', 'Ready after 30 seconds, NotReady after 60 seconds') },
      { id: 'nn', text: bi('NotReady уже через 30 секунд', 'NotReady already after 30 seconds') },
    ],
    trigger: (c) => c.kind === 'frame' && c.id === 't20',
    resolve: (f) => {
      const v = (sec: number) => [...f].reverse().find((x) => x.state.t <= sec);
      const victim = f.find((x) => x.id === 'stop')?.state.nodes.findIndex((n: HNode) => !n.kubelet) ?? 2;
      const r30 = v(30)?.state.nodes[victim].ready === 'True';
      const r60 = v(60)?.state.nodes[victim].ready === 'True';
      return r30 && r60 ? 'rr' : r30 ? 'rn' : 'nn';
    },
    why: bi('Узел отмечает не kubelet, а контроллер в kube-controller-manager, и он ждёт 50 секунд без продления аренды. Через 30 секунд узел ещё Ready, к 60-й секунде он уже NotReady. Если kube-controller-manager остановлен, узел остаётся Ready.', 'It is not the kubelet that marks the node but the controller in kube-controller-manager, and it waits 50 seconds without a lease renewal. After 30 seconds the node is still Ready; by second 60 it is NotReady. With kube-controller-manager stopped, the node stays Ready.'),
  }],
  cards: {
    kcm: { title: bi('Контроллер жизненного цикла узлов', 'The node lifecycle controller'), what: bi('Часть kube-controller-manager. Раз в пять секунд проверяет аренды узлов. Если узел молчит дольше 50 секунд (флаг --node-monitor-grace-period), ставит Ready=Unknown и запреты unreachable, а по истечении терпения подов удаляет их.', 'Part of kube-controller-manager. Every five seconds it checks the nodes’ leases. If a node is silent for more than 50 seconds (the --node-monitor-grace-period flag), it sets Ready=Unknown and the unreachable taints, and once the pods’ toleration runs out it deletes them.'), who: bi('kube-controller-manager на узле control plane.', 'kube-controller-manager on a control-plane node.'), see: 'kubectl -n kube-system logs kube-controller-manager-cp-1 | grep -i node' },
    rs: { title: 'ReplicaSet web', what: bi('Держит три пода web и создаёт замену вместо удалённого.', 'Keeps three web pods and creates a replacement for a deleted one.'), who: bi('Deployment web.', 'The web Deployment.'), see: 'kubectl get rs -l app=web' },
    clock: { title: bi('Часы', 'The clock'), what: bi('Секунды с момента, когда остановили kubelet.', 'Seconds since the kubelet was stopped.'), who: bi('Модель.', 'The model.'), see: 'date' },
    'lease-0': leaseCard(0), 'lease-1': leaseCard(1), 'lease-2': leaseCard(2),
    'node-0': nodeCard(0), 'node-1': nodeCard(1), 'node-2': nodeCard(2),
    'pod-0': podCard(0), 'pod-1': podCard(1), 'pod-2': podCard(2),
    'pod-new': { title: NEW_POD, what: bi('Замена выселенного пода на другом узле.', 'The replacement of the evicted pod on another node.'), who: bi('ReplicaSet web и планировщик.', 'The web ReplicaSet and the scheduler.'), see: 'kubectl get pods -o wide' },
  },
  size: (narrow) => (narrow ? { w: 390, h: 574 } : { w: 800, h: 488 }),
  run,
  time: (f) => f.state.t,
  timeLabel: (sec) => `t = ${Math.round(sec)} ${t(bi('с', 's'))}`,
  clockCard: 'clock',
  clockAt: (size) => (size.w < 500 ? [200, 100] : [size.w - 110, 24]),
  drop: (key, target) => (key === 'plug-victim' && target === 'unplug' ? 'act:stop' : null),
  // The living model: the controller's gear turns, every node's light flashes
  // with the kubelet's lease renewal and the lease hourglass flips full again.
  // Pulled plug: the light goes dark, the sand runs out, the controller stamps
  // NotReady, the rack leans; after the toleration the replica detaches and
  // settles on a healthy node, leaving the still-running container behind.
  objects(f, v) {
    const st = f.state;
    const N = v.narrow;
    const victim = st.nodes.findIndex((n) => !n.kubelet);
    const out: Thing[] = [];
    const gearNote = bi('Шестерня контроллера узлов делает оборот за пять секунд: так часто контроллер проверяет аренды узлов.', 'The node controller’s gear turns once every five seconds, as often as it checks the nodes’ leases.');
    const lampNote = bi('Лампа на узле вспыхивает раз в десять секунд, когда kubelet продлевает аренду, и в тот же момент переворачиваются песочные часы аренды.', 'The light on a node flashes every ten seconds, when the kubelet renews the lease, and the lease hourglass flips over at the same moment.');
    const K = N ? { x: 6, y: 8, w: 378, h: 64 } : { x: 16, y: 14, w: 310, h: 70 };
    // The first step shows the nodes and their leases; the controller that watches them joins on the second.
    if (f.id !== 'start') out.push({ key: 'kcm', kind: 'box', ...K, label: 'kube-controller-manager', sub: t(st.kcm ? bi('контроллер узлов: проверка раз в 5 с', 'node controller: checks every 5 s') : bi('остановлен', 'stopped')), state: st.kcm ? undefined : 'err', props: { fam: 'cp', shape: 'hex' }, card: 'kcm' });
    if (f.id !== 'start') out.push({ key: 'gear', kind: 'gear', x: K.x + K.w - 58, y: K.y + (K.h - 38) / 2, w: 38, h: 38, state: st.kcm ? 'run' : 'stop', card: 'kcm', bg: st.kcm ? { kind: 'spin', period: MONITOR, note: gearNote } : undefined });
    // The Service's endpoints: a pod that is not ready leaves them (shown from the step that explains it).
    const ready = st.pods.filter((x) => x.st === 'ready').length;
    out.push({ key: 'ep', kind: 'counter', x: N ? 300 : 530, y: N ? 80 : 14, w: N ? 84 : 140, h: 40, label: 'Endpoints web', props: { n: f.id === 'notready' ? 3 : ready, suffix: ' / 3' }, card: 'rs', seq: 1 });
    out.push({ key: 'rs', kind: 'box', x: N ? 6 : 344, y: N ? 80 : 14, w: 170, h: N ? 40 : 46, label: 'ReplicaSet web', sub: 'replicas: 3', props: { fam: 'obj' }, card: 'rs' });
    const colW = N ? 128 : 260, rackW = N ? 118 : 240;
    const leaseY = N ? 132 : 100, rackY = N ? 234 : 184, rackH = N ? 280 : 250;
    const slotTop = N ? 112 : 72, slotGap = 46;
    for (let i = 0; i < 3; i++) {
      const n = st.nodes[i];
      const rx = (N ? 6 : 20) + i * colW;
      const left = n.kubelet ? 0 : Math.max(0, 1 - (st.t - n.renew) / LEASE);
      // The lease: an hourglass that a live kubelet flips every 10 s, and its renewTime.
      out.push({ key: `glass-${i}`, kind: 'hourglass', x: rx + 6, y: leaseY, value: n.kubelet ? 0.9 : left, card: `lease-${i}`, bg: n.kubelet ? { kind: 'flip', period: RENEW, note: lampNote } : undefined });
      const tx = N ? rx + 4 : rx + 48;
      out.push({ key: `lease-name-${i}`, kind: 'text', x: N ? rx + 42 : tx, y: leaseY + 2, w: N ? 80 : 190, label: N ? `lease\n${HB_NODES[i]}` : `lease ${HB_NODES[i]}`, props: { mono: true, size: 'small', wrap: N ? 9 : 0 }, card: `lease-${i}` });
      out.push({ key: `lease-renew-${i}`, kind: 'text', x: tx, y: N ? leaseY + 52 : leaseY + 18, w: N ? 118 : 190, label: N ? `renewTime:\n${wall(n.renew)}` : `renewTime: …T${wall(n.renew)}`, props: { mono: true, size: N ? 'tiny' : 'small', wrap: N ? 12 : 0 }, card: `lease-${i}` });
      if (!N) out.push({ key: `lease-dur-${i}`, kind: 'text', x: tx, y: leaseY + 34, w: 190, label: `leaseDurationSeconds: ${LEASE}`, state: 'muted', props: { mono: true, size: 'small' }, card: `lease-${i}` });
      if (!n.kubelet) out.push({ key: `lease-stale-${i}`, kind: 'text', x: tx, y: N ? leaseY + 78 : leaseY + 50, w: N ? 118 : 190, label: `⨯ ${t(bi('не продлевается', 'not renewed'))}`, state: 'err', props: { size: 'small' }, card: `lease-${i}` });
      // The node: a rack with a pulse light and the kubelet's plug.
      const bad = n.ready !== 'True';
      const taints = n.taints ? (N ? ['NoSchedule', 'NoExecute'] : ['unreachable:NoSchedule', 'unreachable:NoExecute']) : [];
      out.push({
        key: `node-${i}`, kind: 'rack', x: rx, y: rackY, w: rackW, h: rackH, label: HB_NODES[i], sub: bad ? '⨯ NotReady' : '✓ Ready', state: bad ? 'down' : 'ok', card: `node-${i}`, seq: 1,
        props: { slots: 3, slotTop, slotGap, taints, leanDeg: N ? 1.6 : 4, anchorsAt: N ? { socket: [rackW - 40, 50], stamp: [8, 76] } : { socket: [rackW - 74, 12] } },
      });
      out.push({ key: `lamp-${i}`, kind: 'lamp', at: `node-${i}/lamp`, state: n.kubelet ? 'on' : 'off', card: `node-${i}`, bg: n.kubelet ? { kind: 'pulse', period: RENEW, note: lampNote } : undefined });
      const isVictim = i === victim || (victim < 0 && HB_NODES[i] === v.p.node);
      const plugKey = isVictim ? 'plug-victim' : `plug-${i}`;
      const canPull = isVictim && n.kubelet && (f.id === 'start' || f.id === 'watcher');
      const floor: [number, number] = [rx + rackW / 2 + 4, rackY + rackH + 22];
      out.push({
        key: plugKey, kind: 'plug', ...(n.kubelet ? { at: `node-${i}/socket` } : { x: floor[0], y: floor[1] }), state: n.kubelet ? 'in' : 'out', label: 'kubelet', card: `node-${i}`, motion: undefined,
        drag: canPull ? { alt: 'act:stop', targets: [{ id: 'unplug', x: floor[0] + 16, y: floor[1] + 9, r: 60, label: bi('выдернуть', 'pull out') }] } : undefined,
      });
      if (bad) out.push({ key: `stamp-${i}`, kind: 'stamp', at: `node-${i}/stamp`, label: 'NotReady', state: 'err', card: `node-${i}`, seq: 0 });
      // Pods: a replica keeps its key when it moves to another node; the container left behind is a ghost.
      st.pods.filter((p) => p.node === i).forEach((p, k) => {
        const idx = POD_NAMES.indexOf(p.name);
        const replica = idx >= 0 ? idx : v.p.node === 'worker-1' ? 1 : 2;
        const replaced = p.st === 'ghost' && st.pods.some((q) => q.name === NEW_POD);
        const sub = p.st === 'ready' ? (N ? bi('готов', 'ready') : bi('готов', 'ready')) : p.st === 'notready' ? bi('не готов', 'not ready') : N ? bi('не в API', 'not in API') : bi('нет в API, контейнер работает', 'not in the API, container runs');
        out.push({
          key: replaced ? `ghost-${idx}` : `replica-${replica}`, kind: 'pod', at: `node-${i}/slot-${k}`, w: rackW - 16, h: 38,
          label: N ? p.name.replace('web-7c9d4-', 'web-') : p.name, sub: t(sub), state: p.st, card: idx >= 0 ? `pod-${idx}` : 'pod-new', seq: 2,
        });
        // An evicted pod on a silent node stays Terminating: only its kubelet could confirm the deletion.
        if (p.st === 'ghost') out.push({ key: `term-${idx}`, kind: 'stamp', at: `node-${i}/slot-${k}`, x: rackW - 16 - (N ? 96 : 116), y: -10, w: N ? 92 : 112, h: 24, label: 'Terminating', state: 'warn', card: idx >= 0 ? `pod-${idx}` : 'pod-new', seq: 1 });
      });
    }
    return out;
  },
  below(f) {
    return h('div.dx-below', {}, h('h5', {}, t(bi('Что покажет kubectl get nodes', 'What kubectl get nodes shows'))), h('pre.dx-term', {}, `$ kubectl get nodes\n${getNodes(f.state)}`));
  },
};
