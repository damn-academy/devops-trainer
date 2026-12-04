// deep.d.cni-call — one call of a CNI plugin. kubelet asks containerd over
// CRI for a pod sandbox; containerd makes the network namespace, reads the
// node's network settings and runs the plugin with ADD; the plugin builds the
// veth pair and the bridge, takes an address from the IPAM register, and
// prints the result that ends up in status.podIP.

import type { DiagramSpec, Item } from './engine/types';
import { text } from './m05-cni-call.text';

const items: Item[] = [
  { id: 'kubelet', x: 20, y: 30, w: 220, h: 64, tone: 'process' },
  { id: 'containerd', x: 340, y: 30, w: 240, h: 64, tone: 'process' },
  { id: 'netns', kind: 'chip', x: 680, y: 30, w: 320, h: 64, mono: true, tone: 'ns' },
  { id: 'conf', kind: 'chip', x: 300, y: 170, w: 320, h: 64, mono: true, tone: 'store' },
  { id: 'plugin', x: 340, y: 310, w: 240, h: 70, mono: true, tone: 'process' },
  { id: 'work', kind: 'group', x: 660, y: 150, w: 360, h: 340, tone: 'net' },
  { id: 'veth', kind: 'chip', x: 680, y: 190, w: 320, h: 56, mono: true, tone: 'net' },
  { id: 'bridge', kind: 'chip', x: 680, y: 260, w: 320, h: 56, mono: true, tone: 'net' },
  { id: 'ipam', kind: 'chip', x: 680, y: 330, w: 320, h: 70, mono: true, tone: 'store' },
  { id: 'route', kind: 'chip', x: 680, y: 414, w: 320, h: 56, mono: true, tone: 'net' },
  { id: 'result', kind: 'chip', x: 20, y: 420, w: 300, h: 70, mono: true, tone: 'k8s' },

  { id: 'eCri', kind: 'edge', from: 'kubelet', to: 'containerd', tone: 'process' },
  { id: 'eNs', kind: 'edge', from: 'containerd', to: 'netns', tone: 'ns' },
  { id: 'eConf', kind: 'edge', from: 'containerd', to: 'conf', tone: 'store' },
  { id: 'eExec', kind: 'edge', from: 'conf', to: 'plugin', tone: 'process' },
  { id: 'eWork', kind: 'edge', from: 'plugin', to: 'work', tone: 'net' },
  { id: 'eInto', kind: 'edge', from: 'veth', to: 'netns', fromAt: [840, 190], toAt: [840, 94], tone: 'ns', dashed: true },
  { id: 'eRes', kind: 'edge', from: 'plugin', to: 'result', tone: 'k8s' },
  { id: 'eIp', kind: 'edge', from: 'result', to: 'kubelet', tone: 'k8s', dashed: true },
];

export const spec: DiagramSpec = {
  id: 'deep.d.cni-call',
  title: { ru: 'Один вызов плагина CNI', en: 'One call of a CNI plugin' },
  summary: {
    ru: 'Читайте сверху слева: kubelet просит containerd создать песочницу пода, containerd создаёт пустое сетевое пространство имён, читает настройки сети узла и запускает плагин с командой ADD. Справа показано, что плагин делает за этот вызов, а внизу слева — его ответ, из которого kubelet узнаёт адрес пода.',
    en: 'Read from the top left: kubelet asks containerd for a pod sandbox, containerd creates an empty network namespace, reads the node’s network settings and runs the plugin with the command ADD. On the right is what the plugin does during this call, and at the bottom left its answer, from which kubelet learns the pod’s address.',
  },
  width: 1040,
  height: 510,
  items,
  text,
  concepts: ['deep.cni-plugin', 'deep.ipam'],
};
