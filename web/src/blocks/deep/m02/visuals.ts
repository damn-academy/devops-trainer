// Living models (deep.*) and structural diagrams (deep.d.*) of module 2.
import type { ExplainerReg } from '../../../core/types';
import { register } from '../explainers/kit';
import { diagramExplainer } from '../diagrams/engine/render';
import { kubeletSyncScene } from './explainers/kubelet-sync';
import { podLifeScene } from './explainers/pod-life';
import { podOrderScene } from './explainers/pod-order';
import { spec as podConfig } from './diagrams/pod-config';
import { spec as debug } from './diagrams/debug';

export const M02_EXPLAINERS: ExplainerReg[] = [
  register(kubeletSyncScene, ['deep.static-pod', 'deep.sandbox']),
  register(podLifeScene, ['deep.backoff', 'deep.liveness']),
  register(podOrderScene, ['deep.init-container', 'deep.sidecar', 'deep.prestop']),
];
export const M02_DIAGRAMS: ExplainerReg[] = [podConfig, debug].map(diagramExplainer);
export const M02_VISUALS: ExplainerReg[] = [...M02_EXPLAINERS, ...M02_DIAGRAMS];
