// Sources of module 11 «Криволинейные складки». Every link was opened while
// the module was written (31.12.2026) and the claim it supports was checked
// on the page; titles are in the language of the source. No Russian source
// covers curved-crease folding, so the Russian lists reuse the English papers
// next to the two Russian Wikipedia articles.

import type { SourceLink, Sources } from '../../../core/types';

export const M11 = {
  // The Demaines' history of curved-crease sculpture: the Bauhaus course of
  // Josef Albers in 1927–1928 (concentric circles and the hypar), Black
  // Mountain College, Irene Schawinsky, Thoki Yenn, Kasahara, Huffman since at
  // least 1976, Ron Resch.
  curvedHistory: { title: 'Curved-Crease Sculpture: History — Erik Demaine', url: 'https://erikdemaine.org/curved/history/' },
  curvedHome: { title: 'Curved-Crease Sculpture — Erik and Martin Demaine', url: 'https://erikdemaine.org/curved/' },
  // «Computational Origami», three pieces of elephant hide paper joining two
  // to three full circles; MoMA permanent collection; shown in «Design and the
  // Elastic Mind», 24.02–12.05.2008.
  moma: { title: 'Computational Origami (2008) — Erik and Martin Demaine', url: 'https://erikdemaine.org/curved/MoMA/' },
  // The hypar cannot fold with its standard creases in zero-thickness paper;
  // it folds with extra creases; the circular version is conjectured to fold;
  // «known since 1927»; Albers 1927–1928; «long conjectured, never formally
  // established» that the model approximates a hyperbolic paraboloid.
  hyparGC: {
    title: 'E. D. Demaine, M. L. Demaine, V. Hart, G. N. Price, T. Tachi. (Non)existence of Pleated Folds: How Paper Folds Between Creases. Graphs and Combinatorics 27 (3), 2011, 377–397',
    url: 'https://erikdemaine.org/papers/Hypar_GC/',
  },
  hyparArxiv: { title: '(Non)existence of Pleated Folds: How Paper Folds Between Creases — arXiv:0906.4747', url: 'https://arxiv.org/abs/0906.4747' },
  // The review: curved folding is a hybrid of folding and bending; pure bending
  // gives cones, cylinders and tangent surfaces; straight creases leave the
  // paper polyhedral; Fuchs and Tabachnikov: a drawn curve folds into a space
  // curve of higher curvature, a closed convex curve folds into a non-planar
  // one; the reflection construction (§4.2); Huffman at UCSC and in the 1970s;
  // Albers' Vorkurs 1927–1928; the MoMA pieces.
  review: {
    title: 'E. D. Demaine, M. L. Demaine, D. Koschitz, T. Tachi. Curved Crease Folding: a Review on Art, Design and Mathematics. IABSE-IASS Symposium, London, 2011',
    url: 'https://erikdemaine.org/papers/CurvedCrease_IASS2011/',
  },
  reviewPdf: { title: 'Curved Crease Folding: a Review on Art, Design and Mathematics (PDF)', url: 'https://fab.cba.mit.edu/classes/865.18/discrete/folding/CurvedCrease.pdf' },
  // A ridge in space comes from folding a drawn curve when the ridge is more
  // sharply curved than the drawn curve. Published in The American
  // Mathematical Monthly 106 (1), 1999, 27–35; the link is the authors'
  // preprint at the Max Planck Institute for Mathematics.
  fuchsTabachnikov: { title: 'D. Fuchs, S. Tabachnikov. More on Paperfolding. Preprint MPI 95-115 (The American Mathematical Monthly 106 (1), 1999, 27–35)', url: 'https://archive.mpim-bonn.mpg.de/2798/1/preprint_1995_115.pdf' },
  // The geometric relations of a folded curved crease (the drawn curve is less
  // curved than the folded one; ruling directions on the left and right).
  lens: {
    title: 'E. D. Demaine, M. L. Demaine, D. A. Huffman, D. Koschitz, T. Tachi. Characterization of Curved Creases and Rulings: Design and Analysis of Lens Tessellations — arXiv:1502.03191',
    url: 'https://arxiv.org/abs/1502.03191',
  },
  huffmanPrimer: { title: 'D. A. Huffman. Curvature and Creases: A Primer on Paper. IEEE Transactions on Computers C-25 (10), 1976, 1010–1019', url: 'https://doi.org/10.1109/TC.1976.1674542' },
  huffmanLegacy: {
    title: 'E. D. Demaine, M. L. Demaine, D. Koschitz. Reconstructing David Huffman’s Legacy in Curved-Crease Folding. Origami⁵ (OSME 2010), 39–52',
    url: 'https://erikdemaine.org/papers/Huffman_Origami5/',
  },
  huffmanNyt: { title: 'M. Wertheim. Cones, Curves, Shells, Towers: He Made Paper Jump to Life. The New York Times, 22.06.2004', url: 'https://www.theiff.org/press/NYThuffman.html' },
  huffmanWiki: { title: 'David A. Huffman — Wikipedia', url: 'https://en.wikipedia.org/wiki/David_A._Huffman' },
  developable: { title: 'Developable surface — Wikipedia', url: 'https://en.wikipedia.org/wiki/Developable_surface' },
  paraboloid: { title: 'Paraboloid (hyperbolic paraboloid) — Wikipedia', url: 'https://en.wikipedia.org/wiki/Paraboloid' },
  ruDevelopable: { title: 'Развёртывающаяся поверхность — Википедия', url: 'https://ru.wikipedia.org/wiki/Развёртывающаяся_поверхность' },
  ruParaboloid: { title: 'Параболоид — Википедия', url: 'https://ru.wikipedia.org/wiki/Параболоид' },
  origamiSimulator: { title: 'Origami Simulator — Amanda Ghassaei', url: 'https://origamisimulator.org' },
} satisfies Record<string, SourceLink>;

export const src = (en: SourceLink[], ru: SourceLink[] = []): Sources => ({ en, ru: ru.length ? ru : en });
