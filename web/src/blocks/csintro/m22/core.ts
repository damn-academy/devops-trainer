// The pure part of module 22: SHA-256 written out after FIPS 180-4 (the
// avalanche model shows its bits, and the test compares it with node's
// crypto), a deliberately weak hash for the break of that model, modular
// powers for the Diffie–Hellman paint model and RSA on small numbers, and
// the Caesar cipher with frequency analysis in both alphabets of the course.

const K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

/** SHA-256 of the UTF-8 bytes of a string, as 64 hex digits. */
export function sha256(msg: string): string {
  const bytes = Array.from(new TextEncoder().encode(msg));
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  const hi = Math.floor(bitLen / 2 ** 32), lo = bitLen >>> 0;
  for (const v of [hi, lo]) bytes.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255);
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  const W = new Array<number>(64);
  for (let off = 0; off < bytes.length; off += 64) {
    for (let i = 0; i < 16; i++) W[i] = ((bytes[off + 4 * i] << 24) | (bytes[off + 4 * i + 1] << 16) | (bytes[off + 4 * i + 2] << 8) | bytes[off + 4 * i + 3]) | 0;
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[i] + W[i]) | 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}

/**
 * The weak hash of the model's break: the sum of the character codes,
 * written as 64 hex digits. Neighbouring inputs give neighbouring sums, so
 * changing one letter changes only the last few bits.
 */
export function sumHash(msg: string): string {
  let s = 0;
  for (const ch of msg) s += ch.codePointAt(0)!;
  return s.toString(16).padStart(64, '0');
}

/** The 256 bits of a 64-digit hex string, most significant first. */
export function bitsOf(hex: string): number[] {
  const out: number[] = [];
  for (const d of hex) {
    const v = parseInt(d, 16);
    for (let k = 3; k >= 0; k--) out.push((v >> k) & 1);
  }
  return out;
}

/** How many bits differ between two hex strings of the same length. */
export function bitDiff(a: string, b: string): number {
  const x = bitsOf(a), y = bitsOf(b);
  let n = 0;
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) n++;
  return n;
}

/** base^exp mod m for small numbers, by repeated squaring. */
export function modPow(base: number, exp: number, m: number): number {
  let r = 1n, b = BigInt(base) % BigInt(m), e = BigInt(exp);
  const M = BigInt(m);
  while (e > 0n) {
    if (e & 1n) r = (r * b) % M;
    b = (b * b) % M;
    e >>= 1n;
  }
  return Number(r);
}

/** The Latin and the Russian (33 letters with ё) alphabets of the Caesar tasks. */
export const LATIN = 'abcdefghijklmnopqrstuvwxyz';
export const CYRILLIC = 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя';

/** The Caesar cipher: each letter of the alphabet moves `shift` places forward; case is kept, other characters stay. */
export function caesar(textIn: string, shift: number, alphabet = LATIN): string {
  const n = alphabet.length;
  let out = '';
  for (const ch of textIn) {
    const low = ch.toLowerCase();
    const i = alphabet.indexOf(low);
    if (i < 0) { out += ch; continue; }
    const c = alphabet[(((i + shift) % n) + n) % n];
    out += ch === low ? c : c.toUpperCase();
  }
  return out;
}

/** Frequency analysis: the shift that turns the most frequent letter of the text into `common`. */
export function crackShift(cipher: string, alphabet = LATIN, common = 'e'): number {
  const counts = new Map<string, number>();
  for (const ch of cipher.toLowerCase()) if (alphabet.includes(ch)) counts.set(ch, (counts.get(ch) ?? 0) + 1);
  let top = '', best = -1;
  for (const ch of alphabet) { const c = counts.get(ch) ?? 0; if (c > best) { best = c; top = ch; } }
  const n = alphabet.length;
  return (((alphabet.indexOf(top) - alphabet.indexOf(common)) % n) + n) % n;
}

/** The modular inverse of a mod m (extended Euclid), or null. */
export function modInverse(a: number, m: number): number | null {
  let [r0, r1] = [a % m, m], [s0, s1] = [1, 0];
  while (r1 !== 0) {
    const q = Math.floor(r0 / r1);
    [r0, r1] = [r1, r0 - q * r1];
    [s0, s1] = [s1, s0 - q * s1];
  }
  if (r0 !== 1) return null;
  return ((s0 % m) + m) % m;
}

/** RSA keys from two small primes and a public exponent. */
export function rsaKeys(p: number, q: number, e: number): { n: number; e: number; d: number } {
  const phi = (p - 1) * (q - 1);
  const d = modInverse(e, phi);
  if (d === null) throw new Error(`e=${e} has no inverse mod ${phi}`);
  return { n: p * q, e, d };
}
