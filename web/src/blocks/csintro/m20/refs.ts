// Sources of module 20, each opened by the package that built the module
// (foundations/intro/build/log-w4-b.md).

import type { SourceLink } from '../../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const R = {
  chmA0: s('Computer History Museum. Timeline of Computer History: 1952 (A-0)', 'https://www.computerhistory.org/timeline/1952/'),
  chmCobol: s('Computer History Museum. Timeline of Computer History: 1960 (COBOL)', 'https://www.computerhistory.org/timeline/1960/'),
  flowmatic: s('Remington Rand. FLOW-MATIC Programming System (U1518), 1958', 'https://ftp.mirrorservice.org/sites/www.bitsavers.org/pdf/univac/flow-matic/U1518_FLOW-MATIC_Programming_System_1958.pdf'),
  backus1978: s('J. Backus. The History of FORTRAN I, II, and III. History of Programming Languages, ACM, 1978', 'https://www.softwarepreservation.org/projects/FORTRAN/paper/p165-backus.pdf'),
  backus1957: s('J. W. Backus et al. The FORTRAN Automatic Coding System. Western Joint Computer Conference, 1957', 'https://www.softwarepreservation.org/projects/FORTRAN/paper/BackusEtAl-FortranAutomaticCodingSystem-1957.pdf'),
  ibmFortran: s('IBM. Fortran (IBM History)', 'https://www.ibm.com/history/fortran'),
  mccarthy1960: s('J. McCarthy. Recursive Functions of Symbolic Expressions and Their Computation by Machine, Part I. Communications of the ACM 3(4), 1960', 'https://www-formal.stanford.edu/jmc/recursive.pdf'),
  mccarthyHistory: s('J. McCarthy. History of Lisp, 1979', 'https://www-formal.stanford.edu/jmc/history/lisp/node3.html'),
  pyDis: s('Python documentation: dis — Disassembler for Python bytecode', 'https://docs.python.org/3/library/dis.html'),
  pyGlossary: s('Python documentation: Glossary, bytecode', 'https://docs.python.org/3/glossary.html#term-bytecode'),
  pyAst: s('Python documentation: ast — Abstract Syntax Trees', 'https://docs.python.org/3/library/ast.html'),
  pyExpr: s('Python documentation: Expressions, operator precedence', 'https://docs.python.org/3/reference/expressions.html#operator-precedence'),
  dragon: s('A. V. Aho, M. S. Lam, R. Sethi, J. D. Ullman. Compilers: Principles, Techniques, and Tools, 2nd ed., 2006', 'https://www.pearson.com/en-us/subject-catalog/p/compilers-principles-techniques-and-tools/P200000003472'),
  sicp: s('H. Abelson, G. J. Sussman. Structure and Interpretation of Computer Programs, 2nd ed. MIT Press, 1996', 'https://mitpress.mit.edu/9780262510875/structure-and-interpretation-of-computer-programs/'),
};
