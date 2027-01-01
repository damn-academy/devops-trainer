// Module 2 «Базовые формы и журавль» of the origami course (plan §7, module
// 2): seven theory lessons with practice inline, practice lessons on
// real paper, the final lesson with the module quiz, and the module exam.

import { bi } from '../../../core/i18n';
import type { CourseModule, Exam, Lesson, QuizItem } from '../../../core/types';
import { basesIdea, BASES_IDEA_QUIZ } from './bases-idea';
import { kiteFish, KITE_FISH_QUIZ } from './kite-fish';
import { reverseFolds, REVERSE_QUIZ } from './reverse-folds';
import { preliminaryWaterbomb, PRELIM_QUIZ } from './preliminary-waterbomb';
import { squashPetal, SQUASH_PETAL_QUIZ } from './squash-petal';
import { birdBase, BIRD_QUIZ } from './bird-base';
import { frogBase, FROG_QUIZ } from './frog-base';
import { labCrane, labFrogLily, labKiteAnimals } from './labs';
import { m02Final, M02_FINAL_QUIZ } from './final';
import { M02_EXAM } from './exam';

export { M02_CONCEPTS } from './concepts';

export const M02_LESSONS: Lesson[] = [basesIdea, kiteFish, reverseFolds, preliminaryWaterbomb, squashPetal, birdBase, frogBase, labKiteAnimals, labCrane, labFrogLily, m02Final];
export const M02_QUIZ: QuizItem[] = [...BASES_IDEA_QUIZ, ...KITE_FISH_QUIZ, ...REVERSE_QUIZ, ...PRELIM_QUIZ, ...SQUASH_PETAL_QUIZ, ...BIRD_QUIZ, ...FROG_QUIZ, ...M02_FINAL_QUIZ];
export const M02_EXAMS: Exam[] = [M02_EXAM];

export const M02_MODULE: CourseModule = {
  title: bi('Модуль 2. Базовые формы и журавль', 'Module 2. Bases and the crane'),
  lessons: M02_LESSONS.map((l) => l.id),
  exam: M02_EXAM.id,
};
