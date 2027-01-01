// The offline documentation page of the module 22 exam's beyond tasks:
// hmac.compare_digest and secrets.token_hex, quoted from
// https://docs.python.org/3/library/hmac.html and
// https://docs.python.org/3/library/secrets.html (fetched 31.12.2026; the
// course test runs the reference solutions in the Python of the code
// runner, where hashlib.pbkdf2_hmac is absent, so the exam uses these two).

import type { DocPage } from '../../../core/types';

export const SECRETS_DOC: DocPage = {
  id: 'web/docs.python.org/3/library/hmac-secrets',
  source: 'docs.python.org',
  title: 'hmac.compare_digest and secrets.token_hex — Python 3 documentation',
  url: 'https://docs.python.org/3/library/secrets.html#secrets.token_hex',
  version: '3',
  license: 'Python Software Foundation License Version 2; © Python Software Foundation',
  sections: [
    { id: 'COMPARE', title: 'hmac.compare_digest(a, b)', body: 'hmac.compare_digest(a, b)\n\n    Return a == b. This function uses an approach designed to prevent timing analysis by avoiding content-based short circuiting behaviour, making it appropriate for cryptography. a and b must both be of the same type: either str (ASCII only, as e.g. returned by HMAC.hexdigest()), or a bytes-like object.\n\n    Note\n\n    If a and b are of different lengths, or if an error occurs, a timing attack could theoretically reveal information about the types and lengths of a and b—but not their values.\n\n    Added in version 3.3.\n\n    Changed in version 3.10: The function uses OpenSSL’s CRYPTO_memcmp() internally when available.' },
    { id: 'TOKEN_HEX', title: 'secrets.token_hex(nbytes=None)', body: 'secrets.token_hex(nbytes=None)\n\n    Return a random text string, in hexadecimal. The string has nbytes random bytes, each byte converted to two hex digits. If nbytes is not specified or None, DEFAULT_ENTROPY is used instead.\n\n    >>> token_hex(16)\n    \'f9bf78b9a18ce6d46a0cd2b0b86df9da\'' },
  ],
};
