// Sources of the course csmath (plan §15). Every lesson lists its own
// sources; this file names the ones several lessons share, so a link is
// written once. A link enters this file only after the package that uses it
// has opened it; plan entries marked «сверить» are checked against the
// primary source first (build/log-<package>.md records how).

import type { SourceLink, Sources } from '../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const S = {
  mcs: s('Lehman E., Leighton F. T., Meyer A. R. Mathematics for Computer Science (revised 6 June 2018), CC BY-SA 3.0', 'https://courses.csail.mit.edu/6.042/spring18/mcs.pdf'),
  ocw6042: s('MIT OpenCourseWare 6.042J Mathematics for Computer Science, spring 2015', 'https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-spring-2015/'),
  forallx: s('Magnus P. D., Button T., Trueman R., Thomas-Bolduc A., Zach R. forall x: Calgary. An Introduction to Formal Logic, CC BY 4.0', 'https://forallx.openlogicproject.org/'),
  cs103induction: s('Stanford CS103. Guide to Induction', 'https://web.stanford.edu/class/archive/cs/cs103/cs103.1248/guide_to_induction'),
  cs103: s('Stanford CS103. Mathematical Foundations of Computing', 'https://web.stanford.edu/class/cs103/'),
  lamport: s('Lamport L. How to Write a 21st Century Proof (2012)', 'https://lamport.azurewebsites.net/pubs/proof.pdf'),
  proofBlocks: s('Poulsen S., Viswanathan M., Herman G. L., West M. Proof Blocks: Autogradable Scaffolding Activities for Learning to Write Proofs. ITiCSE 2022', 'https://doi.org/10.1145/3502718.3524774'),
  levin: s('Levin O. Discrete Mathematics: An Open Introduction', 'https://discrete.openmathbooks.org/'),
  bookOfProof: s('Hammack R. Book of Proof, 3rd ed.', 'https://richardhammack.github.io/BookOfProof/'),
  pythonTutorial: s('The Python Tutorial', 'https://docs.python.org/3/tutorial/index.html'),
  pythonMath: s('Python documentation: math — Mathematical functions', 'https://docs.python.org/3/library/math.html'),
  pythonFloat: s('Python documentation: Floating-Point Arithmetic: Issues and Limitations', 'https://docs.python.org/3/tutorial/floatingpoint.html'),
  natGame: s('Imperial College London. Natural Number Game (Lean 4)', 'https://adam.math.hhu.de/#/g/leanprover-community/nng4'),
};

/** Sources of the course page: the books and courses the order of topics was checked against (plan §15). */
export const CSMATH_SOURCES: Sources = {
  en: [S.mcs, S.ocw6042, S.cs103, S.forallx, S.levin, S.bookOfProof],
  ru: [S.mcs, S.ocw6042, S.cs103, S.forallx, S.levin, S.bookOfProof],
};

/** The same list in both languages: most sources of the course are in English. */
export const both = (...links: SourceLink[]): Sources => ({ en: links, ru: links });
