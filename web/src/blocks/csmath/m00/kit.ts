// Small helpers of module 0: a quiz in the middle of a lesson (the «why is
// this step right?» question of a worked example) and the sources only this
// module uses, each opened and recorded in foundations/math/build/log-w1-a.md.

import type { QuizItem, Section, SourceLink } from '../../../core/types';

/** A quiz in the practice part of a lesson, not its exit quiz. */
export const check = (id: string, items: QuizItem[]): Section => ({ id, kind: 'quiz', step: 'practice', items });

const s = (title: string, url: string): SourceLink => ({ title, url });

export const M0 = {
  napier: s('MacTutor History of Mathematics: John Napier', 'https://mathshistory.st-andrews.ac.uk/Biographies/Napier/'),
  burgi: s('MacTutor History of Mathematics: Jost Bürgi', 'https://mathshistory.st-andrews.ac.uk/Biographies/Burgi/'),
  oughtred: s('MacTutor History of Mathematics: William Oughtred', 'https://mathshistory.st-andrews.ac.uk/Biographies/Oughtred/'),
  e: s('MacTutor History of Mathematics: The number e', 'https://mathshistory.st-andrews.ac.uk/HistTopics/e/'),
  ieee754: s('IEEE 754-1985 IEEE Standard for Binary Floating-Point Arithmetic', 'https://standards.ieee.org/ieee/754/993'),
};
