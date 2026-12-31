// The living models of module 17 (origami in engineering). The course block
// passes ENG_EXPLAINERS to defineModule({ explainers }).
import type { ExplainerReg } from '../../../core/types';
import type { Scene } from '../../deep/explainers/kit';
import { miuraExplainer, miuraScene } from './eng-miura';
import { fairingExplainer, fairingScene } from './eng-fairing';
import { diskExplainer, diskScene } from './eng-disk';
import { stentExplainer, stentScene } from './eng-stent';
import { airbagExplainer, airbagScene } from './eng-airbag';
import { dnaExplainer, dnaScene } from './eng-dna';
import { robotExplainer, robotScene } from './eng-robot';
import { kreslingExplainer, kreslingScene } from './eng-kresling';

export const ENG_SCENES: Scene<any>[] = [fairingScene, miuraScene, diskScene, stentScene, airbagScene, dnaScene, robotScene, kreslingScene];
export const ENG_EXPLAINERS: ExplainerReg[] = [fairingExplainer, miuraExplainer, diskExplainer, stentExplainer, airbagExplainer, dnaExplainer, robotExplainer, kreslingExplainer];
