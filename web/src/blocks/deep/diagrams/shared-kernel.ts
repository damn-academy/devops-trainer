// deep.d.shared-kernel — what namespaces do not separate: one kernel under
// every container, with its system calls, parameters, modules, clock, devices
// and keys. A layer compares a VM, gVisor and Kata Containers.

import type { DiagramSpec, Item } from './engine/types';
import { text } from './shared-kernel.text';

const SHARED = ['syscalls', 'sysctl', 'modules', 'clock', 'devices', 'keyring', 'meminfo', 'uname', 'vuln'] as const;

const items: Item[] = [
  { id: 'c.web', x: 40, y: 20, w: 360, h: 70, tone: 'process' },
  { id: 'c.db', x: 420, y: 20, w: 360, h: 70, tone: 'process' },
  { id: 'c.priv', x: 800, y: 20, w: 360, h: 70, tone: 'process' },
  { id: 'kernel', kind: 'group', x: 20, y: 150, w: 1160, h: 300, tone: 'kernel' },
  { id: 'hw', x: 20, y: 490, w: 1160, h: 50, tone: 'neutral' },
  { id: 'e.web', kind: 'edge', from: 'c.web', to: 'kernel', tone: 'kernel' },
  { id: 'e.db', kind: 'edge', from: 'c.db', to: 'kernel', tone: 'kernel' },
  { id: 'e.priv', kind: 'edge', from: 'c.priv', to: 'kernel', tone: 'kernel' },
  { id: 'e.hw', kind: 'edge', from: 'kernel', to: 'hw' },
  // comparison
  { id: 'vm', kind: 'group', x: 20, y: 570, w: 370, h: 166, tone: 'neutral', layer: 'cmp' },
  { id: 'gvisor', kind: 'group', x: 415, y: 570, w: 370, h: 166, tone: 'sec', layer: 'cmp' },
  { id: 'kata', kind: 'group', x: 810, y: 570, w: 370, h: 166, tone: 'k8s', layer: 'cmp' },
];

SHARED.forEach((k, i) => {
  items.push({ id: `k.${k}`, x: 40 + (i % 3) * 380, y: 210 + Math.floor(i / 3) * 80, w: 360, h: 66, tone: 'kernel' });
});

for (const [g, x] of [['vm', 20], ['gvisor', 415], ['kata', 810]] as const) {
  items.push(
    { id: `${g}.top`, x: x + 12, y: 606, w: 346, h: 56, tone: 'kernel', layer: 'cmp' },
    { id: `${g}.bottom`, x: x + 12, y: 672, w: 346, h: 56, tone: 'neutral', layer: 'cmp' },
  );
}

export const spec: DiagramSpec = {
  id: 'deep.d.shared-kernel',
  title: { ru: 'Чего пространства имён не изолируют', en: 'What namespaces do not isolate' },
  summary: {
    ru: 'Сверху три контейнера одной машины, под ними одно ядро, через которое проходят все их системные вызовы. Внутри ядра перечислено то, что остаётся общим для всех контейнеров и хоста. Переключатель «Сравнить» показывает, где проходит граница у виртуальной машины, gVisor и Kata Containers.',
    en: 'At the top, three containers on one machine; below them, the single kernel all their system calls go through. Inside the kernel, what stays shared by every container and the host. The “Compare” switch shows where the boundary lies for a virtual machine, gVisor and Kata Containers.',
  },
  width: 1200,
  height: 750,
  layers: [{ id: 'cmp', label: { ru: 'Сравнить: ВМ, gVisor, Kata', en: 'Compare: VM, gVisor, Kata' } }],
  items,
  text,
};
