// The assembler of the teaching machine, driven by the profile: mnemonics,
// operand templates and field encodings all come from Profile, so every
// profile gets an assembler with labels and data directives for free.
//
//   loop:  LOAD sum      ; a comment
//          ADD  n        // also a comment
//          JMP  loop
//   sum:   .word 0       ; or the profile's own directive (DATA, NUM…)
//          .org 20       ; continue at cell 20
//
// Two passes: the first places labels, the second encodes. Errors carry the
// source line and a message in both languages.

import { bi, type Bi } from '../../core/i18n';
import { compile, fieldPut, operandFields, wrap, type FieldDef, type Profile } from './core';

export interface AsmError {
  line: number;
  msg: Bi;
}

export interface AsmResult {
  cells: number[];
  errors: AsmError[];
  labels: Record<string, number>;
  /** Source line of each cell the program filled (undefined for untouched cells). */
  lineOf: (number | undefined)[];
}

interface Item {
  line: number;
  addr: number;
  kind: 'instr' | 'data';
  mnem: string;
  ops: string;
  values: string[];
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function stripComment(s: string): string {
  let out = '';
  let q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "'") q = !q;
    if (!q && (c === ';' || (c === '/' && s[i + 1] === '/'))) break;
    out += c;
  }
  return out.trim();
}

export function parseNumber(s: string): number | null {
  const t = s.trim();
  if (/^[-+]?\d+$/.test(t)) return parseInt(t, 10);
  if (/^-?0x[0-9a-f]+$/i.test(t)) return (t.startsWith('-') ? -1 : 1) * parseInt(t.replace(/^-?0x/i, ''), 16);
  if (/^-?0b[01]+$/i.test(t)) return (t.startsWith('-') ? -1 : 1) * parseInt(t.replace(/^-?0b/i, ''), 2);
  if (/^'.'$/.test(t)) return t.charCodeAt(1);
  return null;
}

function templateRegex(tpl: string): { re: RegExp; names: string[] } {
  const names = operandFields(tpl);
  let src = '^\\s*';
  let i = 0;
  while (i < tpl.length) {
    const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(tpl.slice(i));
    if (m) {
      src += '([^,()\\s][^,()]*?)';
      i += m[0].length;
    } else if (/\s/.test(tpl[i])) i++;
    else {
      src += `\\s*${esc(tpl[i])}\\s*`;
      i++;
    }
  }
  src += '\\s*$';
  return { re: new RegExp(src), names };
}

export function assemble(p: Profile, src: string): AsmResult {
  const c = compile(p);
  const errors: AsmError[] = [];
  const labels: Record<string, number> = {};
  const items: Item[] = [];
  const byMnem = new Map<string, number[]>();
  c.instrs.forEach((x, i) => {
    const k = x.def.mnem.toUpperCase();
    byMnem.set(k, [...(byMnem.get(k) ?? []), i]);
  });
  const dataDirs = new Set(['.WORD', ...(p.dataDirective ? [p.dataDirective.toUpperCase()] : [])]);
  let addr = 0;
  src.split('\n').forEach((raw, li) => {
    const line = li + 1;
    let s = stripComment(raw);
    const lab = /^([A-Za-z_][A-Za-z0-9_]*)\s*:/.exec(s);
    if (lab) {
      if (lab[1] in labels) errors.push({ line, msg: bi(`Метка «${lab[1]}» уже определена выше.`, `The label “${lab[1]}” is already defined above.`) });
      labels[lab[1]] = addr;
      s = s.slice(lab[0].length).trim();
    }
    if (!s) return;
    const m = /^(\.?[A-Za-z_][A-Za-z0-9_]*)\s*(.*)$/.exec(s);
    if (!m) {
      errors.push({ line, msg: bi(`Не понимаю строку «${s}»: ожидаю команду, метку или директиву.`, `I do not understand the line “${s}”: I expect an instruction, a label or a directive.`) });
      return;
    }
    const word = m[1].toUpperCase();
    const rest = m[2].trim();
    if (word === '.ORG') {
      const n = parseNumber(rest);
      if (n === null || n < 0 || n >= p.cells) errors.push({ line, msg: bi(`После .org нужен адрес от 0 до ${p.cells - 1}.`, `.org needs an address from 0 to ${p.cells - 1}.`) });
      else addr = n;
      return;
    }
    if (dataDirs.has(word) || word === '.BYTE') {
      const values = rest ? rest.split(',').map((x) => x.trim()) : [];
      if (!values.length) errors.push({ line, msg: bi(`После ${m[1]} нужно хотя бы одно число.`, `${m[1]} needs at least one number.`) });
      const size = word === '.BYTE' ? 1 : p.instrCells;
      items.push({ line, addr, kind: 'data', values, mnem: word, ops: '' });
      addr += size * values.length;
      return;
    }
    if (!byMnem.has(word)) {
      errors.push({ line, msg: bi(`У этой машины нет команды «${m[1]}».`, `This machine has no instruction “${m[1]}”.`) });
      return;
    }
    items.push({ line, addr, kind: 'instr', mnem: word, ops: rest, values: [] });
    addr += p.instrCells;
  });

  const cells = new Array<number>(p.cells).fill(0);
  const lineOf: (number | undefined)[] = new Array(p.cells).fill(undefined);
  const put = (at: number, value: number, n: number, line: number) => {
    const u = wrap(value, Math.min(32, n * p.cellBits));
    for (let i = 0; i < n; i++) {
      const a = at + i;
      if (a >= p.cells) {
        errors.push({ line, msg: bi(`Программа не помещается в память: ячейки ${a} нет, их всего ${p.cells}.`, `The program does not fit in memory: there is no cell ${a}, there are only ${p.cells}.`) });
        return;
      }
      const k = (p.endian ?? 'little') === 'little' ? i : n - 1 - i;
      cells[a] = Math.floor(u / 2 ** (k * p.cellBits)) % 2 ** p.cellBits;
      lineOf[a] = line;
    }
  };

  const value = (txt: string, line: number, f: FieldDef | null, ia: number): number | null => {
    const t = txt.trim();
    if (f?.kind === 'reg') {
      const file = (p.files ?? []).find((x) => x.name === f.file);
      if (file) {
        const lower = t.toLowerCase();
        if (file.aliases && lower in file.aliases) return file.aliases[lower];
        const mm = new RegExp(`^${esc(file.prefix.toLowerCase())}(\\d+)$`).exec(lower);
        if (mm && +mm[1] < file.count) return +mm[1];
        errors.push({ line, msg: bi(`«${t}» — не регистр: регистры называются ${file.prefix}0…${file.prefix}${file.count - 1}.`, `“${t}” is not a register: the registers are ${file.prefix}0…${file.prefix}${file.count - 1}.`) });
        return null;
      }
    }
    const num = parseNumber(t);
    if (num !== null) return num;
    const lm = /^([A-Za-z_][A-Za-z0-9_]*)\s*(?:([+-])\s*(\S+))?$/.exec(t);
    if (!lm) {
      errors.push({ line, msg: bi(`«${t}» — не число и не метка.`, `“${t}” is neither a number nor a label.`) });
      return null;
    }
    if (!(lm[1] in labels)) {
      errors.push({ line, msg: bi(`Метка «${lm[1]}» нигде не определена.`, `The label “${lm[1]}” is not defined anywhere.`) });
      return null;
    }
    let v = labels[lm[1]];
    if (lm[2]) {
      const off = parseNumber(lm[3]);
      if (off === null) {
        errors.push({ line, msg: bi(`Не понимаю смещение «${lm[3]}».`, `I do not understand the offset “${lm[3]}”.`) });
        return null;
      }
      v += lm[2] === '-' ? -off : off;
    }
    if (f?.pcrel) v -= ia;
    return v;
  };

  for (const it of items) {
    if (it.kind === 'data') {
      const n = it.mnem === '.BYTE' ? 1 : p.instrCells;
      it.values.forEach((x, i) => {
        const v = value(x, it.line, null, it.addr);
        if (v === null) return;
        const bits = n * p.cellBits;
        if (v < -(2 ** (bits - 1)) || v >= 2 ** bits) {
          errors.push({ line: it.line, msg: bi(`Число ${v} не помещается в ${bits} бит.`, `The number ${v} does not fit in ${bits} bits.`) });
          return;
        }
        put(it.addr + i * n, v, n, it.line);
      });
      continue;
    }
    let lastErr: Bi | null = null;
    let done = false;
    for (const idx of byMnem.get(it.mnem)!) {
      const d = c.instrs[idx].def;
      const { re, names } = templateRegex(d.operands);
      const mm = re.exec(it.ops);
      if (!mm) {
        lastErr = d.operands
          ? bi(`Команде ${d.mnem} нужны операнды в виде «${d.mnem} ${d.operands}».`, `${d.mnem} needs operands written as “${d.mnem} ${d.operands}”.`)
          : bi(`У команды ${d.mnem} нет операндов, а в строке они есть.`, `${d.mnem} takes no operands, but the line has some.`);
        continue;
      }
      let w: number | null = d.match >>> 0;
      for (let k = 0; k < names.length && w !== null; k++) {
        const f = c.fields[names[k]];
        const v = value(mm[k + 1], it.line, f, it.addr);
        if (v === null) {
          w = null;
          break;
        }
        const nw = fieldPut(f, w, v);
        if (nw === null) {
          errors.push({ line: it.line, msg: bi(`Значение ${v} не помещается в поле «${f.name}» команды ${d.mnem}.`, `The value ${v} does not fit in the field “${f.name}” of ${d.mnem}.`) });
          w = null;
        } else w = nw;
      }
      if (w !== null) put(it.addr, w, p.instrCells, it.line);
      done = true;
      break;
    }
    if (!done && lastErr) errors.push({ line: it.line, msg: lastErr });
  }
  errors.sort((a, b) => a.line - b.line);
  return { cells, errors, labels, lineOf };
}
