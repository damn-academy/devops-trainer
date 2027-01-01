// Sources of modules 14–16, each opened by the package that built them
// (foundations/intro/build/log-w3-b.md).

import type { SourceLink } from '../../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const R = {
  turing1936: s('A. M. Turing. On Computable Numbers, with an Application to the Entscheidungsproblem. Proc. London Math. Soc. (2) 42, 1936, pp. 230–265', 'https://www.cs.virginia.edu/~robins/Turing_Paper_1936.pdf'),
  sepTuring: s('Stanford Encyclopedia of Philosophy: Turing Machines', 'https://plato.stanford.edu/entries/turing-machine/'),
  sepChurchTuring: s('Stanford Encyclopedia of Philosophy: The Church-Turing Thesis', 'https://plato.stanford.edu/entries/church-turing/'),
  sepDecision: s('Stanford Encyclopedia of Philosophy: The Church-Turing Thesis, supplement «The Decision Problem»', 'https://plato.stanford.edu/entries/church-turing/decision-problem.html'),
  sepLambda: s('Stanford Encyclopedia of Philosophy: The Lambda Calculus', 'https://plato.stanford.edu/entries/lambda-calculus/'),
  sepRecursive: s('Stanford Encyclopedia of Philosophy: Recursive Functions', 'https://plato.stanford.edu/entries/recursive-functions/'),
  turingScrapbook: s('A. Hodges. The Alan Turing Scrapbook: the Turing machine', 'https://www.turing.org.uk/scrapbook/machine.html'),
  turingBirth: s('A. Hodges. The Alan Turing Scrapbook: early years', 'https://www.turing.org.uk/scrapbook/early.html'),
  church1936a: s('A. Church. An Unsolvable Problem of Elementary Number Theory. American Journal of Mathematics 58(2), 1936, pp. 345–363', 'https://doi.org/10.2307/2371045'),
  church1936b: s('A. Church. A Note on the Entscheidungsproblem. Journal of Symbolic Logic 1(1), 1936, pp. 40–41', 'https://doi.org/10.2307/2269326'),
  kleeneRosser: s('S. C. Kleene, J. B. Rosser. The Inconsistency of Certain Formal Logics. Annals of Mathematics 36(3), 1935, pp. 630–636', 'https://doi.org/10.2307/1968646'),
  churchRosser: s('A. Church, J. B. Rosser. Some properties of conversion. Transactions of the American Mathematical Society 39, 1936, pp. 472–482', 'https://doi.org/10.1090/S0002-9947-1936-1501858-0'),
  kleeneDuke: s('S. C. Kleene. λ-definability and recursiveness. Duke Mathematical Journal 2(2), 1936, pp. 340–353', 'https://doi.org/10.1215/S0012-7094-36-00227-2'),
  kleene1936: s('S. C. Kleene. General recursive functions of natural numbers. Mathematische Annalen 112, 1936, pp. 727–742', 'https://doi.org/10.1007/BF01565439'),
  post1936: s('E. L. Post. Finite Combinatory Processes — Formulation 1. Journal of Symbolic Logic 1(3), 1936, pp. 103–105', 'https://doi.org/10.2307/2269031'),
  deutsch1985: s('D. Deutsch. Quantum theory, the Church-Turing principle and the universal quantum computer. Proc. R. Soc. Lond. A 400, 1985, pp. 97–117', 'https://doi.org/10.1098/rspa.1985.0070'),
  wolfram1983: s('S. Wolfram. Statistical mechanics of cellular automata. Reviews of Modern Physics 55(3), 1983, pp. 601–644', 'https://doi.org/10.1103/RevModPhys.55.601'),
  mathworldEca: s('MathWorld: Elementary Cellular Automaton', 'https://mathworld.wolfram.com/ElementaryCellularAutomaton.html'),
  kleene1956: s('S. C. Kleene. Representation of Events in Nerve Nets and Finite Automata. Automata Studies (Annals of Mathematics Studies 34), 1956, pp. 3–42', 'https://doi.org/10.1515/9781400882618-002'),
  sepComputingHistory: s('Stanford Encyclopedia of Philosophy: The Modern History of Computing', 'https://plato.stanford.edu/entries/computing-history/'),
  postMacTutor: s('MacTutor History of Mathematics: Emil Leon Post', 'https://mathshistory.st-andrews.ac.uk/Biographies/Post/'),
  cook2004: s('M. Cook. Universality in Elementary Cellular Automata. Complex Systems 15(1), 2004, pp. 1–40', 'https://doi.org/10.25088/ComplexSystems.15.1.1'),
  gardner1970: s('M. Gardner. Mathematical Games: The fantastic combinations of John Conway’s new solitaire game “life”. Scientific American 223(4), 1970, pp. 120–123', 'https://doi.org/10.1038/scientificamerican1070-120'),
  pyRe: s('Python documentation: re — Regular expression operations', 'https://docs.python.org/3/library/re.html'),
  cantor1891: s('G. Cantor. Über eine elementare Frage der Mannigfaltigkeitslehre (1891), English translation', 'https://math.stonybrook.edu/~tony/archive/336f06/cantor/cantor.html'),
  godel1931: s('K. Gödel. Über formal unentscheidbare Sätze der Principia Mathematica und verwandter Systeme I. Monatshefte für Mathematik und Physik 38, 1931, pp. 173–198', 'https://doi.org/10.1007/BF01700692'),
  rice1953: s('H. G. Rice. Classes of Recursively Enumerable Sets and Their Decision Problems. Trans. AMS 74(2), 1953, pp. 358–366', 'https://doi.org/10.1090/S0002-9947-1953-0053041-6'),
  rado1962: s('T. Radó. On Non-Computable Functions. Bell System Technical Journal 41(3), 1962, pp. 877–884', 'https://doi.org/10.1002/j.1538-7305.1962.tb00480.x'),
  bbChampions: s('bbchallenge wiki: Champions', 'https://wiki.bbchallenge.org/wiki/Champions'),
  bb6: s('bbchallenge wiki: BB(6)', 'https://wiki.bbchallenge.org/wiki/BB(6)'),
  bb5Announce: s('bbchallenge: «July 2nd 2024: we have proved BB(5) = 47,176,870»', 'https://discuss.bbchallenge.org/t/july-2nd-2024-we-have-proved-bb-5-47-176-870/237'),
  bb5Paper: s('The bbchallenge Collaboration. Determination of the fifth Busy Beaver value. arXiv:2509.12337, 2025', 'https://arxiv.org/abs/2509.12337'),
  mccarthy1960: s('J. McCarthy. Recursive Functions of Symbolic Expressions and Their Computation by Machine, Part I. Communications of the ACM 3(4), 1960, pp. 184–195', 'https://doi.org/10.1145/367177.367199'),
  pyLambda: s('Python documentation: Lambda Expressions', 'https://docs.python.org/3/tutorial/controlflow.html#lambda-expressions'),
  pyReduce: s('Python documentation: functools.reduce', 'https://docs.python.org/3/library/functools.html#functools.reduce'),
  mathGenealogy: s('Mathematics Genealogy Project: Alan Mathison Turing', 'https://www.mathgenealogy.org/id.php?id=8014'),
};
