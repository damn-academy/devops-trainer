// csintro.cellular — «Клеточный автомат» (plan, module 14, lesson 14.4,
// for the curious). A row of cells, white or black; at each step every cell
// looks at itself and its two neighbours and takes the colour the rule gives
// for that triple. The rule's eight entries are drawn above the grid, and
// each new row lights up the entries it used. Rows go from top to bottom, so
// the picture is the history of the row. The knobs pick the rule (110, 30,
// 90) and the starting row (one black cell on the right or a random row);
// the row wraps around at its ends.

import { bi, fmt, t } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import './m14.css';
import { el, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

export interface CS {
  rows: number[][];
  rule: number;
  /** Which of the eight triples the last row used. */
  used: boolean[];
}

const TRIPLES = [7, 6, 5, 4, 3, 2, 1, 0];

/** One step of an elementary cellular automaton on a ring (also used by the test). */
export function caStep(row: number[], rule: number): number[] {
  const n = row.length;
  return row.map((_, i) => (rule >> ((row[(i - 1 + n) % n] << 2) | (row[i] << 1) | row[(i + 1) % n])) & 1);
}

export function caRun(p: Params): Frame<CS>[] {
  const rule = Number(p.rule ?? 110);
  const n = 40;
  const steps = 18;
  let row: number[] = Array.from({ length: n }, (_, i) => (p.start === 'random' ? ((i * 37 + 11) % 7 < 3 ? 1 : 0) : i === n - 2 ? 1 : 0));
  const rows = [row];
  const frames: Frame<CS>[] = [{ id: 'start', focus: 'grid', state: { rows: [...rows], rule, used: TRIPLES.map(() => false) },
    caption: fmt(bi('На поле стоит начальный ряд из {n} клеток. Правило {r} записано над полем: для каждой тройки «левый сосед, клетка, правый сосед» оно говорит, какого цвета станет клетка.', 'A starting row of {n} cells. Rule {r} is drawn above the grid: for each triple of left neighbour, cell and right neighbour it says what colour the cell becomes.'), { n, r: rule }) }];
  for (let s = 1; s <= steps; s++) {
    const used = TRIPLES.map(() => false);
    for (let i = 0; i < n; i++) used[7 - ((row[(i - 1 + n) % n] << 2) | (row[i] << 1) | row[(i + 1) % n])] = true;
    row = caStep(row, rule);
    rows.push(row);
    const black = row.reduce((a, b) => a + b, 0);
    frames.push({ id: `row${s}`, focus: 'grid', state: { rows: [...rows], rule, used },
      caption: fmt(bi('Автомат построил ряд {s}: каждая клетка посмотрела на себя и двух соседей в ряду выше и взяла цвет из правила. Число чёрных клеток теперь равно {b}, а в правиле над полем подсвечены тройки, которые встретились на этом шаге.', 'The automaton has built row {s}: each cell looked at itself and its two neighbours in the row above and took its colour from the rule. The number of black cells is now {b}, and the triples met in this step are highlighted in the rule above the grid.'), { s, b: black }) });
  }
  return frames;
}

export const cellularScene: Scene<CS> = {
  id: 'csintro.cellular',
  title: bi('Клеточный автомат', 'A cellular automaton'),
  summary: bi('Ряд клеток меняется шаг за шагом по одному правилу для каждой тройки соседей, а ряды рисуются сверху вниз. Правило 110 при всей простоте универсально, правило 30 даёт хаос, а правило 90 рисует правильный узор. Рамкой в правиле над полем подсвечены тройки соседей, которые встретились на последнем шаге.', 'A row of cells changes step by step by one rule for each triple of neighbours, and the rows are drawn from top to bottom. Rule 110, for all its simplicity, is universal, rule 30 gives chaos, and rule 90 draws a regular pattern. A frame in the rule above the grid highlights the triples of neighbours met at the last step.'),
  legend: [
    { cls: 'sw-warn', text: bi('тройка соседей, встреченная на этом шаге', 'a triple of neighbours met at this step') },
  ],
  knobs: [
    { id: 'rule', label: bi('Правило', 'Rule'), kind: 'choice', default: '110', options: [{ id: '110', label: bi('110', '110') }, { id: '30', label: bi('30', '30') }, { id: '90', label: bi('90', '90') }] },
    { id: 'start', label: bi('Начальный ряд', 'Starting row'), kind: 'choice', default: 'one', options: [{ id: 'one', label: bi('одна чёрная клетка', 'one black cell') }, { id: 'random', label: bi('случайный ряд', 'a random row') }] },
  ],
  cards: {
    rule: { title: bi('Правило', 'The rule'), what: bi('Над полем показаны восемь возможных троек «левый сосед, клетка, правый сосед», и под каждой тройкой стоит цвет, который получит клетка. Если прочитать восемь ответов как двоичное число, получится номер правила: у правила 110 это 01101110.', 'Above the grid are the eight possible triples of left neighbour, cell and right neighbour, and under each triple is the colour the cell will get. Read as a binary number, the eight answers give the number of the rule: for rule 110 it is 01101110.'), who: bi('Ручка «Правило».', 'The knob “Rule”.'), whoLabel: bi('Что меняет', 'What changes it') },
    grid: { title: bi('Поле', 'The grid'), what: bi('Каждый ряд показывает состояние автомата в один момент, а следующий ряд получается из предыдущего по правилу. Ряд замкнут в кольцо, поэтому соседей для крайних клеток берут с другого края ряда.', 'Each row is the state of the automaton at one moment, and the next row is obtained from the previous one by the rule. The row is closed into a ring, so the end cells take their neighbours from the other end of the row.'), who: bi('Поле растёт на один ряд с каждым шагом.', 'The grid grows by one row with each step.'), whoLabel: bi('Как меняется', 'How it changes') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 260 } : { w: 860, h: 430 }),
  run: (p) => caRun(p),
  draw(g, f, v) {
    const st = f.state;
    const cw = v.narrow ? 36 : 52;
    const ruleG = el('rule', cellularScene, '');
    TRIPLES.forEach((tr, k) => {
      const x = 10 + k * (cw + (v.narrow ? 9 : 52));
      const bits = [(tr >> 2) & 1, (tr >> 1) & 1, tr & 1];
      if (st.used[k]) ruleG.append(rect(x - 3, 4, cw + 6, 42, 'box-warn', 4));
      bits.forEach((b, j) => ruleG.append(rect(x + j * (cw / 3), 8, cw / 3 - 1, 14, b ? 'ca-on' : 'ca-off', 1)));
      const out = (st.rule >> tr) & 1;
      ruleG.append(rect(x + cw / 3, 26, cw / 3 - 1, 14, out ? 'ca-on' : 'ca-off', 1));
    });
    g.append(ruleG);
    const n = st.rows[0].length;
    const size = v.narrow ? 9 : 18;
    const gridG = el('grid', cellularScene, '');
    st.rows.forEach((r, y) => r.forEach((c, x) => { if (c) gridG.append(rect(10 + x * size, 60 + y * size, size - 1, size - 1, 'ca-on', 0)); }));
    gridG.append(rect(8, 58, n * size + 2, st.rows.length * size + 2, 'ca-frame', 2));
    g.append(gridG);
    g.append(text(10, 60 + st.rows.length * size + 18, t(fmt(bi('правило {r}, шаг {s}', 'rule {r}, step {s}'), { r: st.rule, s: st.rows.length - 1 })), 'dx-small dx-muted'));
  },
  delta: (_a, next, c) => (c.kind === 'param' ? fmt(bi('Вы выбрали правило {r}, и поле построено заново с начального ряда.', 'You chose rule {r}, and the grid is built again from the starting row.'), { r: next[0].state.rule }) : null),
  done: bi('Сравните три правила с одной чёрной клеткой: правило 90 рисует правильный треугольный узор, правило 30 даёт хаос, а правило 110 рисует движущиеся структуры, которые сталкиваются между собой. Такие структуры Кук и использовал, чтобы построить в правиле 110 любую машину Тьюринга.', 'Compare the three rules with one black cell: rule 90 draws a regular triangular pattern, rule 30 gives chaos, and rule 110 draws moving structures that collide with each other. Cook used exactly such structures to build any Turing machine in rule 110.'),
};
