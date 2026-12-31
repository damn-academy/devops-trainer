// The «моя сортировка» lane of the sorting races (plan, module 10, the model
// «Гонки сортировок», and §10.1 «журналы для живых моделей»): a layer of the
// code runner that runs the learner's sort on an instrumented list and
// hands its log to the race on the page.
//
// The layer gives the program a module `csintro_race`. The race panel
// (models/race-panel.ts) appends two lines to the learner's code:
//
//   import csintro_race
//   csintro_race.race(insertion_sort, [5, 2, 8, …])
//
// `race` wraps every value in an element that logs each comparison with the
// two elements' ids, puts them into a list that logs every write with its
// position (a swap is two writes, an insert or a pop rewrites the shifted
// places), calls the function and, when the function returns a new list
// instead of sorting in place, writes the result into the places as a last
// pass. The log keeps the first 200 000 events (plan §10.1); the counters
// count everything. Values written into the list that are not elements of
// the race (a number the learner computed) are logged with id -1.
//
// The log leaves the worker in files of the run's working directory, at
// most 190 000 characters each (the runner returns files up to 200 000
// characters): every event is seven characters, `c` or `w` and two numbers
// in base 36 of three digits each. `collect` turns the files into numbers
// and removes them from the run's files.

import { registerLayer } from '../../../engine/code/extensions';
import type { RunResult } from '../../../engine/code/types';

export const RACE_CAP = 200_000;
const CHUNK = 190_000;

export const RACE_PY = String.raw`
import json as _json

CAP = ${RACE_CAP}
CHUNK = ${CHUNK}
_D = '0123456789abcdefghijklmnopqrstuvwxyz'
_S = {'ev': [], 'n': 0, 'cmp': 0, 'mov': 0}


def _b36(x):
    if x < 0 or x >= 46656:
        return 'zzz'
    return _D[x // 1296] + _D[x // 36 % 36] + _D[x % 36]


def _log(kind, a, b):
    if kind == 'c':
        _S['cmp'] += 1
    else:
        _S['mov'] += 1
    if _S['n'] < CAP:
        _S['ev'].append(kind + _b36(a) + _b36(b))
        _S['n'] += 1


class _V:
    __slots__ = ('v', 'u')

    def __init__(self, v, u):
        self.v = v
        self.u = u

    def _o(self, o):
        _log('c', self.u, o.u if isinstance(o, _V) else -1)
        return o.v if isinstance(o, _V) else o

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

    def __index__(self):
        return self.v


def _uid(x):
    return x.u if isinstance(x, _V) else -1


class _L(list):
    def _diff(self, before):
        for i, x in enumerate(list.__iter__(self)):
            if i >= len(before) or before[i] is not x:
                _log('w', i, _uid(x))

    def __setitem__(self, k, x):
        if isinstance(k, slice):
            before = list(self)
            list.__setitem__(self, k, x)
            self._diff(before)
            return
        i = k if k >= 0 else len(self) + k
        list.__setitem__(self, k, x)
        _log('w', i, _uid(x))

    def __delitem__(self, k):
        before = list(self)
        list.__delitem__(self, k)
        self._diff(before)


def _mutator(name):
    base = getattr(list, name)

    def m(self, *a, **kw):
        before = list(self)
        r = base(self, *a, **kw)
        self._diff(before)
        return r
    m.__name__ = name
    return m


for _name in ('insert', 'pop', 'remove', 'append', 'extend', 'reverse', 'sort', 'clear'):
    setattr(_L, _name, _mutator(_name))


def race(fn, values):
    _S.update(ev=[], n=0, cmp=0, mov=0)
    items = [_V(v, i) for i, v in enumerate(values)]
    lst = _L(items)
    res = fn(lst)
    fresh = isinstance(res, list) and res is not lst
    out = list(res) if fresh else list(lst)
    if fresh:
        for i, x in enumerate(out):
            _log('w', i, _uid(x))
    final = [x.v if isinstance(x, _V) else x for x in out]
    ok = final == sorted(values)
    text = ''.join(_S['ev'])
    for k in range(0, max(1, len(text)), CHUNK):
        with open('__race_%03d.txt' % (k // CHUNK), 'w') as f:
            f.write(text[k:k + CHUNK])
    with open('__race.json', 'w') as f:
        f.write(_json.dumps({'n': len(values), 'cmp': _S['cmp'], 'mov': _S['mov'], 'logged': _S['n'], 'cut': _S['n'] >= CAP and _S['cmp'] + _S['mov'] > CAP, 'fresh': fresh, 'ok': ok, 'len': len(out)}))
`;

export interface RaceSummary {
  n: number;
  cmp: number;
  mov: number;
  logged: number;
  cut: boolean;
  fresh: boolean;
  ok: boolean;
  len: number;
}

/** The learner's log as numbers: [kind, a, b] per event, kind 0 = comparison of ids a and b, 1 = write of id b at position a; -1 stands for "not an element". */
export interface RaceLog {
  summary: RaceSummary;
  events: number[];
}

const DIG = '0123456789abcdefghijklmnopqrstuvwxyz';
const num3 = (s: string, i: number): number => (s.startsWith('zzz', i) ? -1 : DIG.indexOf(s[i]) * 1296 + DIG.indexOf(s[i + 1]) * 36 + DIG.indexOf(s[i + 2]));

/** Parses the event text of the files (also used by the tests). */
export function parseRaceText(text: string): number[] {
  const ev: number[] = [];
  for (let i = 0; i + 7 <= text.length; i += 7) ev.push(text[i] === 'c' ? 0 : 1, num3(text, i + 1), num3(text, i + 4));
  return ev;
}

/** Takes the race files out of a run result and returns the log, or null when the run wrote none. */
export function takeRaceLog(r: RunResult): RaceLog | null {
  const files = r.files ?? {};
  const head = files['__race.json'];
  const names = Object.keys(files).filter((n) => /^__race_\d{3}\.txt$/.test(n)).sort();
  const text = names.map((n) => files[n]).join('');
  for (const n of [...names, '__race.json']) delete files[n];
  if (!head) return null;
  return { summary: JSON.parse(head) as RaceSummary, events: parseRaceText(text) };
}

registerLayer({
  id: 'csintro.race',
  langs: ['python'],
  python: { csintro_race: RACE_PY },
  collect: (_a, r) => takeRaceLog(r),
});
