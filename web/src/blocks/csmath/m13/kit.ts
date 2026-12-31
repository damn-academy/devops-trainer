// Small helpers of module 13: a quiz in the middle of a lesson and the
// sources only this module uses, each opened and recorded in
// foundations/math/build/log-w2-b.md.

import type { QuizItem, Section, SourceLink } from '../../../core/types';

/** A quiz in the practice part of a lesson, not its exit quiz. */
export const check = (id: string, items: QuizItem[]): Section => ({ id, kind: 'quiz', step: 'practice', items });

const s = (title: string, url: string): SourceLink => ({ title, url });

export const M13 = {
  vmls: s('Boyd S., Vandenberghe L. Introduction to Applied Linear Algebra: Vectors, Matrices, and Least Squares. Cambridge University Press', 'https://web.stanford.edu/~boyd/vmls/'),
  linearSpaces: s('MacTutor History of Mathematics: Abstract linear spaces', 'https://mathshistory.st-andrews.ac.uk/HistTopics/Abstract_linear_spaces/'),
  essence: s('3Blue1Brown. Essence of linear algebra', 'https://www.youtube.com/playlist?list=PLZHQObOWTQDPD3MizzM2xVFitgF8hE_ab'),
};
