// The worker side of the csintro module 8 layer (engine/code/extensions.ts):
// the test kind `layer:csintro.pure` for goal 1 of lab 8.L «Остатки склада»
// (plan, module 8): the forecast function must not change its input. The
// test generates stock data from the check's seed, keeps a deep copy and the
// identity of every list and dictionary in it, calls the learner's function
// and then checks three things: the input still equals the copy, every
// inner object is still the same object at the same place, and the result
// shares no list or dictionary with the input — otherwise a later change of
// the forecast would change the stock as well.

import { bi } from '../../../core/i18n';
import { registerLayer, type LayerApi } from '../../../engine/code/extensions';
import { testSeed } from '../../../engine/code/rng';
import type { CaseReport, LayerTest, TestReport, Val } from '../../../engine/code/types';
import { fromPlain, toJS } from '../../../engine/code/values';

export interface PureTest extends LayerTest {
  kind: 'layer:csintro.pure';
  /** The learner's function. */
  fn: string;
  /** The generator `gen(rng, i)` that returns the list of arguments. */
  gen: string;
  count: number;
}

const PURE = `
import copy as __copy, random as __random

def __pure_ids(x, path, out):
    if isinstance(x, (list, dict)):
        out[path] = id(x)
        items = x.items() if isinstance(x, dict) else enumerate(x)
        for k, v in items:
            __pure_ids(v, path + '/' + repr(k), out)
    return out

def __pure_mutables(x, out):
    if isinstance(x, (list, dict)):
        out.add(id(x))
        for v in (x.values() if isinstance(x, dict) else x):
            __pure_mutables(v, out)
    return out

def __pure_case(f, gen_src, seed, i):
    env = {}
    exec(gen_src, env)
    args = env['gen'](__random.Random(seed), i)
    before = __copy.deepcopy(args)
    ids = __pure_ids(args, '', {})
    try:
        result = f(*args)
    except BaseException as e:
        return [False, 'error', type(e).__name__ + ': ' + str(e), repr(before)[:300]]
    if args != before:
        return [False, 'changed', repr(args)[:300], repr(before)[:300]]
    if __pure_ids(args, '', {}) != ids:
        return [False, 'replaced', '', repr(before)[:300]]
    shared = __pure_mutables(result, set()) & __pure_mutables(args, set())
    if shared:
        return [False, 'shared', '', repr(before)[:300]]
    return [True, '', '', repr(before)[:300]]
`;

async function pure(test: LayerTest, api: LayerApi): Promise<TestReport> {
  const t = test as PureTest;
  const title = bi('Входные данные не меняются', 'The input stays unchanged');
  const d = await api.adapter.define(api.src, api.ctx);
  if (!d.ok) return { id: t.id, kind: t.kind, title, pass: false, total: t.count, passed: 0, cases: [{ pass: false, error: d.error }], ms: 0 };
  const mine = d.handle;
  const h = await api.define({ lang: 'python', src: PURE });
  const cases: CaseReport[] = [];
  for (let i = 0; i < t.count; i++) {
    const seed = testSeed(api.seed, `${t.id}/${i}`);
    const r = await api.call(h, '__pure_case', [{ fnRef: { handle: mine, name: t.fn } }, fromPlain(t.gen), fromPlain(seed), fromPlain(i)]);
    if (!r.ok) {
      cases.push({ pass: false, ...(r.error ? { error: r.error } : {}) });
      continue;
    }
    const [pass, why, got, input] = toJS(r.value as Val) as [boolean, string, string, string];
    const say = pass
      ? undefined
      : why === 'error'
        ? bi(`Функция \`${t.fn}\` завершилась ошибкой ${got}.`, `The function \`${t.fn}\` ended with the error ${got}.`)
        : why === 'changed'
          ? bi(`Функция \`${t.fn}\` изменила остатки, которые получила: после вызова они стали другими.`, `The function \`${t.fn}\` changed the stock it was given: after the call it is different.`)
          : why === 'replaced'
            ? bi(`Функция \`${t.fn}\` заменила внутренние списки или словари входных данных новыми объектами. Значения совпадают, но у склада теперь другие объекты.`, `The function \`${t.fn}\` replaced inner lists or dictionaries of its input with new objects. The values match, but the stock now holds other objects.`)
            : bi(`Результат функции \`${t.fn}\` делит со складом общий список или словарь: если потом изменить прогноз, изменятся и остатки. Создайте новые объекты для результата.`, `The result of \`${t.fn}\` shares a list or a dictionary with the stock: changing the forecast later would change the stock too. Build new objects for the result.`);
    cases.push({ pass, args: input, ...(why === 'changed' && !api.exam ? { got } : {}), ...(say ? { say } : {}) });
    if (!pass) break;
  }
  api.adapter.release(mine);
  const passed = cases.filter((c) => c.pass).length;
  return { id: t.id, kind: t.kind, title, pass: passed === t.count, total: t.count, passed, cases, ms: 0 };
}

registerLayer({ id: 'csintro.pure', langs: ['python'], checks: { 'layer:csintro.pure': pure } });
