// Text encodings of the «Кодирующая машина» model (lessons 3.1 and 3.2),
// written out by hand so that the model shows every byte the way Python
// does: ASCII, Windows-1252 (Latin-1 with printable characters in 0x80–0x9F),
// Windows-1251, UTF-8 and UTF-16 (little-endian, without a byte order mark).
// The tables of 0x80–0xBF were taken from Python's own codecs
// (`bytes(range(0x80, 0xC0)).decode('cp1251', errors='replace')`).

export type EncId = 'ascii' | 'cp1252' | 'cp1251' | 'utf8' | 'utf16';

export const ENCODINGS: EncId[] = ['ascii', 'cp1252', 'cp1251', 'utf8', 'utf16'];

/** Python's names, for the captions and the code tasks. */
export const PY_NAME: Record<EncId, string> = { ascii: 'ascii', cp1252: 'cp1252', cp1251: 'cp1251', utf8: 'utf-8', utf16: 'utf-16-le' };

const R = '\uFFFD';
const CP1251_HI = 'ЂЃ‚ѓ„…†‡€‰Љ‹ЊЌЋЏђ‘’“”•–—' + R + '™љ›њќћџ\u00a0ЎўЈ¤Ґ¦§Ё©Є«¬\u00ad®Ї°±Ііґµ¶·ё№є»јЅѕї';
const CP1252_HI = '€' + R + '‚ƒ„…†‡ˆ‰Š‹Œ' + R + 'Ž' + R + R + '‘’“”•–—˜™š›œ' + R + 'žŸ';

/** The character of one byte in a single-byte encoding, or null when the byte means nothing. */
export function byteChar(b: number, enc: 'ascii' | 'cp1252' | 'cp1251'): string | null {
  if (b < 0x80) return String.fromCharCode(b);
  if (enc === 'ascii') return null;
  if (enc === 'cp1252') {
    if (b >= 0xa0) return String.fromCharCode(b);
    const c = CP1252_HI[b - 0x80];
    return c === R ? null : c;
  }
  if (b >= 0xc0) return String.fromCharCode(0x410 + b - 0xc0);
  const c = CP1251_HI[b - 0x80];
  return c === R ? null : c;
}

/** The bytes of one code point, or null when the encoding has no place for it. */
export function encodeCp(cp: number, enc: EncId): number[] | null {
  if (enc === 'utf8') {
    if (cp < 0x80) return [cp];
    if (cp < 0x800) return [0xc0 | (cp >> 6), 0x80 | (cp & 63)];
    if (cp < 0x10000) return [0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63)];
    return [0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63)];
  }
  if (enc === 'utf16') {
    if (cp < 0x10000) return [cp & 255, cp >> 8];
    const v = cp - 0x10000;
    const hi = 0xd800 + (v >> 10), lo = 0xdc00 + (v & 1023);
    return [hi & 255, hi >> 8, lo & 255, lo >> 8];
  }
  for (let b = 0; b < 256; b++) if (byteChar(b, enc)?.codePointAt(0) === cp) return [b];
  return null;
}

/** Bytes read back as text; a byte or a sequence the encoding cannot read becomes �, as Python's errors='replace'. */
export function decodeBytes(bytes: number[], enc: EncId): string {
  if (enc === 'ascii' || enc === 'cp1252' || enc === 'cp1251') return bytes.map((b) => byteChar(b, enc) ?? R).join('');
  if (enc === 'utf16') {
    let out = '';
    for (let i = 0; i + 1 < bytes.length; i += 2) out += String.fromCharCode(bytes[i] | (bytes[i + 1] << 8));
    if (bytes.length % 2) out += R;
    return out.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, R);
  }
  let out = '';
  let i = 0;
  while (i < bytes.length) {
    const b = bytes[i];
    const need = b < 0x80 ? 0 : b >= 0xc2 && b < 0xe0 ? 1 : b >= 0xe0 && b < 0xf0 ? 2 : b >= 0xf0 && b < 0xf5 ? 3 : -1;
    if (need < 0) { out += R; i++; continue; }
    let cp = need === 0 ? b : b & (0x3f >> need);
    let ok = true;
    for (let k = 1; k <= need; k++) {
      const c = bytes[i + k];
      if (c === undefined || (c & 0xc0) !== 0x80) { ok = false; break; }
      cp = (cp << 6) | (c & 63);
    }
    if (!ok) { out += R; i++; continue; }
    out += String.fromCodePoint(cp);
    i += need + 1;
  }
  return out;
}

/** How a byte of UTF-8 is built: the marker bits at the top and the bits of the code point under them. */
export function utf8Marker(pos: number, len: number): number {
  if (len === 1) return 1;
  if (pos > 0) return 2;
  return len + 1;
}

export const hex2 = (b: number) => b.toString(16).toUpperCase().padStart(2, '0');
export const uplus = (cp: number) => `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;
