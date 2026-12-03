// deep.d.netfilter — the path of a packet through the netfilter hooks. Each
// hook is a frame with its tables in the order the kernel runs them (by
// priority: raw −300, conntrack −200, mangle −150, nat DNAT −100, filter 0,
// nat SNAT 100). Two routing decisions split the path: to a local process
// (INPUT) or onward (FORWARD); local packets leave through OUTPUT. Both meet in
// POSTROUTING. A layer shows the chains kube-proxy adds in iptables mode.

import type { DiagramSpec, Item } from './engine/types';
import { text } from './netfilter.text';

const CH = 42;
const chips = (hook: string, x: number, w: number, y0: number, names: string[], tone: Item['tone'] = 'sec'): Item[] =>
  names.map((n, i) => ({ id: `${hook}.${n}`, kind: 'chip', x, y: y0 + i * 48, w, h: CH, mono: true, tone: n === 'ct' ? 'kernel' : tone }) as Item);

const items: Item[] = [
  { id: 'inIf', x: 130, y: 150, w: 170, h: 56, mono: true, tone: 'net' },
  { id: 'pre', kind: 'group', x: 130, y: 230, w: 170, h: 234, tone: 'sec' },
  ...chips('pre', 140, 150, 270, ['raw', 'ct', 'mangle', 'nat']),
  { id: 'route1', x: 360, y: 360, w: 110, h: 60, tone: 'kernel' },
  { id: 'inp', kind: 'group', x: 540, y: 20, w: 170, h: 140, tone: 'sec' },
  ...chips('inp', 550, 150, 60, ['mangle', 'filter']),
  { id: 'proc', x: 780, y: 60, w: 170, h: 70, tone: 'process' },
  { id: 'route2', x: 780, y: 170, w: 170, h: 56, tone: 'kernel' },
  { id: 'out', kind: 'group', x: 1010, y: 20, w: 180, h: 284, tone: 'sec' },
  ...chips('out', 1020, 160, 60, ['raw', 'ct', 'mangle', 'nat', 'filter']),
  { id: 'fwd', kind: 'group', x: 540, y: 330, w: 170, h: 140, tone: 'sec' },
  ...chips('fwd', 550, 150, 370, ['mangle', 'filter']),
  { id: 'post', kind: 'group', x: 790, y: 400, w: 180, h: 140, tone: 'sec' },
  ...chips('post', 800, 160, 440, ['mangle', 'nat']),
  { id: 'outIf', x: 1030, y: 450, w: 160, h: 56, mono: true, tone: 'net' },
  { id: 'ctTable', x: 1010, y: 610, w: 180, h: 100, tone: 'kernel' },

  { id: 'eIn', kind: 'edge', from: 'inIf', to: 'pre', tone: 'net' },
  { id: 'ePre', kind: 'edge', from: 'pre', to: 'route1', tone: 'net' },
  { id: 'eLocal', kind: 'edge', from: 'route1', to: 'inp', fromAt: [415, 360], via: [[415, 90]], toAt: [540, 90], tone: 'net' },
  { id: 'eTransit', kind: 'edge', from: 'route1', to: 'fwd', tone: 'net' },
  { id: 'eDeliver', kind: 'edge', from: 'inp', to: 'proc', tone: 'net' },
  { id: 'eSend', kind: 'edge', from: 'proc', to: 'route2', tone: 'net' },
  { id: 'eOut', kind: 'edge', from: 'route2', to: 'out', tone: 'net' },
  { id: 'eOutPost', kind: 'edge', from: 'out', to: 'post', fromAt: [1100, 304], via: [[1100, 370], [880, 370]], toAt: [880, 400], labelAt: [990, 370], tone: 'net' },
  { id: 'eFwdPost', kind: 'edge', from: 'fwd', to: 'post', fromAt: [710, 455], toAt: [790, 455], tone: 'net' },
  { id: 'eWire', kind: 'edge', from: 'post', to: 'outIf', tone: 'net' },
  { id: 'eCt', kind: 'edge', from: 'post', to: 'ctTable', fromAt: [970, 520], via: [[1000, 520], [1000, 660]], toAt: [1010, 660], labelAt: [1000, 570], tone: 'kernel', dashed: true },

  // kube-proxy in iptables mode: the nat chips gain jumps into its chains
  { id: 'kube', kind: 'group', x: 10, y: 532, w: 770, h: 188, tone: 'k8s', layer: 'kube' },
  { id: 'ks', kind: 'chip', x: 30, y: 578, w: 170, h: 56, mono: true, tone: 'k8s', layer: 'kube' },
  { id: 'ksvc', kind: 'chip', x: 285, y: 578, w: 205, h: 56, mono: true, tone: 'k8s', layer: 'kube' },
  { id: 'ksep', kind: 'chip', x: 565, y: 578, w: 205, h: 56, mono: true, tone: 'k8s', layer: 'kube' },
  { id: 'kpost', kind: 'chip', x: 800, y: 640, w: 180, h: 60, mono: true, tone: 'k8s', layer: 'kube' },
  { id: 'eK1', kind: 'edge', from: 'pre.natK', to: 'ks', labelAt: [170, 494], tone: 'k8s', layer: 'kube' },
  { id: 'eK2', kind: 'edge', from: 'ks', to: 'ksvc', tone: 'k8s', layer: 'kube' },
  { id: 'eK3', kind: 'edge', from: 'ksvc', to: 'ksep', tone: 'k8s', layer: 'kube' },
  { id: 'eK4', kind: 'edge', from: 'post.natK', to: 'kpost', labelAt: [880, 600], tone: 'k8s', layer: 'kube' },
];

// The nat chips are replaced by their kube-proxy variants while the layer is on.
for (const hook of ['pre', 'out', 'post']) {
  const base = items.find((i) => i.id === `${hook}.nat`)! as Item & { x: number; y: number; w: number; h: number };
  base.notLayer = 'kube';
  items.push({ ...base, id: `${hook}.natK`, notLayer: undefined, layer: 'kube', tone: 'k8s' });
}

export const spec: DiagramSpec = {
  id: 'deep.d.netfilter',
  title: { ru: 'Путь пакета через хуки netfilter', en: 'A packet’s path through the netfilter hooks' },
  summary: {
    ru: 'Пакет приходит слева сверху и проходит рамки-хуки; внутри каждой рамки таблицы стоят в том порядке, в каком ядро их выполняет. После PREROUTING решение о маршруте отправляет пакет либо программе на этой машине (INPUT), либо дальше (FORWARD). Пакеты самой машины выходят через OUTPUT, и все исходящие пакеты сходятся в POSTROUTING.',
    en: 'A packet arrives at the top left and passes the hook frames; inside each frame the tables are listed in the order the kernel runs them. After PREROUTING a routing decision sends the packet either to a program on this machine (INPUT) or onward (FORWARD). The machine’s own packets leave through OUTPUT, and all outgoing packets meet in POSTROUTING.',
  },
  width: 1200,
  height: 730,
  layers: [{ id: 'kube', label: { ru: 'Что добавляет kube-proxy', en: 'What kube-proxy adds' } }],
  items,
  text,
};
