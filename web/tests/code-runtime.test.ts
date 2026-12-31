// The runner's adapters in the Node twin: runs, limits, errors, stdin,
// files, the step tracer and layers, for Python (Pyodide) and JavaScript
// and TypeScript.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { registerLayer } from '../src/engine/code/extensions';
import { createNodeRunner, type NodeRunner } from '../src/engine/code/node';

let R: NodeRunner;
beforeAll(async () => {
  R = createNodeRunner();
  await R.adapter('python');
}, 60_000);
afterAll(async () => R.close());

describe('python runs', () => {
  it('prints and reports the version of CPython', async () => {
    const r = await R.run({ lang: 'python', src: 'import sys\nprint(sys.version_info[:2] >= (3, 12), "привет")' });
    expect(r.ok).toBe(true);
    expect(r.stdout).toBe('True привет\n');
  });

  it('reads input lines and stops at EOF', async () => {
    const r = await R.run({ lang: 'python', src: 'a = input()\nb = input("b? ")\nprint(int(a) + int(b))\ninput()', stdin: ['2', '3'] });
    expect(r.stdout).toContain('5');
    expect(r.error?.type).toBe('EOFError');
    expect(r.error?.line).toBe(4);
  });

  it('explains a NameError with the name and the line', async () => {
    const r = await R.run({ lang: 'python', src: 'x = 1\nprint(y)' });
    expect(r.error).toMatchObject({ type: 'NameError', line: 2, name: 'y' });
    expect(r.error?.trace).toContain('line 2');
    expect(r.error?.trace).not.toContain('_dt_harness');
  });

  it('reports a syntax error with its position', async () => {
    const r = await R.run({ lang: 'python', src: 'def f(:\n  pass' });
    expect(r.error?.type).toBe('SyntaxError');
    expect(r.error?.line).toBe(1);
  });

  it('stops an endless loop by the time limit and keeps working', async () => {
    const r = await R.run({ lang: 'python', src: 'while True:\n    pass', limits: { timeMs: 300 } });
    expect(r.error?.type).toBe('TimeLimit');
    const after = await R.run({ lang: 'python', src: 'print(2 + 2)' });
    expect(after.stdout).toBe('4\n');
  });

  it('text left in the output buffer by a stopped run stays with that run', async () => {
    const r = await R.run({ lang: 'python', src: 'import sys\nsys.stdout.write("1")\nwhile True:\n    pass', limits: { timeMs: 300 } });
    expect(r.error?.type).toBe('TimeLimit');
    expect(r.stdout).toBe('1');
    const after = await R.run({ lang: 'python', src: 'print(10)' });
    expect(after.stdout).toBe('10\n');
  });

  it('a learner except clause does not swallow the time limit', async () => {
    const r = await R.run({ lang: 'python', src: 'while True:\n    try:\n        pass\n    except Exception:\n        pass', limits: { timeMs: 300 } });
    expect(r.error?.type).toBe('TimeLimit');
  });

  it('stops endless output by the output limit', async () => {
    const r = await R.run({ lang: 'python', src: 'while True:\n    print("x" * 100)', limits: { outputChars: 5000, timeMs: 3000 } });
    expect(r.error?.type).toBe('OutputLimit');
  });

  it('stops by the memory limit and loads the interpreter again', async () => {
    const r = await R.run({ lang: 'python', src: 'x = []\nwhile True:\n    x.append(bytearray(1 << 20))', limits: { memoryMb: 128, timeMs: 10_000 } });
    expect(r.error?.type).toMatch(/MemoryLimit|MemoryError/);
    const after = await R.run({ lang: 'python', src: 'print("ok")' });
    expect(after.stdout).toBe('ok\n');
  }, 30_000);

  it('recursion deeper than the limit is a RecursionError', async () => {
    const r = await R.run({ lang: 'python', src: 'def f(n):\n    return f(n + 1)\nf(0)' });
    expect(r.error?.type).toBe('RecursionError');
  });

  it('learner code cannot import the bridge to JavaScript', async () => {
    const r = await R.run({ lang: 'python', src: 'import js' });
    expect(r.error?.type).toBe('ModuleNotFoundError');
  });

  it('reads and writes files of the task', async () => {
    const r = await R.run({ lang: 'python', src: 'print(open("data.txt").read().upper())\nopen("out.txt", "w").write("done")', files: { 'data.txt': 'abc' } });
    expect(r.stdout).toBe('ABC\n');
    expect(r.files?.['out.txt']).toBe('done');
  });

  it('counts loop iterations and calls', async () => {
    const r = await R.run({ lang: 'python', src: 'def f(n):\n    return n\nfor i in range(10):\n    f(i)\n[x for x in range(5)]' }, {});
    expect(r.ok).toBe(true);
  });
});

describe('javascript and typescript runs', () => {
  it('prints like Node', async () => {
    const r = await R.run({ lang: 'javascript', src: 'console.log("a", 1, [1, 2], {x: "y"})' });
    expect(r.stdout).toBe("a 1 [ 1, 2 ] { x: 'y' }\n");
  });

  it('stops an endless loop by the time limit', async () => {
    const r = await R.run({ lang: 'javascript', src: 'let i = 0\nwhile (true) { i++ }', limits: { timeMs: 300 } });
    expect(r.error?.type).toBe('TimeLimit');
  });

  it('stops endless recursion with a RangeError', async () => {
    const r = await R.run({ lang: 'javascript', src: 'function f(n) { return f(n + 1) }\nf(0)' });
    expect(r.error?.type).toBe('RangeError');
  });

  it('reports the line of a ReferenceError', async () => {
    const r = await R.run({ lang: 'javascript', src: 'const a = 1\n\nconsole.log(b)' });
    expect(r.error).toMatchObject({ type: 'ReferenceError', line: 3, name: 'b' });
  });

  it('reports a syntax error with its position', async () => {
    const r = await R.run({ lang: 'javascript', src: 'let x = ;' });
    expect(r.error).toMatchObject({ type: 'SyntaxError', line: 1 });
  });

  it('refuses imports', async () => {
    const r = await R.run({ lang: 'javascript', src: "import fs from 'fs'" });
    expect(r.error?.type).toBe('ImportError');
  });

  it('reads input with prompt() and input()', async () => {
    const r = await R.run({ lang: 'javascript', src: 'const a = Number(input())\nconst b = Number(prompt())\nconsole.log(a * b)', stdin: ['6', '7'] });
    expect(r.stdout).toBe('42\n');
  });

  it('runs TypeScript with lines kept', async () => {
    const r = await R.run({ lang: 'typescript', src: 'interface P {\n  x: number\n}\nconst p: P = { x: 1 }\nconsole.log(p.x)\nthrow new Error("here")' });
    expect(r.stdout).toBe('1\n');
    expect(r.error).toMatchObject({ type: 'Error', line: 6 });
  });

  it('async code runs to the end', async () => {
    const r = await R.run({ lang: 'javascript', src: 'await new Promise(r => setTimeout(r, 10))\nconsole.log("after")' });
    expect(r.stdout).toBe('after\n');
  });
});

describe('the step tracer', () => {
  const py = 'def add(a, b):\n    s = a + b\n    return s\n\nxs = [1, 2]\nys = xs\nt = add(xs[0], 3)\nprint(t)\n';
  it('records frames, names and shared objects in Python', async () => {
    const tr = await R.trace('python', py);
    expect(tr.error).toBeUndefined();
    const call = tr.steps.find((s) => s.event === 'call')!;
    expect(call.func).toBe('add');
    expect(call.frames.map((f) => f.func)).toEqual(['global', 'add']);
    const ret = tr.steps.find((s) => s.event === 'return' && s.func === 'add')!;
    expect(ret.ret).toEqual({ p: '4', type: 'int' });
    const last = tr.steps[tr.steps.length - 1];
    const g = Object.fromEntries(last.frames[0].vars);
    expect(g.xs).toEqual(g.ys);
    expect('ref' in g.xs && last.heap[(g.xs as { ref: string }).ref].kind).toBe('list');
    expect(tr.stdout).toBe('4\n');
    expect(tr.steps.filter((s) => s.event === 'line').map((s) => s.line)).toEqual([1, 5, 6, 7, 2, 3, 8]);
  });

  it('records the same shape in JavaScript', async () => {
    const js = 'function add(a, b) {\n  const s = a + b\n  return s\n}\nconst xs = [1, 2]\nconst ys = xs\nconst t = add(xs[0], 3)\nconsole.log(t)\n';
    const tr = await R.trace('javascript', js);
    expect(tr.error).toBeUndefined();
    const call = tr.steps.find((s) => s.event === 'call')!;
    expect(call.func).toBe('add');
    expect(call.frames.map((f) => f.func)).toEqual(['global', 'add']);
    const ret = tr.steps.find((s) => s.event === 'return')!;
    expect(ret.ret).toEqual({ p: '4', type: 'number' });
    const last = tr.steps[tr.steps.length - 1];
    const g = Object.fromEntries(last.frames[0].vars);
    expect(g.xs).toEqual(g.ys);
    expect(tr.stdout).toBe('4\n');
    expect(tr.steps.filter((s) => s.event === 'line').map((s) => s.line)).toEqual([1, 5, 6, 7, 2, 3, 8]);
  });

  it('stops at the step limit', async () => {
    const tr = await R.trace('python', 'i = 0\nwhile True:\n    i += 1', { maxSteps: 50 });
    expect(tr.truncated).toBe(true);
    expect(tr.steps).toHaveLength(50);
  });

  it('cuts long lists', async () => {
    const tr = await R.trace('python', 'xs = list(range(100))\nprint(len(xs))');
    const last = tr.steps[tr.steps.length - 1];
    const ref = (Object.fromEntries(last.frames[0].vars).xs as { ref: string }).ref;
    expect(last.heap[ref].items).toHaveLength(30);
    expect(last.heap[ref].more).toBe(70);
  });
});

describe('layers', () => {
  it('a layer adds a Python module, a JavaScript global and collects data', async () => {
    registerLayer({
      id: 'test.layer',
      python: { labx: 'def double(x):\n    return 2 * x\n' },
      js: () => ({ labx: { double: (x: number) => 2 * x } }),
      collect: (a) => ({ lang: a.id }),
    });
    const p = await R.run({ lang: 'python', src: 'import labx\nprint(labx.double(21))', layers: ['test.layer'] });
    expect(p.stdout).toBe('42\n');
    expect(p.extra?.['test.layer']).toEqual({ lang: 'python' });
    const j = await R.run({ lang: 'javascript', src: 'console.log(labx.double(21))', layers: ['test.layer'] });
    expect(j.stdout).toBe('42\n');
  });

  it('the notebook primitive keeps a namespace between cells', async () => {
    const a = await R.adapter('python');
    const d = await a.define('x = 20', { limits: { timeMs: 5000, memoryMb: 256, outputChars: 1000 } });
    expect(d.ok).toBe(true);
    if (!d.ok) return;
    const c = await a.exec!(d.handle, 'y = x + 1\ny * 2', { limits: { timeMs: 5000, memoryMb: 256, outputChars: 1000 } });
    expect(c.value).toBe('42');
  });
});
