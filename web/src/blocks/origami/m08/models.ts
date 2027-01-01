// The models of module 8 as a list, for the fold tests. The module itself
// (index.ts) does not import them: a lesson names a model by id and the fold
// widgets load its file on demand (engine/fold/models.ts), so the course code
// carries no model file.

import type { ModelDef } from '../../../engine/fold/types';
import { businessCard } from '../models/units/business-card';
import { cardJoint } from '../models/units/card-joint';
import { clip } from '../models/units/clip';
import { face3 } from '../models/units/face-3';
import { face4 } from '../models/units/face-4';
import { face5 } from '../models/units/face-5';
import { face6 } from '../models/units/face-6';
import { archimedeanCuboctahedron } from '../models/modular/archimedean-cuboctahedron';
import { archimedeanIcosidodecahedron } from '../models/modular/archimedean-icosidodecahedron';
import { archimedeanRhombicuboctahedron } from '../models/modular/archimedean-rhombicuboctahedron';
import { archimedeanTruncatedIcosahedron } from '../models/modular/archimedean-truncated-icosahedron';
import { archimedeanTruncatedOctahedron } from '../models/modular/archimedean-truncated-octahedron';
import { archimedeanTruncatedTetrahedron } from '../models/modular/archimedean-truncated-tetrahedron';
import { cardCube6 } from '../models/modular/card-cube-6';
import { cardCorner4 } from '../models/modular/card-corner-4';
import { cardCubeCovered12 } from '../models/modular/card-cube-covered-12';
import { cardDomino2 } from '../models/modular/card-domino-2';
import { cardMenger1 } from '../models/modular/card-menger-1';
import { cardTower3 } from '../models/modular/card-tower-3';
import { platonicCube } from '../models/modular/platonic-cube';
import { platonicDodecahedron } from '../models/modular/platonic-dodecahedron';
import { platonicIcosahedron } from '../models/modular/platonic-icosahedron';
import { platonicOctahedron } from '../models/modular/platonic-octahedron';
import { platonicTetrahedron } from '../models/modular/platonic-tetrahedron';
import { prismHexagonal } from '../models/modular/prism-hexagonal';
import { sonobeBall90 } from '../models/modular/sonobe-ball-90';
import { sonobeBipyramid9 } from '../models/modular/sonobe-bipyramid-9';
import { sonobeCube6 } from '../models/modular/sonobe-cube-6';
import { sonobeGyroelongatedBipyramid24 } from '../models/modular/sonobe-gyroelongated-bipyramid-24';
import { sonobeIcosahedron30 } from '../models/modular/sonobe-icosahedron-30';
import { sonobeJewel3 } from '../models/modular/sonobe-jewel-3';
import { sonobeOctahedron12 } from '../models/modular/sonobe-octahedron-12';
import { sonobePentagonalBipyramid15 } from '../models/modular/sonobe-pentagonal-bipyramid-15';
import { sonobeSnubDisphenoid18 } from '../models/modular/sonobe-snub-disphenoid-18';
import { sonobeTriaugmentedPrism21 } from '../models/modular/sonobe-triaugmented-prism-21';
import { stellaOctangula } from '../models/modular/stella-octangula';

/** The units of package P4 (the Sonobe unit belongs to P2). */
export const M08_UNITS: ModelDef[] = [businessCard, cardJoint, face3, face4, face5, face6, clip];

/** The models of the `modular` category built by package P4. */
export const M08_MODELS: ModelDef[] = [archimedeanCuboctahedron, archimedeanIcosidodecahedron, archimedeanRhombicuboctahedron, archimedeanTruncatedIcosahedron, archimedeanTruncatedOctahedron, archimedeanTruncatedTetrahedron, cardCube6, cardCorner4, cardCubeCovered12, cardDomino2, cardMenger1, cardTower3, platonicCube, platonicDodecahedron, platonicIcosahedron, platonicOctahedron, platonicTetrahedron, prismHexagonal, sonobeBall90, sonobeBipyramid9, sonobeCube6, sonobeGyroelongatedBipyramid24, sonobeIcosahedron30, sonobeJewel3, sonobeOctahedron12, sonobePentagonalBipyramid15, sonobeSnubDisphenoid18, sonobeTriaugmentedPrism21, stellaOctangula];
