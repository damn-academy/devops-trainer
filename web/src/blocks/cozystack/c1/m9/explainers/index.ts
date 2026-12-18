// The living model of module 9: two clusters side by side. It is built on the
// scene kit of the deep course (frames, knobs, breaks, predictions, cards).
import '../../../../deep/explainers/explainers.css';
import type { ExplainerReg } from '../../../../../core/types';
import { register } from '../../../../deep/explainers/kit';
import { BLOCK } from '../../m7/shared';
import { twoScene } from './two-clusters';

export const M9_SCENES = [twoScene];

export const M9_EXPLAINERS: ExplainerReg[] = [{ ...register(twoScene, ['cozy.tenant-kubernetes', 'cozy.kamaji', 'cozy.cluster-api', 'cozy.kubernetes-nodes', 'cozy.machine-health-check']), block: BLOCK }];
