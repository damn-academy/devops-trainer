// Sources of module 4, each opened by the package that built the module
// (foundations/intro/build/log-w1b-m04.md).

import type { SourceLink } from '../../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const R = {
  boole1847: s('Boole G. The Mathematical Analysis of Logic (Cambridge: Macmillan, Barclay & Macmillan, 1847), Project Gutenberg', 'https://www.gutenberg.org/ebooks/36884'),
  boole1854: s('Boole G. An Investigation of the Laws of Thought (London: Walton and Maberly, 1854), Project Gutenberg', 'https://www.gutenberg.org/ebooks/15114'),
  boole1854scan: s('Boole G. An Investigation of the Laws of Thought, 1854: scan of the first edition (Internet Archive)', 'https://archive.org/details/investigationofl00boolrich'),
  booleBio: s('MacTutor History of Mathematics: George Boole', 'https://mathshistory.st-andrews.ac.uk/Biographies/Boole/'),
  shannonThesis: s('Shannon C. E. A Symbolic Analysis of Relay and Switching Circuits. MS thesis, MIT (dated August 10, 1937; degree 1940)', 'https://dspace.mit.edu/handle/1721.1/11173'),
  shannon1938: s('Shannon C. E. A Symbolic Analysis of Relay and Switching Circuits. Transactions of the AIEE 57(12), 1938, pp. 713–723', 'https://doi.org/10.1109/T-AIEE.1938.5057767'),
  shannon1941: s('Shannon C. E. Mathematical Theory of the Differential Analyzer. Journal of Mathematics and Physics 20, 1941', 'https://doi.org/10.1002/sapm1941201337'),
  pyBool: s('Python documentation: Boolean Operations — and, or, not', 'https://docs.python.org/3/library/stdtypes.html#boolean-operations-and-or-not'),
  pyBitwise: s('Python documentation: Binary bitwise operations', 'https://docs.python.org/3/reference/expressions.html#binary-bitwise-operations'),
  pyAny: s('Python documentation: any()', 'https://docs.python.org/3/library/functions.html#any'),
  pyCompare: s('Python documentation: Comparisons', 'https://docs.python.org/3/library/stdtypes.html#comparisons'),
};
