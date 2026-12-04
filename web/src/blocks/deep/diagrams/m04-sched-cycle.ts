// deep.d.sched-cycle — the scheduling cycle of kube-scheduler: the queue
// (activeQ, backoffQ, unschedulable pods) → PreFilter → Filter with the
// plugins of the default profile → PostFilter (DefaultPreemption) →
// PreScore/Score with weights → NormalizeScore → Reserve → Permit → PreBind →
// Bind, which writes spec.nodeName through the binding subresource. Inputs
// from the pod spec are chips on top. The layer «preemption» shows the
// PostFilter path: victims, nominatedNodeName, back to the queue.

import type { DiagramSpec, Item } from './engine/types';
import { text } from './m04-sched-cycle.text';

const FILTERS = ['NodeUnschedulable', 'NodeName', 'TaintToleration', 'NodeAffinity', 'NodePorts', 'NodeResourcesFit', 'VolumeBinding', 'PodTopologySpread', 'InterPodAffinity'];
const SCORES = ['sFit', 'sBalanced', 'sImage', 'sTaint', 'sAffinity', 'sSpread', 'sInterPod'];

const items: Item[] = [
  { id: 'inReq', kind: 'chip', x: 16, y: 16, w: 220, h: 40, tone: 'k8s' },
  { id: 'inAff', kind: 'chip', x: 252, y: 16, w: 220, h: 40, tone: 'k8s' },
  { id: 'inTol', kind: 'chip', x: 488, y: 16, w: 220, h: 40, tone: 'k8s' },
  { id: 'inSpread', kind: 'chip', x: 724, y: 16, w: 220, h: 40, tone: 'k8s' },
  { id: 'inPrio', kind: 'chip', x: 960, y: 16, w: 224, h: 40, tone: 'k8s' },

  { id: 'queue', kind: 'group', x: 16, y: 96, w: 250, h: 270, tone: 'k8s' },
  { id: 'activeQ', x: 30, y: 132, w: 222, h: 64, mono: true, tone: 'k8s' },
  { id: 'backoffQ', x: 30, y: 206, w: 222, h: 64, mono: true, tone: 'k8s' },
  { id: 'unsched', x: 30, y: 280, w: 222, h: 72, mono: true, tone: 'k8s' },
  { id: 'cycles', x: 16, y: 390, w: 250, h: 160, tone: 'neutral' },

  { id: 'preFilter', x: 286, y: 190, w: 140, h: 84, mono: true, tone: 'process' },
  { id: 'filter', kind: 'group', x: 482, y: 96, w: 550, h: 180, mono: true, tone: 'process' },
  ...FILTERS.map((f, i): Item => ({ id: `f.${f}`, kind: 'chip', x: 494 + (i % 3) * 178, y: 132 + Math.floor(i / 3) * 44, w: 172, h: 34, mono: true, tone: 'process' })),
  { id: 'postFilter', x: 1040, y: 190, w: 146, h: 84, mono: true, tone: 'warn' },

  { id: 'preScore', x: 286, y: 330, w: 140, h: 70, mono: true, tone: 'process' },
  { id: 'score', kind: 'group', x: 482, y: 296, w: 550, h: 230, mono: true, tone: 'process' },
  ...SCORES.map((id, i): Item => ({ id, kind: 'chip', x: 494 + (i % 2) * 272, y: 332 + Math.floor(i / 2) * 42, w: 260, h: 34, tone: 'process' })),
  { id: 'normalize', kind: 'chip', x: 766, y: 458, w: 260, h: 34, mono: true, tone: 'process' },

  { id: 'victims', x: 1040, y: 304, w: 146, h: 100, tone: 'err', layer: 'preempt' },
  { id: 'nominated', kind: 'chip', x: 1040, y: 432, w: 146, h: 56, mono: true, tone: 'warn', layer: 'preempt' },

  { id: 'reserve', x: 286, y: 600, w: 150, h: 76, mono: true, tone: 'process' },
  { id: 'permit', x: 456, y: 600, w: 150, h: 76, mono: true, tone: 'process' },
  { id: 'preBind', x: 646, y: 600, w: 150, h: 76, mono: true, tone: 'store' },
  { id: 'bind', x: 816, y: 600, w: 170, h: 76, mono: true, tone: 'k8s' },
  { id: 'nodeName', kind: 'chip', x: 1006, y: 610, w: 180, h: 56, mono: true, tone: 'ok' },

  { id: 'eQ', kind: 'edge', from: 'activeQ', to: 'preFilter', fromAt: [252, 164], via: [[272, 164], [272, 232]], toAt: [286, 232], labelAt: [350, 170] },
  { id: 'ePF', kind: 'edge', from: 'preFilter', to: 'filter', fromAt: [426, 250], toAt: [482, 250], labelAt: [454, 250] },
  { id: 'eFPost', kind: 'edge', from: 'filter', to: 'postFilter', fromAt: [1032, 232], toAt: [1040, 232], labelAt: [1113, 168] },
  { id: 'eFScore', kind: 'edge', from: 'filter', to: 'preScore', fromAt: [540, 276], via: [[540, 286], [356, 286]], toAt: [356, 330], labelAt: [400, 306] },
  { id: 'ePreS', kind: 'edge', from: 'preScore', to: 'score', fromAt: [426, 365], toAt: [482, 365], labelAt: [454, 365] },
  { id: 'eSRes', kind: 'edge', from: 'score', to: 'reserve', fromAt: [600, 526], via: [[600, 546], [361, 546]], toAt: [361, 600], labelAt: [500, 546] },
  { id: 'eRP', kind: 'edge', from: 'reserve', to: 'permit', labelAt: [446, 582] },
  { id: 'ePB', kind: 'edge', from: 'permit', to: 'preBind', labelAt: [626, 582] },
  { id: 'eBB', kind: 'edge', from: 'preBind', to: 'bind', labelAt: [806, 582] },
  { id: 'eBN', kind: 'edge', from: 'bind', to: 'nodeName', labelAt: [996, 582] },
  { id: 'eBack', kind: 'edge', from: 'postFilter', to: 'queue', fromAt: [1186, 232], via: [[1194, 232], [1194, 78], [141, 78]], toAt: [141, 96], labelAt: [700, 78], notLayer: 'preempt' },
  { id: 'ePostV', kind: 'edge', from: 'postFilter', to: 'victims', fromAt: [1113, 274], toAt: [1113, 304], layer: 'preempt' },
  { id: 'eVN', kind: 'edge', from: 'victims', to: 'nominated', fromAt: [1113, 404], toAt: [1113, 432], labelAt: [1113, 418], layer: 'preempt' },
  { id: 'eNQ', kind: 'edge', from: 'nominated', to: 'queue', fromAt: [1186, 460], via: [[1194, 460], [1194, 78], [141, 78]], toAt: [141, 96], labelAt: [700, 78], layer: 'preempt' },
];

export const spec: DiagramSpec = {
  id: 'deep.d.sched-cycle',
  title: { ru: 'Цикл планирования kube-scheduler по шагам', en: 'The kube-scheduler scheduling cycle step by step' },
  summary: {
    ru: 'Это подробная схема для тех, кто уже уверенно ставит поды на узлы и хочет знать, как планировщик устроен внутри. Вверху поля пода, которые читает планировщик. Слева очередь, дальше шаги одного цикла слева направо и сверху вниз: подготовка, фильтры, оценка с весами, резервирование и запись узла в под. Слой «Вытеснение» показывает, что происходит, когда не подошёл ни один узел.',
    en: 'This is a detailed diagram for those who already place pods on nodes with confidence and want to know how the scheduler works inside. At the top are the pod fields the scheduler reads. On the left is the queue, then the steps of one cycle left to right and top to bottom: preparation, filters, weighted scoring, reservation and writing the node into the pod. The “Preemption” layer shows what happens when no node fits.',
  },
  width: 1200,
  height: 700,
  layers: [{ id: 'preempt', label: { ru: 'Вытеснение', en: 'Preemption' } }],
  items,
  text,
  concepts: ['deep.filter-score', 'deep.preemption', 'deep.priority-class', 'deep.topology-spread', 'deep.pod-affinity'],
};
