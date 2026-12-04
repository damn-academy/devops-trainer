// deep.drain — node maintenance and the disruption budget. Three nodes, the
// Deployment web spread one per node, a DaemonSet pod on every node and a
// PodDisruptionBudget drawn as a turnstile with a counter in front of the API
// server. The learner presses «cordon worker-1» and «drain worker-1»: drain
// sends every pod of the node as an envelope to the eviction API; the
// turnstile lets it through while ALLOWED DISRUPTIONS > 0 and bounces it with
// the real 429 otherwise. A passed pod terminates, the ReplicaSet creates a
// replacement, the scheduler puts it on another node, and only when the new
// pod is Ready does the counter recover. Under the drawing: the transcript of
// kubectl drain and the PDB columns.

import { h, s } from '../../../../core/dom';
import { bi, fmt, pluralRu, t, type Bi } from '../../../../core/i18n';
import { el, envelope, mover, rect, text, type Act, type Frame, type Knob, type Params, type Scene } from '../../explainers/kit';

export const NODES = ['worker-1', 'worker-2', 'worker-3'];
const HASH = 'web-5d4f8c7b9';
const SUF = ['x7k2p', 'm4q9z', 'b8n3t', 'r2w6c', 'h5j7d', 'f9s4v'];
const NEW_SUF = ['k3d8s', 'p6t2m'];
const DS = ['node-agent-q8w2e', 'node-agent-l5v9n', 'node-agent-z3c6y'];

export interface DPod { name: string; app: 'web' | 'ds'; node: number | null; state: 'ready' | 'starting' | 'term' | 'pending' }
export interface DState {
  cordoned: boolean;
  pods: DPod[];
  healthy: number;
  allowed: number;
  /** The envelope of an eviction request: where it is and what happened to it. */
  env: { pod: string; fate: 'pass' | 'bounce' } | null;
  lines: string[];
  room: boolean;
  /** The time since drain started, in seconds. */
  sec: number | null;
  /** The MIN AVAILABLE and MAX UNAVAILABLE columns of kubectl get pdb. */
  cols: [string, string];
}

export interface DEff { replicas: number; mode: 'min' | 'max'; val: number; delay: number; room: boolean; ignoreDs: boolean; phase: number }

export function effective(p: Params, broken: Set<string>): DEff {
  const replicas = Number(p.replicas);
  return {
    replicas,
    mode: broken.has('minall') ? 'min' : (p.mode as 'min' | 'max'),
    val: broken.has('minall') ? replicas : Number(p.val),
    delay: Number(p.delay),
    room: !!p.room && !broken.has('noroom'),
    ignoreDs: !broken.has('nods'),
    // a break describes a drain that goes wrong, so it runs the drain
    phase: broken.size ? 2 : Number(p.phase),
  };
}

/** ALLOWED DISRUPTIONS of the budget for a number of ready pods. */
export function allowedFor(e: Pick<DEff, 'replicas' | 'mode' | 'val'>, healthy: number): number {
  const desired = e.mode === 'min' ? e.val : e.replicas - e.val;
  return Math.max(0, healthy - desired);
}

const shortName = (n: string) => n.replace(`${HASH}-`, 'web-');
const err429 = (pod: string) => `error when evicting pods/"${pod}" -n "default" (will retry after 5s): Cannot evict pod as it would violate the pod's disruption budget.`;
const podsRu = (n: number) => `${n} ${pluralRu(n, ['под', 'пода', 'подов'])}`;

export function run(p: Params, broken: Set<string>): Frame<DState>[] {
  const e = effective(p, broken);
  const frames: Frame<DState>[] = [];
  const pods: DPod[] = [
    ...Array.from({ length: e.replicas }, (_, i): DPod => ({ name: `${HASH}-${SUF[i]}`, app: 'web', node: i % 3, state: 'ready' })),
    ...DS.map((name, j): DPod => ({ name, app: 'ds', node: j, state: 'ready' })),
  ];
  let st: DState = { cordoned: false, pods, healthy: e.replicas, allowed: allowedFor(e, e.replicas), env: null, lines: [], room: e.room, sec: null, cols: e.mode === 'min' ? [String(e.val), 'N/A'] : ['N/A', String(e.val)] };
  const push = (id: string, caption: Bi, focus: string, patch: Partial<DState>, stop?: Frame<DState>['stop']) => {
    st = { ...st, ...patch };
    st.allowed = allowedFor(e, st.healthy);
    frames.push({ id, caption, focus, state: st, ...(stop ? { stop } : {}) });
  };
  const setPod = (name: string, patch: Partial<DPod>) => st.pods.map((x) => (x.name === name ? { ...x, ...patch } : x));

  push('start', bi(
    'На каждом из трёх узлов работает под web и служебный под node-agent. Перед API-сервером стоит турникет: он пропускает просьбу убрать под web, только пока на его счётчике больше нуля.',
    'Each of the three nodes runs a web pod and a node-agent system pod. A turnstile stands in front of the API server: it lets a request to remove a web pod through only while its counter is above zero.'), 'pdb', {});
  const desired = e.mode === 'min' ? e.val : e.replicas - e.val;
  push('budget', fmt(bi(
    'Турникет изображает бюджет перебоев PodDisruptionBudget web-pdb. Он требует, чтобы готовыми оставались не меньше {d} из {r} подов web. Сейчас готовы все {r}, поэтому нарушить можно {a}, и это число стоит на счётчике.',
    'The turnstile is the PodDisruptionBudget web-pdb. It requires at least {d} of the {r} web pods to stay ready. All {r} are ready now, so {a} may be disrupted, and that number is on the counter.'),
  { d: desired, r: e.replicas, a: allowedFor(e, e.replicas) }), 'pdb', {});
  if (e.phase === 0) return frames;

  if (e.phase === 1) {
    push('cordon', bi(
      'Команда kubectl cordon ставит на worker-1 отметку SchedulingDisabled. Работающие поды остаются на месте, но новые поды планировщик на этот узел больше не поставит.',
      'kubectl cordon marks worker-1 SchedulingDisabled. The running pods stay where they are, but the scheduler will place no new pods on this node.'),
    'node-0', { cordoned: true, lines: ['$ kubectl cordon worker-1', 'node/worker-1 cordoned'] });
    return frames;
  }

  const cmd = `$ kubectl drain worker-1${e.ignoreDs ? ' --ignore-daemonsets' : ''}`;
  push('drain-cordon', bi(
    'Команда kubectl drain сначала делает то же, что cordon: закрывает worker-1 для новых подов. Затем она собирает список подов узла, которые нужно убрать.',
    'kubectl drain first does what cordon does: it closes worker-1 to new pods. Then it lists the pods on the node that have to go.'),
  'node-0', { cordoned: true, lines: [cmd, 'node/worker-1 cordoned'] });
  if (!e.ignoreDs) {
    push('ds-refuse', bi(
      'На worker-1 работает под DaemonSet node-agent. Убрать его бесполезно, DaemonSet тут же поставит его обратно, поэтому drain без флага --ignore-daemonsets отказывается работать и ничего не выселяет.',
      'worker-1 runs the DaemonSet pod node-agent. Removing it is pointless, since the DaemonSet would put it right back, so drain without --ignore-daemonsets refuses to work and evicts nothing.'),
    'pod-ds', { lines: [...st.lines, `error: unable to drain node "worker-1" due to error: cannot delete DaemonSet-managed Pods (use --ignore-daemonsets to ignore): kube-system/${DS[0]}, continuing command...`, 'There are pending nodes to be drained:', ' worker-1', `cannot delete DaemonSet-managed Pods (use --ignore-daemonsets to ignore): kube-system/${DS[0]}`] },
    { tool: `error: unable to drain node "worker-1" due to error: cannot delete DaemonSet-managed Pods (use --ignore-daemonsets to ignore): kube-system/${DS[0]}, continuing command...\nThere are pending nodes to be drained:\n worker-1`,
      note: bi('Узел уже закрыт для новых подов, но ни один под с него не ушёл. Запустите команду снова с флагом --ignore-daemonsets: поды DaemonSet останутся на узле, остальные будут выселены.', 'The node is already closed to new pods, but no pod has left it. Run the command again with --ignore-daemonsets: DaemonSet pods stay on the node, the others are evicted.') });
    return frames;
  }
  push('ds-skip', bi(
    'Под node-agent принадлежит DaemonSet, который держит по одному такому поду на каждом узле. Флаг --ignore-daemonsets разрешает оставить его на месте, и kubectl предупреждает об этом.',
    'The node-agent pod belongs to a DaemonSet that keeps one such pod on every node. The --ignore-daemonsets flag lets it stay, and kubectl warns about it.'),
  'pod-ds', { lines: [...st.lines, `Warning: ignoring DaemonSet-managed Pods: kube-system/${DS[0]}`] });

  const victims = st.pods.filter((x) => x.app === 'web' && x.node === 0).map((x) => x.name);
  /** Replacements that were scheduled but are not ready yet. */
  const waiting: string[] = [];
  let k = 0;
  let sec = 0;
  const target = () => {
    const count = (j: number) => st.pods.filter((x) => x.app === 'web' && x.node === j && x.state !== 'term').length;
    return count(1) <= count(2) ? 1 : 2;
  };
  const becomeReady = (name: string, id: string) => {
    sec += e.delay;
    push(id, fmt(bi(
      'Через {d} с проверка готовности нового пода {pod} проходит, и он становится готовым. Готовых подов снова {h}, и счётчик турникета поднимается до {a}.',
      'After {d} s the readiness probe of the new pod {pod} passes, and it becomes ready. {h} pods are ready again, and the turnstile counter goes up to {a}.'),
    { d: e.delay, pod: shortName(name), h: st.healthy + 1, a: allowedFor(e, st.healthy + 1) }), 'pdb', { pods: setPod(name, { state: 'ready' }), healthy: st.healthy + 1, env: null, sec });
  };

  for (let i = 0; i < victims.length; i++) {
    const v = victims[i];
    if (allowedFor(e, st.healthy) === 0) {
      if (waiting.length) {
        const tries = Math.max(1, Math.ceil(e.delay / 5));
        push(`ev${i + 1}-bounce`, fmt(bi(
          'Запрос на выселение {pod} приходит к турникету, а счётчик стоит на нуле. API-сервер отвечает отказом с кодом 429, и kubectl повторяет запрос каждые 5 секунд, пока новый под не станет готовым.',
          'The eviction request for {pod} reaches the turnstile, and the counter is at zero. The API server answers with a 429 refusal, and kubectl retries every 5 seconds until the new pod becomes ready.'),
        { pod: shortName(v) }), 'pdb', { env: { pod: v, fate: 'bounce' }, lines: [...st.lines, ...Array(tries).fill(err429(v))] });
        becomeReady(waiting.shift()!, `ev${i + 1}-ready`);
      } else {
        const rep = Array(3).fill(err429(v));
        push(`ev${i + 1}-stuck`, fmt(bi(
          'Запрос на выселение {pod} упирается в турникет со счётчиком 0. Ни один новый под не станет готовым, поэтому счётчик не поднимется, и kubectl будет повторять запрос бесконечно.',
          'The eviction request for {pod} hits the turnstile at 0. No new pod is going to become ready, so the counter will not go up, and kubectl will retry forever.'),
        { pod: shortName(v) }), 'pdb', { env: { pod: v, fate: 'bounce' }, lines: [...st.lines, ...rep, '…'] },
        { tool: `${err429(v)}\n${err429(v)}\n${err429(v)}\n…`,
          note: e.val >= e.replicas && e.mode === 'min'
            ? bi('Бюджет требует, чтобы готовыми оставались все поды, поэтому добровольно убрать нельзя ни один. Узнают такой бюджет по столбцу ALLOWED DISRUPTIONS, равному 0, в выводе kubectl get pdb.', 'The budget requires every pod to stay ready, so not a single one may be removed voluntarily. You spot such a budget by ALLOWED DISRUPTIONS = 0 in kubectl get pdb.')
            : bi('Замена предыдущего пода не нашла узла и ждёт в Pending, поэтому готовых подов не прибавляется. Пока для неё не появится место, drain не закончится.', 'The replacement of the previous pod found no node and hangs in Pending, so the number of ready pods does not grow. Until there is room for it, drain will not finish.') });
        return frames;
      }
    }
    push(`ev${i + 1}-pass`, fmt(bi(
      'kubectl отправляет в eviction API просьбу выселить {pod}. Счётчик больше нуля, турникет пропускает запрос, и счётчик сразу уменьшается на единицу.',
      'kubectl sends the eviction API a request to evict {pod}. The counter is above zero, the turnstile lets it through, and the counter drops by one at once.'),
    { pod: shortName(v) }), 'api', { env: { pod: v, fate: 'pass' }, pods: setPod(v, { state: 'term' }), healthy: st.healthy - 1, lines: [...st.lines, `evicting pod default/${v}`], sec });
    const fresh = `${HASH}-${NEW_SUF[k++]}`;
    if (e.room) {
      const j = target();
      push(`ev${i + 1}-gone`, fmt(bi(
        'Под {pod} получает сигнал TERM, завершается и исчезает. ReplicaSet замечает, что подов стало меньше, и создаёт новый под {fresh}, а планировщик ставит его на {node}, потому что worker-1 закрыт.',
        'Pod {pod} gets TERM, shuts down and disappears. The ReplicaSet sees one pod missing and creates {fresh}, and the scheduler puts it on {node}, because worker-1 is closed.'),
      { pod: shortName(v), fresh: shortName(fresh), node: NODES[j] }), 'rs', { env: null, pods: [...setPod(v, { state: 'term', node: null }).filter((x) => x.name !== v), { name: fresh, app: 'web', node: j, state: 'starting' }], lines: [...st.lines, `pod/${v} evicted`] });
      waiting.push(fresh);
    } else {
      push(`ev${i + 1}-gone`, fmt(bi(
        'Под {pod} завершается и исчезает. ReplicaSet создаёт новый под {fresh}, но worker-1 закрыт, а на двух других узлах нет свободного места, и новый под остаётся в Pending.',
        'Pod {pod} shuts down and disappears. The ReplicaSet creates {fresh}, but worker-1 is closed and the other two nodes have no free room, so the new pod stays Pending.'),
      { pod: shortName(v), fresh: shortName(fresh) }), 'pending', { env: null, pods: [...st.pods.filter((x) => x.name !== v), { name: fresh, app: 'web', node: null, state: 'pending' }], lines: [...st.lines, `pod/${v} evicted`] });
    }
  }
  push('drained', fmt(bi(
    'На worker-1 остался только под DaemonSet, и kubectl drain сообщает, что узел освобождён. Теперь его можно перезагрузить или обновить. Готовых подов web сейчас {h} из {r}.',
    'Only the DaemonSet pod is left on worker-1, and kubectl drain reports the node drained. It can now be rebooted or upgraded. {h} of {r} web pods are ready right now.'),
  { h: st.healthy, r: e.replicas }), 'node-0', { lines: [...st.lines, 'node/worker-1 drained'] });
  if (!e.room) {
    const pend = st.pods.filter((x) => x.state === 'pending').map((x) => x.name);
    push('no-room', fmt(bi(
      'Новый под {pod} так и ждёт узла, поэтому готовых подов web меньше, чем нужно, и счётчик стоит на {a}. Следующий drain любого узла упрётся в турникет.',
      'The new pod {pod} still waits for a node, so fewer web pods are ready than required, and the counter stays at {a}. The next drain of any node will hit the turnstile.'),
    { pod: shortName(pend[0]), a: st.allowed }), 'pending', {},
    { tool: `$ kubectl describe pod ${pend[0]}\n  Warning  FailedScheduling  default-scheduler  0/3 nodes are available: 1 node(s) were unschedulable, 2 Insufficient cpu. preemption: 0/3 nodes are available: 1 Preemption is not helpful for scheduling, 2 No preemption victims found for incoming pod.`,
      note: bi('Один узел закрыт командой cordon (were unschedulable), на двух других не хватает процессора. Перед обслуживанием узла проверьте, что остальным хватит места на его поды.', 'One node is closed by cordon (were unschedulable), the other two lack CPU. Before maintenance, check that the other nodes have room for its pods.') });
    return frames;
  }
  for (const w of [...waiting]) becomeReady(w, `ready-${shortName(w)}`);
  return frames;
}

// ── scene ─────────────────────────────────────────────────────────────────

const APP = bi('Приложение web', 'The web application');
const PDB = bi('Бюджет перебоев web-pdb', 'The disruption budget web-pdb');
const CLUSTER = bi('Кластер', 'The cluster');

const knobs: Knob[] = [
  { id: 'replicas', label: bi('Сколько реплик у Deployment web', 'How many replicas the web Deployment has'), kind: 'range', min: 3, max: 6, step: 1, default: 3, group: APP },
  { id: 'delay', label: bi('Через сколько секунд новый под становится готовым', 'How many seconds a new pod takes to become ready'), kind: 'range', min: 0, max: 60, step: 5, default: 10, unit: bi('с', 's'), group: APP },
  { id: 'mode', label: bi('Как бюджет задаёт границу', 'How the budget sets its limit'), kind: 'choice', default: 'min', group: PDB, options: [
    { id: 'min', label: bi('Сколько подов должно остаться (minAvailable)', 'How many must stay (minAvailable)') },
    { id: 'max', label: bi('Сколько подов можно потерять (maxUnavailable)', 'How many may be lost (maxUnavailable)') },
  ] },
  { id: 'val', label: bi('Число подов в бюджете', 'The number of pods in the budget'), kind: 'range', min: 0, max: 6, step: 1, default: 2, group: PDB },
  { id: 'room', label: bi('На остальных узлах есть место для новых подов', 'The other nodes have room for new pods'), kind: 'toggle', default: true, group: CLUSTER },
  { id: 'phase', label: bi('Шаг обслуживания', 'Maintenance step'), kind: 'range', default: 0, hidden: true },
];

const actions: Act[] = [
  { id: 'cordon', label: bi('cordon worker-1', 'cordon worker-1'), apply: (p) => ({ ...p, phase: 1 }), when: (p) => Number(p.phase) === 0 },
  { id: 'drain', label: bi('drain worker-1', 'drain worker-1'), apply: (p) => ({ ...p, phase: 2 }), when: (p) => Number(p.phase) < 2 },
  { id: 'uncordon', label: bi('uncordon worker-1 и начать заново', 'uncordon worker-1 and start over'), apply: (p) => ({ ...p, phase: 0 }), when: (p) => Number(p.phase) > 0 },
];

const nodeCard = (j: number) => ({
  title: NODES[j],
  what: bi(j === 0 ? 'Узел, который нужно перезагрузить или обновить. Перед обслуживанием с него убирают поды.' : 'Узел, на который переезжают поды с worker-1.', j === 0 ? 'The node to be serviced: rebooted or upgraded. Its pods are moved off first.' : 'A node that takes the pods moved off worker-1.'),
  who: bi('Узел регистрирует kubelet, отметку SchedulingDisabled ставит kubectl cordon или drain.', 'kubelet registers the node; kubectl cordon or drain sets SchedulingDisabled.'),
  see: `kubectl get node ${NODES[j]}`,
});

export const drainScene: Scene<DState> = {
  id: 'deep.drain',
  title: bi('Обслуживание узла и бюджет перебоев', 'Node maintenance and the disruption budget'),
  summary: bi(
    'Внизу три узла с подами web и служебными подами node-agent, вверху команда kubectl, турникет бюджета перебоев (PodDisruptionBudget) и API-сервер. Просьба выселить под летит конвертом к турникету: при счётчике больше нуля она проходит, при нуле возвращается с отказом. Пунктирная рамка у пода означает, что он ещё не готов. Под схемой вывод команды и столбцы kubectl get pdb.',
    'Below are three nodes with web pods and node-agent system pods; above are the kubectl command, the turnstile of the disruption budget (PodDisruptionBudget) and the API server. A request to evict a pod flies as an envelope to the turnstile: with the counter above zero it passes, at zero it comes back refused. A dashed frame around a pod means it is not ready yet. Under the drawing are the command output and the kubectl get pdb columns.'),
  legend: [
    { cls: 'sw-x4-web', text: bi('готовый под web', 'a ready web pod') },
    { cls: 'sw-x4-notready', text: bi('новый под web, ещё не готов', 'a new web pod, not ready yet') },
    { cls: 'sw-x4-victim', text: bi('под завершается', 'the pod is terminating') },
    { cls: 'sw-x4-ds', text: bi('под DaemonSet node-agent', 'the node-agent DaemonSet pod') },
    { cls: 'sw-env', text: bi('просьба выселить под (eviction)', 'a request to evict a pod (eviction)') },
  ],
  knobs,
  actions,
  breaks: [
    { id: 'minall', label: bi('minAvailable равен числу реплик', 'minAvailable equals the number of replicas') },
    { id: 'noroom', label: bi('Новым подам некуда встать', 'New pods have nowhere to go') },
    { id: 'nods', label: bi('drain без флага --ignore-daemonsets', 'drain without --ignore-daemonsets') },
  ],
  asks: [{
    id: 'drain-end',
    prompt: bi('Вы запускаете kubectl drain worker-1 --ignore-daemonsets с теми параметрами, что стоят сейчас: числом реплик, бюджетом, задержкой готовности и местом на других узлах. Чем закончится drain?', 'You run kubectl drain worker-1 --ignore-daemonsets with the parameters set right now: replicas, budget, readiness delay and room on the other nodes. How will drain end?'),
    options: [
      { id: 'fast', text: bi('Выселит поды без единого отказа и закончит работу', 'It evicts the pods without a single refusal and finishes') },
      { id: 'retry', text: bi('Получит отказ 429, дождётся нового готового пода и закончит', 'It gets a 429, waits for a new ready pod and finishes') },
      { id: 'stuck', text: bi('Будет получать отказ 429 бесконечно', 'It will get 429 refusals forever') },
    ],
    trigger: (c) => c.kind === 'action' && c.id === 'drain',
    resolve: (f) => (f.some((x) => x.id.endsWith('-stuck')) ? 'stuck' : f.some((x) => x.id.endsWith('-bounce')) ? 'retry' : 'fast'),
    why: bi('Исход зависит от счётчика ALLOWED DISRUPTIONS. Каждое выселение уменьшает счётчик на единицу, а увеличивает его только новый под, который стал готовым. Если на worker-1 подов больше, чем разрешено нарушить, второй запрос ждёт, а если новому поду некуда встать, ждёт вечно.', 'The outcome depends on ALLOWED DISRUPTIONS. Each eviction takes one off it, and only a new pod that becomes ready puts one back. If worker-1 has more pods than may be disrupted, the second request waits, and if the new pod has nowhere to go, it waits forever.'),
  }],
  cards: {
    kubectl: { title: 'kubectl drain', what: bi('Команда закрывает узел для новых подов и просит API-сервер выселить каждый под узла через eviction API, а получив отказ, повторяет просьбу каждые 5 секунд.', 'The command closes the node to new pods and asks the API server to evict each pod of the node through the eviction API; on a refusal it retries every 5 seconds.'), who: bi('Её запускает администратор перед обслуживанием узла; так же поступают автоматические обновления кластера.', 'An administrator runs it before node maintenance; automated cluster upgrades do the same.'), see: 'kubectl drain worker-1 --ignore-daemonsets' },
    pdb: { title: 'PodDisruptionBudget web-pdb', what: bi('Бюджет перебоев говорит, сколько подов web можно добровольно убрать одновременно. Счётчик на турникете показывает поле ALLOWED DISRUPTIONS, то есть число готовых подов за вычетом тех, что должны остаться.', 'The disruption budget says how many web pods may be removed voluntarily at once. The counter on the turnstile is ALLOWED DISRUPTIONS: ready pods minus those that must stay.'), who: bi('Объект создаёт владелец приложения, счётчик пересчитывает контроллер disruption в kube-controller-manager.', 'The application owner creates the object; the disruption controller in kube-controller-manager recalculates the counter.'), see: 'kubectl get pdb web-pdb' },
    api: { title: bi('API-сервер и eviction API', 'The API server and the eviction API'), what: bi('Выселение выполняется запросом POST к подресурсу pods/eviction. API-сервер сверяется с бюджетом: при разрешении он удаляет под с обычным сроком на завершение, а при запрете отвечает кодом 429.', 'An eviction is a POST to the pods/eviction subresource. The API server checks the budget: if allowed, it deletes the pod gracefully, with its grace period; if not, it answers 429.'), who: bi('kube-apiserver.', 'kube-apiserver.'), see: 'kubectl get --raw /api/v1/namespaces/default/pods' },
    rs: { title: 'ReplicaSet web', what: bi('Следит, чтобы подов web было столько, сколько указано в replicas, и создаёт замену вместо ушедшего пода.', 'Keeps the number of web pods at replicas and creates a replacement for a pod that has gone.'), who: bi('Deployment web; работу выполняет контроллер ReplicaSet в kube-controller-manager.', 'The web Deployment; the ReplicaSet controller in kube-controller-manager does the work.'), see: 'kubectl get rs -l app=web' },
    pending: { title: bi('Ждут узла (Pending)', 'Waiting for a node (Pending)'), what: bi('Новые поды, которым планировщик не нашёл места.', 'New pods the scheduler found no room for.'), who: bi('Причину пишет kube-scheduler в события пода.', 'kube-scheduler writes the reason into the pod’s events.'), see: 'kubectl get pods --field-selector status.phase=Pending' },
    'node-0': nodeCard(0), 'node-1': nodeCard(1), 'node-2': nodeCard(2),
    'pod-web': { title: bi('Под web', 'A web pod'), what: bi('Реплика Deployment web. Пунктирная рамка значит, что под запущен, но проверка готовности ещё не прошла, и бюджет его пока не считает.', 'A replica of the web Deployment. A dashed frame means the pod runs but its readiness probe has not passed yet, so the budget does not count it.'), who: bi('ReplicaSet web.', 'The web ReplicaSet.'), see: 'kubectl get pods -l app=web -o wide' },
    'pod-ds': { title: bi('Под node-agent из DaemonSet', 'The node-agent pod of a DaemonSet'), what: bi('Служебный под, который DaemonSet держит на каждом узле. Контроллер DaemonSet вернул бы его на тот же узел, поэтому drain его не выселяет, а с флагом --ignore-daemonsets пропускает.', 'A system pod the DaemonSet keeps on every node. It tolerates the unschedulable mark, so drain does not evict it.'), who: bi('Контроллер DaemonSet.', 'The DaemonSet controller.'), see: 'kubectl get pods -n kube-system -l app=node-agent -o wide' },
    other: { title: bi('Другие поды', 'Other pods'), what: bi('Поды других команд, которые заняли процессор узла по requests.', 'Pods of other teams that took the node’s CPU by requests.'), who: bi('Другие Deployment кластера.', 'Other Deployments in the cluster.'), see: 'kubectl describe node worker-2 | grep -A8 "Allocated resources"' },
    env: { title: bi('Просьба выселить под', 'An eviction request'), what: bi('Объект Eviction с именем пода, который kubectl отправляет в API-сервер.', 'An Eviction object with the pod’s name that kubectl sends to the API server.'), who: bi('kubectl drain, по одному на каждый под узла.', 'kubectl drain, one per pod of the node.'), see: 'kubectl drain worker-1 --ignore-daemonsets -v=6' },
  },
  size: (narrow) => (narrow ? { w: 390, h: 640 } : { w: 800, h: 470 }),
  run,
  draw(g, f, v) {
    const st = f.state;
    const N = v.narrow;
    g.append(s('defs', {}, s('pattern', { id: 'x4-cordon', width: 8, height: 8, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, s('line', { x1: 0, y1: 0, x2: 0, y2: 8, class: 'hatch-line' }))));
    const K = N ? { x: 6, y: 8, w: 180, h: 54 } : { x: 20, y: 20, w: 180, h: 70 };
    const G = N ? { x: 200, y: 8, w: 184, h: 70 } : { x: 320, y: 16, w: 160, h: 90 };
    const A = N ? { x: 6, y: 86, w: 378, h: 44 } : { x: 580, y: 20, w: 200, h: 70 };
    const R = N ? { x: 6, y: 136, w: 186, h: 30 } : { x: 580, y: 100, w: 200, h: 30 };
    const P = N ? { x: 198, y: 136, w: 186, h: 50 } : { x: 20, y: 104, w: 180, h: 60 };
    g.append(el('kubectl', drainScene, '', rect(K.x, K.y, K.w, K.h, 'box-proc', 6),
      text(K.x + 10, K.y + 22, '$ kubectl', 'dx-mono dx-big'),
      text(K.x + 10, K.y + 40, st.lines.length ? (st.lines[0].includes('drain') ? 'drain worker-1' : 'cordon worker-1') : t(bi('ждёт команды', 'waiting for a command')), 'dx-mono dx-small')));
    const shut = st.allowed === 0;
    g.append(el('pdb', drainScene, '', rect(G.x, G.y, G.w, G.h, shut ? 'x4-gate-shut' : 'x4-gate', 8),
      text(G.x + G.w / 2, G.y + 18, 'web-pdb', 'dx-mono dx-small', 0, 'middle'),
      text(G.x + G.w / 2, G.y + (N ? 44 : 52), String(st.allowed), shut ? 'x4-score x4-score-err' : 'x4-score', 0, 'middle'),
      text(G.x + G.w / 2, G.y + (N ? 62 : 74), t(bi('можно нарушить', 'may be disrupted')), 'dx-small', 0, 'middle')));
    g.append(el('api', drainScene, '', rect(A.x, A.y, A.w, A.h, 'x4-api', 6),
      text(A.x + A.w / 2, A.y + (N ? 18 : 30), t(bi('API-сервер', 'API server')), 'dx-big', 0, 'middle'),
      text(A.x + A.w / 2, A.y + (N ? 34 : 50), 'pods/eviction', 'dx-mono dx-small', 0, 'middle')));
    g.append(el('rs', drainScene, '', rect(R.x, R.y, R.w, R.h, 'box', 6), text(R.x + R.w / 2, R.y + 19, 'ReplicaSet web', 'dx-mono dx-small', 0, 'middle')));
    const pend = st.pods.filter((x) => x.state === 'pending');
    const pile = el('pending', drainScene, pend.length ? '' : 'pale', rect(P.x, P.y, P.w, P.h, pend.length ? 'box-err' : 'box', 6),
      text(P.x + 8, P.y + 16, t(bi('Ждут узла (Pending)', 'Waiting (Pending)')), 'dx-small'));
    pend.forEach((x, i) => pile.append(text(P.x + 8, P.y + 32 + i * 14, shortName(x.name), 'dx-small dx-mono')));
    g.append(pile);
    // nodes
    const nx = (j: number) => (N ? 6 + j * 128 : 20 + j * 260), ny = N ? 200 : 190, nw = N ? 122 : 240, nh = N ? 430 : 270;
    const podPos = new Map<string, [number, number]>();
    for (let j = 0; j < 3; j++) {
      const x = nx(j);
      const node = el(`node-${j}`, drainScene, '', rect(x, ny, nw, nh, 'x4-col', 8), text(x + 10, ny + 20, NODES[j], 'dx-mono dx-big'));
      if (j === 0 && st.cordoned) {
        node.append(rect(x + 2, ny + 28, nw - 4, nh - 30, 'x4-cordon', 6), text(x + 10, ny + 40, 'SchedulingDisabled', 'dx-small dx-errt'));
      }
      g.append(node);
      const here = st.pods.filter((p) => p.node === j);
      const ph = N ? 40 : 34;
      here.forEach((p, i) => {
        const y = ny + 52 + i * (ph + 8);
        podPos.set(p.name, [x + nw / 2, y + ph / 2]);
        const cls = p.app === 'ds' ? 'x4-ds' : p.state === 'term' ? 'x4-web x4-victim' : p.state === 'starting' ? 'x4-web x4-notready' : 'x4-web';
        const label = N ? (p.app === 'ds' ? 'node-agent' : shortName(p.name)) : p.name;
        const sub = p.app === 'ds' ? 'DaemonSet' : p.state === 'term' ? t(bi('завершается', 'terminating')) : p.state === 'starting' ? t(bi('ещё не готов', 'not ready yet')) : t(bi('готов', 'ready'));
        const box = el(p.app === 'ds' ? 'pod-ds' : 'pod-web', drainScene, p.state === 'starting' && v.animate ? 'dx-pop' : '', rect(x + 8, y, nw - 16, ph, cls, 5),
          text(x + 16, y + 15, label, 'dx-small dx-mono'), text(x + 16, y + (N ? 31 : 28), sub, 'dx-small dx-muted'));
        g.append(box);
      });
      if (!st.room && j > 0) g.append(el('other', drainScene, '', rect(x + 8, ny + nh - (N ? 150 : 100), nw - 16, N ? 140 : 90, 'x4-batch', 5), text(x + nw / 2, ny + nh - (N ? 80 : 50), t(bi('другие поды', 'other pods')), 'dx-small', 0, 'middle')));
    }
    // the envelope
    if (st.env) {
      const from = podPos.get(st.env.pod) ?? [nx(0) + nw / 2, ny + 70];
      const gate: [number, number] = [G.x + G.w / 2, G.y + G.h + 22];
      const api: [number, number] = [A.x + A.w / 2, A.y + A.h + 20];
      const to = st.env.fate === 'pass' ? api : gate;
      const env = envelope(['Eviction', N ? shortName(st.env.pod) : st.env.pod.replace(`${HASH}-`, '…')], st.env.fate === 'bounce' ? 'kill' : 'ok', N ? 110 : 130);
      g.append(el('env', drainScene, '', mover(from, to, v, env)));
      if (st.env.fate === 'bounce') g.append(text(gate[0], gate[1] + 34, t(bi('отказ 429', 'refused, 429')), 'dx-errt', 0, 'middle'));
    }
  },
  below(f) {
    const st = f.state;
    const [min, max] = st.cols;
    return h('div.dx-below', {},
      st.lines.length ? h('h5', {}, t(bi('Что печатает команда', 'What the command prints'))) : null,
      st.lines.length ? h('pre.dx-term', {}, st.lines.join('\n')) : null,
      h('h5', {}, t(bi('Бюджет в выводе kubectl get pdb', 'The budget in kubectl get pdb'))),
      h('table.x4-table', {},
        h('tr', {}, ...['NAME', 'MIN AVAILABLE', 'MAX UNAVAILABLE', 'ALLOWED DISRUPTIONS'].map((c) => h('th', {}, c))),
        h('tr', { class: st.allowed === 0 ? 'hot' : '' }, ...['web-pdb', min, max, String(st.allowed)].map((c) => h('td', {}, c)))));
  },
  delta(_prev, next, c, _p0, p1) {
    if (c.kind !== 'param') return null;
    const a = next[1].state.allowed;
    const end = next.some((x) => x.id.endsWith('-stuck') || x.stop) ? bi('drain не закончится', 'drain will not finish') : next.some((x) => x.id.endsWith('-bounce')) ? bi('drain получит отказ и дождётся нового пода', 'drain gets a refusal and waits for a new pod') : bi('drain пройдёт без отказов', 'drain goes through without refusals');
    const ran = Number(p1.phase) === 2;
    return {
      ru: `Теперь на счётчике турникета ${a} при всех готовых подах${ran ? `, и ${t(end, 'ru')}` : ''}.`,
      en: `Now the turnstile counter shows ${a} with every pod ready${ran ? `, and ${t(end, 'en')}` : ''}.`,
    };
  },
};

export { podsRu };
