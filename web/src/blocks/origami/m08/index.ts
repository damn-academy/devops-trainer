// Module 8 «Модульные многогранники»: lessons, quiz bank, exam, concepts,
// sources, the live model `origami.m08.solids`, and the package's models (the
// `modular` category except the kusudamas of module 3) and units. The course
// index blocks/origami/index.ts appends each of these lists with one line.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, Lesson, QuizItem, WidgetReg } from '../../../core/types';
import type { ModelDef } from '../../../engine/fold/types';
import { lazyWidget } from '../../../engine/v86/lazy';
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
import { cardCorner4 } from '../models/modular/card-corner-4';
import { cardCube6 } from '../models/modular/card-cube-6';
import { cardCubeCovered12 } from '../models/modular/card-cube-covered-12';
import { cardDomino2 } from '../models/modular/card-domino-2';
import { cardMenger1 } from '../models/modular/card-menger-1';
import { cardTower3 } from '../models/modular/card-tower-3';
import { platonicCube } from '../models/modular/platonic-cube';
import { platonicDodecahedron } from '../models/modular/platonic-dodecahedron';
import { platonicIcosahedron } from '../models/modular/platonic-icosahedron';
import { platonicOctahedron } from '../models/modular/platonic-octahedron';
import { platonicTetrahedron } from '../models/modular/platonic-tetrahedron';
import { sonobeBall90 } from '../models/modular/sonobe-ball-90';
import { sonobeBipyramid9 } from '../models/modular/sonobe-bipyramid-9';
import { sonobeCube6 } from '../models/modular/sonobe-cube-6';
import { sonobeGyroelongatedBipyramid24 } from '../models/modular/sonobe-gyroelongated-bipyramid-24';
import { sonobeIcosahedron30 } from '../models/modular/sonobe-icosahedron-30';
import { sonobeJewel3 } from '../models/modular/sonobe-jewel-3';
import { sonobeOctahedron12 } from '../models/modular/sonobe-octahedron-12';
import { sonobePentagonalBipyramid15 } from '../models/modular/sonobe-pentagonal-bipyramid-15';
import { sonobeSnubDisphenoid18 } from '../models/modular/sonobe-snub-disphenoid-18';
import { sonobeTetrahedron6 } from '../models/modular/sonobe-tetrahedron-6';
import { sonobeTriaugmentedPrism21 } from '../models/modular/sonobe-triaugmented-prism-21';
import { stellaOctangula } from '../models/modular/stella-octangula';
import { EXAM_M08 } from './exam';
import { FINAL, FINAL_QUIZ } from './final';
import { L1, L1_QUIZ } from './l1-platonic';
import { L2, L2_QUIZ } from './l2-euler';
import { L3, L3_QUIZ } from './l3-business-card';
import { L4, L4_QUIZ } from './l4-three-colouring';
import { L5, L5_QUIZ } from './l5-stellation';
import { M08_LABS } from './labs';

export { M08_CONCEPTS } from './concepts';
export { M08_SOURCES } from './sources';

export const M08_LESSONS: Lesson[] = [L1, L2, L3, L4, L5, ...M08_LABS, FINAL];
export const M08_QUIZ: QuizItem[] = [...L1_QUIZ, ...L2_QUIZ, ...L3_QUIZ, ...L4_QUIZ, ...L5_QUIZ, ...FINAL_QUIZ];
export const M08_EXAMS: Exam[] = [EXAM_M08];

export const M08_MODULE: CourseModule = {
  title: bi('Модуль 8. Модульные многогранники', 'Module 8. Modular polyhedra'),
  lessons: M08_LESSONS.map((l) => l.id),
  exam: EXAM_M08.id,
};

export const M08_WIDGETS: WidgetReg[] = [lazyWidget('origami.m08.solids', async () => (await import('./solids/widget')).mountSolids)];

/** The units of package P4 (the Sonobe unit belongs to P2). */
export const M08_UNITS: ModelDef[] = [businessCard, cardJoint, face3, face4, face5, face6, clip];

/** The 29 models of the `modular` category built by package P4. */
export const M08_MODELS: ModelDef[] = [archimedeanCuboctahedron, archimedeanIcosidodecahedron, archimedeanRhombicuboctahedron, archimedeanTruncatedIcosahedron, archimedeanTruncatedOctahedron, archimedeanTruncatedTetrahedron, cardCorner4, cardCube6, cardCubeCovered12, cardDomino2, cardMenger1, cardTower3, platonicCube, platonicDodecahedron, platonicIcosahedron, platonicOctahedron, platonicTetrahedron, sonobeBall90, sonobeBipyramid9, sonobeCube6, sonobeGyroelongatedBipyramid24, sonobeIcosahedron30, sonobeJewel3, sonobeOctahedron12, sonobePentagonalBipyramid15, sonobeSnubDisphenoid18, sonobeTetrahedron6, sonobeTriaugmentedPrism21, stellaOctangula];
