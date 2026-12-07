// deep.d.disruptions — every path by which a pod leaves its node, side by
// side: kubectl drain through the eviction API and the PDB check; a
// Deployment rollout, which deletes old pods directly and ignores the PDB;
// scheduler preemption; the taint-eviction controller for NoExecute taints; kubelet's
// node-pressure eviction; and the cgroup OOM killer of module 1, which is not
// an eviction at all. Each column reads top to bottom (what starts it, who
// acts, what is checked, what happens), and three chip rows compare them:
// respects the PDB, gives a grace period, the controller recreates the pod.

import type { DiagramSpec, Item, Tone } from './engine/types';
import { text } from './m04-disruptions.text';

export const PATHS = ['drain', 'rollout', 'preempt', 'taint', 'pressure', 'oom'] as const;
const W = 226;
const x = (i: number) => 12 + i * 238;
/** The answers of each path in the three comparison rows: good, partial or no. */
const ANSWERS: Record<string, ['ok' | 'warn' | 'err', 'ok' | 'warn' | 'err', 'ok' | 'warn' | 'err']> = {
  drain: ['ok', 'ok', 'ok'],
  rollout: ['err', 'ok', 'ok'],
  preempt: ['warn', 'ok', 'ok'],
  taint: ['err', 'ok', 'ok'],
  pressure: ['err', 'err', 'ok'],
  oom: ['err', 'err', 'warn'],
};

const items: Item[] = [];
PATHS.forEach((p, i) => {
  const tone: Tone = p === 'oom' ? 'cgroup' : p === 'pressure' ? 'process' : 'k8s';
  items.push(
    { id: `${p}T`, x: x(i), y: 16, w: W, h: 92, tone: 'neutral' },
    { id: `${p}M`, x: x(i), y: 124, w: W, h: 80, tone, monoSub: true },
    { id: `${p}C`, x: x(i), y: 220, w: W, h: 80, tone: 'warn' },
    { id: `${p}R`, x: x(i), y: 316, w: W, h: 96, tone: p === 'oom' ? 'err' : 'process' },
    { id: `${p}Pdb`, kind: 'chip', x: x(i), y: 428, w: W, h: 40, tone: ANSWERS[p][0] },
    { id: `${p}Grace`, kind: 'chip', x: x(i), y: 476, w: W, h: 40, tone: ANSWERS[p][1] },
    { id: `${p}Re`, kind: 'chip', x: x(i), y: 524, w: W, h: 40, tone: ANSWERS[p][2] },
  );
});

export const spec: DiagramSpec = {
  id: 'deep.d.disruptions',
  title: { ru: 'Все пути, которыми под уходит с узла', en: 'Every path by which a pod leaves its node' },
  summary: {
    ru: 'Шесть столбцов показывают шесть путей, и каждый читается сверху вниз: что запускает уход пода, кто действует, что он проверяет и что происходит с подом. Три нижних ряда сравнивают пути: уважается ли бюджет перебоев (PDB), даётся ли поду срок на завершение и создаёт ли контроллер замену. Зелёный цвет значит «да», жёлтый «частично», красный «нет».',
    en: 'Six columns show six paths, each read from top to bottom: what starts the pod’s departure, who acts, what it checks and what happens to the pod. The three bottom rows compare the paths: whether the disruption budget (PDB) is respected, whether the pod gets a grace period, and whether a controller creates a replacement. Green means yes, yellow partly, red no.',
  },
  width: 1440,
  height: 576,
  fitNarrow: true,
  items,
  text,
  concepts: ['deep.pdb', 'deep.drain', 'deep.eviction-api', 'deep.preemption', 'deep.node-pressure', 'deep.cgroup'],
};
