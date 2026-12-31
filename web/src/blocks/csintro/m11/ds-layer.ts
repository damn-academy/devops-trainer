// The csintro data-structure layer of the code runner (engine/code/
// extensions.ts): the check of a learner's hash table (plan, lesson 11.3 and
// lab 11.L goal 2), which the runner's own tests cannot do, because a hash
// table is several functions sharing one table and the plan counts key
// comparisons ("проверки") inside them.
//
//   layer:csintro.ds.table  the learner defines `make_table(...)`,
//     `put(table, key, value)`, `get(table, key)` (None for a missing key)
//     and, when `remove` is set, `remove(table, key)`. The check runs random
//     sequences of these operations next to a Python dict and compares every
//     answer. With `probes` it then puts n keys into a fresh table and looks
//     each of them up once: the keys are an instrumented string class whose
//     `==` and `!=` count, so the average number of key comparisons per
//     lookup is measured inside the learner's own code, whatever its buckets
//     look like (lab 11.L goal 2: at most 3 on 10 000 keys).
//
// `size` is passed to make_table (lesson 11.3: a table of fixed size); when
// it is absent make_table() is called without arguments and the table has
// to grow by itself (the lab).

import { bi, type Bi } from '../../../core/i18n';
import { registerLayer, type LayerApi } from '../../../engine/code/extensions';
import { testSeed } from '../../../engine/code/rng';
import type { CaseReport, LayerTest, Plain, TestReport, Val } from '../../../engine/code/types';
import { fromPlain, toJS } from '../../../engine/code/values';

export const DS_HELPER = String.raw`
import random as _random, builtins as _b

_S = {'eq': 0}


class Key(str):
    __slots__ = ()

    def __eq__(self, o):
        _S['eq'] += 1
        return str.__eq__(self, o)

    def __ne__(self, o):
        _S['eq'] += 1
        return str.__ne__(self, o)

    __hash__ = str.__hash__


def _load(src):
    ns = {'__name__': '__main__', '__builtins__': _b}
    exec(compile(src, 'main.py', 'exec'), ns)
    return ns


def _err(e):
    return type(e).__name__ + ': ' + str(e)


def _code(r, i):
    return Key('%s-%04d' % (r.choice('ABCDEFGHKLMNPRST'), i))


def __ds_table(src, seed, size, count, remove, probes_n):
    try:
        ns = _load(src)
    except BaseException as e:
        return ['error', _err(e)]
    names = ['make_table', 'put', 'get'] + (['remove'] if remove else [])
    for n in names:
        if not callable(ns.get(n)):
            return ['nofn', n]
    mk, put, get = ns['make_table'], ns['put'], ns['get']
    rm = ns.get('remove')
    new = (lambda: mk(size)) if size is not None else (lambda: mk())
    r = _random.Random(seed)
    for run in range(count):
        pool = [_code(r, i) for i in range(r.choice([3, 8, 30, 120]))]
        try:
            t = new()
        except BaseException as e:
            return ['fail', 'make_table()', 'error', _err(e)]
        ref = {}
        steps = []
        for _ in range(r.randint(5, 160)):
            k = r.choice(pool)
            op = r.random()
            if op < 0.5:
                v = r.randint(1, 999)
                steps.append('put(t, %r, %d)' % (str(k), v))
                try:
                    put(t, k, v)
                except BaseException as e:
                    return ['fail', '; '.join(steps[-6:]), 'error', _err(e)]
                ref[str(k)] = v
            elif op < 0.85 or not remove:
                steps.append('get(t, %r)' % str(k))
                try:
                    got = get(t, k)
                except BaseException as e:
                    return ['fail', '; '.join(steps[-6:]), 'error', _err(e)]
                want = ref.get(str(k))
                if got != want:
                    return ['fail', '; '.join(steps[-6:]), 'wrong', repr(got), repr(want)]
            else:
                steps.append('remove(t, %r)' % str(k))
                try:
                    rm(t, k)
                except BaseException as e:
                    return ['fail', '; '.join(steps[-6:]), 'error', _err(e)]
                ref.pop(str(k), None)
    if not probes_n:
        return ['ok', count, 0]
    keys = [Key('K%06d' % i) for i in r.sample(range(1000000), probes_n)]
    try:
        t = new()
        for i, k in enumerate(keys):
            put(t, k, i)
    except BaseException as e:
        return ['fail', 'put ×%d' % probes_n, 'error', _err(e)]
    _S['eq'] = 0
    try:
        for i, k in enumerate(keys):
            if get(t, Key(str(k))) != i:
                return ['fail', 'get(t, %r)' % str(k), 'wrong', repr(get(t, k)), repr(i)]
    except BaseException as e:
        return ['fail', 'get', 'error', _err(e)]
    return ['ok', count, _S['eq'] / probes_n]
`;

export interface TableTest extends LayerTest {
  kind: 'layer:csintro.ds.table';
  /** Passed to make_table; absent: make_table() and the table must grow by itself. */
  size?: number;
  /** Random operation sequences compared with a dict. */
  count: number;
  remove?: boolean;
  /** Keys put and looked up for the comparison count, and the most comparisons per lookup on average. */
  probes?: { n: number; max: number };
}

async function callPy<T>(api: LayerApi, fn: string, args: Plain[]): Promise<{ ok: true; v: T } | { ok: false; error: CaseReport['error'] }> {
  const h = await api.define({ lang: 'python', src: DS_HELPER });
  const r = await api.call(h, fn, args.map((a) => fromPlain(a)));
  if (!r.ok) return { ok: false, error: r.error };
  return { ok: true, v: toJS(r.value as Val) as T };
}

const report = (t: LayerTest, title: Bi, cases: CaseReport[]): TestReport => {
  const passed = cases.filter((c) => c.pass).length;
  return { id: t.id, kind: t.kind, title, pass: cases.length > 0 && passed === cases.length, total: cases.length, passed, cases, ms: 0 };
};

const num = (x: number, lang: 'ru' | 'en') => (lang === 'ru' ? x.toFixed(2).replace('.', ',') : x.toFixed(2));

async function table(test: LayerTest, api: LayerApi): Promise<TestReport> {
  const t = test as TableTest;
  const title = t.probes
    ? bi('Хеш-таблица: операции и число сравнений ключей при поиске', 'The hash table: operations and the number of key comparisons per lookup')
    : bi('Хеш-таблица на случайных последовательностях операций', 'The hash table on random sequences of operations');
  const r = await callPy<[string, ...unknown[]]>(api, '__ds_table', [api.src, testSeed(api.seed, t.id), t.size ?? null, t.count, !!t.remove, t.probes?.n ?? 0]);
  if (!r.ok) return report(t, title, [{ pass: false, ...(r.error ? { error: r.error } : {}) }]);
  const [status, ...rest] = r.v;
  if (status === 'error') return report(t, title, [{ pass: false, say: bi(`Программа завершилась ошибкой: ${rest[0]}.`, `The program ended with an error: ${rest[0]}.`) }]);
  if (status === 'nofn') return report(t, title, [{ pass: false, say: bi(`В программе нет функции \`${rest[0]}\`: проверка вызывает функции \`make_table\`, \`put\`, \`get\`${t.remove ? ' и `remove`' : ''}.`, `The program has no function \`${rest[0]}\`: the check calls the functions \`make_table\`, \`put\`, \`get\`${t.remove ? ' and `remove`' : ''}.`) }]);
  if (status === 'fail') {
    const [steps, why, got, want] = rest as [string, string, string, string];
    const say =
      why === 'error'
        ? bi(`После вызовов ${steps} функция завершилась ошибкой: ${got}.`, `After the calls ${steps} the function ended with an error: ${got}.`)
        : bi(`После вызовов ${steps} последний \`get\` вернул ${got}, а словарь Python на тех же операциях даёт ${want}.`, `After the calls ${steps} the last \`get\` returned ${got}, while a Python dictionary gives ${want} on the same operations.`);
    return report(t, title, [{ pass: false, ...(api.exam ? {} : { args: steps }), say }]);
  }
  const [count, avg] = rest as [number, number];
  const cases: CaseReport[] = [{ pass: true, say: bi(`Все ${count} случайных последовательностей операций дали те же ответы, что и словарь Python.`, `All ${count} random sequences of operations gave the same answers as a Python dictionary.`) }];
  if (t.probes) {
    const ok = avg <= t.probes.max;
    cases.push({
      pass: ok,
      say: ok
        ? bi(`На ${t.probes.n} ключах поиск в среднем сравнил искомый ключ с ${num(avg, 'ru')} ключами таблицы при пределе ${t.probes.max}.`, `On ${t.probes.n} keys a lookup compared the key with ${num(avg, 'en')} keys of the table on average, with a limit of ${t.probes.max}.`)
        : bi(`На ${t.probes.n} ключах поиск в среднем сравнил искомый ключ с ${num(avg, 'ru')} ключами таблицы, а допустимо не больше ${t.probes.max}. Цепочки слишком длинные: ячеек мало для такого числа ключей, или хеш-функция кладёт ключи в немногие ячейки.`, `On ${t.probes.n} keys a lookup compared the key with ${num(avg, 'en')} keys of the table on average, while at most ${t.probes.max} is allowed. The chains are too long: there are too few slots for so many keys, or the hash function puts the keys into a few slots.`),
    });
  }
  return { ...report(t, title, cases), extra: { comparisons: avg } };
}

registerLayer({
  id: 'csintro.ds',
  langs: ['python'],
  checks: { 'layer:csintro.ds.table': table },
});
