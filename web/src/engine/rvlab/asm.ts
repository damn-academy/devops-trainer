// The assembler of the course: RV32IMA with Zicsr, the pseudo-instructions of
// the RISC-V assembly manual, and the GNU as directives a course program needs
// (.text, .data, .bss, .section, .word, .half, .byte, .string, .asciz, .ascii,
// .space, .zero, .align, .p2align, .balign, .equ, .set, .globl), labels with
// numeric local labels (1: … 1b, 1f), and the operators %hi, %lo, %pcrel_hi
// and %pcrel_lo. Every error names its line and is a full sentence in Russian
// and English. Two passes: the first lays out the sections and fixes the size
// of every line, the second encodes.

import type { Bi } from '../../core/i18n';
import { CSRS, OPS, SHAPES, regNumber, type Op } from './isa';
import { MAP } from './map';
import type { Machine } from './machine';

export interface AsmError {
  line: number;
  msg: Bi;
}

export interface AsmOptions {
  /** Address of .text (default 0x8000_0000). */
  textBase?: number;
  /** Address of .data (default: the next 4 KiB page after .text). */
  dataBase?: number;
}

export interface AsmResult {
  ok: boolean;
  errors: AsmError[];
  text: { addr: number; bytes: Uint8Array };
  data: { addr: number; bytes: Uint8Array };
  /** Labels and .equ constants. */
  symbols: Record<string, number>;
  /** `_start` if defined, else the start of .text. */
  entry: number;
  /** The source line (from 1) of every instruction address. */
  lines: Record<number, number>;
}

type Sec = 'text' | 'data';

interface Item {
  line: number;
  sec: Sec;
  off: number;
  size: number;
  name: string;
  ops: string[];
  /** Index among items, for numeric labels. */
  idx: number;
}

const bi = (ru: string, en: string): Bi => ({ ru, en });

function plural(n: number, one: string, few: string, many: string): string {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b === 1) return one;
  if (b >= 2 && b <= 4) return few;
  return many;
}

const pluralEn = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

class AsmFail {
  constructor(public msg: Bi) {}
}
const fail = (ru: string, en: string): never => {
  throw new AsmFail(bi(ru, en));
};

const PSEUDO_SHAPES: Record<string, string> = {
  nop: '',
  li: 'rd, imm',
  la: 'rd, label',
  lla: 'rd, label',
  mv: 'rd, rs',
  not: 'rd, rs',
  neg: 'rd, rs',
  seqz: 'rd, rs',
  snez: 'rd, rs',
  sltz: 'rd, rs',
  sgtz: 'rd, rs',
  beqz: 'rs, label',
  bnez: 'rs, label',
  blez: 'rs, label',
  bgez: 'rs, label',
  bltz: 'rs, label',
  bgtz: 'rs, label',
  bgt: 'rs, rt, label',
  ble: 'rs, rt, label',
  bgtu: 'rs, rt, label',
  bleu: 'rs, rt, label',
  j: 'label',
  jr: 'rs',
  ret: '',
  call: 'label',
  tail: 'label',
  csrr: 'rd, csr',
  csrw: 'csr, rs',
  csrs: 'csr, rs',
  csrc: 'csr, rs',
  csrwi: 'csr, uimm',
  csrsi: 'csr, uimm',
  csrci: 'csr, uimm',
  rdcycle: 'rd',
  rdcycleh: 'rd',
  rdtime: 'rd',
  rdtimeh: 'rd',
  rdinstret: 'rd',
  rdinstreth: 'rd',
};

const DIRECTIVES = '.text, .data, .bss, .section, .word, .half, .byte, .string, .asciz, .ascii, .space, .zero, .align, .p2align, .balign, .equ, .set, .globl';
const IGNORED = new Set(['.globl', '.global', '.type', '.size', '.option', '.file', '.ident', '.attribute', '.local', '.weak', '.cfi_startproc', '.cfi_endproc']);

// ------------------------------------------------------------ lexing

function stripComment(s: string): string {
  let q = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '\\') i++;
      else if (c === q) q = '';
    } else if (c === '"' || c === "'") q = c;
    else if (c === '#' || (c === '/' && s[i + 1] === '/')) return s.slice(0, i);
  }
  return s;
}

function splitOps(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let q = '';
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      cur += c;
      if (c === '\\') cur += s[++i] ?? '';
      else if (c === q) q = '';
      continue;
    }
    if (c === '"' || c === "'") q = c;
    if (c === '(') depth++;
    if (c === ')') depth--;
    if (c === ',' && depth === 0) {
      out.push(cur.trim());
      cur = '';
    } else cur += c;
  }
  if (cur.trim() || out.length) out.push(cur.trim());
  return out;
}

const ESC: Record<string, number> = { n: 10, t: 9, r: 13, '0': 0, '\\': 92, "'": 39, '"': 34, a: 7, b: 8, f: 12, v: 11, e: 27 };

function parseString(s: string): number[] {
  const t = s.trim();
  if (t.length < 2 || t[0] !== '"' || t[t.length - 1] !== '"')
    fail(`Строка ${t} должна быть в двойных кавычках, например "Привет".`, `The string ${t} must be in double quotes, for example "Hello".`);
  const body = t.slice(1, -1);
  const out: number[] = [];
  for (let i = 0; i < body.length; i++) {
    let c = body[i];
    if (c === '\\') {
      c = body[++i];
      if (c === 'x') {
        const h = body.slice(i + 1, i + 3);
        out.push(parseInt(h, 16));
        i += 2;
        continue;
      }
      if (!(c in ESC)) fail(`В строке встретилось неизвестное сочетание \\${c}.`, `The string has an unknown escape \\${c}.`);
      out.push(ESC[c]);
    } else out.push(...new TextEncoder().encode(c));
  }
  return out;
}

// ------------------------------------------------------------ expressions

interface Ctx {
  /** Resolves a symbol; undefined when not known yet (first pass). */
  sym(name: string): number | undefined;
  /** The address of the current line. */
  here: number;
  /** %pcrel_lo(label): the low part for the auipc at that label. */
  pcrelLo(label: string): number | undefined;
}

class Unknown {}
const UNKNOWN = new Unknown();

function evaluate(src: string, ctx: Ctx): number {
  const s = src.trim();
  let i = 0;
  const ws = () => {
    while (i < s.length && /\s/.test(s[i])) i++;
  };
  const bad = (): never =>
    fail(`Не удалось разобрать выражение «${s}»: здесь ожидалось число, метка или выражение из них.`, `Could not parse the expression "${s}": a number, a label or an expression of them was expected here.`);
  const primary = (): number => {
    ws();
    const c = s[i];
    if (c === '(') {
      i++;
      const v = expr();
      ws();
      if (s[i] !== ')') bad();
      i++;
      return v;
    }
    if (c === '-') {
      i++;
      return -primary();
    }
    if (c === '+') {
      i++;
      return primary();
    }
    if (c === '~') {
      i++;
      return ~primary();
    }
    if (c === '%') {
      const m = /^%(hi|lo|pcrel_hi|pcrel_lo)\s*\(/.exec(s.slice(i));
      if (!m) fail(`Оператор в «${s}» не знаком ассемблеру: есть только %hi, %lo, %pcrel_hi и %pcrel_lo.`, `The operator in "${s}" is unknown: there are only %hi, %lo, %pcrel_hi and %pcrel_lo.`);
      i += m![0].length;
      if (m![1] === 'pcrel_lo') {
        ws();
        const lm = /^([A-Za-z_.$][\w.$]*|\d+[bf])/.exec(s.slice(i));
        if (!lm) bad();
        i += lm![0].length;
        ws();
        if (s[i] !== ')') bad();
        i++;
        const v = ctx.pcrelLo(lm![0]);
        if (v === undefined) throw UNKNOWN;
        return v;
      }
      const v = expr();
      ws();
      if (s[i] !== ')') bad();
      i++;
      if (m![1] === 'hi') return ((v + 0x800) >>> 12) & 0xfffff;
      if (m![1] === 'lo') return (v << 20) >> 20;
      return (((v - ctx.here) | 0) + 0x800) >> 12 & 0xfffff;
    }
    if (c === "'") {
      const m = /^'(\\.|[^\\'])'/.exec(s.slice(i));
      if (!m) bad();
      i += m![0].length;
      const body = m![1];
      if (body[0] === '\\') {
        if (!(body[1] in ESC)) bad();
        return ESC[body[1]];
      }
      return body.codePointAt(0)!;
    }
    const num = /^(0x[0-9a-f_]+|0b[01_]+|0o[0-7_]+|\d[\d_]*)(?![\w.$])/i.exec(s.slice(i));
    if (num) {
      i += num[0].length;
      const t = num[0].replace(/_/g, '').toLowerCase();
      return t.startsWith('0b') ? parseInt(t.slice(2), 2) : t.startsWith('0o') ? parseInt(t.slice(2), 8) : Number(t);
    }
    const id = /^(\d+[bf](?![\w.$])|[A-Za-z_.$][\w.$]*)/.exec(s.slice(i));
    if (id) {
      i += id[0].length;
      if (id[0] === '.') return ctx.here;
      const v = ctx.sym(id[0]);
      if (v === undefined) throw UNKNOWN;
      return v;
    }
    return bad();
  };
  const levels: [string[], (a: number, b: number, op: string) => number][] = [
    [['|'], (a, b) => a | b],
    [['^'], (a, b) => a ^ b],
    [['&'], (a, b) => a & b],
    [['<<', '>>'], (a, b, op) => (op === '<<' ? a << b : a >> b)],
    [['+', '-'], (a, b, op) => (op === '+' ? a + b : a - b)],
    [
      ['*', '/', '%'],
      (a, b, op) => {
        if (op !== '*' && b === 0) fail(`В выражении «${s}» есть деление на ноль.`, `The expression "${s}" divides by zero.`);
        return op === '*' ? Math.imul(a, b) : op === '/' ? Math.trunc(a / b) : a % b;
      },
    ],
  ];
  const level = (k: number): number => {
    if (k === levels.length) return primary();
    let v = level(k + 1);
    for (;;) {
      ws();
      const op = levels[k][0].find((o) => s.startsWith(o, i) && !(o === '%' && /^%[a-z]/.test(s.slice(i))));
      if (!op) return v;
      i += op.length;
      v = levels[k][1](v, level(k + 1), op);
    }
  };
  const expr = () => level(0);
  if (!s) bad();
  const v = expr();
  ws();
  if (i < s.length) bad();
  return v;
}

// ------------------------------------------------------------ encoding

const enc = {
  r: (op: Op, rd: number, rs1: number, rs2: number) => op.bits | (rd << 7) | (rs1 << 15) | (rs2 << 20),
  i: (op: Op, rd: number, rs1: number, imm: number) => op.bits | (rd << 7) | (rs1 << 15) | ((imm & 0xfff) << 20),
  s: (op: Op, rs2: number, rs1: number, imm: number) => op.bits | ((imm & 0x1f) << 7) | (rs1 << 15) | (rs2 << 20) | (((imm >> 5) & 0x7f) << 25),
  b: (op: Op, rs1: number, rs2: number, off: number) =>
    op.bits | (((off >> 11) & 1) << 7) | (((off >> 1) & 0xf) << 8) | (rs1 << 15) | (rs2 << 20) | (((off >> 5) & 0x3f) << 25) | (((off >> 12) & 1) << 31),
  u: (op: Op, rd: number, imm: number) => op.bits | (rd << 7) | ((imm & 0xfffff) << 12),
  j: (op: Op, rd: number, off: number) => op.bits | (rd << 7) | (((off >> 12) & 0xff) << 12) | (((off >> 11) & 1) << 20) | (((off >> 1) & 0x3ff) << 21) | (((off >> 20) & 1) << 31),
};

function sizeOf(name: string, ops: string[], known: (e: string) => number | undefined): number {
  switch (name) {
    case 'li': {
      const v = ops.length === 2 ? known(ops[1]) : 0;
      return v !== undefined && v >= -2048 && v <= 2047 ? 4 : v !== undefined && ((v << 20) >> 20) === 0 ? 4 : 8;
    }
    case 'la':
    case 'lla':
      return 8;
    case 'lb':
    case 'lh':
    case 'lw':
    case 'lbu':
    case 'lhu':
      return ops.length === 2 && !/[([\]]/.test(ops[1]) ? 8 : 4;
    case 'sb':
    case 'sh':
    case 'sw':
      return ops.length === 3 ? 8 : 4;
  }
  return 4;
}

// ------------------------------------------------------------ the assembler

export function assemble(src: string, opts: AsmOptions = {}): AsmResult {
  const errors: AsmError[] = [];
  const items: Item[] = [];
  const labels = new Map<string, { sec: Sec; off: number; line: number }>();
  const numLabels = new Map<string, { sec: Sec; off: number; idx: number }[]>();
  const equs = new Map<string, { expr: string; line: number; value?: number }>();
  const off: Record<Sec, number> = { text: 0, data: 0 };
  let sec: Sec = 'text';
  const lines = src.split(/\r?\n/);

  const constOnly = (e: string): number | undefined => {
    try {
      return evaluate(e, { sym: (n) => equValue(n), here: 0, pcrelLo: () => undefined });
    } catch (x) {
      if (x === UNKNOWN) return undefined;
      throw x;
    }
  };
  const equValue = (n: string): number | undefined => {
    const q = equs.get(n);
    if (!q) return undefined;
    if (q.value === undefined) q.value = constOnly(q.expr);
    return q.value;
  };
  const need = (e: string, what: Bi): number => {
    const v = constOnly(e);
    if (v === undefined) fail(`${what.ru} должно быть числом, известным сразу, а в «${e}» есть метка, адрес которой ещё не определён.`, `${what.en} must be a number known at once, and "${e}" uses a label whose address is not known yet.`);
    return v!;
  };

  // Pass 1.
  lines.forEach((raw, k) => {
    const line = k + 1;
    let s = stripComment(raw).trim();
    try {
      for (;;) {
        const m = /^([A-Za-z_.$][\w.$]*|\d+)\s*:/.exec(s);
        if (!m) break;
        const name = m[1];
        if (/^\d+$/.test(name)) {
          const l = numLabels.get(name) ?? [];
          l.push({ sec, off: off[sec], idx: items.length });
          numLabels.set(name, l);
        } else {
          const prev = labels.get(name);
          if (prev) errors.push({ line, msg: bi(`Метка «${name}» уже определена в строке ${prev.line}; у каждой метки должно быть одно место.`, `The label "${name}" is already defined on line ${prev.line}; a label can mark only one place.`) });
          else labels.set(name, { sec, off: off[sec], line });
        }
        s = s.slice(m[0].length).trim();
      }
      if (!s) return;
      const sp = /^(\S+)\s*(.*)$/.exec(s)!;
      const name = sp[1].toLowerCase();
      const ops = splitOps(sp[2]);
      if (name.startsWith('.')) {
        let size = 0;
        switch (name) {
          case '.text':
            sec = 'text';
            return;
          case '.data':
          case '.rodata':
          case '.bss':
            sec = 'data';
            return;
          case '.section': {
            const n = (ops[0] ?? '').split(/\s/)[0];
            if (/^\.text/.test(n)) sec = 'text';
            else if (/^\.(data|rodata|bss|sdata|sbss)/.test(n)) sec = 'data';
            else fail(`Раздел «${n}» не знаком ассемблеру курса: есть .text для команд и .data, .rodata, .bss для данных.`, `The section "${n}" is unknown to the course assembler: there is .text for instructions and .data, .rodata, .bss for data.`);
            return;
          }
          case '.equ':
          case '.set': {
            if (ops.length !== 2 || !/^[A-Za-z_.$][\w.$]*$/.test(ops[0]))
              fail(`Директива ${name} записывается так: ${name} ИМЯ, выражение.`, `The directive ${name} is written as ${name} NAME, expression.`);
            equs.set(ops[0], { expr: ops[1], line });
            return;
          }
          case '.word':
          case '.long':
          case '.4byte':
            size = 4 * ops.length;
            break;
          case '.half':
          case '.short':
          case '.2byte':
            size = 2 * ops.length;
            break;
          case '.byte':
            size = ops.length;
            break;
          case '.string':
          case '.asciz':
          case '.ascii':
            size = ops.reduce((n, o) => n + parseString(o).length + (name === '.ascii' ? 0 : 1), 0);
            break;
          case '.space':
          case '.zero':
            size = need(ops[0] ?? '', bi('Размер в .space', 'The size in .space'));
            if (size < 0) fail('Размер в .space не может быть отрицательным.', 'The size in .space cannot be negative.');
            break;
          case '.align':
          case '.p2align':
          case '.balign': {
            const n = need(ops[0] ?? '', bi('Выравнивание', 'The alignment'));
            const a = name === '.balign' ? n : 2 ** n;
            if (a < 1 || a > 4096 || (a & (a - 1)) !== 0) fail('Выравнивание должно быть степенью двойки не больше 4096.', 'The alignment must be a power of two no greater than 4096.');
            size = (a - (off[sec] % a)) % a;
            break;
          }
          default:
            if (IGNORED.has(name)) return;
            fail(`Директива ${name} не поддерживается. Ассемблер курса понимает ${DIRECTIVES}.`, `The directive ${name} is not supported. The course assembler understands ${DIRECTIVES}.`);
        }
        items.push({ line, sec, off: off[sec], size, name, ops, idx: items.length });
        off[sec] += size;
        return;
      }
      if (!(name in OPS) && !(name in PSEUDO_SHAPES) && !/^(lr|sc|amo\w+)\.w\.(aq|rl|aqrl)$/.test(name)) {
        fail(
          `Команда «${sp[1]}» не знакома ассемблеру. Проверьте написание: например, сложение записывается как add, а загрузка слова из памяти как lw.`,
          `The assembler does not know the instruction "${sp[1]}". Check the spelling: addition, for example, is written add, and loading a word from memory is lw.`,
        );
      }
      if (off[sec] % 4)
        fail(
          'Команда стоит по адресу, который не делится на 4, потому что выше в этом разделе данные заняли нечётное число байт. Поставьте перед командой .align 2.',
          'The instruction sits at an address that is not a multiple of 4, because data above it in this section took an odd number of bytes. Put .align 2 before the instruction.',
        );
      const size = sizeOf(name, ops, constOnly);
      items.push({ line, sec, off: off[sec], size, name, ops, idx: items.length });
      off[sec] += size;
    } catch (x) {
      if (x instanceof AsmFail) errors.push({ line, msg: x.msg });
      else throw x;
    }
  });

  const textBase = (opts.textBase ?? MAP.RAM) | 0;
  const dataBase = (opts.dataBase ?? (textBase + Math.ceil(off.text / 4096) * 4096)) | 0;
  const base: Record<Sec, number> = { text: textBase, data: dataBase };
  const symbols: Record<string, number> = {};
  for (const [n, l] of labels) symbols[n] = (base[l.sec] + l.off) | 0;

  const text = new Uint8Array(off.text);
  const data = new Uint8Array(off.data);
  const out: Record<Sec, Uint8Array> = { text, data };
  const lineOf: Record<number, number> = {};
  const auipcTargets = new Map<number, number>();

  // Pass 2.
  for (const it of items) {
    const here = (base[it.sec] + it.off) | 0;
    const buf = out[it.sec];
    const at = it.off;
    const numRef = (name: string): number | undefined => {
      const m = /^(\d+)([bf])$/.exec(name);
      if (!m) return undefined;
      const l = numLabels.get(m[1]) ?? [];
      const hit = m[2] === 'b' ? [...l].reverse().find((e) => e.idx <= it.idx) : l.find((e) => e.idx > it.idx);
      if (!hit)
        fail(
          `Ссылка ${name} ведёт на метку ${m[1]}: ${m[2] === 'b' ? 'выше' : 'ниже'} этой строки, а такой метки там нет.`,
          `The reference ${name} points to the label ${m[1]}: ${m[2] === 'b' ? 'above' : 'below'} this line, and there is no such label there.`,
        );
      return (base[hit!.sec] + hit!.off) | 0;
    };
    const ctx: Ctx = {
      here,
      sym: (n) => {
        if (/^\d+[bf]$/.test(n)) return numRef(n);
        if (n in symbols) return symbols[n];
        const e = equValue(n);
        if (e !== undefined) return e;
        if (equs.has(n))
          fail(`Константа «${n}» задана через метку или другую неизвестную величину; в .equ можно использовать только числа и другие константы.`, `The constant "${n}" is defined by a label or another unknown value; .equ can use only numbers and other constants.`);
        return fail(
          `Метка «${n}» нигде не определена. Метку ставят в начале строки с двоеточием, например «${n}:».`,
          `The label "${n}" is not defined anywhere. A label goes at the start of a line with a colon, for example "${n}:".`,
        );
      },
      pcrelLo: (label) => {
        const a = /^\d+[bf]$/.test(label) ? numRef(label)! : symbols[label];
        if (a === undefined)
          fail(`Метка «${label}» в %pcrel_lo нигде не определена.`, `The label "${label}" in %pcrel_lo is not defined anywhere.`);
        const t = auipcTargets.get(a!);
        if (t === undefined)
          fail(`%pcrel_lo(${label}) должен ссылаться на метку команды auipc с %pcrel_hi.`, `%pcrel_lo(${label}) must refer to the label of an auipc with %pcrel_hi.`);
        return (((t! - a!) | 0) << 20) >> 20;
      },
    };
    const val = (e: string) => evaluate(e, ctx) | 0;
    const emit = (w: number, k = 0) => {
      buf[at + k] = w;
      buf[at + k + 1] = w >> 8;
      buf[at + k + 2] = w >> 16;
      buf[at + k + 3] = w >> 24;
    };
    try {
      if (it.name.startsWith('.')) {
        assembleData(it, buf, at, val);
        continue;
      }
      lineOf[here >>> 0] = it.line;
      if (it.size === 8) lineOf[(here + 4) >>> 0] = it.line;
      const words = encodeLine(it, here, val, auipcTargets);
      words.forEach((w, k) => emit(w, 4 * k));
    } catch (x) {
      if (x instanceof AsmFail) errors.push({ line: it.line, msg: x.msg });
      else if (x === UNKNOWN) errors.push({ line: it.line, msg: bi('В строке есть неизвестная величина.', 'The line uses an unknown value.') });
      else throw x;
    }
  }
  for (const [n, q] of equs) {
    const v = equValue(n);
    if (v !== undefined) symbols[n] = v;
    else if (!(n in symbols)) errors.push({ line: q.line, msg: bi(`Значение константы «${n}» не удалось вычислить: в нём есть неизвестная метка.`, `The value of the constant "${n}" could not be computed: it uses an unknown label.`) });
  }
  errors.sort((a, b) => a.line - b.line);
  return {
    ok: errors.length === 0,
    errors,
    text: { addr: textBase, bytes: text },
    data: { addr: dataBase, bytes: data },
    symbols,
    entry: symbols._start ?? textBase,
    lines: lineOf,
  };
}

function assembleData(it: Item, buf: Uint8Array, at: number, val: (e: string) => number): void {
  const put = (v: number, n: number) => {
    for (let k = 0; k < n; k++) buf[at++] = v >> (8 * k);
  };
  const range = (v: number, n: number) => {
    const lo = -(2 ** (8 * n - 1));
    const hi = 2 ** (8 * n) - 1;
    if (v < lo || v > hi)
      fail(`Число ${v} не помещается в ${n === 1 ? 'один байт' : n === 2 ? 'два байта' : 'четыре байта'}: допустимы значения от ${lo} до ${hi}.`, `The number ${v} does not fit into ${pluralEn(n, 'byte')}: the values from ${lo} to ${hi} are allowed.`);
  };
  switch (it.name) {
    case '.word':
    case '.long':
    case '.4byte':
      for (const o of it.ops) put(val(o), 4);
      return;
    case '.half':
    case '.short':
    case '.2byte':
      for (const o of it.ops) {
        const v = val(o);
        range(v, 2);
        put(v, 2);
      }
      return;
    case '.byte':
      for (const o of it.ops) {
        const v = val(o);
        range(v, 1);
        put(v, 1);
      }
      return;
    case '.string':
    case '.asciz':
    case '.ascii':
      for (const o of it.ops) {
        for (const b of parseString(o)) put(b, 1);
        if (it.name !== '.ascii') put(0, 1);
      }
      return;
    case '.space':
    case '.zero': {
      const fill = it.ops[1] !== undefined ? val(it.ops[1]) : 0;
      for (let k = 0; k < it.size; k++) put(fill, 1);
      return;
    }
    default:
      // .align and .balign pad with zeros; in .text the padding is nops.
      for (let k = 0; k < it.size; k += 4) if (it.sec === 'text' && it.size - k >= 4) put(0x13, 4);
  }
}

function shapeText(name: string): string {
  const shape = name in PSEUDO_SHAPES ? PSEUDO_SHAPES[name] : SHAPES[OPS[name.replace(/\.(aq|rl|aqrl)$/, '')].fmt];
  return shape ? `${name} ${shape}` : name;
}

function encodeLine(it: Item, pc: number, val: (e: string) => number, auipcTargets: Map<number, number>): number[] {
  const { name, ops } = it;
  const shape = shapeText(name);
  const count = (...n: number[]) => {
    if (n.includes(ops.length)) return;
    const want = n[0];
    if (want === 0) fail(`У команды ${name} нет операндов, а в строке их ${ops.length}.`, `The instruction ${name} takes no operands, and the line has ${ops.length}.`);
    fail(
      `Команде ${name} нужно ${want} ${plural(want, 'операнд', 'операнда', 'операндов')} в виде «${shape}», а в строке ${plural(ops.length, 'указан', 'указано', 'указано')} ${ops.length}.`,
      `The instruction ${name} needs ${pluralEn(want, 'operand')} in the form "${shape}", and the line has ${ops.length}.`,
    );
  };
  const reg = (s: string): number => {
    const n = regNumber(s);
    if (n < 0) {
      if (/^x\d+$/i.test(s))
        fail(`Регистра «${s}» нет: у RISC-V 32 регистра, от x0 до x31.`, `There is no register "${s}": RISC-V has 32 registers, from x0 to x31.`);
      fail(
        `На месте «${s}» команде ${name} нужен регистр: x0…x31 или его имя, например a0, t1, sp. Полная запись команды: ${shape}.`,
        `The instruction ${name} needs a register in place of "${s}": x0…x31 or its name, such as a0, t1, sp. The full form is ${shape}.`,
      );
    }
    return n;
  };
  const imm = (s: string, lo: number, hi: number, what: Bi, hint?: Bi): number => {
    const v = val(s);
    if (v < lo || v > hi)
      fail(
        `Число ${v} не помещается в ${what.ru} команды ${name}: допустимы значения от ${lo} до ${hi}.${hint ? ' ' + hint.ru : ''}`,
        `The number ${v} does not fit into the ${what.en} of ${name}: the values from ${lo} to ${hi} are allowed.${hint ? ' ' + hint.en : ''}`,
      );
    return v;
  };
  const imm12 = (s: string) => imm(s, -2048, 2047, bi('12-битное поле', '12-bit field'), bi('Большое число загружают в регистр командой li.', 'A large number is loaded into a register with li.'));
  const mem = (s: string): [number, number] => {
    const m = /^(.*)\(\s*([\w$]+)\s*\)$/.exec(s.trim());
    if (!m)
      fail(
        `Адрес памяти «${s}» записывается как смещение и регистр в скобках, например 8(sp) или 0(a0).`,
        `The memory address "${s}" is written as an offset and a register in parentheses, for example 8(sp) or 0(a0).`,
      );
    return [m![1].trim() ? imm12(m![1]) : 0, reg(m![2])];
  };
  const target = (s: string, bits: number): number => {
    const t = val(s);
    const d = (t - pc) | 0;
    if (t & 3)
      fail(`Переход ведёт на адрес 0x${(t >>> 0).toString(16)}, который не делится на 4, а команды лежат только по таким адресам.`, `The jump goes to 0x${(t >>> 0).toString(16)}, which is not a multiple of 4, and instructions sit only at such addresses.`);
    const lim = 2 ** (bits - 1);
    if (d < -lim || d >= lim)
      fail(
        `Цель перехода «${s}» слишком далеко: команда ${name} достаёт на ±${lim} байт, а до цели ${d} байт.${bits === 13 ? ' Для дальнего перехода используйте j или jal.' : ''}`,
        `The jump target "${s}" is too far: ${name} reaches ±${lim} bytes, and the target is ${d} bytes away.${bits === 13 ? ' Use j or jal for a far jump.' : ''}`,
      );
    return d;
  };
  const csr = (s: string): number => {
    const k = s.toLowerCase();
    if (k in CSRS) return CSRS[k];
    try {
      const v = val(s);
      if (v >= 0 && v < 4096) return v;
    } catch {
      /* fall through */
    }
    return fail(`Регистра управления (CSR) «${s}» нет. Такие регистры называются, например, mstatus, mtvec, mepc, mcause, satp.`, `There is no control and status register (CSR) "${s}". Such registers are, for example, mstatus, mtvec, mepc, mcause, satp.`);
  };
  const uimm5 = (s: string) => imm(s, 0, 31, bi('5-битное поле', '5-bit field'));
  const O = (n: string) => OPS[n];
  const addi = (rd: number, rs: number, v: number) => enc.i(O('addi'), rd, rs, v);
  const pcrel = (sym: string, at = pc): [number, number] => {
    const t = val(sym);
    const d = (t - at) | 0;
    const hi = ((d + 0x800) >> 12) & 0xfffff;
    return [hi, (d << 20) >> 20];
  };

  // Pseudo-instructions.
  switch (name) {
    case 'nop':
      count(0);
      return [addi(0, 0, 0)];
    case 'li': {
      count(2);
      const rd = reg(ops[0]);
      const v = val(ops[1]);
      if (v < -0x80000000 || v > 0xffffffff)
        fail(`Число ${v} не помещается в 32-битный регистр: допустимы значения от −2147483648 до 4294967295.`, `The number ${v} does not fit into a 32-bit register: the values from −2147483648 to 4294967295 are allowed.`);
      const w = v | 0;
      const hi = ((w + 0x800) >>> 12) & 0xfffff;
      const lo = (w << 20) >> 20;
      if (it.size === 4) return [w >= -2048 && w <= 2047 ? addi(rd, 0, w) : enc.u(O('lui'), rd, hi)];
      return [enc.u(O('lui'), rd, hi), addi(rd, rd, lo)];
    }
    case 'la':
    case 'lla': {
      count(2);
      const rd = reg(ops[0]);
      const [hi, lo] = pcrel(ops[1]);
      auipcTargets.set(pc, val(ops[1]));
      return [enc.u(O('auipc'), rd, hi), addi(rd, rd, lo)];
    }
    case 'mv':
      count(2);
      return [addi(reg(ops[0]), reg(ops[1]), 0)];
    case 'not':
      count(2);
      return [enc.i(O('xori'), reg(ops[0]), reg(ops[1]), -1)];
    case 'neg':
      count(2);
      return [enc.r(O('sub'), reg(ops[0]), 0, reg(ops[1]))];
    case 'seqz':
      count(2);
      return [enc.i(O('sltiu'), reg(ops[0]), reg(ops[1]), 1)];
    case 'snez':
      count(2);
      return [enc.r(O('sltu'), reg(ops[0]), 0, reg(ops[1]))];
    case 'sltz':
      count(2);
      return [enc.r(O('slt'), reg(ops[0]), reg(ops[1]), 0)];
    case 'sgtz':
      count(2);
      return [enc.r(O('slt'), reg(ops[0]), 0, reg(ops[1]))];
    case 'beqz':
    case 'bnez':
    case 'bgez':
    case 'bltz':
      count(2);
      return [enc.b(O({ beqz: 'beq', bnez: 'bne', bgez: 'bge', bltz: 'blt' }[name]!), reg(ops[0]), 0, target(ops[1], 13))];
    case 'blez':
      count(2);
      return [enc.b(O('bge'), 0, reg(ops[0]), target(ops[1], 13))];
    case 'bgtz':
      count(2);
      return [enc.b(O('blt'), 0, reg(ops[0]), target(ops[1], 13))];
    case 'bgt':
    case 'ble':
    case 'bgtu':
    case 'bleu':
      count(3);
      return [enc.b(O({ bgt: 'blt', ble: 'bge', bgtu: 'bltu', bleu: 'bgeu' }[name]!), reg(ops[1]), reg(ops[0]), target(ops[2], 13))];
    case 'j':
      count(1);
      return [enc.j(O('jal'), 0, target(ops[0], 21))];
    case 'call':
    case 'tail':
      count(1);
      return [enc.j(O('jal'), name === 'call' ? 1 : 0, target(ops[0], 21))];
    case 'jr':
      count(1);
      return [enc.i(O('jalr'), 0, reg(ops[0]), 0)];
    case 'ret':
      count(0);
      return [enc.i(O('jalr'), 0, 1, 0)];
    case 'csrr':
      count(2);
      return [enc.i(O('csrrs'), reg(ops[0]), 0, csr(ops[1]))];
    case 'csrw':
    case 'csrs':
    case 'csrc':
      count(2);
      return [enc.i(O({ csrw: 'csrrw', csrs: 'csrrs', csrc: 'csrrc' }[name]!), 0, reg(ops[1]), csr(ops[0]))];
    case 'csrwi':
    case 'csrsi':
    case 'csrci':
      count(2);
      return [enc.i(O({ csrwi: 'csrrwi', csrsi: 'csrrsi', csrci: 'csrrci' }[name]!), 0, uimm5(ops[1]), csr(ops[0]))];
    case 'rdcycle':
    case 'rdcycleh':
    case 'rdtime':
    case 'rdtimeh':
    case 'rdinstret':
    case 'rdinstreth':
      count(1);
      return [enc.i(O('csrrs'), reg(ops[0]), 0, CSRS[name.slice(2)])];
  }

  const base = name.replace(/\.(aq|rl|aqrl)$/, '');
  const ordering = name.endsWith('.aqrl') ? 3 << 25 : name.endsWith('.aq') ? 1 << 26 : name.endsWith('.rl') ? 1 << 25 : 0;
  const op = OPS[base];
  switch (op.fmt) {
    case 'R':
      count(3);
      return [enc.r(op, reg(ops[0]), reg(ops[1]), reg(ops[2]))];
    case 'I':
      count(3);
      return [enc.i(op, reg(ops[0]), reg(ops[1]), imm12(ops[2]))];
    case 'SH':
      count(3);
      return [enc.i(op, reg(ops[0]), reg(ops[1]), imm(ops[2], 0, 31, bi('поле сдвига', 'shift amount'))) | (op.bits & 0xfe000000)];
    case 'L': {
      if (ops.length === 2 && !/[([\]]/.test(ops[1])) {
        const rd = reg(ops[0]);
        const [hi, lo] = pcrel(ops[1]);
        return [enc.u(O('auipc'), rd, hi), enc.i(op, rd, rd, lo)];
      }
      count(2);
      const [o, rs] = mem(ops[1]);
      return [enc.i(op, reg(ops[0]), rs, o)];
    }
    case 'S': {
      if (ops.length === 3) {
        const rt = reg(ops[2]);
        const [hi, lo] = pcrel(ops[1]);
        return [enc.u(O('auipc'), rt, hi), enc.s(op, reg(ops[0]), rt, lo)];
      }
      count(2);
      const [o, rs] = mem(ops[1]);
      return [enc.s(op, reg(ops[0]), rs, o)];
    }
    case 'B':
      count(3);
      return [enc.b(op, reg(ops[0]), reg(ops[1]), target(ops[2], 13))];
    case 'U': {
      count(2);
      const rd = reg(ops[0]);
      if (base === 'auipc' && /^%pcrel_hi\s*\(/.test(ops[1].trim())) {
        const inner = ops[1].trim().replace(/^%pcrel_hi\s*\(/, '').replace(/\)\s*$/, '');
        auipcTargets.set(pc, val(inner));
      }
      return [enc.u(op, rd, imm(ops[1], 0, 0xfffff, bi('20-битное поле', '20-bit field'), bi('Старшие 20 бит адреса дают %hi(метка).', 'The upper 20 bits of an address are given by %hi(label).')))];
    }
    case 'J':
      if (ops.length === 1) return [enc.j(op, 1, target(ops[0], 21))];
      count(2, 1);
      return [enc.j(op, reg(ops[0]), target(ops[1], 21))];
    case 'JALR':
      if (ops.length === 1) return [enc.i(op, 1, reg(ops[0]), 0)];
      if (ops.length === 2) {
        const [o, rs] = mem(ops[1]);
        return [enc.i(op, reg(ops[0]), rs, o)];
      }
      count(3, 2, 1);
      return [enc.i(op, reg(ops[0]), reg(ops[1]), imm12(ops[2]))];
    case 'CSR':
      count(3);
      return [enc.i(op, reg(ops[0]), reg(ops[2]), csr(ops[1]))];
    case 'CSRI':
      count(3);
      return [enc.i(op, reg(ops[0]), uimm5(ops[2]), csr(ops[1]))];
    case 'SYS':
      count(0);
      return [op.bits];
    case 'SFENCE':
      count(0, 1, 2);
      return [op.bits | ((ops[0] ? reg(ops[0]) : 0) << 15) | ((ops[1] ? reg(ops[1]) : 0) << 20)];
    case 'FENCE': {
      if (!ops.length) return [op.bits | (0xff << 20)];
      count(2);
      const set = (s: string) => {
        if (!/^[iorw]+$/i.test(s)) fail(`Операнд fence «${s}» составляют из букв i, o, r, w, например iorw.`, `A fence operand "${s}" is made of the letters i, o, r, w, for example iorw.`);
        return [...'wroi'].reduce((v, c, k) => v | (s.toLowerCase().includes(c) ? 1 << k : 0), 0);
      };
      return [op.bits | (set(ops[0]) << 24) | (set(ops[1]) << 20)];
    }
    case 'LR': {
      count(2);
      const [o, rs] = mem(ops[1]);
      if (o) fail('У атомарных команд адрес записывается без смещения, например (a0).', 'Atomic instructions take an address without an offset, for example (a0).');
      return [op.bits | ordering | (reg(ops[0]) << 7) | (rs << 15)];
    }
    default: {
      count(3);
      const [o, rs] = mem(ops[2]);
      if (o) fail('У атомарных команд адрес записывается без смещения, например (a0).', 'Atomic instructions take an address without an offset, for example (a0).');
      return [op.bits | ordering | (reg(ops[0]) << 7) | (rs << 15) | (reg(ops[1]) << 20)];
    }
  }
}

/** Loads an assembled program into the machine and points every hart at its entry. */
export function loadProgram(m: Machine, r: AsmResult): void {
  m.loadBytes(r.text.addr, r.text.bytes);
  m.loadBytes(r.data.addr, r.data.bytes);
  m.setEntry(r.entry);
}
