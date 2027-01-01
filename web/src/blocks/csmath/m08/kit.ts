// Sources of module 8, each opened and recorded in
// foundations/math/build/log-w2-a.md (phase 3).

import type { SourceLink } from '../../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const CO = {
  pascalTraite: s('Pascal B. Traité du triangle arithmétique. Paris: Guillaume Desprez, 1665 (Wikisource)', 'https://fr.wikisource.org/wiki/Trait%C3%A9_du_triangle_arithm%C3%A9tique'),
  yangHui: s('MacTutor History of Mathematics: Yang Hui', 'https://mathshistory.st-andrews.ac.uk/Biographies/Yang_Hui/'),
  jiaXian: s('MacTutor History of Mathematics: Jia Xian', 'https://mathshistory.st-andrews.ac.uk/Biographies/Jia_Xian/'),
  galton: s('Galton F. Natural Inheritance. London: Macmillan, 1889 (Internet Archive)', 'https://archive.org/details/naturalinheritan00galt_0'),
  rittaud: s('Rittaud B., Heeffer A. The Pigeonhole Principle, Two Centuries Before Dirichlet. The Mathematical Intelligencer 36 (2014), 27–29', 'https://doi.org/10.1007/s00283-013-9389-1'),
  pigeonhole: s('Wikipedia: Pigeonhole principle', 'https://en.wikipedia.org/wiki/Pigeonhole_principle'),
  hald: s('Hald A. A History of Probability and Statistics and Their Applications before 1750, ch. 18: Montmort and the Essay d’Analyse sur les Jeux de Hazard, 1708 and 1713', 'https://doi.org/10.1002/0471725161.ch18'),
  derangement: s('Wikipedia: Derangement', 'https://en.wikipedia.org/wiki/Derangement'),
  pythonComb: s('Python documentation: math.comb, math.perm and math.factorial', 'https://docs.python.org/3/library/math.html#math.comb'),
  pythonItertools: s('Python documentation: itertools — combinations, permutations, product', 'https://docs.python.org/3/library/itertools.html'),
};
