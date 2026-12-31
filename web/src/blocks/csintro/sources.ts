// Sources of the course csintro (plan §12). Every lesson lists its own
// sources; this file names the ones several lessons share, so a link is
// written once. All links were opened when the plan was written or by the
// package that uses them.

import type { SourceLink, Sources } from '../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const S = {
  pythonDocs: s('Python 3 documentation', 'https://docs.python.org/3/'),
  pythonTutorial: s('The Python Tutorial', 'https://docs.python.org/3/tutorial/index.html'),
  pythonBuiltins: s('Python documentation: Built-in Functions', 'https://docs.python.org/3/library/functions.html'),
  pythonErrors: s('Python documentation: Errors and Exceptions', 'https://docs.python.org/3/tutorial/errors.html'),
  pythonControl: s('Python documentation: More Control Flow Tools', 'https://docs.python.org/3/tutorial/controlflow.html'),
  pythonIntro: s('Python documentation: An Informal Introduction to Python', 'https://docs.python.org/3/tutorial/introduction.html'),
  pythonCopyright: s('Python documentation: copyright and licence', 'https://docs.python.org/3/copyright.html'),
  cs50: s('CS50x 2026: syllabus', 'https://cs50.harvard.edu/x/syllabus/'),
  mit6100: s('MIT 6.100L Introduction to CS and Programming using Python (2022)', 'https://ocw.mit.edu/courses/6-100l-introduction-to-cs-and-programming-using-python-fall-2022/pages/syllabus/'),
  sicp: s('Abelson, Sussman, Sussman. Structure and Interpretation of Computer Programs, 2nd ed.', 'https://mitp-content-server.mit.edu/books/content/sectbyfn/books_pres_0/6515/sicp.zip/index.html'),
  composing: s('DeNero J. Composing Programs, 3rd ed.', 'https://www.composingprograms.com/3ed/'),
  csForAll: s('Alvarado, Dodds, Kuenning, Libeskind-Hadas. CS for All (Harvey Mudd)', 'https://www.cs.hmc.edu/csforall/'),
  sedgewick: s('Sedgewick R., Wayne K. Computer Science: An Interdisciplinary Approach', 'https://introcs.cs.princeton.edu/'),
  acm2023: s('ACM/IEEE-CS/AAAI Computer Science Curricula 2023', 'https://csed.acm.org/'),
  guo: s('Guo P. J. Online Python Tutor: embeddable web-based program visualization for CS education (SIGCSE 2013)', 'https://pg.ucsd.edu/publications/Online-Python-Tutor-web-based-program-visualization_SIGCSE-2013.pdf'),
  primm: s('Sentance S., Waite J., Kallia M. Teaching computer programming with PRIMM (2019)', 'https://primmportal.com/research/'),
  sorva: s('Sorva J. Notional machines and introductory programming education (ACM TOCE, 2013)', 'https://doi.org/10.1145/2483710.2483713'),
  duBoulay: s('du Boulay B. Some difficulties of learning to program (1986)', 'https://doi.org/10.2190/3LFX-9RRF-67T8-UVK9'),
  subgoals: s('Margulieux L., Guzdial M., Catrambone R. Subgoal-labeled instructional material (ICER 2012)', 'https://doi.org/10.1145/2361276.2361291'),
  turing1936: s('Turing A. M. On Computable Numbers, with an Application to the Entscheidungsproblem (1936)', 'https://www.cs.virginia.edu/~robins/Turing_Paper_1936.pdf'),
  sketch: s('Menabrea L. F., Lovelace A. A. Sketch of the Analytical Engine, with notes by the translator (1843)', 'https://www.fourmilab.ch/babbage/sketch.html'),
  wolframAda: s('Wolfram S. Untangling the Tale of Ada Lovelace (2015)', 'https://writings.stephenwolfram.com/2015/12/untangling-the-tale-of-ada-lovelace/'),
  chmBabbage: s('Computer History Museum: The Babbage Engine', 'https://www.computerhistory.org/babbage/engines/'),
  chmDe2: s('Computer History Museum: A Modern Sequel (Difference Engine No. 2)', 'https://www.computerhistory.org/babbage/modernsequel/'),
  chmAda: s('Computer History Museum: Ada Lovelace', 'https://www.computerhistory.org/babbage/adalovelace/'),
  bugLog: s('Log book with the first actual case of bug being found (Wikimedia Commons, NH 96566-KN)', 'https://commons.wikimedia.org/wiki/File:H96566k.jpg'),
  bugSmithsonian: s('Smithsonian National Museum of American History: log book with computer bug', 'https://americanhistory.si.edu/collections/object/nmah_334663'),
};

/** Sources of the course page: the curricula and books the order of topics was checked against (plan §1.1). */
export const CSINTRO_SOURCES: Sources = {
  en: [S.cs50, S.mit6100, S.sicp, S.csForAll, S.sedgewick, S.acm2023, S.pythonDocs],
  ru: [S.cs50, S.mit6100, S.sicp, S.csForAll, S.sedgewick, S.acm2023, S.pythonDocs],
};

/** The same list in both languages: most sources of the course are in English. */
export const both = (...links: SourceLink[]): Sources => ({ en: links, ru: links });
