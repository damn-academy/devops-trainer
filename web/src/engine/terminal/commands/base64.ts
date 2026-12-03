// base64 (GNU coreutils): encode or decode files and standard input. The
// simulated file system keeps text, so the bytes are the text's UTF-8.

import { bi } from '../../../core/i18n';
import type { ShellCommand } from '../../../core/types';
import { cmdDoc, readInputs } from './util';

const enc = new TextEncoder();
const dec = new TextDecoder();

function encode(text: string): string {
  let bin = '';
  for (const b of enc.encode(text)) bin += String.fromCharCode(b);
  return btoa(bin);
}

function decode(text: string, ignoreGarbage: boolean): string | null {
  let clean = text.replace(/\s+/g, '');
  if (ignoreGarbage) clean = clean.replace(/[^A-Za-z0-9+/=]/g, '');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(clean) || clean.length % 4 === 1) return null;
  try {
    const bin = atob(clean);
    return dec.decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
}

export const base64: ShellCommand = {
  ...cmdDoc({
    name: 'base64',
    summary: bi('кодировать и декодировать base64', 'base64 encode/decode data and print to standard output'),
    whatis: 'base64 encode/decode data and print to standard output',
    synopsis: ['base64 [OPTION]... [FILE]'],
    description: 'Base64 encode or decode FILE, or standard input, to standard output. With no FILE, or when FILE is -, read standard input. -d, --decode decodes data; -i, --ignore-garbage ignores non-alphabet characters when decoding; -w, --wrap=COLS wraps encoded lines after COLS characters (default 76, 0 disables wrapping).',
    seeAlso: 'base32(1), basenc(1)',
  }),
  run(ctx) {
    let decodeMode = false;
    let ignore = false;
    let wrap = 76;
    const files: string[] = [];
    const args = ctx.argv.slice(1);
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '-d' || a === '--decode' || a === '-D') decodeMode = true;
      else if (a === '-i' || a === '--ignore-garbage') ignore = true;
      else if (a === '-di' || a === '-id') decodeMode = ignore = true;
      else if (a === '-w' || a === '--wrap') wrap = Number(args[++i]);
      else if (a.startsWith('--wrap=')) wrap = Number(a.slice(7));
      else if (/^-w\d+$/.test(a)) wrap = Number(a.slice(2));
      else if (a.startsWith('-') && a !== '-') {
        ctx.err(`base64: invalid option -- '${a.replace(/^-+/, '')}'\nTry 'base64 --help' for more information.\n`);
        return 1;
      } else files.push(a);
    }
    if (!Number.isInteger(wrap) || wrap < 0) {
      ctx.err(`base64: invalid wrap size\n`);
      return 1;
    }
    if (files.length > 1) {
      ctx.err(`base64: extra operand '${files[1]}'\nTry 'base64 --help' for more information.\n`);
      return 1;
    }
    const inputs = readInputs(ctx, files);
    if (inputs.failed) return 1;
    const text = inputs.map((i) => i.text).join('');
    if (decodeMode) {
      const out = decode(text, ignore);
      if (out === null) {
        ctx.err('base64: invalid input\n');
        return 1;
      }
      ctx.out(out);
      return 0;
    }
    const b = encode(text);
    if (!b) return 0;
    ctx.out((wrap ? b.match(new RegExp(`.{1,${wrap}}`, 'g'))!.join('\n') : b) + '\n');
    return 0;
  },
};
