// deep.d.cgroup-tree — the cgroup v2 tree of a Kubernetes node as nested
// frames: the root, system.slice with containerd and kubelet, user.slice, and
// kubepods.slice with one pod of each QoS class (a Guaranteed pod sits right
// under kubepods.slice). On the right: the controllers of kubepods.slice
// (cgroup.controllers vs cgroup.subtree_control), the files of a container's
// group, the no-internal-processes rule and /proc/<pid>/cgroup of the app.

import type { DiagramSpec, Item } from './engine/types';
import { text } from './cgroup-tree.text';

const SC = 42; // height of a scope box (label + sub)

const items: Item[] = [
  { id: 'root', kind: 'group', x: 4, y: 8, w: 640, h: 664, tone: 'cgroup' },
  { id: 'init', x: 24, y: 48, w: 190, h: 36, mono: true, tone: 'cgroup' },
  { id: 'user', x: 226, y: 48, w: 190, h: 36, mono: true, tone: 'cgroup' },

  { id: 'system', kind: 'group', x: 24, y: 98, w: 600, h: 86, tone: 'cgroup' },
  { id: 'containerd', x: 40, y: 132, w: 270, h: 40, mono: true, tone: 'process' },
  { id: 'kubelet', x: 324, y: 132, w: 284, h: 40, mono: true, tone: 'process' },

  { id: 'kubepods', kind: 'group', x: 24, y: 198, w: 600, h: 462, tone: 'k8s' },

  { id: 'podG', kind: 'group', x: 40, y: 232, w: 568, h: 92, tone: 'k8s' },
  { id: 'scG', x: 56, y: 268, w: 268, h: SC, mono: true, tone: 'process' },
  { id: 'scGp', x: 334, y: 268, w: 260, h: SC, mono: true, tone: 'process' },

  { id: 'burst', kind: 'group', x: 40, y: 334, w: 568, h: 154, tone: 'k8s' },
  { id: 'podB', kind: 'group', x: 56, y: 368, w: 538, h: 110, tone: 'k8s' },
  { id: 'scB', x: 72, y: 404, w: 254, h: SC, mono: true, tone: 'process' },
  { id: 'scBp', x: 336, y: 404, w: 248, h: SC, mono: true, tone: 'process' },

  { id: 'best', kind: 'group', x: 40, y: 498, w: 568, h: 152, tone: 'k8s' },
  { id: 'podE', kind: 'group', x: 56, y: 532, w: 538, h: 108, tone: 'k8s' },
  { id: 'scE', x: 72, y: 568, w: 254, h: SC, mono: true, tone: 'process' },
  { id: 'scEp', x: 336, y: 568, w: 248, h: SC, mono: true, tone: 'process' },

  // right: controllers of kubepods.slice
  { id: 'ctrlG', kind: 'group', x: 664, y: 8, w: 530, h: 158, tone: 'kernel' },
  { id: 'controllers', x: 680, y: 44, w: 498, h: 50, mono: true, tone: 'kernel' },
  { id: 'subtree', x: 680, y: 104, w: 498, h: 50, mono: true, tone: 'kernel' },

  // right: files of a container's group
  { id: 'filesG', kind: 'group', x: 664, y: 196, w: 530, h: 244, tone: 'cgroup' },

  // right: the rule and the path of a process
  { id: 'rule', x: 664, y: 452, w: 530, h: 84, tone: 'warn' },
  { id: 'procCg', x: 664, y: 556, w: 530, h: 108, mono: true, tone: 'user' },

  { id: 'eFiles', kind: 'edge', from: 'scBp', to: 'filesG', fromAt: [584, 418], via: [[646, 418], [646, 300]], toAt: [664, 300], labelAt: [646, 352] },
  { id: 'eProc', kind: 'edge', from: 'procCg', to: 'scBp', fromAt: [664, 600], via: [[634, 600], [634, 436]], toAt: [584, 436], labelAt: [634, 541] },
  { id: 'eCtrl', kind: 'edge', from: 'kubepods', to: 'ctrlG', fromAt: [624, 210], via: [[652, 210], [652, 120]], toAt: [664, 120], labelAt: [652, 182] },
];

const FILES = [
  'cgroup.procs', 'cgroup.controllers', 'cgroup.events',
  'memory.current', 'memory.max', 'memory.high',
  'memory.events', 'memory.pressure', 'cpu.weight',
  'cpu.max', 'cpu.stat', 'cpu.pressure',
  'pids.max', 'pids.current', 'pids.events',
  'io.max', 'io.stat', 'io.pressure',
];
FILES.forEach((f, i) => {
  const col = i % 3;
  const row = Math.floor(i / 3);
  items.push({ id: `f.${f}`, kind: 'chip', x: 680 + col * 170, y: 230 + row * 34, w: 160, h: 28, mono: true, tone: f.startsWith('cgroup') ? 'kernel' : 'cgroup' });
});

export const spec: DiagramSpec = {
  id: 'deep.d.cgroup-tree',
  title: { ru: 'Дерево контрольных групп на узле Kubernetes', en: 'The control group tree on a Kubernetes node' },
  summary: {
    ru: 'Слева дерево cgroup v2 в каталоге /sys/fs/cgroup: рамка внутри рамки означает дочернюю группу, и лимит рамки действует на всё, что внутри. Поды kubelet раскладывает по классам QoS, процессы живут только в листьях. Справа контроллеры группы kubepods.slice, файлы группы контейнера и путь его процесса.',
    en: 'On the left, the cgroup v2 tree under /sys/fs/cgroup: a frame inside a frame is a child group, and a frame’s limit applies to everything inside it. kubelet places pods by QoS class; processes live only in the leaves. On the right: the controllers of kubepods.slice, the files of a container’s group and the path of its process.',
  },
  width: 1200,
  height: 680,
  items,
  text,
};
