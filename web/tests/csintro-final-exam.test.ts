// The final exam of csintro (blocks/csintro/exams/final.ts): the structure
// the plan (§7.2) asks for, and the facts of the items that are not code
// tasks checked independently. The typed answers are recomputed in real
// Python, each circuit description fits exactly one set of gates, and the
// benchmark counts of position 6 are measured again by running every
// function with a counter in the body of each innermost loop.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { registry } from '../src/core/registry';
import { CIRCUITS, CODE_ITEMS, EXAM_FINAL, GROWTH_FNS, OVERFLOW_ITEMS } from '../src/blocks/csintro/exams/final';
import { lintExam, pickTasks } from '../src/engine/quiz/exam';
import { createNodeRunner, type NodeRunner } from '../src/engine/code/node';

describe('final exam structure', () => {
  it('is registered, is the course exam and follows the plan: 14 positions, 4 variants each, weights and critical positions', () => {
    expect(registry.exams.get('csintro.exam.final')).toBe(EXAM_FINAL);
    expect(registry.blocks.get('csintro')?.exam).toBe('csintro.exam.final');
    expect(lintExam(EXAM_FINAL)).toEqual([]);
    const pools = new Map<string, number>();
    for (const t of EXAM_FINAL.tasks) pools.set(t.pool!, (pools.get(t.pool!) ?? 0) + 1);
    expect(pools.size).toBe(14);
    for (const [p, n] of pools) expect(n, p).toBeGreaterThanOrEqual(4);
    const v = pickTasks(EXAM_FINAL, 'x');
    expect(v.map((t) => t.weight)).toEqual([6, 7, 6, 8, 12, 8, 12, 8, 6, 9, 6, 5, 5, 2]);
    expect(v.filter((t) => t.critical).reduce((s, t) => s + t.weight, 0)).toBe(48);
    const editors = Object.keys((EXAM_FINAL.inTab!.props as { editors: Record<string, unknown> }).editors);
    for (const t of EXAM_FINAL.tasks) if (t.kind === 'real') expect(editors).toContain(t.real.goals![0].on);
  });

  it('each circuit description fits exactly one set of gates', () => {
    const G: Record<string, (a: number, b: number) => number> = { and: (a, b) => a & b, or: (a, b) => a | b, xor: (a, b) => a ^ b, nand: (a, b) => 1 - (a & b) };
    const rows = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [(i >> 2) & 1, (i >> 1) & 1, i & 1]);
    for (const c of CIRCUITS) {
      const want = rows.map(([a, b, cc]) => c.y(a, b, cc)).join('');
      const fits: string[] = [];
      for (const g1 of Object.keys(G)) for (const g2 of Object.keys(G)) for (const g3 of Object.keys(G))
        if (rows.map(([a, b, cc]) => G[g3](G[g1](a, b), G[g2](b, cc))).join('') === want) fits.push(`${g1},${g2},${g3}`);
      expect(fits, c.k).toEqual([c.answer.join(',')]);
    }
  });
});

describe('final exam facts on real Python', () => {
  let R: NodeRunner;
  beforeAll(async () => {
    R = createNodeRunner();
    await R.adapter('python');
  }, 60_000);
  afterAll(async () => {
    await R.close();
  });
  // The growth benchmark runs quadratic functions on 4000 items; the learner's 5 s limit is not what this
  // test checks, and a busy CI runner needs more (it timed out in main on 01.01.2027).
  const py = async (src: string, timeMs?: number) => {
    const r = await R.run({ lang: 'python', src, stdin: [], ...(timeMs ? { limits: { timeMs } } : {}) });
    expect(r.ok, `${src}\n${JSON.stringify(r.error)}`).toBe(true);
    return r.stdout.trim();
  };
  const value = (item: (typeof OVERFLOW_ITEMS)[number]) => (item.spec as { value: string }).value;

  it('the typed answers are what Python computes', async () => {
    for (const item of OVERFLOW_ITEMS) {
      const [a, b] = [...item.prompt.en.matchAll(/`([01]+)`/g)].map((m) => m[1]);
      const out = await py(`a, b = "${a}", "${b}"\nw = len(a)\ns = (int(a, 2) + int(b, 2)) % 2 ** w\nprint(s - 2 ** w if s >= 2 ** (w - 1) else s)\n`);
      expect(value(item), item.id).toBe(out);
    }
    for (const item of CODE_ITEMS) {
      const hex = item.prompt.en.match(/bytes `([0-9A-F ]+)`/)?.[1];
      if (hex) {
        expect(value(item), item.id).toBe(await py(`print(ord(bytes.fromhex("${hex}").decode("utf-8")))\n`));
        continue;
      }
      const word = item.prompt.en.match(/= `([01]{7})`/)![1];
      const out = await py(`w = [int(c) for c in "${word}"]\npos = sum(p for p, idx in [(1, [1, 3, 5, 7]), (2, [2, 3, 6, 7]), (4, [4, 5, 6, 7])] if sum(w[i - 1] for i in idx) % 2)\nif pos:\n    w[pos - 1] ^= 1\nprint("".join(str(w[i - 1]) for i in [3, 5, 6, 7]))\n`);
      expect(value(item), item.id).toBe(out);
    }
  }, 120_000);

  it('the benchmark counts of the growth items are measured', async () => {
    const harness = (code: string) => `import ast\nsrc = ${JSON.stringify(code)}\ntree = ast.parse(src)\nloops = (ast.For, ast.While)\nfor node in ast.walk(tree):\n    if isinstance(node, loops) and not any(isinstance(m, loops) for m in ast.walk(node) if m is not node):\n        node.body.insert(0, ast.parse("C[0] += 1").body[0])\nast.fix_missing_locations(tree)\nns = {"C": [0]}\nexec(compile(tree, "f", "exec"), ns)\nfn = [v for k, v in ns.items() if callable(v) and k != "C"][0]\nout = []\nfor n in (1000, 2000, 4000):\n    ns["C"][0] = 0\n    fn(list(range(n)))\n    out.append(ns["C"][0])\nprint(out)\n`;
    for (const [name, g] of Object.entries(GROWTH_FNS)) expect(await py(harness(g.code), 60_000), name).toBe(JSON.stringify(g.counts).replace(/,/g, ', '));
  }, 600_000);
});
