// deep.x.m09-skew — the version ladder. Rungs are minor versions 1.33…1.38;
// the components of a small cluster stand on them: two kube-apiserver
// instances, kube-controller-manager, kube-scheduler, the kubelets of cp-1,
// worker-1 and worker-2, kube-proxy of worker-1 and kubectl. Ropes are the
// rules of the Version Skew Policy
// (https://kubernetes.io/releases/version-skew-policy/): a rope the current
// versions break turns red. The scripted run walks the upgrade 1.36 → 1.37
// in the order of kubeadm; breaks show «nodes first» and «skipping a minor».

import { h } from '../../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import { type Act, type Frame, type Knob, type Params, type Scene } from '../../explainers/kit';
import type { Obj as Thing } from '../../../../engine/scene';

export type Comp = 'api-a' | 'api-b' | 'kcm' | 'sched' | 'kl-cp' | 'kl-w1' | 'kp-w1' | 'kl-w2' | 'kubectl';
export const COMPS: Comp[] = ['api-a', 'api-b', 'kcm', 'sched', 'kl-cp', 'kl-w1', 'kp-w1', 'kl-w2', 'kubectl'];
export const LABEL: Record<Comp, string> = {
  'api-a': 'kube-apiserver A', 'api-b': 'kube-apiserver B', kcm: 'controller-manager', sched: 'scheduler',
  'kl-cp': 'kubelet cp-1', 'kl-w1': 'kubelet worker-1', 'kp-w1': 'kube-proxy worker-1', 'kl-w2': 'kubelet worker-2', kubectl: 'kubectl',
};
/** Short names for the phone layout, where a column is about 37 px wide. */
export const SHORT: Record<Comp, string> = { 'api-a': 'apiA', 'api-b': 'apiB', kcm: 'kcm', sched: 'sch', 'kl-cp': 'klcp', 'kl-w1': 'kl1', 'kp-w1': 'kp1', 'kl-w2': 'kl2', kubectl: 'ctl' };
export const MIN = 33;
export const MAX = 38;
export type Versions = Record<Comp, number>;

export interface Rope { id: string; a: Comp; b: Comp; ok: boolean; why: Bi }

/** The skew rules between a component and the API servers (newest and oldest), as the policy states them. */
export function ropes(v: Versions): Rope[] {
  const newest = Math.max(v['api-a'], v['api-b']);
  const oldest = Math.min(v['api-a'], v['api-b']);
  const out: Rope[] = [];
  out.push({ id: 'ha', a: 'api-a', b: 'api-b', ok: newest - oldest <= 1, why: bi('Самый новый и самый старый kube-apiserver должны отличаться не больше чем на одну минорную версию.', 'The newest and the oldest kube-apiserver must be within one minor version.') });
  for (const c of ['kcm', 'sched'] as Comp[]) {
    // In a kubeadm cluster controller-manager and scheduler of cp-1 talk to the local kube-apiserver (A):
    // the policy compares them with the kube-apiserver instances they communicate with.
    out.push({ id: c, a: c, b: 'api-a', ok: v[c] <= v['api-a'] && v['api-a'] - v[c] <= 1, why: fmt(bi('{c} не может быть новее kube-apiserver, к которому обращается, то есть API-сервера своего узла, и может отставать от него не больше чем на одну минорную версию.', '{c} must not be newer than the kube-apiserver it talks to, the API server of its own node, and may be at most one minor version older.'), { c: LABEL[c] }) });
  }
  for (const c of ['kl-cp', 'kl-w1', 'kl-w2'] as Comp[]) {
    out.push({ id: c, a: c, b: 'api-a', ok: v[c] <= oldest && oldest - v[c] <= 3, why: fmt(bi('{c} не может быть новее самого старого kube-apiserver и может отставать от него не больше чем на три минорные версии.', '{c} must not be newer than the oldest kube-apiserver and may be at most three minor versions older than it.'), { c: LABEL[c] }) });
  }
  out.push({ id: 'kp-api', a: 'kp-w1', b: 'api-a', ok: v['kp-w1'] <= oldest && oldest - v['kp-w1'] <= 3, why: bi('kube-proxy не может быть новее самого старого kube-apiserver и может отставать от него не больше чем на три минорные версии.', 'kube-proxy must not be newer than the oldest kube-apiserver and may be at most three minor versions older than it.') });
  out.push({ id: 'kp-kl', a: 'kp-w1', b: 'kl-w1', ok: Math.abs(v['kp-w1'] - v['kl-w1']) <= 3, why: bi('kube-proxy может отличаться от kubelet своего узла не больше чем на три минорные версии в любую сторону.', 'kube-proxy may differ from the kubelet on its node by at most three minor versions either way.') });
  out.push({ id: 'kubectl', a: 'kubectl', b: 'api-a', ok: Math.abs(v.kubectl - newest) <= 1 && Math.abs(v.kubectl - oldest) <= 1, why: bi('kubectl поддерживается в пределах одной минорной версии от kube-apiserver, старше или новее.', 'kubectl is supported within one minor version of kube-apiserver, older or newer.') });
  return out;
}

/** The kubelet versions the policy allows next to API servers at `api`. */
export const kubeletRange = (api: number): [number, number] => [api - 3, api];

export interface SState { v: Versions; ropes: Rope[]; moved?: Comp[]; note?: Bi }

const all = (n: number): Versions => Object.fromEntries(COMPS.map((c) => [c, n])) as Versions;
const fromParams = (p: Params): Versions => Object.fromEntries(COMPS.map((c) => [c, Number(p[c])])) as Versions;

/** The scripted upgrade plays while no component has been moved by hand; moving one switches to the free ladder. */
export const ordered = (p: Params) => Number(p.phase) === 1 && COMPS.every((c) => Number(p[c] ?? 36) === 36);

export function run(p: Params, broken: Set<string>): Frame<SState>[] {
  const frames: Frame<SState>[] = [];
  const push = (id: string, caption: Bi, focus: string, v: Versions, moved?: Comp[], stop?: Frame<SState>['stop']) => {
    frames.push({ id, caption, focus, state: { v, ropes: ropes(v), moved }, ...(stop ? { stop } : {}) });
  };
  if (broken.has('nodesfirst')) {
    let v = all(36);
    push('nf-start', bi('Весь кластер на 1.36. Администратор решил начать обновление с рабочих узлов, потому что они кажутся безопаснее.', 'The whole cluster is on 1.36. The administrator decides to start the upgrade with the worker nodes, because they look safer.'), 'kl-w1', v);
    v = { ...v, 'kl-w1': 37, 'kp-w1': 37 };
    push('nf-kubelet', bi('На worker-1 поставили kubelet и kube-proxy 1.37, но выше потолка узлов над kube-apiserver, который ещё на 1.36, они подняться не могут и упираются в него: компонент узла не может быть новее kube-apiserver.', 'worker-1 got kubelet and kube-proxy 1.37, but they cannot rise above the node ceiling of kube-apiserver, still on 1.36, and hit it: a node component must not be newer than kube-apiserver.'), 'kl-w1', v, ['kl-w1', 'kp-w1'],
      { tool: 'kubelet must not be newer than kube-apiserver.', note: bi('Это строка из Version Skew Policy. Новый kubelet может обращаться к полям и версиям API, которых старый сервер не знает, поэтому сначала обновляют control plane, а узлы потом.', 'This is a line of the Version Skew Policy. A newer kubelet may use API fields and versions the older server does not know, so the control plane is upgraded first and the nodes after it.') });
    return frames;
  }
  if (broken.has('skip')) {
    let v = all(36);
    push('sk-start', bi('Весь кластер на 1.36, а последняя версия уже 1.38. Хочется перепрыгнуть сразу на неё и сэкономить одно обновление.', 'The whole cluster is on 1.36, and the latest version is already 1.38. It is tempting to jump straight to it and save one upgrade.'), 'api-a', v);
    v = { ...v, 'api-a': 38 };
    push('sk-api', bi('Первый kube-apiserver поставили на 1.38. Он на две ступени выше второго экземпляра, а controller-manager и scheduler отстали от него на две версии: порвались сразу три верёвки.', 'The first kube-apiserver went to 1.38. It is two rungs above the second instance, and the controller-manager and scheduler are two versions behind it: three ropes broke at once.'), 'api-a', v, ['api-a'],
      { tool: 'require kube-apiserver to not skip minor versions when upgrading, even in single-instance clusters.',
        note: bi('Это строка из Version Skew Policy. Проект Kubernetes проверяет обновление только на одну минорную версию вперёд, а устаревшие версии API убирает тоже по одной за выпуск, поэтому переход через версию никто не проверял. Так что kubeadm обновляет кластер на одну минорную версию за раз.', 'This is a line of the Version Skew Policy. The project tests an upgrade only one minor version ahead and removes deprecated API versions one release at a time too. That is why kubeadm upgrades one minor version at a time.') });
    return frames;
  }
  if (ordered(p)) {
    let v = all(36);
    push('o-start', bi('Весь кластер на версии 1.36, и его нужно обновить до 1.37. Сначала обновляют control plane, потом узлы по одному: так ни одна верёвка не порвётся.', 'The whole cluster is on 1.36, the goal is 1.37. The control plane is upgraded first, then the nodes one by one: that way no rope breaks.'), 'api-a', v);
    v = { ...v, 'api-a': 37, kcm: 37, sched: 37 };
    push('o-api-a', bi('kubeadm upgrade apply на cp-1 переводит на 1.37 все компоненты control plane этого узла: kube-apiserver A, controller-manager и scheduler. Последние двое обращаются к API-серверу своего узла, а Version Skew Policy запрещает им быть новее только тех kube-apiserver, с которыми они общаются.', 'kubeadm upgrade apply on cp-1 moves every control-plane component of that node to 1.37: kube-apiserver A, the controller-manager and the scheduler. These two talk to their own node’s API server, and the Version Skew Policy only forbids them to be newer than the kube-apiserver they talk to.'), 'api-a', v, ['api-a', 'kcm', 'sched']);
    // Since kubeadm 1.28 the addons (kube-proxy, CoreDNS) are upgraded once the last control-plane instance is upgraded.
    v = { ...v, 'api-b': 37, 'kp-w1': 37 };
    push('o-api-b', bi('kubeadm upgrade node на cp-2 переводит kube-apiserver B на 1.37, и вместе с ним поднимается потолок узлов: kubelet и kube-proxy не могут быть новее самого старого kube-apiserver. Это последний управляющий узел, поэтому kubeadm заодно обновляет DaemonSet kube-proxy до 1.37.', 'kubeadm upgrade node on cp-2, the second control-plane node, moves kube-apiserver B to 1.37, and the node ceiling rises with it: kubelets and kube-proxy must not be newer than the oldest kube-apiserver. It is the last control-plane node, so kubeadm upgrades kube-proxy too.'), 'api-b', v, ['api-b', 'kp-w1']);
    for (const [kl, node, extra] of [['kl-cp', 'cp-1', []], ['kl-w1', 'worker-1', []], ['kl-w2', 'worker-2', []]] as [Comp, string, Comp[]][]) {
      v = { ...v, [kl]: 37, ...Object.fromEntries(extra.map((c) => [c, 37])) };
      push(`o-${node}`, fmt(bi('Узел {n}: drain выселяет поды, на узле ставят kubelet 1.37 и перезапускают его, uncordon возвращает узел в работу. Узлы обновляют по одному, чтобы приложениям хватало места.', 'Node {n}: drain evicts its pods, the node gets kubelet 1.37 and restarts it, uncordon returns the node to work. Nodes go one at a time so that applications have room.'), { n: node }), kl, v, [kl, ...extra]);
    }
    v = { ...v, kubectl: 37 };
    push('o-done', bi('Все компоненты на 1.37. kube-proxy kubeadm обновил ещё вместе с последним управляющим узлом, потому что это DaemonSet. Последним обновляют kubectl администратора, хотя ему и можно отличаться от сервера на одну версию в любую сторону.', 'Every component is on 1.37. kubeadm upgraded kube-proxy already with the last control-plane node, because it is a DaemonSet. The administrator’s kubectl goes last, although it may differ from the server by one version either way.'), 'kubectl', v, ['kubectl']);
    return frames;
  }
  const v = fromParams(p);
  const bad = ropes(v).filter((r) => !r.ok);
  push('now', bi('Компоненты стоят на ступенях своих минорных версий, а верёвки между ними показывают правила допустимого перекоса. Двигайте любой компонент ползунком и смотрите, какая верёвка натянется.', 'The components stand on the rungs of their minor versions, and the ropes between them show the allowed skew. Move any component with its slider and watch which rope tightens.'), 'api-a', v);
  if (!bad.length) push('ok', bi('Все верёвки целы, потому что каждое правило перекоса соблюдено, и такой кластер поддерживается.', 'Every rope holds: each skew rule is met, and such a cluster is supported.'), 'api-a', v);
  for (const r of bad) push(`bad-${r.id}`, r.why, r.a, v, [r.a]);
  return frames;
}

const CP = bi('Control plane', 'The control plane');
const NODES = bi('Узлы', 'The nodes');
const knobs: Knob[] = [
  ...COMPS.map((c): Knob => ({ id: c, label: bi(`${LABEL[c]}, версия`, `${LABEL[c]}, version`), kind: 'range', min: MIN, max: MAX, step: 1, default: 36, format: (n) => `1.${n}`, group: ['api-a', 'api-b', 'kcm', 'sched'].includes(c) ? CP : c === 'kubectl' ? bi('Администратор', 'The administrator') : NODES })),
  // The right upgrade order plays by default; the wrong orders are under «Сломать».
  { id: 'phase', label: bi('Сценарий', 'Scenario'), kind: 'range', default: 1, hidden: true },
];

const actions: Act[] = [
  { id: 'order', label: bi('Показать правильный порядок 1.36 → 1.37', 'Show the right order 1.36 → 1.37'), apply: (p) => ({ ...p, phase: 1, ...Object.fromEntries(COMPS.map((c) => [c, 36])) }), when: (p) => !ordered(p) },
  { id: 'free', label: bi('Двигать компоненты самому', 'Move the components yourself'), apply: (p) => ({ ...p, phase: 0 }), when: (p) => ordered(p) },
];

const card = (c: Comp): { title: string; what: Bi; who: Bi; see: string } => {
  const kind = c === 'api-b' ? 'api-b' : c.startsWith('api') ? 'api' : c.startsWith('kl') ? 'kl' : c;
  const what: Record<string, Bi> = {
    api: bi('Экземпляр kube-apiserver. В отказоустойчивом кластере их несколько, и во время обновления они ненадолго стоят на соседних версиях.', 'An instance of kube-apiserver. A highly available cluster has several, and during an upgrade they briefly stand on neighbouring versions.'),
    'api-b': bi('kube-apiserver B работает на cp-2, втором управляющем узле. Kubelet этого узла на лестнице не показан, чтобы не загромождать схему: для него действуют те же правила, что и для kubelet на cp-1.', 'kube-apiserver B runs on cp-2, the second control-plane node. That node’s kubelet is left off the ladder to keep the picture clear; the same rules apply to it as to the kubelet on cp-1.'),
    kcm: bi('kube-controller-manager: может отставать от kube-apiserver на одну версию, но не опережать его.', 'kube-controller-manager: may lag kube-apiserver by one version but never lead it.'),
    sched: bi('kube-scheduler: правило то же, что у controller-manager.', 'kube-scheduler: the same rule as the controller-manager.'),
    kl: bi('kubelet узла не может быть новее kube-apiserver и может отставать от него не больше чем на три версии. Обновляют его после control plane, вынув с узла поды командой drain.', 'The node’s kubelet: no newer than kube-apiserver and at most three versions older. It is upgraded after the control plane, with the node drained first.'),
    'kp-w1': bi('kube-proxy на worker-1: не новее kube-apiserver, не старше на три версии и не дальше трёх версий от kubelet своего узла.', 'kube-proxy on worker-1: no newer than kube-apiserver, at most three versions older and within three versions of its node’s kubelet.'),
    kubectl: bi('kubectl администратора должен быть в пределах одной версии от kube-apiserver в любую сторону.', 'The administrator’s kubectl: within one version of kube-apiserver either way.'),
  };
  const see: Record<string, string> = { api: 'kubectl version', 'api-b': 'kubectl version', kcm: 'kubectl -n kube-system get pod -l component=kube-controller-manager -o wide', sched: 'kubectl -n kube-system get pod -l component=kube-scheduler -o wide', kl: 'kubectl get nodes', 'kp-w1': 'kubectl -n kube-system get ds kube-proxy -o wide', kubectl: 'kubectl version --client' };
  return { title: LABEL[c], what: what[kind], who: bi('Версию меняет администратор: kubeadm upgrade для control plane, пакет kubelet на узле, новый файл kubectl у себя.', 'The administrator changes it: kubeadm upgrade for the control plane, the kubelet package on the node, a new kubectl binary on their own machine.'), see: see[kind] };
};

/** Two-line labels of the components on the wide ladder. */
export const CHIP: Record<Comp, string> = {
  'api-a': 'apiserver\nA', 'api-b': 'apiserver\nB', kcm: 'controller\nmanager', sched: 'scheduler',
  'kl-cp': 'kubelet\ncp-1', 'kl-w1': 'kubelet\nworker-1', 'kp-w1': 'kube-proxy\nworker-1', 'kl-w2': 'kubelet\nworker-2', kubectl: 'kubectl',
};

/** A rule met with no room left: the rope is pulled taut (one more version would tear it). */
export function atLimit(id: string, v: Versions): boolean {
  const newest = Math.max(v['api-a'], v['api-b']);
  const oldest = Math.min(v['api-a'], v['api-b']);
  if (id === 'ha') return newest - oldest === 1;
  if (id === 'kcm' || id === 'sched') return v['api-a'] - v[id as Comp] === 1;
  // The policy counts the three versions of the kubelet and kube-proxy from the oldest kube-apiserver.
  if (id === 'kl-cp' || id === 'kl-w1' || id === 'kl-w2') return oldest - v[id as Comp] === 3;
  if (id === 'kp-api') return oldest - v['kp-w1'] === 3;
  if (id === 'kp-kl') return Math.abs(v['kp-w1'] - v['kl-w1']) === 3;
  if (id === 'kubectl') return Math.max(Math.abs(v.kubectl - newest), Math.abs(v.kubectl - oldest)) === 1;
  return false;
}

export const skewScene: Scene<SState> = {
  id: 'deep.x.m09-skew',
  title: bi('Лестница версий', 'The version ladder'),
  summary: bi(
    'Каждый компонент кластера стоит на ступени своей минорной версии, от 1.33 до 1.38; на широком экране версии растут снизу вверх, а на телефоне лестница лежит на боку, и версии растут слева направо. Пунктирные линии на полступени выше kube-apiserver — потолки: controller-manager и scheduler не поднимаются выше kube-apiserver A, а kubelet и kube-proxy — выше самого старого kube-apiserver. Верёвка соединяет компонент с kube-apiserver и показывает правило допустимого перекоса, а порванная верёвка красная.',
    'Every component of the cluster stands on the rung of its minor version, from 1.33 to 1.38; on a wide screen the versions rise from bottom to top, while on a phone the ladder lies on its side and the versions rise from left to right. The dashed lines half a rung above the kube-apiservers are ceilings: controller-manager and scheduler cannot rise above kube-apiserver A, and the kubelets and kube-proxy above the oldest kube-apiserver. A rope joins a component to kube-apiserver and stands for a skew rule, and a torn rope is red.'),
  legend: [
    { cls: 'x9w-ceiling', text: bi('пунктир на полступени выше kube-apiserver — потолок: над controller-manager и scheduler он проходит по kube-apiserver A, над kubelet и kube-proxy — по самому старому kube-apiserver', 'a ceiling half a rung above a kube-apiserver: over controller-manager and scheduler at kube-apiserver A, over the kubelets and kube-proxy at the oldest kube-apiserver') },
    { cls: 'x9w-slack', text: bi('провисшая верёвка: правило соблюдено с запасом', 'a slack rope: the rule holds with room to spare') },
    { cls: 'x9w-taut', text: bi('натянутая верёвка: правило на пределе, ещё одна версия разницы его нарушит', 'a taut rope: the rule is at its limit, one more version of gap breaks it') },
    { cls: 'sw-err', text: bi('порванная верёвка или красный компонент, упёршийся в потолок: правило нарушено', 'a torn rope or a red component pressed against the ceiling: the rule is broken') },
  ],
  knobs,
  actions,
  breakTitle: bi('Неверный порядок', 'The wrong order'),
  breaks: [
    { id: 'nodesfirst', label: bi('Обновить сначала узлы', 'Upgrade the nodes first') },
    { id: 'skip', label: bi('Перепрыгнуть через версию', 'Skip a minor version') },
  ],
  asks: [{
    id: 'skew-kubelet',
    prompt: bi('Control plane обновлён до 1.37. Какие версии kubelet на узлах допускает политика?', 'The control plane is on 1.37. Which kubelet versions on the nodes does the policy allow?'),
    options: [
      { id: '3637', text: bi('Только 1.36 и 1.37', 'Only 1.36 and 1.37') },
      { id: '3437', text: bi('От 1.34 до 1.37', 'From 1.34 to 1.37') },
      { id: '3438', text: bi('От 1.34 до 1.38', 'From 1.34 to 1.38') },
    ],
    trigger: (c) => c.kind === 'frame' && c.id === 'o-cp-1',
    resolve: () => {
      const [lo, hi] = kubeletRange(37);
      return lo === 34 && hi === 37 ? '3437' : '3637';
    },
    why: bi('Kubelet может отставать от kube-apiserver на три минорные версии, но не может его опережать. Поэтому узлы можно обновлять не в тот же день, а 1.38 появится на узлах только после control plane.', 'A kubelet may lag kube-apiserver by three minor versions but may never lead it. So the nodes need not be upgraded the same day, and 1.38 comes to the nodes only after the control plane.'),
  }],
  cards: Object.fromEntries(COMPS.map((c) => [c, card(c)])),
  size: (narrow) => (narrow ? { w: 390, h: 452 } : { w: 800, h: 360 }),
  run,
  knobsFor: (f) => (f.id === 'now' || f.id === 'ok' || f.id.startsWith('bad-') ? {} : f.state.v),
  drop: (key, target) => (COMPS.includes(key as Comp) && /^v\d+$/.test(target) ? `knob:${key}=${target.slice(1)}` : null),
  // The living model: every component is a chip whose middle sits on the
  // line of its minor version. Half a rung above kube-apiserver A runs a
  // dashed ceiling: the components that depend on it hang from it on ropes
  // as long as their version gap (slack with room, taut at the limit, torn
  // beyond it). A component pushed above the API server presses against the
  // ceiling, turns red and shakes. On a phone the ladder lies on its side.
  objects(f, v) {
    const st = f.state;
    const out: Thing[] = [];
    const free = !f.id.startsWith('nf-') && !f.id.startsWith('sk-');
    const ropeOf = (c: Comp) => st.ropes.find((r) => r.a === c && r.id !== 'kp-kl' && r.id !== 'ha') ?? st.ropes.find((r) => r.id === 'kp-api' && c === 'kp-w1');
    // Two ceilings: controller-manager and scheduler must not be newer than their local kube-apiserver A;
    // the kubelets and kube-proxy must not be newer than the oldest kube-apiserver. kubectl has none: it may be one newer.
    const oldestApi = Math.min(st.v['api-a'], st.v['api-b']);
    const NODE_COMPS: Comp[] = ['kl-cp', 'kl-w1', 'kp-w1', 'kl-w2'];
    const limitOf = (c: Comp): number | null => (c === 'kcm' || c === 'sched' ? st.v['api-a'] : NODE_COMPS.includes(c) ? oldestApi : null);
    const blocked = (c: Comp) => { const l = limitOf(c); return l !== null && st.v[c] > l; };
    const ropeState = (r: Rope) => (r.ok ? (atLimit(r.id, st.v) ? 'taut' : 'slack') : 'broken');
    const DEP: Comp[] = ['kcm', 'sched', 'kl-cp', 'kl-w1', 'kp-w1', 'kl-w2', 'kubectl'];
    const fam = (c: Comp) => (c === 'kcm' || c === 'sched' ? 'cp' : c === 'kubectl' ? 'neutral' : 'node');
    const chipState = (c: Comp) => (blocked(c) || st.ropes.some((r) => !r.ok && r.a === c) ? 'err' : undefined);
    const limit = t(bi('на пределе', 'at the limit'));
    if (!v.narrow) {
      // Columns: kube-apiserver B, kube-apiserver A, then the components that depend on A.
      const left = 60, top = 74, rung = 54, w = 724, bh = 36;
      const y = (n: number) => top + (MAX - n) * rung;
      const COLS: Comp[] = ['api-b', 'api-a', ...DEP];
      const colW = w / COLS.length;
      const cx = (c: Comp) => left + colW * COLS.indexOf(c) + colW / 2;
      const bw = colW - 8;
      for (let n = MAX; n >= MIN; n--) {
        out.push({ key: `rung-${n}`, kind: 'line', state: 'dash', props: { pa: [left, y(n)], pb: [left + w, y(n)] } });
        out.push({ key: `rung-t-${n}`, kind: 'text', x: 4, y: y(n) - 8, w: 40, label: `1.${n}`, props: { mono: true, size: 'small' } });
      }
      // The ceilings, half a rung above the version they stand for.
      const ceilA = y(st.v['api-a']) - rung / 2, ceilN = y(oldestApi) - rung / 2;
      const colX = (c: Comp) => left + colW * COLS.indexOf(c);
      const ceilOf = (c: Comp) => (limitOf(c) === null ? y(Math.max(st.v['api-a'], st.v['api-b'])) - rung / 2 : c === 'kcm' || c === 'sched' ? ceilA : ceilN);
      const ax0 = colX('kcm') + 2, ax1 = colX('kl-cp') - 4, nx0 = colX('kl-cp') + 4, nx1 = colX('kubectl') - 4;
      out.push({ key: 'ceiling', kind: 'line', state: 'ceiling', props: { pa: [ax0, ceilA], pb: [ax1, ceilA] } });
      out.push({ key: 'ceiling-t', kind: 'text', x: ax0, y: ceilA - 16, w: 190, label: t(fmt(bi('потолок: kube-apiserver A, 1.{n}', 'ceiling: kube-apiserver A, 1.{n}'), { n: st.v['api-a'] })), state: 'muted', props: { size: 'small' }, card: 'api-a' });
      out.push({ key: 'ceiling-n', kind: 'line', state: 'ceiling', props: { pa: [nx0, ceilN], pb: [nx1, ceilN] } });
      out.push({ key: 'ceiling-n-t', kind: 'text', x: nx0 + 30, y: ceilN - 16, w: 290, label: t(fmt(bi('потолок узлов: самый старый kube-apiserver, 1.{n}', 'node ceiling: the oldest kube-apiserver, 1.{n}'), { n: oldestApi })), state: 'muted', props: { size: 'small' }, card: 'api-b' });
      const ha = st.ropes.find((r) => r.id === 'ha')!;
      const chipY = (c: Comp) => (blocked(c) ? ceilOf(c) : y(st.v[c]) - bh / 2);
      out.push({ key: 'rope-ha', kind: 'rope', state: ropeState(ha), props: { pa: [cx('api-b') + bw / 2, y(st.v['api-b'])], pb: [cx('api-a') - bw / 2, y(st.v['api-a'])], sag: 4 } });
      for (const c of ['api-b', 'api-a'] as Comp[]) {
        out.push({ key: c, kind: 'chip', x: cx(c) - bw / 2, y: y(st.v[c]) - bh / 2, w: bw, h: bh, label: `${CHIP[c]}\n1.${st.v[c]}`, state: ha.ok ? undefined : 'err', props: { fam: 'cp' }, card: c,
          drag: free ? { alt: `knob:${c}`, axis: 'y', targets: Array.from({ length: MAX - MIN + 1 }, (_, i) => ({ id: `v${MIN + i}`, x: cx(c), y: y(MIN + i), r: rung / 2 })) } : undefined });
      }
      for (const c of DEP) {
        const r = ropeOf(c);
        // The rope from the ceiling down to an older component: as long as the version gap.
        const top0 = ceilOf(c);
        if (r && !blocked(c) && (limitOf(c) ?? Math.max(st.v['api-a'], st.v['api-b'])) > st.v[c]) {
          const s0 = ropeState(r);
          out.push({ key: `rope-${r.id}`, kind: 'rope', state: s0, props: { pa: [cx(c), top0], pb: [cx(c), y(st.v[c]) - bh / 2], sag: 7 } });
          // kubectl's label goes above its rope, clear of the neighbouring chip.
          if (s0 === 'taut') out.push({ key: `limit-${r.id}`, kind: 'text', x: c === 'kubectl' ? cx(c) - 62 : cx(c) + 4, y: c === 'kubectl' ? top0 - 16 : (top0 + y(st.v[c]) - bh / 2) / 2 - 6, w: c === 'kubectl' ? 66 : colW / 2 + 6, label: limit, state: 'muted', props: { size: 'small' } });
        }
        out.push({
          key: c, kind: 'chip', x: cx(c) - bw / 2, y: chipY(c), w: bw, h: bh, label: `${CHIP[c]}\n1.${st.v[c]}`, state: chipState(c), props: { fam: fam(c) }, card: c,
          motion: blocked(c) ? 'shake' : undefined,
          drag: free ? { alt: `knob:${c}`, axis: 'y', targets: Array.from({ length: MAX - MIN + 1 }, (_, i) => ({ id: `v${MIN + i}`, x: cx(c), y: y(MIN + i), r: rung / 2 })) } : undefined,
        });
      }
      // kube-proxy and the kubelet of its node: a short tie between the two chips.
      const kpkl = st.ropes.find((r) => r.id === 'kp-kl')!;
      const ky = (c: Comp) => chipY(c) + bh / 2;
      out.push({ key: 'rope-kp-kl', kind: 'rope', state: ropeState(kpkl), props: { pa: [cx('kl-w1') + bw / 2, ky('kl-w1')], pb: [cx('kp-w1') - bw / 2, ky('kp-w1')], sag: 5 } });
      return out;
    }
    // The phone: versions left to right, one row per component; a chip sits on the line of its version,
    // and the ceiling is a vertical line half a step right of kube-apiserver A.
    const nameW = 124, x0 = 140, step = 46, top = 34, row = 44, tok = 9;
    const x = (n: number) => x0 + (n - MIN) * step;
    const rows: Comp[] = ['api-a', 'api-b', ...DEP];
    const ry = (c: Comp) => top + rows.indexOf(c) * row + row / 2;
    for (let n = MIN; n <= MAX; n++) {
      out.push({ key: `rung-${n}`, kind: 'line', state: 'dash', props: { pa: [x(n), top - 4], pb: [x(n), top + rows.length * row] } });
      out.push({ key: `rung-t-${n}`, kind: 'text', x: x(n) - 20, y: 6, w: 40, label: `1.${n}`, props: { mono: true, size: 'small', anchor: 'middle' } });
    }
    for (const c of rows) out.push({ key: `name-${c}`, kind: 'text', x: 4, y: ry(c) - 14, w: nameW, label: `${LABEL[c]}\n1.${st.v[c]}`, state: chipState(c) === 'err' ? 'err' : undefined, props: { size: 'small', wrap: 22 }, card: c });
    const cx = (n: number) => Math.min(x(n) + step / 2, x(MAX) + step / 2 - 2);
    const ceilA = cx(st.v['api-a']), ceilN = cx(oldestApi);
    const ceilOfX = (c: Comp) => (limitOf(c) === null ? cx(Math.max(st.v['api-a'], st.v['api-b'])) : c === 'kcm' || c === 'sched' ? ceilA : ceilN);
    out.push({ key: 'ceiling', kind: 'line', state: 'ceiling', props: { pa: [ceilA, ry('kcm') - row / 2 + 2], pb: [ceilA, ry('sched') + row / 2 - 2] } });
    out.push({ key: 'ceiling-n', kind: 'line', state: 'ceiling', props: { pa: [ceilN, ry('kl-cp') - row / 2 + 2], pb: [ceilN, ry('kl-w2') + row / 2 - 2] } });
    const ha = st.ropes.find((r) => r.id === 'ha')!;
    for (const c of ['api-a', 'api-b'] as Comp[]) {
      out.push({ key: c, kind: 'chip', x: x(st.v[c]) - tok, y: ry(c) - tok, w: tok * 2, h: tok * 2, label: '', state: ha.ok ? undefined : 'err', props: { fam: 'cp' }, card: c,
        drag: free ? { alt: `knob:${c}`, axis: 'x', targets: Array.from({ length: MAX - MIN + 1 }, (_, i) => ({ id: `v${MIN + i}`, x: x(MIN + i), y: ry(c), r: step / 2 })) } : undefined });
    }
    out.push({ key: 'rope-ha', kind: 'rope', state: ropeState(ha), props: { pa: [x(st.v['api-a']), ry('api-a') + tok], pb: [x(st.v['api-b']), ry('api-b') - tok], sag: 3 } });
    const px = (c: Comp) => (blocked(c) ? ceilOfX(c) - tok : x(st.v[c]));
    for (const c of DEP) {
      const r = ropeOf(c);
      if (r && !blocked(c) && (limitOf(c) ?? Math.max(st.v['api-a'], st.v['api-b'])) > st.v[c]) {
        const s0 = ropeState(r);
        out.push({ key: `rope-${r.id}`, kind: 'rope', state: s0, props: { pa: [x(st.v[c]) + tok, ry(c)], pb: [ceilOfX(c), ry(c)], sag: 6 } });
      }
      out.push({
        key: c, kind: 'chip', x: px(c) - tok, y: ry(c) - tok, w: tok * 2, h: tok * 2, label: '', state: chipState(c), props: { fam: fam(c) }, card: c,
        motion: blocked(c) ? 'shake' : undefined,
        drag: free ? { alt: `knob:${c}`, axis: 'x', targets: Array.from({ length: MAX - MIN + 1 }, (_, i) => ({ id: `v${MIN + i}`, x: x(MIN + i), y: ry(c), r: step / 2 })) } : undefined,
      });
    }
    const kpkl = st.ropes.find((r) => r.id === 'kp-kl')!;
    out.push({ key: 'rope-kp-kl', kind: 'rope', state: ropeState(kpkl), props: { pa: [px('kl-w1'), ry('kl-w1') + tok], pb: [px('kp-w1'), ry('kp-w1') - tok], sag: 4 } });
    return out;
  },
  below(f) {
    const bad = f.state.ropes.filter((r) => !r.ok);
    return h('div.dx-below', {},
      h('h5', {}, t(bi('Нарушенные правила', 'Broken rules'))),
      h('ul', {}, ...(bad.length ? bad.map((r) => h('li', {}, t(r.why))) : [h('li', {}, t(bi('Нет: все компоненты в допустимом перекосе.', 'None: every component is within the allowed skew.')))])));
  },
};
