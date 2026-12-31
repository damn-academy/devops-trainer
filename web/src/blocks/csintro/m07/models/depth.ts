// csintro.depth — «Стопка из тысячи кадров» (lesson 7.2). The function
// countdown(n) calls itself with n − 1 until n reaches 0. The stack of
// frames grows on the left; when it is too tall to draw, its middle folds
// into one block that says how many frames it hides. On the right a gauge
// shows the depth against Python's limit of 1000 frames
// (sys.getrecursionlimit()). The learner picks the starting number: 5 and
// 500 end normally, 2000 hits the limit even though the base case is there;
// the break removes the base case, and any start hits the limit.

import { bi, fmt, t } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import './m07-models.css';
import { el, line, rect, text, type Frame, type Scene } from '../../../deep/explainers/kit';

export const LIMIT = 1000;

export interface DState {
  start: number;
  /** Frames of countdown on the stack. */
  depth: number;
  phase: 'grow' | 'base' | 'unwind' | 'done' | 'stop';
  base: boolean;
}

export function depthRun(start: number, base: boolean): Frame<DState>[] {
  const fr: Frame<DState>[] = [];
  const st = (depth: number, phase: DState['phase']): DState => ({ start, depth, phase, base });
  const reach = base ? start + 1 : Infinity;
  fr.push({ id: 'd-0', focus: 'global', caption: fmt(bi('Программа вызывает countdown({s}). В стопке пока один кадр — кадр всей программы, а кадров функции ещё нет.', 'The program calls countdown({s}). The stack holds only one frame so far, the frame of the whole program, and no frames of the function yet.'), { s: start }), state: st(0, 'grow') });
  const steps = [1, 2, 3, 50, 500, 900].filter((d) => d < Math.min(reach, LIMIT));
  for (const d of steps) {
    const n = start - d + 1;
    fr.push({
      id: `d-${d}`,
      focus: 'stack',
      caption: d <= 3
        ? fmt(bi('Вызов countdown({n}): n не равно нулю, поэтому функция вызывает countdown({m}) и ждёт. Сверху ложится ещё один кадр, и кадров функции в стопке теперь {d}.', 'The call countdown({n}): n is not zero, so the function calls countdown({m}) and waits. One more frame goes on top, and the stack now holds {d} frames of the function.'), { n, m: n - 1, d })
        : fmt(bi('Кадров в стопке уже {d}. Все они ждут: ни один вызов не закончится, пока не закончится вызов над ним. Середину стопки схема сворачивает в один блок, иначе она не поместится.', 'The stack already holds {d} frames. All of them wait: no call can finish before the call above it finishes. The diagram folds the middle of the stack into one block, or it would not fit.'), { d }),
      state: st(d, 'grow'),
    });
  }
  if (reach <= LIMIT - 3) {
    fr.push({ id: 'base', focus: 'stack', caption: fmt(bi('Вызов countdown(0) дошёл до базового случая: n равно нулю, и функция возвращается, никого не вызывая. Это самый верхний кадр, и в стопке их {d}.', 'The call countdown(0) has reached the base case: n is zero, and the function returns without calling anyone. This is the topmost frame, and the stack holds {d} of them.'), { d: reach }), state: st(reach, 'base') });
    if (reach > 3) fr.push({ id: 'unwind', focus: 'stack', caption: bi('Теперь вызовы заканчиваются в обратном порядке: верхний кадр снимается, управление возвращается в кадр под ним, и тот тоже заканчивается. Стопка тает сверху вниз.', 'Now the calls finish in reverse order: the top frame comes off, control returns to the frame below it, and that one finishes too. The stack melts from the top down.'), state: st(Math.ceil(reach / 2), 'unwind') });
    fr.push({ id: 'done', focus: 'global', caption: fmt(bi('Все кадры функции сняты, и программа идёт дальше. Самой большой глубины рекурсии, {d} кадров, хватило с запасом: предел — около тысячи.', 'All the frames of the function are off, and the program goes on. The greatest recursion depth, {d} frames, fit easily: the limit is about a thousand.'), { d: reach }), state: st(0, 'done') });
    return fr;
  }
  fr.push({
    id: 'stop',
    focus: 'gauge',
    caption: base
      ? fmt(bi('Базовый случай в функции есть, но до него {r} вызовов, а стопка вмещает около тысячи кадров. На тысячном кадре Python останавливает программу, хотя рекурсия написана верно.', 'The function has a base case, but it is {r} calls away, and the stack holds about a thousand frames. At the thousandth frame Python stops the program, although the recursion is written correctly.'), { r: reach })
      : bi('Базового случая нет: countdown вызывает себя и при нуле, и при отрицательных числах. Стопка растёт, пока не дойдёт до предела, и тогда Python останавливает программу.', 'There is no base case: countdown calls itself at zero and at negative numbers too. The stack grows until it reaches the limit, and then Python stops the program.'),
    state: st(LIMIT, 'stop'),
    stop: { tool: 'RecursionError: maximum recursion depth exceeded', note: bi('Предел возвращает `sys.getrecursionlimit()`, в Python он по умолчанию равен 1000. В эту тысячу входят и кадры самого Python, поэтому кадров вашей функции помещается чуть меньше.', '`sys.getrecursionlimit()` returns the limit, which is 1000 by default in Python. The thousand includes Python’s own frames, so slightly fewer frames of your function fit.') },
  });
  return fr;
}

export const depthScene: Scene<DState> = {
  id: 'csintro.depth',
  title: bi('Стопка из тысячи кадров', 'A stack of a thousand frames'),
  summary: bi(
    'Слева стопка кадров функции countdown(n), которая вызывает countdown(n − 1), пока n не станет нулём. Нижний кадр принадлежит всей программе, верхний работает сейчас, а середину высокой стопки схема сворачивает в серый блок. Справа шкала глубины с красной чертой предела в 1000 кадров.',
    'On the left is the stack of frames of countdown(n), which calls countdown(n − 1) until n becomes zero. The bottom frame belongs to the whole program, the top one is running now, and the diagram folds the middle of a tall stack into a grey block. On the right is a depth gauge with the red line of the limit at 1000 frames.',
  ),
  legend: [
    { cls: 'box-warn', text: bi('кадр, который работает сейчас', 'the frame running now') },
    { cls: 'box-zombie', text: bi('свёрнутая середина стопки', 'the folded middle of the stack') },
  ],
  knobs: [
    { id: 'start', label: bi('С какого числа начинается отсчёт: countdown(…)', 'Which number the countdown starts from: countdown(…)'), kind: 'choice', default: '5', options: [
      { id: '5', label: bi('5', '5') },
      { id: '500', label: bi('500', '500') },
      { id: '2000', label: bi('2000', '2000') },
    ] },
  ],
  breaks: [{ id: 'nobase', label: bi('Убрать базовый случай: строку «if n == 0: return»', 'Take the base case away: the line “if n == 0: return”') }],
  asks: [
    {
      id: 'deep',
      prompt: bi('Базовый случай на месте. Отсчёт начинается с 2000. Чем закончится программа?', 'The base case is in place. The countdown starts from 2000. How will the program end?'),
      options: [
        { id: 'error', text: bi('Ошибкой RecursionError, хотя базовый случай есть', 'With RecursionError, although there is a base case') },
        { id: 'ok', text: bi('Нормально: отсчёт дойдёт до нуля', 'Normally: the countdown will reach zero') },
        { id: 'slow', text: bi('Нормально, только дольше, чем с 500', 'Normally, only slower than from 500') },
      ],
      trigger: (c, _p, broken) => c.kind === 'param' && c.id === 'start' && c.value === '2000' && !broken?.has('nobase'),
      resolve: (f) => (f.some((x) => x.stop) ? 'error' : 'ok'),
      why: bi('До нуля 2001 вызов, и все их кадры должны лежать в стопке одновременно, а она вмещает около тысячи. Предел ограничивает глубину рекурсии, а не время работы.', 'Zero is 2001 calls away, and all their frames have to be on the stack at once, while it holds about a thousand. The limit bounds the recursion depth, not the running time.'),
    },
  ],
  cards: {
    global: { title: bi('Кадр программы', 'The program’s frame'), what: bi('Нижний кадр стопки с именами всей программы. Он лежит в стопке, пока работает программа.', 'The bottom frame of the stack with the names of the whole program. It stays on the stack while the program runs.'), who: bi('Python, когда запускает программу.', 'Python, when it starts the program.') },
    stack: { title: bi('Кадры countdown', 'The frames of countdown'), what: bi('По кадру на каждый начатый и ещё не законченный вызов countdown, у каждого своё n. Глубина рекурсии — число таких кадров.', 'One frame for each call of countdown that has started and not yet finished, each with its own n. The recursion depth is the number of such frames.'), who: bi('Каждый вызов countdown(n − 1) кладёт новый кадр сверху.', 'Each call countdown(n − 1) puts a new frame on top.') },
    gauge: { title: bi('Шкала глубины', 'The depth gauge'), what: bi('Сколько кадров функции лежит в стопке сейчас, и где проходит предел: 1000, значение `sys.getrecursionlimit()` по умолчанию.', 'How many frames of the function are on the stack now, and where the limit lies: 1000, the default value of `sys.getrecursionlimit()`.'), who: bi('Предел задаёт Python; функция `sys.setrecursionlimit()` может его изменить.', 'Python sets the limit; the function `sys.setrecursionlimit()` can change it.') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 470 } : { w: 860, h: 400 }),
  run: (p, broken) => depthRun(Number(p.start ?? 5), !broken.has('nobase')),
  draw(g, f, v) {
    const st = f.state;
    const narrow = v.narrow;
    const x = 30, w = narrow ? 230 : 380, rowH = 30, bottom = narrow ? 430 : 370;
    g.append(el('global', depthScene, '', rect(x, bottom - rowH, w, rowH - 4, 'box-kernel', 4), text(x + 10, bottom - rowH + 17, t(bi('программа', 'the program')), 'dx-small')));
    const rows: { label: string; cls: string }[] = [];
    const nOf = (d: number) => st.start - d + 1;
    const lab = (d: number) => `countdown(${nOf(d)})`;
    if (st.depth > 0) {
      if (st.depth <= 7) for (let d = 1; d <= st.depth; d++) rows.push({ label: lab(d), cls: d === st.depth ? 'box-warn' : 'box-proc' });
      else {
        for (let d = 1; d <= 2; d++) rows.push({ label: lab(d), cls: 'box-proc' });
        rows.push({ label: t(fmt(bi('… ещё {k} кадров …', '… {k} more frames …'), { k: st.depth - 5 })), cls: 'box-zombie' });
        for (let d = st.depth - 2; d <= st.depth; d++) rows.push({ label: lab(d), cls: d === st.depth ? (st.phase === 'stop' ? 'box-err' : 'box-warn') : 'box-proc' });
      }
    }
    const stack = el('stack', depthScene, '');
    rows.forEach((r, i) => {
      const y = bottom - rowH * (i + 2);
      stack.append(rect(x, y, w, rowH - 4, r.cls, 4), text(x + 10, y + 17, r.label, 'dx-small dx-mono'));
    });
    g.append(stack);
    // the gauge
    const gx = narrow ? 300 : 560, gTop = 30, gH = bottom - gTop - 10;
    const fill = Math.min(1, st.depth / LIMIT);
    g.append(el('gauge', depthScene, '',
      rect(gx, gTop, 36, gH, 'box', 4),
      rect(gx + 2, gTop + gH * (1 - fill), 32, Math.max(1, gH * fill - 2), st.phase === 'stop' ? 'box-err' : 'box-ok', 3),
      line([gx - 8, gTop], [gx + 44, gTop], 'wire-err'),
      text(gx + 50, gTop + 4, t(bi('предел 1000', 'limit 1000')), 'dx-small'),
      text(gx + 50, Math.max(gTop + 24, gTop + gH * (1 - fill) + 4), t(fmt(bi('глубина {d}', 'depth {d}'), { d: st.depth })), 'dx-small dx-mono'),
    ));
  },
};
