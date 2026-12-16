// The living model of module 10: the path of a request from outside to a pod
// of cluster front. It is built on the scene kit of the deep course.
import '../../../../deep/explainers/explainers.css';
import type { ExplainerReg } from '../../../../../core/types';
import { register } from '../../../../deep/explainers/kit';
import { BLOCK } from '../shared';
import { requestScene } from './request';

export const M10_SCENES = [requestScene];

export const M10_EXPLAINERS: ExplainerReg[] = [{ ...register(requestScene, ['cozy.ingress-proxied', 'cozy.tenant-ingress', 'cozy.metallb']), block: BLOCK }];
