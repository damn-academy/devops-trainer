// Sources of module 10, each opened by the package that built the module
// (foundations/intro/build/log-w2-b.md).

import type { SourceLink } from '../../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const R = {
  pyListSort: s('Python documentation: list.sort()', 'https://docs.python.org/3/library/stdtypes.html#list.sort'),
  pySorting: s('Python documentation: Sorting Techniques', 'https://docs.python.org/3/howto/sorting.html'),
  knuth1970: s('D. E. Knuth. Von Neumann’s First Computer Program. ACM Computing Surveys 2(4), 1970, pp. 247–260', 'https://doi.org/10.1145/356580.356581'),
  hoareOral: s('Oral History of Sir Antony Hoare. Computer History Museum, 2006', 'https://archive.computerhistory.org/resources/access/text/2013/05/102658017-05-01-acc.pdf'),
  hoare1961: s('C. A. R. Hoare. Algorithm 64: Quicksort. Communications of the ACM 4(7), 1961, p. 321', 'https://doi.org/10.1145/366622.366644'),
  hoare1962: s('C. A. R. Hoare. Quicksort. The Computer Journal 5(1), 1962, pp. 10–16', 'https://doi.org/10.1093/comjnl/5.1.10'),
  hoareTuring: s('C. A. R. Hoare. The Emperor’s Old Clothes (Turing Award lecture). Communications of the ACM 24(2), 1981, pp. 75–83', 'https://doi.org/10.1145/358549.358561'),
  listsort: s('Tim Peters. listsort.txt (CPython source)', 'https://github.com/python/cpython/blob/main/Objects/listsort.txt'),
  powersort: s('CPython issue bpo-34561: Replace list sorting merge_collapse() with powersort', 'https://github.com/python/cpython/issues/78742'),
};
