// Small helpers of module 4 and the sources only this module uses, each
// opened and recorded in foundations/math/build/log-w1-a.md.

import type { QuizItem, Section, SourceLink } from '../../../core/types';

/** A quiz in the practice part of a lesson, not its exit quiz. */
export const check = (id: string, items: QuizItem[]): Section => ({ id, kind: 'quiz', step: 'practice', items });

const s = (title: string, url: string): SourceLink => ({ title, url });

export const M4 = {
  johnsonStory: s('Johnson W. W., Story W. E. Notes on the “15” Puzzle. American Journal of Mathematics 2:4 (1879), 397–404', 'https://www.jstor.org/stable/2369492'),
  jstorDaily: s('JSTOR Daily: The Fifteen Puzzle craze (on Slocum J., Sonneveld D. The 15 Puzzle, 2006)', 'https://daily.jstor.org/square-space-fifteen-puzzle/'),
  golomb: s('Golomb S. W. Checker Boards and Polyominoes. American Mathematical Monthly 61 (1954), 675–682', 'https://doi.org/10.2307/2307321'),
  bloch: s('Bloch J. Extra, Extra — Read All About It: Nearly All Binary Searches and Mergesorts are Broken. Google Research Blog, 2006', 'https://research.google/blog/extra-extra-read-all-about-it-nearly-all-binary-searches-and-mergesorts-are-broken/'),
};
