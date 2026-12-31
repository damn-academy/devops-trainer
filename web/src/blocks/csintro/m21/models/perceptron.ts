// csintro.perceptron — «Перцептрон» (plan, module 21, lesson 21.2). Apples
// of the Bregenz-on-Lethe market lie on a plane by size and redness; the
// greengrocer has marked which go to the stall and which to juice. The
// perceptron's boundary is a line: on one side it says «прилавок», on the
// other «сок». Each frame shows one apple: if the perceptron is right,
// nothing changes; if it is wrong, the three weights move by Rosenblatt's
// rule and the line visibly turns and shifts towards the apple. Knob: the
// size of the step. Break: the juice factory's order, where the apples for
// the stall are the small green and the big red ones (XOR) — no line
// separates them, and the perceptron keeps making mistakes epoch after epoch.

import { bi, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';
import { accuracy, perceptronSteps, predict, type Pt } from '../core';

/** Size (0–10) and redness (0–10) of the apples, and the greengrocer's mark: 1 to the stall, 0 to juice. */
export const APPLES: { p: Pt; y: 0 | 1 }[] = [
  { p: [8, 7], y: 1 }, { p: [2, 3], y: 0 }, { p: [7, 9], y: 1 }, { p: [3, 1], y: 0 },
  { p: [9, 4], y: 1 }, { p: [1, 6], y: 0 }, { p: [6, 6], y: 1 }, { p: [4, 2], y: 0 },
];
/** The break: the stall takes small green and big red apples (XOR of «big» and «red»). */
export const XOR_APPLES: { p: Pt; y: 0 | 1 }[] = [
  { p: [8, 8], y: 1 }, { p: [2, 2], y: 1 }, { p: [8, 2], y: 0 }, { p: [2, 8], y: 0 },
  { p: [7, 9], y: 1 }, { p: [3, 1], y: 1 }, { p: [9, 3], y: 0 }, { p: [1, 7], y: 0 },
];
const START: [number, number, number] = [0, 0, 0];

export interface PcS {
  w: [number, number, number];
  apples: { p: Pt; y: 0 | 1 }[];
  /** The apple shown, its guess and whether the weights moved. */
  at?: number;
  guess?: 0 | 1;
  moved?: boolean;
  before?: [number, number, number];
  epoch: number;
  errors: number;
  correct: number;
  xor: boolean;
}

const f1 = (v: number, lang: 'ru' | 'en') => {
  const s = String(Math.round(v * 100) / 100);
  return (lang === 'ru' ? s.replace('.', ',') : s).replace('-', '−');
};
const W = (w: number[], lang: 'ru' | 'en') => w.map((x) => f1(x, lang)).join('; ');
const SIDE: Record<0 | 1, Bi> = { 1: bi('на прилавок', 'to the stall'), 0: bi('на сок', 'to juice') };

export function perceptronRun(p: Params, broken: Set<string>): Frame<PcS>[] {
  const xor = broken.has('xor');
  const apples = xor ? XOR_APPLES : APPLES;
  const rate = 1;
  const order = p.order === 'reverse' ? [...apples].reverse() : apples;
  const pts = order.map((a) => a.p), ys = order.map((a) => a.y);
  const frames: Frame<PcS>[] = [];
  const base: PcS = { w: [...START], apples, epoch: 0, errors: 0, correct: Math.round(accuracy(START, pts, ys) * apples.length), xor };
  frames.push({ id: 'start', focus: 'plane', state: base, caption: xor
    ? bi('Теперь фабрика соков просит другое: на прилавок идут маленькие зелёные и большие красные яблоки, а сок делают из остальных. Посмотрите на точки: зелёные стоят в двух противоположных углах, и одной прямой их не отделить.', 'Now the juice factory asks for something else: small green and big red apples go to the stall, and the rest go to juice. Look at the points: the green ones stand in two opposite corners, and no single line can separate them.')
    : bi('Зеленщик разложил восемь яблок по размеру и румяности и отметил зелёным те, что идут на прилавок. Перцептрон пока ничего не знает: все три его веса равны нулю, взвешенная сумма для любого яблока равна нулю, и он отправляет всё на сок.', 'The greengrocer has laid out eight apples by size and redness and marked in green the ones that go to the stall. The perceptron knows nothing yet: all three of its weights are zero, the weighted sum for any apple is zero, and it sends everything to juice.') });
  const epochs = xor ? 4 : 12;
  const steps = perceptronSteps(pts, ys, epochs, rate, START);
  let errs = 0;
  let lastEpoch = -1;
  for (const s of steps) {
    if (s.epoch !== lastEpoch) {
      if (lastEpoch >= 0 && errs === 0) break;
      lastEpoch = s.epoch;
      errs = 0;
    }
    const moved = s.guess !== s.label;
    if (moved) errs++;
    const st: PcS = { w: s.after, apples, at: apples.indexOf(order[s.i]), guess: s.guess, moved, before: s.before, epoch: s.epoch, errors: errs, correct: Math.round(accuracy(s.after, pts, ys) * apples.length), xor };
    const a = order[s.i].p;
    const cap = moved
      ? bi(`Яблоко размером ${a[0]} и румяностью ${a[1]} перцептрон отправил ${SIDE[s.guess].ru}, а зеленщик — ${SIDE[s.label].ru}. Это ошибка, поэтому каждый вес сдвигается на шаг ${f1(rate, 'ru')}, умноженный на ${s.label - s.guess > 0 ? 'плюс' : 'минус'} вход: веса были (${W(s.before, 'ru')}), стали (${W(s.after, 'ru')}), и граница повернулась к этому яблоку.`, `The perceptron sent the apple of size ${a[0]} and redness ${a[1]} ${SIDE[s.guess].en}, and the greengrocer sent it ${SIDE[s.label].en}. That is a mistake, so every weight moves by the step ${f1(rate, 'en')} times ${s.label - s.guess > 0 ? 'plus' : 'minus'} its input: the weights were (${W(s.before, 'en')}) and are now (${W(s.after, 'en')}), and the boundary has turned towards this apple.`)
      : bi(`Яблоко размером ${a[0]} и румяностью ${a[1]} перцептрон отправил ${SIDE[s.guess].ru}, как и зеленщик. Ответ верный, и веса не меняются.`, `The perceptron sent the apple of size ${a[0]} and redness ${a[1]} ${SIDE[s.guess].en}, as the greengrocer did. The answer is right, and the weights do not change.`);
    frames.push({ id: `s${frames.length}`, focus: moved ? 'weights' : 'plane', state: st, caption: cap });
  }
  const last = frames[frames.length - 1].state;
  const solved = last.correct === apples.length;
  frames.push({
    id: 'done', focus: 'plane', state: { ...last, at: undefined, moved: false },
    caption: solved
      ? bi(`За ${last.epoch + 1} проходов по яблокам перцептрон перестал ошибаться: граница отделяет все яблоки для прилавка от яблок на сок. Правил ему никто не писал, он подобрал три числа по примерам с ответами.`, `After ${last.epoch + 1} passes over the apples the perceptron stopped making mistakes: the boundary separates all the apples for the stall from the apples for juice. Nobody wrote rules for it; it chose three numbers from examples with answers.`)
      : bi(`После ${last.epoch + 1} проходов перцептрон всё ещё ошибается на ${apples.length - last.correct} яблоках из ${apples.length}, и граница продолжает метаться. Яблоки для прилавка лежат в противоположных углах, а прямая всегда оставляет один из этих углов на чужой стороне, поэтому одиночный перцептрон эту задачу не решит никогда.`, `After ${last.epoch + 1} passes the perceptron still gets ${apples.length - last.correct} of ${apples.length} apples wrong, and the boundary keeps jumping about. The apples for the stall lie in opposite corners, and a line always leaves one of those corners on the wrong side, so a single perceptron will never solve this task.`),
    ...(solved ? {} : { stop: { tool: `accuracy: ${last.correct}/${apples.length}`, note: bi('Это и есть задача «исключающее ИЛИ» из модуля 4. Её решает сеть из двух слоёв: в уроке 21.3 два нейрона проводят две прямые, а третий объединяет их ответы.', 'This is the “exclusive OR” problem of module 4. A network of two layers solves it: in lesson 21.3 two neurons draw two lines, and a third combines their answers.') } }),
  });
  return frames;
}

const N = (narrow: boolean) => (narrow ? { W: 380, H: 520, x0: 40, y0: 20, side: 300, panelY: 360, panelX: 20 } : { W: 820, H: 420, x0: 50, y0: 20, side: 340, panelY: 40, panelX: 440 });

function boundary(w: [number, number, number]): [number, number][] | null {
  const pts: [number, number][] = [];
  const [a, b, c] = w;
  if (Math.abs(a) < 1e-9 && Math.abs(b) < 1e-9) return null;
  for (const x of [0, 10]) if (Math.abs(b) > 1e-9) { const y = -(a * x + c) / b; if (y >= 0 && y <= 10) pts.push([x, y]); }
  for (const y of [0, 10]) if (Math.abs(a) > 1e-9) { const x = -(b * y + c) / a; if (x >= 0 && x <= 10) pts.push([x, y]); }
  return pts.length >= 2 ? pts.slice(0, 2) : null;
}

export const perceptronScene: Scene<PcS> = {
  id: 'csintro.perceptron',
  title: bi('Перцептрон', 'The perceptron'),
  summary: bi(
    'Каждое яблоко — точка: правее крупнее, выше румянее. Зелёная обводка значит, что зеленщик отправил яблоко на прилавок, серая — на сок. Прямая — граница перцептрона: с затенённой стороны он говорит «на прилавок». На каждом шаге перцептрон смотрит одно яблоко, и при ошибке три веса сдвигаются, а прямая поворачивается.',
    'Each apple is a point: further right means bigger, higher means redder. A green outline means the greengrocer sent the apple to the stall, a grey one to juice. The line is the perceptron’s boundary: on the shaded side it says “to the stall”. At each step the perceptron looks at one apple, and on a mistake the three weights move and the line turns.'),
  legend: [
    { cls: 'sw-ok', text: bi('яблоко для прилавка', 'an apple for the stall') },
    { cls: 'sw-warn', text: bi('яблоко, которое смотрит перцептрон', 'the apple the perceptron is looking at') },
  ],
  knobs: [{ id: 'order', label: bi('В каком порядке зеленщик показывает яблоки перцептрону', 'In what order the greengrocer shows the apples to the perceptron'), kind: 'choice', default: 'given', options: [{ id: 'given', label: bi('как разложены', 'as laid out') }, { id: 'reverse', label: bi('в обратном порядке', 'in reverse order') }] }],
  breaks: [{ id: 'xor', label: bi('Фабрика соков просит на прилавок маленькие зелёные и большие красные яблоки', 'The juice factory asks for small green and big red apples at the stall') }],
  breaksAfter: 'done',
  breaksLocked: bi('Поломка откроется, когда вы досмотрите обучение до конца.', 'The break opens once you have watched the training to the end.'),
  asks: [{
    id: 'xor-learn',
    prompt: bi('Научится ли перцептрон без ошибок раскладывать яблоки по новому заказу, если дать ему больше проходов?', 'Will the perceptron learn to sort the apples of the new order without mistakes if it is given more passes?'),
    options: [{ id: 'no', text: bi('нет, никогда', 'no, never') }, { id: 'yes', text: bi('да, за несколько десятков проходов', 'yes, within a few dozen passes') }],
    trigger: (c) => c.kind === 'break' && c.id === 'xor' && c.on,
    resolve: () => 'no',
    why: bi('Одиночный перцептрон проводит одну прямую, а яблоки для прилавка лежат в двух противоположных углах. Любая прямая оставит хотя бы одно из них на чужой стороне, сколько ни учи.', 'A single perceptron draws one line, and the apples for the stall lie in two opposite corners. Any line leaves at least one of them on the wrong side, however long it is trained.'),
  }],
  cards: {
    plane: { title: bi('Яблоки и граница', 'The apples and the boundary'), what: bi('Обучающая выборка: восемь яблок с ответами зеленщика. Прямая — множество точек, где взвешенная сумма w₁·размер + w₂·румяность + b равна нулю.', 'The training data: eight apples with the greengrocer’s answers. The line is the set of points where the weighted sum w₁·size + w₂·redness + b is zero.'), who: bi('В уроке вы напишете это функцией `predict`.', 'In the lesson you write this as the function `predict`.'), whoLabel: bi('Где в коде', 'Where in code') },
    weights: { title: bi('Веса', 'The weights'), what: bi('Три числа перцептрона. При ошибке каждый вес сдвигается на шаг, умноженный на свой вход и на знак ошибки; у сдвига b вход всегда равен единице.', 'The perceptron’s three numbers. On a mistake each weight moves by the step times its input and the sign of the error; the input of the bias b is always one.'), who: bi('Функция `train_step` урока.', 'The lesson’s function `train_step`.') },
  },
  size: (narrow) => { const L = N(narrow); return { w: L.W, h: L.H }; },
  run: perceptronRun,
  draw(g, f, v) {
    const s = f.state;
    const L = N(v.narrow);
    const X = (x: number) => L.x0 + (x / 10) * L.side;
    const Y = (y: number) => L.y0 + L.side - (y / 10) * L.side;
    const parts: SVGElement[] = [rect(L.x0, L.y0, L.side, L.side, 'box pale', 4)];
    // Shade the «stall» side with a grid of faint dots.
    for (let gx = 0.5; gx < 10; gx += 1) for (let gy = 0.5; gy < 10; gy += 1) if (predict(s.w, [gx, gy])) parts.push(rect(X(gx) - 2, Y(gy) - 2, 4, 4, 'fill-ok', 2));
    const b = boundary(s.w);
    if (b) parts.push(line([X(b[0][0]), Y(b[0][1])], [X(b[1][0]), Y(b[1][1])], 'beam'));
    s.apples.forEach((a, i) => {
      const hot = i === s.at;
      parts.push(rect(X(a.p[0]) - 11, Y(a.p[1]) - 11, 22, 22, hot ? 'box-warn' : a.y ? 'box-ok' : 'box', 11));
      if (s.at === undefined || hot) parts.push(text(X(a.p[0]), Y(a.p[1]) + 4, predict(s.w, a.p) === a.y ? '✓' : '✗', 'dx-small', 0, 'middle'));
    });
    parts.push(text(L.x0 + L.side / 2, L.y0 + L.side + 16, t(bi('размер →', 'size →')), 'dx-small dx-muted', 0, 'middle'));
    parts.push(text(L.x0 - 8, L.y0 + 10, t(bi('румяность ↑', 'redness ↑')), 'dx-small dx-muted', 0, 'end'));
    g.append(el('plane', perceptronScene, '', ...parts));
    const lang = t(bi('ru', 'en')) as 'ru' | 'en';
    const rows: SVGElement[] = [
      rect(L.panelX, L.panelY, v.narrow ? 340 : 360, v.narrow ? 130 : 170, s.moved ? 'box-warn' : 'box', 8),
      text(L.panelX + 14, L.panelY + 24, t(bi('веса перцептрона', 'the perceptron’s weights')), 'dx-small dx-muted'),
      text(L.panelX + 14, L.panelY + 50, `w₁ = ${f1(s.w[0], lang)}   w₂ = ${f1(s.w[1], lang)}   b = ${f1(s.w[2], lang)}`, 'dx-mono'),
      text(L.panelX + 14, L.panelY + 78, t(bi(`проход ${s.epoch + 1}, ошибок в нём: ${s.errors}`, `pass ${s.epoch + 1}, mistakes in it: ${s.errors}`)), 'dx-small'),
      text(L.panelX + 14, L.panelY + 102, t(bi(`верно сейчас: ${s.correct} из ${s.apples.length}`, `right now: ${s.correct} of ${s.apples.length}`)), 'dx-small'),
    ];
    if (s.moved && s.before && !v.narrow) rows.push(text(L.panelX + 14, L.panelY + 130, t(bi(`было: ${W(s.before, 'ru')}`, `was: ${W(s.before, 'en')}`)), 'dx-small dx-muted'));
    g.append(el('weights', perceptronScene, '', ...rows));
  },
  delta: (_a, _next, c) => {
    if (c.kind === 'param') return bi('Зеленщик показывает яблоки в другом порядке, и обучение начинается заново с нулевых весов.', 'The greengrocer shows the apples in another order, and training starts again from zero weights.');
    if (c.kind === 'break') return c.on ? bi('Заказ сменился: яблоки для прилавка теперь лежат в двух противоположных углах.', 'The order has changed: the apples for the stall now lie in two opposite corners.') : bi('Вернулся прежний заказ, который можно разделить одной прямой.', 'The old order is back, and one line can separate it.');
    return null;
  },
  jump: (c) => (c.kind === 'param' || c.kind === 'break' ? 0 : undefined),
  done: bi('Покажите яблоки в обратном порядке и сравните: перцептрон снова разделяет все яблоки, но граница проходит иначе, потому что веса сдвигались после других ошибок. Прямых, которые разделяют эти яблоки, много, и обучение находит одну из них. Потом включите поломку и посмотрите, как перцептрон не может разделить новый заказ.', 'Show the apples in reverse order and compare: the perceptron again separates all the apples, but the boundary runs differently, because the weights moved after other mistakes. There are many lines that separate these apples, and training finds one of them. Then turn the break on and watch the perceptron fail to separate the new order.'),
};
