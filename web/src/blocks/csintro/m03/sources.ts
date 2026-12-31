// Sources of module 3 «Кодирование всего»: the primary documents its
// history sections and facts were checked against (log-w1b-m03.md).

import type { SourceLink } from '../../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const SRC = {
  asciiNist: s('NIST SP 958: A Century of Excellence in Measurements, Standards, and Technology — ASCII', 'https://nvlpubs.nist.gov/nistpubs/sp958-lide/html/172-173.html'),
  ascii1963: s('Aivosto: 7-bit character sets (ASCII-1963 chart)', 'https://www.aivosto.com/articles/charsets-7bit.html'),
  rfc20: s('Cerf V. RFC 20: ASCII format for Network Interchange (1969)', 'https://www.rfc-editor.org/rfc/rfc20'),
  unicodeDates: s('Unicode Consortium: Chronology of Unicode Version 1.0', 'https://www.unicode.org/history/publicationdates.html'),
  unicodeSummary: s('Unicode Consortium: Early Years of Unicode', 'https://www.unicode.org/history/summary.html'),
  unicode17: s('The Unicode Standard, Version 17.0', 'https://www.unicode.org/versions/Unicode17.0.0/'),
  utf8History: s('Pike R. UTF-8 history (2003), with the proposal of 8 September 1992', 'https://www.cl.cam.ac.uk/~mgk25/ucs/utf-8-history.txt'),
  rfc3629: s('Yergeau F. RFC 3629: UTF-8, a transformation format of ISO 10646 (2003)', 'https://www.rfc-editor.org/rfc/rfc3629'),
  ieee754: s('IEEE 754-1985: IEEE Standard for Binary Floating-Point Arithmetic', 'https://standards.ieee.org/ieee/754/993/'),
  pyFloat: s('Python documentation: Floating-Point Arithmetic: Issues and Limitations', 'https://docs.python.org/3/tutorial/floatingpoint.html'),
  pyMath: s('Python documentation: math — math.isclose', 'https://docs.python.org/3/library/math.html#math.isclose'),
  pyCodecs: s('Python documentation: codecs — Standard Encodings', 'https://docs.python.org/3/library/codecs.html#standard-encodings'),
  pyZlib: s('Python documentation: zlib — Compression compatible with gzip', 'https://docs.python.org/3/library/zlib.html'),
  huffman1952: s('Huffman D. A. A Method for the Construction of Minimum-Redundancy Codes. Proceedings of the IRE 40(9), 1952', 'https://doi.org/10.1109/JRPROC.1952.273898'),
  huffmanStory: s('NMSU: David Huffman (with Stix G., Scientific American, 1991)', 'https://www.cs.nmsu.edu/historical-projects/Projects/18920140825Huffman.pdf'),
  hamming1950: s('Hamming R. W. Error Detecting and Error Correcting Codes. Bell System Technical Journal 29(2), 1950', 'https://archive.org/details/bstj29-2-147'),
  hammingLecture: s('Hamming R. W. Error-Correcting Codes, lecture at the Naval Postgraduate School, 21 April 1995 (transcript)', 'https://savage.nps.edu/hamming/HammingLearningToLearnRecovered/Hamming12ErrorCorrectingCodesTranscript.21April1995.pdf'),
  shannon1948: s('Shannon C. E. A Mathematical Theory of Communication. Bell System Technical Journal 27, 1948', 'https://people.math.harvard.edu/~ctm/home/text/others/shannon/entropy/entropy.pdf'),
};
