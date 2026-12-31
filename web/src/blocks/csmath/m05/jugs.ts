// csmath.m05.jugs — «Кувшины» (lesson 5.3), after the Die Hard example of
// MCS §6.2.3 and §9.1.3. Two jugs without marks except the brim: the learner
// fills, empties and pours, and a number line under the jugs collects every
// amount that has stood in a jug. Only multiples of gcd(A, B) ever appear
// (MCS Theorem 9.2.5), and the caption writes the last new amount as A·x +
// B·y. The break «кружка B протекает» loses a litre from B after every move:
// the rule fails, because the moves are no longer exact.

import { bi, fmt, pluralRu, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, line, rect, text, type Act, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { gcd, jugMove, reachableAmounts, type JugMove } from './logic';
import '../csmath.css';

export const PAIRS: Record<string, [number, number]> = { '3-5': [3, 5], '21-15': [21, 15], '6-9': [6, 9], '4-7': [4, 7] };

export interface JugState {
  A: number;
  B: number;
  level: [number, number];
  seen: number[];
  moves: number;
  last: JugMove | null;
  leak: boolean;
}

const NAMES: Record<JugMove, ReturnType<typeof bi>> = {
  fillA: bi('Наполнить A', 'Fill A'),
  fillB: bi('Наполнить B', 'Fill B'),
  emptyA: bi('Вылить A', 'Empty A'),
  emptyB: bi('Вылить B', 'Empty B'),
  pourAB: bi('Перелить из A в B', 'Pour A into B'),
  pourBA: bi('Перелить из B в A', 'Pour B into A'),
};

export function jugRun(p: Params, broken: Set<string>): Frame<JugState>[] {
  const [A, B] = PAIRS[String(p.pair)] ?? PAIRS['3-5'];
  const leak = broken.has('leak');
  const moves = String(p.moves ?? '').split(',').filter(Boolean) as JugMove[];
  let level: [number, number] = [0, 0];
  const seen = new Set<number>([0]);
  const g = gcd(A, B);
  const frames: Frame<JugState>[] = [
    {
      id: 'start',
      caption: fmt(bi('Кружки на {A} и {B} {Bn} пусты. Делений на них нет, поэтому отмерить можно только «до краёв» или «пока не опустеет». НОД({A}, {B}) = {g}.', 'The {A}-litre and {B}-litre jugs are empty. They have no marks, so you can only measure “to the brim” or “until empty”. gcd({A}, {B}) = {g}.'), { A: String(A), B: String(B), Bn: pluralRu(B, ['литр', 'литра', 'литров']), g: String(g) }),
      focus: 'jugs',
      state: { A, B, level, seen: [0], moves: 0, last: null, leak },
    },
  ];
  moves.forEach((m, i) => {
    level = jugMove(level, m, A, B, leak);
    const fresh = [level[0], level[1]].filter((x) => !seen.has(x));
    fresh.forEach((x) => seen.add(x));
    const odd = fresh.find((x) => x % g !== 0);
    frames.push({
      id: `move-${i}`,
      caption: odd !== undefined
        ? fmt(bi('{m}: в кружках {x} и {y} л. Появилось {v} л, и это не кратно {g}: протечка добавила к ходам лишний литр, а с ним и объёмы, которых точные ходы не дают.', '{m}: the jugs hold {x} and {y} l. {v} l has appeared, and it is not a multiple of {g}: the leak added an extra litre to the moves, and with it amounts that exact moves never give.'), { m: t(NAMES[m]), x: String(level[0]), y: String(level[1]), v: String(odd), g: String(g) })
        : fresh.length
          ? fmt(bi('{m}: в кружках {x} и {y} л. Новый объём {v} л кратен {g}, как и все прежние: каждый ход прибавляет или отнимает целую кружку A или B.', '{m}: the jugs hold {x} and {y} l. The new amount {v} l is a multiple of {g}, like all the earlier ones: every move adds or removes a whole jug A or B.'), { m: t(NAMES[m]), x: String(level[0]), y: String(level[1]), v: fresh.join(', '), g: String(g) })
          : fmt(bi('{m}: в кружках {x} и {y} л. Новых объёмов этот ход не дал.', '{m}: the jugs hold {x} and {y} l. This move gave no new amounts.'), { m: t(NAMES[m]), x: String(level[0]), y: String(level[1]) }),
      focus: fresh.length ? 'line' : 'jugs',
      state: { A, B, level, seen: [...seen].sort((a, b) => a - b), moves: i + 1, last: m, leak },
    });
  });
  return frames;
}

const act = (m: JugMove): Act => ({ id: m, label: NAMES[m], apply: (p) => ({ ...p, moves: [...String(p.moves ?? '').split(',').filter(Boolean), m].slice(-40).join(',') }) });

export const jugsScene: Scene<JugState> = {
  id: 'csmath.m05.jugs',
  title: bi('Кувшины без делений', 'Jugs without marks'),
  summary: bi(
    'Две кружки без делений, A и B, и кран. Синий столбик — вода в кружке. Под кружками числовая прямая от 0 до размера большей кружки: зелёная точка отмечает объём, который уже побывал в одной из кружек, бледные засечки — кратные НОД, то есть все объёмы, которые в принципе можно получить.',
    'Two jugs without marks, A and B, and a tap. The blue column is the water in a jug. Under the jugs is a number line from 0 to the size of the larger jug: a green dot marks an amount that has already stood in one of the jugs, and pale ticks are the multiples of the gcd, that is, all the amounts that can be obtained at all.',
  ),
  legend: [
    { cls: 'sw-run', text: bi('вода в кружке', 'water in a jug') },
    { cls: 'sw-ok', text: bi('объём, который уже получен', 'an amount already obtained') },
    { cls: 'sw-pale', text: bi('кратное НОД: его можно получить', 'a multiple of the gcd: it can be obtained') },
    { cls: 'sw-err', text: bi('объём, не кратный НОД (только при протечке)', 'an amount that is not a multiple of the gcd (only with the leak)') },
  ],
  knobs: [
    { id: 'pair', label: bi('Кружки', 'Jugs'), kind: 'choice', default: '3-5', options: Object.keys(PAIRS).map((k) => ({ id: k, label: bi(`${PAIRS[k][0]} и ${PAIRS[k][1]} л`, `${PAIRS[k][0]} and ${PAIRS[k][1]} l`) })) },
    { id: 'moves', label: bi('Ходы', 'Moves'), kind: 'choice', default: 'fillB,pourBA', hidden: true },
  ],
  actions: [act('fillA'), act('fillB'), act('pourAB'), act('pourBA'), act('emptyA'), act('emptyB'), { id: 'reset', label: bi('Вылить всё и начать заново', 'Empty everything and start again'), apply: (p) => ({ ...p, moves: '' }) }],
  breaks: [{ id: 'leak', label: bi('Кружка B протекает: после каждого хода из неё уходит литр', 'Jug B leaks: a litre runs out of it after every move') }],
  breakTitle: bi('Сломайте кувшины', 'Break the jugs'),
  asks: [
    {
      id: 'six-nine',
      prompt: bi('Кружки на 6 и 9 литров. Удастся ли, переливая сколько угодно, получить в одной из них 4 литра?', 'Jugs of 6 and 9 litres. Can you, pouring as long as you like, get 4 litres in one of them?'),
      options: [
        { id: 'yes', text: bi('Да, если ходов достаточно', 'Yes, with enough moves') },
        { id: 'no', text: bi('Нет, никогда', 'No, never') },
      ],
      trigger: (c, _p, broken) => c.kind === 'param' && c.id === 'pair' && c.value === '6-9' && !broken?.has('leak'),
      resolve: (f) => (reachableAmounts(f[0].state.A, f[0].state.B).has(4) ? 'yes' : 'no'),
      why: bi('Каждый ход прибавляет или отнимает целую кружку на 6 или на 9 литров, поэтому в кружках всегда объём вида 6x + 9y, а он делится на НОД(6, 9) = 3. Число 4 на 3 не делится, и никакая последовательность ходов его не даст.', 'Every move adds or removes a whole 6-litre or 9-litre jug, so the jugs always hold an amount of the form 6x + 9y, and that is divisible by gcd(6, 9) = 3. The number 4 is not divisible by 3, and no sequence of moves gives it.'),
    },
  ],
  cards: {
    jugs: { title: bi('Кружки A и B', 'Jugs A and B'), what: bi('Делений нет, поэтому каждый ход доводит кружку до края или до дна. Значит, после каждого хода в каждой кружке объём вида A·x + B·y с целыми x и y.', 'There are no marks, so every move brings a jug to the brim or to the bottom. So after every move each jug holds an amount of the form A·x + B·y with integers x and y.'), who: bi('Вы ходите кнопками действий.', 'You move with the action buttons.'), whoLabel: bi('Кто ходит', 'Who moves') },
    line: { title: bi('Числовая прямая объёмов', 'The number line of amounts'), what: bi('Зелёные точки — объёмы, которые уже побывали в кружках. Все они попадают на бледные засечки кратных НОД, а если ходить долго, засечки заполнятся все до одной: так выглядит соотношение Безу.', 'Green dots are amounts that have already stood in the jugs. All of them land on the pale ticks of the multiples of the gcd, and if you go on long enough, every tick fills: this is what Bézout’s identity looks like.'), who: bi('Отмечает модель после каждого хода.', 'The model marks them after every move.'), whoLabel: bi('Кто отмечает', 'Who marks them') },
  },
  firstTouch: 'act-emptyA',
  autoplay: true,
  size: (n) => (n ? { w: 380, h: 330 } : { w: 760, h: 300 }),
  run: jugRun,
  draw(g, f, v) {
    const n = v.narrow, s = f.state;
    const top = 20, hMax = 170;
    const scale = hMax / Math.max(s.A, s.B);
    const jug = (x: number, cap: number, lv: number, name: string) => {
      const h = cap * scale, y = top + hMax - h, w = n ? 70 : 90;
      return [rect(x, y, w, h, 'cm-sq-a', 4), rect(x + 2, top + hMax - lv * scale, w - 4, lv * scale, 'box box-proc', 2), text(x + w / 2, top + hMax + 16, `${name}: ${lv} / ${cap}`, 'dx-small dx-mono', 0, 'middle')];
    };
    g.append(el('jugs', jugsScene, f.focus === 'jugs' ? 'dx-focus' : '', ...jug(n ? 40 : 80, s.A, s.level[0], 'A'), ...jug(n ? 160 : 230, s.B, s.level[1], 'B')));
    const g0 = gcd(s.A, s.B), M = Math.max(s.A, s.B);
    const lx = n ? 20 : 400, ly = n ? 250 : 120, lw = n ? 340 : 330;
    const X = (k: number) => lx + (k / M) * lw;
    const ln = el('line', jugsScene, f.focus === 'line' ? 'dx-focus' : '', line([lx, ly], [lx + lw, ly], 'wire-thin'));
    for (let k = 0; k <= M; k++) {
      if (k % g0 === 0) ln.append(rect(X(k) - 1, ly - 7, 2, 14, 'box box-zombie', 0));
      if (k % g0 === 0 || k === M) ln.append(text(X(k), ly + 22, String(k), 'dx-small dx-mono dx-muted', 0, 'middle'));
    }
    for (const k of s.seen) ln.append(rect(X(k) - 5, ly - 5, 10, 10, k % g0 === 0 ? 'box box-ok' : 'box box-err', 5));
    g.append(ln);
    g.append(text(lx, ly - 22, t(fmt(bi('получено объёмов: {k} из {all}', 'amounts obtained: {k} of {all}'), { k: String(s.seen.length), all: String(M / g0 + 1) })), 'dx-small'));
  },
  delta(_prev, next, c) {
    const s = next[next.length - 1]?.state;
    if (!s) return null;
    if (c.kind === 'param' && c.id === 'pair') return fmt(bi('Теперь кружки на {A} и {B} {Bn}, НОД равен {g}.', 'The jugs now hold {A} and {B} litres, and the gcd is {g}.'), { A: String(s.A), B: String(s.B), Bn: pluralRu(s.B, ['литр', 'литра', 'литров']), g: String(gcd(s.A, s.B)) });
    if (c.kind === 'action' && c.id !== 'reset') return fmt(bi('В кружках теперь {x} и {y} л.', 'The jugs now hold {x} and {y} l.'), { x: String(s.level[0]), y: String(s.level[1]) });
    return null;
  },
  done: bi('Получите 4 литра кружками на 3 и 5: это задача из фильма «Крепкий орешек 3». Потом выберите кружки на 21 и 15 и отмерьте 3 литра, а затем включите протечку и посмотрите, как на прямой появляются объёмы между засечками.', 'Get 4 litres with the 3 and 5 litre jugs: this is the problem from the film Die Hard 3. Then choose the 21 and 15 litre jugs and measure 3 litres, and after that turn on the leak and watch amounts appear between the ticks.'),
};
