// The living model of module 1 of course C1: «Квота тенанта».
import '../../../../deep/explainers/explainers.css';
import type { ExplainerReg } from '../../../../../core/types';
import { register } from '../../../../deep/explainers/kit';
import { BLOCK } from '../shared';
import { quotaScene } from './quota';

export const M1_SCENES = [quotaScene];

export const M1_EXPLAINERS: ExplainerReg[] = [{ ...register(quotaScene, ['cozy.tenant-quota', 'cozy.hierarchical-quota', 'cozy.pod-quota-refusal']), block: BLOCK }];
