// csintro.overfit — «Маленькая сеть» (plan, module 21, lesson 21.3). A
// network of step neurons learns the price of a pie from its weight at the
// Bregenz-on-Lethe market. Every hidden neuron adds one step to the curve, so
// a network with more neurons can bend the curve more. The frames train
// networks of 1, 3, 7, 15, 31 and 63 neurons one after another: the curve
// hugs the training pies more and more closely, while the error on new pies,
// which the network never saw, first falls and then rises again. Knob: how
// many pies the network learns from. Break: the network is judged on the
// same pies it learned from, so the biggest network looks best and fails on
// the new pies.

import { bi, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, line, path, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';
import { fitSteps, samples, truth, type Fit } from '../core';

export const NEURONS = [1, 3, 7, 15, 31, 63];
const TEST_SEED = 99, TRAIN_SEED = 7;

export interface OfS {
  n: number;
  train: { x: number[]; y: number[] };
  test: { x: number[]; y: number[] };
  fit?: Fit;
  /** Errors of every network trained so far: [neurons, train, test]. */
  history: [number, number, number][];
  judgeTrain: boolean;
  pick?: number;
}

const f1 = (v: number, lang: 'ru' | 'en') => (lang === 'ru' ? v.toFixed(1).replace('.', ',') : v.toFixed(1));
const both = (v: number) => bi(f1(v, 'ru'), f1(v, 'en'));
const neuronsRu = (n: number) => (n % 10 === 1 && n % 100 !== 11 ? 'нейроном' : 'нейронами');

export function overfitRun(p: Params, broken: Set<string>): Frame<OfS>[] {
  const n = Number(p.examples ?? 20);
  const train = samples(n, TRAIN_SEED);
  const test = samples(400, TEST_SEED);
  const judgeTrain = broken.has('same');
  const frames: Frame<OfS>[] = [];
  const base: OfS = { n, train, test, history: [], judgeTrain };
  frames.push({ id: 'start', focus: 'plot', state: base, caption: bi(
    `Зеленщик записал вес и цену ${n} пирогов, это обучающая выборка, на ней сеть будет учиться. Цена зависит от веса, но пекари округляют по-своему, поэтому точки разбросаны. Бледные точки — ещё 400 пирогов, которых сеть не увидит: на них проверим, научилась ли она угадывать цену новых пирогов.`,
    `The greengrocer has written down the weight and price of ${n} pies; this is the training data the network will learn from. The price depends on the weight, but bakers round in their own way, so the points are scattered. The pale points are 400 more pies the network will not see: on them we check whether it has learned to guess the price of new pies.`) });
  const history: [number, number, number][] = [];
  for (const k of NEURONS) {
    const fit = fitSteps(k, train, test);
    history.push([k, fit.train, fit.test]);
    const prev = history.length > 1 ? history[history.length - 2] : null;
    const st: OfS = { ...base, fit, history: [...history] };
    const testUp = prev && fit.test > prev[2];
    const cap: Bi = k === 1
      ? bi(`Сеть с одним скрытым нейроном может сделать только одну ступеньку: лёгкие пироги дешевле, тяжёлые дороже. Средняя ошибка на обучающих пирогах ${f1(fit.train, 'ru')}, а на новых ${f1(fit.test, 'ru')}: сеть слишком проста и не повторяет изгиб зависимости.`, `A network with one hidden neuron can make only one step: light pies cheaper, heavy ones dearer. The average error on the training pies is ${f1(fit.train, 'en')}, and on new ones ${f1(fit.test, 'en')}: the network is too simple and does not follow the bend of the dependence.`)
      : testUp
        ? bi(`С ${k} ${neuronsRu(k)} ступенек так много, что кривая проходит почти через каждый обучающий пирог: ошибка на них упала до ${f1(fit.train, 'ru')}. Но на новых пирогах ошибка выросла с ${f1(prev![2], 'ru')} до ${f1(fit.test, 'ru')}: сеть запомнила случайный разброс обучающих цен вместо зависимости. Это переобучение.`, `With ${k} neurons there are so many steps that the curve passes almost through every training pie: the error on them has dropped to ${f1(fit.train, 'en')}. But on new pies the error has grown from ${f1(prev![2], 'en')} to ${f1(fit.test, 'en')}: the network has memorised the random scatter of the training prices instead of the dependence. This is overfitting.`)
        : bi(`С ${k} ${neuronsRu(k)} кривая из ступенек повторяет изгиб зависимости точнее. Ошибка на обучающих пирогах ${f1(fit.train, 'ru')}, на новых ${f1(fit.test, 'ru')}, и обе ошибки уменьшились.`, `With ${k} neurons the curve of steps follows the bend of the dependence more closely. The error on the training pies is ${f1(fit.train, 'en')}, on new ones ${f1(fit.test, 'en')}, and both errors have gone down.`);
    frames.push({ id: `n${k}`, focus: testUp ? 'bars' : 'plot', state: st, caption: cap });
  }
  const best = history.reduce((a, b) => (b[2] < a[2] ? b : a));
  const bestTrain = history.reduce((a, b) => (b[1] < a[1] ? b : a));
  const pick = judgeTrain ? bestTrain[0] : best[0];
  const pf = fitSteps(pick, train, test);
  const fin: OfS = { ...base, fit: pf, history, pick };
  frames.push({
    id: 'done', focus: 'bars', state: fin,
    caption: judgeTrain
      ? bi(`Сломанная проверка смотрит на ошибку только на обучающих пирогах и выбирает самую большую сеть, с ${pick} нейронами: её ошибка там всего ${f1(bestTrain[1], 'ru')}. На новых пирогах та же сеть ошибается на ${f1(bestTrain[2], 'ru')}, хотя сеть с ${best[0]} нейронами ошибалась бы на ${f1(best[2], 'ru')}.`, `The broken check looks only at the error on the training pies and picks the biggest network, with ${pick} neurons: its error there is only ${f1(bestTrain[1], 'en')}. On new pies the same network errs by ${f1(bestTrain[2], 'en')}, although the network with ${best[0]} neurons would err by ${f1(best[2], 'en')}.`)
      : bi(`Лучше всех на новых пирогах сеть с ${pick} нейронами: её ошибка ${f1(best[2], 'ru')}. Меньшая сеть не успевает повторить зависимость, а большая запоминает разброс. Способность верно отвечать на новых примерах называется обобщением, и измерять её можно только на примерах, которых сеть не видела.`, `On new pies the best network is the one with ${pick} neurons: its error is ${f1(best[2], 'en')}. A smaller network cannot follow the dependence, and a bigger one memorises the scatter. The ability to answer new examples correctly is called generalization, and it can be measured only on examples the network has not seen.`),
    ...(judgeTrain ? { stop: { tool: `train error  ${f1(bestTrain[1], 'en')}\nnew pies     ${f1(bestTrain[2], 'en')}`, note: bi('Поэтому примеры с ответами делят на две части: на одной сеть учится, а на другой, отложенной, её проверяют. Экзамен этого модуля проверяет ваш перцептрон на скрытых точках по той же причине.', 'That is why examples with answers are split into two parts: the network learns on one, and it is checked on the other, held back. The exam of this module checks your perceptron on hidden points for the same reason.') } } : {}),
  });
  return frames;
}

const L = (narrow: boolean) => (narrow ? { W: 380, H: 560, px: 40, py: 16, pw: 320, ph: 280, bx: 30, by: 340, bw: 330, bh: 180 } : { W: 860, H: 400, px: 50, py: 16, pw: 470, ph: 330, bx: 560, by: 30, bw: 280, bh: 300 });
const YMAX = 150, YMIN = 0;

export const overfitScene: Scene<OfS> = {
  id: 'csintro.overfit',
  title: bi('Маленькая сеть', 'A small network'),
  summary: bi(
    'Сеть из ступенчатых нейронов учится угадывать цену пирога по весу. Яркие точки — обучающие пироги, бледные — новые, которых сеть не видела, а ступенчатая линия — ответ сети. Справа для каждой сети две полоски: ошибка на обучающих пирогах и ошибка на новых.',
    'A network of step neurons learns to guess the price of a pie from its weight. The bright points are the training pies, the pale ones are new pies the network has not seen, and the stepped line is the network’s answer. On the right each network has two bars: the error on the training pies and the error on new ones.'),
  legend: [
    { cls: 'sw-ok', text: bi('ошибка на обучающих пирогах', 'error on the training pies') },
    { cls: 'sw-warn', text: bi('ошибка на новых пирогах', 'error on new pies') },
  ],
  knobs: [{ id: 'examples', label: bi('Сколько пирогов с ценами сеть видит при обучении', 'How many pies with prices the network sees while learning'), kind: 'choice', default: '20', options: [{ id: '20', label: bi('20 пирогов', '20 pies') }, { id: '200', label: bi('200 пирогов', '200 pies') }] }],
  breaks: [{ id: 'same', label: bi('Сеть проверяют на тех же пирогах, на которых она училась', 'The network is checked on the same pies it learned from') }],
  breaksAfter: 'done',
  breaksLocked: bi('Поломка откроется, когда вы досмотрите обучение до конца.', 'The break opens once you have watched the training to the end.'),
  asks: [{
    id: 'more-data',
    prompt: bi('Что станет с ошибкой самой большой сети на новых пирогах, если дать ей 200 обучающих пирогов вместо 20?', 'What happens to the biggest network’s error on new pies if it is given 200 training pies instead of 20?'),
    options: [{ id: 'down', text: bi('уменьшится', 'it goes down') }, { id: 'up', text: bi('вырастет', 'it goes up') }, { id: 'same', text: bi('не изменится', 'it stays the same') }],
    trigger: (c) => c.kind === 'param' && c.id === 'examples' && c.value === '200',
    resolve: () => 'down',
    why: bi('Когда пирогов много, на каждую ступеньку приходится несколько пирогов, и их случайный разброс усредняется: запомнить его сети труднее.', 'When there are many pies, each step gets several of them, and their random scatter averages out: it is harder for the network to memorise it.'),
  }],
  cards: {
    plot: { title: bi('Пироги и ответ сети', 'The pies and the network’s answer'), what: bi('По горизонтали вес пирога, по вертикали цена. Каждый скрытый нейрон срабатывает, когда вес больше его порога, и добавляет к цене свою ступеньку.', 'Horizontally the weight of a pie, vertically its price. Each hidden neuron fires when the weight is above its threshold and adds its own step to the price.'), who: bi('Ручка «Сколько пирогов с ценами сеть видит при обучении».', 'The knob “How many pies with prices the network sees while learning”.'), whoLabel: bi('Что меняет', 'What changes it') },
    bars: { title: bi('Две ошибки', 'Two errors'), what: bi('Средняя ошибка в цене на обучающих пирогах и на новых. Пока обе падают, сеть учится зависимости; когда первая падает, а вторая растёт, сеть переобучается.', 'The average error in price on the training pies and on new ones. While both fall, the network is learning the dependence; when the first falls and the second rises, the network is overfitting.'), who: bi('Поломка «Сеть проверяют на тех же пирогах» выбирает сеть по левой полоске вместо правой.', 'The break “The network is checked on the same pies” picks the network by the left bar instead of the right one.'), whoLabel: bi('Что меняет', 'What changes it') },
  },
  size: (narrow) => { const l = L(narrow); return { w: l.W, h: l.H }; },
  run: overfitRun,
  draw(g, f, v) {
    const s = f.state;
    const l = L(v.narrow);
    const X = (x: number) => l.px + x * l.pw;
    const Y = (y: number) => l.py + l.ph - ((Math.max(YMIN, Math.min(YMAX, y)) - YMIN) / (YMAX - YMIN)) * l.ph;
    const parts: SVGElement[] = [rect(l.px, l.py, l.pw, l.ph, 'box pale', 4)];
    s.test.x.forEach((x, i) => { if (i % 4 === 0) parts.push(rect(X(x) - 1.5, Y(s.test.y[i]) - 1.5, 3, 3, 'dx-muted pale', 1.5)); });
    let d = '';
    for (let k = 0; k <= 100; k++) d += `${k ? 'L' : 'M'}${X(k / 100).toFixed(1)},${Y(truth(k / 100)).toFixed(1)}`;
    parts.push(path(d, 'wire pale'));
    s.train.x.forEach((x, i) => parts.push(rect(X(x) - 4, Y(s.train.y[i]) - 4, 8, 8, 'box-ok', 4)));
    if (s.fit) {
      let sd = '';
      s.fit.levels.forEach((lv, k) => { sd += `${k ? 'L' : 'M'}${X(s.fit!.edges[k]).toFixed(1)},${Y(lv).toFixed(1)}L${X(s.fit!.edges[k + 1]).toFixed(1)},${Y(lv).toFixed(1)}`; });
      parts.push(path(sd, 'beam'));
      parts.push(text(l.px + 8, l.py + 18, t(bi(`нейронов в сети: ${s.fit.levels.length - 1}`, `neurons in the network: ${s.fit.levels.length - 1}`)), 'dx-small'));
    }
    parts.push(text(l.px + l.pw / 2, l.py + l.ph + 16, t(bi('вес пирога →', 'weight of the pie →')), 'dx-small dx-muted', 0, 'middle'));
    parts.push(text(l.px - 6, l.py + 10, t(bi('цена', 'price')), 'dx-small dx-muted', 0, 'end'));
    g.append(el('plot', overfitScene, '', ...parts));
    const bars: SVGElement[] = [rect(l.bx, l.by, l.bw, l.bh, 'box pale', 6)];
    const slot = (l.bw - 20) / NEURONS.length, MAXE = 20;
    NEURONS.forEach((k, i) => {
      const x = l.bx + 10 + i * slot;
      const h = s.history.find((r) => r[0] === k);
      if (h) {
        const hh = (e: number) => (Math.min(MAXE, e) / MAXE) * (l.bh - 50);
        bars.push(rect(x + 2, l.by + l.bh - 26 - hh(h[1]), slot / 2 - 3, hh(h[1]), 'fill-ok', 2));
        bars.push(rect(x + slot / 2, l.by + l.bh - 26 - hh(h[2]), slot / 2 - 3, hh(h[2]), 'fill-warn', 2));
      }
      bars.push(text(x + slot / 2, l.by + l.bh - 10, String(k), k === s.pick ? 'dx-small dx-pop' : 'dx-small dx-muted', 0, 'middle'));
    });
    bars.push(text(l.bx + 10, l.by + 16, t(bi('ошибка в цене для сети из N нейронов', 'error in price for a network of N neurons')), 'dx-small dx-muted', v.narrow ? 310 : 260));
    if (s.fit) bars.push(text(l.bx + l.bw - 10, l.by + 34, t(bi(`обучение ${t(both(s.fit.train))} · новые ${t(both(s.fit.test))}`, `training ${t(both(s.fit.train))} · new ${t(both(s.fit.test))}`)), 'dx-small', 0, 'end'));
    bars.push(line([l.bx + 10, l.by + l.bh - 26], [l.bx + l.bw - 10, l.by + l.bh - 26], 'wire'));
    g.append(el('bars', overfitScene, '', ...bars));
  },
  delta: (_a, next, c) => {
    if (c.kind === 'param') return bi(`Теперь сеть учится на ${next[0].state.n} пирогах, и обучение начинается сначала.`, `Now the network learns from ${next[0].state.n} pies, and training starts over.`);
    if (c.kind === 'break') return c.on ? bi('Проверка сломана: сеть выбирают по ошибке на тех же пирогах, на которых она училась.', 'The check is broken: the network is picked by its error on the same pies it learned from.') : bi('Проверка снова идёт на новых пирогах.', 'The check runs on new pies again.');
    return null;
  },
  jump: (c, frames) => (c.kind === 'break' ? frames.length - 1 : c.kind === 'param' ? 0 : undefined),
  done: bi('Переключите число пирогов на 200 и сравните полоски: переобучение начинается позже, и большие сети ошибаются на новых пирогах меньше. Потом включите поломку и посмотрите, какую сеть выберет проверка на обучающих пирогах.', 'Switch the number of pies to 200 and compare the bars: overfitting starts later, and big networks err less on new pies. Then turn the break on and see which network the check on the training pies picks.'),
};
