// The csintro layer of the code runner (engine/code/extensions.ts): the
// test kind `layer:csintro.dialog`, a game against an honest player.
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

import { bi } from '../../core/i18n';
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
        ? bi(`Задуманное число ${secret}: программа задала больше ${t.limit} вопросов.`, `The secret number was ${secret}: the program asked more than ${t.limit} questions.`)
        : bi(`Задуманное число ${secret}: программа завершилась, не угадав его, после ${asked} вопросов.`, `The secret number was ${secret}: the program ended without guessing it after ${asked} questions.`);
    cases.push({ pass, args: `secret = ${secret}`, ...(api.exam ? {} : { got: out.slice(-400) }), ...(say ? { say } : {}) });
  }
  const passed = cases.filter((c) => c.pass).length;
  return { id: t.id, kind: t.kind, title: bi('Игра с честным игроком', 'A game with an honest player'), pass: passed === cases.length && cases.length > 0, total: cases.length, passed, cases, ms: 0 };
}

registerLayer({ id: 'csintro', langs: ['python'], checks: { 'layer:csintro.dialog': dialog } });
