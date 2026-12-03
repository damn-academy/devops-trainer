// deep.d.kube-proxy — who writes the rules of a Service. Left: the API with
// the Service and its EndpointSlice, kept by the EndpointSlice controller.
// Right: one node, where kube-proxy watches both and writes the nat chains
// KUBE-SERVICES → KUBE-SVC-… → KUBE-SEP-… → DNAT to a pod; KUBE-NODEPORTS
// joins the same service chain, and conntrack remembers the choice.

import type { DiagramSpec, Item } from './engine/types';
import { text } from './m05-kube-proxy.text';

const items: Item[] = [
  { id: 'api', kind: 'group', x: 20, y: 20, w: 320, h: 250, tone: 'k8s' },
  { id: 'svc', kind: 'chip', x: 40, y: 64, w: 280, h: 64, mono: true, tone: 'k8s' },
  { id: 'slice', kind: 'chip', x: 40, y: 150, w: 280, h: 80, mono: true, tone: 'k8s' },
  { id: 'ctrl', x: 20, y: 320, w: 320, h: 70, tone: 'process' },
  { id: 'pods', x: 20, y: 440, w: 320, h: 70, tone: 'k8s' },

  { id: 'node', kind: 'group', x: 390, y: 20, w: 790, h: 590, tone: 'kernel' },
  { id: 'kp', x: 420, y: 64, w: 240, h: 64, tone: 'process' },
  { id: 'in', kind: 'chip', x: 720, y: 140, w: 200, h: 64, mono: true, tone: 'net' },
  { id: 'ks', kind: 'chip', x: 420, y: 190, w: 240, h: 70, mono: true, tone: 'net' },
  { id: 'kn', kind: 'chip', x: 420, y: 320, w: 240, h: 70, mono: true, tone: 'net' },
  { id: 'ksvc', kind: 'chip', x: 720, y: 250, w: 200, h: 80, mono: true, tone: 'net' },
  { id: 'sep1', kind: 'chip', x: 960, y: 180, w: 200, h: 70, mono: true, tone: 'net' },
  { id: 'sep2', kind: 'chip', x: 960, y: 320, w: 200, h: 70, mono: true, tone: 'net' },
  { id: 'pod1', x: 960, y: 450, w: 200, h: 56, mono: true, tone: 'ns' },
  { id: 'ct', x: 420, y: 470, w: 400, h: 70, tone: 'kernel' },

  { id: 'eCtrl', kind: 'edge', from: 'ctrl', to: 'slice', tone: 'k8s' },
  { id: 'ePods', kind: 'edge', from: 'pods', to: 'ctrl', tone: 'k8s', dashed: true },
  { id: 'eWatch', kind: 'edge', from: 'slice', to: 'kp', fromAt: [320, 190], via: [[370, 190], [370, 96]], toAt: [420, 96], labelAt: [370, 140], tone: 'k8s', dashed: true },
  { id: 'eWrite', kind: 'edge', from: 'kp', to: 'ks', tone: 'process' },
  { id: 'eIn', kind: 'edge', from: 'in', to: 'ks', tone: 'net' },
  { id: 'eJump', kind: 'edge', from: 'ks', to: 'ksvc', tone: 'net' },
  { id: 'eNode', kind: 'edge', from: 'kn', to: 'ksvc', tone: 'net' },
  { id: 'eP1', kind: 'edge', from: 'ksvc', to: 'sep1', tone: 'net' },
  { id: 'eP2', kind: 'edge', from: 'ksvc', to: 'sep2', tone: 'net' },
  { id: 'eDnat', kind: 'edge', from: 'sep2', to: 'pod1', tone: 'net' },
  { id: 'eCt', kind: 'edge', from: 'ksvc', to: 'ct', fromAt: [820, 330], via: [[820, 430], [620, 430]], toAt: [620, 470], labelAt: [720, 430], tone: 'kernel', dashed: true },
];

export const spec: DiagramSpec = {
  id: 'deep.d.kube-proxy',
  title: { ru: 'Кто пишет правила сервиса', en: 'Who writes a Service’s rules' },
  summary: {
    ru: 'Слева — API: объект Service и его EndpointSlice, где контроллер отмечает готовность каждого пода. Справа — один узел: kube-proxy читает оба объекта и пишет цепочки таблицы nat. Правую часть читайте от входа: из PREROUTING или OUTPUT пакет на ClusterIP попадает в KUBE-SERVICES, цепочка сервиса выбирает под, а цепочка пода переписывает получателя.',
    en: 'Left, the API: the Service object and its EndpointSlice, where a controller marks each pod ready or not. Right, one node: kube-proxy reads both objects and writes the chains of the nat table. Read the right part from the entry: from PREROUTING or OUTPUT a packet to the ClusterIP reaches KUBE-SERVICES, the service chain picks a pod, and the pod chain rewrites the destination.',
  },
  width: 1200,
  height: 630,
  items,
  text,
  concepts: ['deep.kube-proxy', 'deep.endpointslice', 'deep.dnat'],
};
