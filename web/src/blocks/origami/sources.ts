// Sources of the origami course (plan §14). A model names its sources by id
// in `origin.sources`; the model page shows them as links. Packages keep the
// sources of their lessons next to the lessons (m<NN>/sources.ts) and may add
// model source ids here. An id that is not listed is shown on the model page
// as plain text, and the model test reports it.

import type { SourceLink, Sources } from '../../core/types';

export const ORIGAMI_SOURCES: Record<string, SourceLink> = {
  // Folding and design.
  'lang-ods': { title: 'Robert J. Lang, Origami Design Secrets, 2nd ed., CRC Press, 2011', url: 'https://langorigami.com/publication/origami-design-secrets-2nd-edition/' },
  'demaine-gfa': { title: 'Erik D. Demaine, Joseph O’Rourke, Geometric Folding Algorithms, Cambridge University Press, 2007', url: 'https://erikdemaine.org/papers/GeometricFoldingAlgorithms/' },
  'hull-origametry': { title: 'Thomas C. Hull, Origametry, Cambridge University Press, 2020', url: 'https://www.cambridge.org/9781108478724' },
  'kasahara-omnibus-1988': { title: 'Kunihiko Kasahara, Origami Omnibus, Japan Publications, 1988', url: 'https://en.wikipedia.org/wiki/Kunihiko_Kasahara' },
  'randlett-1961': { title: 'Samuel Randlett, The Art of Origami, 1961', url: 'https://en.wikipedia.org/wiki/Yoshizawa%E2%80%93Randlett_system' },
  'harbin-1956': { title: 'Robert Harbin, Paper Magic, 1956; Secrets of Origami, 1963', url: 'https://en.wikipedia.org/wiki/Robert_Harbin' },
  'lang-axioms': { title: 'Robert J. Lang, Huzita–Justin axioms', url: 'https://langorigami.com/article/huzita-justin-axioms/' },
  'mit-6849': { title: 'MIT 6.849 Geometric Folding Algorithms (Erik Demaine)', url: 'https://courses.csail.mit.edu/6.849/' },
  // Mathematics.
  'wiki-huzita': { title: 'Huzita–Hatori axioms — Wikipedia', url: 'https://en.wikipedia.org/wiki/Huzita%E2%80%93Hatori_axioms' },
  'wiki-kawasaki': { title: 'Kawasaki’s theorem — Wikipedia', url: 'https://en.wikipedia.org/wiki/Kawasaki%27s_theorem' },
  'wiki-maekawa': { title: 'Maekawa’s theorem — Wikipedia', url: 'https://en.wikipedia.org/wiki/Maekawa%27s_theorem' },
  'bern-hayes-1996': { title: 'M. Bern, B. Hayes, The complexity of flat origami, SODA 1996', url: 'https://dl.acm.org/doi/10.5555/313852.314040' },
  foldcut: { title: 'E. Demaine, M. Demaine, A. Lubiw, Folding and cutting paper, 1998', url: 'https://erikdemaine.org/foldcut/' },
  'arkin-map-2004': { title: 'E. Arkin, M. Bender, E. Demaine et al., When can you fold a map?, Computational Geometry 29 (2004)', url: 'https://erikdemaine.org/papers/MapFolding/' },
  'wiki-math-folding': { title: 'Mathematics of paper folding — Wikipedia', url: 'https://en.wikipedia.org/wiki/Mathematics_of_paper_folding' },
  // Software.
  'origami-simulator': { title: 'Origami Simulator (Amanda Ghassaei, MIT licence)', url: 'https://github.com/amandaghassaei/OrigamiSimulator' },
  'origami-simulator-7osme': { title: 'A. Ghassaei, E. Demaine, N. Gershenfeld, Fast, interactive origami simulation using GPU computation, 7OSME 2018', url: 'http://erikdemaine.org/papers/OrigamiSimulator_Origami7/' },
  'flat-folder': { title: 'Flat-Folder (Jason S. Ku, MIT licence)', url: 'https://github.com/origamimagiro/flat-folder' },
  fold: { title: 'FOLD file format (Erik Demaine, Jason Ku, Robert Lang, MIT licence)', url: 'https://github.com/edemaine/fold' },
  'box-pleating-studio': { title: 'Box Pleating Studio (Mu-Tsun Tsai, MIT licence)', url: 'https://github.com/MuTsunTsai/box-pleating-studio' },
  treemaker: { title: 'Robert J. Lang, TreeMaker', url: 'https://langorigami.com/article/treemaker/' },
  // Engineering.
  'wiki-miura': { title: 'Miura fold — Wikipedia', url: 'https://en.wikipedia.org/wiki/Miura_fold' },
  'jpl-solar': { title: 'Solar power, origami-style — NASA JPL', url: 'https://www.jpl.nasa.gov/news/solar-power-origami-style/' },
  'kuribayashi-2006': { title: 'K. Kuribayashi et al., Self-deployable origami stent grafts…, Materials Science and Engineering A 419 (2006) 131–137', url: 'https://doi.org/10.1016/j.msea.2005.12.016' },
  'rothemund-2006': { title: 'P. W. K. Rothemund, Folding DNA to create nanoscale shapes and patterns, Nature 440 (2006) 297–302', url: 'https://doi.org/10.1038/nature04586' },
  'felton-2014': { title: 'S. Felton, M. Tolley, E. Demaine, D. Rus, R. Wood, A method for building self-folding machines, Science 345 (2014) 644–646', url: 'https://erikdemaine.org/papers/PPR_Science2014/' },
  'wiki-lang': { title: 'Robert J. Lang — Wikipedia', url: 'https://en.wikipedia.org/wiki/Robert_J._Lang' },
  // History.
  'senbazuru-met': { title: 'Hiden senbazuru orikata, 1797 — The Metropolitan Museum of Art', url: 'https://www.metmuseum.org/art/collection/search/78714' },
  'senbazuru-commons': { title: 'Category:Hiden Senbazuru Orikata — Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/Category:Hiden_Senbazuru_Orikata' },
  'pphp-senbazuru': { title: 'Hiden Senbazuru Orikata — Public Paperfolding History Project (David Lister, John Smith)', url: 'https://origamiheaven.com/historysenbazuruorikata.htm' },
  'wiki-yoshizawa': { title: 'Akira Yoshizawa — Wikipedia', url: 'https://en.wikipedia.org/wiki/Akira_Yoshizawa' },
  'wiki-yr-system': { title: 'Yoshizawa–Randlett system — Wikipedia', url: 'https://en.wikipedia.org/wiki/Yoshizawa%E2%80%93Randlett_system' },
  'wiki-history': { title: 'History of origami — Wikipedia', url: 'https://en.wikipedia.org/wiki/History_of_origami' },
  // Origin checks and rights.
  'gilad-db': { title: 'Gilad’s Origami Page — origami database', url: 'https://www.giladorigami.com' },
  'gilad-traditional': { title: 'Traditional models — Gilad’s Origami Page', url: 'https://www.giladorigami.com/origami-database-designer/Traditional' },
  'lang-copyright': { title: 'Robert J. Lang, Copyright', url: 'https://langorigami.com/copyright/' },
  'met-open-access': { title: 'The Metropolitan Museum of Art, Open Access policy', url: 'https://www.metmuseum.org/about-the-met/policies-and-documents/open-access' },
  'wiki-sonobe': { title: 'Sonobe — Wikipedia', url: 'https://en.wikipedia.org/wiki/Sonobe' },
};

/** Other names packages use for the same sources. */
const ALIASES: Record<string, string> = {
  'gilad-database': 'gilad-db',
  'kasahara-1988': 'kasahara-omnibus-1988',
  'sonobe-wikipedia': 'wiki-sonobe',
  'sonobe-unit': 'wiki-sonobe',
};

/** The link of a source id, or undefined when the id is not listed. */
export function origamiSource(id: string): SourceLink | undefined {
  return ORIGAMI_SOURCES[id] ?? ORIGAMI_SOURCES[ALIASES[id] ?? ''];
}

const S = ORIGAMI_SOURCES;

/** The sources of the course page: the books and the programs the course is built on. */
export const ORIGAMI_COURSE_SOURCES: Sources = {
  en: [S['lang-ods'], S['demaine-gfa'], S['hull-origametry'], S['randlett-1961'], S['wiki-yr-system'], S['origami-simulator'], S['flat-folder'], S.fold, S['gilad-db']],
  ru: [S['lang-ods'], S['demaine-gfa'], S['hull-origametry'], S['randlett-1961'], S['wiki-yr-system'], S['origami-simulator'], S['flat-folder'], S.fold, S['gilad-db']],
};
