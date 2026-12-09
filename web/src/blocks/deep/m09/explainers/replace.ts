// deep.x.m09-replace — replace instead of repair. Left: three «snowflake»
// nodes, each patched by hand over SSH, so no two are alike. Right: a Cluster
// API MachineDeployment with three machines from the image kuberoot v1.36.
// Changing the image to v1.37 starts a rolling replacement: with maxSurge 1
// and maxUnavailable 0 a new machine comes first (four machines at the
// busiest moment), and an old one is drained and deleted only once the new
// node is Ready. Break: the new image does not boot into a node, and the
// rollout pauses with the old machines untouched. Action: a node breaks, and
// MachineHealthCheck deletes its machine so the MachineSet creates a new one.
// Before the workers, the KubeadmControlPlane replaces the control-plane
// machines the same way (scale up by one, then remove an old one), because
// the control plane is upgraded first.

import { h } from '../../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import { type Act, type Frame, type Knob, type Params, type Scene } from '../../explainers/kit';
import type { Obj as Thing } from '../../../../engine/scene';

export type MSt = 'running' | 'provisioning' | 'deleting' | 'failed' | 'unhealthy';
export interface Machine { name: string; ver: '1.36' | '1.37'; st: MSt }
export interface RState {
  image: '1.36' | '1.37'; machines: Machine[]; cp: Machine[];
  /** The machine each web replica's pod runs on; a pod never moves, a replacement is a new pod. */
  hosts: string[];
  /** Pods terminating on a machine that is being drained or deleted in this frame. */
  ghosts: { r: number; host: string }[];
}

const OLD = ['md-7f9c4-2xkqp', 'md-7f9c4-8hd5n', 'md-7f9c4-q4wzt'];
const NEW = ['md-5b8d2-c6rjm', 'md-5b8d2-k9tfv', 'md-5b8d2-x2lph'];
/** The machines MachineHealthCheck gets created in place of a broken one: from the old image and from the new one. */
const HEAL_OLD = 'md-7f9c4-w7bns';
const HEAL_NEW = 'md-5b8d2-w7bns';
/** The control-plane machines of the KubeadmControlPlane, before and after its version change. */
const CP_OLD = ['cp-8x2fd', 'cp-k4m9q', 'cp-t7wzn'];
const CP_NEW = ['cp-r5n2b', 'cp-h6v8c', 'cp-z3q7m'];

/** The largest number of machines in a run: the busiest moment of a rollout. */
export const peak = (frames: Frame<RState>[]) => Math.max(...frames.map((f) => f.state.machines.length));

export function run(p: Params, broken: Set<string>): Frame<RState>[] {
  const phase = Number(p.phase);
  const surge = p.strategy !== 'unavail';
  const bad = broken.has('badimage');
  const frames: Frame<RState>[] = [];
  let st: RState = { image: '1.36', machines: OLD.map((name) => ({ name, ver: '1.36' as const, st: 'running' as MSt })), cp: CP_OLD.map((name) => ({ name, ver: '1.36' as const, st: 'running' as MSt })), hosts: [...OLD], ghosts: [] };
  const push = (id: string, caption: Bi, focus: string, machines: Machine[], stop?: Frame<RState>['stop'], image?: RState['image'], cp?: Machine[]) => {
    // A pod whose machine is drained or deleted terminates there; the ReplicaSet creates a new one on the least loaded ready machine.
    const hosts = [...st.hosts];
    const ghosts: RState['ghosts'] = [];
    hosts.forEach((hname, r) => {
      const m = machines.find((x) => x.name === hname);
      if (m && m.st !== 'deleting') return;
      if (m) ghosts.push({ r, host: hname });
      const load = (n: string) => hosts.filter((x) => x === n).length;
      const next = machines.filter((x) => x.st === 'running' && x.name !== hname).sort((a, b) => load(a.name) - load(b.name))[0];
      if (next) hosts[r] = next.name;
    });
    st = { image: image ?? st.image, machines, cp: cp ?? st.cp, hosts, ghosts };
    frames.push({ id, caption, focus, state: st, ...(stop ? { stop } : {}) });
  };
  const set = (name: string, patch: Partial<Machine>) => st.machines.map((m) => (m.name === name ? { ...m, ...patch } : m));
  push('start', bi(
    'Слева три узла, которые годами чинили вручную по SSH: на одном обновили kubelet, на другом поменяли параметр ядра, третий не трогали. Они разные, и никто не помнит всех отличий. Справа три машины Cluster API из одного образа kuberoot v1.36.',
    'Left: three nodes repaired by hand over SSH for years: one got a newer kubelet, another a changed kernel parameter, the third was left alone. They differ, and nobody remembers how. Right: three Cluster API machines from one image, kuberoot v1.36.'), 'md', st.machines);
  push('idea', bi(
    'Машину справа не чинят и не обновляют на месте. Если её нужно изменить, контроллер создаёт новую машину из нового образа и удаляет старую, поэтому все узлы всегда одинаковые.',
    'A machine on the right is never repaired or upgraded in place. When it must change, the controller creates a new machine from a new image and deletes the old one, so all nodes are always alike.'), 'md', st.machines);
  if (phase === 0) return frames;

  // A node breaks and MachineHealthCheck replaces its machine with a new one from the same image.
  const heal = (victim: string, fresh: string, ver: Machine['ver']) => {
    push('sick', fmt(bi('На узле {m} отказал диск, kubelet перестал продлевать аренду, и узел стал NotReady. Под на этой машине остаётся на месте, но больше не готов.', 'The disk on {m} failed, the kubelet stopped renewing its lease, and the node became NotReady. The pod on that machine stays where it is but is no longer ready.'), { m: victim }), victim, set(victim, { st: 'unhealthy' }));
    push('mhc', fmt(bi('MachineHealthCheck ждёт пять минут, не вернётся ли узел. Узел не вернулся, и контроллер удаляет машину {m} вместе с её узлом; под с удалённого узла ReplicaSet создаёт заново на другой машине.', 'MachineHealthCheck waits five minutes for the node to come back. It does not, so the controller deletes the machine {m} together with its node, and the ReplicaSet recreates the pod from that node on another machine.'), { m: victim }), 'mhc', set(victim, { st: 'deleting' }));
    push('refill', fmt(bi('MachineSet видит две машины вместо трёх и создаёт {n} из того же образа. Через несколько минут новый узел готов, и никто не заходил на сломанный по SSH.', 'The MachineSet sees two machines instead of three and creates {n} from the same image. A few minutes later the new node is ready, and nobody logged in to the broken one over SSH.'), { n: fresh }), fresh,
      [...st.machines.filter((m) => m.name !== victim), { name: fresh, ver, st: 'provisioning' }]);
    push('healed', bi('Узлов снова три, и все из одного образа. Сломанный узел не ремонтировали, а заменили, как заменяют под.', 'There are three nodes again, all from one image. The broken node was not repaired: it was replaced, the way a pod is replaced.'), 'md', st.machines.map((m) => ({ ...m, st: 'running' as MSt })));
  };
  if (phase === 2) {
    heal(OLD[1], HEAL_OLD, '1.36');
    return frames;
  }

  // The control plane goes first: the KubeadmControlPlane adds a new machine, then removes an old one, three times.
  push('kcp', bi(
    'Сначала обновляют control plane. Управляющие машины описывает отдельный объект, KubeadmControlPlane: в нём меняют версию на v1.37, и его контроллер создаёт четвёртую управляющую машину из нового образа, а её etcd входит в кластер etcd четвёртым участником.',
    'The control plane goes first. Its machines are described by a separate object, the KubeadmControlPlane: its version is changed to v1.37, and its controller creates a fourth control-plane machine from the new image, whose etcd joins the etcd cluster as a fourth member.'), 'kcp', st.machines, undefined, undefined,
    [...st.cp, { name: CP_NEW[0], ver: '1.37', st: 'provisioning' }]);
  push('kcp-done', bi(
    'Так же, по одной, контроллер KubeadmControlPlane заменяет все три управляющие машины: добавляет новую, выводит старую из кластера etcd и удаляет её. Control plane теперь на v1.37, и только после этого меняют образ рабочих машин.',
    'The KubeadmControlPlane controller replaces all three control-plane machines the same way, one at a time: it adds a new one, removes an old one from the etcd cluster and deletes it. The control plane is now on v1.37, and only then is the image of the worker machines changed.'), 'kcp', st.machines, undefined, undefined,
    CP_NEW.map((name) => ({ name, ver: '1.37' as const, st: 'running' as MSt })));
  push('bump', bi(
    'В MachineDeployment меняют образ на kuberoot v1.37. Контроллер создаёт для новой версии новый MachineSet и начинает по одной создавать в нём машины и удалять старые машины из прежнего MachineSet.',
    'The MachineDeployment image was changed to kuberoot v1.37. The controller creates a new MachineSet for the new version and starts creating new machines and deleting old ones, one at a time.'), 'md', st.machines, undefined, '1.37');
  for (let i = 0; i < 3; i++) {
    const old = OLD[i], fresh = NEW[i];
    // The first machine is replaced step by step; the second and third the same way, in one step each.
    if (i > 0 && !bad) {
      if (i === 1) push('rest', surge ? bi(
        'Вторую и третью машины контроллер заменяет так же, по одной: создаёт новую, ждёт, пока её узел станет Ready, и только после этого выселяет поды со старой машины и удаляет её.',
        'The controller replaces the second and third machines the same way, one at a time: it creates a new one, waits until its node is Ready, and only then drains the old one and deletes it.')
        : bi(
          'Вторую и третью машины контроллер заменяет так же, по одной: выселяет поды со старой машины, удаляет её и создаёт новую.',
          'The controller replaces the second and third machines the same way, one at a time: it drains an old one, deletes it and creates a new one.'), NEW[1],
      [...st.machines.filter((m) => !OLD.includes(m.name)), { name: NEW[1], ver: '1.37', st: 'running' }, { name: NEW[2], ver: '1.37', st: 'running' }]);
      continue;
    }
    if (surge) {
      push(`new${i}`, fmt(bi('maxSurge 1 разрешает одну машину сверх трёх. Контроллер создаёт {n} из образа v1.37, и машин сейчас {c}.', 'maxSurge 1 allows one machine above three. The controller creates {n} from the v1.37 image, and there are now {c} machines.'), { n: fresh, c: st.machines.length + 1 }), fresh,
        [...st.machines, { name: fresh, ver: '1.37', st: 'provisioning' }]);
    } else {
      push(`del${i}`, fmt(bi('maxSurge 0 запрещает лишние машины, а maxUnavailable 1 разрешает одну недоступную. Контроллер сначала выселяет поды с {o} и удаляет её, и рабочих узлов остаётся два.', 'maxSurge 0 forbids extra machines, while maxUnavailable 1 allows one unavailable. The controller first drains {o} and deletes it, leaving two working nodes.'), { o: old }), old, set(old, { st: 'deleting' }));
      push(`new${i}`, fmt(bi('Старая машина удалена, и контроллер создаёт {n} из образа v1.37.', 'The old machine is gone, and the controller creates {n} from the v1.37 image.'), { n: fresh }), fresh,
        [...st.machines.filter((m) => m.name !== old), { name: fresh, ver: '1.37', st: 'provisioning' }]);
    }
    if (bad) {
      push('stuck', fmt(bi('Машина {n} создана, но система из нового образа не загружается, и узел не регистрируется в кластере. Контроллер ждёт её готовности и дальше не идёт, поэтому старые машины не тронуты.', 'The machine {n} is created, but the system from the new image does not boot, and the node never registers with the cluster. The controller waits for it to be ready and goes no further: the old machines are untouched.'), { n: fresh }), fresh,
        set(fresh, { st: 'failed' }),
        { tool: `$ kubectl get machines\nNAME             NODENAME         PHASE          VERSION\n${st.machines.map((m) => `${m.name.padEnd(17)}${(m.st === 'failed' ? '' : m.name).padEnd(17)}${(m.st === 'failed' ? 'Provisioned' : 'Running').padEnd(15)}v${m.ver}.0`).join('\n')}`,
          note: bi('Выкатка встала на первой новой машине, и кластер продолжает работать на старых. Верните в MachineDeployment образ v1.36 или исправьте образ, и контроллер удалит неудачную машину. Если новая машина не становится узлом за nodeStartupTimeout, по умолчанию за 10 минут, MachineHealthCheck признаёт её неисправной и заменяет снова.', 'The rollout stopped at the first new machine, and the cluster keeps running on the old ones. Set the MachineDeployment image back to v1.36 or fix the image, and the controller deletes the failed machine. If a new machine does not become a node within nodeStartupTimeout, 10 minutes by default, MachineHealthCheck marks it unhealthy and replaces it again.') });
      return frames;
    }
    push(`ready${i}`, fmt(bi('Узел {n} зарегистрировался в кластере и стал Ready.', 'The node {n} registered with the cluster and became Ready.'), { n: fresh }), fresh, set(fresh, { st: 'running' }));
    if (surge) {
      push(`drain${i}`, fmt(bi('Только теперь контроллер выселяет поды со старой машины {o} так же, как kubectl drain: её под завершается, а ReplicaSet создаёт новый на готовой машине. Затем контроллер удаляет старую машину, и машин снова будет три.', 'Only now does the controller evict the pods from the old machine {o}, as kubectl drain does: its pod terminates, and the ReplicaSet creates a new one on a ready machine. Then the controller deletes the old machine, and there will be three machines again.'), { o: old }), old,
        set(old, { st: 'deleting' }));
    }
  }
  push('done', bi('Все три машины из образа v1.37, старый MachineSet пуст. Ни на один узел никто не заходил, и все узлы одинаковые.', 'All three machines run the v1.37 image, and the old MachineSet is empty. Nobody logged in to any node, and every node is alike.'), 'md', st.machines);
  // The default story goes on: one of the new machines breaks and is replaced as well.
  if (phase >= 3) heal(NEW[1], HEAL_NEW, '1.37');
  return frames;
}

const knobs: Knob[] = [
  { id: 'strategy', label: bi('Как MachineDeployment заменяет машины', 'How the MachineDeployment replaces machines'), kind: 'choice', default: 'surge', options: [
    { id: 'surge', label: bi('maxSurge 1, maxUnavailable 0: сначала новая', 'maxSurge 1, maxUnavailable 0: new one first') },
    { id: 'unavail', label: bi('maxSurge 0, maxUnavailable 1: сначала удалить старую', 'maxSurge 0, maxUnavailable 1: delete an old one first') },
  ] },
  // The whole story plays by default: the image change rolls the machines, then a broken node is replaced.
  { id: 'phase', label: bi('Ход событий', 'The course of events'), kind: 'range', default: 3, hidden: true },
];
const actions: Act[] = [
  // Shortcuts to the key moments; Play and the step buttons walk through all of them.
  { id: 'upgrade', label: bi('Обновить до v1.37: control plane, затем образ рабочих машин', 'Upgrade to v1.37: the control plane, then the worker image'), apply: (p) => p, goto: 'kcp' },
  { id: 'breaknode', label: bi('Сломать диск на одном узле', 'Break the disk on one node'), apply: (p) => p, goto: 'sick' },
];

const machineCard = (name: string) => ({
  title: name,
  what: bi('Машина Cluster API: описание одной виртуальной машины и узла на ней. Её не правят на месте, а заменяют целиком.', 'A Cluster API machine: the description of one virtual machine and the node on it. It is never changed in place, only replaced whole.'),
  who: bi('MachineSet по шаблону из MachineDeployment.', 'A MachineSet, from the MachineDeployment template.'),
  see: 'kubectl get machines -o wide',
});
const snowCard = (i: number) => ({
  title: ['node-a', 'node-b', 'node-c'][i],
  what: [
    bi('Узел, на котором kubelet обновили вручную через apt. Остальные пакеты остались старыми.', 'A node whose kubelet was upgraded by hand with apt. The other packages stayed old.'),
    bi('Узел, на котором однажды поменяли параметр ядра командой sysctl и не записали это нигде.', 'A node where someone once changed a kernel parameter with sysctl and wrote it down nowhere.'),
    bi('Узел, который не трогали два года. Он работает, но собрать такой же заново никто не сможет.', 'A node nobody has touched for two years. It works, but nobody could build another one like it.'),
  ][i],
  who: bi('Администратор по SSH.', 'An administrator over SSH.'),
  see: 'ssh node-a -- dpkg -l kubelet',
});

export const replaceScene: Scene<RState> = {
  id: 'deep.x.m09-replace',
  title: bi('Замена вместо ремонта', 'Replace instead of repair'),
  summary: bi(
    'Слева узлы, которые чинили вручную, справа MachineDeployment из Cluster API с тремя рабочими машинами, а под ним KubeadmControlPlane с управляющими машинами, которые при обновлении заменяют первыми. Схема показывает, в каком порядке контроллеры создают новые машины и удаляют старые и кто заменяет сломанный узел.',
    'On the left are nodes repaired by hand; on the right, a Cluster API MachineDeployment with three worker machines, and under it the KubeadmControlPlane with the control-plane machines, which an upgrade replaces first. The model shows the order in which the controllers create new machines and delete old ones, and who replaces a broken node.'),
  legend: [
    { cls: 'sw-ok', text: bi('машина работает, узел Ready', 'the machine runs, the node is Ready') },
    { cls: 'sw-env', text: bi('машина создаётся или удаляется', 'the machine is being created or deleted') },
    { cls: 'sw-err', text: bi('узел не готов или не загрузился', 'the node is not ready or did not boot') },
  ],
  knobs,
  actions,
  breaks: [{ id: 'badimage', label: bi('Новый образ не загружается', 'The new image does not boot') }],
  asks: [{
    id: 'replace-peak',
    prompt: bi('В MachineDeployment три машины, maxSurge 1 и maxUnavailable 0. Сколько машин будет в самый загруженный момент замены образа?', 'The MachineDeployment has three machines, maxSurge 1 and maxUnavailable 0. How many machines are there at the busiest moment of the image change?'),
    options: [
      { id: '3', text: bi('Три', 'Three') },
      { id: '4', text: bi('Четыре', 'Four') },
      { id: '6', text: bi('Шесть', 'Six') },
    ],
    trigger: (c, p) => c.kind === 'frame' && c.id === 'new0' && p.strategy !== 'unavail',
    resolve: (f) => String(peak(f)),
    why: bi('maxSurge 1 разрешает одну лишнюю машину, а maxUnavailable 0 запрещает удалять старую, пока новая не готова. Поэтому машин становится четыре, и так три раза подряд.', 'maxSurge 1 allows one extra machine, and maxUnavailable 0 forbids deleting an old one until the new one is ready. So there are four machines, three times in a row.'),
  }],
  cards: {
    md: { title: 'MachineDeployment workers', what: bi('Описание группы рабочих узлов, где сказано, сколько машин, из какого образа и как их заменять. Как Deployment для подов, только для машин.', 'The description of a group of worker nodes: how many machines, from which image and how to replace them. Like a Deployment for pods, only for machines.'), who: bi('Администратор в Git или командой kubectl apply в управляющем кластере.', 'The administrator, in Git or with kubectl apply in the management cluster.'), see: 'kubectl get machinedeployments' },
    kcp: { title: 'KubeadmControlPlane', what: bi('Объект описывает, сколько в кластере управляющих машин, какой они версии Kubernetes и из какого образа. Его контроллер заменяет их по одной, как MachineDeployment заменяет рабочие машины, и при этом переносит участников кластера etcd на новые машины.', 'The description of the cluster’s control-plane machines: how many, which Kubernetes version and which image. Its controller replaces them one at a time, as a MachineDeployment replaces worker machines, and moves the etcd members onto the new machines on the way.'), who: bi('Администратор в управляющем кластере; работает контроллер control plane из Cluster API.', 'The administrator, in the management cluster; the control-plane controller of Cluster API enforces it.'), see: 'kubectl get kubeadmcontrolplane' },
    ...Object.fromEntries([...CP_OLD, ...CP_NEW].map((n) => [n, { title: n, what: bi('На управляющей машине работают API-сервер, controller-manager, scheduler и участник кластера etcd.', 'A control-plane machine: it runs the API server, the controller-manager, the scheduler and an etcd member.'), who: bi('KubeadmControlPlane.', 'The KubeadmControlPlane.'), see: 'kubectl get machines -l cluster.x-k8s.io/control-plane' }])),
    mhc: { title: 'MachineHealthCheck', what: bi('Правило: если узел машины не Ready дольше пяти минут, машину удалить, и MachineSet создаст новую.', 'A rule: if a machine’s node is not Ready for more than five minutes, delete the machine, and the MachineSet creates a new one.'), who: bi('Администратор; работает контроллер Cluster API.', 'The administrator; the Cluster API controller enforces it.'), see: 'kubectl get machinehealthchecks' },
    snow: { title: bi('Узлы-снежинки', 'Snowflake nodes'), what: bi('Узлы, которые годами меняли вручную. Каждый уникален, как снежинка, и повторить его нельзя.', 'Nodes changed by hand for years. Each is unique, like a snowflake, and cannot be reproduced.'), who: bi('Администраторы по SSH.', 'Administrators over SSH.'), see: 'kubectl get nodes -o wide' },
    'snow-0': snowCard(0), 'snow-1': snowCard(1), 'snow-2': snowCard(2),
    ...Object.fromEntries([...OLD, ...NEW, HEAL_OLD, HEAL_NEW].map((n) => [n, machineCard(n)])),
  },
  size: (narrow) => (narrow ? { w: 390, h: 700 } : { w: 800, h: 450 }),
  run,
  // The living model: on the left, hand-repaired nodes with a wrench each; on
  // the right, the machines of the MachineDeployment as racks. A new machine
  // rises from the floor, the web replica on an old machine detaches and
  // settles on a ready one, the old machine sinks while it is drained and
  // falls out of the frame when it is deleted.
  objects(f, v) {
    const st = f.state;
    const N = v.narrow;
    const out: Thing[] = [];
    // The hand-repaired nodes are the contrast of the first two steps; once the rollout starts they leave the drawing.
    const snowy = f.id === 'start' || f.id === 'idea';
    const S = N ? { x: 6, y: 8, w: 378, h: 150 } : { x: 16, y: 16, w: 230, h: 388 };
    if (snowy) out.push({ key: 'snow', kind: 'box', ...S, label: t(bi('Чинят вручную', 'Repaired by hand')), props: { fam: 'neutral' }, card: 'snow' });
    const snows = [['node-a', 'kubelet 1.37.1', 'kernel 6.8'], ['node-b', 'kubelet 1.36.2', 'sysctl ip_forward'], ['node-c', 'kubelet 1.35.4', 'kernel 6.1']];
    if (snowy) snows.forEach(([n, a, b], i) => {
      const x = N ? S.x + 8 + i * 122 : S.x + 10, y = N ? S.y + 32 : S.y + 36 + i * 116, w = N ? 116 : S.w - 20;
      out.push({ key: `snow-${i}`, kind: 'box', x, y, w, h: N ? 110 : 104, label: n, sub: `${a}\n${b}\n${t(bi('правки по SSH', 'patched over SSH'))}`, cls: `x9s x9s-${i}`, props: { fam: 'neutral' }, card: `snow-${i}` });
      out.push({ key: `wrench-${i}`, kind: 'wrench', x: x + w - 36, y: y + 6, card: `snow-${i}` });
    });
    // Once the hand-repaired side has left, the MachineDeployment takes the whole drawing.
    const M = N ? (snowy ? { x: 6, y: 170, w: 378, h: 520 } : { x: 6, y: 8, w: 378, h: 520 }) : snowy ? { x: 266, y: 16, w: 518, h: 388 } : { x: 16, y: 16, w: 768, h: 330 };
    // The KubeadmControlPlane under the workers: its machines are replaced before theirs.
    if (!snowy) {
      const K = N ? { x: 6, y: 540, w: 378, h: 124 } : { x: 16, y: 360, w: 768, h: 76 };
      out.push({ key: 'kcp', kind: 'box', ...K, label: 'KubeadmControlPlane · replicas: 3', props: { fam: 'cp' }, card: 'kcp' });
      const slot = (name: string) => (CP_OLD.includes(name) ? CP_OLD.indexOf(name) : 3);
      const order = [...st.cp].sort((a, b) => slot(a.name) - slot(b.name) || CP_NEW.indexOf(a.name) - CP_NEW.indexOf(b.name));
      order.forEach((m, k) => {
        const cw = N ? 176 : 112;
        const x = N ? K.x + 10 + (k % 2) * (cw + 6) : K.x + 250 + k * (cw + 10);
        const y = N ? K.y + 32 + Math.floor(k / 2) * 44 : K.y + 30;
        out.push({ key: m.name, kind: 'chip', x, y, w: cw, h: 36, label: `${m.name}\nv${m.ver}`, state: m.st === 'provisioning' ? 'warn' : undefined, props: { fam: 'cp' }, card: m.name, seq: m.st === 'provisioning' ? 1 : 0 });
      });
    }
    out.push({ key: 'md', kind: 'box', ...M, label: 'MachineDeployment workers · replicas: 3', props: { fam: 'obj' }, card: 'md' });
    // The controller's side (its gear and MachineHealthCheck) comes in on the second step, which tells about it.
    if (f.id !== 'start') out.push({ key: 'mhc', kind: 'box', x: M.x + M.w - (N ? 170 : 170), y: N ? M.y + 24 : M.y + 8, w: N ? 164 : 160, h: N ? 28 : 36, label: 'MachineHealthCheck', props: { fam: 'obj' }, card: 'mhc' });
    if (!N && f.id !== 'start') out.push({ key: 'md-gear', kind: 'gear', x: M.x + M.w - 214, y: M.y + 8, w: 34, h: 34, state: 'run', card: 'md', bg: f.id === 'idea' || f.id === 'done' || f.id === 'healed' ? undefined : { kind: 'spin', period: 10, note: bi('Шестерня контроллера MachineDeployment крутится, пока контроллер сверяет машины с описанием.', 'The gear of the MachineDeployment controller turns while it compares the machines with their description.') } });
    // A replacement takes the place of the machine it replaces; the machines are laid out left to right without gaps.
    const slotOf = (name: string) => (OLD.includes(name) ? OLD.indexOf(name) : NEW.includes(name) ? [3, 0, 1][NEW.indexOf(name)] : name === HEAL_NEW ? 0 : name === HEAL_OLD ? 1 : 3);
    const ranked = [...st.machines].sort((a, b) => slotOf(a.name) - slotOf(b.name));
    const rankOf = (name: string) => ranked.findIndex((m) => m.name === name);
    const mw = N ? 176 : 118, mh = N ? 170 : 176;
    const pad = N ? 10 : Math.max(10, (M.w - 4 * (mw + 8)) / 2);
    const where = (slot: number): [number, number] => (N ? [M.x + 10 + (slot % 2) * (mw + 6), M.y + 56 + Math.floor(slot / 2) * (mh + 14)] : [M.x + pad + slot * (mw + 8), M.y + 60]);
    const status: Record<MSt, Bi> = { running: bi('✓ Ready', '✓ Ready'), provisioning: bi('! создаётся', '! provisioning'), deleting: bi('удаляется', 'deleting'), failed: bi('⨯ не загрузилась', '⨯ did not boot'), unhealthy: bi('⨯ NotReady', '⨯ NotReady') };
    const rackState: Record<MSt, string> = { running: 'ok', provisioning: 'starting', deleting: 'leaving', failed: 'down', unhealthy: 'down' };
    for (const m of st.machines) {
      const [x, y] = where(rankOf(m.name));
      // A machine whose node has just become Ready gets the stamp.
      const justReady = m.st === 'running' && ((f.id.startsWith('ready') && f.focus === m.name) || (f.id === 'healed' && (m.name === HEAL_NEW || m.name === HEAL_OLD)));
      // The stamp lands on the top edge of the rack, clear of its name, status and image.
      if (justReady) out.push({ key: `ready-${m.name}`, kind: 'stamp', x: x + mw - (N ? 92 : 84), y: y + mh - 32, w: N ? 86 : 78, h: 24, label: 'Ready', state: 'ok', card: m.name, seq: 1 });
      // A deleting machine sinks a little; a replacement rises only after the machine it replaces has gone.
      const heal = (m.name === HEAL_NEW || m.name === HEAL_OLD) && m.st === 'provisioning';
      out.push({ key: m.name, kind: 'rack', x, y: y + (m.st === 'deleting' ? (N ? 8 : 22) : 0), w: mw, h: mh, label: m.name.replace('md-', ''), sub: t(status[m.st]), state: rackState[m.st], props: { slots: 2, slotTop: 70, slotGap: 46, note: `kuberoot v${m.ver}` }, card: m.name, seq: heal ? 3 : m.st === 'provisioning' ? 0 : 1 });
    }
    // The three web pods. A pod never moves: when its machine is drained or broken, the ReplicaSet of the
    // application creates a new pod with a new name on a ready machine, and the old one goes with its machine.
    const podName = (r: number, host: string) => `web-${(host.slice(-5) + 'kq7zx').split('').map((c, i) => 'abcdfghjklmnpqrstvwxz2456789'[(c.charCodeAt(0) * (i + 3) + r * 7) % 28]).slice(0, 5).join('')}`;
    const used = new Map<string, number>();
    const place = (host: string) => { const k = used.get(host) ?? 0; used.set(host, k + 1); return k; };
    for (const g of st.ghosts) {
      const name = podName(g.r, g.host);
      out.push({ key: `pod-${name}`, kind: 'pod', at: `${g.host}/slot-${place(g.host)}`, w: mw - 16, h: 38, label: name, sub: 'Terminating', state: 'ghost', card: 'md', seq: 1 });
    }
    st.hosts.forEach((hname, r) => {
      const m = st.machines.find((x) => x.name === hname);
      if (!m || m.st === 'deleting') return;
      const name = podName(r, hname);
      // A pod on a NotReady machine stays where it is, not ready; it goes only with its machine.
      const sick = m.st === 'unhealthy';
      out.push({ key: `pod-${name}`, kind: 'pod', at: `${hname}/slot-${place(hname)}`, w: mw - 16, h: 38, label: name, sub: t(sick ? bi('не готов', 'not ready') : bi('готов', 'ready')), state: sick ? 'notready' : 'ready', card: 'md', seq: 2 });
    });
    // The image tag of the MachineDeployment and its two MachineSets: the old one empties and goes, the new one fills.
    out.push({ key: `image-${st.image}`, kind: 'chip', x: M.x + 12, y: M.y + 28, w: 150, h: 20, label: `image: kuberoot v${st.image}`, props: { fam: 'obj' }, card: 'md' });
    const oldN = st.machines.filter((m) => m.name.startsWith('md-7f9c4')).length, newN = st.machines.filter((m) => m.name.startsWith('md-5b8d2')).length;
    const cw = N ? 116 : 150;
    const healing = ['sick', 'mhc', 'refill', 'healed'].includes(f.id);
    if (oldN || (f.id !== 'done' && !healing)) out.push({ key: 'ms-old', kind: 'counter', x: M.x + 12 + cw, y: M.y + M.h - 48, w: cw - 8, h: 40, label: 'MachineSet 7f9c4', props: { n: oldN }, card: 'md' });
    if (st.image === '1.37') out.push({ key: 'ms-new', kind: 'counter', x: M.x + 12 + cw * 2, y: M.y + M.h - 48, w: cw - 8, h: 40, label: 'MachineSet 5b8d2', props: { n: newN }, card: 'md' });
    out.push({ key: 'count', kind: 'counter', x: M.x + 12, y: M.y + M.h - 48, w: 140, h: 40, label: t(bi('машин', 'machines')), props: { n: st.machines.length }, card: 'md' });
    return out;
  },
  below(f) {
    return h('div.dx-below', {}, h('h5', {}, t(bi('Что покажет kubectl get machines', 'What kubectl get machines shows'))),
      h('pre.dx-term', {}, `$ kubectl get machines\nNAME             PHASE          VERSION\n${f.state.cp.map((m) => `${m.name.padEnd(17)}${(m.st === 'provisioning' ? 'Provisioning' : 'Running').padEnd(15)}v${m.ver}.0`).join('\n')}\n${f.state.machines.map((m) => `${m.name.padEnd(17)}${({ running: 'Running', provisioning: 'Provisioning', deleting: 'Deleting', failed: 'Provisioned', unhealthy: 'Running' } as Record<MSt, string>)[m.st].padEnd(15)}v${m.ver}.0`).join('\n')}`));
  },
};
