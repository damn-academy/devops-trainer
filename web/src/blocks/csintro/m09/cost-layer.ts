// The csintro cost layer of the code runner (engine/code/extensions.ts):
// test kinds that count what the plan of modules 9 and 10 counts, which the
// runner's own `growth` test cannot see.
//
// The runner's ticks count loop iterations and calls of the learner's code,
// and a built-in such as `x in some_list` costs one tick there (README,
// "Growth classes"). Module 9 needs the real cost of such a line, and
// modules 9 and 10 count comparisons of elements, so this layer runs the
// learner's function in a helper namespace of its own:
//
//   layer:csintro.cost.probes    binary search (plan, lesson 9.3): the
//     function gets a sorted shelf of wrapped elements and a code; on every
//     case its answer must be the index of the code or -1, and it may look
//     at no more than ⌈log₂(n + 1)⌉ elements. A look is a comparison with an
//     element other than the one compared just before, so `if a[m] == x`
//     followed by `elif a[m] < x` is one look at the same box.
//   layer:csintro.cost.sorts     a sort on random lists with repeats and the
//     empty list, optionally checked for stability on pairs with equal keys
//     (lab 10.L goal 1). The function may sort the list in place or return a
//     new list.
//   layer:csintro.cost.compares  the number of element comparisons a sort
//     makes on one list of size n and order (random, sorted or reversed)
//     must stay within a bound: n·log₂n = 49 152 at n = 4 096 (lab 10.L
//     goal 2), fewer than 60 000 on 2 000 sorted elements (goal 3). The
//     count stops as soon as it passes the bound, so a quadratic sort fails
//     quickly instead of running for seconds.
//   layer:csintro.cost.doubling  the operations of a function on inputs of
//     doubling size, where an operation is a loop iteration or a call of the
//     learner's code, as in the runner's ticks, plus every element a list
//     built-in looks at (`in`, `index`, `count`, `remove`, `insert`, `pop`,
//     slices, `sorted`); the ratio of operations at each doubling must not
//     exceed `maxRatio` (lab 9.L goal 2: 2.3 on n = 1 000 … 8 000).
//   layer:csintro.cost.declared  the learner names the growth rate of given
//     functions in a dictionary `answer`; the check measures each function's
//     steps on doubling sizes, shows the measurement and compares the names
//     with the key (lab 9.L goal 3).

import { bi, type Bi } from '../../../core/i18n';
import { registerLayer, type LayerApi } from '../../../engine/code/extensions';
import { testSeed } from '../../../engine/code/rng';
import type { CaseReport, LayerTest, Plain, TestReport, Val } from '../../../engine/code/types';
import { fromPlain, toJS } from '../../../engine/code/values';

export const COST_HELPER = String.raw`
import ast as _ast, math as _math, random as _random, builtins as _b


class _Over(BaseException):
    pass


_S = {'cmp': 0, 'cap': None, 'probes': 0, 'last': None, 'ops': 0, 'ticks': 0}


def _reset(cap=None):
    _S.update(cmp=0, cap=cap, probes=0, last=None, ops=0, ticks=0)


class Item:
    __slots__ = ('v', 'tag')

    def __init__(self, v, tag=0):
        self.v = v
        self.tag = tag

    def _o(self, o):
        _S['cmp'] += 1
        if self is not _S['last']:
            _S['probes'] += 1
            _S['last'] = self
        if _S['cap'] is not None and _S['cmp'] > _S['cap']:
            raise _Over()
        return o.v if isinstance(o, Item) else o

    def __lt__(self, o):
        o = self._o(o)
        return self.v < o

    def __le__(self, o):
        o = self._o(o)
        return self.v <= o

    def __gt__(self, o):
        o = self._o(o)
        return self.v > o

    def __ge__(self, o):
        o = self._o(o)
        return self.v >= o

    def __eq__(self, o):
        o = self._o(o)
        return self.v == o

    def __ne__(self, o):
        o = self._o(o)
        return self.v != o

    def __hash__(self):
        return hash(self.v)

    def __repr__(self):
        return repr(self.v)


def _tick():
    _S['ticks'] += 1


class _Tick(_ast.NodeTransformer):
    def _bump(self):
        return _ast.Expr(_ast.Call(_ast.Name('__cost_tick__', _ast.Load()), [], []))

    def _body(self, node):
        self.generic_visit(node)
        node.body.insert(0, self._bump())
        return node

    visit_For = visit_While = visit_FunctionDef = _body

    def _comp(self, node):
        self.generic_visit(node)
        gen = node.generators[-1]
        gen.ifs.insert(0, _ast.BoolOp(_ast.Or(), [_ast.Compare(_ast.Call(_ast.Name('__cost_tick__', _ast.Load()), [], []), [_ast.Is()], [_ast.Constant(True)]), _ast.Constant(True)]))
        return node

    visit_SetComp = visit_DictComp = visit_GeneratorExp = _comp

    def _list(self, node):
        return _ast.Call(_ast.Name('__cost_list__', _ast.Load()), [node], [])

    def visit_ListComp(self, node):
        return self._list(self._comp(node))

    def visit_List(self, node):
        self.generic_visit(node)
        return self._list(node) if isinstance(node.ctx, _ast.Load) else node


def _nlogn(n):
    return int(n * _math.log2(n)) if n > 1 else n


def _sorted(it, *a, **kw):
    r = _b.sorted(it, *a, **kw)
    _S['ops'] += _nlogn(len(r))
    return r


class CList(list):
    def __contains__(self, x):
        try:
            i = list.index(self, x)
        except ValueError:
            _S['ops'] += len(self)
            return False
        _S['ops'] += i + 1
        return True

    def index(self, x, *a):
        try:
            i = list.index(self, x, *a)
        except ValueError:
            _S['ops'] += len(self)
            raise
        _S['ops'] += i + 1
        return i

    def count(self, x):
        _S['ops'] += len(self)
        return list.count(self, x)

    def remove(self, x):
        _S['ops'] += len(self)
        list.remove(self, x)

    def insert(self, i, x):
        _S['ops'] += max(0, len(self) - i)
        list.insert(self, i, x)

    def pop(self, i=-1):
        if self:
            _S['ops'] += len(self) - (i % len(self))
        return list.pop(self, i)

    def copy(self):
        _S['ops'] += len(self)
        return list.copy(self)

    def sort(self, *a, **kw):
        _S['ops'] += _nlogn(len(self))
        list.sort(self, *a, **kw)

    def __getitem__(self, k):
        r = list.__getitem__(self, k)
        if isinstance(k, slice):
            _S['ops'] += len(r)
            return CList(r)
        return r

    def __add__(self, o):
        r = CList(list.__add__(self, o))
        _S['ops'] += len(r)
        return r

    def __radd__(self, o):
        r = CList(list(o) + list(self))
        _S['ops'] += len(r)
        return r

    def __mul__(self, k):
        r = CList(list.__mul__(self, k))
        _S['ops'] += len(r)
        return r


def _load(src, count=False):
    tree = _ast.parse(src, 'main.py')
    if count:
        tree = _ast.fix_missing_locations(_Tick().visit(tree))
    ns = {'__name__': '__main__', '__builtins__': _b, '__cost_tick__': _tick}
    if count:
        ns['sorted'] = _sorted
        ns['list'] = CList
        ns['__cost_list__'] = CList
    exec(compile(tree, 'main.py', 'exec'), ns)
    return ns


def _err(e):
    return type(e).__name__ + ': ' + str(e)


def _fn(ns, name):
    f = ns.get(name)
    return f if callable(f) else None


def __cost_probes(src, fn, seed, count, maxn, mode='find'):
    try:
        ns = _load(src)
    except BaseException as e:
        return ['error', 0, _err(e)]
    f = _fn(ns, fn)
    if f is None:
        return ['nofn', 0, fn]
    r = _random.Random(seed)
    edges = [(0, None), (1, True), (1, 'low'), (1, 'high'), (2, True), (2, 'mid'), (7, True), (8, 'high'), (15, True), (16, 'low')]
    worst = 0
    for i in range(count):
        n, kind = edges[i] if i < len(edges) else (r.randint(0, maxn), None)
        vals = sorted(r.sample(range(1, 4 * n + 20), n))
        if kind is None:
            kind = True if (n and r.random() < 0.5) else r.choice(['low', 'high', 'mid'])
        if kind is True and n:
            target = r.choice(vals)
        else:
            have = set(vals)
            gaps = [v for v in range(0, 4 * n + 22) if v not in have]
            if kind == 'low' or not vals:
                target = gaps[0]
            elif kind == 'high':
                target = gaps[-1]
            else:
                inner = [g for g in gaps if vals[0] < g < vals[-1]]
                target = r.choice(inner) if inner else gaps[-1]
        if mode == 'lower':
            want = sum(1 for v in vals if v < target)
        else:
            want = vals.index(target) if target in vals else -1
        limit = _math.ceil(_math.log2(n + 1))
        shelf = [Item(v) for v in vals]
        _reset()
        args = fn + '(' + repr(vals) + ', ' + repr(target) + ')'
        try:
            got = f(shelf, target)
        except BaseException as e:
            return ['fail', i, args, 'error', _err(e), want, 0, limit]
        looks = _S['probes']
        worst = max(worst, looks)
        if type(got) is not int or got != want:
            return ['fail', i, args, 'wrong', repr(got), want, looks, limit]
        if looks > limit:
            return ['fail', i, args, 'looks', repr(got), want, looks, limit]
    return ['ok', count, worst]


def _call_sort(f, lst):
    res = f(lst)
    return res if isinstance(res, list) else lst


def _same_items(out, items):
    return isinstance(out, list) and len(out) == len(items) and all(isinstance(x, Item) for x in out) and _b.sorted(map(id, out)) == _b.sorted(map(id, items))


def __cost_sorts(src, fn, seed, count, maxn, stable):
    try:
        ns = _load(src)
    except BaseException as e:
        return ['error', 0, _err(e)]
    f = _fn(ns, fn)
    if f is None:
        return ['nofn', 0, fn]
    r = _random.Random(seed)
    edges = [[], [5], [2, 1], [3, 3, 3], [1, 2, 3, 4], [4, 3, 2, 1], [2, 1, 2, 1, 2]]
    for i in range(count):
        if i < len(edges):
            vals = list(edges[i])
        else:
            n = r.randint(0, maxn)
            hi = r.choice([3, n + 1, 10 * n + 10])
            vals = [r.randint(0, hi) for _ in range(n)]
        items = [Item(v, k) for k, v in enumerate(vals)]
        lst = list(items)
        _reset()
        try:
            out = _call_sort(f, lst)
        except BaseException as e:
            return ['fail', i, repr(vals), 'error', _err(e)]
        if not _same_items(out, items) or [x.v for x in out] != _b.sorted(vals):
            shown = [x.v if isinstance(x, Item) else x for x in out] if isinstance(out, list) else out
            return ['fail', i, repr(vals), 'wrong', repr(shown)]
        if stable:
            for a, b in zip(out, out[1:]):
                if a.v == b.v and a.tag > b.tag:
                    return ['fail', i, repr(vals), 'unstable', repr([(x.v, x.tag) for x in out])]
    return ['ok', count]


def __cost_compares(src, fn, seed, n, order, cap):
    try:
        ns = _load(src)
    except BaseException as e:
        return ['error', 0, _err(e)]
    f = _fn(ns, fn)
    if f is None:
        return ['nofn', 0, fn]
    vals = list(range(1, n + 1))
    if order == 'random':
        _random.Random(seed).shuffle(vals)
    elif order == 'reversed':
        vals.reverse()
    elif order == 'nearly':
        r = _random.Random(seed)
        for _ in range(max(1, n // 50)):
            i = r.randrange(n - 1)
            vals[i], vals[i + 1] = vals[i + 1], vals[i]
    items = [Item(v, k) for k, v in enumerate(vals)]
    _reset(cap)
    try:
        out = _call_sort(f, list(items))
    except _Over:
        return ['over', cap + 1]
    except BaseException as e:
        return ['error', _S['cmp'], _err(e)]
    if not _same_items(out, items) or [x.v for x in out] != list(range(1, n + 1)):
        return ['wrong', _S['cmp']]
    return ['ok', _S['cmp']]


def _wrap(a):
    return CList(a) if isinstance(a, list) else a


def __cost_doubling(src, fn, gen_src, seed, sizes):
    try:
        ns = _load(src, True)
    except BaseException as e:
        return ['error', [], _err(e)]
    f = _fn(ns, fn)
    if f is None:
        return ['nofn', [], fn]
    g = {}
    exec(gen_src, g)
    ops = []
    for n in sizes:
        args = [_wrap(a) for a in g['gen'](_random.Random(seed + n), n)]
        _reset()
        try:
            f(*args)
        except BaseException as e:
            return ['error', ops, _err(e)]
        ops.append(_S['ticks'] + _S['ops'])
    return ['ok', ops]


def __cost_declared(src, fns, sizes):
    try:
        ns = _load(src, True)
    except BaseException as e:
        return ['error', {}, {}, _err(e)]
    ans = ns.get('answer')
    if not isinstance(ans, dict):
        return ['noanswer', {}, {}, '']
    steps = {}
    for name in fns:
        f = _fn(ns, name)
        if f is None:
            return ['nofn', {}, {}, name]
        row = []
        for n in sizes[name]:
            _reset()
            try:
                f(n)
            except BaseException as e:
                return ['error', {}, {}, name + ': ' + _err(e)]
            row.append(_S['ticks'] + _S['ops'])
        steps[name] = row
    return ['ok', {str(k): str(v) for k, v in ans.items()}, steps, '']
`;

export interface ProbesTest extends LayerTest {
  kind: 'layer:csintro.cost.probes';
  fn: string;
  count: number;
  maxn: number;
  /** find: the index of the code or -1 (default); lower: how many elements are less than the value. */
  mode?: 'find' | 'lower';
}

export interface SortsTest extends LayerTest {
  kind: 'layer:csintro.cost.sorts';
  fn: string;
  count: number;
  maxn: number;
  stable?: boolean;
}

export interface ComparesTest extends LayerTest {
  kind: 'layer:csintro.cost.compares';
  fn: string;
  n: number;
  order: 'random' | 'sorted' | 'reversed' | 'nearly';
  /** The most comparisons that still pass. */
  max: number;
}

export interface DoublingTest extends LayerTest {
  kind: 'layer:csintro.cost.doubling';
  fn: string;
  /** Python `gen(rng, n)` returning the argument list for size n. */
  gen: string;
  sizes: number[];
  maxRatio: number;
}

export interface DeclaredTest extends LayerTest {
  kind: 'layer:csintro.cost.declared';
  /** Function name → the right growth rate (a key of GROWTH_NAMES). */
  key: Record<string, string>;
  /** Function name → the sizes n it is called with. */
  sizes: Record<string, number[]>;
}

/** Growth rates the learner may write in `answer`, by canonical name. */
export const GROWTH_NAMES: Record<string, string[]> = {
  '1': ['1', 'o(1)', 'const', 'constant'],
  'log n': ['log n', 'logn', 'log(n)', 'log2 n', 'log₂ n', 'log2(n)', 'o(log n)'],
  n: ['n', 'o(n)'],
  'n log n': ['n log n', 'nlogn', 'n*log n', 'n log(n)', 'o(n log n)'],
  'n^2': ['n^2', 'n²', 'n**2', 'n*n', 'o(n^2)', 'o(n²)'],
  '2^n': ['2^n', '2ⁿ', '2**n', 'o(2^n)'],
};

/** The canonical growth name of what the learner wrote, or null. */
export function growthName(s: string): string | null {
  const x = s.trim().toLowerCase().replace(/\s+/g, ' ');
  const tight = x.replace(/ /g, '');
  for (const [k, forms] of Object.entries(GROWTH_NAMES)) if (forms.includes(x) || forms.some((f) => f.replace(/ /g, '') === tight)) return k;
  return null;
}

const ru = (x: number, d = 2) => x.toFixed(d).replace('.', ',');

async function callJs<T>(api: LayerApi, fn: string, args: Plain[]): Promise<{ ok: true; v: T } | { ok: false; error: CaseReport['error'] }> {
  const h = await api.define({ lang: 'python', src: COST_HELPER });
  const r = await api.call(h, fn, args.map((a) => fromPlain(a)));
  if (!r.ok) return { ok: false, error: r.error };
  return { ok: true, v: toJS(r.value as Val) as T };
}

const out = (t: LayerTest, title: Bi, cases: CaseReport[], total: number, extra: Partial<TestReport> = {}): TestReport => {
  const passed = cases.filter((c) => c.pass).length;
  return { id: t.id, kind: t.kind, title, pass: cases.length > 0 && passed === cases.length && cases.length === total, total, passed, cases, ms: 0, ...extra };
};

const noFn = (fn: string): Bi => bi(`В программе нет функции \`${fn}\`. Проверка вызывает функцию с этим именем: верните её определение \`def ${fn}(...)\`.`, `The program has no function \`${fn}\`. The check calls a function with this name: put back its definition \`def ${fn}(...)\`.`);
const crashed = (err: unknown): Bi =>
  /TimeLimit/.test(String(err))
    ? bi('Программа не уложилась в отведённое время: на больших входах она делает слишком много работы.', 'The program ran out of its time limit: on large inputs it does too much work.')
    : bi(`Программа завершилась ошибкой: ${err}.`, `The program ended with an error: ${err}.`);
const plural = (n: number, one: string, few: string, many: string) => {
  const d = n % 10, dd = n % 100;
  return d === 1 && dd !== 11 ? one : d >= 2 && d <= 4 && (dd < 12 || dd > 14) ? few : many;
};

async function probes(test: LayerTest, api: LayerApi): Promise<TestReport> {
  const t = test as ProbesTest;
  const title = bi('Поиск в случайных упорядоченных списках и число просмотренных элементов', 'Search in random sorted lists and the number of elements looked at');
  const r = await callJs<[string, number, ...unknown[]]>(api, '__cost_probes', [api.src, t.fn, testSeed(api.seed, t.id), t.count, t.maxn, t.mode ?? 'find']);
  if (!r.ok) return out(t, title, [{ pass: false, ...(r.error ? { error: r.error } : {}) }], 1);
  const [status, done, ...rest] = r.v;
  if (status === 'ok') return out(t, title, [{ pass: true, say: bi(`Функция дала верный ответ на всех ${done} случайных списках, а наибольшее число элементов, просмотренных за один поиск, равно ${rest[0]}.`, `The function gave the right answer on all ${done} random lists, and the most elements it looked at in one search was ${rest[0]}.`) }], 1);
  if (status === 'nofn') return out(t, title, [{ pass: false, say: noFn(t.fn) }], 1);
  if (status === 'error') return out(t, title, [{ pass: false, say: crashed(rest[0]) }], 1);
  const [args, why, got, want, looks, limit] = rest as [string, string, string, number, number, number];
  const say =
    why === 'error'
      ? bi(`Вызов ${args} завершился ошибкой: ${got}.`, `The call ${args} ended with an error: ${got}.`)
      : why === 'wrong'
        ? bi(`Вызов ${args} вернул ${got}, а нужно было вернуть ${want}. Проверьте границы lo и hi и случай, когда искомого значения в списке нет.`, `The call ${args} returned ${got}, but ${want} is needed. Check the bounds lo and hi and the case when the value is not in the list.`)
        : bi(`Вызов ${args} вернул верный ответ, но заглянул в ${looks} ${plural(looks, 'элемент', 'элемента', 'элементов')} списка, а двоичному поиску хватает ${limit}: в списке из n элементов это ⌈log₂(n + 1)⌉. Похоже, функция просматривает элементы по очереди или не отбрасывает половину.`, `The call ${args} returned the right answer but looked at ${looks} elements of the list, while binary search needs at most ${limit}: in a list of n elements that is ⌈log₂(n + 1)⌉. It seems the function looks at the elements one by one or does not throw away half.`);
  return out(t, title, [{ pass: false, ...(api.exam ? {} : { args }), say }], 1);
}

async function sorts(test: LayerTest, api: LayerApi): Promise<TestReport> {
  const t = test as SortsTest;
  const title = t.stable ? bi('Сортировка случайных списков и устойчивость', 'Sorting random lists and stability') : bi('Сортировка случайных списков', 'Sorting random lists');
  const r = await callJs<[string, number, ...unknown[]]>(api, '__cost_sorts', [api.src, t.fn, testSeed(api.seed, t.id), t.count, t.maxn, !!t.stable]);
  if (!r.ok) return out(t, title, [{ pass: false, ...(r.error ? { error: r.error } : {}) }], 1);
  const [status, done, ...rest] = r.v;
  if (status === 'ok') return out(t, title, [{ pass: true, say: bi(`Все ${done} списков отсортированы верно${t.stable ? ', и равные элементы сохранили исходный порядок' : ''}.`, `All ${done} lists are sorted correctly${t.stable ? ', and equal elements kept their original order' : ''}.`) }], 1);
  if (status === 'nofn') return out(t, title, [{ pass: false, say: noFn(t.fn) }], 1);
  if (status === 'error') return out(t, title, [{ pass: false, say: crashed(rest[0]) }], 1);
  const [args, why, got] = rest as [string, string, string];
  const say =
    why === 'error'
      ? bi(`На списке ${args} функция завершилась ошибкой: ${got}.`, `On the list ${args} the function ended with an error: ${got}.`)
      : why === 'wrong'
        ? bi(`На списке ${args} получилось ${got}, а это не тот же список в порядке возрастания.`, `On the list ${args} the result was ${got}, which is not the same list in ascending order.`)
        : bi(`На списке ${args} равные значения поменялись местами: если записать результат парами «значение, исходное место», получится ${got}. Устойчивая сортировка при равенстве берёт сначала элемент, который стоял левее.`, `On the list ${args} equal values swapped places: as pairs “value, original place” the result was ${got}. A stable sort takes the element that stood further left first when two are equal.`);
  return out(t, title, [{ pass: false, ...(api.exam ? {} : { args }), say }], 1);
}

const ORDER: Record<ComparesTest['order'], Bi> = {
  random: bi('в случайном порядке', 'in random order'),
  sorted: bi('уже упорядоченных', 'already sorted'),
  reversed: bi('в обратном порядке', 'in reverse order'),
  nearly: bi('почти по порядку (переставлено лишь несколько соседних пар)', 'in nearly sorted order (only a few neighbouring pairs swapped)'),
};

async function compares(test: LayerTest, api: LayerApi): Promise<TestReport> {
  const t = test as ComparesTest;
  const title = bi(`Число сравнений на ${t.n} элементах`, `The number of comparisons on ${t.n} elements`);
  const r = await callJs<[string, number, string?]>(api, '__cost_compares', [api.src, t.fn, testSeed(api.seed, t.id), t.n, t.order, t.max]);
  if (!r.ok) return out(t, title, [{ pass: false, ...(r.error ? { error: r.error } : {}) }], 1);
  const [status, cmp, err] = r.v;
  const ruWhere = t.order === 'sorted' ? `${t.n} уже упорядоченных элементах` : `${t.n} элементах ${ORDER[t.order].ru}`;
  const enWhere = `${t.n} elements ${ORDER[t.order].en}`;
  const say: Bi =
    status === 'ok'
      ? bi(`На ${ruWhere} сортировка уложилась в предел: число сравнений равно ${cmp}, а допустимо не больше ${t.max}.`, `On ${enWhere} the sort made ${cmp} comparisons with a limit of ${t.max}.`)
      : status === 'over'
        ? bi(`На ${ruWhere} число сравнений превысило предел ${t.max}, и проверка остановила сортировку.`, `On ${enWhere} the sort made more than ${t.max} comparisons, and the check stopped it.`)
        : status === 'nofn'
          ? noFn(t.fn)
          : status === 'wrong'
            ? bi(`На ${ruWhere} сортировка вернула список не в порядке возрастания (сравнений: ${cmp}).`, `On ${enWhere} the sort returned a list that is not in ascending order (comparisons: ${cmp}).`)
            : bi(`На ${ruWhere} программа завершилась ошибкой: ${err}.`, `On ${enWhere} the program ended with an error: ${err}.`);
  return { ...out(t, title, [{ pass: status === 'ok', say }], 1), extra: { comparisons: status === 'over' ? t.max + 1 : cmp } };
}

async function doubling(test: LayerTest, api: LayerApi): Promise<TestReport> {
  const t = test as DoublingTest;
  const title = bi('Рост числа операций при удвоении входа', 'Growth of the operation count as the input doubles');
  const r = await callJs<[string, number[], string?]>(api, '__cost_doubling', [api.src, t.fn, t.gen, testSeed(api.seed, t.id), t.sizes]);
  if (!r.ok) return out(t, title, [{ pass: false, ...(r.error ? { error: r.error } : {}) }], 1);
  const [status, ops, err] = r.v;
  if (status === 'nofn') return out(t, title, [{ pass: false, say: noFn(t.fn) }], 1);
  if (status === 'error') return out(t, title, [{ pass: false, say: crashed(err) }], 1);
  const cases: CaseReport[] = [];
  for (let i = 1; i < ops.length; i++) {
    const ratio = ops[i] / Math.max(1, ops[i - 1]);
    cases.push({ pass: ratio <= t.maxRatio, args: `n = ${t.sizes[i - 1]} → ${t.sizes[i]}`, say: bi(`Операций: ${ops[i - 1]} → ${ops[i]}, рост в ${ru(ratio)} раза (допустимо не больше ${ru(t.maxRatio, 1)}).`, `Operations: ${ops[i - 1]} → ${ops[i]}, a growth of ${ratio.toFixed(2)} times (at most ${t.maxRatio.toFixed(1)} is allowed).`) });
  }
  const worst = Math.max(1, ...cases.map((_, i) => ops[i + 1] / Math.max(1, ops[i])));
  return out(t, title, cases, t.sizes.length - 1, { growth: { sizes: t.sizes, ops, exponent: Math.round(Math.log2(worst) * 100) / 100, limit: Math.round(Math.log2(t.maxRatio) * 100) / 100, max: 'n' } });
}

const GROWTH_BI: Record<string, Bi> = {
  '1': bi('постоянное число шагов', 'a constant number of steps'),
  'log n': bi('log n', 'log n'),
  n: bi('n', 'n'),
  'n log n': bi('n log n', 'n log n'),
  'n^2': bi('n²', 'n²'),
  '2^n': bi('2ⁿ', '2ⁿ'),
};

async function declared(test: LayerTest, api: LayerApi): Promise<TestReport> {
  const t = test as DeclaredTest;
  const title = bi('Порядок роста трёх функций и замер', 'The growth rate of three functions and the measurement');
  const names = Object.keys(t.key);
  const r = await callJs<[string, Record<string, string>, Record<string, number[]>, string]>(api, '__cost_declared', [api.src, names, t.sizes]);
  if (!r.ok) return out(t, title, [{ pass: false, ...(r.error ? { error: r.error } : {}) }], names.length);
  const [status, ans, steps, err] = r.v;
  if (status === 'noanswer') return out(t, title, [{ pass: false, say: bi('В программе нет словаря `answer`: запишите в нём для каждой функции её порядок роста, например `answer = {"f": "n", ...}`.', 'The program has no dictionary `answer`: write in it the growth rate of each function, for example `answer = {"f": "n", ...}`.') }], names.length);
  if (status === 'nofn') return out(t, title, [{ pass: false, say: noFn(err) }], names.length);
  if (status === 'error') return out(t, title, [{ pass: false, say: crashed(err) }], names.length);
  const cases: CaseReport[] = names.map((name) => {
    const said = ans[name];
    const got = said === undefined ? null : growthName(said);
    const ms = t.sizes[name].map((n, i) => `${n} → ${steps[name][i]}`).join(', ');
    const pass = got === t.key[name];
    const say =
      said === undefined
        ? bi(`Для \`${name}\` в словаре нет ответа. Замер в виде «n → шаги» показывает: ${ms}.`, `The dictionary has no answer for \`${name}\`. Measurement, “n → steps”: ${ms}.`)
        : got === null
          ? bi(`Для \`${name}\` записано «${said}», а проверка понимает 1, log n, n, n log n, n^2 и 2^n. Замер показывает: ${ms}.`, `For \`${name}\` you wrote “${said}”, but the check understands 1, log n, n, n log n, n^2 and 2^n. Measurement: ${ms}.`)
          : pass
            ? bi(`Для \`${name}\` вы указали порядок роста «${GROWTH_BI[got].ru}», и замер это подтверждает: ${ms}.`, `For \`${name}\` you named the growth rate “${GROWTH_BI[got].en}”, and the measurement confirms it: ${ms}.`)
            : bi(`Для \`${name}\` вы указали порядок роста «${GROWTH_BI[got].ru}», но замер этого не подтверждает: ${ms}. Посмотрите, во сколько раз растёт число шагов, когда n удваивается.`, `For \`${name}\` you named the growth rate “${GROWTH_BI[got].en}”, but the measurement does not confirm it: ${ms}. See how many times the step count grows when n doubles.`);
    return { pass, args: name, say };
  });
  return out(t, title, cases, names.length);
}

registerLayer({
  id: 'csintro.cost',
  langs: ['python'],
  checks: {
    'layer:csintro.cost.probes': probes,
    'layer:csintro.cost.sorts': sorts,
    'layer:csintro.cost.compares': compares,
    'layer:csintro.cost.doubling': doubling,
    'layer:csintro.cost.declared': declared,
  },
});
