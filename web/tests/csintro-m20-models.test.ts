// Module 20 of csintro: the tokenizer, the parser with and without
// precedence, the interpreter, the compiler for the toy computer run on the
// machine engine, the Python twin of the toy computer compared with the
// engine on the same programs, and the frames of the model «Разборщик».
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import '../src/engine/code/layers';
import { createNodeRunner, type NodeRunner } from '../src/engine/code/node';
import { makeRng } from '../src/engine/code/rng';
import { assemble } from '../src/engine/machine/asm';
import { createState, run, signed } from '../src/engine/machine/core';
import { TOY_SUM_1_TO_10, toycpu } from '../src/engine/machine/profiles/toycpu';
import { compileSource, evaluate, parse, randomExpr, tokenize, treeOf, treeText } from '../src/blocks/csintro/m20/core';
import { EXPRS, parserRun } from '../src/blocks/csintro/m20/models/parser';
import { compileCases } from '../src/blocks/csintro/m20/toycpu-layer';

const runToy = (prog: string, input: number[] = []) => {
  const a = assemble(toycpu, prog);
  expect(a.errors).toEqual([]);
  const s = createState(toycpu, a.cells, input);
  run(s, 1000);
  return { s, labels: a.labels };
};

describe('csintro m20 core', () => {
  it('tokenizes with the two-state automaton', () => {
    expect(tokenize('12+3 * (4-1)').tokens.map((t) => t.text)).toEqual(['12', '+', '3', '*', '(', '4', '-', '1', ')']);
    expect(tokenize('2 $ 3').error).toEqual({ pos: 2, ch: '$' });
  });

  it('parses with precedence and left associativity, and the broken grammar does not', () => {
    expect(treeText(treeOf('2 + 3 * 4'))).toBe("('+', 2, ('*', 3, 4))");
    expect(treeText(treeOf('8 / 4 / 2'))).toBe("('/', ('/', 8, 4), 2)");
    expect(evaluate(treeOf('7 + 6 * 2 - 1'))).toBe(18);
    expect(evaluate(treeOf('7 + 6 * 2 - 1', true))).toBe(25);
    expect(evaluate(treeOf('8 - 3 - 2', true))).toBe(3);
  });

  it('the interpreter agrees with JavaScript arithmetic on random expressions', () => {
    const r = makeRng(7);
    for (let i = 0; i < 500; i++) {
      const src = randomExpr(r, r.int(1, 7), '+-*/', 1, 20);
      // eslint-disable-next-line no-new-func
      const want = Function(`return (${src})`)() as number;
      expect(evaluate(treeOf(src))).toBeCloseTo(want, 9);
    }
  });

  it('compiled programs give the value of the expression on the toy computer', () => {
    const r = makeRng(11);
    let tried = 0;
    for (let i = 0; i < 400; i++) {
      const src = randomExpr(r, r.int(1, 5), '+-', 0, 100);
      const v = evaluate(treeOf(src));
      if (v < -128 || v > 127) continue;
      const prog = compileSource(src);
      if (assemble(toycpu, prog).errors.length) continue;
      const { s, labels } = runToy(prog);
      expect(s.halted).toBe('halt');
      expect(signed(s.mem[labels.result], 8)).toBe(v);
      tried++;
    }
    expect(tried).toBeGreaterThan(200);
  });

  it('the cases of the lab are many and all fit in memory', () => {
    const cases = compileCases({ id: 'toy', count: 30, terms: [2, 5], lo: 0, hi: 100, parens: true, examples: ['50 - (20 - 5)'] }, 'seed-1');
    expect(cases.length).toBe(30);
    expect(cases.filter((c) => c.includes('(')).length).toBeGreaterThan(10);
    const sums = compileCases({ id: 'sums', count: 25, terms: [1, 5], lo: 0, hi: 60, parens: false }, 'seed-1');
    expect(sums.every((c) => !c.includes('('))).toBe(true);
  });

  it('the exam programs match the compiler', () => {
    expect(compileSource('20 - (9 - 4)').startsWith('LOAD c9\nSUB c4\nSTORE t0\nLOAD c20\nSUB t0\nSTORE result\nHALT\n')).toBe(true);
    expect(compileSource('7 + 8 - 5').startsWith('LOAD c7\nADD c8\nSUB c5\nSTORE result\nHALT\n')).toBe(true);
  });
});

describe('csintro m20 parser model', () => {
  it('every expression ends with the value Python prints, and the break changes it where precedence matters', () => {
    for (const id of Object.keys(EXPRS)) {
      const f = parserRun({ expr: id }, new Set());
      const last = f[f.length - 1].state;
      expect(last.value).toBe(last.python);
      expect(f[0].caption.ru.length).toBeGreaterThan(40);
    }
    const broken = parserRun({ expr: 'e2' }, new Set(['flat']));
    expect(broken[broken.length - 1].state.value).toBe(25);
    expect(broken[broken.length - 1].stop).toBeTruthy();
    const tree = parserRun({ expr: 'e2' }, new Set());
    const root = tree[tree.length - 1].state.tree!;
    expect(root.kind === 'op' && root.op).toBe('-');
  });

  it('parse of the model and of the core build the same tree', () => {
    for (const src of Object.values(EXPRS)) expect(parse(tokenize(src).tokens).tree).toEqual(treeOf(src));
  });
});

describe('csintro m20 python toycpu twin', () => {
  let R: NodeRunner;
  beforeAll(async () => {
    R = createNodeRunner();
    await R.adapter('python');
  }, 60_000);
  afterAll(async () => R.close());

  it('gives the same cells, output, steps and stop reason as the engine', async () => {
    const r = makeRng(3);
    const progs: { prog: string; input: number[] }[] = [{ prog: TOY_SUM_1_TO_10, input: [] }, { prog: 'IN\nADD x\nOUT\nJN neg\nHALT\nneg: LOADI 15\nOUT\nHALT\nx: DATA 100\n', input: [60] }, { prog: 'LOAD a\nSUB b\nSTORE a\nJMP 0\na: DATA -100\nb: DATA 100\n', input: [] }];
    for (let i = 0; i < 20; i++) progs.push({ prog: compileSource(randomExpr(r, r.int(1, 4), '+-', 0, 60)), input: [] });
    const cases = progs.map(({ prog, input }) => {
      const { s } = runToy(prog, input);
      return { args: [prog, input], expect: { cells: [...s.mem].map((v) => signed(v, 8)), out: s.out.map((v) => signed(v, 8)), steps: s.steps, reason: s.halted } };
    });
    const src = "import toycpu\n\ndef twin(prog, inputs):\n    r = toycpu.run(prog, inputs)\n    return {'cells': r['cells'], 'out': r['out'], 'steps': r['steps'], 'reason': r['reason']}\n";
    const rep = await R.check({ id: 'twin', lang: 'python', layers: ['csintro.toycpu'], tests: [{ kind: 'values', id: 'v', fn: 'twin', cases }] }, src, 'seed-1', false);
    const bad = rep.tests.flatMap((t) => t.cases.filter((c) => !c.pass));
    expect(bad).toEqual([]);
    expect(rep.tests[0].pass).toBe(true);
  }, 60_000);
});
