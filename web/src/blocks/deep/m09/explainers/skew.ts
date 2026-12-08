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
  const apis: Comp[] = ['api-a', 'api-b'];
  const newest = Math.max(v['api-a'], v['api-b']);
  const oldest = Math.min(v['api-a'], v['api-b']);
  const out: Rope[] = [];
  out.push({ id: 'ha', a: 'api-a', b: 'api-b', ok: newest - oldest <= 1, why: bi('Самый новый и самый старый kube-apiserver должны отличаться не больше чем на одну минорную версию.', 'The newest and the oldest kube-apiserver must be within one minor version.') });
  for (const c of ['kcm', 'sched'] as Comp[]) {
    // must not be newer than the oldest apiserver, may be one older than the newest
    out.push({ id: c, a: c, b: apis[v['api-a'] <= v['api-b'] ? 0 : 1], ok: v[c] <= oldest && newest - v[c] <= 1, why: fmt(bi('{c} не может быть новее kube-apiserver и может отставать от него не больше чем на одну минорную версию.', '{c} must not be newer than kube-apiserver and may be at most one minor version older.'), { c: LABEL[c] }) });
  }
  for (const c of ['kl-cp', 'kl-w1', 'kl-w2'] as Comp[]) {
    out.push({ id: c, a: c, b: 'api-a', ok: v[c] <= oldest && newest - v[c] <= 3, why: fmt(bi('{c} не может быть новее kube-apiserver и может отставать от него не больше чем на три минорные версии.', '{c} must not be newer than kube-apiserver and may be at most three minor versions older.'), { c: LABEL[c] }) });
  }
  out.push({ id: 'kp-api', a: 'kp-w1', b: 'api-a', ok: v['kp-w1'] <= oldest && newest - v['kp-w1'] <= 3, why: bi('kube-proxy не может быть новее kube-apiserver и может отставать от него не больше чем на три минорные версии.', 'kube-proxy must not be newer than kube-apiserver and may be at most three minor versions older.') });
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
    push('nf-kubelet', bi('На worker-1 поставили kubelet и kube-proxy 1.37. Они встали на ступень выше API-сервера, и их верёвки порвались: компонент узла не может быть новее kube-apiserver.', 'worker-1 got kubelet and kube-proxy 1.37. They now stand a rung above the API server, and their ropes broke: a node component must not be newer than kube-apiserver.'), 'kl-w1', v, ['kl-w1', 'kp-w1'],
      { tool: 'kubelet must not be newer than kube-apiserver.', note: bi('Это строка из Version Skew Policy. Новый kubelet может обращаться к полям и версиям API, которых старый сервер не знает, поэтому сначала обновляют control plane, а узлы потом.', 'This is a line of the Version Skew Policy. A newer kubelet may use API fields and versions the older server does not know, so the control plane is upgraded first and the nodes after it.') });
    return frames;
  }
  if (broken.has('skip')) {
    let v = all(36);
    push('sk-start', bi('Весь кластер на 1.36, а последняя версия уже 1.38. Хочется перепрыгнуть сразу на неё и сэкономить одно обновление.', 'The whole cluster is on 1.36, and the latest version is already 1.38. It is tempting to jump straight to it and save one upgrade.'), 'api-a', v);
    v = { ...v, 'api-a': 38 };
    push('sk-api', bi('Первый kube-apiserver поставили на 1.38. Он на две ступени выше второго экземпляра, а controller-manager и scheduler отстали от него на две версии: порвались сразу три верёвки.', 'The first kube-apiserver went to 1.38. It is two rungs above the second instance, and the controller-manager and scheduler are two versions behind it: three ropes broke at once.'), 'api-a', v, ['api-a'],
      { tool: 'require kube-apiserver to not skip minor versions when upgrading, even in single-instance clusters.', note: bi('Это строка из Version Skew Policy. Кроме перекоса есть вторая причина: при обновлении API-сервер переписывает хранимые объекты, и каждая версия умеет переходить только с предыдущей. kubeadm поэтому обновляет на одну минорную версию за раз.', 'This is a line of the Version Skew Policy. Besides the skew there is a second reason: on an upgrade the API server migrates stored objects, and each version only knows how to move on from the previous one. That is why kubeadm upgrades one minor version at a time.') });
    return frames;
  }
  if (ordered(p)) {
    let v = all(36);
    push('o-start', bi('Весь кластер на версии 1.36, и его нужно обновить до 1.37. Сначала обновляют control plane, потом узлы по одному: так ни одна верёвка не порвётся.', 'The whole cluster is on 1.36, the goal is 1.37. The control plane is upgraded first, then the nodes one by one: that way no rope breaks.'), 'api-a', v);
    v = { ...v, 'api-a': 37 };
    push('o-api-a', bi('kubeadm upgrade apply на cp-1 переводит первый kube-apiserver на 1.37. Второй экземпляр на 1.36: разница в одну версию допустима, и обе верёвки целы.', 'kubeadm upgrade apply on cp-1 moves the first kube-apiserver to 1.37. The second instance is on 1.36: a difference of one version is allowed, and both ropes hold.'), 'api-a', v, ['api-a']);
    v = { ...v, 'api-b': 37 };
    push('o-api-b', bi('kubeadm upgrade node на втором узле control plane переводит второй kube-apiserver. Оба сервера на 1.37, и остальные компоненты стоят не выше них.', 'kubeadm upgrade node on the second control-plane node moves the second kube-apiserver. Both servers are on 1.37, and every other component stands no higher than they do.'), 'api-b', v, ['api-b']);
    v = { ...v, kcm: 37, sched: 37 };
    push('o-cp', bi('Тем же шагом kubeadm обновляет controller-manager и scheduler: им можно отставать на одну версию, но не опережать сервер, поэтому их очередь после kube-apiserver.', 'In the same step kubeadm upgrades the controller-manager and scheduler: they may lag one version but never lead the server, so their turn comes after kube-apiserver.'), 'kcm', v, ['kcm', 'sched']);
    for (const [kl, node, extra] of [['kl-cp', 'cp-1', []], ['kl-w1', 'worker-1', ['kp-w1']], ['kl-w2', 'worker-2', []]] as [Comp, string, Comp[]][]) {
      v = { ...v, [kl]: 37, ...Object.fromEntries(extra.map((c) => [c, 37])) };
      push(`o-${node}`, fmt(bi('Узел {n}: drain выселяет поды, на узле ставят kubelet 1.37 и перезапускают его, uncordon возвращает узел в работу. Узлы обновляют по одному, чтобы приложениям хватало места.', 'Node {n}: drain evicts its pods, the node gets kubelet 1.37 and restarts it, uncordon returns the node to work. Nodes go one at a time so that applications have room.'), { n: node }), kl, v, [kl, ...extra]);
    }
    v = { ...v, kubectl: 37 };
    push('o-done', bi('Все компоненты на 1.37. kube-proxy на узлах kubeadm обновил вместе с control plane, потому что это DaemonSet. kubectl администратора тоже стоит обновить, хотя ему можно отличаться от сервера на одну версию.', 'Every component is on 1.37. kubeadm upgraded kube-proxy together with the control plane, because it is a DaemonSet. The administrator’s kubectl is worth upgrading too: it may differ from the server by one version.'), 'kubectl', v, ['kubectl']);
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
  { id: 'free', label: bi('Вернуться к своим версиям', 'Back to your own versions'), apply: (p) => ({ ...p, phase: 0 }), when: (p) => ordered(p) },
];

const card = (c: Comp): { title: string; what: Bi; who: Bi; see: string } => {
  const kind = c.startsWith('api') ? 'api' : c.startsWith('kl') ? 'kl' : c;
  const what: Record<string, Bi> = {
    api: bi('Экземпляр kube-apiserver. В отказоустойчивом кластере их несколько, и во время обновления они ненадолго стоят на соседних версиях.', 'An instance of kube-apiserver. A highly available cluster has several, and during an upgrade they briefly stand on neighbouring versions.'),
    kcm: bi('kube-controller-manager: может отставать от kube-apiserver на одну версию, но не опережать его.', 'kube-controller-manager: may lag kube-apiserver by one version but never lead it.'),
    sched: bi('kube-scheduler: правило то же, что у controller-manager.', 'kube-scheduler: the same rule as the controller-manager.'),
    kl: bi('kubelet узла не может быть новее kube-apiserver и может отставать от него не больше чем на три версии. Обновляют его после control plane, вынув с узла поды командой drain.', 'The node’s kubelet: no newer than kube-apiserver and at most three versions older. It is upgraded after the control plane, with the node drained first.'),
    'kp-w1': bi('kube-proxy на worker-1: не новее kube-apiserver, не старше на три версии и не дальше трёх версий от kubelet своего узла.', 'kube-proxy on worker-1: no newer than kube-apiserver, at most three versions older and within three versions of its node’s kubelet.'),
    kubectl: bi('kubectl администратора должен быть в пределах одной версии от kube-apiserver в любую сторону.', 'The administrator’s kubectl: within one version of kube-apiserver either way.'),
  };
  const see: Record<string, string> = { api: 'kubectl version', kcm: 'kubectl -n kube-system get pod -l component=kube-controller-manager -o wide', sched: 'kubectl -n kube-system get pod -l component=kube-scheduler -o wide', kl: 'kubectl get nodes', 'kp-w1': 'kubectl -n kube-system get ds kube-proxy -o wide', kubectl: 'kubectl version --client' };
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
  if (id === 'kcm' || id === 'sched') return newest - v[id as Comp] === 1;
  if (id === 'kl-cp' || id === 'kl-w1' || id === 'kl-w2') return newest - v[id as Comp] === 3;
  if (id === 'kp-api') return newest - v['kp-w1'] === 3;
  if (id === 'kp-kl') return Math.abs(v['kp-w1'] - v['kl-w1']) === 3;
  if (id === 'kubectl') return Math.max(Math.abs(v.kubectl - newest), Math.abs(v.kubectl - oldest)) === 1;
  return false;
}

export const skewScene: Scene<SState> = {
  id: 'deep.x.m09-skew',
  title: bi('Лестница версий', 'The version ladder'),
  summary: bi(
    'По вертикали ступени минорных версий от 1.33 до 1.38, по горизонтали компоненты кластера. Верёвка соединяет компонент с тем, от кого зависит его версия, и показывает правило допустимого перекоса; порванная верёвка красная. Ползунками двигайте компоненты по ступеням.',
    'Vertically: the rungs of minor versions from 1.33 to 1.38; horizontally: the components of the cluster. A rope joins a component to the one its version depends on and stands for a skew rule; a broken rope is red. Move the components up and down the rungs with the sliders.'),
  legend: [
    { cls: 'sw-ok', text: bi('правило соблюдено', 'the rule holds') },
    { cls: 'sw-err', text: bi('правило нарушено, верёвка порвана', 'the rule is broken, the rope is torn') },
    { cls: 'sw-env', text: bi('компонент только что сдвинули', 'the component has just been moved') },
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
  size: (narrow) => (narrow ? { w: 390, h: 530 } : { w: 800, h: 424 }),
  run,
  drop: (key, target) => (COMPS.includes(key as Comp) && /^v\d+$/.test(target) ? `knob:${key}=${target.slice(1)}` : null),
  // The living model: each kube-apiserver is a beam lying on the rung of its
  // version; every other component hangs under the beam on its own short
  // vertical rope, so the rope's length is the version gap. A rope with room
  // bulges slack, a rope at the limit is pulled straight and amber, a broken
  // rule tears it. kube-proxy is tied to the kubelet of its node under the two
  // chips, and the two apiservers are tied end to end. In the free mode the
  // learner pulls a chip or a beam to another rung by hand (the same as its
  // slider).
  objects(f, v) {
    const st = f.state;
    const N = v.narrow;
    const left = N ? 34 : 60, top = N ? 36 : 40, rung = N ? 88 : 64, w = N ? 350 : 724;
    const y = (n: number) => top + (MAX - n) * rung;
    const G = N ? 14 : 16;
    const bw = N ? 38 : 76, bh = N ? 26 : 30, beamH = N ? 14 : 16;
    const DEP: Comp[] = ['kcm', 'sched', 'kl-cp', 'kl-w1', 'kp-w1', 'kl-w2', 'kubectl'];
    const colW = w / (DEP.length + 1);
    const cx = (c: Comp) => left + colW * (DEP.indexOf(c) + 1) + colW / 2;
    // A component no newer than apiserver A hangs under its rung; a newer one stands on its rung above the beam.
    const above = (c: Comp) => st.v[c] > st.v['api-a'];
    const chipTop = (c: Comp) => (above(c) ? y(st.v[c]) - bh - 2 : y(st.v[c]) + G);
    const out: Thing[] = [];
    // Any chip can be pulled to another rung, also during the scripted upgrade: that switches to the free ladder.
    const free = !f.id.startsWith('nf-') && !f.id.startsWith('sk-');
    const targets = (x: number, dy: number) => Array.from({ length: MAX - MIN + 1 }, (_, i) => ({ id: `v${MIN + i}`, x, y: y(MIN + i) + dy, r: rung / 2 }));
    for (let n = MAX; n >= MIN; n--) {
      out.push({ key: `rung-${n}`, kind: 'line', state: 'dash', props: { pa: [left, y(n)], pb: [left + w, y(n)] } });
      out.push({ key: `rung-t-${n}`, kind: 'text', x: 2, y: y(n) - 8, w: 30, label: `1.${n}`, props: { mono: true, size: 'small' } });
    }
    // The apiservers: beam B in the first column, beam A over all the components that depend on it.
    const beamA = { x0: left + colW + 6, x1: left + w - 4 };
    const beamB = { x0: left + 4, x1: left + colW - 18 };
    const state = (c: Comp) => {
      const bad = st.ropes.some((r) => !r.ok && (r.a === c || r.b === c) && st.moved?.includes(c));
      return bad ? 'err' : st.moved?.includes(c) ? 'warn' : undefined;
    };
    const rope = (r: (typeof st.ropes)[number]) => (r.ok ? (atLimit(r.id, st.v) ? 'taut' : 'slack') : 'broken');
    const sag = N ? 5 : 8;
    for (const r of st.ropes) {
      if (r.id === 'ha') {
        out.push({ key: 'rope-ha', kind: 'rope', state: rope(r), props: { pa: [beamB.x1, y(st.v['api-b']) - beamH / 2], pb: [beamA.x0, y(st.v['api-a']) - beamH / 2], sag: 4 } });
      } else if (r.id === 'kp-kl') {
        const a: [number, number] = [cx('kl-w1') + bw / 4, chipTop('kl-w1') + bh];
        const b: [number, number] = [cx('kp-w1') - bw / 4, chipTop('kp-w1') + bh];
        out.push({ key: 'rope-kp-kl', kind: 'rope', state: rope(r), props: { pa: a, pb: b, sag: 6 } });
      } else {
        const c: Comp = r.id === 'kp-api' ? 'kp-w1' : (r.a as Comp);
        out.push({ key: `rope-${r.id}`, kind: 'rope', state: rope(r), props: { pa: [cx(c), above(c) ? y(st.v['api-a']) - beamH : y(st.v['api-a'])], pb: [cx(c), above(c) ? chipTop(c) + bh : chipTop(c)], sag } });
      }
    }
    out.push({
      key: 'api-a', kind: 'chip', x: beamA.x0, y: y(st.v['api-a']) - beamH, w: beamA.x1 - beamA.x0, h: beamH, label: N ? 'kube-apiserver A' : `kube-apiserver A · 1.${st.v['api-a']}`, state: state('api-a'), props: { fam: 'cp' }, card: 'api-a',
      drag: free ? { alt: 'knob:api-a', axis: 'y', targets: targets((beamA.x0 + beamA.x1) / 2, -beamH / 2) } : undefined,
    });
    out.push({
      key: 'api-b', kind: 'chip', x: beamB.x0, y: y(st.v['api-b']) - beamH, w: beamB.x1 - beamB.x0, h: beamH, label: N ? 'B' : 'apiserver B', state: state('api-b'), props: { fam: 'cp' }, card: 'api-b',
      drag: free ? { alt: 'knob:api-b', axis: 'y', targets: targets((beamB.x0 + beamB.x1) / 2, -beamH / 2) } : undefined,
    });
    for (const c of DEP) {
      out.push({
        key: c, kind: 'chip', x: cx(c) - bw / 2, y: chipTop(c), w: bw, h: bh, label: N ? SHORT[c] : CHIP[c], state: state(c),
        props: { fam: c === 'kcm' || c === 'sched' ? 'cp' : c === 'kubectl' ? 'neutral' : 'node' }, card: c,
        drag: free ? { alt: `knob:${c}`, axis: 'y', targets: targets(cx(c), G + bh / 2) } : undefined,
      });
    }
    return out;
  },
  below(f) {
    const bad = f.state.ropes.filter((r) => !r.ok);
    return h('div.dx-below', {},
      h('h5', {}, t(bi('Нарушенные правила', 'Broken rules'))),
      h('ul', {}, ...(bad.length ? bad.map((r) => h('li', {}, t(r.why))) : [h('li', {}, t(bi('Нет: все компоненты в допустимом перекосе.', 'None: every component is within the allowed skew.')))])));
  },
};
