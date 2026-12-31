// Sources of module 14 (course plan §14): Robert Lang's book and papers on
// the tree method, his TreeMaker page, Demaine and O'Rourke's textbook and
// the MIT course on geometric folding. Titles are in the language of the
// source itself.

import type { SourceLink } from '../../../core/types';

export const M14_SOURCES = {
  ods: {
    title: 'Robert J. Lang, Origami Design Secrets: Mathematical Methods for an Ancient Art (A K Peters 2003; 2nd ed. CRC Press 2011)',
    url: 'https://langorigami.com/publication/origami-design-secrets/',
  },
  treemaker: { title: 'Robert J. Lang, TreeMaker', url: 'https://langorigami.com/article/treemaker/' },
  algorithm: {
    title: 'Robert J. Lang, “A computational algorithm for origami design”, Proceedings of the 12th Annual ACM Symposium on Computational Geometry, 1996, pp. 98–105',
    url: 'https://doi.org/10.1145/237218.237249',
  },
  gfa: {
    title: 'Erik D. Demaine, Joseph O’Rourke, Geometric Folding Algorithms: Linkages, Origami, Polyhedra, Cambridge University Press, 2007',
    url: 'https://www.cambridge.org/9780521857574',
  },
  mit6849: { title: 'MIT 6.849 Geometric Folding Algorithms (Erik Demaine): lectures on the tree method', url: 'https://courses.csail.mit.edu/6.849/' },
  mathFolding: { title: 'Mathematics of paper folding — Wikipedia', url: 'https://en.wikipedia.org/wiki/Mathematics_of_paper_folding' },
} satisfies Record<string, SourceLink>;
