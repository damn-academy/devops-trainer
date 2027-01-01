// Sources of module 22, each opened by the package that built the module
// (foundations/intro/build/log-w4-b.md).

import type { SourceLink } from '../../../core/types';

const s = (title: string, url: string): SourceLink => ({ title, url });

export const R = {
  codd1970: s('E. F. Codd. A Relational Model of Data for Large Shared Data Banks. Communications of the ACM 13(6), 1970, pp. 377–387', 'https://doi.org/10.1145/362384.362685'),
  ibmRelational: s('IBM. The relational database', 'https://www.ibm.com/history/relational-database'),
  postgres: s('PostgreSQL documentation: Queries', 'https://www.postgresql.org/docs/current/queries.html'),
  pglite: s('PGlite: Postgres in WebAssembly', 'https://pglite.dev/'),
  fips180: s('NIST. FIPS 180-4, Secure Hash Standard (SHS), 2015', 'https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.180-4.pdf'),
  pyHashlib: s('Python documentation: hashlib', 'https://docs.python.org/3/library/hashlib.html'),
  suetonius: s('Suetonius. De vita Caesarum, Divus Iulius, 56 (The Latin Library)', 'https://www.thelatinlibrary.com/suetonius/suet.caesar.html'),
  dh1976: s('W. Diffie, M. E. Hellman. New Directions in Cryptography. IEEE Transactions on Information Theory 22(6), 1976, pp. 644–654', 'https://ee.stanford.edu/~hellman/publications/24.pdf'),
  rsa1978: s('R. L. Rivest, A. Shamir, L. Adleman. A Method for Obtaining Digital Signatures and Public-Key Cryptosystems. Communications of the ACM 21(2), 1978, pp. 120–126', 'https://people.csail.mit.edu/rivest/Rsapaper.pdf'),
  gchqEllis: s('GCHQ. James Ellis', 'https://www.gchq.gov.uk/person/james-ellis'),
  gchqWilliamson: s('GCHQ. Malcolm Williamson', 'https://www.gchq.gov.uk/person/malcolm-williamson'),
  pyHmac: s('Python documentation: hmac.compare_digest', 'https://docs.python.org/3/library/hmac.html#hmac.compare_digest'),
  pySecrets: s('Python documentation: secrets.token_hex', 'https://docs.python.org/3/library/secrets.html#secrets.token_hex'),
};
