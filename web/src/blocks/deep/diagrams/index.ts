// Structural diagrams of the deep course (ids deep.d.*). Each one is an
// explainer with a custom mount, so a lesson places it as
//   { kind: 'explainer', id: '…', explainer: 'deep.d.pod' }
// and it opens on its own at #/explainer/deep.d.pod for presenting.
// Every `<name>.ts` next to this file exports `spec`; its words are in `<name>.text.ts`.

import { diagramExplainer } from './engine/render';
import type { DiagramSpec } from './engine/types';

/** The order of the course; diagrams not listed here follow in file order. */
const ORDER = [
  'deep.d.process-ns',
  'deep.d.ns-types',
  'deep.d.pid-tree',
  'deep.d.pid1',
  'deep.d.pod',
  'deep.d.mount-ns',
  'deep.d.overlay',
  'deep.d.shared-kernel',
  'deep.d.userns',
  'deep.d.cgroup-tree',
  'deep.d.requests-limits',
  'deep.d.netns',
  'deep.d.netfilter',
  'deep.d.runtime',
  'deep.d.bundle',
  'deep.d.security',
  'deep.d.by-hand',
  'deep.d.api-object',
  'deep.d.control-plane',
  'deep.d.csi',
  'deep.d.access-chain',
  'deep.d.api-extension',
  'deep.d.operator',
];

const files = import.meta.glob<{ spec: DiagramSpec }>(['./*.ts', '!./*.text.ts', '!./*.test.ts', '!./index.ts'], { eager: true });
const rank = (id: string) => (ORDER.includes(id) ? ORDER.indexOf(id) : ORDER.length);

export const specs: DiagramSpec[] = Object.values(files)
  .map((m) => m.spec)
  .filter(Boolean)
  .sort((a, b) => rank(a.id) - rank(b.id));

export const diagrams = specs.map(diagramExplainer);
