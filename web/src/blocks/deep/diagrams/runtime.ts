// deep.d.runtime — the chain of programs between `docker run` (or kubelet)
// and the container process: who talks to whom over which socket, which
// programs stay running and which exit, and where the layers and the bundle lie.

import type { DiagramSpec, Item } from './engine/types';
import { text } from './runtime.text';

const items: Item[] = [
  // clients
  { id: 'docker', x: 30, y: 20, w: 190, h: 64, tone: 'process', notLayer: 'k8s' },
  { id: 'dockerd', x: 400, y: 20, w: 240, h: 64, tone: 'process', notLayer: 'k8s' },
  { id: 'kubelet', x: 400, y: 20, w: 240, h: 64, tone: 'k8s', layer: 'k8s' },
  // the chain
  { id: 'containerd', x: 400, y: 150, w: 240, h: 64, tone: 'process' },
  { id: 'shim', x: 400, y: 280, w: 240, h: 70, tone: 'process' },
  { id: 'runc', x: 400, y: 410, w: 240, h: 64, tone: 'process', dashed: true },
  { id: 'proc', x: 400, y: 540, w: 240, h: 64, tone: 'process' },
  // storage
  { id: 'snapshots', x: 680, y: 20, w: 500, h: 64, tone: 'store', monoSub: true },
  { id: 'bundle', x: 760, y: 280, w: 420, h: 70, tone: 'store', monoSub: true },
  // network (Kubernetes)
  { id: 'cni', x: 40, y: 280, w: 290, h: 70, tone: 'net', layer: 'k8s' },
  // how it looks on the host
  { id: 'pstree', x: 40, y: 660, w: 560, h: 64, tone: 'user', monoSub: true },
  { id: 'tools', x: 620, y: 660, w: 560, h: 64, tone: 'user', monoSub: true },

  { id: 'eSock', kind: 'edge', from: 'docker', to: 'dockerd', notLayer: 'k8s' },
  { id: 'eDockerd', kind: 'edge', from: 'dockerd', to: 'containerd', notLayer: 'k8s' },
  { id: 'eCri', kind: 'edge', from: 'kubelet', to: 'containerd', layer: 'k8s', tone: 'k8s' },
  { id: 'eShim', kind: 'edge', from: 'containerd', to: 'shim' },
  { id: 'eRunc', kind: 'edge', from: 'shim', to: 'runc' },
  { id: 'eExec', kind: 'edge', from: 'runc', to: 'proc' },
  { id: 'eParent', kind: 'edge', from: 'shim', to: 'proc', fromAt: [400, 330], via: [[360, 330], [360, 580]], toAt: [400, 580], labelAt: [360, 507] },
  { id: 'eLayers', kind: 'edge', from: 'containerd', to: 'snapshots', fromAt: [640, 165], via: [[720, 165]], toAt: [720, 84], labelAt: [720, 125], tone: 'store' },
  { id: 'eRootfs', kind: 'edge', from: 'snapshots', to: 'bundle', tone: 'store' },
  { id: 'eRead', kind: 'edge', from: 'runc', to: 'bundle', fromAt: [640, 442], via: [[970, 442]], toAt: [970, 350], labelAt: [805, 442], tone: 'store' },
  { id: 'eCni', kind: 'edge', from: 'containerd', to: 'cni', fromAt: [400, 190], via: [[185, 190]], toAt: [185, 280], labelAt: [290, 190], layer: 'k8s', tone: 'net' },
  { id: 'eVeth', kind: 'edge', from: 'cni', to: 'proc', fromAt: [185, 350], via: [[185, 630], [520, 630]], toAt: [520, 604], labelAt: [330, 630], layer: 'k8s', tone: 'net' },
];

export const spec: DiagramSpec = {
  id: 'deep.d.runtime',
  title: { ru: 'Кто собирает контейнер: от docker run до процесса', en: 'Who builds a container: from docker run to the process' },
  summary: {
    ru: 'Цепочка идёт сверху вниз: клиент, служба containerd, shim, runc и процесс контейнера. Подпись на линии называет сокет или вызов, по которому программы говорят. Пунктирная рамка у runc значит, что он завершается после запуска. Переключатель «Kubernetes» меняет начало цепочки на kubelet.',
    en: 'The chain runs top to bottom: the client, the containerd service, the shim, runc and the container process. The label on each line names the socket or call between the programs. The dashed frame of runc means it exits once the process is started. The “Kubernetes” switch starts the chain from kubelet instead.',
  },
  width: 1200,
  height: 740,
  layers: [{ id: 'k8s', label: { ru: 'Kubernetes: начинает kubelet', en: 'Kubernetes: kubelet starts it' } }],
  items,
  text,
};
