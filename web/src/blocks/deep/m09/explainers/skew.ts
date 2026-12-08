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
    push('nf-kubelet', bi('На worker-1 поставили kubelet и kube-proxy 1.37, но выше балки kube-apiserver, который ещё на 1.36, они подняться не могут и упираются в неё: компонент узла не может быть новее kube-apiserver.', 'worker-1 got kubelet and kube-proxy 1.37, but they cannot rise above the beam of kube-apiserver, still on 1.36, and hit it: a node component must not be newer than kube-apiserver.'), 'kl-w1', v, ['kl-w1', 'kp-w1'],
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
    v = { ...v, 'api-a': 37 };
    push('o-api-a', bi('kubeadm upgrade apply на cp-1 переводит первый kube-apiserver на 1.37. Второй экземпляр на 1.36: разница в одну версию допустима, и обе верёвки целы.', 'kubeadm upgrade apply on cp-1 moves the first kube-apiserver to 1.37. The second instance is on 1.36: a difference of one version is allowed, and both ropes hold.'), 'api-a', v, ['api-a']);
    // Since kubeadm 1.28 the addons (kube-proxy, CoreDNS) are upgraded once the last control-plane instance is upgraded.
    v = { ...v, 'api-b': 37, 'kp-w1': 37 };
    push('o-api-b', bi('kubeadm upgrade node на втором управляющем узле переводит второй kube-apiserver на 1.37. Это последний управляющий узел, поэтому kubeadm заодно обновляет DaemonSet kube-proxy, и kube-proxy на рабочих узлах переходит на 1.37 раньше своих kubelet.', 'kubeadm upgrade node on the second control-plane node moves the second kube-apiserver to 1.37. This is the last control-plane node, so kubeadm also upgrades the kube-proxy DaemonSet, and kube-proxy on the nodes moves to 1.37 ahead of their kubelets.'), 'api-b', v, ['api-b', 'kp-w1']);
    v = { ...v, kcm: 37, sched: 37 };
    push('o-cp', bi('Следующим шагом на 1.37 переходят controller-manager и scheduler. В схеме они обращаются к обоим kube-apiserver через общий адрес, а быть новее любого из них им нельзя, поэтому их обновляют, когда оба сервера уже на 1.37. Отставать на одну версию им можно.', 'Next the controller-manager and scheduler move to 1.37. In the model they reach both kube-apiservers through a shared address and must not be newer than either, so they go up once both servers are on 1.37. Lagging one version behind is allowed.'), 'kcm', v, ['kcm', 'sched']);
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
    'Каждый компонент кластера стоит на ступени своей минорной версии, от 1.33 до 1.38; на широком экране версии растут снизу вверх, а на телефоне лестница лежит на боку, и версии растут слева направо. Балка kube-apiserver — потолок, выше которого другие компоненты подняться не могут. Верёвка соединяет компонент с kube-apiserver и показывает правило допустимого перекоса, а порванная верёвка красная.',
    'Every component of the cluster stands on the rung of its minor version, from 1.33 to 1.38; on a wide screen the versions rise from bottom to top, while on a phone the ladder lies on its side and the versions rise from left to right. The kube-apiserver beam is a ceiling the other components cannot rise above. A rope joins a component to kube-apiserver and stands for a skew rule, and a torn rope is red.'),
  legend: [
    { cls: 'sw-ok', text: bi('провисшая верёвка: правило соблюдено с запасом', 'a slack rope: the rule holds with room to spare') },
    { cls: 'sw-env', text: bi('натянутая верёвка: правило на пределе, ещё одна версия разницы его нарушит', 'a taut rope: the rule is at its limit, one more version of gap breaks it') },
    { cls: 'sw-err', text: bi('порванная верёвка или компонент, упёршийся в балку: правило нарушено', 'a torn rope or a component against the beam: the rule is broken') },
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
  // The living model: each kube-apiserver is a beam, a ceiling just above the
  // rung of its version. Every other component is a chip standing on the rung
  // of its own version and hangs on a rope from the beam above it, so the rope
  // is as long as the version gap: slack while the rule leaves room, straight
  // and amber at the limit, torn when the component lags too far. A component
  // cannot rise above the beam: pushed higher, it hits the ceiling and is
  // marked. On a phone the ladder lies on its side: versions run left to
  // right, one row per component with its full name.
  objects(f, v) {
    const st = f.state;
    const out: Thing[] = [];
    const free = !f.id.startsWith('nf-') && !f.id.startsWith('sk-');
    const ropeOf = (c: Comp) => st.ropes.find((r) => r.a === c && r.id !== 'kp-kl' && r.id !== 'ha') ?? st.ropes.find((r) => r.id === 'kp-api' && c === 'kp-w1');
    const blocked = (c: Comp) => st.v[c] > st.v['api-a'] && c !== 'kubectl';
    const ropeState = (r: Rope) => (r.ok ? (atLimit(r.id, st.v) ? 'taut' : 'slack') : 'broken');
    const DEP: Comp[] = ['kcm', 'sched', 'kl-cp', 'kl-w1', 'kp-w1', 'kl-w2', 'kubectl'];
    const fam = (c: Comp) => (c === 'kcm' || c === 'sched' ? 'cp' : c === 'kubectl' ? 'neutral' : 'node');
    const chipState = (c: Comp) => (blocked(c) || st.ropes.some((r) => !r.ok && r.a === c) ? 'err' : undefined);
    const limit = t(bi('на пределе', 'at the limit'));
    if (!v.narrow) {
      const left = 60, top = 74, rung = 54, w = 724, bh = 40, beamH = 14;
      const y = (n: number) => top + (MAX - n) * rung;
      const colW = w / (DEP.length + 1);
      const cx = (c: Comp) => left + colW * (DEP.indexOf(c) + 1) + colW / 2;
      const bw = 78;
      for (let n = MAX; n >= MIN; n--) {
        out.push({ key: `rung-${n}`, kind: 'line', state: 'dash', props: { pa: [left, y(n)], pb: [left + w, y(n)] } });
        out.push({ key: `rung-t-${n}`, kind: 'text', x: 4, y: y(n) - 8, w: 40, label: `1.${n}`, props: { mono: true, size: 'small' } });
      }
      // The beams: a ceiling right above the chips that stand on the beam's own rung.
      const ceil = (n: number) => y(n) - bh;
      const beamA = { x0: left + colW + 8, x1: left + w - 4 };
      const beamB = { x0: left + 2, x1: left + colW - 8 };
      const ha = st.ropes.find((r) => r.id === 'ha')!;
      out.push({ key: 'rope-ha', kind: 'rope', state: ropeState(ha), props: { pa: [beamB.x1, ceil(st.v['api-b']) - beamH / 2], pb: [beamA.x0, ceil(st.v['api-a']) - beamH / 2], sag: 4 } });
      out.push({ key: 'api-a', kind: 'chip', x: beamA.x0, y: ceil(st.v['api-a']) - beamH, w: beamA.x1 - beamA.x0, h: beamH, label: `kube-apiserver A · 1.${st.v['api-a']}`, state: ha.ok ? undefined : 'err', props: { fam: 'cp' }, card: 'api-a',
        drag: free ? { alt: 'knob:api-a', axis: 'y', targets: Array.from({ length: MAX - MIN + 1 }, (_, i) => ({ id: `v${MIN + i}`, x: (beamA.x0 + beamA.x1) / 2, y: ceil(MIN + i) - beamH / 2, r: rung / 2 })) } : undefined });
      out.push({ key: 'api-b', kind: 'chip', x: beamB.x0, y: ceil(st.v['api-b']) - beamH * 2, w: beamB.x1 - beamB.x0, h: beamH * 2, label: `apiserver B\n1.${st.v['api-b']}`, state: ha.ok ? undefined : 'err', props: { fam: 'cp' }, card: 'api-b',
        drag: free ? { alt: 'knob:api-b', axis: 'y', targets: Array.from({ length: MAX - MIN + 1 }, (_, i) => ({ id: `v${MIN + i}`, x: (beamB.x0 + beamB.x1) / 2, y: ceil(MIN + i) - beamH, r: rung / 2 })) } : undefined });
      for (const c of DEP) {
        const shown = blocked(c) ? st.v['api-a'] : st.v[c];
        const r = ropeOf(c);
        // The rope from the beam down to the chip: as long as the version gap.
        if (r && !blocked(c) && st.v['api-a'] > st.v[c]) {
          const s0 = ropeState(r);
          out.push({ key: `rope-${r.id}`, kind: 'rope', state: s0, props: { pa: [cx(c), ceil(st.v['api-a'])], pb: [cx(c), y(st.v[c]) - bh], sag: 7 } });
          if (s0 === 'taut') out.push({ key: `limit-${r.id}`, kind: 'text', x: c === 'kubectl' ? cx(c) - 70 : cx(c) + 4, y: (ceil(st.v['api-a']) + y(st.v[c]) - bh) / 2 - 6, w: colW / 2 - 6, label: limit, state: 'muted', props: { size: 'small' } });
        }
        out.push({
          key: c, kind: 'chip', x: cx(c) - bw / 2, y: y(shown) - bh, w: bw, h: bh, label: `${CHIP[c]}\n1.${st.v[c]}`, state: chipState(c), props: { fam: fam(c) }, card: c,
          motion: blocked(c) ? 'shake' : undefined,
          drag: free ? { alt: `knob:${c}`, axis: 'y', targets: Array.from({ length: MAX - MIN + 1 }, (_, i) => ({ id: `v${MIN + i}`, x: cx(c), y: y(MIN + i) - bh / 2, r: rung / 2 })) } : undefined,
        });
      }
      // kube-proxy and the kubelet of its node: a short tie between the two chips.
      const kpkl = st.ropes.find((r) => r.id === 'kp-kl')!;
      const ky = (c: Comp) => y(blocked(c) ? st.v['api-a'] : st.v[c]) - bh / 2;
      out.push({ key: 'rope-kp-kl', kind: 'rope', state: ropeState(kpkl), props: { pa: [cx('kl-w1') + bw / 2, ky('kl-w1')], pb: [cx('kp-w1') - bw / 2, ky('kp-w1')], sag: 5 } });
      return out;
    }
    // The phone: versions left to right, one row per component.
    const nameW = 124, x0 = 140, step = 46, top = 34, row = 44, tok = 9;
    const x = (n: number) => x0 + (n - MIN) * step;
    const rows: Comp[] = ['api-a', 'api-b', ...DEP];
    const ry = (c: Comp) => top + rows.indexOf(c) * row + row / 2;
    for (let n = MIN; n <= MAX; n++) {
      out.push({ key: `rung-${n}`, kind: 'line', state: 'dash', props: { pa: [x(n), top - 4], pb: [x(n), top + rows.length * row] } });
      out.push({ key: `rung-t-${n}`, kind: 'text', x: x(n) - 20, y: 6, w: 40, label: `1.${n}`, props: { mono: true, size: 'small', anchor: 'middle' } });
    }
    for (const c of rows) out.push({ key: `name-${c}`, kind: 'text', x: 4, y: ry(c) - 14, w: nameW, label: `${LABEL[c]}\n1.${st.v[c]}`, state: chipState(c) === 'err' ? 'err' : undefined, props: { size: 'small', wrap: 22 }, card: c });
    // Beam A: a vertical bar just right of its version line, through every row; beam B: a short bar in its own row.
    const bar = (n: number) => x(n) + tok + 4;
    const ha = st.ropes.find((r) => r.id === 'ha')!;
    out.push({ key: 'api-a', kind: 'chip', x: bar(st.v['api-a']), y: top, w: 8, h: rows.length * row, label: '', state: ha.ok ? undefined : 'err', props: { fam: 'cp' }, card: 'api-a',
      drag: free ? { alt: 'knob:api-a', axis: 'x', targets: Array.from({ length: MAX - MIN + 1 }, (_, i) => ({ id: `v${MIN + i}`, x: bar(MIN + i) + 4, y: top + (rows.length * row) / 2, r: step / 2 })) } : undefined });
    out.push({ key: 'api-b', kind: 'chip', x: bar(st.v['api-b']) - 12, y: ry('api-b') - 14, w: 8, h: 28, label: '', state: ha.ok ? undefined : 'err', props: { fam: 'cp' }, card: 'api-b',
      drag: free ? { alt: 'knob:api-b', axis: 'x', targets: Array.from({ length: MAX - MIN + 1 }, (_, i) => ({ id: `v${MIN + i}`, x: bar(MIN + i) - 8, y: ry('api-b'), r: step / 2 })) } : undefined });
    out.push({ key: 'rope-ha', kind: 'rope', state: ropeState(ha), props: { pa: [bar(st.v['api-b']) - 4, ry('api-b')], pb: [bar(st.v['api-a']), ry('api-b')], sag: 3 } });
    for (const c of DEP) {
      const shown = blocked(c) ? st.v['api-a'] : st.v[c];
      const r = ropeOf(c);
      if (r && !blocked(c) && st.v['api-a'] > st.v[c]) {
        const s0 = ropeState(r);
        out.push({ key: `rope-${r.id}`, kind: 'rope', state: s0, props: { pa: [x(st.v[c]) + tok, ry(c)], pb: [bar(st.v['api-a']), ry(c)], sag: 6 } });
      }
      out.push({
        key: c, kind: 'chip', x: x(shown) - tok, y: ry(c) - tok, w: tok * 2, h: tok * 2, label: '', state: chipState(c), props: { fam: fam(c) }, card: c,
        motion: blocked(c) ? 'shake' : undefined,
        drag: free ? { alt: `knob:${c}`, axis: 'x', targets: Array.from({ length: MAX - MIN + 1 }, (_, i) => ({ id: `v${MIN + i}`, x: x(MIN + i), y: ry(c), r: step / 2 })) } : undefined,
      });
    }
    const kpkl = st.ropes.find((r) => r.id === 'kp-kl')!;
    const kx = (c: Comp) => x(blocked(c) ? st.v['api-a'] : st.v[c]);
    out.push({ key: 'rope-kp-kl', kind: 'rope', state: ropeState(kpkl), props: { pa: [kx('kl-w1'), ry('kl-w1') + tok], pb: [kx('kp-w1'), ry('kp-w1') - tok], sag: 4 } });
    return out;
  },
  below(f) {
    const bad = f.state.ropes.filter((r) => !r.ok);
    return h('div.dx-below', {},
      h('h5', {}, t(bi('Нарушенные правила', 'Broken rules'))),
      h('ul', {}, ...(bad.length ? bad.map((r) => h('li', {}, t(r.why))) : [h('li', {}, t(bi('Нет: все компоненты в допустимом перекосе.', 'None: every component is within the allowed skew.')))])));
  },
};
