// The 15 models of the `geometric` category, package P8, in course order.

import type { ModelDef } from '../../../../engine/fold/types';
import { radialFan } from './radial-fan';
import { flatVertex } from './flat-vertex';
import { umbrella } from './umbrella';
import { starCut } from './star-cut';
import { crossCut } from './cross-cut';
import { curvedArc } from './curved-arc';
import { curvedPleats } from './curved-pleats';
import { curvedLens } from './curved-lens';
import { shell } from './shell';
import { hypar } from './hypar';
import { hyparPentagon } from './hypar-pentagon';
import { hyparHexagon } from './hypar-hexagon';
import { concentricCircles } from './concentric-circles';
import { yoshimura } from './yoshimura';
import { kresling } from './kresling';

export const GEOMETRIC_MODELS: ModelDef[] = [radialFan, flatVertex, umbrella, starCut, crossCut, curvedArc, curvedPleats, curvedLens, shell, hypar, hyparPentagon, hyparHexagon, concentricCircles, yoshimura, kresling];
