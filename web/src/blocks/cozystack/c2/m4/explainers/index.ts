// The living model of module 4 of course C2: «Права по дереву».
import '../../../../deep/explainers/explainers.css';
import '../../explainers.css';
import type { ExplainerReg } from '../../../../../core/types';
import { register } from '../../../../deep/explainers/kit';
import { BLOCK } from '../../shared';
import { treeRightsScene } from './tree-rights';

export const M4_EXPLAINERS: ExplainerReg[] = [{ ...register(treeRightsScene, ['cozy.access-inheritance']), block: BLOCK }];
