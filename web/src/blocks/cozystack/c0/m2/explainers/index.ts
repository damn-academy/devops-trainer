// The living model of module 2: the layer cake of a Cozystack installation.
// It uses the living-model kit of the deep course (frame, steps, breaks,
// predictions, cards), as other courses do.
import '../../../../deep/explainers/explainers.css';
import type { ExplainerReg } from '../../../../../core/types';
import { register } from '../../../../deep/explainers/kit';
import { cakeScene } from './cake';

export const M2_SCENES = [cakeScene];

export const M2_EXPLAINERS: ExplainerReg[] = [
  { ...register(cakeScene, ['cozy.management-cluster', 'cozy.linstor', 'cozy.kubeovn-cilium', 'cozy.kubevirt']), block: 'cozystack-fundamentals' },
];
