// The csintro layer `csintro.toycpu` of the code runner (engine/code/
// extensions.ts): the learner's compiler of module 20 is judged by running
// what it produces on the toy computer of module 17 itself.
//
//   layer:csintro.toycpu.compile  the learner defines `compile_expr(text)`,
//     which returns a program for the toy computer in its assembly language
//     (engine/machine/README.md). For each expression of the check (from the
//     seed of the attempt) the check assembles the program with the engine's
//     own assembler for the profile toycpu, runs it on the engine's own core
//     with a limit of 1000 instructions and compares the signed number in
//     the cell labelled `result` with the value of the expression. The
//     program must stop with HALT. Nothing is simulated twice: the program
//     runs on the same machine as the widget of lesson 17.
//
// The layer also gives the learner a Python module `toycpu` with
// `run(program)`, so a compiled program can be tried in the editor before
// the check. That module is a second implementation of the same machine;
// tests/csintro-m20-models.test.ts runs a set of programs on both and
// requires the same cells, output, step count and stop reason.

import { bi, type Bi } from '../../../core/i18n';
import { registerLayer, type LayerApi } from '../../../engine/code/extensions';
import { makeRng, testSeed } from '../../../engine/code/rng';
import type { CaseReport, LayerTest, TestReport, Val } from '../../../engine/code/types';
import { fromPlain, toJS } from '../../../engine/code/values';
import { assemble } from '../../../engine/machine/asm';
import { createState, run, signed } from '../../../engine/machine/core';
import { toycpu } from '../../../engine/machine/profiles/toycpu';
import { compileSource, evaluate, randomExpr, treeOf } from './core';

/** The Python module `toycpu`: an assembler and a runner of the toy computer, the same machine as engine/machine with the profile toycpu. */
export const TOYCPU_PY = String.raw`
"""The toy computer of module 17: 32 cells of 8 bits, the accumulator A,
the program counter PC and the flags Z, N and V.

    run(program, inputs=(), limit=1000) -> dict

assembles the program (labels, DATA, comments after ; or //) and runs it.
The dict holds 'cells' (signed numbers), 'labels', 'out', 'steps',
'reason' ('halt', 'limit', 'illegal' or 'input'), 'A' and, when the program
has a label result, 'result' (the signed number in that cell).
"""

_OPS = {'LOAD': 0x20, 'STORE': 0x40, 'ADD': 0x60, 'SUB': 0x80, 'JMP': 0xA0, 'JZ': 0xC0, 'JN': 0xE0}
_BARE = {'HALT': 0x00, 'IN': 0x01, 'OUT': 0x02, 'LOADP': 0x03}


def _strip(line):
    out = []
    q = False
    for i, c in enumerate(line):
        if c == "'":
            q = not q
        if not q and (c == ';' or (c == '/' and line[i + 1:i + 2] == '/')):
            break
        out.append(c)
    return ''.join(out).strip()


def _num(t):
    t = t.strip()
    try:
        if t.lower().startswith(('0x', '-0x')):
            return int(t, 16)
        if t.lower().startswith(('0b', '-0b')):
            return int(t, 2)
        return int(t, 10)
    except ValueError:
        return None


def assemble(program):
    labels = {}
    items = []
    addr = 0
    for no, raw in enumerate(program.split('\n'), 1):
        s = _strip(raw)
        if ':' in s:
            head, rest = s.split(':', 1)
            if head.strip().isidentifier():
                if head.strip() in labels:
                    raise ValueError('line %d: the label %s is already defined' % (no, head.strip()))
                labels[head.strip()] = addr
                s = rest.strip()
        if not s:
            continue
        parts = s.split(None, 1)
        word = parts[0].upper()
        arg = parts[1].strip() if len(parts) > 1 else ''
        if word == '.ORG':
            addr = _num(arg)
            continue
        if word in ('DATA', '.WORD', '.BYTE'):
            for v in [x for x in arg.split(',') if x.strip()]:
                items.append((no, addr, 'data', v))
                addr += 1
            continue
        if word not in _OPS and word not in _BARE and word != 'LOADI':
            raise ValueError('line %d: the toy computer has no instruction %s' % (no, parts[0]))
        items.append((no, addr, word, arg))
        addr += 1
    cells = [0] * 32

    def value(t, no):
        n = _num(t)
        if n is not None:
            return n
        name = t.strip()
        if name not in labels:
            raise ValueError('line %d: the label %s is not defined' % (no, name))
        return labels[name]

    for no, at, word, arg in items:
        if at >= 32:
            raise ValueError('line %d: the program does not fit in 32 cells' % no)
        if word == 'data':
            v = value(arg, no)
            if v < -128 or v > 255:
                raise ValueError('line %d: the number %d does not fit in 8 bits' % (no, v))
            cells[at] = v & 0xFF
        elif word in _BARE:
            cells[at] = _BARE[word]
        elif word == 'LOADI':
            v = value(arg, no)
            if not 0 <= v <= 15:
                raise ValueError('line %d: LOADI takes a number from 0 to 15' % no)
            cells[at] = 0x10 | v
        else:
            a = value(arg, no)
            if not 0 <= a <= 31:
                raise ValueError('line %d: the address %d is not a cell of the toy computer' % (no, a))
            cells[at] = _OPS[word] | a
    return cells, labels


def _s(v):
    return v - 256 if v >= 128 else v


def run(program, inputs=(), limit=1000):
    cells, labels = assemble(program)
    inputs = list(inputs)
    a = pc = steps = 0
    z = n = v = 0
    out = []
    reason = 'limit'
    while steps < limit:
        word = cells[pc]
        pc = (pc + 1) & 31
        steps += 1
        op, addr = word & 0xE0, word & 0x1F
        if word == 0x00:
            reason = 'halt'
            break
        elif word == 0x01:
            if not inputs:
                steps -= 1
                reason = 'input'
                break
            a = inputs.pop(0) & 0xFF
            z, n = int(a == 0), a >> 7
        elif word == 0x02:
            out.append(_s(a))
        elif word == 0x03:
            a = cells[a & 31]
            z, n = int(a == 0), a >> 7
        elif word & 0xF0 == 0x10:
            a = word & 0x0F
            z, n = int(a == 0), 0
        elif op == 0x20:
            a = cells[addr]
            z, n = int(a == 0), a >> 7
        elif op == 0x40:
            cells[addr] = a
        elif op in (0x60, 0x80):
            b = cells[addr] if op == 0x60 else (~cells[addr]) & 0xFF
            full = a + b + (1 if op == 0x80 else 0)
            r = full & 0xFF
            exact = _s(a) + _s(cells[addr]) if op == 0x60 else _s(a) - _s(cells[addr])
            v = int(exact != _s(r))
            a = r
            z, n = int(a == 0), a >> 7
        elif op == 0xA0:
            pc = addr
        elif op == 0xC0:
            if z:
                pc = addr
        elif op == 0xE0:
            if n:
                pc = addr
        else:
            reason = 'illegal'
            break
    res = {'cells': [_s(c) for c in cells], 'labels': labels, 'out': out, 'steps': steps, 'reason': reason, 'A': _s(a)}
    if 'result' in labels:
        res['result'] = _s(cells[labels['result']])
    return res
`;

export interface CompileTest extends LayerTest {
  kind: 'layer:csintro.toycpu.compile';
  /** Expressions to try. */
  count: number;
  /** Numbers per expression, from and to. */
  terms: [number, number];
  lo: number;
  hi: number;
  /** Brackets may appear (the lab) or not (the lesson's sums and differences). */
  parens: boolean;
  /** Fixed expressions tried first. */
  examples?: string[];
}

/** The expressions of a check: fixed ones first, then seeded ones whose value fits in a signed byte and whose reference program fits in memory. */
export function compileCases(t: Pick<CompileTest, 'count' | 'terms' | 'lo' | 'hi' | 'parens' | 'examples' | 'id'>, seed: string): string[] {
  const r = makeRng(testSeed(seed, t.id));
  const out = [...(t.examples ?? [])];
  let guard = 0;
  while (out.length < t.count && guard++ < 10_000) {
    const raw = randomExpr(r, r.int(t.terms[0], t.terms[1]), '+-', t.lo, t.hi);
    const src = t.parens ? raw : raw.replace(/[()]/g, '');
    const v = evaluate(treeOf(src));
    if (v < -128 || v > 127) continue;
    if (assemble(toycpu, compileSource(src)).errors.length) continue;
    out.push(src);
  }
  return out;
}

const T = {
  title: bi('Программа для игрушечного компьютера считает то же, что выражение', 'The program for the toy computer computes the same as the expression'),
  nofn: bi('В программе нет функции `compile_expr`: проверка вызывает эту функцию.', 'The program has no function `compile_expr`: the check calls exactly that one.'),
};

const fmt = (b: Bi, v: Record<string, string | number>): Bi => ({ ru: b.ru.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k])), en: b.en.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k])) });

async function compileCheck(test: LayerTest, api: LayerApi): Promise<TestReport> {
  const t = test as CompileTest;
  const report = (cases: CaseReport[]): TestReport => {
    const passed = cases.filter((c) => c.pass).length;
    return { id: t.id, kind: t.kind, title: T.title, pass: cases.length > 0 && passed === cases.length, total: cases.length, passed, cases, ms: 0 };
  };
  let h: number;
  try {
    h = await api.define({ lang: 'python', src: api.src });
  } catch (e) {
    return report([{ pass: false, say: bi(`Программа завершилась ошибкой: ${String((e as Error).message ?? e)}`, `The program ended with an error: ${String((e as Error).message ?? e)}`) }]);
  }
  const cases: CaseReport[] = [];
  for (const src of compileCases(t, api.seed)) {
    const want = evaluate(treeOf(src));
    const r = await api.call(h, 'compile_expr', [fromPlain(src)]);
    if (!r.ok) {
      if (r.error?.type === 'NameError' && /compile_expr/.test(r.error.message ?? '')) return report([{ pass: false, say: T.nofn }]);
      cases.push({ pass: false, args: JSON.stringify(src), ...(r.error ? { error: r.error } : {}) });
      break;
    }
    const prog = toJS(r.value as Val);
    if (typeof prog !== 'string') {
      cases.push({ pass: false, args: JSON.stringify(src), say: bi('Функция `compile_expr` должна вернуть текст программы, то есть строку.', 'The function `compile_expr` has to return the text of a program, that is, a string.') });
      break;
    }
    const asm = assemble(toycpu, prog);
    if (asm.errors.length) {
      const e = asm.errors[0];
      cases.push({ pass: false, args: JSON.stringify(src), got: prog, say: bi(`Ассемблер игрушечного компьютера не собрал программу. Строка ${e.line}: ${e.msg.ru}`, `The toy computer’s assembler could not build the program. Line ${e.line}: ${e.msg.en}`) });
      break;
    }
    if (!('result' in asm.labels)) {
      cases.push({ pass: false, args: JSON.stringify(src), got: prog, say: bi('В программе нет ячейки с меткой `result`, а проверка читает ответ из этой ячейки.', 'The program has no cell labelled `result`, and the check reads the answer from exactly that cell.') });
      break;
    }
    const s = createState(toycpu, asm.cells);
    const out = run(s, 1000);
    const got = signed(s.mem[asm.labels.result], 8);
    const ok = out.halted === 'halt' && got === want;
    const say = out.halted !== 'halt'
      ? fmt(bi('Машина не дошла до HALT за {n} команд: последняя причина остановки — {why}.', 'The machine did not reach HALT within {n} instructions: it stopped because of {why}.'), { n: out.steps, why: out.halted })
      : ok
        ? fmt(bi('Машина выполнила {n} команд и оставила в ячейке result число {got}, как и должно быть.', 'The machine executed {n} instructions and left {got} in the cell result, as it should.'), { n: out.steps, got })
        : fmt(bi('Машина выполнила {n} команд и оставила в ячейке result число {got}, а выражение равно {want}.', 'The machine executed {n} instructions and left {got} in the cell result, while the expression equals {want}.'), { n: out.steps, got, want });
    cases.push({ pass: ok, args: JSON.stringify(src), got: String(got), expect: String(want), say });
    if (!ok) break;
  }
  return report(cases);
}

registerLayer({
  id: 'csintro.toycpu',
  langs: ['python'],
  python: { toycpu: TOYCPU_PY },
  checks: { 'layer:csintro.toycpu.compile': compileCheck },
});
