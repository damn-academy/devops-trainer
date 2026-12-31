// The parts of the code runner around the checks: error explanations,
// facts for goals, the project store, the Pyodide version and its place
// in the service worker.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { evaluateCheck } from '../src/core/check';
import { strategyFor } from '../src/engine/pwa/sw-source';
import { precacheable } from '../src/engine/pwa/vite-plugin';
import { explain, hasExplanation, registerExplanation } from '../src/engine/code/errors';
import { codeFacts } from '../src/engine/code/facts';
import { exportProject, loadProject, parseProjectArchive, saveProject, snapshotProject } from '../src/engine/code/store';
import { PYODIDE_VERSION } from '../src/engine/code/version';
import { bi } from '../src/core/i18n';
import type { CheckReport } from '../src/engine/code/types';

describe('error explanations', () => {
  it('explains the runner stops and the common errors of both languages', () => {
    for (const type of ['TimeLimit', 'MemoryLimit', 'OutputLimit', 'Stopped', 'StepLimit', 'MissingFunction', 'TaskError']) expect(hasExplanation({ type, message: '' }, 'python'), type).toBe(true);
    for (const type of ['SyntaxError', 'IndentationError', 'NameError', 'TypeError', 'ValueError', 'IndexError', 'KeyError', 'ZeroDivisionError', 'AttributeError', 'RecursionError', 'EOFError', 'UnboundLocalError', 'ModuleNotFoundError'])
      expect(hasExplanation({ type, message: '' }, 'python'), type).toBe(true);
    for (const type of ['SyntaxError', 'ReferenceError', 'TypeError', 'RangeError', 'ImportError']) expect(hasExplanation({ type, message: '' }, 'typescript'), type).toBe(true);
  });
  it('fills the line and the name', () => {
    const e = explain({ type: 'NameError', message: "name 'totl' is not defined", line: 3, name: 'totl' }, 'python');
    expect(e.ru).toContain('строке 3');
    expect(e.ru).toContain('`totl`');
    expect(e.en).toContain('line 3');
  });
  it('falls back to the general advice and takes course explanations', () => {
    expect(hasExplanation({ type: 'LookupError', message: '' }, 'python')).toBe(false);
    expect(explain({ type: 'LookupError', message: '' }, 'python').en).toMatch(/bottom up/);
    registerExplanation('python', 'LookupError', bi('Поиск не удался в строке {line}.', 'The lookup failed on line {line}.'));
    expect(explain({ type: 'LookupError', message: '', line: 2 }, 'python').en).toBe('The lookup failed on line 2.');
  });
});

describe('facts', () => {
  const report: CheckReport = {
    task: 'pair',
    lang: 'python',
    pass: true,
    seed: 's',
    ms: 10,
    tests: [{ id: 'growth', kind: 'growth', pass: true, passed: 4, total: 4, ms: 5, cases: [], growth: { sizes: [1, 2], ops: [1, 2], exponent: 1.02, limit: 1.15, max: 'n' } }],
  };
  it('goals read passed tasks and test details', () => {
    const f = codeFacts('ed', { lang: 'python', runs: 2, checks: 1, reports: { pair: report }, last: { ok: true, stdout: 'hi\n', stderr: '', ms: 3 } });
    expect(f.schema).toBe('dt.facts/v1');
    expect(evaluateCheck({ when: 'code.passed has pair' }, f).pass).toBe(true);
    expect(evaluateCheck({ when: 'code.tasks[id=pair].tests[id=growth].exponent <= 1.3' }, f).pass).toBe(true);
    expect(evaluateCheck({ when: 'code.runs >= 3' }, f).pass).toBe(false);
    expect(evaluateCheck({ when: "code.last.stdout ~ 'hi'" }, f).pass).toBe(true);
  });
});

describe('project store', () => {
  it('saves, snapshots and round-trips an archive', async () => {
    await saveProject({ key: 'l/e', lang: 'python', files: { 'main.py': 'print(1)' }, active: 'main.py' });
    await snapshotProject('l/e', 'step 1');
    const p = (await loadProject('l/e'))!;
    expect(p.snapshots.map((s) => s.label)).toEqual(['step 1']);
    expect(parseProjectArchive(exportProject(p)).files).toEqual({ 'main.py': 'print(1)' });
    expect(() => parseProjectArchive('{"files":{}}')).toThrow();
  });
});

describe('Pyodide', () => {
  it('the served version is the installed one', () => {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { dependencies: Record<string, string> };
    expect(pkg.dependencies.pyodide).toBe(PYODIDE_VERSION);
  });
  it('is cached on first use, not precached', () => {
    expect(precacheable(`pyodide/${PYODIDE_VERSION}/pyodide.asm.wasm`)).toBe(false);
    expect(strategyFor(`https://x.org/pyodide/${PYODIDE_VERSION}/python_stdlib.zip`, 'https://x.org/', 'cors', 'GET')).toBe('pyodide');
  });
});
