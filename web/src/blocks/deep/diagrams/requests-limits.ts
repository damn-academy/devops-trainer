// deep.d.requests-limits — a mapping table: what you write in a pod spec,
// which file or parameter of the container's cgroup it becomes, the value for
// the example (500m CPU, 128Mi request, 256Mi limit) and what happens. Below:
// the three QoS classes and the arithmetic of 500m → cpu.weight.

import type { DiagramSpec, Item } from './engine/types';
import { text } from './requests-limits.text';

export const ROWS = ['cpuReq', 'cpuLim', 'memLim', 'memReq', 'pids', 'oom', 'slice', 'memMin', 'memHigh'] as const;
const COLS = [
  { x: 8, w: 240, mono: true },
  { x: 248, w: 230, mono: true },
  { x: 478, w: 230, mono: true },
  { x: 708, w: 484, mono: false },
];
const Y0 = 46;
const RH = 52;

const items: Item[] = [];
COLS.forEach((c, j) => items.push({ id: `h${j}`, kind: 'head', x: c.x, y: 10, w: c.w, h: 36, tone: 'k8s' }));
/** Rows whose value kubelet writes only with the MemoryQoS feature gate (alpha, off by default). */
const QOS_ROWS = new Set(['memMin', 'memHigh']);
ROWS.forEach((r, i) =>
  COLS.forEach((c, j) => {
    const cell = { kind: 'cell' as const, x: c.x, y: Y0 + i * RH, w: c.w, h: RH, mono: c.mono, tone: j === 0 ? ('k8s' as const) : ('cgroup' as const) };
    if (QOS_ROWS.has(r) && j >= 2) {
      items.push({ ...cell, id: `${r}.${j}`, notLayer: 'memqos' }, { ...cell, id: `${r}.${j}q`, layer: 'memqos', dashed: true });
    } else items.push({ ...cell, id: `${r}.${j}` });
  }),
);
items.push(
  { id: 'qosG', x: 8, y: 538, w: 388, h: 112, tone: 'k8s' },
  { id: 'qosB', x: 406, y: 538, w: 388, h: 112, tone: 'k8s' },
  { id: 'qosE', x: 804, y: 538, w: 388, h: 112, tone: 'k8s' },
  { id: 'formula', x: 8, y: 664, w: 1184, h: 84, monoSub: true, tone: 'cgroup' },
);

export const spec: DiagramSpec = {
  id: 'deep.d.requests-limits',
  title: { ru: 'Во что kubelet превращает requests и limits', en: 'What kubelet turns requests and limits into' },
  summary: {
    ru: 'Каждая строка таблицы читается слева направо: поле в описании контейнера, файл контрольной группы или параметр процесса, значение для примера и то, что из этого следует. Две нижние строки показывают memory.min и memory.high: по умолчанию kubelet их не пишет, а значения, которые он запишет с функцией MemoryQoS, показывает слой «С включённым MemoryQoS». Ниже три класса QoS и расчёт веса процессора для 500m.',
    en: 'Read each row from left to right: the field in the container spec, the control group file or process setting, the value for the example and what follows from it. The two bottom rows show memory.min and memory.high: by default kubelet does not write them, and the layer “With MemoryQoS enabled” shows the values it writes with the MemoryQoS feature. Below are the three QoS classes and the arithmetic of the CPU weight for 500m.',
  },
  layers: [{ id: 'memqos', label: { ru: 'С включённым MemoryQoS', en: 'With MemoryQoS enabled' } }],
  width: 1200,
  height: 760,
  items,
  text,
};
