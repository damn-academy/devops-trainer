# The checks of the final project of csintro (layer csintro.project,
# m24/project-layer.ts). Each function below is called by one check; it runs
# the learner's program in a namespace of its own, calls the learner's
# functions on inputs built here from fixed seeds, compares the answers with
# reference answers computed here and returns a list of plain values that
# the TypeScript side turns into the report.

import builtins as _b
import heapq as _heapq
import math as _math
import random as _random
import re as _re
import sys as _sys
import time as _time

import library as _library


def _err(e):
    return type(e).__name__ + ': ' + str(e)[:160]


class _NoFn(Exception):
    pass


def _load(src):
    # The program runs under the name __check__, so trial runs under
    # `if __name__ == '__main__':` are skipped; the map file of project 1 is
    # put next to it in case the program reads it at the top level.
    try:
        with open('city.txt', 'x') as f:
            f.write(_city(7, 300)[0])
    except OSError:
        pass
    ns = {'__name__': '__check__', '__builtins__': _b}
    exec(compile(src, 'main.py', 'exec'), ns)
    return ns


def _fn(ns, name):
    f = ns.get(name)
    if not callable(f):
        raise _NoFn(name)
    return f


def _guard(body):
    try:
        return body()
    except _NoFn as e:
        return ['nofn', str(e)]
    except BaseException as e:
        if type(e).__name__ in ('_Limit', 'KeyboardInterrupt'):
            raise
        return ['error', _err(e)]


# ── project 1: the city router ──

def _city_edges(seed, n):
    r = _random.Random(seed)
    side = _math.ceil(_math.sqrt(n))
    edges = {}
    for v in range(n):
        x = v % side
        if x + 1 < side and v + 1 < n and r.random() < 0.85:
            edges[(v, v + 1)] = r.randint(1, 20)
        if v + side < n and r.random() < 0.85:
            edges[(v, v + side)] = r.randint(1, 20)
        if x + 1 < side and v + side + 1 < n and r.random() < 0.15:
            edges[(v, v + side + 1)] = r.randint(2, 28)
    parent = list(range(n))

    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a

    for (a, c) in edges:
        parent[find(a)] = find(c)
    for v in range(1, n):
        if find(v) != find(v - 1):
            edges[(v - 1, v)] = r.randint(1, 20)
            parent[find(v)] = find(v - 1)
    return edges


_CITY = {}


def _city(seed, n):
    key = (seed, n)
    if key not in _CITY:
        edges = _city_edges(seed, n)
        text = '%d %d\n' % (n, len(edges)) + ''.join('%d %d %d\n' % (a, c, w) for (a, c), w in sorted(edges.items()))
        adj = {v: {} for v in range(n)}
        for (a, c), w in edges.items():
            adj[a][c] = w
            adj[c][a] = w
        _CITY[key] = (text, adj, edges)
    return _CITY[key]


def _dijkstra(adj, a, c, closed=None):
    bad = set() if closed is None else {(closed[0], closed[1]), (closed[1], closed[0])}
    dist = {a: 0}
    prev = {}
    pq = [(0, a)]
    while pq:
        d, v = _heapq.heappop(pq)
        if v == c:
            break
        if d > dist[v]:
            continue
        for u, w in adj[v].items():
            if (v, u) in bad:
                continue
            nd = d + w
            if nd < dist.get(u, 1 << 60):
                dist[u] = nd
                prev[u] = v
                _heapq.heappush(pq, (nd, u))
    if c not in dist:
        return None, None
    path = [c]
    while path[-1] != a:
        path.append(prev[path[-1]])
    return dist[c], path[::-1]


def _bfs(adj, a, c):
    seen = {a: 0}
    queue = [a]
    for v in queue:
        if v == c:
            return seen[v]
        for u in adj[v]:
            if u not in seen:
                seen[u] = seen[v] + 1
                queue.append(u)
    return None


def _queries(seed, n, kind, count):
    text, adj, edges = _city(seed, n)
    r = _random.Random('%s-%d-%s' % (seed, n, kind))
    out = []
    while len(out) < count:
        a, c = r.randrange(n), r.randrange(n)
        if a == c:
            continue
        closed = None
        if kind == 'detour':
            _, p = _dijkstra(adj, a, c)
            k = r.randrange(len(p) - 1)
            closed = [p[k], p[k + 1]]
        out.append((a, c, closed))
    return out


def _judge_route(adj, kind, a, c, closed, got):
    """None when the answer is right, otherwise [reason, details]."""
    if kind == 'fewest':
        best = _bfs(adj, a, c)
    else:
        best, _ = _dijkstra(adj, a, c, closed)
    if best is None:
        return None if got is None else ['nopath']
    if got is None:
        return ['none']
    try:
        path = [int(v) for v in got]
    except BaseException:
        return ['type', repr(got)[:60]]
    if not path or path[0] != a or path[-1] != c:
        return ['ends', path[0] if path else None, path[-1] if path else None]
    total = 0
    for u, v in zip(path, path[1:]):
        if v not in adj.get(u, {}):
            return ['noedge', u, v]
        if closed is not None and {u, v} == {closed[0], closed[1]}:
            return ['closed', u, v]
        total += adj[u][v]
    if kind == 'fewest':
        return None if len(path) - 1 == best else ['longer', len(path) - 1, best]
    return None if total == best else ['longer', total, best]


_FN = {'fastest': 'fastest', 'fewest': 'fewest', 'detour': 'detour'}


def __router(src, seed, n, kind, count, start, timed):
    def body():
        ns = _load(src)
        read = _fn(ns, 'read_map')
        f = _fn(ns, _FN[kind])
        text, adj, _ = _city(seed, n)
        out = []
        for a, c, closed in _queries(seed, n, kind, start + count)[start:]:
            g = read(text)
            t0 = _time.perf_counter()
            got = f(g, a, c) if closed is None else f(g, a, c, tuple(closed))
            sec = _time.perf_counter() - t0
            bad = _judge_route(adj, kind, a, c, closed, got)
            out.append([a, c, closed, bad, sec])
            if timed and sec > 2:
                break
        return ['ok', out]
    return _guard(body)


def __city_text(seed, n):
    return _city(seed, n)[0]


# ── project 2: the archiver ──

def _arch_texts():
    r = _random.Random('arch-texts')
    fixed = ['', 'a', 'aaaaaaaaaaaaaaaa', 'ab', 'ba' * 40, '\n', ' ', 'Ж', 'ёёёёё', '🚋', 'a🚋b🚋c', '\t\tx\n',
             'Шла Саша по шоссе и сосала сушку.', 'She sells sea shells by the sea shore.',
             _library.text('ru', 600, 7), _library.text('en', 600, 7), 'x' * 3000, '0123456789' * 20]
    alphabet = 'abcdefghijklmnopqrstuvwxyzабвгдеёжзийклмнопрстуфхцчшщъыьэюя .,!?\n0123456789€😀'
    while len(fixed) < 30:
        k = r.randint(1, 400)
        fixed.append(''.join(r.choice(alphabet[:r.randint(2, len(alphabet))]) for _ in range(k)))
    return fixed


def _is_bytes(x):
    return isinstance(x, (bytes, bytearray))


def __arch_round(src):
    def body():
        ns = _load(src)
        comp, dec = _fn(ns, 'compress'), _fn(ns, 'decompress')
        out = []
        for i, t in enumerate(_arch_texts()):
            try:
                c = comp(t)
                if not _is_bytes(c):
                    out.append([i, len(t), 'type', type(c).__name__])
                    continue
                back = dec(bytes(c))
            except BaseException as e:
                if type(e).__name__ == '_Limit':
                    raise
                out.append([i, len(t), 'error', _err(e)])
                continue
            out.append([i, len(t), None if back == t else 'differs', repr(t[:24])])
        return ['ok', out]
    return _guard(body)


def __arch_ratio(src):
    def body():
        ns = _load(src)
        comp, dec = _fn(ns, 'compress'), _fn(ns, 'decompress')
        out = []
        for lang in ('ru', 'en'):
            t = _library.text(lang, 20000, 41)
            c = comp(t)
            if not _is_bytes(c):
                out.append([lang, 0, 0, 'type'])
                continue
            size = len(t.encode('utf-8'))
            out.append([lang, size, len(c), None if dec(bytes(c)) == t else 'differs'])
        return ['ok', out]
    return _guard(body)


def __arch_damage(src):
    def body():
        ns = _load(src)
        comp, dec = _fn(ns, 'compress'), _fn(ns, 'decompress')
        out = []
        for t in (_library.text('ru', 1500, 9), _library.text('en', 1500, 9), 'abracadabra'):
            c = bytes(comp(t))
            spots = sorted({0, 1, len(c) // 3, len(c) // 2, (2 * len(c)) // 3, len(c) - 2, len(c) - 1} - {-1, -2})
            damaged = [('bit', k, c[:k] + bytes([c[k] ^ (1 << (k % 8))]) + c[k + 1:]) for k in spots if 0 <= k < len(c)]
            damaged.append(('cut', len(c) - 1, c[:-1]))
            for how, k, d in damaged:
                try:
                    back = dec(d)
                except BaseException as e:
                    if type(e).__name__ == '_Limit':
                        raise
                    out.append([how, k, len(c), None])
                    continue
                out.append([how, k, len(c), None if back == t else 'accepted'])
        return ['ok', out]
    return _guard(body)


# ── project 3: the Turing machine interpreter and three machines ──

def _machine(rules, start, blank='_'):
    return {'start': start, 'blank': blank, 'rules': {(s, c): (w, m, n) for s, c, w, m, n in rules}}


def _norm_conf(x, blank):
    state, head, cells = x
    if isinstance(cells, dict):
        items = cells.items()
    else:
        items = enumerate(cells)
    return [str(state), int(head), sorted([int(p), str(s)] for p, s in items if str(s) != blank)]


def __tm_interp(src, machines):
    def body():
        ns = _load(src)
        run = _fn(ns, 'run')
        out = []
        for i, m in enumerate(machines):
            mach = _machine(m['rules'], m['start'])
            try:
                got = run(mach, m['tape'], m['limit'])
                confs = [_norm_conf(x, '_') for x in got]
            except BaseException as e:
                if type(e).__name__ == '_Limit':
                    raise
                out.append([i, 'error', _err(e)])
                continue
            want = m['expect']
            for k in range(max(len(confs), len(want))):
                if k >= len(confs):
                    out.append([i, 'short', len(confs), len(want)])
                    break
                if k >= len(want):
                    out.append([i, 'long', len(confs), len(want)])
                    break
                if confs[k] != want[k]:
                    out.append([i, 'differs', k, repr(tuple(confs[k]))[:90], repr(tuple(want[k]))[:90]])
                    break
            else:
                out.append([i, None])
        return ['ok', out]
    return _guard(body)


def _check_machine(m):
    if not isinstance(m, dict) or 'rules' not in m or 'start' not in m:
        return 'format'
    if not isinstance(m['rules'], dict):
        return 'format'
    for k, v in m['rules'].items():
        if not (isinstance(k, tuple) and len(k) == 2 and isinstance(v, tuple) and len(v) == 3 and v[1] in ('L', 'R', 'N')):
            return 'format'
    return None


def _ref_run(m, tape, limit):
    blank = m.get('blank', '_')
    cells = {i: ch for i, ch in enumerate(tape) if ch != blank}
    state, head, steps = m['start'], 0, 0
    rules = m['rules']
    while steps < limit:
        key = (state, cells.get(head, blank))
        if key not in rules:
            return state, cells, steps, True
        w, mv, nxt = rules[key]
        if w == blank:
            cells.pop(head, None)
        else:
            cells[head] = w
        head += {'L': -1, 'R': 1, 'N': 0}[mv]
        state = nxt
        steps += 1
    return state, cells, steps, False


_ADD_CASES = [(0, 0), (1, 0), (0, 1), (1, 1), (2, 3), (7, 1), (5, 9), (11, 6), (15, 15), (32, 1), (19, 44), (100, 27)]
_ABC_CASES = ['', 'abc', 'aabbcc', 'aaabbbccc', 'ab', 'abcc', 'aabbc', 'acb', 'cba', 'abcabc', 'aabcbc', 'bca', 'aaabbccc', 'a', 'c']


def __tm_machines(src, which):
    def body():
        ns = _load(src)
        out = []
        if which == 'add':
            m = ns.get('ADD')
            bad = _check_machine(m)
            if bad:
                return ['machine', 'ADD']
            for a, c in _ADD_CASES:
                tape = bin(a)[2:] + '+' + bin(c)[2:]
                state, cells, steps, halted = _ref_run(m, tape, 20000)
                blank = m.get('blank', '_')
                word = ''.join(cells[k] for k in sorted(cells))
                span = (max(cells) - min(cells) + 1) if cells else 0
                ok = halted and word == bin(a + c)[2:] and span == len(word)
                out.append([tape, None if ok else ('loop' if not halted else 'wrong'), word if halted else ''])
        elif which == 'abc':
            m = ns.get('ABC')
            if _check_machine(m):
                return ['machine', 'ABC']
            for tape in _ABC_CASES:
                n = len(tape) // 3
                want = 'yes' if tape == 'a' * n + 'b' * n + 'c' * n else 'no'
                state, cells, steps, halted = _ref_run(m, tape, 20000)
                out.append([tape, None if halted and state == want else ('loop' if not halted else 'wrong'), str(state), want])
        else:
            m, tapes = ns.get('MINE'), ns.get('MINE_TAPES')
            if _check_machine(m):
                return ['machine', 'MINE']
            if not isinstance(tapes, (list, tuple)) or len(tapes) < 3 or not all(isinstance(t, str) for t in tapes):
                return ['tapes']
            for other in ('ADD', 'ABC'):
                o = ns.get(other)
                if isinstance(o, dict) and o.get('rules') == m['rules']:
                    return ['copy', other]
            for tape in tapes:
                state, cells, steps, halted = _ref_run(m, tape, 20000)
                out.append([tape, None if halted else 'loop', steps])
        return ['ok', out]
    return _guard(body)


# ── project 4: the library search ──

def _words(s):
    return _re.findall(r'\w+', s.lower())


def _ref_index(docs):
    index = {}
    for i, d in enumerate(docs):
        for w in _words(d):
            post = index.setdefault(w, {})
            post[i] = post.get(i, 0) + 1
    return index


def _ref_search(index, query):
    q = _words(query)
    if not q:
        return []
    posts = [index.get(w, {}) for w in q]
    found = set(posts[0])
    for p in posts[1:]:
        found &= set(p)
    return [i for _, i in sorted((-sum(index[w][i] for w in q), i) for i in found)[:10]]


_DOCS = {}


def _docs(lang, seed):
    if (lang, seed) not in _DOCS:
        docs = _library.books(lang, 2000, seed)
        _DOCS[(lang, seed)] = (docs, _ref_index(docs))
    return _DOCS[(lang, seed)]


_LABELS = {'название', 'место', 'действия', 'герои', 'темы', 'title', 'setting', 'characters', 'themes', 'the', 'and', 'и'}


def _search_queries(lang, seed, count):
    docs, index = _docs(lang, seed)
    r = _random.Random('q-%s-%d' % (lang, seed))
    out = []
    while len(out) < count:
        k = len(out) % 5
        words = [w for w in _words(r.choice(docs)) if w not in _LABELS]
        if k == 0:
            out.append(r.choice(words))
        elif k in (1, 2):
            out.append(' '.join(r.sample(words, 2)))
        elif k == 3:
            q = r.sample(words, min(3, len(words)))
            out.append(q[0].capitalize() + ', ' + ' '.join(q[1:]) + '!')
        else:
            out.append(r.choice(words) + ' ' + ('xylophone' if lang == 'en' else 'ксилофон'))
    return out


def __search_ok(src, lang, seed, count):
    def body():
        ns = _load(src)
        build, search = _fn(ns, 'build_index'), _fn(ns, 'search')
        docs, index = _docs(lang, seed)
        ix = build(list(docs))
        out = []
        for q in _search_queries(lang, seed, count):
            got = search(ix, q)
            want = _ref_search(index, q)
            try:
                got = [int(i) for i in got]
            except BaseException:
                out.append([q, 'type', repr(got)[:60], want])
                continue
            out.append([q, None if got == want else 'differs', got[:10], want])
        return ['ok', out]
    return _guard(body)


_SCAN = '''
import re


def scan(docs, query):
    q = re.findall(r"\\w+", query.lower())
    found = []
    for i in range(len(docs)):
        words = re.findall(r"\\w+", docs[i].lower())
        if all(w in words for w in q):
            found.append((-sum(words.count(w) for w in q), i))
    found.sort()
    return [i for _, i in found[:10]]
'''


def _lines(fn, *args):
    n = [0]

    def local(frame, event, arg):
        if event == 'line':
            n[0] += 1
        return local

    def tracer(frame, event, arg):
        if frame.f_code.co_filename in ('main.py', '<scan>'):
            return local
        return None

    old = _sys.gettrace()
    _sys.settrace(tracer)
    try:
        out = fn(*args)
    finally:
        _sys.settrace(old)
    return out, n[0]


def __search_speed(src):
    def body():
        ns = _load(src)
        build, search = _fn(ns, 'build_index'), _fn(ns, 'search')
        docs, index = _docs('ru', 5)
        ix = build(list(docs))
        sns = {'__name__': '_scan', '__builtins__': _b}
        exec(compile(_SCAN, '<scan>', 'exec'), sns)
        r = _random.Random('speed')
        mine = base = 0
        wrong = None
        for _ in range(10):
            words = [w for w in _words(r.choice(docs)) if w not in _LABELS]
            q = ' '.join(r.sample(words, 2))
            got, a = _lines(search, ix, q)
            want, c = _lines(sns['scan'], docs, q)
            mine += a
            base += c
            if wrong is None and list(got) != want:
                wrong = q
        return ['ok', mine, base, wrong]
    return _guard(body)


def _distance(a, c):
    prev = list(range(len(c) + 1))
    for i, x in enumerate(a, 1):
        cur = [i]
        for j, y in enumerate(c, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x != y)))
        prev = cur
    return prev[-1]


def __search_suggest(src):
    def body():
        ns = _load(src)
        build, suggest = _fn(ns, 'build_index'), _fn(ns, 'suggest')
        out = []
        for lang in ('ru', 'en'):
            docs, index = _docs(lang, 6)
            ix = build(list(docs))
            vocab = sorted(w for w in index if len(w) >= 4 and w.isalpha())
            letters = sorted({ch for w in vocab for ch in w})
            r = _random.Random('typo-' + lang)
            for _ in range(6):
                while True:
                    w = r.choice(vocab)
                    k = r.randrange(len(w))
                    how = r.randrange(3)
                    typo = w[:k] + w[k + 1:] if how == 0 else w[:k] + r.choice(letters) + w[k:] if how == 1 else w[:k] + r.choice(letters) + w[k + 1:]
                    if typo not in index:
                        break
                got = suggest(ix, typo)
                ok = isinstance(got, str) and got in index and _distance(got, typo) == 1
                out.append([typo, None if ok else 'wrong', repr(got)[:40], w])
        return ['ok', out]
    return _guard(body)
