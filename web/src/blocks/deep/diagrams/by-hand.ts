// deep.d.by-hand — the container prior-box built by hand (lesson deep.by-hand):
// what the host prepares outside, what the process does inside its new
// namespaces, and the config.json field runc would use for each step.

import type { DiagramSpec, Item } from './engine/types';
import { text } from './by-hand.text';

export const HOST = ['rootfs', 'cgroup', 'start', 'attach', 'wire', 'go'] as const;
export const INSIDE = ['private', 'pivot', 'proc', 'hostname', 'addr', 'exec'] as const;

const rowY = (i: number) => 64 + i * 52;
const RH = 44;
const mid = (i: number) => rowY(i) + RH / 2;

const items: Item[] = [
  { id: 'host', kind: 'group', x: 10, y: 14, w: 450, h: 680, tone: 'user' },
  { id: 'inside', kind: 'group', x: 530, y: 14, w: 380, h: 680, tone: 'ns' },
  { id: 'config', kind: 'group', x: 930, y: 14, w: 260, h: 680, tone: 'store' },
  { id: 'wait', x: 542, y: rowY(2), w: 356, h: RH, tone: 'process', monoSub: true, dashed: true },
  { id: 'eFork', kind: 'edge', from: 'h.start', to: 'wait', fromAt: [448, mid(2) - 10], toAt: [542, mid(2) - 10], labelAt: [495, mid(2) - 10] },
  { id: 'eGo', kind: 'edge', from: 'h.go', to: 'wait', fromAt: [448, mid(5)], via: [[495, mid(5)], [495, mid(2) + 12]], toAt: [542, mid(2) + 12], labelAt: [495, (mid(3) + mid(4)) / 2] },
  { id: 'eRun', kind: 'edge', from: 'wait', to: 'i.private' },
];

HOST.forEach((s, i) => items.push({ id: `h.${s}`, x: 22, y: rowY(i), w: 426, h: RH, tone: 'user', monoSub: true, align: 'left' }));
INSIDE.forEach((s, i) => items.push({ id: `i.${s}`, x: 542, y: rowY(6 + i), w: 356, h: RH, tone: 'ns', monoSub: true, align: 'left' }));
[...HOST, ...INSIDE].forEach((s, i) => items.push({ id: `c.${s}`, kind: 'chip', x: 942, y: rowY(i) + 4, w: 236, h: RH - 8, mono: true, tone: 'store' }));

export const spec: DiagramSpec = {
  id: 'deep.d.by-hand',
  title: { ru: 'Контейнер prior-box руками и то же самое у runc', en: 'The prior-box container by hand, and the same in runc' },
  summary: {
    ru: 'Шаги идут сверху вниз. Слева то, что хост готовит снаружи, посередине то, что процесс делает внутри своих пространств имён, справа поле config.json, по которому тот же шаг выполняет runc. Линии показывают, как процесс ждёт сигнала из канала /c/prior/go.',
    en: 'Steps go top to bottom. On the left, what the host prepares outside; in the middle, what the process does inside its namespaces; on the right, the config.json field runc uses for the same step. The lines show how the process waits for the signal from the /c/prior/go pipe.',
  },
  width: 1200,
  height: 710,
  items,
  text,
};
