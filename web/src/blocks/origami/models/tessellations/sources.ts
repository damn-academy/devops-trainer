// Sources named by `origin.sources` in the models of package P8. Each was
// opened and checked on 31.12.2026. They go into the course-wide list
// `blocks/origami/sources.ts` (P0) one line each; until then the ids are
// resolved from here.

import type { SourceLink } from '../../../../core/types';

export const P8_MODEL_SOURCES: Record<string, SourceLink> = {
  'lang-twists': {
    title: 'Robert J. Lang, Twists, Tilings, and Tessellations: Mathematical Methods for Geometric Origami (CRC Press)',
    url: 'https://langorigami.com/publication/twists-tilings-and-tessellations-mathematical-methods-for-geometric-origami/',
  },
  'huffman-tess': {
    title: 'E. D. Demaine, M. L. Demaine, D. A. Koschitz, "Reconstructing David Huffman’s Origami Tessellations", Journal of Mechanical Design (2013)',
    url: 'https://erikdemaine.org/papers/HuffmanTess_JMD2013/',
  },
  'miura-fold': { title: 'Miura fold — Wikipedia', url: 'https://en.wikipedia.org/wiki/Miura_fold' },
  'lens-2015': {
    title: 'E. D. Demaine, M. L. Demaine, D. A. Huffman, D. Koschitz, T. Tachi, Characterization of Curved Creases and Rulings: Design and Analysis of Lens Tessellations, arXiv:1502.03191 (2015)',
    url: 'https://arxiv.org/abs/1502.03191',
  },
  'jaxa-sfu': { title: 'Space Flyer Unit (SFU) — ISAS/JAXA', url: 'https://www.isas.jaxa.jp/en/missions/spacecraft/past/sfu.html' },
  'yoshimura-1955': {
    title: 'Y. Yoshimura, "On the mechanism of buckling of a circular cylindrical shell under axial compression", NACA TM 1390 (1955)',
    url: 'https://ntrs.nasa.gov/citations/19930093840',
  },
  'yoshimura-buckling': { title: 'Yoshimura buckling — Wikipedia', url: 'https://en.wikipedia.org/wiki/Yoshimura_buckling' },
  'kresling-2020': {
    title: 'B. Kresling, "The fifth fold: complex symmetries in Kresling-origami patterns", Symmetry: Culture and Science 31 (2020)',
    url: 'https://dx.doi.org/10.26830/symmetry_2020_4_403',
  },
  'pleated-folds': {
    title: 'E. D. Demaine, M. L. Demaine, V. Hart, G. N. Price, T. Tachi, "(Non)existence of Pleated Folds: How Paper Folds Between Creases" (arXiv:0906.4747)',
    url: 'https://arxiv.org/abs/0906.4747',
  },
  'curved-crease-2008': {
    title: 'D. Koschitz, E. D. Demaine, M. L. Demaine, "Curved Crease Origami", Advances in Architectural Geometry (2008)',
    url: 'https://erikdemaine.org/papers/CurvedCrease_AAG2008/',
  },
  'foldcut': { title: 'Erik Demaine, Fold-and-Cut', url: 'https://erikdemaine.org/foldcut/' },
  'math-folding': { title: 'Mathematics of paper folding — Wikipedia', url: 'https://en.wikipedia.org/wiki/Mathematics_of_paper_folding' },
};
