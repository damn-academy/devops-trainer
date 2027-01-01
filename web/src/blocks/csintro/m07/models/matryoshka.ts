// csintro.matryoshka — «Матрёшки» (lesson 7.1). To learn how many dolls
// are in a set, you ask the biggest one; it does not know, opens and asks
// the doll inside; the smallest doll cannot open and answers «one» at once
// (the base case); every doll then adds itself to the answer it got and
// passes it outwards. Each open doll's question waits on the pile of
// questions at the side, which is the call stack of the recursion. The
// break takes the base case away: the smallest doll «opens» too and asks
// an ever smaller one, the pile grows until Python stops it.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import './m07-models.css';
import { el, path, rect, text, type Card, type Frame, type Scene } from '../../../deep/explainers/kit';

export interface MState {
  n: number;
  /** Dolls opened so far. */
  opened: number;
  /** The questions on the pile, bottom first: doll numbers. */
  pile: number[];
  /** The answer the top question has just got, if any. */
  answer?: { doll: number; value: number };
  phase: 'ask' | 'base' | 'ret' | 'loop' | 'stop';
  /** Dolls that do not exist, asked in the break (drawn dashed). */
  ghosts: number;
}

export function matryoshkaRun(n: number, noBase: boolean): Frame<MState>[] {
  const fr: Frame<MState>[] = [];
  const st = (o: Partial<MState>): MState => ({ n, opened: 0, pile: [1], phase: 'ask', ghosts: 0, ...o });
  fr.push({ id: 'start', focus: 'd1', caption: bi('Вы спрашиваете самую большую матрёшку: «Сколько в тебе матрёшек, считая тебя?» Сама она этого не знает, и ваш вопрос ложится в стопку вопросов, которые ждут ответа. На следующем шаге матрёшка откроется и задаст тот же вопрос той, что лежит внутри.', 'You ask the biggest doll: “How many dolls are in you, counting yourself?” It does not know, and your question goes onto the pile of questions waiting for an answer. At the next step the doll opens and asks the doll inside the same question.'), state: st({}) });
  for (let k = 1; k < n; k++) {
    const pile = Array.from({ length: k + 1 }, (_, i) => i + 1);
    fr.push({
      id: `open-${k}`,
      focus: `d${k + 1}`,
      caption: fmt(bi('Матрёшка {k} открылась, и внутри оказалась матрёшка {m}. Вопрос тот же, только матрёшка меньше, поэтому матрёшка {k} задаёт его матрёшке {m} и ждёт. Число вопросов в стопке выросло до {p}.', 'Doll {k} has opened, and doll {m} was inside. The question is the same, only the doll is smaller, so doll {k} asks doll {m} and waits. The pile now holds {p} questions.'), { k, m: k + 1, p: pile.length }),
      state: st({ opened: k, pile }),
    });
  }
  const full = Array.from({ length: n }, (_, i) => i + 1);
  if (noBase) {
    for (let g = 1; g <= 3; g++)
      fr.push({
        id: `loop-${g}`,
        focus: 'pile',
        caption: g === 1
          ? fmt(bi('Самая маленькая матрёшка {n} тоже пытается открыться: правила «если матрёшка не открывается, ответь 1» больше нет. Она спрашивает матрёшку ещё меньше, которой на самом деле нет, и ждёт ответа.', 'The smallest doll {n} tries to open too: the rule “if the doll does not open, answer 1” is gone. It asks an even smaller doll, which does not really exist, and waits for an answer.'), { n })
          : bi('Каждая воображаемая матрёшка снова спрашивает следующую. Ни одна из них не может ответить сразу, поэтому ответа не получает никто, а стопка вопросов растёт.', 'Each imaginary doll asks the next one again. None of them can answer at once, so nobody has an answer, and the pile of questions grows.'),
        state: st({ opened: n, pile: [...full, ...Array.from({ length: g }, (_, i) => n + i + 1)], phase: 'loop', ghosts: g }),
      });
    fr.push({
      id: 'stop',
      focus: 'pile',
      caption: bi('Когда в стопке набирается около тысячи вопросов, Python останавливает программу, потому что стопка вызовов не может расти бесконечно. Ни одна матрёшка так и не получила ответа.', 'When the pile holds about a thousand questions, Python stops the program, because the call stack cannot grow forever. No doll ever got an answer.'),
      state: st({ opened: n, pile: [...full, ...Array.from({ length: 990 }, (_, i) => n + i + 1)], phase: 'stop', ghosts: 3 }),
      stop: { tool: 'RecursionError: maximum recursion depth exceeded', note: bi('Так выглядит рекурсия без базового случая: функция вызывает себя снова и снова, и Python останавливает её, когда глубина вызовов доходит до предела.', 'This is what recursion without a base case looks like: the function calls itself again and again, and Python stops it when the depth of calls reaches the limit.') },
    });
    return fr;
  }
  fr.push({
    id: 'base',
    focus: `d${n}`,
    caption: fmt(bi('Матрёшка {n} не открывается: она самая маленькая. Спрашивать ей некого, и она сразу отвечает: «Во мне одна матрёшка». Этот ответ первый во всей цепочке вопросов, и с него ответы начинают возвращаться наружу.', 'Doll {n} does not open: it is the smallest. It has nobody to ask, and it answers at once: “There is one doll in me.” This is the first answer in the whole chain of questions, and from here answers travel outwards.'), { n }),
    state: st({ opened: n - 1, pile: full, phase: 'base', answer: { doll: n, value: 1 } }),
  });
  for (let k = n - 1; k >= 1; k--) {
    const got = n - k;
    fr.push({
      id: `ret-${k}`,
      focus: `d${k}`,
      caption: k === 1
        ? fmt(bi('Самая большая матрёшка получила ответ {a}, прибавила себя и ответила вам: {v}. Стопка вопросов опустела, а ответ равен числу матрёшек в наборе.', 'The biggest doll got the answer {a}, added itself and answered you: {v}. The pile of questions is empty, and the answer is the number of dolls in the set.'), { a: got, v: got + 1 })
        : fmt(bi('Вопрос матрёшки {m} снят со стопки, потому что на него ответили: {a}. Матрёшка {k} прибавляет себя и отвечает той, что её спрашивала: {a} + 1 = {v}.', 'The question of doll {m} comes off the pile because it has been answered: {a}. Doll {k} adds itself and answers the doll that asked it: {a} + 1 = {v}.'), { m: k + 1, a: got, k, v: got + 1 }),
      // On the last step the biggest doll has answered you, so its question leaves the pile too and the pile is empty.
      state: st({ opened: k - 1, pile: k === 1 ? [] : Array.from({ length: k }, (_, i) => i + 1), phase: 'ret', answer: { doll: k, value: got + 1 } }),
    });
  }
  return fr;
}

const dollCard = (k: number): Card => ({
  title: fmt(bi('Матрёшка {k}', 'Doll {k}'), { k }),
  what: bi('Каждая матрёшка набора соответствует одному вызову функции `count`. Пока матрёшка открыта и ждёт ответа от вложенной, её вопрос лежит в стопке.', 'Each doll of the set stands for one call of the function `count`. While the doll is open and waits for the answer of the one inside, its question lies on the pile.'),
  who: bi('Её спрашивает матрёшка, внутри которой она лежит, а самую большую спрашиваете вы.', 'It is asked by the doll it lies in, and you ask the biggest one.'),
  whoLabel: bi('Кто её спрашивает', 'Who asks it'),
});

const QUESTION: Bi = bi('Сколько в тебе матрёшек?', 'How many dolls are in you?');

export const matryoshkaScene: Scene<MState> = {
  id: 'csintro.matryoshka',
  title: bi('Матрёшки', 'Nesting dolls'),
  summary: bi(
    'На схеме стоят матрёшки: открытая матрёшка разделена на две половинки, а та, что лежала внутри, стоит рядом. Отдельно лежит стопка вопросов, которые ждут ответа: нижний задали первым. Жёлтая карточка показывает ответ, который возвращается наружу.',
    'The diagram shows the dolls: an open doll is split in two halves, and the one that lay inside stands next to it. Apart from them lies the pile of questions waiting for an answer: the bottom one was asked first. The yellow card shows an answer travelling outwards.',
  ),
  legend: [
    { cls: 'cs-ans', text: bi('ответ, который возвращается наружу', 'an answer travelling outwards') },
    { cls: 'cs-ghost', text: bi('матрёшка, которой на самом деле нет', 'a doll that does not really exist') },
  ],
  knobs: [
    { id: 'n', label: bi('Сколько матрёшек в наборе', 'How many dolls are in the set'), kind: 'range', default: 4, min: 3, max: 6, step: 1 },
  ],
  breaks: [{ id: 'nobase', label: bi('Убрать базовый случай: самая маленькая матрёшка тоже пытается открыться', 'Take the base case away: the smallest doll tries to open too') }],
  asks: [
    {
      id: 'final',
      prompt: bi('Самая маленькая матрёшка ответила «одна». Что в итоге ответит вам самая большая?', 'The smallest doll answered “one”. What will the biggest one finally answer you?'),
      options: [
        { id: 'all', text: bi('Число всех матрёшек набора', 'The number of all the dolls in the set') },
        { id: 'one', text: bi('Тоже «одна»: ответ передаётся наружу без изменений', 'Also “one”: the answer is passed outwards unchanged') },
        { id: 'less', text: bi('Число на единицу меньше, чем матрёшек в наборе', 'A number one less than the number of dolls in the set') },
      ],
      trigger: (c, p) => c.kind === 'frame' && c.id === `ret-${Number(p.n) - 1}`,
      resolve: () => 'all',
      why: bi('Каждая матрёшка прибавляет к полученному ответу единицу за себя, поэтому, пока ответ дойдёт до самой большой, к единице прибавится по одной за каждую открытую матрёшку.', 'Each doll adds one for itself to the answer it got, so by the time the answer reaches the biggest doll, one has been added for every open doll.'),
    },
  ],
  cards: {
    ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((k) => [`d${k}`, dollCard(k)])),
    pile: { title: bi('Стопка вопросов', 'The pile of questions'), what: bi('В стопке лежат вопросы, которые заданы, но ещё не получили ответа. Новый вопрос кладут сверху, а снимают верхний, когда на него ответили: так же устроен стек вызовов, который вы видели в модуле 6.', 'The pile holds questions that have been asked but not yet answered. A new question goes on top, and the top one comes off when it is answered: the call stack you saw in module 6 works the same way.'), who: bi('Вопрос кладёт каждая матрёшка, которая открылась и спросила вложенную.', 'Each doll that opened and asked the one inside puts its question there.'), whoLabel: bi('Кто кладёт вопросы', 'Who puts questions on it') },
    answer: { title: bi('Ответ', 'The answer'), what: bi('Ответ — это число, которое матрёшка возвращает той, что её спрашивала. Первый ответ даёт самая маленькая матрёшка, а каждая следующая прибавляет к нему единицу.', 'The answer is the number a doll returns to the one that asked it. The first answer comes from the smallest doll, and every next doll adds one to it.'), who: bi('Отвечает матрёшка, которая сейчас подсвечена.', 'The doll highlighted now answers.'), whoLabel: bi('Кто отвечает', 'Who answers') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 560 } : { w: 860, h: 360 }),
  run: (p, broken) => matryoshkaRun(Number(p.n ?? 4), broken.has('nobase')),
  draw(g, f, v) {
    const st = f.state;
    const narrow = v.narrow;
    const visible = Math.min(st.n, st.opened + 1);
    const step = narrow ? 58 : 92;
    const baseY = narrow ? 230 : 300;
    for (let k = 1; k <= visible; k++) {
      const s = 1 - (k - 1) * 0.12;
      const cx = (narrow ? 34 : 60) + (k - 1) * step;
      const open = k <= st.opened;
      g.append(el(`d${k}`, matryoshkaScene, '', ...doll(cx, baseY, s * (narrow ? 0.66 : 1), open), text(cx, baseY + 18, String(k), 'dx-mono dx-small', 0, 'middle')));
    }
    for (let k = 1; k <= st.ghosts; k++) {
      const s = 1 - (st.n - 1 + k) * 0.12;
      const cx = (narrow ? 34 : 60) + (st.n - 1 + k) * step * 0.8;
      if (cx > (narrow ? 360 : 500)) break;
      g.append(...doll(cx, baseY, Math.max(0.2, s) * (narrow ? 0.66 : 1), false, 'cs-ghost'));
    }
    if (st.answer) {
      const k = st.answer.doll;
      const cx = (narrow ? 34 : 60) + (k - 1) * step;
      g.append(el('answer', matryoshkaScene, '', rect(cx - 26, baseY - (narrow ? 150 : 210), 52, 26, 'cs-ans', 5), text(cx, baseY - (narrow ? 132 : 192), String(st.answer.value), 'dx-mono', 0, 'middle')));
    }
    // the pile
    const [px, py, pw] = narrow ? [40, 300, 300] : [560, 30, 270];
    const shown = st.pile.length > 8 ? [...st.pile.slice(0, 3), -1, ...st.pile.slice(-4)] : st.pile;
    const pileEl = el('pile', matryoshkaScene, '', text(px, py, t(bi('Стопка вопросов, которые ждут ответа', 'The pile of questions waiting for an answer')), 'dx-small dx-muted'));
    const rowH = 28;
    const top = py + 12;
    const rows = shown.length;
    if (rows === 0) pileEl.append(rect(px, top, pw, rowH - 4, 'box', 4), text(px + 10, top + 16, t(bi('Стопка пуста: все вопросы получили ответ', 'The pile is empty: every question has been answered')), 'dx-small dx-muted'));
    shown.forEach((d, i) => {
      const y = top + (rows - 1 - i) * rowH;
      if (d === -1) {
        pileEl.append(text(px + pw / 2, y + 18, t(bi('⋮ ещё сотни вопросов ⋮', '⋮ hundreds more questions ⋮')), 'dx-small dx-muted', 0, 'middle'));
        return;
      }
      const ghost = d > st.n;
      const isTop = i === rows - 1;
      pileEl.append(rect(px, y, pw, rowH - 4, ghost ? 'box-zombie' : isTop ? 'box-warn' : 'box-proc', 4), text(px + 10, y + 16, `${ghost ? '?' : d}: ${t(QUESTION)}`, 'dx-small'));
    });
    g.append(pileEl);
  },
};

/** A doll: body, head and face; an open doll is drawn as two halves with the top lifted. */
function doll(cx: number, baseY: number, s: number, open: boolean, cls = 'cs-doll'): SVGElement[] {
  const bh = 120 * s, bw = 70 * s, hr = 24 * s;
  const bodyTop = baseY - bh;
  const lift = open ? 34 * s : 0;
  const lower = path(`M${cx - bw / 2},${baseY - bh * 0.45} Q${cx - bw / 2},${baseY} ${cx},${baseY} Q${cx + bw / 2},${baseY} ${cx + bw / 2},${baseY - bh * 0.45} Z`, cls);
  const upper = path(`M${cx - bw / 2},${baseY - bh * 0.45 - lift} Q${cx - bw / 2 - 2},${bodyTop + hr - lift} ${cx},${bodyTop - hr * 0.6 - lift} Q${cx + bw / 2 + 2},${bodyTop + hr - lift} ${cx + bw / 2},${baseY - bh * 0.45 - lift} Z`, cls);
  const face = path(`M${cx - hr * 0.6},${bodyTop + hr * 0.2 - lift} a${hr * 0.6},${hr * 0.62} 0 1,0 ${hr * 1.2},0 a${hr * 0.6},${hr * 0.62} 0 1,0 ${-hr * 1.2},0`, 'cs-face');
  return [lower, upper, face];
}
