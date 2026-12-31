// The 15 models of the `tessellations` category, package P8, in course order.

import type { ModelDef } from '../../../../engine/fold/types';
import { accordion } from './accordion';
import { pleatSteps } from './pleat-steps';
import { chevron } from './chevron';
import { squareTwist } from './square-twist';
import { squareTwistSteep } from './square-twist-steep';
import { squareTwist2x2 } from './square-twist-2x2';
import { squareTwist3x3 } from './square-twist-3x3';
import { triangleTwist } from './triangle-twist';
import { hexagonTwist } from './hexagon-twist';
import { rhombusTwist } from './rhombus-twist';
import { triangleTwistTess } from './triangle-twist-tess';
import { miuraOri } from './miura-ori';
import { miuraMap } from './miura-map';
import { waterbombTess } from './waterbomb-tess';
import { waterbombTube } from './waterbomb-tube';

export const TESSELLATION_MODELS: ModelDef[] = [accordion, pleatSteps, chevron, squareTwist, squareTwistSteep, squareTwist2x2, squareTwist3x3, triangleTwist, hexagonTwist, rhombusTwist, triangleTwistTess, miuraOri, miuraMap, waterbombTess, waterbombTube];
