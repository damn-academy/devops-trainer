// Small helpers of module 5 and the sources only modules 5 and 6 use, each
// opened and recorded in foundations/math/build/log-w2-a.md.

import type { QuizItem, Section, SourceLink } from '../../../core/types';

/** A quiz in the practice part of a lesson, not its exit quiz. */
export const check = (id: string, items: QuizItem[]): Section => ({ id, kind: 'quiz', step: 'practice', items });

const s = (title: string, url: string): SourceLink => ({ title, url });

export const NTS = {
  elementsVII1: s('Euclid. Elements, Book VII, Propositions 1–2 (ed. D. E. Joyce, Clark University)', 'https://mathcs.clarku.edu/~djoyce/elements/bookVII/propVII2.html'),
  elementsVII30: s('Euclid. Elements, Book VII, Proposition 30 (ed. D. E. Joyce)', 'https://mathcs.clarku.edu/~djoyce/elements/bookVII/propVII30.html'),
  elementsIX20: s('Euclid. Elements, Book IX, Proposition 20 (ed. D. E. Joyce)', 'https://mathcs.clarku.edu/~djoyce/elements/bookIX/propIX20.html'),
  mactutorEuclid: s('MacTutor History of Mathematics: Euclid of Alexandria', 'https://mathshistory.st-andrews.ac.uk/Biographies/Euclid/'),
  mactutorEratosthenes: s('MacTutor History of Mathematics: Eratosthenes of Cyrene', 'https://mathshistory.st-andrews.ac.uk/Biographies/Eratosthenes/'),
  mactutorNicomachus: s('MacTutor History of Mathematics: Nicomachus of Gerasa', 'https://mathshistory.st-andrews.ac.uk/Biographies/Nicomachus/'),
  mactutorPrimes: s('MacTutor History of Mathematics: Prime numbers', 'https://mathshistory.st-andrews.ac.uk/HistTopics/Prime_numbers/'),
  mactutorLame: s('MacTutor History of Mathematics: Gabriel Lamé', 'https://mathshistory.st-andrews.ac.uk/Biographies/Lame/'),
  dupre: s('Dupré A. Sur le nombre des divisions à effectuer pour obtenir le plus grand commun diviseur… Journal de mathématiques pures et appliquées 11 (1846), p. 41', 'https://www.numdam.org/item/JMPA_1846_1_11__41_0/'),
  pythonPow: s('Python documentation: Built-in functions — pow', 'https://docs.python.org/3/library/functions.html#pow'),
  sunzi: s('MacTutor History of Mathematics: Sun Zi', 'https://mathshistory.st-andrews.ac.uk/Biographies/Sun_Zi/'),
  gaussSymbols: s('MacTutor: Earliest Uses of Symbols of Number Theory (Gauss, Disquisitiones Arithmeticae, 1801)', 'https://mathshistory.st-andrews.ac.uk/Miller/mathsym/nth/'),
  golombFermat: s('Golomb S. W. Combinatorial Proof of Fermat’s “Little” Theorem. American Mathematical Monthly 63:10 (1956), 718', 'https://doi.org/10.2307/2309563'),
  pengelley: s('Pengelley D. How did Fermat discover his theorem? arXiv:2502.11165', 'https://arxiv.org/abs/2502.11165'),
  eulerE54: s('Euler L. Theorematum quorundam ad numeros primos spectantium demonstratio (E54, 1741), Euler Archive', 'https://scholarlycommons.pacific.edu/euler-works/54/'),
  algs4hash: s('Sedgewick R., Wayne K. Algorithms, 4th ed., §3.4 Hash Tables', 'https://algs4.cs.princeton.edu/34hash/'),
};
