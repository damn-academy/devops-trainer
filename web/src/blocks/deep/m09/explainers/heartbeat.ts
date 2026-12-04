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
import { el, rect, text, type Act, type Frame, type Knob, type Params, type Scene } from '../../explainers/kit';

export const HB_NODES = ['cp-1', 'worker-1', 'worker-2'];
/** node-monitor-grace-period of kube-controller-manager (default 50 s since Kubernetes 1.32). */
export const GRACE = 50;
/** node-monitor-period: how often the node lifecycle controller looks (5 s). */
export const MONITOR = 5;
/** The kubelet renews its lease every 10 s (nodeLeaseDurationSeconds 40, renew interval a quarter of it). */
export const RENEW = 10;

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
      'Прошло {s} секунд. Две другие аренды продлены, а renewTime у {n} застыл на нуле. Узел всё ещё Ready, потому что с последнего продления прошло меньше 50 секунд.',
      '{s} seconds have passed. The two other leases have been renewed, while the renewTime of {n} is stuck at zero. The node is still Ready, because less than 50 seconds have passed since the last renewal.'), { s: sec, n: vName }), `lease-${victim}`,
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
  { id: 'phase', label: bi('Ход событий', 'The course of events'), kind: 'range', default: 0, hidden: true },
];

const actions: Act[] = [
  { id: 'stop', label: bi('Остановить kubelet', 'Stop the kubelet'), apply: (p) => ({ ...p, phase: 0.5 }), when: (p) => Number(p.phase) === 0 },
  { id: 'wait', label: bi('Подождать, пока истечёт терпение подов', 'Wait until the pods’ toleration runs out'), apply: (p) => ({ ...p, phase: 1 }), when: (p) => Number(p.phase) === 0.5 },
  { id: 'start', label: bi('Запустить kubelet снова', 'Start the kubelet again'), apply: (p) => ({ ...p, phase: 2 }), when: (p) => Number(p.phase) === 1 },
  { id: 'reset', label: bi('Начать заново', 'Start over'), apply: (p) => ({ ...p, phase: 0 }), when: (p) => Number(p.phase) > 0 },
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
    trigger: (c) => c.kind === 'action' && c.id === 'stop',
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
    kcm: { title: bi('Контроллер жизненного цикла узлов', 'The node lifecycle controller'), what: bi('Часть kube-controller-manager. Раз в пять секунд проверяет аренды узлов. Если узел молчит дольше 50 секунд (флаг --node-monitor-grace-period), ставит Ready=Unknown и запреты unreachable, а по истечении терпения подов удаляет их.', 'Part of kube-controller-manager. Every five seconds it checks the nodes’ leases. If a node is silent for more than 50 seconds (the --node-monitor-grace-period flag), it sets Ready=Unknown and the unreachable taints, and once the pods’ toleration runs out it deletes them.'), who: bi('kube-controller-manager на узле управляющего слоя.', 'kube-controller-manager on a control-plane node.'), see: 'kubectl -n kube-system logs kube-controller-manager-cp-1 | grep -i node' },
    rs: { title: 'ReplicaSet web', what: bi('Держит три пода web и создаёт замену вместо удалённого.', 'Keeps three web pods and creates a replacement for a deleted one.'), who: bi('Deployment web.', 'The web Deployment.'), see: 'kubectl get rs -l app=web' },
    clock: { title: bi('Часы', 'The clock'), what: bi('Секунды с момента, когда остановили kubelet.', 'Seconds since the kubelet was stopped.'), who: bi('Модель.', 'The model.'), see: 'date' },
    'lease-0': leaseCard(0), 'lease-1': leaseCard(1), 'lease-2': leaseCard(2),
    'node-0': nodeCard(0), 'node-1': nodeCard(1), 'node-2': nodeCard(2),
    'pod-0': podCard(0), 'pod-1': podCard(1), 'pod-2': podCard(2),
    'pod-new': { title: NEW_POD, what: bi('Замена выселенного пода на другом узле.', 'The replacement of the evicted pod on another node.'), who: bi('ReplicaSet web и планировщик.', 'The web ReplicaSet and the scheduler.'), see: 'kubectl get pods -o wide' },
  },
  size: (narrow) => (narrow ? { w: 390, h: 620 } : { w: 800, h: 430 }),
  run,
  draw(g, f, v) {
    const st = f.state;
    const N = v.narrow;
    // top: the controller, the clock and the leases
    const K = N ? { x: 6, y: 8, w: 378, h: 56 } : { x: 20, y: 16, w: 250, h: 120 };
    g.append(el('kcm', heartbeatScene, st.kcm ? '' : 'pale', rect(K.x, K.y, K.w, K.h, st.kcm ? 'box-proc' : 'box-err', 6),
      text(K.x + 10, K.y + 20, 'kube-controller-manager', 'dx-mono'),
      text(K.x + 10, K.y + 38, t(st.kcm ? bi('контроллер узлов: проверка раз в 5 с', 'node controller: checks every 5 s') : bi('остановлен', 'stopped')), st.kcm ? 'dx-small' : 'dx-small dx-errt')));
    g.append(el('clock', heartbeatScene, '', text(N ? 300 : 30, N ? 84 : 160, `t = ${st.t} ${t(bi('с', 's'))}`, 'dx-big dx-mono')));
    for (let i = 0; i < 3; i++) {
      const L = N ? { x: 6 + i * 128, y: 96, w: 122, h: 54 } : { x: 300 + i * 165, y: 16, w: 155, h: 64 };
      const stale = !st.nodes[i].kubelet;
      g.append(el(`lease-${i}`, heartbeatScene, '', rect(L.x, L.y, L.w, L.h, stale ? 'box-warn' : 'box', 6),
        text(L.x + 8, L.y + 18, `lease ${HB_NODES[i]}`, 'dx-mono dx-small'),
        text(L.x + 8, L.y + 36, `renewTime: ${st.nodes[i].renew} ${t(bi('с', 's'))}`, 'dx-mono dx-small'),
        stale ? text(L.x + 8, L.y + (N ? 50 : 54), t(bi('не продлевается', 'not renewed')), 'dx-small dx-errt') : null));
    }
    g.append(el('rs', heartbeatScene, '', rect(N ? 6 : 300, N ? 158 : 96, N ? 160 : 160, 30, 'box', 6), text(N ? 86 : 380, N ? 177 : 115, 'ReplicaSet web', 'dx-mono dx-small', 0, 'middle')));
    // nodes
    const ny = N ? 200 : 180, nh = N ? 410 : 240;
    for (let i = 0; i < 3; i++) {
      const x = N ? 6 + i * 128 : 20 + i * 260, w = N ? 122 : 240;
      const n = st.nodes[i];
      const bad = n.ready !== 'True';
      const node = el(`node-${i}`, heartbeatScene, '', rect(x, ny, w, nh, bad ? 'x9-node-bad' : 'x9-node', 8),
        text(x + 10, ny + 20, HB_NODES[i], 'dx-mono dx-big'),
        text(x + 10, ny + 40, bad ? 'NotReady' : 'Ready', bad ? 'dx-small dx-errt' : 'dx-small dx-okt'));
      const lamp = rect(x + w - 30, ny + 8, 18, 18, n.kubelet ? (v.animate ? 'x9-lamp x9-pulse' : 'x9-lamp') : 'x9-lamp-off', 9);
      node.append(lamp, text(x + w - 36, ny + 22, 'kubelet', 'dx-small dx-muted', 0, 'end'));
      if (n.taints) {
        node.append(text(x + 10, ny + 60, 'unreachable:NoSchedule', 'dx-mono dx-small dx-errt'), text(x + 10, ny + 76, 'unreachable:NoExecute', 'dx-mono dx-small dx-errt'));
      }
      g.append(node);
      st.pods.filter((p) => p.node === i).forEach((p, k) => {
        const y = ny + 96 + k * 50;
        const cls = p.st === 'ready' ? 'x9-pod' : p.st === 'notready' ? 'x9-pod x9-notready' : 'x9-pod x9-ghost';
        const idx = POD_NAMES.indexOf(p.name);
        const sub = p.st === 'ready' ? bi('готов', 'ready') : p.st === 'notready' ? bi('не готов', 'not ready') : bi('нет в API, контейнер работает', 'not in the API, container runs');
        g.append(el(idx >= 0 ? `pod-${idx}` : 'pod-new', heartbeatScene, '', rect(x + 8, y, w - 16, 40, cls, 5),
          text(x + 14, y + 16, N ? p.name.replace('web-7c9d4-', 'web-') : p.name, 'dx-mono dx-small'),
          text(x + 14, y + 32, t(sub), 'dx-small dx-muted', N ? 18 : 0)));
      });
    }
  },
  below(f) {
    return h('div.dx-below', {}, h('h5', {}, t(bi('Что покажет kubectl get nodes', 'What kubectl get nodes shows'))), h('pre.dx-term', {}, `$ kubectl get nodes\n${getNodes(f.state)}`));
  },
};
