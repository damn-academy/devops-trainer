// The csintro courier layer of the code runner (engine/code/extensions.ts):
// the check of lab 13.L goal 2, a heuristic route through 200 addresses that
// is at most 1.25 times the reference length and takes at most 2 seconds.
// The runner's own tests compare answers with a reference function, which a
// heuristic cannot match, and they do not time a call.
//
//   layer:csintro.tour.route  the learner defines `route(points)`, which
//     gets a list of [x, y] pairs and returns the order of visits as a list
//     of indices, every address exactly once; the route returns to its start.
//     For each instance the check builds the points with random.Random(seed)
//     (randint(0, 999) for x and then y, as foundations/intro/build/
//     log-w3-a.md records), times the call with time.perf_counter and
//     compares the length of the closed route with the stored reference.
//
// The references are the best lengths found by nearest neighbour from every
// fifth start followed by 2-opt and Or-opt to a local optimum (the script and
// its output are in the log); they are close to the optimum but are not
// proved optimal, which the limit of 1.25 leaves room for.

import { bi, type Bi } from '../../../core/i18n';
import { registerLayer, type LayerApi } from '../../../engine/code/extensions';
import type { CaseReport, LayerTest, Plain, TestReport, Val } from '../../../engine/code/types';
import { fromPlain, toJS } from '../../../engine/code/values';

export const TOUR_HELPER = String.raw`
import random as _random, builtins as _b, math as _math, time as _time


def _points(seed, n):
    r = _random.Random(seed)
    return [[r.randint(0, 999), r.randint(0, 999)] for _ in range(n)]


def _err(e):
    return type(e).__name__ + ': ' + str(e)


def __tour_route(src, seeds, n):
    ns = {'__name__': '__main__', '__builtins__': _b}
    try:
        exec(compile(src, 'main.py', 'exec'), ns)
    except BaseException as e:
        return ['error', _err(e)]
    fn = ns.get('route')
    if not callable(fn):
        return ['nofn']
    out = []
    for seed in seeds:
        pts = _points(seed, n)
        t0 = _time.perf_counter()
        try:
            got = fn([list(p) for p in pts])
        except BaseException as e:
            return ['fail', seed, 'error', _err(e)]
        sec = _time.perf_counter() - t0
        try:
            order = [int(i) for i in got]
        except BaseException:
            return ['fail', seed, 'type', repr(got)[:80]]
        if sorted(order) != list(range(n)):
            return ['fail', seed, 'perm', len(order), len(set(order))]
        length = sum(_math.dist(pts[order[i]], pts[order[(i + 1) % n]]) for i in range(n))
        out.append([seed, length, sec])
    return ['ok', out]
`;

export interface RouteTest extends LayerTest {
  kind: 'layer:csintro.tour.route';
  /** Seeds of the instances and their reference lengths. */
  instances: { seed: number; ref: number }[];
  n: number;
  ratio: number;
  seconds: number;
}

const report = (t: LayerTest, title: Bi, cases: CaseReport[]): TestReport => {
  const passed = cases.filter((c) => c.pass).length;
  return { id: t.id, kind: t.kind, title, pass: cases.length > 0 && passed === cases.length, total: cases.length, passed, cases, ms: 0 };
};

const fix = (x: number, d: number, lang: 'ru' | 'en') => (lang === 'ru' ? x.toFixed(d).replace('.', ',') : x.toFixed(d));

async function route(test: LayerTest, api: LayerApi): Promise<TestReport> {
  const t = test as RouteTest;
  const title = bi(`Маршрут через ${t.n} адресов: длина и время`, `A route through ${t.n} addresses: length and time`);
  const h = await api.define({ lang: 'python', src: TOUR_HELPER });
  const r = await api.call(h, '__tour_route', ([api.src, t.instances.map((i) => i.seed), t.n] as Plain[]).map((a) => fromPlain(a)));
  if (!r.ok) return report(t, title, [{ pass: false, ...(r.error ? { error: r.error } : {}) }]);
  const [status, ...rest] = toJS(r.value as Val) as [string, ...unknown[]];
  if (status === 'error') return report(t, title, [{ pass: false, say: bi(`Программа завершилась ошибкой: ${rest[0]}.`, `The program ended with an error: ${rest[0]}.`) }]);
  if (status === 'nofn') return report(t, title, [{ pass: false, say: bi('В программе нет функции `route`: проверка вызывает именно её.', 'The program has no function `route`: the check calls exactly that one.') }]);
  if (status === 'fail') {
    const [, why, a, b] = rest as [number, string, unknown, unknown];
    const say =
      why === 'error' ? bi(`Функция \`route\` завершилась ошибкой: ${a}.`, `The function \`route\` ended with an error: ${a}.`)
      : why === 'type' ? bi(`Функция \`route\` должна вернуть список номеров адресов, а вернула ${a}.`, `The function \`route\` has to return a list of address numbers, but it returned ${a}.`)
      : bi(`Маршрут должен посетить каждый из ${t.n} адресов ровно один раз, а в нём ${a} номеров, из них разных ${b}.`, `The route has to visit each of the ${t.n} addresses exactly once, but it has ${a} numbers, ${b} of them different.`);
    return report(t, title, [{ pass: false, say }]);
  }
  const runs = rest[0] as [number, number, number][];
  const cases: CaseReport[] = runs.map(([seed, len, sec], k) => {
    const ref = t.instances.find((i) => i.seed === seed)!.ref;
    const q = len / ref;
    const short = q <= t.ratio;
    const fast = sec <= t.seconds;
    const head = (lang: 'ru' | 'en') => lang === 'ru'
      ? `Набор ${k + 1}: длина маршрута ${fix(len, 0, 'ru')}, эталон ${fix(ref, 0, 'ru')}, отношение ${fix(q, 3, 'ru')} при пределе ${fix(t.ratio, 2, 'ru')}; время ${fix(sec, 2, 'ru')} с при пределе ${t.seconds} с.`
      : `Set ${k + 1}: route length ${fix(len, 0, 'en')}, reference ${fix(ref, 0, 'en')}, ratio ${fix(q, 3, 'en')} with a limit of ${fix(t.ratio, 2, 'en')}; time ${fix(sec, 2, 'en')} s with a limit of ${t.seconds} s.`;
    const tail = !short
      ? bi(' Маршрут слишком длинный: попробуйте распутать пересечения.', ' The route is too long: try untangling the crossings.')
      : !fast ? bi(' Программа работает слишком долго.', ' The program takes too long.') : bi('', '');
    return { pass: short && fast, say: bi(head('ru') + tail.ru, head('en') + tail.en) };
  });
  return report(t, title, cases);
}

registerLayer({
  id: 'csintro.tour',
  langs: ['python'],
  checks: { 'layer:csintro.tour.route': route },
});

