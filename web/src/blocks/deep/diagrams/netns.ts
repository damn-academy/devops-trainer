// deep.d.netns — the network of the lesson: two network namespaces red and
// blue, each wired to the host by a veth pair whose host end is a port of the
// bridge br-lab (10.200.0.1/24, the containers' gateway); the host routes,
// ip_forward, FORWARD, MASQUERADE in nat POSTROUTING, conntrack and the
// uplink eth0. A layer names the same parts in Docker and Kubernetes.

import type { DiagramSpec, Item } from './engine/types';
import { text } from './netns.text';

const ns = (n: 'red' | 'blue', y: number): Item[] => [
  { id: `${n}`, kind: 'group', x: 6, y, w: 256, h: 240, tone: 'ns' },
  { id: `${n}.lo`, x: 18, y: y + 60, w: 90, h: 52, mono: true, tone: 'net' },
  { id: `${n}.veth`, x: 118, y: y + 60, w: 136, h: 52, mono: true, tone: 'net' },
  { id: `${n}.def`, kind: 'chip', x: 18, y: y + 126, w: 236, h: 42, mono: true, tone: 'net' },
  { id: `${n}.link`, kind: 'chip', x: 18, y: y + 178, w: 236, h: 42, mono: true, tone: 'net' },
  { id: `${n}.br`, x: 330, y: y + 60, w: 130, h: 52, mono: true, tone: 'net' },
  { id: `${n}.pair`, kind: 'edge', from: `${n}.veth`, to: `${n}.br`, arrow: 'both', tone: 'net' },
  { id: `${n}.port`, kind: 'edge', from: `${n}.br`, to: 'br', arrow: 'none', tone: 'net' },
];

const items: Item[] = [
  { id: 'host', kind: 'group', x: 290, y: 10, w: 712, h: 690, tone: 'kernel' },
  ...ns('red', 60),
  ...ns('blue', 330),
  { id: 'br', x: 560, y: 100, w: 130, h: 370, mono: true, tone: 'net' },
  { id: 'routes', x: 770, y: 70, w: 220, h: 96, monoSub: true, tone: 'kernel' },
  { id: 'ipf', x: 770, y: 196, w: 220, h: 46, mono: true, tone: 'kernel' },
  { id: 'fwd', x: 770, y: 272, w: 220, h: 60, mono: true, tone: 'sec' },
  { id: 'post', x: 770, y: 362, w: 220, h: 66, mono: true, tone: 'sec' },
  { id: 'ct', x: 540, y: 540, w: 220, h: 70, mono: true, tone: 'kernel' },
  { id: 'eth0', x: 770, y: 560, w: 200, h: 56, mono: true, tone: 'net' },
  { id: 'ext', x: 1030, y: 560, w: 162, h: 56, monoSub: true, tone: 'neutral' },

  { id: 'eOut', kind: 'edge', from: 'br', to: 'routes', tone: 'net' },
  { id: 'eFwd', kind: 'edge', from: 'routes', to: 'ipf', tone: 'net' },
  { id: 'eFilter', kind: 'edge', from: 'ipf', to: 'fwd', tone: 'net' },
  { id: 'ePost', kind: 'edge', from: 'fwd', to: 'post', tone: 'net' },
  { id: 'eNat', kind: 'edge', from: 'post', to: 'eth0', tone: 'net' },
  { id: 'eCt', kind: 'edge', from: 'post', to: 'ct', fromAt: [800, 428], toAt: [700, 540], labelAt: [730, 500], tone: 'kernel', dashed: true },
  { id: 'eUp', kind: 'edge', from: 'eth0', to: 'ext', arrow: 'both', tone: 'net' },

  // how the same parts are named in Docker and Kubernetes
  { id: 'w.eth', x: 6, y: 600, w: 274, h: 60, tone: 'k8s', layer: 'world' },
  { id: 'w.docker', x: 300, y: 630, w: 230, h: 56, tone: 'k8s', layer: 'world' },
  { id: 'w.cni', x: 540, y: 630, w: 220, h: 56, tone: 'k8s', layer: 'world' },
];

export const spec: DiagramSpec = {
  id: 'deep.d.netns',
  title: { ru: 'Сеть двух пространств имён через мост br-lab', en: 'Two network namespaces joined by the bridge br-lab' },
  summary: {
    ru: 'Слева сетевые пространства имён red и blue, справа сетевое пространство хоста. Каждое пространство соединено с хостом парой veth, второй конец которой подключён к мосту br-lab. Пакет наружу идёт от моста вниз по правой колонке: маршрут, пересылка, цепочка FORWARD, подмена адреса и внешний интерфейс.',
    en: 'On the left, the network namespaces red and blue; on the right, the host’s network namespace. Each namespace is joined to the host by a veth pair whose other end is attached to the bridge br-lab. A packet going out runs from the bridge down the right column: route, forwarding, the FORWARD chain, address rewriting and the external interface.',
  },
  width: 1200,
  height: 710,
  layers: [{ id: 'world', label: { ru: 'Как это в Docker и Kubernetes', en: 'The same in Docker and Kubernetes' } }],
  items,
  text,
};
