// deep.d.pid-tree — nested PID namespaces: the host (level 0), a container
// (level 1) and a namespace created inside it (level 2). Each process carries
// its number at every level (NSpid); visibility goes one way, down the tree.
// The layer "PID 1 exited" shows the kernel killing the rest of its namespace.

import type { DiagramSpec, Item } from './engine/types';
import { text } from './pid-tree.text';

const items: Item[] = [
  { id: 'hostNs', kind: 'group', x: 10, y: 10, w: 790, h: 660, tone: 'ns' },
  { id: 'systemd', x: 20, y: 70, w: 200, h: 60, mono: true, tone: 'process' },
  { id: 'bash', x: 20, y: 150, w: 200, h: 60, tone: 'process' },
  { id: 'shim', x: 20, y: 230, w: 200, h: 60, mono: true, tone: 'process' },
  { id: 'hostProc', kind: 'chip', x: 20, y: 320, w: 200, h: 60, tone: 'user' },

  { id: 'contNs', kind: 'group', x: 380, y: 60, w: 410, h: 600, tone: 'ns' },
  { id: 'master', x: 400, y: 120, w: 170, h: 64, mono: true, tone: 'process', notLayer: 'dies' },
  { id: 'masterDead', x: 400, y: 120, w: 170, h: 64, mono: true, tone: 'err', dashed: true, layer: 'dies' },
  { id: 'worker', x: 400, y: 210, w: 170, h: 64, mono: true, tone: 'process' },
  { id: 'sh', x: 400, y: 300, w: 170, h: 64, mono: true, tone: 'process' },
  { id: 'contProc', kind: 'chip', x: 615, y: 120, w: 160, h: 64, tone: 'user' },
  { id: 'kill', x: 615, y: 220, w: 160, h: 110, tone: 'err', layer: 'dies' },

  { id: 'innerNs', kind: 'group', x: 400, y: 420, w: 375, h: 225, tone: 'ns' },
  { id: 'sleep', x: 570, y: 520, w: 185, h: 64, mono: true, tone: 'process' },

  { id: 'kernel', kind: 'group', x: 815, y: 10, w: 375, h: 660, tone: 'kernel' },
  { id: 'pidns0', x: 835, y: 70, w: 335, h: 60, mono: true, tone: 'kernel' },
  { id: 'pidns1', x: 835, y: 210, w: 335, h: 60, mono: true, tone: 'kernel' },
  { id: 'pidns2', x: 835, y: 470, w: 335, h: 60, mono: true, tone: 'kernel' },
  { id: 'nspid', x: 835, y: 565, w: 335, h: 90, tone: 'kernel' },

  { id: 'eSeeHost', kind: 'edge', from: 'bash', to: 'master', tone: 'ok', notLayer: 'dies' },
  { id: 'eNotSee', kind: 'edge', from: 'worker', to: 'shim', tone: 'err', dashed: true },
  { id: 'eSeeInner', kind: 'edge', from: 'sh', to: 'sleep', fromAt: [520, 364], via: [[520, 395], [660, 395]], toAt: [660, 520], labelAt: [590, 395], tone: 'ok' },
  { id: 'eParent1', kind: 'edge', from: 'pidns1', to: 'pidns0', tone: 'kernel' },
  { id: 'eParent2', kind: 'edge', from: 'pidns2', to: 'pidns1', tone: 'kernel' },
  { id: 'eKillWorker', kind: 'edge', from: 'kill', to: 'worker', tone: 'err', layer: 'dies' },
  { id: 'eKillSh', kind: 'edge', from: 'kill', to: 'sh', tone: 'err', layer: 'dies' },
  { id: 'eKillSleep', kind: 'edge', from: 'kill', to: 'sleep', fromAt: [700, 330], toAt: [700, 520], labelAt: [700, 470], tone: 'err', layer: 'dies' },
];

export const spec: DiagramSpec = {
  id: 'deep.d.pid-tree',
  title: { ru: 'Вложенные пространства имён PID', en: 'Nested PID namespaces' },
  summary: {
    ru: 'Три уровня нумерации: хост (level 0), контейнер (level 1) и пространство, созданное внутри контейнера (level 2). У каждого процесса в строке NSpid записан номер на каждом уровне от внешнего к внутреннему. Зелёные линии показывают, кто кого видит, красная пунктирная — чего не видно. Справа те же уровни глазами ядра. Слой «PID 1 контейнера завершился» показывает, что происходит с остальными процессами.',
    en: 'Three levels of numbering: the host (level 0), a container (level 1) and a namespace created inside the container (level 2). Each process’s NSpid line holds its number at every level, outermost first. Green lines show who sees whom, the red dashed one what stays invisible. On the right are the same levels as the kernel keeps them. The layer “The container’s PID 1 exited” shows what happens to the other processes.',
  },
  width: 1200,
  height: 680,
  layers: [{ id: 'dies', label: { ru: 'PID 1 контейнера завершился', en: 'The container’s PID 1 exited' } }],
  items,
  text,
};
