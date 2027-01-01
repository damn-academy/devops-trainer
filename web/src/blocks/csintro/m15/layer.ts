// The worker side of the csintro module 15 layer `csintro.halting`
// (engine/code/extensions.ts): a tiny language of assignments, `if` and
// `while True:` with `break`, the Python module `halting` the learner
// imports (an interpreter with a step limit and five naive halting
// analysers), and three test kinds:
//
//   layer:csintro.halting.trouble  lesson 15.2: `trouble(p)` asks the
//       predictor `halts(p, p)` and does the opposite. The check replaces
//       the learner's `halts` with a predictor that answers "stops" and then
//       with one that answers "runs forever", calls `trouble(trouble)` under
//       a line budget and checks that it stopped in the first case, ran past
//       the budget in the second, and asked about itself both times.
//   layer:csintro.halting.analyse  lab 15.L, goal 1: the learner's
//       `analyse(src)` answers 'halts', 'loops' or 'unknown'; on 30
//       programs generated from the seed it may never be wrong, and it must
//       answer on the 20 programs whose answer simple reasoning gives
//       (no loop, a loop without break, a short countdown).
//   layer:csintro.halting.fool  lab 15.L, goal 2: the learner's
//       `fool(analyser)` gets one of the five planted analysers, chosen by
//       the learner and the task (not the attempt, so the analyser stays the
//       same between attempts), and returns a program of the tiny language
//       on which the analyser is wrong. The truth is established by running
//       the program: it halts within 200 000 steps, or it comes back to a
//       state (place in the program and values of all names) it has been in,
//       which proves that it runs forever.

import { bi } from '../../../core/i18n';
import { registerLayer, type LayerApi } from '../../../engine/code/extensions';
import { hash32, testSeed } from '../../../engine/code/rng';
import type { CaseReport, LayerTest, TestReport, Val } from '../../../engine/code/types';
import { fromPlain, toJS } from '../../../engine/code/values';

/** The module `halting`: the tiny language and the five analysers. */
export const HALTING_PY = `"""The tiny language of module 15 and five naive halting analysers.

A program is a text of lines like Python's: assignments of whole numbers
(x = 3, y = x * 2 - 1), if / else, while True: and break. Names hold whole
numbers. An error (an unknown name, division by zero) stops the program too.

    run(src, steps)   'halted' if the program stops within the given number
                      of steps, otherwise 'running'
    ANALYSERS         the five analysers: patient, keyword, break_exit,
                      minus, plus_loop; each answers 'halts' or 'loops'
"""
import ast as _ast


class TinyError(Exception):
    """The text is not a program of the tiny language."""


_OK = (_ast.Expression, _ast.Constant, _ast.Name, _ast.BinOp, _ast.Compare, _ast.BoolOp, _ast.UnaryOp, _ast.Load,
       _ast.Add, _ast.Sub, _ast.Mult, _ast.FloorDiv, _ast.Mod, _ast.Eq, _ast.NotEq, _ast.Lt, _ast.LtE, _ast.Gt, _ast.GtE,
       _ast.And, _ast.Or, _ast.Not, _ast.USub)


def _expr(n):
    for m in _ast.walk(n):
        if not isinstance(m, _OK):
            raise TinyError('line %s: %s is not allowed in the tiny language' % (getattr(n, 'lineno', '?'), type(m).__name__))
        if isinstance(m, _ast.Constant) and not isinstance(m.value, int):
            raise TinyError('line %s: only whole numbers are allowed' % getattr(n, 'lineno', '?'))
    return compile(_ast.Expression(n), '<tiny>', 'eval')


def compile_tiny(src):
    """Translates a program into a list of instructions; raises TinyError if it is not a program of the tiny language."""
    try:
        tree = _ast.parse(src)
    except SyntaxError as e:
        raise TinyError('line %s: %s' % (e.lineno, e.msg))
    code = []

    def block(stmts, ends):
        for s in stmts:
            if isinstance(s, _ast.Assign) and len(s.targets) == 1 and isinstance(s.targets[0], _ast.Name):
                code.append(['set', s.targets[0].id, _expr(s.value)])
            elif isinstance(s, _ast.Pass):
                pass
            elif isinstance(s, _ast.Break):
                if ends is None:
                    raise TinyError('line %s: break outside a loop' % s.lineno)
                ends.append(len(code))
                code.append(['jmp', None])
            elif isinstance(s, _ast.If):
                j = len(code)
                code.append(['jf', _expr(s.test), None])
                block(s.body, ends)
                if s.orelse:
                    k = len(code)
                    code.append(['jmp', None])
                    code[j][2] = len(code)
                    block(s.orelse, ends)
                    code[k][1] = len(code)
                else:
                    code[j][2] = len(code)
            elif isinstance(s, _ast.While) and isinstance(s.test, _ast.Constant) and s.test.value is True and not s.orelse:
                top = len(code)
                mine = []
                block(s.body, mine)
                code.append(['jmp', top])
                for e in mine:
                    code[e][1] = len(code)
            else:
                raise TinyError('line %s: %s is not allowed in the tiny language' % (s.lineno, type(s).__name__))

    block(tree.body, None)
    return code


def _exec(src, steps, watch=False):
    code = compile_tiny(src)
    env = {}
    pc = 0
    n = 0
    seen = set()
    while pc < len(code):
        if n >= steps:
            return 'running'
        if watch:
            key = (pc, tuple(sorted(env.items())))
            if key in seen:
                return 'repeats'
            seen.add(key)
        ins = code[pc]
        n += 1
        if ins[0] == 'set':
            try:
                env[ins[1]] = eval(ins[2], {'__builtins__': {}}, dict(env))
            except Exception:
                return 'halted'
            pc += 1
        elif ins[0] == 'jf':
            try:
                v = eval(ins[1], {'__builtins__': {}}, dict(env))
            except Exception:
                return 'halted'
            pc = pc + 1 if v else ins[2]
        else:
            pc = ins[1]
    return 'halted'


def run(src, steps=10000):
    """Runs the program for at most the given number of steps: 'halted' if it stopped, 'running' if it is still going."""
    return _exec(src, steps)


def patient(src):
    """The patient analyser: runs the program for 100 steps; if it stopped, says 'halts', otherwise 'loops'."""
    return 'halts' if run(src, 100) == 'halted' else 'loops'


def keyword(src):
    """The keyword analyser: a program with the word while loops, one without it halts."""
    return 'loops' if 'while' in src else 'halts'


def break_exit(src):
    """The break analyser: a program with break halts; a loop without break loops."""
    if 'break' in src:
        return 'halts'
    return 'loops' if 'while' in src else 'halts'


def minus(src):
    """The countdown analyser: a loop with a minus counts down to its end and halts; a loop without a minus loops."""
    if 'while' not in src:
        return 'halts'
    return 'halts' if '-' in src else 'loops'


def plus_loop(src):
    """The growth analyser: a loop with a plus grows forever and loops; anything else halts."""
    return 'loops' if 'while' in src and '+' in src else 'halts'


ANALYSERS = [patient, keyword, break_exit, minus, plus_loop]
`;

const CHECKS_PY = `
import random as __random
import sys as __sys


class __Looped(Exception):
    pass


def __halt_truth(src):
    r = _exec(src, 200000, watch=True)
    return {'halted': 'halts', 'repeats': 'loops', 'running': 'unknown'}[r]


def __halt_trouble(f):
    calls = []

    def says(v):
        def halts(program, data):
            calls.append((program, data))
            return v
        return halts

    g = f.__globals__
    old = g.get('halts')
    out = []
    for verdict in (False, True):
        calls.clear()
        g['halts'] = says(verdict)
        count = [0]

        def tr(frame, event, arg):
            count[0] += 1
            if count[0] > 20000:
                raise __Looped()
            return tr

        prev = __sys.gettrace()
        stopped = True
        err = ''
        __sys.settrace(tr)
        try:
            f(f)
        except __Looped:
            stopped = False
        except BaseException as e:
            err = type(e).__name__ + ': ' + str(e)
        finally:
            __sys.settrace(prev)
        asked = any(p is f and d is f for p, d in calls)
        out.append([stopped, asked, err])
    if old is None:
        g.pop('halts', None)
    else:
        g['halts'] = old
    return out


def __halt_programs(seed):
    R = __random.Random(seed)
    out = []
    for i in range(8):
        a, b, c = R.randint(1, 9), R.randint(2, 9), R.randint(5, 40)
        out.append(['x = %d\\ny = x * %d\\nif y > %d:\\n    y = y - x\\nelse:\\n    y = y + 1\\n' % (a, b, c), 'halts', True])
    for i in range(6):
        if i % 2:
            src = 'x = %d\\nwhile True:\\n    x = x + %d\\n' % (R.randint(0, 9), R.randint(1, 5))
        else:
            src = 'x = 0\\nwhile True:\\n    if x == %d:\\n        x = 0\\n    else:\\n        x = x + 1\\n' % R.randint(2, 6)
        out.append([src, 'loops', True])
    for i in range(6):
        out.append(['x = %d\\nwhile True:\\n    x = x - 1\\n    if x == 0:\\n        break\\n' % R.randint(3, 30), 'halts', True])
    for i in range(5):
        out.append(['x = %d\\nwhile True:\\n    x = x - 2\\n    if x == 0:\\n        break\\n' % (2 * R.randint(2, 15) + 1), 'loops', False])
    for i in range(5):
        out.append(['n = 0\\nwhile True:\\n    n = n + 1\\n    if n == %d:\\n        break\\n' % R.randint(3000, 9000), 'halts', False])
    R.shuffle(out)
    return out


def __halt_analyse(f, seed):
    progs = __halt_programs(seed)
    answered = 0
    for src, truth, must in progs:
        try:
            said = f(src)
        except BaseException as e:
            return [False, 'error', src, type(e).__name__ + ': ' + str(e), answered]
        if said not in ('halts', 'loops', 'unknown'):
            return [False, 'value', src, repr(said)[:80], answered]
        if said != 'unknown' and said != truth:
            return [False, 'wrong', src, said, answered]
        if must and said == 'unknown':
            return [False, 'silent', src, truth, answered]
        if said != 'unknown':
            answered += 1
    return [True, '', '', '', answered]


def __halt_fool(f, k):
    a = ANALYSERS[k]
    try:
        p = f(a)
    except BaseException as e:
        return [False, 'error', type(e).__name__ + ': ' + str(e), a.__name__, '']
    if not isinstance(p, str):
        return [False, 'type', type(p).__name__, a.__name__, '']
    try:
        compile_tiny(p)
    except TinyError as e:
        return [False, 'syntax', str(e), a.__name__, p[:300]]
    truth = __halt_truth(p)
    if truth == 'unknown':
        return [False, 'unknown', '', a.__name__, p[:300]]
    said = a(p)
    if said == truth:
        return [False, 'right', said, a.__name__, p[:300]]
    return [True, said, truth, a.__name__, p[:300]]
`;

export interface HaltingTest extends LayerTest {
  kind: 'layer:csintro.halting.trouble' | 'layer:csintro.halting.analyse' | 'layer:csintro.halting.fool';
  fn: string;
  /** fool: the analysers (indices into ANALYSERS) the learner's analyser is chosen from; all five by default. */
  pick?: number[];
}

const NAMES: Record<string, { ru: string; en: string }> = {
  patient: { ru: '«терпеливый» (ждёт 100 шагов)', en: '“patient” (waits 100 steps)' },
  keyword: { ru: '«по слову while»', en: '“by the word while”' },
  break_exit: { ru: '«break значит выход»', en: '“break means exit”' },
  minus: { ru: '«обратный отсчёт» (видит минус)', en: '“countdown” (looks for a minus)' },
  plus_loop: { ru: '«рост» (видит плюс в цикле)', en: '“growth” (looks for a plus in a loop)' },
};

const say = (word: string) => (word === 'halts' ? { ru: 'остановится', en: 'halts' } : { ru: 'зависнет', en: 'runs forever' });

/** The seed without the attempt number: the learner and the task, so the analyser stays the same between attempts. */
export function stableSeed(seed: string): string {
  return seed.replace(/:\d+$/, '');
}

/** The analyser a learner gets: an index into ANALYSERS. */
export function pickAnalyser(seed: string, pick: number[] = [0, 1, 2, 3, 4]): number {
  return pick[hash32(`analyser/${stableSeed(seed)}`) % pick.length];
}

async function prepare(api: LayerApi, t: HaltingTest) {
  const d = await api.adapter.define(api.src, api.ctx);
  if (!d.ok) return { error: d.error } as const;
  const h = await api.define({ lang: 'python', src: HALTING_PY + CHECKS_PY });
  return { mine: d.handle, h, fnRef: { fnRef: { handle: d.handle, name: t.fn } } } as const;
}

async function trouble(test: LayerTest, api: LayerApi): Promise<TestReport> {
  const t = test as HaltingTest;
  const title = bi('Программа поступает наперекор предсказателю', 'The program does the opposite of the predictor');
  const p = await prepare(api, t);
  if ('error' in p) return { id: t.id, kind: t.kind, title, pass: false, total: 2, passed: 0, cases: [{ pass: false, error: p.error }], ms: 0 };
  const r = await api.call(p.h, '__halt_trouble', [p.fnRef]);
  api.adapter.release(p.mine);
  if (!r.ok) return { id: t.id, kind: t.kind, title, pass: false, total: 2, passed: 0, cases: [{ pass: false, ...(r.error ? { error: r.error } : {}) }], ms: 0 };
  const [no, yes] = toJS(r.value as Val) as [boolean, boolean, string][];
  const cases: CaseReport[] = [];
  const caseOf = (verdict: 'stops' | 'loops', [stopped, asked, err]: [boolean, boolean, string]): CaseReport => {
    const ru = verdict === 'stops' ? 'предсказатель говорит «остановится»' : 'предсказатель говорит «зависнет»';
    const en = verdict === 'stops' ? 'the predictor says “halts”' : 'the predictor says “runs forever”';
    const args = `trouble(trouble), ${en}`;
    if (err) return { pass: false, args, say: bi(`Когда ${ru}, \`${t.fn}(${t.fn})\` завершилась ошибкой ${err}.`, `When ${en}, \`${t.fn}(${t.fn})\` ended with the error ${err}.`) };
    if (!asked) return { pass: false, args, say: bi(`Когда ${ru}, \`${t.fn}\` не спросила предсказателя о самой себе: нужен вызов \`halts(p, p)\` с программой, которую она получила.`, `When ${en}, \`${t.fn}\` did not ask the predictor about itself: it needs the call \`halts(p, p)\` with the program it was given.`) };
    if (verdict === 'stops' && stopped) return { pass: false, args, say: bi('Предсказатель сказал «остановится», и программа остановилась: она согласилась с ним, а должна поступить наоборот и уйти в бесконечный цикл.', 'The predictor said “halts”, and the program halted: it agreed with the predictor, but it must do the opposite and enter an endless loop.') };
    if (verdict === 'loops' && !stopped) return { pass: false, args, say: bi('Предсказатель сказал «зависнет», и программа зависла: она согласилась с ним, а должна поступить наоборот и остановиться.', 'The predictor said “runs forever”, and the program ran forever: it agreed with the predictor, but it must do the opposite and halt.') };
    return { pass: true, args };
  };
  // halts() answering True means "halts" in the learner's code: the first run (False) says "runs forever".
  cases.push(caseOf('loops', no), caseOf('stops', yes));
  const passed = cases.filter((c) => c.pass).length;
  return { id: t.id, kind: t.kind, title, pass: passed === 2, total: 2, passed, cases, ms: 0 };
}

async function analyse(test: LayerTest, api: LayerApi): Promise<TestReport> {
  const t = test as HaltingTest;
  const title = bi('Анализатор не ошибается и отвечает там, где ответ ясен', 'The analyser is never wrong and answers where the answer is clear');
  const p = await prepare(api, t);
  if ('error' in p) return { id: t.id, kind: t.kind, title, pass: false, total: 30, passed: 0, cases: [{ pass: false, error: p.error }], ms: 0 };
  const r = await api.call(p.h, '__halt_analyse', [p.fnRef, fromPlain(testSeed(api.seed, t.id))]);
  api.adapter.release(p.mine);
  if (!r.ok) return { id: t.id, kind: t.kind, title, pass: false, total: 30, passed: 0, cases: [{ pass: false, ...(r.error ? { error: r.error } : {}) }], ms: 0 };
  const [pass, why, src, got, answered] = toJS(r.value as Val) as [boolean, string, string, string, number];
  if (pass) return { id: t.id, kind: t.kind, title, pass: true, total: 30, passed: 30, cases: [{ pass: true, say: bi(`Анализатор ни разу не ошибся, а определённый ответ дал для ${answered} из 30 программ.`, `The analyser gave a definite answer on ${answered} programs of 30 and was never wrong.`) }], ms: 0 };
  const msg =
    why === 'error'
      ? bi(`Функция \`${t.fn}\` завершилась ошибкой ${got}.`, `The function \`${t.fn}\` ended with the error ${got}.`)
      : why === 'value'
        ? bi(`Функция \`${t.fn}\` вернула ${got}, а должна вернуть строку 'halts', 'loops' или 'unknown'.`, `The function \`${t.fn}\` returned ${got}, but it must return the string 'halts', 'loops' or 'unknown'.`)
        : why === 'wrong'
          ? bi(`На этой программе анализатор ответил '${got}' и ошибся. Если вы не уверены, отвечайте 'unknown': приближённый анализатор имеет право ответить «не знаю», но не имеет права ошибаться.`, `On this program the analyser answered '${got}' and was wrong. When you are not sure, answer 'unknown': an approximate analyser may answer “I don’t know”, but it may not be wrong.`)
          : bi(`На этой программе анализатор ответил 'unknown', а ответ здесь ясен: '${got}'. Программы без цикла, циклы без break и короткие обратные отсчёты анализатор должен распознавать.`, `On this program the analyser answered 'unknown', while the answer is clear: '${got}'. The analyser must recognise programs without a loop, loops without break and short countdowns.`);
  return { id: t.id, kind: t.kind, title, pass: false, total: 30, passed: answered, cases: [{ pass: false, args: src, say: msg }], ms: 0 };
}

async function fool(test: LayerTest, api: LayerApi): Promise<TestReport> {
  const t = test as HaltingTest;
  const title = bi('Анализатор ошибается на вашей программе', 'The analyser is wrong on your program');
  const k = pickAnalyser(api.seed, t.pick);
  const p = await prepare(api, t);
  if ('error' in p) return { id: t.id, kind: t.kind, title, pass: false, total: 1, passed: 0, cases: [{ pass: false, error: p.error }], ms: 0 };
  const r = await api.call(p.h, '__halt_fool', [p.fnRef, fromPlain(k)]);
  api.adapter.release(p.mine);
  if (!r.ok) return { id: t.id, kind: t.kind, title, pass: false, total: 1, passed: 0, cases: [{ pass: false, ...(r.error ? { error: r.error } : {}) }], ms: 0 };
  const [pass, a, b, name, prog] = toJS(r.value as Val) as [boolean, string, string, string, string];
  const who = NAMES[name] ?? { ru: name, en: name };
  const intro = { ru: `Вам достался анализатор ${who.ru}, \`${name}\`. `, en: `You got the analyser ${who.en}, \`${name}\`. ` };
  let msg;
  if (pass) msg = bi(`${intro.ru}На вашей программе он сказал «${say(a).ru}», а программа ${b === 'halts' ? 'останавливается' : 'зависает'}: анализатор ошибся.`, `${intro.en}On your program it said “${say(a).en}”, while the program ${b === 'halts' ? 'halts' : 'runs forever'}: the analyser is wrong.`);
  else if (a === 'error') msg = bi(`${intro.ru}Функция \`${t.fn}\` завершилась ошибкой ${b}.`, `${intro.en}The function \`${t.fn}\` ended with the error ${b}.`);
  else if (a === 'type') msg = bi(`${intro.ru}Функция \`${t.fn}\` должна вернуть текст программы (строку), а вернула значение типа ${b}.`, `${intro.en}The function \`${t.fn}\` must return the text of a program (a string), but it returned a value of type ${b}.`);
  else if (a === 'syntax') msg = bi(`${intro.ru}Функция \`${t.fn}\` вернула текст, который не получается разобрать как программу крошечного языка: ${b}.`, `${intro.en}The function \`${t.fn}\` returned text that cannot be parsed as a program of the tiny language: ${b}.`);
  else if (a === 'unknown') msg = bi(`${intro.ru}Программа не остановилась за 200 000 шагов, но и не вернулась в состояние, в котором уже была, поэтому проверка не может доказать, что она зависает. Постройте зависающую программу, которая ходит по кругу.`, `${intro.en}The program did not halt within 200,000 steps, but it did not come back to a state it had been in either, so the check cannot prove that it runs forever. Build a looping program that goes round in a circle.`);
  else msg = bi(`${intro.ru}На вашей программе он сказал «${say(a).ru}» и оказался прав. Найдите программу, на которой его правило даёт неверный ответ.`, `${intro.en}On your program it said “${say(a).en}” and was right. Find a program on which its rule gives the wrong answer.`);
  return { id: t.id, kind: t.kind, title, pass, total: 1, passed: pass ? 1 : 0, cases: [{ pass, ...(prog ? { args: prog } : {}), say: msg }], ms: 0 };
}

registerLayer({
  id: 'csintro.halting',
  langs: ['python'],
  python: { halting: HALTING_PY },
  checks: {
    'layer:csintro.halting.trouble': trouble,
    'layer:csintro.halting.analyse': analyse,
    'layer:csintro.halting.fool': fool,
  },
});
