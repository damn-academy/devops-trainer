// The living model of module 3 of course C1: «Пароль в работе».
import '../../../../deep/explainers/explainers.css';
import type { ExplainerReg } from '../../../../../core/types';
import { register } from '../../../../deep/explainers/kit';
import { BLOCK } from '../shared';
import { passwordScene } from './password';

export const M3_SCENES = [passwordScene];

export const M3_EXPLAINERS: ExplainerReg[] = [{ ...register(passwordScene, ['cozy.password-rotation', 'cozy.credential']), block: BLOCK }];
