// deep.cgroup-tree — the /sys/fs/cgroup tree of a Kubernetes node. Controller
// chips (cpu, memory, pids) travel down the tree through cgroup.subtree_control;
// the pod's QoS class decides which slice it hangs under; the pod spec knobs
// (requests and limits) are written live into the real files of the container
// scope: cpu.weight, cpu.max, memory.max. Processes sit only in the leaves.

import { h } from '../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../core/i18n';
import { ENT } from './entities';
import { el, rect, text, line, type Frame, type Params, type Scene } from './kit';

export type Qos = 'Guaranteed' | 'Burstable' | 'BestEffort';

export interface Spec { cpuReq: number; cpuLim: number; memReq: number; memLim: number }

export function qosOf(s: Spec): Qos {
  if (!s.cpuReq && !s.cpuLim && !s.memReq && !s.memLim) return 'BestEffort';
  // A limit without a request makes the request equal to the limit.
  const cr = s.cpuReq || s.cpuLim, mr = s.memReq || s.memLim;
  if (s.cpuLim && s.memLim && cr === s.cpuLim && mr === s.memLim) return 'Guaranteed';
  return 'Burstable';
}

const sharesOf = (milli: number) => (milli ? Math.max(2, Math.floor((milli * 1024) / 1000)) : 2);

/**
 * cpu.weight of a CPU request on cgroup v2, as runc 1.4, crun 1.23 and newer
 * write it: shares = milli·1024/1000 (at least 2), l = log2(shares),
 * weight = ceil(10^((l² + 125·l) / 612 − 7/34)). 1000m gives 100, the default.
 */
export function cpuWeight(milli: number): number {
  const shares = sharesOf(milli);
  if (shares >= 262144) return 10000;
  const l = Math.log2(shares);
  return Math.min(10000, Math.ceil(10 ** ((l * l + 125 * l) / 612 - 7 / 34) - 1e-9));
}

/** The older linear conversion (runc before 1.4, crun before 1.23): 1 + (shares − 2)·9999 / 262142. */
export function cpuWeightOld(milli: number): number {
  return 1 + Math.floor(((sharesOf(milli) - 2) * 9999) / 262142);
}

export function containerFiles(s: Spec): Record<string, string> {
  const cr = s.cpuReq || s.cpuLim;
  return {
    'cpu.weight': String(cpuWeight(cr)),
    'cpu.max': s.cpuLim ? `${s.cpuLim * 100} 100000` : 'max 100000',
    'memory.max': s.memLim ? String(s.memLim * 1048576) : 'max',
  };
}

export function sliceOf(q: Qos): string {
  return q === 'Guaranteed' ? 'kubepods.slice' : q === 'Burstable' ? 'kubepods-burstable.slice' : 'kubepods-besteffort.slice';
}

interface S { stage: number; noMem: boolean }

const POD = 'kubepods-burstable-pod7c1e.slice';

function spec(p: Params): Spec {
  return { cpuReq: Number(p.cpuReq), cpuLim: Number(p.cpuLim), memReq: Number(p.memReq), memLim: Number(p.memLim) };
}

function run(p: Params, broken: Set<string>): Frame<S>[] {
  const sp = spec(p);
  const q = qosOf(sp);
  const files = containerFiles(sp);
  const noMem = broken.has('nomem');
  const f: Frame<S>[] = [];
  const push = (id: string, stage: number, caption: Bi, focus: string, stop?: Frame<S>['stop']) => f.push({ id, caption, focus, state: { stage, noMem }, stop });
  push('root', 0, bi(
    'Дерево контрольных групп узла смонтировано в /sys/fs/cgroup. В корне файл cgroup.controllers перечисляет все контроллеры ядра: cpuset, cpu, io, memory, pids и другие.',
    'The node’s cgroup tree is mounted at /sys/fs/cgroup. In the root, the cgroup.controllers file lists all controllers of the kernel: cpuset, cpu, io, memory, pids and others.'), 'root');
  push('subtree', 1, bi(
    'Корень записывает +cpu +memory +pids в свой cgroup.subtree_control, и фишки контроллеров спускаются в kubepods.slice. Только после этого у дочерней группы появляются файлы cpu.*, memory.* и pids.*.',
    'The root writes +cpu +memory +pids into its cgroup.subtree_control, and the controller chips go down into kubepods.slice. Only then does the child group get the cpu.*, memory.* and pids.* files.'), 'kubepods');
  push('qos', 2, fmt(bi(
    'По запросам и лимитам под получает класс {q}, и kubelet вешает его группу под {s}. Класс решает и место в дереве, и очередь на выселение при нехватке памяти на узле.',
    'From its requests and limits the pod gets the {q} class, and kubelet hangs its group under {s}. The class decides both its place in the tree and its turn for eviction when the node runs short of memory.'), { q, s: sliceOf(q) }), 'qos');
  push('pod', 3, bi(
    'Kubelet создаёт группу пода, а в ней по группе на каждый контейнер: pause и приложение. Контроллеры спускаются и сюда через subtree_control каждого уровня.',
    'kubelet creates the pod’s group, and inside it one group per container: pause and the application. The controllers come down here too through each level’s subtree_control.'), 'pod');
  if (noMem) {
    push('nomem', 4, bi(
      'У kubepods.slice в subtree_control нет memory, поэтому ниже по дереву файлов memory.* нет вовсе. Лимит памяти записать некуда.',
      'kubepods.slice has no memory in its subtree_control, so further down the tree there are no memory.* files at all. There is nowhere to write the memory limit.'), 'kubepods', {
      tool: `# cat /sys/fs/cgroup/kubepods.slice/cgroup.subtree_control\ncpu pids\n# cat .../cri-containerd-ab12.scope/memory.max\ncat: memory.max: No such file or directory`,
      note: bi('Так выглядит неисправность: контроллер не включён у родителя. Kubelet в таком случае сообщит об ошибке создания контейнера, а включают контроллер записью +memory в subtree_control родителя.', 'This is how the fault looks: the controller is not enabled at the parent. kubelet then reports a container creation error, and the controller is turned on by writing +memory into the parent’s subtree_control.'),
    });
    return f;
  }
  push('weight', 4, fmt(bi(
    'Запрос процессора {r}m kubelet переводит в вес: в cpu.weight контейнера записано {w} (в runc 1.4, crun 1.23 и новее; в более старых версиях {old}). Вес работает, только когда группы соревнуются за процессор.',
    'kubelet turns the CPU request of {r}m into a weight: the container’s cpu.weight says {w} (in runc 1.4, crun 1.23 and newer; {old} in older versions). The weight matters only when groups compete for the CPU.'), { r: sp.cpuReq || sp.cpuLim, w: files['cpu.weight'], old: cpuWeightOld(sp.cpuReq || sp.cpuLim) }), 'f-weight');
  push('max', 5, sp.cpuLim
    ? fmt(bi('Лимит процессора {l}m становится квотой: в cpu.max записано {v}, то есть {ms} мс на каждые 100 мс.', 'The CPU limit of {l}m becomes a quota: cpu.max says {v}, that is {ms} ms in every 100 ms.'), { l: sp.cpuLim, v: files['cpu.max'], ms: sp.cpuLim / 10 })
    : bi('Лимита процессора нет, и в cpu.max записано max: квоты нет, группа ограничена только весом.', 'There is no CPU limit, and cpu.max says max: there is no quota, and only the weight limits the group.'), 'f-max');
  push('mem', 6, sp.memLim
    ? fmt(bi('Лимит памяти {l} МиБ становится memory.max = {v}. Запрос памяти в файлы не попадает: им пользуются только планировщик и выселение.', 'The memory limit of {l} MiB becomes memory.max = {v}. The memory request does not go into the files: only the scheduler and eviction use it.'), { l: sp.memLim, v: files['memory.max'] })
    : bi('Лимита памяти нет, и в memory.max записано max. Запрос памяти в файлы не попадает: им пользуются только планировщик и выселение.', 'There is no memory limit, and memory.max says max. The memory request does not go into the files: only the scheduler and eviction use it.'), 'f-mem');
  push('leaves', 7, bi(
    'Процессы находятся только в листьях: pause в своей группе, приложение в своей. Промежуточные группы, такие как kubepods.slice и группа пода, процессов не содержат, они только учитывают и ограничивают.',
    'Processes live only in the leaves: pause in its group, the application in its own. Intermediate groups such as kubepods.slice and the pod’s group hold no processes; they only count and limit.'), 'app');
  return f;
}

export const cgTreeScene: Scene<S> = {
  id: 'deep.cgroup-tree',
  title: bi('Дерево контрольных групп узла Kubernetes', 'The cgroup tree of a Kubernetes node'),
  summary: bi(
    'Дерево /sys/fs/cgroup сверху вниз: корень, kubepods.slice, слой класса QoS, группа пода и группы контейнеров. Цветные фишки cpu, memory и pids — контроллеры, которые родитель включил для детей в cgroup.subtree_control. Ручки над схемой — запросы и лимиты из описания пода, а в рамке контейнера видны файлы, в которые kubelet их записал.',
    'The /sys/fs/cgroup tree from top to bottom: the root, kubepods.slice, the QoS class layer, the pod’s group and the container groups. The coloured cpu, memory and pids chips are the controllers a parent enabled for its children in cgroup.subtree_control. The knobs above are the requests and limits from the pod spec, and the container’s frame shows the files kubelet wrote them into.'),
  legend: [
    { cls: 'sw-ok', text: bi('контроллер, включённый для этой группы', 'a controller enabled for this group') },
    { cls: 'sw-ns', text: bi('лист дерева, в нём находятся процессы', 'a leaf of the tree, where processes live') },
  ],
  knobs: [
    { id: 'cpuReq', label: bi('requests.cpu', 'requests.cpu'), kind: 'range', min: 0, max: 2000, step: 100, default: 500, unit: bi('m', 'm'), group: bi('Описание контейнера в поде', 'The container in the pod spec') },
    { id: 'cpuLim', label: bi('limits.cpu (0 — без лимита)', 'limits.cpu (0 means no limit)'), kind: 'range', min: 0, max: 2000, step: 100, default: 1000, unit: bi('m', 'm'), group: bi('Описание контейнера в поде', 'The container in the pod spec') },
    { id: 'memReq', label: bi('requests.memory', 'requests.memory'), kind: 'range', min: 0, max: 1024, step: 64, default: 128, unit: bi('МиБ', 'MiB'), group: bi('Описание контейнера в поде', 'The container in the pod spec') },
    { id: 'memLim', label: bi('limits.memory (0 — без лимита)', 'limits.memory (0 means no limit)'), kind: 'range', min: 0, max: 1024, step: 64, default: 256, unit: bi('МиБ', 'MiB'), group: bi('Описание контейнера в поде', 'The container in the pod spec') },
  ],
  breaks: [{ id: 'nomem', label: bi('Контроллер memory не включён в subtree_control у kubepods.slice', 'The memory controller is not enabled in subtree_control of kubepods.slice') }],
  asks: [{
    id: 'guaranteed',
    prompt: bi('Запросы равны лимитам: 1000m процессора и 256 МиБ памяти. Под какой группой окажется под?', 'Requests equal limits: 1000m of CPU and 256 MiB of memory. Under which group will the pod end up?'),
    options: [
      { id: 'kubepods.slice', text: bi('Прямо под kubepods.slice, класс Guaranteed', 'Right under kubepods.slice, class Guaranteed') },
      { id: 'kubepods-burstable.slice', text: bi('Под kubepods-burstable.slice', 'Under kubepods-burstable.slice') },
      { id: 'kubepods-besteffort.slice', text: bi('Под kubepods-besteffort.slice', 'Under kubepods-besteffort.slice') },
    ],
    trigger: (c, p) => c.kind === 'param' && ((c.id === 'cpuReq' && c.value === 1000 && Number(p.memReq) === 256 && Number(p.cpuLim) === 1000 && Number(p.memLim) === 256) || (c.id === 'memReq' && c.value === 256 && Number(p.cpuReq) === 1000 && Number(p.cpuLim) === 1000 && Number(p.memLim) === 256)),
    resolve: (_f, p) => sliceOf(qosOf(spec(p))),
    why: bi('Когда у каждого контейнера запросы равны лимитам, класс Guaranteed, и группа пода висит прямо под kubepods.slice, без промежуточного слоя.', 'When every container’s requests equal its limits, the class is Guaranteed, and the pod’s group hangs right under kubepods.slice, with no layer in between.'),
  }],
  cards: {
    root: { title: '/sys/fs/cgroup', what: ENT.cgroup, who: bi('Ядро и systemd при загрузке.', 'The kernel and systemd at boot.'), see: 'cat /sys/fs/cgroup/cgroup.controllers' },
    kubepods: { title: 'kubepods.slice', what: ENT.controller, who: bi('Kubelet при старте.', 'kubelet when it starts.'), see: 'cat /sys/fs/cgroup/kubepods.slice/cgroup.subtree_control' },
    qos: { title: bi('Слой класса QoS', 'The QoS class layer'), what: ENT.qosClass, who: bi('Kubelet.', 'kubelet.'), see: 'kubectl get pod web -o jsonpath={.status.qosClass}' },
    pod: { title: bi('Группа пода', 'The pod’s group'), what: ENT.noInternal, who: bi('Kubelet при создании пода.', 'kubelet when it creates the pod.'), see: `ls /sys/fs/cgroup/kubepods.slice/kubepods-burstable.slice/${POD}` },
    pause: { title: 'pause', what: ENT.pause, who: bi('Контейнерная среда первым контейнером пода.', 'The container runtime, as the pod’s first container.'), see: 'crictl pods' },
    app: { title: bi('Группа контейнера приложения', 'The application container’s group'), what: ENT.qos, who: bi('Kubelet через containerd и runc.', 'kubelet through containerd and runc.'), see: 'cat /proc/<pid>/cgroup' },
    'f-weight': { title: 'cpu.weight', what: ENT.cpuWeight, who: bi('Kubelet по requests.cpu.', 'kubelet, from requests.cpu.'), see: 'cat .../cpu.weight' },
    'f-max': { title: 'cpu.max', what: ENT.cpuMax, who: bi('Kubelet по limits.cpu.', 'kubelet, from limits.cpu.'), see: 'cat .../cpu.max' },
    'f-mem': { title: 'memory.max', what: ENT.memMax, who: bi('Kubelet по limits.memory.', 'kubelet, from limits.memory.'), see: 'cat .../memory.max' },
    sys: { title: 'system.slice', what: bi('Группа служб systemd узла: kubelet, containerd, sshd. Она соседствует с kubepods.slice.', 'The group of the node’s systemd services: kubelet, containerd, sshd. It sits next to kubepods.slice.'), who: bi('systemd.', 'systemd.'), see: 'systemd-cgls' },
  },
  size: (n) => (n ? { w: 380, h: 580 } : { w: 860, h: 480 }),
  run,
  draw(g, f, v) {
    const n = v.narrow;
    const st = f.state;
    const sp = spec(v.p);
    const q = qosOf(sp);
    const files = containerFiles(sp);
    const ctl = (x: number, y: number, list: string[]) => list.filter((c) => !(c === 'memory' && st.noMem)).forEach((c, i) => g.append(el('kubepods', cgTreeScene, 'dx-fade', rect(x + i * 56, y, 52, 16, 'box-ok', 8), text(x + i * 56 + 26, y + 12, c, 'dx-mono dx-small', 0, 'middle'))));
    const node = (id: string, x: number, y: number, w: number, title: string, sub: string, cls = 'box', pale = false) => {
      g.append(el(id, cgTreeScene, pale ? 'pale' : '', rect(x, y, w, 44, cls, 6), text(x + 8, y + 18, title, 'dx-mono dx-small'), text(x + 8, y + 34, sub, 'dx-small dx-muted')));
    };
    const X = n ? 10 : 20;
    const step = n ? 16 : 40;
    const rows = n ? [20, 100, 180, 260, 360] : [20, 100, 180, 260, 350];
    const w = n ? 360 : 380;
    node('root', X, rows[0], w, '/sys/fs/cgroup', 'cgroup.controllers: cpuset cpu io memory pids …');
    if (!n) node('sys', X + w + 30, rows[1], 220, 'system.slice', t(bi('службы узла', 'node services')), 'box', st.stage < 1);
    g.append(line([X + 20, rows[0] + 44], [X + 20, rows[4] + 22], 'wire-thin'));
    if (st.stage >= 1) {
      node('kubepods', X + step, rows[1], w - step, 'kubepods.slice', 'subtree_control: ' + (st.noMem ? 'cpu pids' : 'cpu memory pids'));
      ctl(X + step + (n ? 170 : 150), rows[1] - 10, ['cpu', 'memory', 'pids']);
    }
    if (st.stage >= 2 && q !== 'Guaranteed') { node('qos', X + 2 * step, rows[2], w - 2 * step, sliceOf(q), `QoS: ${q}`); ctl(X + 2 * step + (n ? 150 : 110), rows[2] - 10, ['cpu', 'memory', 'pids']); }
    if (st.stage >= 2 && q === 'Guaranteed') g.append(el('qos', cgTreeScene, '', text(X + 2 * step, rows[2] + 24, t(bi('класс Guaranteed: группа пода прямо под kubepods.slice', 'class Guaranteed: the pod group sits right under kubepods.slice')), 'dx-small')));
    if (st.stage >= 3) {
      node('pod', X + 3 * step, rows[3], w - 3 * step, POD.replace('burstable', q === 'Burstable' ? 'burstable' : q === 'BestEffort' ? 'besteffort' : '').replace('kubepods--', 'kubepods-'), t(bi('группа пода, без процессов', 'pod group, no processes')));
      ctl(X + 3 * step + (n ? 130 : 70), rows[3] - 10, ['cpu', 'memory', 'pids']);
      const lx = n ? X : X + 4 * step;
      const lw = n ? 360 : 330;
      node('pause', lx, rows[4], n ? 200 : 170, 'cri-containerd-9f.scope', 'pause', 'box-ns');
      const ax = n ? X : lx + 185, ay = n ? rows[4] + 80 : rows[4];
      g.append(el('app', cgTreeScene, '', rect(ax, ay, n ? 360 : 420, 110, 'box-ns', 6), text(ax + 8, ay + 18, 'cri-containerd-ab12.scope  (app)', 'dx-mono dx-small')));
      void lw;
      const fileRow = (id: string, i: number, name: string, val: string, on: boolean) => g.append(el(id, cgTreeScene, on ? '' : 'pale',
        rect(ax + 8, ay + 28 + i * 26, n ? 344 : 404, 22, on ? 'chip-hit' : 'chip', 4), text(ax + 16, ay + 43 + i * 26, name, 'dx-mono dx-small'), text(ax + (n ? 344 : 404), ay + 43 + i * 26, val, 'dx-mono dx-small', 0, 'end')));
      if (!st.noMem) {
        fileRow('f-weight', 0, 'cpu.weight', st.stage >= 4 ? files['cpu.weight'] : '100', st.stage === 4);
        fileRow('f-max', 1, 'cpu.max', st.stage >= 5 ? files['cpu.max'] : 'max 100000', st.stage === 5);
        fileRow('f-mem', 2, 'memory.max', st.stage >= 6 ? files['memory.max'] : 'max', st.stage === 6);
      } else {
        fileRow('f-weight', 0, 'cpu.weight', '100', false);
        fileRow('f-max', 1, 'cpu.max', 'max 100000', false);
        fileRow('f-mem', 2, 'memory.max', t(bi('файла нет', 'no such file')), true);
      }
      if (st.stage >= 7) {
        g.append(text(lx + 10, rows[4] + 62, 'PID /pause', 'dx-mono dx-small dx-okt'));
        g.append(text(ax + (n ? 352 : 412), ay + 18, 'PID nginx', 'dx-mono dx-small dx-okt', 0, 'end'));
      }
    }
  },
  below(_f, p) {
    const sp = spec(p);
    const yaml = [
      'resources:',
      '  requests:',
      `    cpu: ${sp.cpuReq ? sp.cpuReq + 'm' : '—'}`,
      `    memory: ${sp.memReq ? sp.memReq + 'Mi' : '—'}`,
      '  limits:',
      `    cpu: ${sp.cpuLim ? sp.cpuLim + 'm' : '—'}`,
      `    memory: ${sp.memLim ? sp.memLim + 'Mi' : '—'}`,
      `# qosClass: ${qosOf(sp)}`,
    ].join('\n');
    return h('div.dx-below', {}, h('h5', {}, t(bi('Описание контейнера', 'The container spec'))), h('pre.dx-term', {}, yaml));
  },
  delta(_a, _n, c, _p0, p1) {
    if (c.kind !== 'param') return null;
    const sp = spec(p1);
    const fl = containerFiles(sp);
    return {
      ru: `Теперь класс пода ${qosOf(sp)}, cpu.weight = ${fl['cpu.weight']}, cpu.max = ${fl['cpu.max']}, memory.max = ${fl['memory.max']}.`,
      en: `Now the pod’s class is ${qosOf(sp)}, cpu.weight = ${fl['cpu.weight']}, cpu.max = ${fl['cpu.max']}, memory.max = ${fl['memory.max']}.`,
    };
  },
};
