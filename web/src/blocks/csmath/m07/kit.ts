// Sources of module 7, each opened and recorded in
// foundations/math/build/log-w2-a.md (phase 2).

import type { SourceLink } from '../../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const CR = {
  vernamPatent: s('Vernam G. S. Secret Signaling System. US Patent 1,310,719 (filed 1918, granted 22 July 1919)', 'https://patents.google.com/patent/US1310719A/en'),
  vernam1926: s('Vernam G. S. Cipher Printing Telegraph Systems for Secret Wire and Radio Telegraphic Communications. Journal of the AIEE 45:2 (1926), 109–115', 'https://doi.org/10.1109/JAIEE.1926.6534724'),
  shannon: s('Shannon C. E. Communication Theory of Secrecy Systems. Bell System Technical Journal 28:4 (1949), 656–715', 'https://doi.org/10.1002/j.1538-7305.1949.tb00928.x'),
  bellovin: s('Bellovin S. M. Vernam, Mauborgne, and Friedman: The One-Time Pad and the Index of Coincidence (2013)', 'https://www.cs.columbia.edu/~smb/talks/VernamMauborgneFriedman.pdf'),
  dh76: s('Diffie W., Hellman M. New Directions in Cryptography. IEEE Transactions on Information Theory 22:6 (1976), 644–654', 'https://doi.org/10.1109/TIT.1976.1055638'),
  rsa78: s('Rivest R., Shamir A., Adleman L. A Method for Obtaining Digital Signatures and Public-Key Cryptosystems. Communications of the ACM 21:2 (1978), 120–126', 'https://doi.org/10.1145/359340.359342'),
  ellis: s('The National Archives (UK), HW 9/51: Ellis J. H. The possibility of secure non-secret digital encryption, CESG Research Report 3006 (1970)', 'https://beta.nationalarchives.gov.uk/catalogue/id/C16493207'),
  schneierGchq: s('Schneier B. The Secret Story of Non-Secret Encryption (1998)', 'https://www.schneier.com/essays/archives/1998/04/the_secret_story_of.html'),
  hastad: s('Håstad J. Solving Simultaneous Modular Equations of Low Degree. SIAM Journal on Computing 17:2 (1988), 336–341', 'https://doi.org/10.1137/0217019'),
  oaep: s('Bellare M., Rogaway P. Optimal Asymmetric Encryption. EUROCRYPT ’94, LNCS 950 (1995), 92–111', 'https://doi.org/10.1007/BFb0053428'),
  rfc8017: s('RFC 8017. PKCS #1: RSA Cryptography Specifications Version 2.2 (2016)', 'https://www.rfc-editor.org/rfc/rfc8017'),
  koblitz: s('Koblitz N. Elliptic Curve Cryptosystems. Mathematics of Computation 48:177 (1987), 203–209', 'https://doi.org/10.1090/S0025-5718-1987-0866109-5'),
  miller: s('Miller V. S. Use of Elliptic Curves in Cryptography. CRYPTO ’85, LNCS 218 (1986), 417–426', 'https://doi.org/10.1007/3-540-39799-X_31'),
  nist57: s('NIST SP 800-57 Part 1 Rev. 5. Recommendation for Key Management (2020), Table 2', 'https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-57pt1r5.pdf'),
  rfc7748: s('RFC 7748. Elliptic Curves for Security (2016)', 'https://www.rfc-editor.org/rfc/rfc7748'),
  shor: s('Shor P. W. Polynomial-Time Algorithms for Prime Factorization and Discrete Logarithms on a Quantum Computer. SIAM Journal on Computing 26:5 (1997), 1484–1509', 'https://doi.org/10.1137/S0097539795293172'),
  regev: s('Regev O. On Lattices, Learning with Errors, Random Linear Codes, and Cryptography. Journal of the ACM 56:6 (2009)', 'https://doi.org/10.1145/1568318.1568324'),
  fips203: s('NIST. Post-Quantum Cryptography FIPS Approved: FIPS 203, 204 and 205 (13 August 2024)', 'https://csrc.nist.gov/news/2024/postquantum-cryptography-fips-approved'),
  hqc: s('NIST IR 8545. Status Report on the Fourth Round of the NIST Post-Quantum Cryptography Standardization Process (March 2025)', 'https://csrc.nist.gov/pubs/ir/8545/final'),
  fermatFactor: s('Œuvres de Fermat, t. II, Pièce LVII: fragment of a letter on factoring (usually dated 1643)', 'https://www.rcin.org.pl//Content/180158/PDF/WA35_198598_12629-2_Art64.pdf'),
  webcrypto: s('MDN Web Docs: SubtleCrypto.deriveBits() (X25519, ECDH)', 'https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveBits'),
};
