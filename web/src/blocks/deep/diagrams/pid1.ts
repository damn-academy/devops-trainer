// deep.d.pid1 — stopping a container: the runtime sends TERM, waits 10 s
// (Docker) or 30 s (Kubernetes) and sends KILL; the kernel does not deliver
// TERM to a PID 1 without a handler; exit codes 143 and 137; orphans and
// zombies. Three alternative layers choose who is PID 1: the application,
// `/bin/sh -c` or tini.

import type { DiagramSpec, Item } from './engine/types';
import { text } from './pid1.text';

const P1 = { x: 780, y: 95, w: 390, h: 160 };
const APP2 = { x: 780, y: 285, w: 180, h: 80 };
const ZOMBIE = { x: 990, y: 405, w: 180, h: 80 };

const items: Item[] = [
  { id: 'rt', kind: 'group', x: 10, y: 40, w: 260, h: 575, tone: 'process' },
  { id: 'runtime', x: 25, y: 95, w: 230, h: 160, tone: 'process' },
  { id: 'dockerStop', kind: 'chip', x: 25, y: 280, w: 230, h: 56, monoSub: true, tone: 'process' },
  { id: 'kubelet', kind: 'chip', x: 25, y: 350, w: 230, h: 56, tone: 'k8s' },
  { id: 'code143', x: 25, y: 440, w: 230, h: 64, mono: true, tone: 'ok' },
  { id: 'code137', x: 25, y: 520, w: 230, h: 64, mono: true, tone: 'err' },

  { id: 'kernel', kind: 'group', x: 420, y: 40, w: 260, h: 575, tone: 'kernel' },
  { id: 'sigTerm', x: 435, y: 95, w: 230, h: 70, tone: 'kernel' },
  { id: 'sigKill', x: 435, y: 185, w: 230, h: 70, tone: 'err' },
  { id: 'rule', x: 435, y: 285, w: 230, h: 175, tone: 'kernel' },

  { id: 'cont', kind: 'group', x: 760, y: 40, w: 430, h: 575, tone: 'ns' },
  { id: 'pid1App', ...P1, tone: 'process', layer: 'app' },
  { id: 'pid1Sh', ...P1, tone: 'process', layer: 'shc' },
  { id: 'pid1Tini', ...P1, tone: 'ok', layer: 'tini' },
  { id: 'app2Sh', ...APP2, tone: 'process', layer: 'shc' },
  { id: 'app2Tini', ...APP2, tone: 'process', layer: 'tini' },
  { id: 'orphan', x: 990, y: 285, w: 180, h: 80, tone: 'process' },
  { id: 'zombieApp', ...ZOMBIE, tone: 'err', dashed: true, layer: 'app' },
  { id: 'zombieTini', ...ZOMBIE, tone: 'ok', dashed: true, layer: 'tini' },
  { id: 'pids', x: 780, y: 515, w: 390, h: 85, tone: 'cgroup' },

  { id: 't0', kind: 'chip', x: 20, y: 650, w: 300, h: 50, tone: 'neutral' },
  { id: 't10', kind: 'chip', x: 440, y: 650, w: 300, h: 50, tone: 'neutral' },
  { id: 't30', kind: 'chip', x: 860, y: 650, w: 320, h: 50, tone: 'k8s' },

  { id: 'eTerm', kind: 'edge', from: 'runtime', to: 'sigTerm', tone: 'process' },
  { id: 'eKill', kind: 'edge', from: 'runtime', to: 'sigKill', tone: 'err' },
  { id: 'eTermApp', kind: 'edge', from: 'sigTerm', to: 'pid1App', tone: 'err', dashed: true, labelAt: [722, 110], layer: 'app' },
  { id: 'eTermSh', kind: 'edge', from: 'sigTerm', to: 'pid1Sh', tone: 'err', dashed: true, labelAt: [722, 110], layer: 'shc' },
  { id: 'eTermTini', kind: 'edge', from: 'sigTerm', to: 'pid1Tini', tone: 'ok', layer: 'tini' },
  { id: 'eKillApp', kind: 'edge', from: 'sigKill', to: 'pid1App', tone: 'err', layer: 'app' },
  { id: 'eKillSh', kind: 'edge', from: 'sigKill', to: 'pid1Sh', tone: 'err', layer: 'shc' },
  { id: 'eFwdTini', kind: 'edge', from: 'pid1Tini', to: 'app2Tini', tone: 'ok', layer: 'tini' },
  { id: 'eFwdSh', kind: 'edge', from: 'pid1Sh', to: 'app2Sh', tone: 'err', dashed: true, layer: 'shc' },
  { id: 'eAdoptApp', kind: 'edge', from: 'orphan', to: 'pid1App', tone: 'process', layer: 'app' },
  { id: 'eAdoptTini', kind: 'edge', from: 'orphan', to: 'pid1Tini', tone: 'process', layer: 'tini' },
  { id: 'eZombie', kind: 'edge', from: 'orphan', to: 'zombieApp', tone: 'err', layer: 'app' },
  { id: 'eReaped', kind: 'edge', from: 'orphan', to: 'zombieTini', tone: 'ok', layer: 'tini' },
  { id: 'eWait10', kind: 'edge', from: 't0', to: 't10', tone: 'neutral' },
  { id: 'eWait30', kind: 'edge', from: 't10', to: 't30', tone: 'k8s' },
];

export const spec: DiagramSpec = {
  id: 'deep.d.pid1',
  title: { ru: 'Процесс номер 1: сигналы, коды выхода и зомби', en: 'Process 1: signals, exit codes and zombies' },
  summary: {
    ru: 'Слева контейнерная среда, которая останавливает контейнер, посередине ядро, которое доставляет сигналы, справа процессы контейнера. Внизу — время остановки. Переключатели вверху выбирают, кто стоит первым процессом: приложение без обработчика TERM, оболочка sh -c или tini. Красный пунктир — сигнал, который не дошёл, или код выхода, который никто не забрал.',
    en: 'On the left, the runtime that stops the container; in the middle, the kernel that delivers signals; on the right, the container’s processes. At the bottom is the stop timeline. The buttons at the top choose who is process 1: an application without a TERM handler, a sh -c shell or tini. A red dashed line is a signal that did not arrive or an exit code nobody collected.',
  },
  width: 1200,
  height: 720,
  layers: [
    { id: 'app', label: { ru: 'Первым — приложение', en: 'PID 1 is the application' }, group: 'pid1', on: true },
    { id: 'shc', label: { ru: 'Первым — sh -c', en: 'PID 1 is sh -c' }, group: 'pid1' },
    { id: 'tini', label: { ru: 'Первым — tini (--init)', en: 'PID 1 is tini (--init)' }, group: 'pid1' },
  ],
  items,
  text,
};
