// Display text of csmath modules 5–9 and 13–16: powers are written with superscripts, not with
// «^», and Russian nouns after an inserted number agree with it. The source of every module is
// read with a small lexer of TypeScript (strings, templates, comments, regular expressions), so the check covers lessons, exams, generators and the captions
// that living models build at run time, which no runtime walk reaches.
//
// «^» is allowed inside $…$ (typeset math), in the TeX argument of formula(), in Python code
// (starters, solutions and SymPy checks), in typed answers (spec values, known mistakes), in an input hint that says «^» means a power and in the
// sample answer a learner types in a find-the-error proof.
// Agreement: a number inserted from a template («${k} …» or «{k} …») may not be followed by one of
// the nouns fixed in the polish pass of 31.12.2026; such places use pluralRu or are rephrased.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '../src/blocks/csmath');
const MODULES = ['m05', 'm06', 'm07', 'm08', 'm09', 'm10', 'm13', 'm14', 'm15', 'm16', 'exams'];

function files(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) files(p, out);
    else if (p.endsWith('.ts')) out.push(p);
  }
  return out;
}

type Lit = { where: string; parts: string[]; call: string; arg: number; before: string };

/** Every string literal and template of a file, with the text pieces of a template kept apart. */
function literals(file: string): Lit[] {
  const src = readFileSync(file, 'utf8');
  const out: Lit[] = [];
  const lineOf = (i: number) => src.slice(0, i).split('\n').length;
  const unescape = (s: string) => s.replace(/\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|.)/gs, (_, c: string) => (c[0] === 'u' && c.length > 1 ? String.fromCodePoint(parseInt(c.replace(/[u{}]/g, ''), 16)) : c === 'n' ? '\n' : c));
  let last = '';
  const push = (start: number, parts: string[]) => {
    const before = src.slice(Math.max(0, start - 200), start);
    const m = before.match(/(\w+)\(\s*((?:'[^']*'\s*,\s*)*)$/);
    out.push({ where: `${relative(ROOT, file)}:${lineOf(start)}`, parts: parts.map(unescape), call: m ? m[1] : '', arg: m ? (m[2].match(/'/g)?.length ?? 0) / 2 : -1, before: before.slice(-40) });
  };
  const str = (i: number): number => {
    const q = src[i];
    let j = i + 1;
    while (j < src.length && src[j] !== q) j += src[j] === '\\' ? 2 : 1;
    push(i, [src.slice(i + 1, j)]);
    return j + 1;
  };
  const tpl = (i: number): number => {
    const parts: string[] = [];
    let j = i + 1, piece = j;
    while (j < src.length && src[j] !== '`') {
      if (src[j] === '\\') { j += 2; continue; }
      if (src[j] === '$' && src[j + 1] === '{') { parts.push(src.slice(piece, j)); j = code(j + 2, true); piece = j; continue; }
      j++;
    }
    parts.push(src.slice(piece, j));
    push(i, parts);
    return j + 1;
  };
  const code = (i: number, inner: boolean): number => {
    let depth = 0;
    while (i < src.length) {
      const c = src[i];
      if (c === '/' && src[i + 1] === '/') { i = src.indexOf('\n', i); if (i < 0) return src.length; continue; }
      if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i) + 2; continue; }
      if (c === "'" || c === '"') { i = str(i); last = 'x'; continue; }
      if (c === '`') { i = tpl(i); last = 'x'; continue; }
      if (c === '/' && (last === '' || /[(,=:[!&|?{};+\-*%<>~^]$/.test(last) || /\b(return|typeof|case)$/.test(last))) {
        let j = i + 1, cls = false;
        while (j < src.length && (cls || src[j] !== '/') && src[j] !== '\n') { if (src[j] === '\\') j++; else if (src[j] === '[') cls = true; else if (src[j] === ']') cls = false; j++; }
        i = j + 1; last = 'x'; continue;
      }
      if (inner && c === '{') depth++;
      if (inner && c === '}') { if (depth === 0) return i + 1; depth--; }
      if (!/\s/.test(c)) last = /\w/.test(c) ? (last.match(/\w+$/)?.[0] ?? '') + c : c;
      i++;
    }
    return i;
  };
  code(0, false);
  return out;
}

const ALL = MODULES.flatMap((m) => files(join(ROOT, m))).flatMap(literals);
const PYTHON = /p\['|\bdef |\bimport |\bprint\(|\breturn \(|"""|^\s*#/m;
const outsideMath = (s: string) => s.replace(/\$\$[\s\S]*?\$\$/g, ' ').replace(/\$[^$]*\$/g, ' ');
const POWER_HINT = /«\^»|`\^`|знак \^|sign \^|\^ (означает|means)/;

describe('display text of modules 5–9 and 13–16', () => {
  it('writes powers with superscripts, not «^»', () => {
    const bad = ALL.filter((l) => {
      const text = l.parts.join('⟨⟩');
      if (l.call === 'formula' && l.arg === 1) return false;
      // The answer a learner types in a find-the-error proof ({ step, text }) may use «^».
      if (/step:\s*\d+,\s*text:\s*$/.test(l.before)) return false;
      // A typed answer (the reference value of a spec, a known mistake, a generator's reference) is input, not display text.
      if (/\b(value|answer|ref)\s*[:=]\s*$/.test(l.before)) return false;
      if (PYTHON.test(text) || POWER_HINT.test(text)) return false;
      return outsideMath(text).includes('^');
    }).map((l) => `${l.where}: ${l.parts.join('${…}').replace(/\s+/g, ' ').slice(0, 140)}`);
    expect(bad).toEqual([]);
  });

  it('makes Russian nouns after an inserted number agree with it', () => {
    const NOUNS = ['слагаемых', 'чисел', 'шагов', 'прыжков', 'бусин', 'битов', 'ключей', 'ключа', 'корзин', 'делений', 'строк', 'клеток', 'точек', 'раз', 'литров', 'зубцов', 'оборотов', 'полных оборотов', 'дней', 'минут', 'секунд', 'разных строк'];
    const re = new RegExp(`^\\s+(${NOUNS.join('|')})(?![а-яё])`);
    const bad: string[] = [];
    for (const l of ALL) {
      // Template pieces: the piece after an inserted ${…} starts with the noun.
      for (let i = 1; i < l.parts.length; i++) if (re.test(l.parts[i])) bad.push(`${l.where}: \${…}${l.parts[i].slice(0, 40)}`);
      // fmt templates: «{k} noun».
      for (const part of l.parts) {
        const m = part.match(new RegExp(`\\{\\w+\\}\\s+(${NOUNS.join('|')})(?![а-яё])`));
        if (m) bad.push(`${l.where}: ${m[0]}`);
      }
    }
    expect(bad).toEqual([]);
  });
});
