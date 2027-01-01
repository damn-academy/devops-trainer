// The check orchestrator: turns tests described as data (types.ts) into
// calls of the language adapters and returns a report. One implementation
// for every language, in the browser worker and in the Node twin alike.
// The seven check types:
//
//   values          fixed inputs, fixed expected results;
//   io              the whole program with input lines, its printed output;
//   property        the learner's function and the reference on seeded random
//                   inputs, a mismatch shrunk to a minimal failing input;
//   counterexample  the learner finds an input that breaks a planted bug;
//   structure       rules on the syntax tree;
//   growth          counted operations on doubling inputs give the exponent;
//   mutation        the learner's own tests must catch wrong implementations.
//
// Tests of course layers (`layer:<id>`) go to the layer's runner.

import type { Bi } from '../../core/i18n';
import type { Arg, LangAdapter, RunCtx } from './adapter';
import { limitsOf } from './adapter';
import { checkRunner, layersFor, transformSource, type LayerApi } from './extensions';
import { testSeed } from './rng';
import type { CaseReport, CheckReport, Code, CodeTask, Compare, CounterexampleTest, ErrInfo, Growth, GrowthTest, IoTest, LangId, LayerTest, MutationTest, PropertyTest, StructRule, StructureTest, TestReport, TestSpec, Val, ValuesTest } from './types';
import { clip, compareBuiltin, fromPlain, repr, reprArgs, shrink, sizeOf } from './values';

export interface CheckOptions {
  /** The adapter of a language, loaded. */
  adapterFor(lang: LangId): Promise<LangAdapter>;
  exam?: boolean;
  /** Called between tests, so the host can show progress. */
  onTest?(report: TestReport): void;
}

/** Upper bounds of the growth exponent per class (see README: thresholds). */
export const GROWTH_LIMIT: Record<Growth, number> = { '1': 0.25, 'log n': 0.45, n: 1.15, 'n log n': 1.35, 'n^2': 2.3, 'n^3': 3.3, '2^n': Infinity };

export function codeOf(c: Code, lang: LangId): { lang: LangId; src: string } {
  return typeof c === 'string' ? { lang, src: c } : c;
}

export function ruleName(r: StructRule): string {
  if (typeof r === 'string') return r;
  const [k, v] = Object.entries(r)[0];
  return `${k}:${v}`;
}

/** Output comparison of io tests. */
export function sameOutput(got: string, expect: string, mode: IoTest['mode'] = 'ws', tol = 1e-6): boolean {
  if (mode === 'exact') return got === expect;
  const norm = (s: string) => s.replace(/\r\n/g, '\n').split('\n').map((l) => l.trim().replace(/\s+/g, ' ')).join('\n').replace(/\n+$/, '');
  if (mode === 'ws') return norm(got) === norm(expect);
  const a = norm(got).split(/\s+/);
  const b = norm(expect).split(/\s+/);
  if (a.length !== b.length) return false;
  return a.every((x, i) => {
    const nx = Number(x);
    const ny = Number(b[i]);
    if (x !== '' && b[i] !== '' && !Number.isNaN(nx) && !Number.isNaN(ny)) return Math.abs(nx - ny) <= tol * Math.max(1, Math.abs(ny));
    return x === b[i];
  });
}

/** Estimated exponent of growth: the slope of log(ops) over log(n) on the last two intervals. */
export function exponentOf(sizes: number[], ops: number[]): number {
  const pts = sizes.map((n, i) => [Math.log(n), Math.log(Math.max(1, ops[i]))]).filter(([, y]) => Number.isFinite(y));
  if (pts.length < 2) return 0;
  const tail = pts.slice(-3);
  let s = 0;
  for (let i = 1; i < tail.length; i++) s += (tail[i][1] - tail[i - 1][1]) / (tail[i][0] - tail[i - 1][0]);
  return s / (tail.length - 1);
}

export async function runCheck(task: CodeTask, src: string, seed: string, opts: CheckOptions): Promise<CheckReport> {
  const t0 = Date.now();
  const totalMs = task.totalMs ?? 30_000;
  /**
   * Set when a call of the learner's code ran out of its time: an endless loop would make every
   * further case wait for the same limit, and the learner saw only «Проверяю решение…» for some
   * 40 seconds (UX round of 31.12.2026). The check stops at the first such call instead.
   */
  let stalled = false;
  const stall = (e?: ErrInfo) => {
    if (e?.type === 'TimeLimit') stalled = true;
  };
  const lang = task.lang;
  const ls = layersFor(task.layers, lang);
  const learnerSrc = transformSource(src, lang, ls);
  const inject = { python: Object.assign({}, ...ls.map((l) => l.python ?? {})) as Record<string, string>, js: Object.assign({}, ...ls.map((l) => l.js?.() ?? {})) as Record<string, unknown> };
  const ctx: RunCtx = { limits: limitsOf(task.limits), layers: task.layers, inject };
  const adapter = await opts.adapterFor(lang);
  const exam = !!opts.exam;
  const shown = (v: Val, l: LangId = lang) => clip(repr(v, l));

  // Namespaces defined during this check, released at the end.
  const defined: { a: LangAdapter; h: number }[] = [];
  const cache = new Map<string, number | ErrInfo>();
  const defineIn = async (c: Code, count?: 'ticks' | 'lines'): Promise<{ a: LangAdapter; h: number } | { error: ErrInfo }> => {
    const { lang: l, src: s } = codeOf(c, lang);
    const key = `${l}\u0000${count ?? ''}\u0000${s}`;
    const a = await opts.adapterFor(l);
    const hit = cache.get(key);
    if (typeof hit === 'number') return { a, h: hit };
    if (hit) return { error: hit };
    const r = await a.define(s, { ...ctx, count });
    if (!r.ok) {
      cache.set(key, r.error);
      return { error: r.error };
    }
    cache.set(key, r.handle);
    defined.push({ a, h: r.handle });
    return { a, h: r.handle };
  };
  const learner = async () => {
    const d = await defineIn(learnerSrc);
    if ('error' in d) stall(d.error);
    return d;
  };

  const generate = async (gen: Code, testId: string, count: number, sizeArg?: number[]): Promise<Val[][]> => {
    const d = await defineIn(gen);
    if ('error' in d) throw new AuthorError(`generator: ${d.error.type}: ${d.error.message}`);
    const out: Val[][] = [];
    const s = testSeed(seed, testId);
    for (let i = 0; i < count; i++) {
      const r = await d.a.generate(d.h, 'gen', s, sizeArg ? sizeArg[i] : i, ctx);
      if (!r.ok || !r.value || (r.value.t !== 'list' && r.value.t !== 'tuple')) throw new AuthorError(`generator: ${r.error?.type ?? 'bad value'}: ${r.error?.message ?? ''}`);
      out.push(r.value.v);
    }
    return out;
  };

  /**
   * Compares with a built-in comparator or the author's checker; a string result is the checker's note,
   * a dict with string keys `ru` and `en` is a note in both page languages (the worker does not know
   * the page language, so the report picks the side).
   */
  const compare = async (cmp: Compare | undefined, args: Val[], got: Val, expect: Val | undefined): Promise<true | string | Bi | false> => {
    if (cmp && typeof cmp === 'object' && 'checker' in cmp) {
      const d = await defineIn(cmp.checker);
      if ('error' in d) throw new AuthorError(`checker: ${d.error.type}: ${d.error.message}`);
      const r = await d.a.call(d.h, 'check', [{ t: 'list', v: args }, got, expect ?? { t: 'none' }], ctx);
      if (!r.ok) throw new AuthorError(`checker: ${r.error?.type}: ${r.error?.message}`);
      if (r.value?.t === 'str') return r.value.v;
      if (r.value?.t === 'dict') {
        const side = (k: string) => r.value!.t === 'dict' ? r.value!.v.find(([key, v]) => key.t === 'str' && key.v === k && v.t === 'str')?.[1] : undefined;
        const ru = side('ru');
        const en = side('en');
        if (ru?.t === 'str' && en?.t === 'str') return { ru: ru.v, en: en.v };
      }
      return r.value?.t === 'bool' ? r.value.v : !!r.value && r.value.t !== 'none';
    }
    return expect !== undefined && compareBuiltin(cmp, got, expect);
  };

  /** The checker's note as a case field: a plain string is `note`, a note in both languages is `say`. */
  const noteOf = (ok: true | string | Bi | false): { note?: string; say?: Bi } => (typeof ok === 'string' ? { note: ok } : ok && typeof ok === 'object' ? { say: ok } : {});

  const report = (spec: TestSpec, cases: CaseReport[], extra: Partial<TestReport> = {}): TestReport => {
    const passed = cases.filter((c) => c.pass).length;
    return { id: spec.id, kind: spec.kind, pass: cases.length > 0 && passed === cases.length, total: cases.length, passed, cases, ms: 0, ...extra };
  };
  const failAll = (spec: TestSpec, error: ErrInfo): TestReport => ({ id: spec.id, kind: spec.kind, pass: false, total: 1, passed: 0, cases: [{ pass: false, error }], error, ms: 0 });
  const forExam = (c: CaseReport): CaseReport => (exam ? { pass: c.pass, ...(c.args !== undefined ? { args: c.args } : {}), ...(c.stdin !== undefined ? { stdin: c.stdin } : {}), ...(c.error ? { error: c.error } : {}) } : c);
  const hide = (c: CaseReport, hidden?: boolean): CaseReport => (hidden ? { pass: c.pass, hidden: true, ...(c.error ? { error: { type: c.error.type, message: '' } } : {}) } : forExam(c));

  // ── each check type ──

  const values = async (t: ValuesTest): Promise<TestReport> => {
    const d = await learner();
    if ('error' in d) return failAll(t, d.error);
    const cases: CaseReport[] = [];
    for (const c of t.cases) {
      const args = c.args.map(fromPlain);
      const expect = fromPlain(c.expect);
      const r = await d.a.call(d.h, t.fn, args, ctx);
      stall(r.error);
      const base: CaseReport = { pass: false, args: clip(reprArgs(args, lang)), expect: shown(expect) };
      if (!r.ok) cases.push(hide({ ...base, error: r.error }, c.hidden));
      else {
        const ok = await compare(t.compare, args, r.value!, expect);
        cases.push(hide({ ...base, pass: ok === true, got: shown(r.value!), ...noteOf(ok) }, c.hidden));
      }
      if (overTime()) break;
    }
    return report(t, cases);
  };

  const io = async (t: IoTest): Promise<TestReport> => {
    const cases: CaseReport[] = [];
    for (const c of t.cases) {
      const r = await adapter.run({ lang, src: learnerSrc, stdin: c.stdin, files: c.files, limits: task.limits, layers: task.layers }, { ...ctx, stdin: c.stdin });
      stall(r.error);
      const base: CaseReport = { pass: false, stdin: clip(c.stdin.join('\n')), expect: clip(c.expect), got: clip(r.stdout) };
      const pass = r.ok && sameOutput(r.stdout, c.expect, t.mode, t.tol);
      cases.push(hide({ ...base, pass, ...(r.error ? { error: r.error } : {}) }, c.hidden));
      if (overTime()) break;
    }
    return report(t, cases);
  };

  const property = async (t: PropertyTest): Promise<TestReport> => {
    const d = await learner();
    if ('error' in d) return failAll(t, d.error);
    const ref = await defineIn(t.ref);
    if ('error' in ref) throw new AuthorError(`reference: ${ref.error.type}: ${ref.error.message}`);
    const refFn = t.refFn ?? t.fn;
    const inputs = [...(t.edge ?? []).map((a) => a.map(fromPlain)), ...(await generate(t.gen, t.id, t.count ?? 100))];
    const cases: CaseReport[] = [];
    // One judgement of an input: null when the reference itself fails (the input is outside the task).
    const judge = async (args: Val[]): Promise<{ pass: boolean; got?: Val; expect: Val; error?: ErrInfo; note?: string; say?: Bi } | null> => {
      const e = await ref.a.call(ref.h, refFn, args, ctx);
      if (!e.ok) return null;
      const r = await d.a.call(d.h, t.fn, args, ctx);
      stall(r.error);
      if (!r.ok) return { pass: false, expect: e.value!, error: r.error };
      const ok = await compare(t.compare, args, r.value!, e.value!);
      return { pass: ok === true, got: r.value, expect: e.value!, ...noteOf(ok) };
    };
    let failing: Val[] | null = null;
    for (const args of inputs) {
      const j = await judge(args);
      if (!j) continue;
      const c: CaseReport = { pass: j.pass, args: clip(reprArgs(args, lang)), expect: shown(j.expect), ...(j.got ? { got: shown(j.got) } : {}), ...(j.error ? { error: j.error } : {}), ...(j.note ? { note: j.note } : {}), ...(j.say ? { say: j.say } : {}) };
      cases.push(forExam(c));
      if (!j.pass) {
        failing = args;
        break;
      }
      if (overTime()) break;
    }
    let minimal: CaseReport | undefined;
    if (failing && t.shrink !== false && !exam && !stalled) {
      const small = await shrink(failing, async (a) => {
        if (overTime()) return false;
        const j = await judge(a);
        return !!j && !j.pass;
      });
      const j = await judge(small);
      if (j) minimal = { pass: false, args: clip(reprArgs(small, lang)), expect: shown(j.expect), ...(j.got ? { got: shown(j.got) } : {}), ...(j.error ? { error: j.error } : {}) };
    }
    const r = report(t, cases, minimal ? { minimal } : {});
    // A property passes when no input failed; the count is of inputs tried.
    r.pass = !failing && cases.length > 0;
    return r;
  };

  const counterexample = async (t: CounterexampleTest): Promise<TestReport> => {
    const d = await learner();
    if ('error' in d) return failAll(t, d.error);
    const r = await d.a.call(d.h, t.fn, [], ctx);
    if (!r.ok) return failAll(t, r.error!);
    const v = r.value!;
    const args = v.t === 'list' || v.t === 'tuple' ? v.v : [v];
    const input = clip(reprArgs(args, lang));
    const size = args.reduce((s, a) => s + sizeOf(a), 0);
    let valid = true;
    if (t.valid) {
      const vd = await defineIn(t.valid);
      if ('error' in vd) throw new AuthorError(`valid: ${vd.error.type}: ${vd.error.message}`);
      const vr = await vd.a.call(vd.h, 'valid', args, ctx);
      valid = vr.ok && vr.value?.t === 'bool' && vr.value.v;
    }
    const buggy = await defineIn(t.buggy);
    const ref = await defineIn(t.ref);
    if ('error' in buggy || 'error' in ref) throw new AuthorError('buggy or ref does not load');
    const e = await ref.a.call(ref.h, t.target, args, ctx);
    if (!e.ok) valid = false;
    const b = await buggy.a.call(buggy.h, t.target, args, ctx);
    // A checker's note (a string or a note in both languages) means the answers differ, like `false`.
    const differs = valid && (!b.ok || (await compare(t.compare, args, b.value!, e.value!)) !== true);
    const small = t.maxSize === undefined || size <= t.maxSize;
    const c: CaseReport = { pass: valid && differs && small, args: input, ...(e.ok ? { expect: shown(e.value!) } : {}), ...(b.ok ? { got: shown(b.value!) } : { error: b.error }) };
    return { ...report(t, [c]), counter: { input, size, differs, valid, ...(t.maxSize !== undefined ? { maxSize: t.maxSize } : {}) } };
  };

  const structure = async (t: StructureTest): Promise<TestReport> => {
    if (!adapter.structure) throw new AuthorError(`${lang} has no structure checks`);
    const r = await adapter.structure(src, t.rules);
    if (!r.ok) return failAll(t, r.error);
    const rules = t.rules.map((rule, i) => {
      const must = rule.must !== false;
      const res = r.results[i];
      return { rule: ruleName(rule.rule) + (rule.fn ? ` in ${rule.fn}` : ''), must, holds: res.holds, ...(res.line ? { line: res.line } : {}), ...(rule.say ? { say: rule.say } : {}) };
    });
    const cases = rules.map((x) => ({ pass: x.holds === x.must }));
    return { ...report(t, cases), rules };
  };

  const growth = async (t: GrowthTest): Promise<TestReport> => {
    const layer = t.count && t.count !== 'ticks' && t.count !== 'lines' ? ls.find((l) => l.id === t.count) : undefined;
    const count = t.count === 'lines' ? 'lines' : 'ticks';
    const d = await defineIn(learnerSrc, layer ? undefined : count);
    if ('error' in d) return failAll(t, d.error);
    const inputs = await generate(t.gen, t.id, t.sizes.length, t.sizes);
    const ops: number[] = [];
    for (let i = 0; i < inputs.length; i++) {
      if (layer?.measure) ops.push(await layer.measure(api, d.h, t.fn, inputs[i]));
      else {
        const r = await d.a.call(d.h, t.fn, inputs[i], { ...ctx, count });
        if (!r.ok) return { ...failAll(t, r.error!), growth: { sizes: t.sizes.slice(0, i), ops, exponent: 0, limit: GROWTH_LIMIT[t.max], max: t.max } };
        ops.push(r.ticks ?? 0);
      }
      if (overTime()) break;
    }
    const exponent = exponentOf(t.sizes.slice(0, ops.length), ops);
    const limit = GROWTH_LIMIT[t.max];
    const pass = ops.length === t.sizes.length && exponent <= limit;
    return { ...report(t, [{ pass }]), growth: { sizes: t.sizes, ops, exponent: Math.round(exponent * 100) / 100, limit, max: t.max } };
  };

  const mutation = async (t: MutationTest): Promise<TestReport> => {
    const d = await learner();
    if ('error' in d) return failAll(t, d.error);
    const refCode = codeOf(t.ref, lang);
    if (refCode.lang !== lang) throw new AuthorError('mutation: the reference must be in the task language');
    const ref = await defineIn(refCode);
    if ('error' in ref) throw new AuthorError(`reference: ${ref.error.type}: ${ref.error.message}`);
    const callTests = (h: number) => d.a.call(d.h, t.fn, [{ fnRef: { handle: h, name: t.target } } as Arg], ctx);
    const onRef = await callTests(ref.h);
    const mutants = (t.mutants ?? []).map((m) => codeOf(m, lang).src);
    if (t.auto && adapter.mutants) {
      const auto = await adapter.mutants(refCode.src, t.auto * 3, testSeed(seed, t.id));
      let kept = 0;
      const probe = t.gen ? await generate(t.gen, `${t.id}/probe`, 20) : [];
      for (const m of auto) {
        if (kept >= t.auto) break;
        const md = await defineIn(m);
        if ('error' in md) continue;
        // A generated mutant that agrees with the reference on every probe may be equivalent: dropped.
        let differs = !probe.length;
        for (const args of probe) {
          const a = await ref.a.call(ref.h, t.target, args, ctx);
          const b = await md.a.call(md.h, t.target, args, ctx);
          if (a.ok !== b.ok || (a.ok && b.ok && !compareBuiltin('equal', a.value!, b.value!))) {
            differs = true;
            break;
          }
        }
        if (differs) {
          mutants.push(m);
          kept++;
        }
      }
    }
    const survivors: string[] = [];
    let killed = 0;
    for (const m of mutants) {
      const md = await defineIn(m);
      if ('error' in md) continue;
      const r = await callTests(md.h);
      if (!r.ok) killed++;
      else survivors.push(m);
      if (overTime()) break;
    }
    const need = t.need ?? 1;
    const pass = onRef.ok && mutants.length > 0 && killed / mutants.length >= need - 1e-9;
    const cases: CaseReport[] = [{ pass: onRef.ok, ...(onRef.error ? { error: onRef.error } : {}) }, { pass: killed / Math.max(1, mutants.length) >= need - 1e-9 }];
    return { ...report(t, cases), pass, mutants: { total: mutants.length, killed, refPass: onRef.ok, survivors: exam ? [] : survivors.map((s) => clip(s, 2000)) } };
  };

  const api: LayerApi = {
    lang,
    adapter,
    src: learnerSrc,
    seed,
    exam,
    ctx,
    async define(c) {
      const d = await defineIn(c);
      if ('error' in d) throw new AuthorError(`${d.error.type}: ${d.error.message}`);
      return d.h;
    },
    call: (h, fn, args) => adapter.call(h, fn, args, ctx),
    generate: (gen, id, n) => generate(gen, id, n),
    repr: (v) => repr(v, lang),
  };

  const overTime = () => stalled || Date.now() - t0 > totalMs;
  const tests: TestReport[] = [];
  let timedOut = false;
  try {
    for (const t of task.tests) {
      if (overTime()) {
        timedOut = true;
        tests.push(failAll(t, { type: 'TimeLimit', message: 'check' }));
        continue;
      }
      const s = Date.now();
      let r: TestReport;
      try {
        const own = adapter.evalTest ? await adapter.evalTest(t, learnerSrc, seed) : null;
        if (own) r = own;
        else if (t.kind === 'values') r = await values(t);
        else if (t.kind === 'io') r = await io(t);
        else if (t.kind === 'property') r = await property(t);
        else if (t.kind === 'counterexample') r = await counterexample(t);
        else if (t.kind === 'structure') r = await structure(t);
        else if (t.kind === 'growth') r = await growth(t);
        else if (t.kind === 'mutation') r = await mutation(t);
        else {
          const run = checkRunner(t.kind);
          if (!run) throw new AuthorError(`no runner for ${t.kind}`);
          r = await run(t as LayerTest, api);
        }
      } catch (e) {
        // Any failure of the machinery is the task's, never the learner's.
        r = failAll(t, { type: 'TaskError', message: e instanceof Error ? e.message : String(e) });
      }
      r.ms = Date.now() - s;
      tests.push(r);
      opts.onTest?.(r);
    }
  } finally {
    for (const { a, h } of defined) a.release(h);
  }
  return { task: task.id, lang, pass: tests.length > 0 && tests.every((r) => r.pass), tests, seed, ms: Date.now() - t0, ...(timedOut ? { timedOut } : {}) };
}

/** A mistake in the task itself (a generator or a reference that fails): shown as such, never blamed on the learner. */
export class AuthorError extends Error {}
