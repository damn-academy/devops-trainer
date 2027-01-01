// csmath.m00.machine — «Машина-функция и её след» (lessons 0.3а, 0.3б and
// 0.4б). A box with a funnel on top and a tray below: the learner drops
// numbered balls into the funnel, the box applies its rule, the result rolls
// into the tray and, at the same moment, a point (input, output) appears on
// the small graph beside the box. A ball for which the rule makes no sense
// (the square root of a negative number, ln of a number ≤ 0) gets stuck in
// the funnel with a label saying why: this is how the domain appears. The
// toggle «Показать весь след» draws the whole graph the balls would trace.
// Lesson 0.3б mounts the machine with the rules kx + b and ax² + bx + c and
// their knobs; lesson 0.4б mounts it with the rule ln(1 + x) and the line
// y = x beside it, the marked preview of the linear approximation.

import { s } from '../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, line, path, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { applyRule, type MachineRule } from './logic';

export interface Ball {
  x: number;
  y: number | null;
}

export interface MachineState {
  rule: MachineRule;
  done: Ball[];
  current?: Ball;
}

const INPUTS: Record<string, number[]> = {
  line: [-3, -2, -1, 0, 1, 2, 3],
  root: [-4, -1, 0, 1, 4, 9],
  ln: [-1.5, -1, -0.5, -0.1, 0, 0.1, 0.5, 1, 2],
};
const inputKnob = (rule: string) => (rule === 'root' ? 'xroot' : rule === 'ln1p' ? 'xln' : 'xline');
const inputsOf = (rule: string) => (rule === 'root' ? INPUTS.root : rule === 'ln1p' ? INPUTS.ln : INPUTS.line);

const num = (v: number): Bi => {
  const s = String(Math.round(v * 1000) / 1000);
  return bi(s.replace('.', ',').replace('-', '−'), s.replace('-', '−'));
};

function ruleText(p: Params): Bi {
  const r = String(p.rule) as MachineRule;
  const k = Number(p.k), b = Number(p.b), qa = Number(p.qa), qb = Number(p.qb), qc = Number(p.qc);
  const sgn = (v: number) => (v < 0 ? `− ${Math.abs(v)}` : `+ ${v}`);
  if (r === 'line') return bi(`y = ${k}·x ${sgn(b)}`, `y = ${k}·x ${sgn(b)}`);
  if (r === 'square') return bi(`y = ${qa}·x² ${sgn(qb)}·x ${sgn(qc)}`, `y = ${qa}·x² ${sgn(qb)}·x ${sgn(qc)}`);
  if (r === 'root') return bi('y = √x', 'y = √x');
  return bi('y = ln(1 + x)', 'y = ln(1 + x)');
}

const rulePlain = (p: Params) => t(ruleText(p));

export function evalBall(p: Params, x: number): number | null {
  return applyRule(String(p.rule) as MachineRule, x, Number(p.k), Number(p.b), Number(p.qa), Number(p.qb), Number(p.qc));
}

/** Why a ball is stuck, in words. */
function stuckWhy(rule: string, x: number): Bi {
  if (rule === 'root') return fmt(bi('Квадратный корень из {x} не определён: нет числа, квадрат которого отрицателен.', 'The square root of {x} is undefined: no number has a negative square.'), { x: t(num(x)) });
  return fmt(bi('ln(1 + x) при x = {x} не определён: логарифм берут только от положительного числа, а 1 + x = {s}.', 'ln(1 + x) at x = {x} is undefined: the logarithm is taken only of a positive number, and 1 + x = {s}.'), { x: t(num(x)), s: t(num(1 + x)) });
}

export function machineRun(p: Params): Frame<MachineState>[] {
  const rule = String(p.rule) as MachineRule;
  const dropped = String(p.dropped ?? '').split(',').filter((s) => s !== '').map(Number);
  const frames: Frame<MachineState>[] = [
    {
      id: 'start',
      caption: fmt(
        bi('Машина пуста, и на графике рядом с ней пока нет ни одной точки. Правило машины записано на ящике: {r}. Выберите шарик и бросьте его в воронку.', 'The machine is empty, and so is the graph beside it. The machine’s rule is written on the box: {r}. Choose a ball and drop it into the funnel.'),
        { r: rulePlain(p) },
      ),
      focus: 'box',
      state: { rule, done: [] },
    },
  ];
  const done: Ball[] = [];
  dropped.forEach((x, i) => {
    const y = evalBall(p, x);
    const ball = { x, y };
    if (y === null) {
      frames.push({
        id: `drop-${i}`,
        caption: fmt(bi('Шарик {x} застрял в воронке. {why} Поэтому машина ничего не выдаёт, и на графике над числом {x} точки нет.', 'The ball {x} is stuck in the funnel. {why} So the machine gives nothing out, and the graph has no point above the number {x}.'), { x: t(num(x)), why: t(stuckWhy(rule, x)) }),
        focus: 'funnel',
        state: { rule, done: [...done], current: ball },
      });
    } else {
      done.push(ball);
      frames.push({
        id: `drop-${i}`,
        caption: fmt(bi('Шарик {x} прошёл через ящик: по правилу {r} получилось {y}. Результат скатился в лоток, а на графике появилась точка ({x}; {y}).', 'The ball {x} went through the box: the rule {r} gave {y}. The result rolled into the tray, and the point ({x}; {y}) appeared on the graph.'), { x: t(num(x)), y: t(num(y)), r: rulePlain(p) }),
        focus: 'graph',
        state: { rule, done: [...done], current: ball },
      });
    }
  });
  return frames;
}

/** The window of the small graph for a rule and its parameters. */
export function graphWindow(p: Params): { x: [number, number]; y: [number, number] } {
  const rule = String(p.rule);
  if (rule === 'root') return { x: [-5, 10], y: [-1, 4] };
  if (rule === 'ln1p') return { x: [-1.5, 2.5], y: [-2.5, 1.5] };
  const xs = Array.from({ length: 61 }, (_, i) => -4 + (8 * i) / 60);
  const ys = xs.map((x) => evalBall(p, x) ?? 0);
  let lo = Math.min(-2, ...ys), hi = Math.max(2, ...ys);
  lo = Math.max(lo, -20);
  hi = Math.min(hi, 20);
  return { x: [-4, 4], y: [Math.floor(lo), Math.ceil(hi)] };
}

const ALL = (p: Params) => inputsOf(String(p.rule)).join(',');

export const machineScene: Scene<MachineState> = {
  // Show first, act later: the walk plays by itself when the model comes into view (UX round of 31.12.2026).
  autoplay: true,
  id: 'csmath.m00.machine',
  title: bi('Машина-функция и её след', 'The function machine and its trace'),
  summary: bi(
    'Слева нарисован ящик с воронкой сверху и лотком снизу, и на ящике написано правило. Справа находится маленький график. Каждый шарик, брошенный в воронку, несёт число x; ящик применяет правило, результат y скатывается в лоток, и на графике появляется точка (x; y). Зелёная рамка у ящика означает, что шарик прошёл через него, а красная рамка означает, что шарик застрял, потому что для его числа правило не имеет смысла. Пунктир на графике показывает весь след, который оставили бы все возможные шарики.',
    'On the left is a box with a funnel on top and a tray below; the rule is written on the box. On the right is a small graph. Each ball dropped into the funnel carries a number x; the box applies the rule, the result y rolls into the tray, and the point (x; y) appears on the graph. A green frame around the box means the ball went through; a red one means it got stuck, because the rule makes no sense for its number. The dashed curve on the graph is the whole trace all possible balls would leave.',
  ),
  legend: [
    { cls: 'sw-run', text: bi('точка графика, то есть вход и выход шарика, который уже прошёл через ящик', 'a point of the graph: the input and output of a ball that has gone through the box') },
    { cls: 'sw-warn', text: bi('шарик, брошенный последним, и его точка', 'the ball dropped last and its point') },
    { cls: 'sw-err', text: bi('шарик, который застрял, потому что для его числа правило не имеет смысла', 'the ball is stuck: the rule makes no sense for its number') },
    { cls: 'sw-zombie', text: bi('пунктир показывает весь след правила, когда включён переключатель «Показать весь след»', 'dashed curve: the whole trace of the rule, when Show the whole trace is on') },
  ],
  knobs: [
    {
      id: 'rule',
      label: bi('Правило на ящике', 'The rule on the box'),
      kind: 'choice',
      default: 'line',
      options: [
        { id: 'line', label: bi('умножить на k и прибавить b', 'multiply by k and add b') },
        { id: 'square', label: bi('a·x² + b·x + c', 'a·x² + b·x + c') },
        { id: 'root', label: bi('квадратный корень', 'square root') },
      ],
      when: (p) => p.set !== 'ln',
    },
    { id: 'set', label: bi('Набор правил', 'Set of rules'), kind: 'choice', default: 'basic', hidden: true },
    { id: 'k', label: bi('Множитель k', 'Multiplier k'), kind: 'range', default: 2, min: -3, max: 3, step: 1, group: bi('Правило', 'The rule'), when: (p) => p.rule === 'line' },
    { id: 'b', label: bi('Слагаемое b', 'Added number b'), kind: 'range', default: 1, min: -4, max: 4, step: 1, group: bi('Правило', 'The rule'), when: (p) => p.rule === 'line' },
    { id: 'qa', label: bi('Коэффициент a при x²', 'Coefficient a of x²'), kind: 'range', default: 1, min: -2, max: 2, step: 1, group: bi('Правило', 'The rule'), when: (p) => p.rule === 'square' },
    { id: 'qb', label: bi('Коэффициент b при x', 'Coefficient b of x'), kind: 'range', default: 0, min: -4, max: 4, step: 1, group: bi('Правило', 'The rule'), when: (p) => p.rule === 'square' },
    { id: 'qc', label: bi('Свободный член c', 'Constant term c'), kind: 'range', default: 0, min: -4, max: 4, step: 1, group: bi('Правило', 'The rule'), when: (p) => p.rule === 'square' },
    { id: 'xline', label: bi('Число на шарике', 'The number on the ball'), kind: 'choice', default: '1', options: INPUTS.line.map((x) => ({ id: String(x), label: num(x) })), group: bi('Шарик', 'The ball'), when: (p) => p.rule === 'line' || p.rule === 'square' },
    { id: 'xroot', label: bi('Число на шарике', 'The number on the ball'), kind: 'choice', default: '4', options: INPUTS.root.map((x) => ({ id: String(x), label: num(x) })), group: bi('Шарик', 'The ball'), when: (p) => p.rule === 'root' },
    { id: 'xln', label: bi('Число на шарике', 'The number on the ball'), kind: 'choice', default: '0.5', options: INPUTS.ln.map((x) => ({ id: String(x), label: num(x) })), group: bi('Шарик', 'The ball'), when: (p) => p.rule === 'ln1p' },
    { id: 'trace', label: bi('Показать весь след', 'Show the whole trace'), kind: 'toggle', default: false, group: bi('График', 'The graph') },
    { id: 'diag', label: bi('Показать прямую y = x', 'Show the line y = x'), kind: 'toggle', default: false, group: bi('График', 'The graph'), when: (p) => p.rule === 'ln1p' },
    { id: 'dropped', label: bi('Брошенные шарики', 'Dropped balls'), kind: 'choice', default: '', hidden: true },
  ],
  actions: [
    { id: 'drop', label: bi('Бросить шарик', 'Drop the ball'), apply: (p) => ({ ...p, dropped: [...String(p.dropped ?? '').split(',').filter((s) => s !== ''), String(p[inputKnob(String(p.rule))])].join(',') }) },
    { id: 'all', label: bi('Бросить все шарики по очереди', 'Drop all the balls one by one'), apply: (p) => ({ ...p, dropped: ALL(p) }) },
    { id: 'clear', label: bi('Очистить график', 'Clear the graph'), apply: (p) => ({ ...p, dropped: '' }) },
  ],
  asks: [
    {
      id: 'negative-root',
      prompt: bi('На ящике правило «квадратный корень», а в воронку летит шарик с отрицательным числом. Что сделает машина?', 'The box has the rule “square root”, and a ball with a negative number flies into the funnel. What will the machine do?'),
      options: [
        { id: 'stuck', text: bi('Шарик застрянет, и точки на графике не будет', 'The ball will get stuck, and there will be no point on the graph') },
        { id: 'neg', text: bi('Выдаст отрицательное число того же размера', 'It will give a negative number of the same size') },
        { id: 'zero', text: bi('Выдаст ноль', 'It will give zero') },
      ],
      trigger: (c, p) => c.kind === 'action' && c.id === 'drop' && p.rule === 'root' && Number(p.xroot) < 0,
      resolve: (f) => (f[f.length - 1]?.state.current?.y === null ? 'stuck' : 'neg'),
      why: bi('Квадрат любого числа не меньше нуля, поэтому числа, квадрат которого равен −4, нет вовсе. Правило для такого входа не имеет смысла, и машина его не принимает: отрицательные числа не входят в область определения корня.', 'The square of any number is at least zero, so there is no number whose square is −4. The rule makes no sense for such an input, and the machine does not take it: negative numbers are outside the domain of the square root.'),
    },
    {
      id: 'line-point',
      prompt: bi('На ящике правило «умножить на 2 и прибавить 1», в воронку летит шарик 3. Где появится точка на графике?', 'The box has the rule “multiply by 2 and add 1”, and the ball 3 flies into the funnel. Where will the point appear on the graph?'),
      options: [
        { id: 'p37', text: bi('В точке (3; 7)', 'At the point (3; 7)') },
        { id: 'p73', text: bi('В точке (7; 3)', 'At the point (7; 3)') },
        { id: 'p38', text: bi('В точке (3; 8)', 'At the point (3; 8)') },
      ],
      trigger: (c, p) => c.kind === 'action' && c.id === 'drop' && p.rule === 'line' && Number(p.k) === 2 && Number(p.b) === 1 && Number(p.xline) === 3,
      resolve: (f) => {
        const b = f[f.length - 1]?.state.current;
        return b && b.y === 7 ? 'p37' : 'p38';
      },
      why: bi('Первая координата точки — вход, вторая — выход: 2·3 + 1 = 7, поэтому точка (3; 7). Порядок важен: точка (7; 3) означала бы, что на вход подали 7.', 'The first coordinate of the point is the input and the second is the output: 2·3 + 1 = 7, so the point is (3; 7). The order matters: the point (7; 3) would mean the input was 7.'),
    },
  ],
  cards: {
    funnel: { title: bi('Воронка', 'The funnel'), what: bi('Сюда попадает вход: шарик с числом x. Если для этого числа правило не имеет смысла, шарик застревает здесь и дальше не идёт.', 'The input arrives here: a ball with the number x. If the rule makes no sense for this number, the ball gets stuck here and goes no further.'), who: bi('Шарик выбираете вы ручкой «Число на шарике» и бросаете кнопкой «Бросить шарик».', 'You choose the ball with the knob The number on the ball and drop it with the button Drop the ball.'), whoLabel: bi('Кто бросает', 'Who drops it') },
    box: { title: bi('Ящик с правилом', 'The box with the rule'), what: bi('Ящик делает с числом одно и то же действие, записанное на нём. Для каждого допустимого входа выход только один: бросьте тот же шарик дважды, и выйдет то же число.', 'The box does one and the same thing to the number, the thing written on it. For every allowed input there is exactly one output: drop the same ball twice and the same number comes out.'), who: bi('Правило задаёте вы ручкой «Правило на ящике» и ручками коэффициентов.', 'You set the rule with the knob The rule on the box and the coefficient knobs.'), whoLabel: bi('Кто задаёт', 'Who sets it') },
    tray: { title: bi('Лоток', 'The tray'), what: bi('Сюда скатывается выход y, число, которое дал ящик.', 'The output y rolls in here: the number the box gave.'), who: bi('Лоток заполняет сам ящик.', 'The box itself fills the tray.'), whoLabel: bi('Кто заполняет', 'Who fills it') },
    graph: { title: bi('График', 'The graph'), what: bi('Каждая точка графика — пара (вход; выход) одного шарика: по горизонтали отложено x, по вертикали y. Чем больше шариков брошено, тем яснее видна линия, по которой лежат точки.', 'Every point of the graph is the pair (input; output) of one ball: x runs horizontally and y vertically. The more balls are dropped, the clearer the line the points lie on.'), who: bi('Точки ставит машина, когда шарик проходит через ящик. Переключатель «Показать весь след» рисует линию целиком.', 'The machine puts the points when a ball goes through the box. The switch Show the whole trace draws the whole line.'), whoLabel: bi('Кто рисует', 'Who draws it') },
  },
  size: (n) => (n ? { w: 380, h: 560 } : { w: 860, h: 340 }),
  run: (p) => machineRun(p),
  draw(g, f, v) {
    const n = v.narrow;
    const p = v.p;
    const st = f.state;
    const cur = st.current;
    const stuck = !!cur && cur.y === null;
    // funnel
    const fx = n ? 190 : 150;
    g.append(el('funnel', machineScene, stuck ? 'dx-focus' : '', path(`M${fx - 70} 30 L${fx + 70} 30 L${fx + 18} 90 L${fx - 18} 90 Z`, stuck ? 'box-err' : 'box'), text(fx, 22, t(bi('воронка: вход x', 'funnel: input x')), 'dx-small dx-muted', 0, 'middle')));
    if (cur) {
      const by = stuck ? 70 : 60;
      g.append(s0(fx, by, t(num(cur.x)), stuck ? 'box-err' : 'box-warn'));
      if (stuck) g.append(text(fx, 110, t(bi('застрял', 'stuck')), 'dx-small dx-errt', 0, 'middle'));
    }
    // box
    g.append(el('box', machineScene, f.focus === 'box' ? 'dx-focus' : '', rect(fx - 90, 120, 180, 70, stuck ? 'box-err' : cur ? 'box-ok' : 'box-proc', 8), text(fx, 150, t(ruleText(p)), 'dx-big dx-mono', 0, 'middle'), text(fx, 174, t(bi('ящик с правилом', 'box with the rule')), 'dx-small dx-muted', 0, 'middle')));
    // tray
    g.append(el('tray', machineScene, '', path(`M${fx - 70} 230 L${fx + 70} 230 L${fx + 60} 270 L${fx - 60} 270 Z`, 'box'), text(fx, 290, t(bi('лоток: выход y', 'tray: output y')), 'dx-small dx-muted', 0, 'middle')));
    if (cur && cur.y !== null) g.append(s0(fx, 250, t(num(cur.y)), 'box-ok'));
    // graph
    const W = graphWindow(p);
    const gx = n ? 30 : 420, gy = n ? 320 : 30, gw = n ? 320 : 400, gh = n ? 220 : 280;
    const X = (x: number) => gx + ((x - W.x[0]) / (W.x[1] - W.x[0])) * gw;
    const Y = (y: number) => gy + gh - ((y - W.y[0]) / (W.y[1] - W.y[0])) * gh;
    const graph = el('graph', machineScene, f.focus === 'graph' ? 'dx-focus' : '', rect(gx, gy, gw, gh, 'box', 4));
    if (W.y[0] <= 0 && W.y[1] >= 0) graph.append(line([gx, Y(0)], [gx + gw, Y(0)], 'wire-thin'));
    if (W.x[0] <= 0 && W.x[1] >= 0) graph.append(line([X(0), gy], [X(0), gy + gh], 'wire-thin'));
    graph.append(text(gx + gw - 4, (W.y[0] <= 0 && W.y[1] >= 0 ? Y(0) : gy + gh) - 4, 'x', 'dx-small dx-muted', 0, 'end'));
    graph.append(text((W.x[0] <= 0 && W.x[1] >= 0 ? X(0) : gx) + 4, gy + 12, 'y', 'dx-small dx-muted'));
    graph.append(text(gx + 4, gy + gh - 4, `x: ${W.x[0]}…${W.x[1]}, y: ${W.y[0]}…${W.y[1]}`, 'dx-small dx-muted'));
    if (p.trace) {
      let d = '';
      let pen = false;
      for (let i = 0; i <= 200; i++) {
        const x = W.x[0] + ((W.x[1] - W.x[0]) * i) / 200;
        const y = evalBall(p, x);
        if (y === null || y < W.y[0] - 1 || y > W.y[1] + 1 || !Number.isFinite(y)) {
          pen = false;
          continue;
        }
        d += `${pen ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(Math.max(W.y[0], Math.min(W.y[1], y))).toFixed(1)}`;
        pen = true;
      }
      graph.append(path(d, 'wire-dash'));
    }
    if (p.rule === 'ln1p' && p.diag) {
      const a = Math.max(W.x[0], W.y[0]), b = Math.min(W.x[1], W.y[1]);
      graph.append(line([X(a), Y(a)], [X(b), Y(b)], 'line-high'));
      graph.append(text(X(b) - 4, Y(b) + 14, 'y = x', 'dx-small', 0, 'end'));
    }
    for (const b of st.done) {
      if (b.y === null || b.y < W.y[0] || b.y > W.y[1]) continue;
      const isCur = cur === b || (cur && cur.x === b.x && cur.y === b.y);
      graph.append(s('circle', { cx: X(b.x), cy: Y(b.y), r: isCur ? 6 : 4.5, class: isCur ? 'fill-warn' : 'fill-ok' }));
    }
    if (stuck && cur) graph.append(line([X(cur.x), gy], [X(cur.x), gy + gh], 'wire-err'));
    g.append(graph);
    if (!n && cur && cur.y !== null && cur.y >= W.y[0] && cur.y <= W.y[1]) g.append(line([fx + 70, 250], [X(cur.x), Y(cur.y)], 'wire-dash'));
  },
  delta(prev, next, c) {
    if (c.kind === 'param' && ['rule', 'k', 'b', 'qa', 'qb', 'qc'].includes(c.id)) return bi('Правило на ящике изменилось, поэтому машина заново пропустила все брошенные шарики, и точки графика легли по-новому.', 'The rule on the box has changed, so the machine ran all the dropped balls again, and the points of the graph moved.');
    if (c.kind === 'param' && c.id === 'trace') return next.length && c.value ? bi('На графике появился пунктир: так легли бы точки всех возможных шариков.', 'A dashed curve appeared on the graph: this is where the points of all possible balls would lie.') : bi('Пунктир убран, остались только точки брошенных шариков.', 'The dashed curve is gone; only the points of the dropped balls remain.');
    if (c.kind === 'action' && c.id === 'clear') return bi('График очищен: машина готова к новым шарикам.', 'The graph is cleared: the machine is ready for new balls.');
    void prev;
    return null;
  },
  jump: (c, frames) => (c.kind === 'action' && c.id === 'drop' ? frames.length - 1 : c.kind === 'action' && c.id === 'all' ? 1 : undefined),
  done: bi('Переключите правило на квадратный корень и бросьте шарик −4, а потом включите «Показать весь след»: линия начинается там же, где начинается область, в которой правило имеет смысл.', 'Switch the rule to the square root and drop the ball −4, then turn on Show the whole trace: the line starts exactly where the region in which the rule makes sense starts.'),
};


/** A ball with a number on it. */
function s0(x: number, y: number, label: string, cls: string): SVGGElement {
  const g = s('g', {}) as SVGGElement;
  g.append(s('circle', { cx: x, cy: y, r: 15, class: cls }));
  g.append(text(x, y + 4, label, 'dx-small dx-mono', 0, 'middle'));
  return g;
}
