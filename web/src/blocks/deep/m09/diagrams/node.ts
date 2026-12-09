// deep.d.m09-node — a node from inside: the kubelet and the files it reads at
// start, the chain containerd → shim → runc that builds containers, a pod with
// its pause container, the network parts (CNI, kube-proxy or Cilium), and the
// links to kube-apiserver: watch, status and Lease, and the API server's own
// connection to the kubelet on port 10250 (logs, exec).

import type { DiagramSpec, Item } from '../../diagrams/engine/types';
import { text } from './node.text';

const items: Item[] = [
  { id: 'apiserver', x: 360, y: 20, w: 480, h: 70, tone: 'k8s', mono: true },
  { id: 'node', kind: 'group', x: 10, y: 140, w: 1180, h: 650, tone: 'neutral' },
  // the files the kubelet reads
  { id: 'files', kind: 'group', x: 30, y: 180, w: 350, h: 290, tone: 'store' },
  { id: 'fConfig', kind: 'chip', x: 45, y: 215, w: 320, h: 50, tone: 'store', mono: true },
  { id: 'fKubeconf', kind: 'chip', x: 45, y: 275, w: 320, h: 50, tone: 'store', mono: true },
  { id: 'fPem', kind: 'chip', x: 45, y: 335, w: 320, h: 50, tone: 'store', mono: true },
  { id: 'fManifests', kind: 'chip', x: 45, y: 395, w: 320, h: 50, tone: 'store', mono: true },
  // programs
  { id: 'kubelet', x: 420, y: 190, w: 360, h: 80, tone: 'process' },
  { id: 'kubeproxy', x: 860, y: 190, w: 300, h: 80, tone: 'net' },
  { id: 'containerd', x: 420, y: 330, w: 360, h: 64, tone: 'process' },
  { id: 'cni', x: 860, y: 330, w: 300, h: 64, tone: 'net' },
  { id: 'shim', x: 420, y: 460, w: 360, h: 64, tone: 'process' },
  { id: 'runc', x: 40, y: 510, w: 300, h: 64, tone: 'process', dashed: true },
  // the pod
  { id: 'pod', kind: 'group', x: 400, y: 590, w: 760, h: 180, tone: 'k8s' },
  { id: 'pause', x: 430, y: 640, w: 300, h: 100, tone: 'process' },
  { id: 'app', x: 760, y: 640, w: 370, h: 100, tone: 'process' },

  // links to the API server
  { id: 'eWatch', kind: 'edge', from: 'apiserver', to: 'kubelet', fromAt: [470, 90], toAt: [470, 190], labelAt: [470, 140], tone: 'k8s' },
  { id: 'eStatus', kind: 'edge', from: 'kubelet', to: 'apiserver', fromAt: [600, 190], toAt: [600, 90], labelAt: [600, 112], tone: 'k8s' },
  { id: 'eLease', kind: 'edge', from: 'kubelet', to: 'apiserver', fromAt: [730, 190], toAt: [730, 90], labelAt: [730, 140], tone: 'k8s' },
  { id: 'eExec', kind: 'edge', from: 'apiserver', to: 'kubelet', fromAt: [770, 90], toAt: [770, 190], labelAt: [770, 112], tone: 'k8s' },
  { id: 'eProxy', kind: 'edge', from: 'kubeproxy', to: 'apiserver', fromAt: [1010, 190], via: [[1010, 55]], toAt: [840, 55], labelAt: [1010, 120], tone: 'net' },
  // inside the node
  { id: 'eRead', kind: 'edge', from: 'files', to: 'kubelet', fromAt: [380, 230], toAt: [420, 230], labelAt: [400, 205] },
  { id: 'eCri', kind: 'edge', from: 'kubelet', to: 'containerd', fromAt: [600, 270], toAt: [600, 330], labelAt: [600, 300] },
  { id: 'eCni', kind: 'edge', from: 'containerd', to: 'cni', fromAt: [780, 362], toAt: [860, 362], labelAt: [820, 345], tone: 'net' },
  { id: 'eShim', kind: 'edge', from: 'containerd', to: 'shim', fromAt: [600, 394], toAt: [600, 460], labelAt: [600, 427] },
  { id: 'eRunc', kind: 'edge', from: 'shim', to: 'runc', fromAt: [420, 510], via: [[380, 510], [380, 542]], toAt: [340, 542], labelAt: [380, 490] },
  { id: 'eParent', kind: 'edge', from: 'shim', to: 'pod', fromAt: [600, 524], toAt: [600, 590], labelAt: [600, 557] },
  { id: 'eVeth', kind: 'edge', from: 'cni', to: 'pod', fromAt: [1010, 394], toAt: [1010, 590], labelAt: [1010, 490], tone: 'net' },
];

export const spec: DiagramSpec = {
  id: 'deep.d.m09-node',
  title: { ru: 'Узел изнутри', en: 'A node from inside' },
  summary: {
    ru: 'Вверху API-сервер, ниже большая рамка узла. Kubelet получает от API-сервера поды узла и отправляет туда статус и продление аренды. Слева файлы, которые kubelet читает при запуске. Цепочка containerd, shim и runc собирает контейнеры пода, а CNI и kube-proxy подключают под к сети.',
    en: 'At the top is the API server, below it the large frame of the node. The kubelet receives the node’s pods from the API server and sends back the status and the lease renewal. On the left are the files the kubelet reads at start. The chain containerd, shim and runc builds the pod’s containers, while CNI and kube-proxy connect the pod to the network.',
  },
  width: 1200,
  height: 800,
  items,
  text,
  concepts: ['deep.kubelet', 'deep.containerd', 'deep.shim', 'deep.runc', 'deep.cni', 'deep.cri'],
};
