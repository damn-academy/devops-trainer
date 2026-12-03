// deep.d.pod — a pod: the pause container creates and holds the NET, IPC and
// UTS namespaces, the application containers join them; each container has
// its own MNT and PID namespace; an emptyDir volume is mounted into two
// containers. The layer shareProcessNamespace replaces the three PID
// namespaces with one.

import type { DiagramSpec, Item } from './engine/types';
import { text } from './pod.text';

const COLS = { pause: 30, web: 450, side: 870 } as const;
const W = 300;

const items: Item[] = [
  { id: 'pod', kind: 'group', x: 10, y: 10, w: 1180, h: 640, tone: 'k8s' },
  { id: 'pauseC', x: COLS.pause, y: 70, w: W, h: 70, tone: 'k8s' },
  { id: 'webC', x: COLS.web, y: 70, w: W, h: 70, tone: 'process' },
  { id: 'sideC', x: COLS.side, y: 70, w: W, h: 70, tone: 'process' },

  { id: 'net', x: 30, y: 180, w: 1140, h: 64, tone: 'net' },
  { id: 'ipc', x: 30, y: 256, w: 1140, h: 48, tone: 'ns' },
  { id: 'uts', x: 30, y: 316, w: 1140, h: 48, tone: 'ns' },

  { id: 'pauseMnt', x: COLS.pause, y: 400, w: W, h: 64, tone: 'ns' },
  { id: 'webMnt', x: COLS.web, y: 400, w: W, h: 64, tone: 'ns' },
  { id: 'sideMnt', x: COLS.side, y: 400, w: W, h: 64, tone: 'ns' },
  { id: 'vol', x: 450, y: 490, w: 720, h: 56, tone: 'store' },

  { id: 'pausePid', x: COLS.pause, y: 570, w: W, h: 64, tone: 'ns', notLayer: 'share' },
  { id: 'webPid', x: COLS.web, y: 570, w: W, h: 64, tone: 'ns', notLayer: 'share' },
  { id: 'sidePid', x: COLS.side, y: 570, w: W, h: 64, tone: 'ns', notLayer: 'share' },
  { id: 'sharedPid', x: 30, y: 570, w: 1140, h: 64, tone: 'ns', layer: 'share' },

  { id: 'eHold', kind: 'edge', from: 'pauseC', to: 'net', tone: 'k8s' },
  { id: 'eJoinWeb', kind: 'edge', from: 'webC', to: 'net', fromAt: [600, 140], toAt: [600, 180], tone: 'net' },
  { id: 'eJoinSide', kind: 'edge', from: 'sideC', to: 'net', fromAt: [1020, 140], toAt: [1020, 180], tone: 'net' },
  { id: 'eLocal', kind: 'edge', from: 'sideC', to: 'webC', tone: 'net' },
  { id: 'eVolWeb', kind: 'edge', from: 'webMnt', to: 'vol', fromAt: [600, 464], toAt: [600, 490], tone: 'store' },
  { id: 'eVolSide', kind: 'edge', from: 'sideMnt', to: 'vol', fromAt: [1020, 464], toAt: [1020, 490], tone: 'store' },
];

export const spec: DiagramSpec = {
  id: 'deep.d.pod',
  title: { ru: 'Под: общие и свои пространства имён', en: 'A pod: shared and own namespaces' },
  summary: {
    ru: 'Вверху три контейнера пода: pause и два контейнера с приложениями. Широкие полосы посередине — пространства имён, общие для всего пода: их создаёт и держит pause, а остальные контейнеры в них входят. Ниже у каждого контейнера свои пространства монтирования и PID и общий том. Переключатель shareProcessNamespace показывает, как меняется картина, когда под делит и пространство PID.',
    en: 'At the top are the pod’s three containers: pause and two application containers. The wide bands in the middle are namespaces shared by the whole pod: pause creates and holds them, the other containers join them. Below, each container has its own mount and PID namespaces, plus a shared volume. The shareProcessNamespace button shows what changes when the pod shares the PID namespace too.',
  },
  width: 1200,
  height: 660,
  layers: [{ id: 'share', label: { ru: 'shareProcessNamespace: true', en: 'shareProcessNamespace: true' } }],
  items,
  text,
};
