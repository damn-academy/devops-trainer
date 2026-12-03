// Structural diagrams of the deep course (ids deep.d.*). Each one is an
// explainer with a custom mount, so a lesson places it as
//   { kind: 'explainer', id: '…', explainer: 'deep.d.pod' }
// and it opens on its own at #/explainer/deep.d.pod for presenting.

import { diagramExplainer } from './engine/render';
import type { DiagramSpec } from './engine/types';
import { processNs } from './process-ns';

export const specs: DiagramSpec[] = [processNs];

export const diagrams = specs.map(diagramExplainer);
