// Sources of the origami course (plan §14). A model names its sources by id
// in `origin.sources`; the model page shows them as links. Packages keep the
// sources of their lessons next to the lessons (m<NN>/sources.ts) and may add
// model source ids here. An id that is not listed is shown on the model page
// as plain text, and the model test reports it.

import type { SourceLink, Sources } from '../../core/types';
import { P8_MODEL_SOURCES } from './models/tessellations/sources';
import { M08_SOURCES } from './m08/sources';
import { P1_MODEL_SOURCES } from './models/traditional/sources';

export const ORIGAMI_SOURCES: Record<string, SourceLink> = {
  // The traditional models (package P1).
  ...P1_MODEL_SOURCES,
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
  'wiki-froebel-star': { title: 'Froebel star — Wikipedia', url: 'https://en.wikipedia.org/wiki/Froebel_star' },
  'wiki-pleated-hearts': { title: 'Pleated Christmas hearts — Wikipedia', url: 'https://en.wikipedia.org/wiki/Pleated_Christmas_hearts' },
  'gilad-traditional': { title: 'Traditional models — Gilad’s Origami Page', url: 'https://www.giladorigami.com/origami-database-designer/Traditional' },
  'lang-copyright': { title: 'Robert J. Lang, Copyright', url: 'https://langorigami.com/copyright/' },
  'met-open-access': { title: 'The Metropolitan Museum of Art, Open Access policy', url: 'https://www.metmuseum.org/about-the-met/policies-and-documents/open-access' },
  'wiki-sonobe': { title: 'Sonobe — Wikipedia', url: 'https://en.wikipedia.org/wiki/Sonobe' },  // Boxes and action models (P3).
  'action-origami-wiki': { title: 'Action origami — Wikipedia', url: 'https://en.wikipedia.org/wiki/Action_origami' },
  'flexagon-wiki': { title: 'Flexagon — Wikipedia', url: 'https://en.wikipedia.org/wiki/Flexagon' },
  'gardner-1956-flexagons': { title: 'Martin Gardner, “Flexagons”, Scientific American, December 1956', url: 'https://www.scientificamerican.com/article/flexagons/' },
  'gilad-envelope': { title: 'Gilad Aharoni, Gilad’s Origami Database: Envelope, Traditional', url: 'https://www.giladorigami.com/oridb.php?dbq=Envelope+Traditional' },
  'gilad-masu': { title: 'Gilad Aharoni, Gilad’s Origami Database: Masu box, Traditional', url: 'https://www.giladorigami.com/oridb.php?dbq=Masu+Traditional' },
  'gilad-masu-lid': { title: 'Gilad Aharoni, Gilad’s Origami Database: Masu box with divider and lid, Traditional', url: 'https://www.giladorigami.com/oridb.php?dbq=Masu+lid+Traditional' },
  'gilad-talking-crow': { title: 'Gilad Aharoni, Gilad’s Origami Database: Talking crow, Makoto Yamaguchi', url: 'https://www.giladorigami.com/oridb.php?dbq=Talking+crow' },
  'make-origami-star-box': { title: 'Make-Origami.com: Star Box, traditional, step-by-step instructions', url: 'https://make-origami.com/star-box' },
  'accessorigami-sanbo': { title: 'Lindy van der Merwe, Accessible Origami Project: Origami Sanbo from a Square, traditional design', url: 'https://www.accessorigami.com/2026/09/mdl0127-origami-sanbo-from-square.html' },
  'origami-me-sanbou': { title: 'Origami.me: Sanbou boxes, traditional, step-by-step instructions', url: 'https://origami.me/?p=525362' },
  'gilad-tato': { title: 'Gilad Aharoni, Gilad’s Origami Database: Pinwheel tato, Traditional', url: 'https://www.giladorigami.com/oridb.php?dbq=Tato+Traditional' },
  'nasa-cg': { title: 'NASA Glenn Research Center, Center of Gravity', url: 'https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/center-of-gravity/' },
  'nasa-cp': { title: 'NASA Glenn Research Center, Center of Pressure', url: 'https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/center-of-pressure/' },
  'paper-fortune-teller-wiki': { title: 'Paper fortune teller — Wikipedia', url: 'https://en.wikipedia.org/wiki/Paper_fortune_teller' },
  'paper-plane-wiki': { title: 'Paper plane — Wikipedia', url: 'https://en.wikipedia.org/wiki/Paper_plane' },
  'pphp-banger': { title: 'David Mitchell, Public Paperfolding History Project: The Paper Banger', url: 'https://www.origamiheaven.com/historyofthepaperbanger.htm' },
  'pphp-flapping-bird': { title: 'David Mitchell, Public Paperfolding History Project: The Flapping Bird', url: 'https://www.origamiheaven.com/historyoftheflappingbird.htm' },
  'pphp-jumping-frog': { title: 'David Mitchell, Public Paperfolding History Project: The Jumping Frog', url: 'https://www.origamiheaven.com/historyofthejumpingfrog.htm' },
  'pphp-salt-cellar': { title: 'David Mitchell, Public Paperfolding History Project: The Salt Cellar/Pepperpot', url: 'https://www.origamiheaven.com/historyofthesaltcellar.htm' },
  'pphp-windmill': { title: 'David Mitchell, Public Paperfolding History Project: The Windmill', url: 'https://www.origamiheaven.com/historyofthewindmill.htm' },
  'ru-flexagon-wiki': { title: 'Флексагон — Википедия', url: 'https://ru.wikipedia.org/wiki/%D0%A4%D0%BB%D0%B5%D0%BA%D1%81%D0%B0%D0%B3%D0%BE%D0%BD' },
  'tato-wiki': { title: '畳紙 — Wikipedia', url: 'https://ja.wikipedia.org/wiki/%E7%95%B3%E7%B4%99' },
  'pphp-whale': { title: 'The History of the Simple Whale — Public Paperfolding History Project', url: 'https://www.origamiheaven.com/historyofthesimplewhale.htm' },
  'gilad-animal-faces': { title: 'Animal faces, traditional — Gilad’s Origami Page', url: 'https://giladorigami.com/origami-database/Animal+faces+Traditional' },
  ...P8_MODEL_SOURCES,
  ...M08_SOURCES,
  'lucky-star-gross': { title: 'Gay Merrill Gross, «Chinese lucky star», Origami — Easy-to-Make Paper Creations, p. 92 — Gilad’s Origami Page', url: 'https://www.giladorigami.com/origami-database/Lucky+star+Traditional' },
  'lucky-stars-dirk': { title: 'Alexandra Dirk, «Lucky stars», The Big Origami Christmas Book, p. 115 — Gilad’s Origami Page', url: 'https://www.giladorigami.com/origami-database/Lucky+star+Traditional' },
  'wiki-kusudama': { title: 'Kusudama — Wikipedia', url: 'https://en.wikipedia.org/wiki/Kusudama' },
  'planetjune-kusudama': { title: 'June Gilbank, Kusudama flowers tutorial — PlanetJune', url: 'https://www.planetjune.com/kusudama' },
  'origami-me-cicada': { title: 'Traditional origami cicada — origami.me', url: 'https://origami.me/cicada/' },
  'pphp-kan-no-mado': { title: 'The Kan No Mado, 1845 — Public Paperfolding History Project', url: 'https://www.origamiheaven.com/historyofthekannomado.htm' },
  'loc-kayaragusa-8': { title: 'Adachi Kazuyuki, Kayaragusa, maki no 8 (斯哉等草 卷之八), c. 1845 — Library of Congress catalogue', url: 'https://lccn.loc.gov/2002536297' },
  'loc-blog-cicada': { title: 'Build a Brood of Cicadas: Origami Collections Activity — Library of Congress blog, 2024 (photograph of the cicada page)', url: 'https://blogs.loc.gov/families/2024/06/build-a-brood-of-cicadas-origami-collections-activity/' },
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
