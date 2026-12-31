// csintro.turnstile — «Счётчик турникета» (plan, module 5, lesson 5.4). A
// queue of people stands at the turnstile of the tram depot; each pass of
// the `while` loop lets one person through, and the counter over the
// turnstile is the name `i` of the program on the left. The learner changes
// the size of the queue and the first value of the counter, and two
// switches break the program: `<` instead of `<=` leaves the last person
// outside, and a forgotten `i = i + 1` makes the loop endless.

import { bi, fmt, pluralRu, t, type Bi } from '../../../core/i18n';
import { el, line, mover, rect, text, type Frame, type Params, type Pt, type Scene } from '../../deep/explainers/kit';

export interface TS {
  /** The code line that runs in this frame (1–5), or 0. */
  line: number;
  nSet: boolean;
  i: number | null;
  /** Numbers of the people still waiting, the first is next to the turnstile. */
  queue: number[];
  /** Numbers of the people who have passed, in the order they passed. */
  passed: number[];
  /** Turns of the turnstile with nobody in it. */
  idle: number;
  /** What the program has printed so far. */
  out: string[];
  /** The condition as Python evaluated it in this frame. */
  cond: { left: number; right: number; holds: boolean } | null;
  /** The person (or the empty turn) moving through the turnstile in this frame. */
  moving: number | 'idle' | null;
  /** The comparison in the loop condition and whether the body still has i = i + 1 (the faults of this run). */
  op: '<' | '<=';
  step: boolean;
}

const MAX_ROUNDS_ENDLESS = 3;

/** Number words for the captions: «4 человека», «5 раз», "1 person". */
const W = (n: number) => ({
  ppl: pluralRu(n, ['человек', 'человека', 'человек']),
  times: pluralRu(n, ['раз', 'раза', 'раз']),
  nums: pluralRu(n, ['число', 'числа', 'чисел']),
  people: n === 1 ? 'person' : 'people',
  etimes: n === 1 ? 'time' : 'times',
  numbers: n === 1 ? 'number' : 'numbers',
});

function opOf(broken: Set<string>): '<' | '<=' {
  return broken.has('strict') ? '<' : '<=';
}

export function turnstileRun(p: Params, broken: Set<string>): Frame<TS>[] {
  const n = Number(p.n ?? 4);
  const start = Number(p.start ?? 1);
  const op = opOf(broken);
  const step = !broken.has('nostep');
  const frames: Frame<TS>[] = [];
  let st: TS = { line: 0, nSet: false, i: null, queue: Array.from({ length: n }, (_, k) => k + 1), passed: [], idle: 0, out: [], cond: null, moving: null, op, step };
  const push = (id: string, caption: Bi, focus: string, patch: Partial<TS>, stop?: Frame<TS>['stop']) => {
    st = { ...st, cond: null, moving: null, ...patch };
    frames.push({ id, caption, focus, state: st, ...(stop ? { stop } : {}) });
  };
  push('n', fmt(bi(
    'Первая строка создаёт имя n и связывает его с числом {n}: столько человек стоит в очереди к турникету.',
    'The first line creates the name n and binds it to the number {n}: that is how many people stand in the queue to the turnstile.'), { n }), 'code', { line: 1, nSet: true });
  push('i', fmt(bi(
    'Вторая строка создаёт счётчик i со значением {s}. Счётчик висит над турникетом, и программа будет сравнивать его с n перед каждым проходом.',
    'The second line creates the counter i with the value {s}. The counter hangs over the turnstile, and the program will compare it with n before every pass.'), { s: start }), 'counter', { line: 2, i: start });
  let i = start;
  let round = 0;
  const holds = (x: number) => (op === '<' ? x < n : x <= n);
  while (holds(i)) {
    round++;
    if (!step && round > n + MAX_ROUNDS_ENDLESS) {
      push('stop', fmt(bi(
        'Python в {k}-й раз проверяет условие {i} {op} {n}, и оно снова истинно: счётчик i не меняется, поэтому условие никогда не станет ложным. Программу останавливает ограничение времени, а не она сама.',
        'Python checks the condition {i} {op} {n} for the {k}th time, and it is true again: the counter i does not change, so the condition will never become false. The time limit stops the program, not the program itself.'), { k: round, i, op, n }),
      'cond', { line: 3, cond: { left: i, right: n, holds: true } },
      { tool: 'Python', note: bi('Программа превысила ограничение времени: цикл while повторяется бесконечно, потому что в его теле нет строки i = i + 1.', 'The program ran over its time limit: the while loop repeats forever, because its body has no line i = i + 1.') });
      return frames;
    }
    push(`check-${round}`, fmt(bi(
      'Python проверяет условие цикла: {i} {op} {n} истинно, поэтому он выполняет тело цикла ещё раз и турникет открывается.',
      'Python checks the loop condition: {i} {op} {n} is true, so it runs the body of the loop once more and the turnstile opens.'), { i, op, n }), 'cond', { line: 3, cond: { left: i, right: n, holds: true } });
    if (st.queue.length) {
      const who = st.queue[0];
      const cap = fmt(bi(
        'Строка print(i) печатает {i}, и через турникет проходит человек с номером {who}, который стоял в очереди первым.',
        'The line print(i) prints {i}, and person number {who}, who stood first in the queue, goes through the turnstile.'), { i, who });
      push(`pass-${round}`, cap, 'turnstile',
      { line: 4, queue: st.queue.slice(1), passed: [...st.passed, who], out: [...st.out, String(i)], moving: who });
    } else {
      push(`pass-${round}`, fmt(bi(
        'Строка print(i) печатает {i}, турникет поворачивается, но очередь уже пуста: программа насчитала прохожего, которого не было.',
        'The line print(i) prints {i}, the turnstile turns, but the queue is already empty: the program has counted a passer-by who was not there.'), { i }), 'turnstile',
      { line: 4, idle: st.idle + 1, out: [...st.out, String(i)], moving: 'idle' });
    }
    if (step) {
      i += 1;
      push(`inc-${round}`, fmt(bi(
        'Строка i = i + 1 берёт старое значение счётчика, прибавляет единицу и связывает имя i с числом {i}. Счётчик над турникетом показывает {i}.',
        'The line i = i + 1 takes the old value of the counter, adds one and binds the name i to the number {i}. The counter over the turnstile shows {i}.'), { i }), 'counter', { line: 5, i });
    }
  }
  push('check-end', fmt(bi(
    'Python проверяет условие ещё раз: {i} {op} {n} ложно, поэтому он пропускает тело цикла и переходит к строке после него. Турникет закрывается.',
    'Python checks the condition once more: {i} {op} {n} is false, so it skips the body of the loop and goes on to the line after it. The turnstile closes.'), { i, op, n }), 'cond', { line: 3, cond: { left: i, right: n, holds: false } });
  const left = st.queue.length;
  if (left) {
    push('end', fmt(bi(
      'Цикл закончился, а у турникета остался {left} {lppl} из {n}. Условие i {op} {n} стало ложным на значении {i}, хотя последний пассажир ещё не прошёл, и цикл закончился на один проход раньше, чем нужно.',
      'The loop has ended, and {left} of {n} {people} {are} still at the turnstile. The condition i {op} {n} became false at the value {i}, although the last passenger had not passed yet, so the loop ended one pass too early.'), { left, n, op, i, lppl: W(left).ppl, people: W(n).people, are: left === 1 ? 'is' : 'are' }), 'queue', {},
    { tool: `while i ${op} n`, note: bi('Последний человек остался в очереди перед турникетом: условие i < n ложно уже тогда, когда i равно n.', 'The last person stayed in the queue in front of the turnstile: the condition i < n is already false when i equals n.') });
  } else if (st.idle) {
    push('end', fmt(bi(
      'Цикл закончился: прошли все {n} {ppl}, но тело цикла выполнилось {r} {rt}, на один раз больше, чем людей в очереди, и программа напечатала лишнее число. Счётчик начался с нуля, а условие <= пропускает и само значение n.',
      'The loop has ended: all {n} {people} have passed, but the body ran {r} times, once more than there are people, and the program printed an extra number. The counter started at zero, and the condition <= lets the value n itself through as well.'), { n, r: round, ppl: W(n).ppl, rt: W(round).times, people: W(n).people }), 'out', {},
    { tool: `while i ${op} n`, note: bi('Турникет повернулся вхолостую: цикл выполнился на один раз больше, чем людей в очереди.', 'The turnstile turned with nobody in it: the loop ran once more than there are people in the queue.') });
  } else {
    push('end', fmt(bi(
      'Цикл закончился: через турникет прошли все {n} {ppl}, тело цикла выполнилось ровно {n} {times}, и программа напечатала {n} {nums}.',
      'The loop has ended: all {n} {people} have gone through the turnstile, the body ran {n} {etimes}, and the program printed {n} {numbers}.'), { n, ...W(n) }), 'passed', {});
  }
  return frames;
}

/** How the run ended: everybody passed exactly once, someone stayed, or the turnstile turned with nobody in it. */
export function outcome(frames: Frame<TS>[]): 'all' | 'one-less' | 'one-more' | 'endless' {
  const last = frames[frames.length - 1];
  if (last.id === 'stop') return 'endless';
  if (last.state.queue.length) return 'one-less';
  if (last.state.idle) return 'one-more';
  return 'all';
}

const ASK_OPTIONS = [
  { id: 'all', text: bi('Пройдут все, каждый по одному разу', 'Everybody passes, each person once') },
  { id: 'one-less', text: bi('Пройдут все, кроме последнего', 'Everybody except the last person passes') },
  { id: 'one-more', text: bi('Пройдут все, и турникет повернётся ещё раз вхолостую', 'Everybody passes, and the turnstile turns once more with nobody in it') },
  { id: 'endless', text: bi('Турникет не остановится никогда', 'The turnstile never stops') },
];

function codeLines(p: Params, st: TS): string[] {
  return [`n = ${Number(p.n ?? 4)}`, `i = ${Number(p.start ?? 1)}`, `while i ${st.op} n:`, '    print(i)', st.step ? '    i = i + 1' : '    # i = i + 1'];
}

const LAYOUT = (narrow: boolean) => (narrow
  ? { code: [20, 20] as Pt, cw: 340, n: [70, 236] as Pt, counter: [190, 236] as Pt, cond: [310, 236] as Pt, ty: 360, tx: 190, gap: 26, out: [20, 430] as Pt, ow: 340, oh: 190 }
  : { code: [20, 20] as Pt, cw: 290, n: [470, 70] as Pt, counter: [600, 70] as Pt, cond: [740, 70] as Pt, ty: 300, tx: 600, gap: 34, out: [20, 200] as Pt, ow: 290, oh: 160 });

export const turnstileScene: Scene<TS> = {
  id: 'csintro.turnstile',
  title: bi('Счётчик турникета', 'The turnstile counter'),
  summary: bi(
    'Слева на схеме программа депо, а справа турникет и очередь к нему. Каждый проход цикла while пропускает через турникет одного человека, а счётчик над турникетом показывает значение имени i из программы. Перед каждым проходом Python сравнивает счётчик с n, и от этого сравнения зависит, сколько людей пройдёт.',
    'On the left is the depot program, on the right the turnstile and the queue to it. Each pass of the while loop lets one person through the turnstile, and the counter over the turnstile is the name i from the program. Before every pass Python compares the counter with n, and this comparison decides how many people get through.'),
  legend: [
    { cls: 'sw-run', text: bi('строка, которая выполняется сейчас', 'the line that runs now') },
    { cls: 'sw-ok', text: bi('человек, который прошёл через турникет', 'a person who has gone through the turnstile') },
    { cls: 'sw-err', text: bi('лишний поворот турникета или человек, оставшийся в очереди', 'an extra turn of the turnstile or a person left in the queue') },
  ],
  knobs: [
    { id: 'n', label: bi('Людей в очереди (n)', 'People in the queue (n)'), kind: 'range', default: 4, min: 1, max: 6, step: 1 },
    { id: 'start', label: bi('Первое значение счётчика (i)', 'First value of the counter (i)'), kind: 'choice', default: '1', options: [{ id: '1', label: bi('i = 1', 'i = 1') }, { id: '0', label: bi('i = 0', 'i = 0') }] },
  ],
  breaks: [
    { id: 'strict', label: bi('Условие i < n вместо i <= n', 'The condition i < n instead of i <= n') },
    { id: 'nostep', label: bi('Из программы пропала строка i = i + 1', 'The line i = i + 1 is missing from the program') },
  ],
  exclusiveBreaks: bi('Программа без поломок', 'The program without faults'),
  asks: [
    {
      id: 'strict',
      prompt: bi('В условии цикла теперь стоит < вместо <=. Сколько людей пройдёт через турникет?', 'The loop condition now has < instead of <=. How many people will go through the turnstile?'),
      options: ASK_OPTIONS,
      trigger: (c) => c.kind === 'break' && c.id === 'strict' && c.on,
      resolve: (f) => outcome(f),
      why: bi('Условие i < n ложно уже тогда, когда i равно n, поэтому проход с номером n не выполняется и последний человек остаётся в очереди.', 'The condition i < n is already false when i equals n, so the pass number n never runs and the last person stays in the queue.'),
    },
    {
      id: 'start',
      prompt: bi('Счётчик теперь начинается с нуля, а условие осталось i <= n. Что будет с очередью?', 'The counter now starts at zero, and the condition is still i <= n. What happens to the queue?'),
      options: ASK_OPTIONS,
      trigger: (c, _p, broken) => c.kind === 'param' && c.id === 'start' && c.value === '0' && !broken?.size,
      resolve: (f) => outcome(f),
      why: bi('От 0 до n включительно счётчик принимает n + 1 значение, поэтому тело цикла выполнится на один раз больше, чем людей в очереди.', 'From 0 to n inclusive there are n + 1 values, so the body of the loop runs once more than there are people in the queue.'),
    },
    {
      id: 'nostep',
      prompt: bi('Из тела цикла пропала строка i = i + 1. Что будет с турникетом?', 'The line i = i + 1 has gone from the body of the loop. What happens to the turnstile?'),
      options: ASK_OPTIONS,
      trigger: (c) => c.kind === 'break' && c.id === 'nostep' && c.on,
      resolve: (f) => outcome(f),
      why: bi('Условие проверяет i, а i больше никто не меняет. Раз условие было истинным в первый раз, оно останется истинным всегда.', 'The condition checks i, and nothing changes i any more. Since the condition was true the first time, it stays true for ever.'),
    },
  ],
  cards: {
    code: { title: bi('Программа депо', 'The depot program'), what: bi('Программа депо состоит из пяти строк на Python: имя n хранит длину очереди, счётчик i считает проходы, а цикл while повторяет свои две строки, пока условие истинно.', 'Five lines of Python: the name n holds the length of the queue, the counter i counts the passes, and the while loop repeats its two lines while the condition is true.'), who: bi('Подсвеченная строка выполняется сейчас.', 'The highlighted line runs now.'), whoLabel: bi('Как читать', 'How to read it') },
    n: { title: 'n', what: bi('Имя n связано с числом людей в очереди. Программа его не меняет, и оно служит границей для счётчика.', 'A name bound to the number of people in the queue. The program never changes it; it is the limit for the counter.'), who: bi('Строка 1: n = …', 'Line 1: n = …'), whoLabel: bi('Где в программе', 'Where in the program') },
    counter: { title: bi('Счётчик i', 'The counter i'), what: bi('Имя i связано с номером текущего прохода. После каждого прохода строка i = i + 1 связывает его с числом на единицу больше.', 'The name i, bound to the number of the current pass. After every pass the line i = i + 1 binds it to a number one larger.'), who: bi('Строки 2 и 5', 'Lines 2 and 5'), whoLabel: bi('Где в программе', 'Where in the program') },
    cond: { title: bi('Условие цикла', 'The loop condition'), what: bi('Условие сравнивает счётчик с n. Python вычисляет его перед каждым проходом: True открывает турникет ещё раз, False заканчивает цикл.', 'The comparison of the counter with n. Python evaluates it before every pass: True opens the turnstile once more, False ends the loop.'), who: bi('Строка 3: while …', 'Line 3: while …'), whoLabel: bi('Где в программе', 'Where in the program') },
    turnstile: { title: bi('Турникет', 'The turnstile'), what: bi('Один поворот турникета соответствует одному выполнению тела цикла. Если в очереди никого нет, турникет поворачивается вхолостую.', 'One turn of the turnstile is one run of the loop body. If nobody is in the queue, the turnstile turns with nobody in it.'), who: bi('Строка 4: print(i)', 'Line 4: print(i)'), whoLabel: bi('Где в программе', 'Where in the program') },
    queue: { title: bi('Очередь', 'The queue'), what: bi('В очереди стоят люди, которые ждут прохода, и число на каждом человеке показывает его место в очереди.', 'The people waiting to pass. The number on each is their place in the queue.'), who: bi('Её длину задаёт n', 'Its length is set by n'), whoLabel: bi('Где в программе', 'Where in the program') },
    passed: { title: bi('Прошедшие', 'Those who passed'), what: bi('Здесь стоят люди, которые уже прошли через турникет, в том порядке, в каком проходили.', 'The people who have gone through the turnstile, in the order they passed.'), who: bi('Каждого пропустил один проход цикла', 'Each was let through by one pass of the loop'), whoLabel: bi('Где в программе', 'Where in the program') },
    out: { title: bi('Вывод программы', 'Output of the program'), what: bi('Здесь собраны числа, которые напечатала строка print(i), по одному на каждый проход цикла. Сколько чисел здесь, столько раз выполнилось тело цикла.', 'The numbers printed by the line print(i), one for each pass of the loop. There are as many numbers here as the body of the loop ran.'), who: bi('Строка 4', 'Line 4'), whoLabel: bi('Где в программе', 'Where in the program') },
  },
  size: (n) => (n ? { w: 380, h: 640 } : { w: 860, h: 380 }),
  run: (p, broken) => turnstileRun(p, broken),
  draw(g, f, v) {
    const L = LAYOUT(v.narrow);
    const st = f.state;
    const lines = codeLines(v.p, st);
    const [cx, cy] = L.code;
    const code = el('code', turnstileScene, '', rect(cx, cy, L.cw, 150, 'box', 8), text(cx + 12, cy + 18, t(bi('программа', 'program')), 'dx-small dx-muted'));
    lines.forEach((ln, k) => {
      const y = cy + 42 + k * 22;
      if (st.line === k + 1) code.append(rect(cx + 6, y - 15, L.cw - 12, 21, 'box-proc', 4));
      code.append(text(cx + 14, y, `${k + 1}  ${ln}`, `dx-mono${ln.includes('#') ? ' dx-muted' : ''}`));
    });
    g.append(code);
    // n, the counter and the condition
    const box = (id: string, [x, y]: Pt, title: string, value: string, cls: string) =>
      g.append(el(id, turnstileScene, '', rect(x - 55, y - 30, 110, 60, cls, 8), text(x, y - 10, title, 'dx-small dx-muted', 0, 'middle'), text(x, y + 16, value, 'dx-big dx-mono', 0, 'middle')));
    box('n', L.n, 'n', st.nSet ? String(Number(v.p.n ?? 4)) : '—', 'box');
    box('counter', L.counter, t(bi('счётчик i', 'counter i')), st.i === null ? '—' : String(st.i), st.line === 5 || st.line === 2 ? 'box-proc' : 'box');
    const c = st.cond;
    const condTxt = c ? `${c.left} ${st.op} ${c.right}` : '';
    box('cond', L.cond, t(bi('условие', 'condition')), c ? `${condTxt} → ${c.holds ? 'True' : 'False'}` : '—', c ? (c.holds ? 'box-ok' : 'box-warn') : 'box');
    // the turnstile
    const tx = L.tx, ty = L.ty;
    const open = f.id.startsWith('pass');
    g.append(el('turnstile', turnstileScene, '',
      rect(tx - 6, ty - 70, 12, 90, 'box-kernel', 3),
      line([tx, ty - 30], open ? [tx + 26, ty - 52] : [tx + 30, ty - 30], 'wire'),
      text(tx, ty + 40, t(bi('турникет', 'turnstile')), 'dx-small dx-muted', 0, 'middle')));
    // people
    const person = (num: number | string, cls: string) => {
      const pg = el(typeof num === 'number' && cls.includes('ok') ? 'passed' : 'queue', turnstileScene, '');
      pg.append(rect(-9, -40, 18, 18, cls, 9), rect(-10, -20, 20, 30, cls, 5), text(0, -2, String(num), 'dx-small dx-mono', 0, 'middle'));
      return pg;
    };
    const qx = (j: number): Pt => [tx - 40 - j * L.gap, ty];
    const px = (k: number): Pt => [tx + 44 + k * L.gap, ty];
    const queueCls = f.id === 'end' && st.queue.length ? 'box-err' : 'box-proc';
    st.queue.forEach((num, j) => g.append(mover(undefined, qx(j), v, person(num, queueCls))));
    st.passed.forEach((num, k) => {
      const moving = st.moving === num && k === st.passed.length - 1;
      g.append(mover(moving ? qx(0) : undefined, px(k), v, person(num, 'box-ok')));
    });
    for (let k = 0; k < st.idle; k++) {
      const [x, y] = px(st.passed.length + k);
      g.append(el('turnstile', turnstileScene, '', rect(x - 10, y - 40, 20, 50, 'box-err', 6), text(x, y - 10, '?', 'dx-small', 0, 'middle')));
    }
    // output
    const [ox, oy] = L.out;
    const out = el('out', turnstileScene, '', rect(ox, oy, L.ow, L.oh, 'box', 8), text(ox + 12, oy + 18, t(bi('вывод', 'output')), 'dx-small dx-muted'));
    const shown = st.out.slice(-8);
    shown.forEach((s, k) => out.append(text(ox + 14, oy + 40 + k * 15, s, 'dx-mono dx-small')));
    if (st.out.length > shown.length) out.append(text(ox + L.ow - 12, oy + 18, `+${st.out.length - shown.length}`, 'dx-small dx-muted', 0, 'end'));
    g.append(out);
  },
  delta(prev, next, c) {
    const was = outcome(prev), now = outcome(next);
    if (was === now && c.kind !== 'break') return null;
    const say: Record<string, Bi> = {
      all: bi('Теперь цикл выполняется ровно столько раз, сколько людей в очереди, и проходят все.', 'Now the loop runs exactly as many times as there are people in the queue, and everybody passes.'),
      'one-less': bi('Теперь цикл заканчивается на один проход раньше, и последний человек остаётся у турникета.', 'Now the loop ends one pass early, and the last person stays at the turnstile.'),
      'one-more': bi('Теперь цикл выполняется на один раз больше, чем людей, и турникет поворачивается вхолостую.', 'Now the loop runs once more than there are people, and the turnstile turns with nobody in it.'),
      endless: bi('Теперь счётчик не растёт, условие всегда истинно, и цикл не кончается.', 'Now the counter does not grow, the condition is always true, and the loop never ends.'),
    };
    return say[now];
  },
  done: bi('Попробуйте сочетания: счётчик с нуля и условие <, или счётчик с нуля и условие <=. Какое из них пропускает всех ровно по разу?', 'Try the combinations: the counter from zero with the condition <, or from zero with <=. Which of them lets everybody through exactly once?'),
};
