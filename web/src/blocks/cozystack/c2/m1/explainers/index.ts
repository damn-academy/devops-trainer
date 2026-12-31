// The living model of module 1 of course C2: «Цепочка пакетов».
import '../../../../deep/explainers/explainers.css';
import '../../explainers.css';
import type { ExplainerReg } from '../../../../../core/types';
import { register } from '../../../../deep/explainers/kit';
import { BLOCK } from '../../shared';
import { chainScene } from './chain';

export const M1_SCENES = [chainScene];

export const M1_EXPLAINERS: ExplainerReg[] = [{ ...register(chainScene, ['cozy.package-helmrelease']), block: BLOCK }];
