// Module 10 «Графы» (plan §5, module 10): nine theory lessons, the problems
// book, the proof workshop, the lab «Графы в коде», the final lesson, the
// exam and seven living models. blocks/csmath/index.ts collects these exports
// by their suffixes.

import { bi } from '../../../core/i18n';
import type { CourseModule, ExplainerReg, Lesson, QuizItem } from '../../../core/types';
import { scene } from '../shared';
import { colScene } from './coloring';
import { cgScene } from './concepts-model';
import { M10_EXAM, M10_EXAMS } from './exam';
import { gsScene } from './gale-shapley';
import { kbScene } from './konigsberg';
import { krScene } from './kruskal';
import { EULER, GRAPHS, PATHS } from './l1';
import { COLORING, MATCHINGS, TREES } from './l2';
import { ADJACENCY, DAG, PLANAR } from './l3';
import { FINAL_LESSON, LAB_LESSON, PROBLEMS_LESSON, PROOFS_LESSON } from './practice';
import { M10_PROOFS } from './proofs';
import { sandboxScene } from './sandbox';
import { M10_TASKS } from './tasks';
import { unScene } from './untangle';

export const M10_LESSONS: Lesson[] = [GRAPHS, PATHS, EULER, TREES, COLORING, MATCHINGS, PLANAR, DAG, ADJACENCY, PROBLEMS_LESSON, PROOFS_LESSON, LAB_LESSON, FINAL_LESSON];

export const M10_MODULE: CourseModule = {
  title: bi('Модуль 10. Графы', 'Module 10. Graphs'),
  lessons: M10_LESSONS.map((l) => l.id),
  exam: M10_EXAM.id,
};

export const M10_EXPLAINERS: ExplainerReg[] = [
  scene(sandboxScene, ['csmath.graph', 'csmath.degree', 'csmath.handshake-lemma']),
  scene(kbScene, ['csmath.euler-path']),
  scene(krScene, ['csmath.mst', 'csmath.spanning-tree']),
  scene(colScene, ['csmath.coloring', 'csmath.bipartite']),
  scene(gsScene, ['csmath.stable-matching']),
  scene(unScene, ['csmath.planar-graph', 'csmath.euler-formula']),
  scene(cgScene, ['csmath.topological-sort', 'csmath.dag']),
];

/** Quiz items live inside the lessons; the module has no separate bank. */
export const M10_QUIZ: QuizItem[] = [];

export { M10_EXAMS, M10_PROOFS, M10_TASKS };
