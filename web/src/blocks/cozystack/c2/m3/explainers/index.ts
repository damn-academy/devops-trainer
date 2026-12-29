// The living model of module 3 of course C2: «Квота в три уровня».
import '../../../../deep/explainers/explainers.css';
import '../../explainers.css';
import type { ExplainerReg } from '../../../../../core/types';
import { register } from '../../../../deep/explainers/kit';
import { BLOCK } from '../../shared';
import { levelsScene } from './levels';

export const M3_EXPLAINERS: ExplainerReg[] = [{ ...register(levelsScene, ['cozy.quota-pool']), block: BLOCK }];
