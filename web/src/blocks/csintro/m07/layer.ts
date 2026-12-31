// The worker side of the csintro module 7 layer `csintro.canvas`
// (engine/code/extensions.ts): turtle graphics for the fractals of lesson
// 7.4 (plan §10.1, «модуль canvas»), and two test kinds.
//
// The standard `turtle` needs Tk and does not run in Pyodide, so the layer
// gives the learner a small module of its own, `canvas`, with the names of
// `turtle`: forward, back, left, right, penup, pendown, color, width, goto,
// home, setheading, position, heading. The module keeps the turtle's place
// and heading and appends every line the pen draws to a list; after a run
// `collect` takes the list, and the panel `csintro.canvas` (panel.ts) draws
// it on a <canvas>.
//
// The module stays loaded in the worker between programs, so the drawing of
// one program must not leak into the next. Every call finds the namespace
// of the program that called it (the outermost frame of the learner's file)
// and stamps it with a run number; a call from a namespace without the
// stamp starts a new drawing at the origin. A run under the step tracer
// draws nothing, so a traced program does not leave lines for the next run.
//
// `layer:csintro.canvas` compares the drawing of the learner's program with
// the reference's for several values of a variable assigned in a line of its
// own (`depth = 3`): both drawings are sampled into points on a grid of half
// a unit, and they match when the points differ by at most 1 % — the order
// of the lines, their direction and how a line is split do not matter.
//
// `layer:csintro.way` serves lab 7.L (plan, module 7): the learner says in
// the line `my_way = "recursion"` or `my_way = "stack"` how the function is
// written, and the test checks the syntax tree accordingly: a recursive
// function calls itself; a function with an explicit stack has a loop and
// takes items off a list with `.pop`.

import { bi } from '../../../core/i18n';
import { limitsOf } from '../../../engine/code/adapter';
import { registerLayer, type LayerApi } from '../../../engine/code/extensions';
import type { CaseReport, LayerTest, TestReport, Val } from '../../../engine/code/types';
import { fromPlain, toJS } from '../../../engine/code/values';

export const CANVAS_PY = `
import math as _m, sys as _s

_LIMIT = 40000
_state = {'run': 0, 'x': 0.0, 'y': 0.0, 'h': 0.0, 'down': True, 'col': '#1f6feb', 'w': 1.5, 'segs': [], 'cut': False, 'off': False}

def _owner():
    f = _s._getframe(1)
    g = None
    while f is not None:
        if f.f_code.co_filename == 'main.py':
            g = f.f_globals
        f = f.f_back
    return g

def _sync():
    if _s.gettrace() is not None:
        _state['off'] = True
        return
    _state['off'] = False
    g = _owner()
    if g is None:
        return
    if '__canvas_run__' not in g:
        _state['run'] += 1
        g['__canvas_run__'] = _state['run']
        _state.update(x=0.0, y=0.0, h=0.0, down=True, col='#1f6feb', w=1.5, segs=[], cut=False)

def _fresh():
    _state.update(x=0.0, y=0.0, h=0.0, down=True, col='#1f6feb', w=1.5, segs=[], cut=False, off=False)

def _line(x1, y1, x2, y2):
    if _state['off'] or not _state['down']:
        return
    if len(_state['segs']) >= _LIMIT:
        _state['cut'] = True
        return
    _state['segs'].append((round(x1, 3), round(y1, 3), round(x2, 3), round(y2, 3), _state['col'], _state['w']))

def forward(distance):
    """Move the turtle forward by distance, drawing a line if the pen is down."""
    _sync()
    d = float(distance)
    x2 = _state['x'] + d * _m.cos(_m.radians(_state['h']))
    y2 = _state['y'] + d * _m.sin(_m.radians(_state['h']))
    _line(_state['x'], _state['y'], x2, y2)
    _state['x'], _state['y'] = x2, y2

def back(distance):
    """Move the turtle backward by distance."""
    forward(-float(distance))

def left(angle):
    """Turn the turtle left by angle degrees."""
    _sync()
    _state['h'] = (_state['h'] + float(angle)) % 360

def right(angle):
    """Turn the turtle right by angle degrees."""
    left(-float(angle))

def penup():
    """Lift the pen: moving draws nothing."""
    _sync()
    _state['down'] = False

def pendown():
    """Put the pen down: moving draws a line."""
    _sync()
    _state['down'] = True

def color(c):
    """Set the pen colour: a name such as 'green' or '#2a9d8f'."""
    _sync()
    _state['col'] = str(c)

def width(w):
    """Set the width of the pen."""
    _sync()
    _state['w'] = float(w)

def goto(x, y):
    """Move the turtle to the point (x, y), drawing a line if the pen is down."""
    _sync()
    _line(_state['x'], _state['y'], float(x), float(y))
    _state['x'], _state['y'] = float(x), float(y)

def home():
    """Move the turtle to (0, 0) facing right, without drawing."""
    _sync()
    _state.update(x=0.0, y=0.0, h=0.0)

def setheading(angle):
    """Turn the turtle to face angle degrees: 0 is right, 90 is up."""
    _sync()
    _state['h'] = float(angle) % 360

def heading():
    """The direction the turtle faces, in degrees."""
    _sync()
    return _state['h']

def position():
    """The turtle's place as a pair (x, y)."""
    _sync()
    return (_state['x'], _state['y'])

pos = position
fd, bk, lt, rt, pu, pd = forward, back, left, right, penup, pendown

def _take():
    segs, cut = _state['segs'], _state['cut']
    _state['segs'] = []
    _state['cut'] = False
    cols = []
    out = []
    for x1, y1, x2, y2, c, w in segs:
        if c not in cols:
            cols.append(c)
        out.append([x1, y1, x2, y2, cols.index(c), w])
    return [out, cols, cut]
`;

const TAKE = 'import canvas as __canvas\n\ndef __canvas_take():\n    return __canvas._take()\n';

export interface CanvasDrawing {
  /** x1, y1, x2, y2, colour index, width. */
  segs: [number, number, number, number, number, number][];
  colours: string[];
  /** More lines than the module keeps (40 000). */
  cut: boolean;
}

// ── the drawing check ──

export interface CanvasTest extends LayerTest {
  kind: 'layer:csintro.canvas';
  /** The variable whose assignment line gets each value (`depth`). */
  name: string;
  values: number[];
  /** The reference program, with the same assignment line. */
  ref: string;
}

const COMPARE = `
import builtins as __b, re as __re, math as __m

def __canvas_points(src, name, value):
    import canvas as __c
    lines = src.split('\\n')
    pat = __re.compile(r'^' + __re.escape(name) + r'\\s*=')
    found = False
    for i, line in enumerate(lines):
        if pat.match(line):
            lines[i] = name + ' = ' + repr(value)
            found = True
            break
    if not found:
        return [None, 'missing']
    __c._fresh()
    env = {'__name__': '__main__', '__builtins__': __b, 'print': lambda *a, **k: None}
    try:
        exec(compile('\\n'.join(lines), 'main.py', 'exec'), env)
    except BaseException as e:
        return [None, type(e).__name__ + ': ' + str(e)]
    segs, cols, cut = __c._take()
    pts = set()
    for x1, y1, x2, y2, c, w in segs:
        n = max(1, int(__m.hypot(x2 - x1, y2 - y1) * 2))
        for k in range(n + 1):
            t = k / n
            pts.add((round((x1 + (x2 - x1) * t) * 2), round((y1 + (y2 - y1) * t) * 2)))
    return [[len(segs), pts], None]

def __canvas_case(src, ref, name, value):
    mine, err = __canvas_points(src, name, value)
    if err == 'missing':
        return [False, 'missing', 0, 0]
    if err:
        return [False, err, 0, 0]
    theirs, rerr = __canvas_points(ref, name, value)
    if rerr:
        raise RuntimeError('reference failed: ' + rerr)
    a, b = mine[1], theirs[1]
    near = lambda p, s: any((p[0] + dx, p[1] + dy) in s for dx in (-1, 0, 1) for dy in (-1, 0, 1))
    miss = sum(1 for p in b if not near(p, a)) + sum(1 for p in a if not near(p, b))
    total = max(1, len(a | b))
    return [miss <= total * 0.01, None, mine[0], theirs[0]]
`;

async function canvasCheck(test: LayerTest, api: LayerApi): Promise<TestReport> {
  const t = test as CanvasTest;
  const h = await api.define({ lang: 'python', src: COMPARE });
  const cases: CaseReport[] = [];
  for (const v of t.values) {
    const args = `${t.name} = ${v}`;
    const r = await api.call(h, '__canvas_case', [fromPlain(api.src), fromPlain(t.ref), fromPlain(t.name), fromPlain(v)]);
    if (!r.ok) {
      cases.push({ pass: false, args, ...(r.error ? { error: r.error } : {}) });
      continue;
    }
    const [pass, err, mine, theirs] = toJS(r.value as Val) as [boolean, string | null, number, number];
    const say = err === 'missing'
      ? bi(`В программе нет строки, которая начинается с «${t.name} =»: проверке некуда подставить другую глубину. Верните эту строку.`, `The program has no line that starts with “${t.name} =”: the check has nowhere to put another depth. Put that line back.`)
      : err
        ? bi(`При ${args} программа завершилась ошибкой ${err}.`, `With ${args} the program ended with the error ${err}.`)
        : pass
          ? undefined
          : bi(`При ${args} рисунок не совпадает с образцом: число отрезков у вас ${mine}, а в образце ${theirs}.`, `With ${args} the drawing does not match the sample: you drew ${mine} lines, the sample has ${theirs}.`);
    cases.push({ pass, args, ...(say ? { say } : {}) });
  }
  const passed = cases.filter((c) => c.pass).length;
  return { id: t.id, kind: t.kind, title: bi('Рисунок при разной глубине', 'The drawing at several depths'), pass: passed === cases.length && cases.length > 0, total: cases.length, passed, cases, ms: 0 };
}

// ── the «my way» check of lab 7.L ──

export interface WayTest extends LayerTest {
  kind: 'layer:csintro.way';
  /** The function whose body is judged. */
  fn: string;
}

/** The value of the line `my_way = "…"`, or null. */
export function wayOf(src: string): string | null {
  const m = /^my_way\s*=\s*["']([a-z]+)["']/m.exec(src);
  return m ? m[1] : null;
}

async function wayCheck(test: LayerTest, api: LayerApi): Promise<TestReport> {
  const t = test as WayTest;
  const way = wayOf(api.src);
  const title = bi('Способ, который вы выбрали', 'The way you chose');
  const done = (pass: boolean, say?: ReturnType<typeof bi>): TestReport => ({ id: t.id, kind: t.kind, title, pass, total: 1, passed: pass ? 1 : 0, cases: [{ pass, args: `my_way = ${JSON.stringify(way ?? '')}`, ...(say ? { say } : {}) }], ms: 0 });
  if (way !== 'recursion' && way !== 'stack')
    return done(false, bi('Строка `my_way` должна сказать, как написана функция: `my_way = "recursion"` или `my_way = "stack"`.', 'The line `my_way` must say how the function is written: `my_way = "recursion"` or `my_way = "stack"`.'));
  if (!api.adapter.structure) throw new Error('python has no structure checks');
  const rules = way === 'recursion'
    ? [{ rule: 'recursion' as const, fn: t.fn }]
    : [{ rule: 'loop' as const, fn: t.fn }, { rule: { call: '.pop' }, fn: t.fn }];
  const r = await api.adapter.structure(api.src, rules);
  if (!r.ok) return done(false, bi(`Программу не удалось разобрать: ${r.error.message}`, `The program could not be parsed: ${r.error.message}`));
  const ok = r.results.every((x) => x.holds);
  if (ok) return done(true);
  return done(false, way === 'recursion'
    ? bi(`Вы выбрали рекурсию, но функция \`${t.fn}\` не вызывает саму себя.`, `You chose recursion, but the function \`${t.fn}\` does not call itself.`)
    : bi(`Вы выбрали явный стек, но в функции \`${t.fn}\` нет цикла, который снимает разделы со стека методом \`.pop()\`.`, `You chose an explicit stack, but the function \`${t.fn}\` has no loop that takes sections off the stack with \`.pop()\`.`));
}

registerLayer({
  id: 'csintro.canvas',
  langs: ['python'],
  python: { canvas: CANVAS_PY },
  async collect(adapter): Promise<CanvasDrawing | null> {
    const ctx = { limits: limitsOf() };
    const d = await adapter.define(TAKE, ctx);
    if (!d.ok) return null;
    const r = await adapter.call(d.handle, '__canvas_take', [], ctx);
    adapter.release(d.handle);
    if (!r.ok) return null;
    const [segs, colours, cut] = toJS(r.value as Val) as [CanvasDrawing['segs'], string[], boolean];
    return { segs, colours, cut };
  },
  checks: { 'layer:csintro.canvas': canvasCheck, 'layer:csintro.way': wayCheck },
});
