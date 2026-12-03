// deep.d.workloads — the family of workload controllers side by side:
// Deployment → ReplicaSet → interchangeable pods; StatefulSet → db-0..2 with
// stable names and a ControllerRevision; DaemonSet → one pod per node;
// CronJob → Job → a pod that runs to completion. Each column carries what the
// controller promises and what it writes into the pod. The layer «manual
// scaling» shows where kubectl scale writes.

import type { DiagramSpec, Item } from './engine/types';
import { text } from './m04-workloads.text';

const X = [16, 312, 608, 904];
const W = 280;

const items: Item[] = [];
const col = (k: string, i: number, mid: 'full' | 'side') => {
  const x = X[i];
  items.push(
    { id: `${k}Head`, x, y: 16, w: W, h: 64, tone: 'k8s', monoSub: true },
    { id: `${k}Promise`, kind: 'chip', x, y: 90, w: W, h: 44, tone: 'ok' },
    mid === 'full'
      ? { id: `${k}Mid`, x, y: 150, w: W, h: 60, tone: 'k8s', monoSub: true }
      : { id: `${k}Mid`, x: x + 100, y: 150, w: W - 100, h: 60, tone: 'store', dashed: true, monoSub: true },
    { id: `${k}Pods`, kind: 'group', x, y: 240, w: W, h: 196, tone: 'process' },
    { id: `${k}P0`, x: x + 10, y: 266, w: W - 20, h: 46, mono: true, tone: 'process' },
    { id: `${k}P1`, x: x + 10, y: 320, w: W - 20, h: 46, mono: true, tone: 'process' },
    { id: `${k}P2`, x: x + 10, y: 374, w: W - 20, h: 46, mono: true, tone: 'process', ...(k === 'cj' ? { dashed: true } : {}) },
    { id: `${k}Labels`, x, y: 456, w: W, h: 116, tone: 'user' },
    { id: `${k}Scale`, kind: 'chip', x, y: 590, w: W, h: 64, tone: 'warn', layer: 'scale' },
  );
  if (mid === 'full') {
    items.push(
      { id: `${k}EMid`, kind: 'edge', from: `${k}Head`, to: `${k}Mid`, fromAt: [x + W / 2, 80], toAt: [x + W / 2, 150], labelAt: [x + W / 2, 140] },
      { id: `${k}EPods`, kind: 'edge', from: `${k}Mid`, to: `${k}Pods`, fromAt: [x + W / 2, 210], toAt: [x + W / 2, 240] },
    );
  } else {
    items.push(
      { id: `${k}EMid`, kind: 'edge', from: `${k}Head`, to: `${k}Mid`, fromAt: [x + 190, 80], toAt: [x + 190, 150], labelAt: [x + 190, 140], dashed: true },
      { id: `${k}EPods`, kind: 'edge', from: `${k}Head`, to: `${k}Pods`, fromAt: [x + 45, 80], toAt: [x + 45, 240], labelAt: [x + 45, 225] },
    );
  }
};
col('d', 0, 'full');
col('s', 1, 'side');
col('ds', 2, 'side');
col('cj', 3, 'full');

export const spec: DiagramSpec = {
  id: 'deep.d.workloads',
  title: { ru: 'Семейство контроллеров нагрузки', en: 'The family of workload controllers' },
  summary: {
    ru: 'Четыре столбца показывают четыре контроллера, и каждый столбец читается сверху вниз: объект, который вы создаёте, его обещание, промежуточный объект, поды, которые он создаёт, и метки, которые он пишет в каждый под. Пунктирные рамки обозначают служебные записи и ещё не созданные поды. Слой «Ручное масштабирование» показывает, куда пишет команда kubectl scale.',
    en: 'Four columns are four controllers, each read from top to bottom: the object you create, its promise, the object in between, the pods it creates and the labels it writes into each pod. Dashed frames are bookkeeping records and pods not created yet. The “Manual scaling” layer shows where kubectl scale writes.',
  },
  width: 1200,
  height: 670,
  layers: [{ id: 'scale', label: { ru: 'Ручное масштабирование', en: 'Manual scaling' } }],
  items,
  text,
  concepts: ['deep.statefulset', 'deep.daemonset', 'deep.job', 'deep.cronjob', 'deep.rolling-update'],
};
