# The Python side of the `code` runner (engine/code/adapters/python.ts).
# Loaded once into Pyodide as the module `_dt_harness`. It runs learner
# programs on fresh namespaces, defines and calls their functions with
# language-neutral values (the JSON form of types.ts `Val`), counts loop
# iterations and calls, traces programs step by step under sys.settrace,
# checks rules on the syntax tree and makes operator mutants.
#
# Limits: the host writes SIGINT into Pyodide's interrupt buffer every
# 50-100 ms while a request runs. The handler below asks the JavaScript side
# (`_poll`) whether to go on; it raises `_Limit` (a BaseException, so
# `except Exception` in learner code does not swallow it) on Stop, on the
# time limit and on the memory limit.

import ast
import builtins
import io
import json
import math
import os
import signal
import sys
import traceback
import types

LEARNER = 'main.py'
_poll = None
_active = 0
_modules = {}
_next = [1]
_ticks = [0]
_lines = [0]
_tick_poll = [0]


class _Limit(BaseException):
    def __init__(self, kind):
        BaseException.__init__(self, kind)
        self.kind = kind


_REASONS = {1: 'Stopped', 2: 'TimeLimit', 3: 'MemoryLimit', 4: 'OutputLimit'}


def _check_limits():
    if _poll is None:
        return
    r = int(_poll())
    if r:
        raise _Limit(_REASONS.get(r, 'Stopped'))


def _on_signal(signum, frame):
    if _active:
        _check_limits()


def install(poll):
    global _poll
    _poll = poll
    signal.signal(signal.SIGINT, _on_signal)
    sys.meta_path.insert(0, _Blocker())
    sys.setrecursionlimit(1000)


class _Blocker:
    """Learner code may not import the bridges to JavaScript."""

    BLOCKED = {'js', 'pyodide_js', 'pyodide.http', 'micropip', '_pyodide_core'}

    def find_spec(self, name, path=None, target=None):
        if name in self.BLOCKED and _from_learner():
            raise ModuleNotFoundError("No module named '%s'" % name, name=name)
        return None


def _from_learner():
    f = sys._getframe(1)
    while f is not None:
        if f.f_code.co_filename == LEARNER:
            return True
        f = f.f_back
    return False


# ── values ──────────────────────────────────────────────────────────────────

def enc(v, depth=0, seen=None):
    if seen is None:
        seen = set()
    if v is None:
        return {'t': 'none'}
    if v is True or v is False:
        return {'t': 'bool', 'v': v}
    if isinstance(v, int):
        return {'t': 'int', 'v': str(v)}
    if isinstance(v, float):
        if math.isnan(v):
            return {'t': 'float', 'v': 'nan'}
        if math.isinf(v):
            return {'t': 'float', 'v': 'inf' if v > 0 else '-inf'}
        return {'t': 'float', 'v': v}
    if isinstance(v, str):
        return {'t': 'str', 'v': v}
    if isinstance(v, (bytes, bytearray)):
        return {'t': 'bytes', 'v': bytes(v).hex()}
    if id(v) in seen or depth > 50:
        return {'t': 'obj', 'type': type(v).__name__, 'repr': '[...]'}
    seen.add(id(v))
    try:
        if isinstance(v, list):
            return {'t': 'list', 'v': [enc(x, depth + 1, seen) for x in v]}
        if isinstance(v, tuple):
            return {'t': 'tuple', 'v': [enc(x, depth + 1, seen) for x in v]}
        if isinstance(v, (set, frozenset)):
            return {'t': 'set', 'v': [enc(x, depth + 1, seen) for x in v]}
        if isinstance(v, dict):
            return {'t': 'dict', 'v': [[enc(k, depth + 1, seen), enc(x, depth + 1, seen)] for k, x in v.items()]}
        try:
            r = repr(v)
        except BaseException:
            r = '<%s>' % type(v).__name__
        out = {'t': 'obj', 'type': type(v).__name__, 'repr': r[:2000]}
        d = getattr(v, '__dict__', None)
        if isinstance(d, dict) and not isinstance(v, (types.FunctionType, type, types.ModuleType)):
            out['fields'] = [[str(k), enc(x, depth + 1, seen)] for k, x in d.items()]
        return out
    finally:
        seen.discard(id(v))


def dec(j):
    t = j['t']
    if t == 'none':
        return None
    if t == 'bool':
        return bool(j['v'])
    if t == 'int':
        return int(j['v'])
    if t == 'float':
        x = j['v']
        return float(x) if isinstance(x, str) else float(x)
    if t == 'str':
        return j['v']
    if t == 'bytes':
        return bytes.fromhex(j['v'])
    if t == 'list':
        return [dec(x) for x in j['v']]
    if t == 'tuple':
        return tuple(dec(x) for x in j['v'])
    if t == 'set':
        return set(dec(x) for x in j['v'])
    if t == 'dict':
        return {dec(k): dec(x) for k, x in j['v']}
    if t == 'obj':
        if 'fields' in j:
            return {k: dec(x) for k, x in j['fields']}
        return j['repr']
    raise ValueError('unknown value ' + t)


# ── errors ──────────────────────────────────────────────────────────────────

def err_info(e):
    if isinstance(e, _Limit):
        return {'type': e.kind, 'message': ''}
    info = {'type': type(e).__name__, 'message': str(e)}
    if isinstance(e, SyntaxError) and e.filename == LEARNER:
        info['message'] = e.msg
        if e.lineno:
            info['line'] = e.lineno
        if e.offset:
            info['col'] = e.offset
    tb = e.__traceback__
    frames = [f for f in traceback.extract_tb(tb) if f.filename == LEARNER]
    if frames:
        info['line'] = frames[-1].lineno
        lines = ['Traceback (most recent call last):']
        for f in frames[-12:]:
            lines.append('  File "%s", line %d, in %s' % (f.filename, f.lineno, f.name))
            if f.line:
                lines.append('    ' + f.line.strip())
        lines.append('%s: %s' % (type(e).__name__, e) if str(e) else type(e).__name__)
        info['trace'] = '\n'.join(lines)
    elif not isinstance(e, SyntaxError):
        info['trace'] = '%s: %s' % (type(e).__name__, e) if str(e) else type(e).__name__
    else:
        info['trace'] = ''.join(traceback.format_exception_only(type(e), e)).rstrip()
    name = getattr(e, 'name', None)
    if isinstance(name, str):
        info['name'] = name
    return info


# ── instrumentation: counting loop iterations and calls ─────────────────────

def _tick():
    _ticks[0] += 1


class _Counter(ast.NodeTransformer):
    def _bump(self):
        return ast.Expr(ast.Call(ast.Name('__dt_tick__', ast.Load()), [], []))

    def _body(self, node):
        self.generic_visit(node)
        node.body.insert(0, self._bump())
        return node

    visit_For = visit_While = visit_AsyncFor = visit_FunctionDef = visit_AsyncFunctionDef = _body

    def _comp(self, node):
        self.generic_visit(node)
        gen = node.generators[-1]
        gen.ifs.insert(0, ast.BoolOp(ast.Or(), [ast.Compare(ast.Call(ast.Name('__dt_tick__', ast.Load()), [], []), [ast.Is()], [ast.Constant(True)]), ast.Constant(True)]))
        return node

    visit_ListComp = visit_SetComp = visit_DictComp = visit_GeneratorExp = _comp


def _compile(src, count=False):
    tree = ast.parse(src, LEARNER)
    if count:
        tree = ast.fix_missing_locations(_Counter().visit(tree))
    return compile(tree, LEARNER, 'exec')


def _namespace(name):
    ns = {'__name__': name, '__builtins__': builtins, '__dt_tick__': _tick}
    return ns


def _line_tracer(frame, event, arg):
    if frame.f_code.co_filename != LEARNER:
        return None
    if event == 'line':
        _lines[0] += 1
    return _line_tracer


# ── running ─────────────────────────────────────────────────────────────────

def _enter():
    global _active
    _active += 1


def _leave():
    global _active
    _active -= 1
    # A run stopped by a limit inside print() can leave text in the stream's
    # buffer (print writes the value and the line end separately); flush it
    # into this run's output, or it would open the next run's output.
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.flush()
        except BaseException:
            pass


def run(src, count):
    """Run a whole program as __main__. Returns JSON {ok, error?, ticks}."""
    _ticks[0] = 0
    try:
        code = _compile(src, count == 'ticks')
    except SyntaxError as e:
        return json.dumps({'ok': False, 'error': err_info(e)})
    ns = _namespace('__main__')
    old = sys.gettrace()
    _enter()
    try:
        if count == 'lines':
            _lines[0] = 0
            sys.settrace(_line_tracer)
        exec(code, ns)
        res = {'ok': True}
    except SystemExit as e:
        res = {'ok': e.code in (None, 0), 'exit': e.code if isinstance(e.code, int) else None}
        if not res['ok']:
            res['error'] = {'type': 'SystemExit', 'message': str(e.code)}
    except BaseException as e:
        res = {'ok': False, 'error': err_info(e)}
    finally:
        sys.settrace(old)
        _leave()
    res['ticks'] = _lines[0] if count == 'lines' else _ticks[0]
    return json.dumps(res)


def define(src, count):
    """Run code in a fresh namespace named `__solution__` and keep it."""
    try:
        code = _compile(src, count == 'ticks')
    except SyntaxError as e:
        return json.dumps({'ok': False, 'error': err_info(e)})
    ns = _namespace('__solution__')
    _enter()
    try:
        exec(code, ns)
    except BaseException as e:
        return json.dumps({'ok': False, 'error': err_info(e)})
    finally:
        _leave()
    h = _next[0]
    _next[0] += 1
    _modules[h] = ns
    return json.dumps({'ok': True, 'handle': h, 'names': [k for k, v in ns.items() if callable(v) and not k.startswith('__')]})


def exec_in(h, src):
    """Run a notebook cell in a kept namespace; the value of a final expression is returned as repr."""
    ns = _modules.get(int(h))
    if ns is None:
        return json.dumps({'ok': False, 'error': {'type': 'InternalError', 'message': 'no namespace %s' % h}})
    try:
        tree = ast.parse(src, LEARNER)
    except SyntaxError as e:
        return json.dumps({'ok': False, 'error': err_info(e)})
    last = None
    if tree.body and isinstance(tree.body[-1], ast.Expr):
        last = ast.Expression(tree.body.pop().value)
    _enter()
    try:
        exec(compile(tree, LEARNER, 'exec'), ns)
        value = None
        if last is not None:
            v = eval(compile(last, LEARNER, 'eval'), ns)
            if v is not None:
                value = repr(v)
        res = {'ok': True}
        if value is not None:
            res['value'] = value
    except BaseException as e:
        res = {'ok': False, 'error': err_info(e)}
    finally:
        _leave()
    return json.dumps(res)


_installed = {}


def add_module(name, src):
    """A module a layer gives the learner (algolab's simulators, the notebook's lab.plot)."""
    if _installed.get(name) == src:
        return
    m = types.ModuleType(name)
    exec(compile(src, '<layer %s>' % name, 'exec'), m.__dict__)
    sys.modules[name] = m
    _installed[name] = src


def release(h):
    _modules.pop(int(h), None)


def call(h, fn, args_json, refs_json, count):
    """Call ns[fn](*args). `refs` maps an argument index to [handle, name]: a function of another namespace."""
    ns = _modules.get(int(h))
    if ns is None:
        return json.dumps({'ok': False, 'error': {'type': 'InternalError', 'message': 'no namespace %s' % h}})
    f = ns.get(fn)
    if not callable(f):
        return json.dumps({'ok': False, 'error': {'type': 'MissingFunction', 'message': fn, 'name': fn}})
    args = [dec(a) for a in json.loads(args_json)]
    for i, ref in json.loads(refs_json).items():
        args[int(i)] = _modules[int(ref[0])][ref[1]]
    _ticks[0] = 0
    _lines[0] = 0
    old = sys.gettrace()
    _enter()
    try:
        if count == 'lines':
            sys.settrace(_line_tracer)
        v = f(*args)
        sys.settrace(old)
        res = {'ok': True, 'value': enc(v)}
    except BaseException as e:
        sys.settrace(old)
        res = {'ok': False, 'error': err_info(e)}
    finally:
        _leave()
    res['ticks'] = _lines[0] if count == 'lines' else _ticks[0]
    return json.dumps(res)


def gen_call(h, fn, seed, i):
    """Call a generator `fn(rng, i)` with random.Random(seed) kept per (handle, seed)."""
    import random
    ns = _modules[int(h)]
    key = '__dt_rng_%s' % seed
    r = ns.get(key)
    if r is None:
        r = random.Random(int(seed))
        ns[key] = r
    _enter()
    try:
        v = ns[fn](r, int(i))
        if not isinstance(v, (list, tuple)):
            v = [v]
        return json.dumps({'ok': True, 'value': enc(list(v))})
    except BaseException as e:
        return json.dumps({'ok': False, 'error': err_info(e)})
    finally:
        _leave()


# ── the step tracer ─────────────────────────────────────────────────────────

MAX_ITEMS = 30
MAX_DEPTH = 6
PRIMS = (int, float, str, bool, type(None), complex)


class _Tracer:
    def __init__(self, max_steps, out):
        self.steps = []
        self.max = max_steps
        self.out = out
        self.truncated = False
        self.frame_ids = {}
        self.next_frame = [1]

    def fid(self, frame):
        k = id(frame)
        if k not in self.frame_ids:
            self.frame_ids[k] = self.next_frame[0]
            self.next_frame[0] += 1
        return self.frame_ids[k]

    def val(self, v, heap, depth):
        if isinstance(v, PRIMS):
            try:
                r = repr(v)
            except BaseException:
                r = '?'
            if len(r) > 200:
                r = r[:199] + '…'
            return {'p': r, 'type': type(v).__name__}
        k = str(id(v))
        if k not in heap:
            heap[k] = None
            heap[k] = self.obj(v, heap, depth + 1)
        return {'ref': k}

    def obj(self, v, heap, depth):
        tn = type(v).__name__
        if depth > MAX_DEPTH:
            return {'type': tn, 'kind': 'other', 'repr': '…', 'more': 1}
        if isinstance(v, (list, tuple, set, frozenset)):
            kind = 'list' if isinstance(v, list) else 'tuple' if isinstance(v, tuple) else 'set'
            items = list(v)
            o = {'type': tn, 'kind': kind, 'items': [self.val(x, heap, depth) for x in items[:MAX_ITEMS]]}
            if len(items) > MAX_ITEMS:
                o['more'] = len(items) - MAX_ITEMS
            return o
        if isinstance(v, dict):
            items = list(v.items())
            o = {'type': tn, 'kind': 'dict', 'entries': [[self.val(a, heap, depth), self.val(b, heap, depth)] for a, b in items[:MAX_ITEMS]]}
            if len(items) > MAX_ITEMS:
                o['more'] = len(items) - MAX_ITEMS
            return o
        if isinstance(v, types.FunctionType):
            return {'type': 'function', 'kind': 'function', 'repr': '%s(%s)' % (v.__name__, ', '.join(v.__code__.co_varnames[:v.__code__.co_argcount]))}
        if isinstance(v, type):
            return {'type': 'type', 'kind': 'class', 'repr': v.__name__}
        d = getattr(v, '__dict__', None)
        if isinstance(d, dict) and not isinstance(v, types.ModuleType):
            return {'type': tn, 'kind': 'object', 'fields': [[str(a), self.val(b, heap, depth)] for a, b in list(d.items())[:MAX_ITEMS]]}
        try:
            r = repr(v)
        except BaseException:
            r = '<%s>' % tn
        return {'type': tn, 'kind': 'other', 'repr': r[:200]}

    def visible(self, name, v):
        if name.startswith('__') and name.endswith('__'):
            return False
        if isinstance(v, types.ModuleType):
            return False
        return True

    def snap(self, frame, event, arg):
        frames = []
        f = frame
        chain = []
        while f is not None:
            if f.f_code.co_filename == LEARNER:
                chain.append(f)
            f = f.f_back
        chain.reverse()
        heap = {}
        for fr in chain:
            name = fr.f_code.co_name
            loc = fr.f_globals if name == '<module>' else fr.f_locals
            vs = [[k, self.val(v, heap, 0)] for k, v in loc.items() if self.visible(k, v)]
            frames.append({'id': self.fid(fr), 'func': 'global' if name == '<module>' else name, 'line': fr.f_lineno, 'vars': vs})
        step = {'event': event, 'line': frame.f_lineno, 'func': frames[-1]['func'] if frames else 'global', 'stdout': self.out.getvalue(), 'frames': frames, 'heap': heap}
        if event == 'return':
            step['ret'] = self.val(arg, heap, 0)
        if event == 'exception':
            step['exception'] = '%s: %s' % (arg[0].__name__, arg[1])
        return step

    def __call__(self, frame, event, arg):
        if frame.f_code.co_filename != LEARNER:
            return None
        if _active:
            _check_limits()
        if event in ('call', 'return') and frame.f_code.co_name == '<module>':
            return self
        if event in ('line', 'call', 'return', 'exception'):
            if len(self.steps) >= self.max:
                self.truncated = True
                raise _Limit('StepLimit')
            self.steps.append(self.snap(frame, event, arg))
        return self


def trace(src, max_steps, stdout_proxy):
    """Trace a program. `stdout_proxy` receives the text as it is printed (for the live output)."""
    try:
        code = _compile(src)
    except SyntaxError as e:
        return json.dumps({'steps': [], 'truncated': False, 'error': err_info(e), 'stdout': ''})
    buf = io.StringIO()

    class Tee(io.TextIOBase):
        def write(self, s):
            buf.write(s)
            stdout_proxy(s)
            return len(s)

    old_out = sys.stdout
    sys.stdout = Tee()
    t = _Tracer(int(max_steps), buf)
    ns = _namespace('__main__')
    err = None
    _enter()
    sys.settrace(t)
    try:
        exec(code, ns)
    except _Limit as e:
        if e.kind != 'StepLimit':
            err = err_info(e)
    except BaseException as e:
        err = err_info(e)
    finally:
        sys.settrace(None)
        _leave()
        sys.stdout = old_out
    res = {'steps': t.steps, 'truncated': t.truncated, 'stdout': buf.getvalue()}
    if err:
        res['error'] = err
    return json.dumps(res)


# ── rules on the syntax tree ────────────────────────────────────────────────

LOOPS = (ast.For, ast.While, ast.AsyncFor)
COMPS = (ast.ListComp, ast.SetComp, ast.DictComp, ast.GeneratorExp)


def _call_name(node):
    f = node.func
    if isinstance(f, ast.Name):
        return f.id
    if isinstance(f, ast.Attribute):
        return '.' + f.attr
    return None


def _scope(tree, fn):
    if not fn:
        return tree
    for n in ast.walk(tree):
        if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef)) and n.name == fn:
            return n
    return None


def _rule(tree, rule, fn):
    """Returns (holds, line)."""
    scope = _scope(tree, fn)
    if scope is None:
        return (False, None)
    if isinstance(rule, str):
        if rule == 'loop':
            for n in ast.walk(scope):
                if isinstance(n, LOOPS):
                    return (True, n.lineno)
            return (False, None)
        if rule == 'nested-loop':
            for n in ast.walk(scope):
                if isinstance(n, LOOPS + COMPS):
                    inner = [m for m in ast.walk(n) if m is not n and isinstance(m, LOOPS + COMPS)]
                    if isinstance(n, COMPS) and len(n.generators) > 1:
                        return (True, n.lineno)
                    if inner:
                        return (True, inner[0].lineno)
            return (False, None)
        if rule == 'comprehension':
            for n in ast.walk(scope):
                if isinstance(n, COMPS):
                    return (True, n.lineno)
            return (False, None)
        if rule == 'dict':
            for n in ast.walk(scope):
                if isinstance(n, (ast.Dict, ast.DictComp)):
                    return (True, n.lineno)
                if isinstance(n, ast.Call) and _call_name(n) in ('dict', 'defaultdict', 'Counter', 'OrderedDict'):
                    return (True, n.lineno)
            return (False, None)
        if rule == 'recursion':
            funcs = [n for n in ast.walk(tree) if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef)) and (not fn or n.name == fn)]
            for f in funcs:
                for n in ast.walk(f):
                    if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == f.name:
                        return (True, n.lineno)
            return (False, None)
        raise ValueError('unknown rule ' + rule)
    if 'call' in rule:
        want = rule['call']
        # 'sorted' — the name called or passed on; '.sort' — any method of that name;
        # 'numpy.linalg.solve' — the dotted path, with the usual alias np.
        aliases = {}
        for n in ast.walk(tree):
            if isinstance(n, ast.Import):
                for a in n.names:
                    aliases[a.asname or a.name] = a.name
            elif isinstance(n, ast.ImportFrom) and n.module:
                for a in n.names:
                    aliases[a.asname or a.name] = n.module + '.' + a.name
        for n in ast.walk(scope):
            if isinstance(n, ast.Call):
                name = _call_name(n)
                if name == want:
                    return (True, n.lineno)
                full = ast.unparse(n.func)
                head = full.split('.')[0]
                if head in aliases:
                    full = aliases[head] + full[len(head):]
                if full == want:
                    return (True, n.lineno)
            if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Load) and (n.id == want or aliases.get(n.id) == want):
                return (True, n.lineno)
        return (False, None)
    if 'import' in rule:
        want = rule['import']
        for n in ast.walk(scope):
            if isinstance(n, ast.Import) and any(a.name == want or a.name.startswith(want + '.') for a in n.names):
                return (True, n.lineno)
            if isinstance(n, ast.ImportFrom) and n.module and (n.module == want or n.module.startswith(want + '.')):
                return (True, n.lineno)
        return (False, None)
    if 'defines' in rule:
        for n in ast.walk(tree):
            if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)) and n.name == rule['defines']:
                return (True, n.lineno)
        return (False, None)
    if 'node' in rule:
        cls = getattr(ast, rule['node'], None)
        if cls is None:
            raise ValueError('unknown node ' + rule['node'])
        for n in ast.walk(scope):
            if isinstance(n, cls):
                return (True, getattr(n, 'lineno', None))
        return (False, None)
    raise ValueError('unknown rule')


def structure(src, rules_json):
    try:
        tree = ast.parse(src, LEARNER)
    except SyntaxError as e:
        return json.dumps({'ok': False, 'error': err_info(e)})
    out = []
    for r in json.loads(rules_json):
        holds, line = _rule(tree, r['rule'], r.get('fn'))
        out.append({'holds': holds, 'line': line})
    return json.dumps({'ok': True, 'results': out})


# ── operator mutants ────────────────────────────────────────────────────────

_SWAP_CMP = {ast.Lt: ast.LtE, ast.LtE: ast.Lt, ast.Gt: ast.GtE, ast.GtE: ast.Gt, ast.Eq: ast.NotEq, ast.NotEq: ast.Eq}
_SWAP_BIN = {ast.Add: ast.Sub, ast.Sub: ast.Add, ast.Mult: ast.Add, ast.FloorDiv: ast.Mult, ast.Mod: ast.FloorDiv}


def _points(tree):
    pts = []
    for n in ast.walk(tree):
        if isinstance(n, ast.Compare):
            for i, op in enumerate(n.ops):
                if type(op) in _SWAP_CMP:
                    pts.append(('cmp', n, i))
        elif isinstance(n, ast.BinOp) and type(n.op) in _SWAP_BIN:
            pts.append(('bin', n, None))
        elif isinstance(n, ast.AugAssign) and type(n.op) in _SWAP_BIN:
            pts.append(('bin', n, None))
        elif isinstance(n, ast.BoolOp):
            pts.append(('bool', n, None))
        elif isinstance(n, ast.Constant) and type(n.value) is int:
            pts.append(('int', n, None))
        elif isinstance(n, ast.UnaryOp) and isinstance(n.op, (ast.Not, ast.USub)):
            pts.append(('not', n, None))
    return pts


def mutants(src, count, seed):
    import random
    tree = ast.parse(src)
    n = len(_points(tree))
    order = list(range(n))
    random.Random(int(seed)).shuffle(order)
    out = []
    seen = set()
    for k in order:
        if len(out) >= int(count):
            break
        t = ast.parse(src)
        kind, node, i = _points(t)[k]
        if kind == 'cmp':
            node.ops[i] = _SWAP_CMP[type(node.ops[i])]()
        elif kind == 'bin':
            node.op = _SWAP_BIN[type(node.op)]()
        elif kind == 'bool':
            node.op = ast.Or() if isinstance(node.op, ast.And) else ast.And()
        elif kind == 'int':
            node.value = node.value + 1
        elif kind == 'not':
            # `not x` → `x` and `-x` → `x`: replace through the parent
            for p in ast.walk(t):
                for field, value in ast.iter_fields(p):
                    if value is node:
                        setattr(p, field, node.operand)
                    elif isinstance(value, list):
                        for j, item in enumerate(value):
                            if item is node:
                                value[j] = node.operand
        code = ast.unparse(ast.fix_missing_locations(t))
        if code not in seen and code != ast.unparse(ast.parse(src)):
            seen.add(code)
            out.append(code)
    return json.dumps(out)


# ── files ───────────────────────────────────────────────────────────────────

HOME = '/home/pyodide'


def put_files(files_json):
    os.chdir(HOME)
    for name in os.listdir(HOME):
        p = os.path.join(HOME, name)
        if os.path.isfile(p):
            os.remove(p)
    for name, text in json.loads(files_json).items():
        p = os.path.join(HOME, name)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, 'w', encoding='utf-8') as f:
            f.write(text)


def get_files():
    out = {}
    for name in os.listdir(HOME):
        p = os.path.join(HOME, name)
        if os.path.isfile(p):
            try:
                with open(p, encoding='utf-8') as f:
                    out[name] = f.read()[:200000]
            except BaseException:
                pass
    return json.dumps(out)
