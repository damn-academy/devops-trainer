// The living model of module 4: the way of an order. It is built on the scene
// kit of the deep course (frames, knobs, breaks, predictions, cards).
import '../../../../deep/explainers/explainers.css';
import type { ExplainerReg } from '../../../../../core/types';
import { register } from '../../../../deep/explainers/kit';
import { BLOCK } from '../../m3/shared';
import { orderScene } from './order';

export const M4_SCENES = [orderScene];

export const M4_EXPLAINERS: ExplainerReg[] = [{ ...register(orderScene, ['cozy.application', 'cozy.app-conditions', 'cozy.cloudnative-pg']), block: BLOCK }];
