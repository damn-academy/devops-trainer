// csmath.m01.world — «Мир фигур» (lesson 1.3), after the program «Tarski’s
// World» of Jon Barwise and John Etchemendy. Six figures stand on an 8 × 8
// board: triangles, squares and circles of three sizes. A formula with
// quantifiers speaks about this world through the predicates T, S, C (the
// figure is a triangle, a square, a circle), L (x stands left of y) and
// B (x is bigger than y). The model checks the formula object by object for
// its outer quantifier, marks the witness of ∃ and the figure on which ∀
// breaks, and gives the verdict. The learner moves and reshapes figures to
// make a formula false, which turns the negation of a quantifier into an
// action: find one figure on which the formula breaks.

import { h } from '../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import '../csmath.css';
import { show, type Formula } from '../../../engine/proofsteps/logic';
import { el, path, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { evalFO, readFormula, type World } from './logic';

export type Shape = 'T' | 'S' | 'C';
export interface Fig { id: string; shape: Shape; size: 1 | 2 | 3; col: number; row: number }

export const DEFAULT_WORLD = 'a:S3:5,4;b:C1:1,2;c:T2:3,6;d:C3:6,1;e:S1:7,6;f:T1:0,5';

export function parseWorld(src: string): Fig[] {
  return src.split(';').filter(Boolean).map((s) => {
    const [id, ss, pos] = s.split(':');
    const [col, row] = pos.split(',').map(Number);
    return { id, shape: ss[0] as Shape, size: Number(ss[1]) as 1 | 2 | 3, col, row };
  });
}
export const worldString = (figs: Fig[]) => figs.map((f) => `${f.id}:${f.shape}${f.size}:${f.col},${f.row}`).join(';');

export function toWorld(figs: Fig[]): World {
  const idx = (pred: (f: Fig) => boolean) => new Set(figs.flatMap((f, i) => (pred(f) ? [i] : [])));
  const pairs = (pred: (a: Fig, b: Fig) => boolean) => new Set(figs.flatMap((a, i) => figs.flatMap((b, j) => (pred(a, b) ? [`${i},${j}`] : []))));
  return {
    size: figs.length,
    unary: { T: idx((f) => f.shape === 'T'), S: idx((f) => f.shape === 'S'), C: idx((f) => f.shape === 'C') },
    binary: { L: pairs((a, b) => a.col < b.col), B: pairs((a, b) => a.size > b.size) },
  };
}

/** The preset formulas with how they read. */
export const FORMULAS: { id: string; f: string; read: Bi }[] = [
  { id: 'f1', f: '∀x (Sx → ∃y (Cy ∧ Lyx))', read: bi('для каждого квадрата найдётся круг левее него', 'for every square there is a circle to its left') },
  { id: 'f2', f: '∃y (Cy ∧ ∀x (Sx → Lyx))', read: bi('есть круг, который левее всех квадратов', 'there is a circle that is left of all the squares') },
  { id: 'f3', f: '∀x (Cx ∨ Sx)', read: bi('каждая фигура — круг или квадрат', 'every figure is a circle or a square') },
  { id: 'f4', f: '∃x (Tx ∧ ∀y (Ty → ¬Byx))', read: bi('есть треугольник, крупнее которого нет ни одного треугольника', 'there is a triangle with no triangle bigger than it') },
  { id: 'f5', f: '¬∀x (Sx → ∃y (Cy ∧ Lyx))', read: bi('неверно, что для каждого квадрата найдётся круг левее него', 'it is not true that for every square there is a circle to its left') },
  { id: 'f6', f: '∃x (Sx ∧ ∀y (Cy → ¬Lyx))', read: bi('есть квадрат, левее которого нет ни одного круга', 'there is a square with no circle to its left') },
];

const SHAPE: Record<Shape, Bi> = { T: bi('треугольник', 'triangle'), S: bi('квадрат', 'square'), C: bi('круг', 'circle') };
const SIZE: Bi[] = [bi('маленький', 'small'), bi('средний', 'medium'), bi('большой', 'large')];
const figName = (f: Fig): Bi => bi(`${f.id} (${SIZE[f.size - 1].ru} ${SHAPE[f.shape].ru})`, `${f.id} (a ${SIZE[f.size - 1].en} ${SHAPE[f.shape].en})`);

export interface WorldState {
  figs: Fig[];
  formula: string;
  ok: boolean;
  value?: boolean;
  /** The figure the frame looks at, and whether the body held on it. */
  at?: number;
  held?: boolean;
  /** The witness of ∃ or the figure where ∀ breaks. */
  mark?: number;
  sel: string;
}

/** Checks a sentence object by object for its outer quantifier. */
export function worldRun(p: Params): Frame<WorldState>[] {
  const figs = parseWorld(String(p.world || DEFAULT_WORLD));
  const sel = String(p.sel);
  const src = p.formula === 'own' ? String(p.own ?? '') : FORMULAS.find((x) => x.id === p.formula)?.f ?? FORMULAS[0].f;
  const f = readFormula(src);
  const w = toWorld(figs);
  const base = { figs, formula: src, sel };
  if (!f) return [{ id: 'bad', caption: bi('Формулу не удалось прочитать. Пишите кванторы ∀x и ∃y (или Ax и Ey), а предикаты записывайте заглавными буквами T, S, C, L, B перед переменными: Sx, Lyx.', 'The formula cannot be read. Write the quantifiers ∀x and ∃y (or Ax and Ey), and the predicates as the capital letters T, S, C, L, B before the variables: Sx, Lyx.'), state: { ...base, ok: false } }];
  let value: boolean;
  try {
    value = evalFO(f, w);
  } catch {
    return [{ id: 'bad', caption: bi('В формуле осталась переменная без квантора или предикат, которого в этом мире нет. В этом мире есть только предикаты T, S и C с одной переменной и предикаты L и B с двумя переменными.', 'The formula has a variable without a quantifier, or a predicate this world does not have. This world has only the predicates T, S and C with one variable and the predicates L and B with two.'), state: { ...base, ok: false } }];
  }
  const frames: Frame<WorldState>[] = [];
  const outer: Formula = f.k === 'not' ? f.a : f;
  if (outer.k === 'all' || outer.k === 'ex') {
    const body = outer.a;
    let mark: number | undefined;
    for (let i = 0; i < figs.length; i++) {
      const held = evalFO(body, w, { [outer.v]: i });
      if (mark === undefined && ((outer.k === 'all' && !held) || (outer.k === 'ex' && held))) mark = i;
      frames.push({
        id: `obj-${i}`,
        caption: fmt(
          bi('Подставим вместо {v} фигуру {name}: формула {body} на ней {res}.{tail}', 'Put the figure {name} in place of {v}: the formula {body} is {res} on it.{tail}'),
          {
            v: outer.v,
            name: t(figName(figs[i])),
            body: show(body),
            res: t(held ? bi('истинна', 'true') : bi('ложна', 'false')),
            tail: t(mark === i ? (outer.k === 'all' ? bi(' На этой фигуре тело формулы «для всех» не выполняется, а одной такой фигуры достаточно, чтобы вся формула стала ложной.', ' The body of the “for all” formula fails on this figure, and one such figure is enough to make the whole formula false.') : bi(' Эта фигура служит свидетелем: одной такой фигуры достаточно, чтобы формула «существует» стала истинной.', ' This figure is a witness: one such figure is enough to make the “there exists” formula true.')) : bi('', '')),
          },
        ),
        focus: `fig-${figs[i].id}`,
        state: { ...base, ok: true, at: i, held, mark: mark !== undefined && mark <= i ? mark : undefined },
      });
    }
    frames.push({
      id: 'verdict',
      caption: fmt(
        bi('В итоге формула {f} в этом мире {v}. {why}', 'In the end, the formula {f} is {v} in this world. {why}'),
        {
          f: show(f),
          v: t(value ? bi('истинна', 'true') : bi('ложна', 'false')),
          why: t(
            outer.k === 'all'
              ? mark === undefined ? bi('Тело формулы выполнено на каждой фигуре.', 'The body of the formula holds on every figure.') : fmt(bi('Тело формулы не выполняется на фигуре {m}.', 'The body of the formula fails on the figure {m}.'), { m: figs[mark].id })
              : mark === undefined ? bi('Тело формулы не выполнено ни на одной фигуре.', 'The body of the formula holds on no figure.') : fmt(bi('Свидетелем служит фигура {m}.', 'The witness is the figure {m}.'), { m: figs[mark].id }),
          ) + (f.k === 'not' ? t(bi(' Перед квантором стоит отрицание, поэтому значение всей формулы обратное.', ' A negation stands before the quantifier, so the value of the whole formula is the opposite.')) : ''),
        },
      ),
      focus: 'verdict',
      state: { ...base, ok: true, value, mark },
    });
  } else {
    frames.push({ id: 'verdict', caption: fmt(bi('Формула {f} в этом мире {v}.', 'The formula {f} is {v} in this world.'), { f: show(f), v: t(value ? bi('истинна', 'true') : bi('ложна', 'false')) }), focus: 'verdict', state: { ...base, ok: true, value } });
  }
  return frames;
}

const move = (p: Params, fn: (f: Fig) => Fig): Params => {
  const figs = parseWorld(String(p.world || DEFAULT_WORLD)).map((f) => (f.id === p.sel ? fn(f) : f));
  return { ...p, world: worldString(figs) };
};
const free = (p: Params, col: number, row: number) => !parseWorld(String(p.world || DEFAULT_WORLD)).some((f) => f.id !== p.sel && f.col === col && f.row === row);
const selFig = (p: Params) => parseWorld(String(p.world || DEFAULT_WORLD)).find((f) => f.id === p.sel)!;

export const worldScene: Scene<WorldState> = {
  // Show first, act later: the walk plays by itself when the model comes into view (UX round of 31.12.2026).
  autoplay: true,
  id: 'csmath.m01.world',
  title: bi('Мир фигур', 'A world of figures'),
  summary: bi(
    'Доска 8 × 8 с шестью фигурами: треугольниками, квадратами и кругами трёх размеров. Формула с кванторами говорит об этом мире через предикаты T, S, C (фигура — треугольник, квадрат, круг), L (x левее y) и B (x крупнее y). Модель проверяет формулу фигура за фигурой и отмечает свидетеля формулы с ∃ или фигуру, на которой не выполняется тело формулы с ∀. Фигуры можно двигать и менять, а формулу можно выбрать из списка или написать свою.',
    'An 8 × 8 board with six figures: triangles, squares and circles of three sizes. A formula with quantifiers speaks about this world through the predicates T, S, C (the figure is a triangle, a square, a circle), L (x is left of y) and B (x is bigger than y). The model checks the formula figure by figure and marks the witness of a formula with ∃ or the figure on which the body of a formula with ∀ fails. You can move and change the figures, and choose a formula from the list or write your own.',
  ),
  legend: [
    { cls: 'sw-warn', text: bi('фигура, которую модель проверяет на этом шаге', 'the figure the model checks at this step') },
    { cls: 'sw-ok', text: bi('свидетель формулы «существует»', 'the witness of a “there exists” formula') },
    { cls: 'sw-err', text: bi('фигура, на которой не выполняется тело формулы «для всех»', 'the figure on which the body of a “for all” formula fails') },
  ],
  knobs: [
    { id: 'formula', label: bi('Формула', 'Formula'), kind: 'choice', default: 'f1', group: bi('Что проверяем', 'What we check'), options: [...FORMULAS.map((x) => ({ id: x.id, label: bi(`${x.f}: ${x.read.ru}`, `${x.f}: ${x.read.en}`) })), { id: 'own', label: bi('Своя формула (поле под доской)', 'My own formula (the field under the board)') }] },
    { id: 'sel', label: bi('Фигура, которую меняем', 'The figure to change'), kind: 'choice', default: 'b', group: bi('Мир', 'The world'), options: 'abcdef'.split('').map((x) => ({ id: x, label: bi(x, x) })) },
    { id: 'world', label: bi('Расстановка', 'Layout'), kind: 'choice', default: DEFAULT_WORLD, hidden: true },
    { id: 'own', label: bi('Своя формула', 'Own formula'), kind: 'choice', default: '∃x (Sx ∧ Bxx)', hidden: true },
  ],
  actions: [
    { id: 'left', label: bi('Фигуру влево', 'Figure left'), when: (p) => selFig(p).col > 0 && free(p, selFig(p).col - 1, selFig(p).row), apply: (p) => move(p, (f) => ({ ...f, col: f.col - 1 })) },
    { id: 'right', label: bi('Фигуру вправо', 'Figure right'), when: (p) => selFig(p).col < 7 && free(p, selFig(p).col + 1, selFig(p).row), apply: (p) => move(p, (f) => ({ ...f, col: f.col + 1 })) },
    { id: 'up', label: bi('Фигуру вверх', 'Figure up'), when: (p) => selFig(p).row > 0 && free(p, selFig(p).col, selFig(p).row - 1), apply: (p) => move(p, (f) => ({ ...f, row: f.row - 1 })) },
    { id: 'down', label: bi('Фигуру вниз', 'Figure down'), when: (p) => selFig(p).row < 7 && free(p, selFig(p).col, selFig(p).row + 1), apply: (p) => move(p, (f) => ({ ...f, row: f.row + 1 })) },
    { id: 'shape', label: bi('Сменить форму', 'Change the shape'), apply: (p) => move(p, (f) => ({ ...f, shape: f.shape === 'T' ? 'S' : f.shape === 'S' ? 'C' : 'T' })) },
    { id: 'size', label: bi('Сменить размер', 'Change the size'), apply: (p) => move(p, (f) => ({ ...f, size: (f.size % 3) + 1 as 1 | 2 | 3 })) },
    { id: 'reset', label: bi('Вернуть исходный мир', 'Restore the original world'), apply: (p) => ({ ...p, world: DEFAULT_WORLD }) },
  ],
  asks: [
    {
      id: 'order',
      prompt: bi('В исходном мире формула «для каждого квадрата найдётся круг левее него» истинна. Будет ли истинна формула «есть круг, который левее всех квадратов»?', 'In the original world the formula “for every square there is a circle to its left” is true. Will the formula “there is a circle that is left of all the squares” be true?'),
      options: [
        { id: 'yes', text: bi('Да, в этом мире будет', 'Yes, in this world it will') },
        { id: 'no', text: bi('Нет, не будет', 'No, it will not') },
        { id: 'same', text: bi('Это одна и та же формула, поэтому значение всегда совпадёт', 'It is the same formula, so the value always matches') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'formula' && c.value === 'f2' && String(p.world || DEFAULT_WORLD) === DEFAULT_WORLD,
      resolve: (f) => (f[f.length - 1].state.value ? 'yes' : 'no'),
      why: bi('Здесь круг b стоит левее обоих квадратов, поэтому вторая формула тоже истинна. Но значения совпали только в этом мире, а сами формулы разные: в первой формуле у каждого квадрата может быть свой круг, а во второй один круг должен стоять левее всех квадратов сразу. Передвиньте круг b правее квадрата a, и вторая формула станет ложной, а первая может остаться истинной.', 'Here the circle b stands left of both squares, so the second formula is true too. But the values match only in this world, and the formulas themselves differ: in the first formula each square may have a circle of its own, while in the second one circle must stand left of all the squares at once. Move the circle b to the right of the square a, and the second formula becomes false while the first may stay true.'),
    },
  ],
  cards: {
    board: { title: bi('Доска', 'The board'), what: bi('Доска состоит из 8 × 8 клеток. Предикат L сравнивает только столбцы: фигура x левее фигуры y, если столбец фигуры x стоит левее столбца фигуры y.', 'The board has 8 × 8 squares. The predicate L compares only columns: figure x is left of figure y if the column of x is to the left of the column of y.'), who: bi('Фигуры двигаете вы кнопками «Фигуру влево» и другими.', 'You move the figures with the Figure left buttons and the others.'), whoLabel: bi('Кто меняет', 'Who changes it') },
    verdict: { title: bi('Значение формулы', 'The value of the formula'), what: bi('Здесь показано, истинна формула в этом мире или ложна. Формула с ∀ истинна, если её тело выполнено на каждой фигуре, а формула с ∃ истинна, если её тело выполнено хотя бы на одной фигуре.', 'This shows whether the formula is true or false in this world. A formula with ∀ is true if its body holds on every figure, and a formula with ∃ is true if its body holds on at least one.'), who: bi('Значение формулы вычисляет модель.', 'The model computes the value of the formula.'), whoLabel: bi('Кто вычисляет', 'Who computes it') },
    ...Object.fromEntries('abcdef'.split('').map((id) => [`fig-${id}`, { title: bi(`Фигура ${id}`, `Figure ${id}`), what: bi('Фигура служит одним из предметов мира, о котором говорят формулы. У неё есть форма (T, S или C), размер от 1 до 3 и клетка на доске, и формулы говорят только об этих свойствах.', 'The figure is one of the objects of the world the formulas speak about. It has a shape (T, S or C), a size from 1 to 3 and a square on the board, and formulas speak only about these properties.'), who: bi('Фигуру меняете вы: выберите её ручкой «Фигура, которую меняем» и нажимайте кнопки «Фигуру влево», «Сменить форму» и другие.', 'You change the figure: pick it with the knob The figure to change and press the Figure left, Change the shape and other buttons.'), whoLabel: bi('Кто меняет', 'Who changes it') }])),
  },
  size: (n) => (n ? { w: 380, h: 470 } : { w: 860, h: 380 }),
  run: (p) => worldRun(p),
  draw(g, f, v) {
    const n = v.narrow;
    const st = f.state;
    const cs = n ? 40 : 42, x0 = n ? 30 : 30, y0 = n ? 30 : 20;
    const board = el('board', worldScene, '');
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) board.append(rect(x0 + c * cs, y0 + r * cs, cs, cs, (r + c) % 2 ? 'cm-sq-b' : 'cm-sq-a', 0));
    g.append(board);
    st.figs.forEach((fg, i) => {
      const cx = x0 + fg.col * cs + cs / 2, cy = y0 + fg.row * cs + cs / 2;
      const r = 6 + fg.size * 4;
      const markCls = st.mark === i ? (frameIsAllBreak(st) ? 'box-err' : 'box-ok') : st.at === i ? 'box-warn' : fg.id === st.sel ? 'box-proc' : 'box';
      const shape = fg.shape === 'C' ? circle(cx, cy, r, markCls) : fg.shape === 'S' ? rect(cx - r, cy - r, 2 * r, 2 * r, markCls, 2) : path(`M${cx} ${cy - r} L${cx + r} ${cy + r} L${cx - r} ${cy + r} Z`, markCls);
      g.append(el(`fig-${fg.id}`, worldScene, st.at === i ? 'dx-pop' : '', shape, text(cx, cy + 4, fg.id, 'dx-small dx-mono', 0, 'middle')));
    });
    const tx = n ? 30 : 400, ty = n ? 380 : 50;
    const val = el('verdict', worldScene, '');
    val.append(text(tx, ty, `${t(bi('формула', 'formula'))}: ${st.formula}`, 'dx-small dx-mono', n ? 46 : 60));
    if (st.ok && st.value !== undefined) val.append(rect(tx, ty + 30, 200, 34, st.value ? 'box-ok' : 'box-err', 6), text(tx + 100, ty + 52, t(st.value ? bi('истинна', 'true') : bi('ложна', 'false')), 'dx-big', 0, 'middle'));
    g.append(val);
    if (!n) g.append(text(tx, 330, t(bi('T — треугольник, S — квадрат, C — круг, Lxy — x левее y, Bxy — x крупнее y', 'T triangle, S square, C circle, Lxy x is left of y, Bxy x is bigger than y')), 'dx-small dx-muted', 60));
  },
  below(_f, p, api) {
    const input = h('input', { type: 'text', value: String(p.own ?? ''), 'aria-label': t(bi('Своя формула', 'Your own formula')), spellcheck: 'false', style: 'font-family: var(--mono, monospace); width: min(100%, 28rem)' }) as HTMLInputElement;
    const go = () => api.change({ kind: 'param', id: 'own', value: input.value }, { ...p, own: input.value, formula: 'own' });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    return h('div.dx-cmds', {},
      h('label', {}, t(bi('Своя формула: ', 'Your own formula: ')), input),
      h('button.btn', { type: 'button', onclick: go }, t(bi('Проверить в этом мире', 'Check in this world'))),
      h('p.small', {}, t(bi('Пишите ∀x и ∃y или Ax и Ey, «и» как &, «или» как |, «не» как ~, «если…, то» как ->. Переменные обозначайте буквами от s до z.', 'Write ∀x and ∃y or Ax and Ey, “and” as &, “or” as |, “not” as ~, “if … then” as ->. Use the letters s to z for variables.'))),
    );
  },
  delta(_prev, next, c) {
    const last = next[next.length - 1].state;
    if (c.kind === 'action' || (c.kind === 'param' && c.id !== 'sel')) return last.ok ? (last.value ? bi('Теперь формула в этом мире истинна.', 'The formula is now true in this world.') : bi('Теперь формула в этом мире ложна.', 'The formula is now false in this world.')) : null;
    return null;
  },
  done: bi('Выберите первую формулу и передвиньте фигуры так, чтобы она стала ложной: для этого хватит одного квадрата, левее которого нет круга. Затем сравните пятую и шестую формулы: при любой расстановке их значения совпадают.', 'Choose the first formula and move the figures so that it becomes false: one square with no circle to its left is enough. Then compare the fifth and sixth formulas: in every layout their values match.'),
};

function frameIsAllBreak(st: WorldState): boolean {
  const f = readFormula(st.formula);
  const outer = f && f.k === 'not' ? f.a : f;
  return !!outer && outer.k === 'all';
}

function circle(cx: number, cy: number, r: number, cls: string): SVGElement {
  return path(`M${cx - r} ${cy} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0`, cls);
}

