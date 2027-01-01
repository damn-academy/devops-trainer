// The csintro layer of the code runner (engine/code/extensions.ts): the
// test kinds `layer:csintro.dialog`, a game against an honest player, and
// `layer:csintro.inputs`, a program run on other starting numbers.
//
// `layer:csintro.output` accepts any of several outputs: the starters of
// module 1 print text in the page language, so a fixed program prints
// «Склад открыт» on the Russian page and “The warehouse is open” on the
// English one, and one task must accept both. With `not` it asks for any
// output other than the given ones (the learner's own line).
//
// `layer:csintro.inputs` serves module 1, where programs have no input() and
// no functions yet: the starting numbers are the first lines of the program
// (`orders = 1200`). The test puts other numbers into those lines of the
// learner's program and of the author's reference, runs both and compares
// what they print. A program that prints the right answer for the given
// numbers without computing it fails on the other sets.
//
// Lab 5.L2 «Угадай число» (plan §5, module 5) asks for a program that
// guesses a number from 1 to 100 by asking the player and reading the
// answers with input(). Fixed input lines cannot check such a program,
// because each answer depends on the guess before it. This test plays the
// game: it runs the learner's whole program with its own print() and
// input(). print() remembers the last whole number the program printed (the
// guess); input() compares it with the secret and answers `>` when the
// secret is greater, `<` when it is smaller and `=` when the guess is right.
// The answers are signs rather than words, so one task serves both page
// languages. The program passes a game when it hears `=` within the
// question limit; the test plays the author's secrets and `count` more
// drawn from the check's seed.

import { bi, pluralRu, type Bi } from '../../core/i18n';
import { registerLayer, type LayerApi } from '../../engine/code/extensions';
import { makeRng, testSeed } from '../../engine/code/rng';
import type { CaseReport, LayerTest, TestReport, Val } from '../../engine/code/types';
import { fromPlain, toJS } from '../../engine/code/values';

export interface DialogTest extends LayerTest {
  kind: 'layer:csintro.dialog';
  lo: number;
  hi: number;
  /** Most questions (input() calls) a game may take. */
  limit: number;
  /** Secrets every check plays. */
  secrets: number[];
  /** How many more secrets to draw from the seed. */
  count?: number;
}

const PLAYER = `
import builtins as __b, re as __re

def __dialog_play(__src, secret, limit):
    out = []
    st = {'last': None, 'asked': 0, 'done': False, 'over': False}
    def _print(*a, sep=' ', end='\\n', file=None, flush=False):
        text = sep.join(str(x) for x in a) + end
        out.append(text)
        nums = __re.findall(r'-?\\d+', text)
        if nums:
            st['last'] = int(nums[-1])
    def _input(prompt=''):
        if prompt:
            _print(prompt, end='')
        if st['done']:
            raise EOFError('the game is over: the number was already guessed')
        st['asked'] += 1
        if st['asked'] > limit:
            st['over'] = True
            raise EOFError('too many questions')
        g = st['last']
        st['last'] = None
        if g is None:
            return '?'
        if g == secret:
            st['done'] = True
            return '='
        return '>' if secret > g else '<'
    env = {'__name__': '__main__', '__builtins__': __b, 'print': _print, 'input': _input}
    try:
        exec(compile(__src, 'main.py', 'exec'), env)
    except EOFError:
        pass
    return [st['asked'], st['done'], st['over'], ''.join(out)[-1500:]]
`;

export interface InputsTest extends LayerTest {
  kind: 'layer:csintro.inputs';
  /** The names whose first assignment line is replaced. */
  names: string[];
  /** Sets of values, one per name, in order. */
  sets: (number | string)[][];
  /** The author's reference program with the same assignment lines. */
  ref: string;
  /** The name of the check in the report, when a task has more than one such check. */
  title?: Bi;
  /** Numbers in the output are compared by value, so `7500.0` and `7500` are the same answer. */
  numbers?: boolean;
}

const INPUTS = `
import builtins as __b, re as __re

def __inputs_sub(src, names, values):
    lines = src.split('\\n')
    missing = []
    for name, value in zip(names, values):
        pat = __re.compile(r'^' + __re.escape(name) + r'\\s*=')
        for i, line in enumerate(lines):
            if pat.match(line):
                lines[i] = name + ' = ' + repr(value)
                break
        else:
            missing.append(name)
    return '\\n'.join(lines), missing

def __inputs_out(src):
    out = []
    def _print(*a, sep=' ', end='\\n', file=None, flush=False):
        out.append(sep.join(str(x) for x in a) + end)
    env = {'__name__': '__main__', '__builtins__': __b, 'print': _print}
    err = None
    try:
        exec(compile(src, 'main.py', 'exec'), env)
    except BaseException as e:
        err = type(e).__name__ + ': ' + str(e)
    return ''.join(out), err

def __inputs_num(a, b):
    ta, tb = a.split(), b.split()
    if len(ta) != len(tb):
        return False
    for x, y in zip(ta, tb):
        if x == y:
            continue
        try:
            if abs(float(x) - float(y)) > 1e-9 * max(1.0, abs(float(y))):
                return False
        except ValueError:
            return False
    return True

def __inputs_case(src, ref, names, values, numbers=False):
    mine, missing = __inputs_sub(src, names, values)
    if missing:
        return [False, missing, '', '', None]
    theirs, _ = __inputs_sub(ref, names, values)
    got, err = __inputs_out(mine)
    want, _ = __inputs_out(theirs)
    norm = lambda t: '\\n'.join(l.rstrip() for l in t.strip().split('\\n'))
    same = __inputs_num(got, want) if numbers else norm(got) == norm(want)
    return [err is None and same, [], got[-600:], want[-600:], err]
`;

async function inputs(test: LayerTest, api: LayerApi): Promise<TestReport> {
  const t = test as InputsTest;
  const h = await api.define({ lang: 'python', src: INPUTS });
  const cases: CaseReport[] = [];
  for (const set of t.sets) {
    const args = t.names.map((n, i) => `${n} = ${JSON.stringify(set[i])}`).join(', ');
    const r = await api.call(h, '__inputs_case', [fromPlain(api.src), fromPlain(t.ref), fromPlain(t.names), fromPlain(set), fromPlain(!!t.numbers)]);
    if (!r.ok) {
      cases.push({ pass: false, args, ...(r.error ? { error: r.error } : {}) });
      continue;
    }
    const [pass, missing, got, want, err] = toJS(r.value as Val) as [boolean, string[], string, string, string | null];
    const say = missing.length
      ? bi(`В программе нет строки, которая начинается с «${missing[0]} =», поэтому проверке некуда подставить другие числа. Верните эту строку в начало программы.`, `The program has no line that starts with “${missing[0]} =”, so the check has nowhere to put other numbers. Put that line back at the top of the program.`)
      : err
        ? bi(`С числами ${args} программа завершилась ошибкой ${err}.`, `With the numbers ${args} the program ended with the error ${err}.`)
        : pass
          ? undefined
          : bi(`С числами ${args} программа напечатала не то, что нужно. Возможно, ответ в ней записан готовым числом, а не вычислен из этих строк.`, `With the numbers ${args} the program printed something else. Perhaps the answer is written in it as a ready number rather than computed from these lines.`);
    cases.push({ pass, args, ...(api.exam || pass ? {} : { got, expect: want }), ...(say ? { say } : {}) });
  }
  const passed = cases.filter((c) => c.pass).length;
  return { id: t.id, kind: t.kind, title: t.title ?? bi('Те же строки с другими числами', 'The same lines with other numbers'), pass: passed === cases.length && cases.length > 0, total: cases.length, passed, cases, ms: 0 };
}

export interface OutputTest extends LayerTest {
  kind: 'layer:csintro.output';
  /** Accepted outputs (compared without trailing spaces and blank lines at the ends). */
  any?: string[];
  /** Outputs that do not count (the starter's own); with no `any`, every other non-empty output passes. */
  not?: string[];
  /** The output has exactly this many lines. */
  lines?: number;
}

const OUTPUT = `
import builtins as __b

def __output_of(src):
    out = []
    def _print(*a, sep=' ', end='\\n', file=None, flush=False):
        out.append(sep.join(str(x) for x in a) + end)
    env = {'__name__': '__main__', '__builtins__': __b, 'print': _print}
    try:
        exec(compile(src, 'main.py', 'exec'), env)
    except BaseException as e:
        return [None, type(e).__name__ + ': ' + str(e)]
    return ['\\n'.join(l.rstrip() for l in ''.join(out).strip().split('\\n')), None]
`;

const norm = (x: string) => x.trim().split('\n').map((l) => l.trimEnd()).join('\n');

async function output(test: LayerTest, api: LayerApi): Promise<TestReport> {
  const t = test as OutputTest;
  const h = await api.define({ lang: 'python', src: OUTPUT });
  const r = await api.call(h, '__output_of', [fromPlain(api.src)]);
  let c: CaseReport;
  if (!r.ok) c = { pass: false, ...(r.error ? { error: r.error } : {}) };
  else {
    const [got, err] = toJS(r.value as Val) as [string | null, string | null];
    const lines = got ? got.split('\n').length : 0;
    const okAny = t.any ? t.any.map(norm).includes(got ?? '') : !!got;
    const okNot = !(t.not ?? []).map(norm).includes(got ?? '');
    const okLines = t.lines === undefined || lines === t.lines;
    const pass = !err && okAny && okNot && okLines;
    const say = err
      ? bi(`Программа завершилась ошибкой ${err}.`, `The program ended with the error ${err}.`)
      : !okNot
        ? bi('Программа печатает то же, что и до ваших изменений.', 'The program prints the same as before your changes.')
        : !okLines
          ? bi(`Программа должна напечатать ${t.lines} ${pluralRu(t.lines ?? 0, ['строку', 'строки', 'строк'])}, а напечатала ${lines}.`, `The program should print ${t.lines} ${t.lines === 1 ? 'line' : 'lines'}, but it printed ${lines}.`)
          : !okAny
            ? bi('Вывод не совпадает с тем, что просит задание.', 'The output does not match what the task asks for.')
            : undefined;
    c = { pass, ...(api.exam || pass ? {} : { got: got ?? '', ...(t.any ? { expect: t.any[0] } : {}) }), ...(say ? { say } : {}) };
  }
  return { id: t.id, kind: t.kind, title: bi('Вывод программы', 'The output of the program'), pass: c.pass, total: 1, passed: c.pass ? 1 : 0, cases: [c], ms: 0 };
}

/** The secrets one check plays: the author's, then `count` drawn from the check's seed. */
export function dialogSecrets(t: DialogTest, seed: string): number[] {
  const rng = makeRng(testSeed(seed, t.id));
  return [...t.secrets, ...Array.from({ length: t.count ?? 0 }, () => rng.int(t.lo, t.hi))];
}

async function dialog(test: LayerTest, api: LayerApi): Promise<TestReport> {
  const t = test as DialogTest;
  const h = await api.define({ lang: 'python', src: PLAYER });
  const cases: CaseReport[] = [];
  for (const secret of dialogSecrets(t, api.seed)) {
    const r = await api.call(h, '__dialog_play', [fromPlain(api.src), fromPlain(secret), fromPlain(t.limit)]);
    if (!r.ok) {
      cases.push({ pass: false, args: `secret = ${secret}`, ...(r.error ? { error: r.error } : {}) });
      continue;
    }
    const [asked, done, over, out] = toJS(r.value as Val) as [number, boolean, boolean, string];
    const pass = done && !over && asked <= t.limit;
    const say = pass
      ? undefined
      : over
        ? bi(`Было задумано число ${secret}, и программа задала больше ${t.limit} вопросов.`, `The secret number was ${secret}, and the program asked more than ${t.limit} questions.`)
        : bi(`Было задумано число ${secret}, но программа завершилась после ${asked} ${pluralRu(asked, ['вопроса', 'вопросов', 'вопросов'])}, так и не угадав его.`, `The secret number was ${secret}, but the program ended after ${asked} ${asked === 1 ? 'question' : 'questions'} without guessing it.`);
    cases.push({ pass, args: `secret = ${secret}`, ...(api.exam ? {} : { got: out.slice(-400) }), ...(say ? { say } : {}) });
  }
  const passed = cases.filter((c) => c.pass).length;
  return { id: t.id, kind: t.kind, title: bi('Игра с честным игроком', 'A game with an honest player'), pass: passed === cases.length && cases.length > 0, total: cases.length, passed, cases, ms: 0 };
}

registerLayer({ id: 'csintro', langs: ['python'], checks: { 'layer:csintro.dialog': dialog, 'layer:csintro.inputs': inputs, 'layer:csintro.output': output } });
