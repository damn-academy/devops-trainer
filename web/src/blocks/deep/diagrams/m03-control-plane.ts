// deep.d.control-plane — who talks to whom in the control plane. Everything
// goes through kube-apiserver, and only kube-apiserver touches etcd. The
// controllers of kube-controller-manager, the scheduler and kubelet each watch
// their objects and write back through the API. The layer "Leases" adds the
// Lease objects: the leader-election leases of kube-controller-manager and
// kube-scheduler and the heartbeat lease of the node.

import type { DiagramSpec, Item } from './engine/types';
import { text } from './m03-control-plane.text';

const items: Item[] = [
  { id: 'kubectl', x: 40, y: 40, w: 260, h: 90, tone: 'user' },
  { id: 'apiserver', x: 400, y: 250, w: 400, h: 120, tone: 'k8s' },
  { id: 'etcd', x: 450, y: 560, w: 300, h: 100, tone: 'store' },
  { id: 'scheduler', x: 40, y: 260, w: 260, h: 100, tone: 'process' },

  { id: 'kcm', kind: 'group', x: 880, y: 30, w: 300, h: 340, tone: 'process' },
  { id: 'c.deploy', kind: 'chip', x: 900, y: 80, w: 260, h: 48, tone: 'process' },
  { id: 'c.rs', kind: 'chip', x: 900, y: 138, w: 260, h: 48, tone: 'process' },
  { id: 'c.gc', kind: 'chip', x: 900, y: 196, w: 260, h: 48, tone: 'process' },
  { id: 'c.ns', kind: 'chip', x: 900, y: 254, w: 260, h: 48, tone: 'process' },
  { id: 'c.node', kind: 'chip', x: 900, y: 312, w: 260, h: 48, tone: 'process' },

  { id: 'node', kind: 'group', x: 880, y: 430, w: 300, h: 290, tone: 'neutral' },
  { id: 'kubelet', x: 900, y: 480, w: 260, h: 80, tone: 'process' },
  { id: 'containers', x: 900, y: 600, w: 260, h: 90, tone: 'ns' },

  { id: 'l.kcm', kind: 'chip', x: 40, y: 440, w: 340, h: 56, mono: true, tone: 'k8s', layer: 'lease' },
  { id: 'l.sched', kind: 'chip', x: 40, y: 510, w: 340, h: 56, mono: true, tone: 'k8s', layer: 'lease' },
  { id: 'l.node', kind: 'chip', x: 40, y: 580, w: 340, h: 56, mono: true, tone: 'k8s', layer: 'lease' },

  // Edges run at right angles through free space, so that their labels never cover the
  // block titles of kube-apiserver and kube-scheduler.
  { id: 'e.kubectl', kind: 'edge', from: 'kubectl', to: 'apiserver', tone: 'user', arrow: 'both', fromAt: [300, 85], via: [[600, 85]], toAt: [600, 250] },
  { id: 'e.etcd', kind: 'edge', from: 'apiserver', to: 'etcd', tone: 'store', arrow: 'both' },
  { id: 'e.sched', kind: 'edge', from: 'scheduler', to: 'apiserver', tone: 'process', arrow: 'both', fromAt: [300, 310], toAt: [400, 310] },
  { id: 'e.kcm', kind: 'edge', from: 'kcm', to: 'apiserver', tone: 'process', arrow: 'both', fromAt: [880, 200], via: [[760, 200]], toAt: [760, 250] },
  { id: 'e.kubelet', kind: 'edge', from: 'kubelet', to: 'apiserver', tone: 'process', arrow: 'both', fromAt: [900, 520], via: [[700, 520]], toAt: [700, 370] },
  { id: 'e.run', kind: 'edge', from: 'kubelet', to: 'containers', tone: 'ns' },
  { id: 'e.lkcm', kind: 'edge', from: 'l.kcm', to: 'apiserver', tone: 'k8s', dashed: true, arrow: 'none', layer: 'lease' },
  { id: 'e.lsched', kind: 'edge', from: 'l.sched', to: 'apiserver', tone: 'k8s', dashed: true, arrow: 'none', layer: 'lease' },
  { id: 'e.lnode', kind: 'edge', from: 'l.node', to: 'apiserver', tone: 'k8s', dashed: true, arrow: 'none', layer: 'lease' },
];

export const spec: DiagramSpec = {
  id: 'deep.d.control-plane',
  title: { ru: 'Управляющий слой: кто с кем говорит', en: 'The control plane: who talks to whom' },
  summary: {
    ru: 'В центре kube-apiserver, единственная дверь в кластер: к нему ходят kubectl, планировщик, контроллеры kube-controller-manager и kubelet узла, а в etcd ходит только он. Стрелки в обе стороны означают, что сведения идут в обе стороны: kubectl отправляет запросы и получает ответы, а остальные следят за своими объектами через watch и записывают результат. Переключатель «Аренды» добавляет объекты Lease, по которым копии программ выбирают лидера, а узел сообщает, что жив.',
    en: 'In the centre is kube-apiserver, the only door into the cluster: kubectl, the scheduler, the controllers of kube-controller-manager and the node’s kubelet all go to it, and only it goes to etcd. Two-way arrows mean that information flows both ways: kubectl sends requests and gets answers, and the others watch their objects and write back the result. The “Leases” switch adds the Lease objects through which program copies elect a leader and a node reports it is alive.',
  },
  width: 1200,
  height: 740,
  layers: [{ id: 'lease', label: { ru: 'Аренды: лидеры и пульс узлов', en: 'Leases: leaders and node heartbeats' } }],
  items,
  text,
};
