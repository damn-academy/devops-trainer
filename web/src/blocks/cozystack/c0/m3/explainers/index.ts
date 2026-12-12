// The living model of module 3: the tenant tree. It is built on the scene kit
// of the deep course (frames, knobs, breaks, predictions, cards).
import '../../../../deep/explainers/explainers.css';
import type { ExplainerReg } from '../../../../../core/types';
import { register } from '../../../../deep/explainers/kit';
import { BLOCK } from '../shared';
import { treeScene } from './tree';

export const M3_SCENES = [treeScene];

export const M3_EXPLAINERS: ExplainerReg[] = [{ ...register(treeScene, ['cozy.tenant', 'cozy.inherited-service']), block: BLOCK }];
