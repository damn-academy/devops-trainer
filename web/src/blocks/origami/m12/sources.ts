// Sources of module 12 (plan §14). Russian lessons cite the same primary
// sources: there is no Russian edition of the books, and the Russian
// Wikipedia has no articles on the theorems of Maekawa and Kawasaki.

import type { SourceLink, Sources } from '../../../core/types';

export const S12 = {
  maekawa: { title: 'Maekawa’s theorem — Wikipedia', url: 'https://en.wikipedia.org/wiki/Maekawa%27s_theorem' },
  kawasaki: { title: 'Kawasaki’s theorem — Wikipedia', url: 'https://en.wikipedia.org/wiki/Kawasaki%27s_theorem' },
  mathFolding: { title: 'Mathematics of paper folding — Wikipedia', url: 'https://en.wikipedia.org/wiki/Mathematics_of_paper_folding' },
  ruMathFolding: { title: 'Математика оригами — Википедия', url: 'https://ru.wikipedia.org/wiki/%D0%9C%D0%B0%D1%82%D0%B5%D0%BC%D0%B0%D1%82%D0%B8%D0%BA%D0%B0_%D0%BE%D1%80%D0%B8%D0%B3%D0%B0%D0%BC%D0%B8' },
  gfa: { title: 'E. D. Demaine, J. O’Rourke. Geometric Folding Algorithms: Linkages, Origami, Polyhedra. Cambridge University Press, 2007 (chapter 12)', url: 'https://erikdemaine.org/papers/GFALOP/' },
  ods: { title: 'R. J. Lang. Origami Design Secrets: Mathematical Methods for an Ancient Art, 2nd ed. CRC Press, 2011', url: 'https://langorigami.com/publication/origami-design-secrets/' },
  hull: { title: 'T. C. Hull. Origametry: Mathematical Methods in Paper Folding. Cambridge University Press, 2020', url: 'https://doi.org/10.1017/9781108778633' },
  mit6849: { title: 'MIT 6.849 Geometric Folding Algorithms (E. Demaine), lectures on flat foldability', url: 'https://courses.csail.mit.edu/6.849/' },
  bernHayes: { title: 'M. Bern, B. Hayes. The complexity of flat origami. Proceedings of SODA 1996, pp. 175–183', url: 'https://www.osti.gov/biblio/416799' },
  mapFolding: { title: 'E. M. Arkin, M. A. Bender, E. D. Demaine et al. When can you fold a map? Computational Geometry 29 (2004)', url: 'https://doi.org/10.1016/j.comgeo.2004.03.012' },
  flatFolder: { title: 'Flat-Folder — computing layer orders of crease patterns (J. Ku, MIT licence)', url: 'https://github.com/origamimagiro/flat-folder' },
  origamiSimulator: { title: 'Origami Simulator (A. Ghassaei, MIT licence)', url: 'https://origamisimulator.org' },
  huffman: { title: 'David A. Huffman — Wikipedia', url: 'https://en.wikipedia.org/wiki/David_A._Huffman' },
  miura: { title: 'Miura fold — Wikipedia', url: 'https://en.wikipedia.org/wiki/Miura_fold' },
} satisfies Record<string, SourceLink>;

export const src = (en: SourceLink[], ru: SourceLink[] = en): Sources => ({ en, ru });
