// csmath.m14.elimination — «Исключение» (lesson 14.3). The augmented
// matrix of a 3 × 3 system on the left and its three planes in space on the
// right. The learner picks a row operation (subtract k times one row from
// another, swap two rows) or asks for the next step of Gaussian elimination;
// each operation is a frame, so the step bar replays the whole elimination.
// A row operation turns one plane about the common points of the system and
// never moves them. Presets: one solution, two parallel planes, a «prism»
// (three planes meeting pairwise in parallel lines) and a line of solutions.
// The break forgets to change the right-hand side, and the planes move.

import { bi, t, type Bi } from '../../../core/i18n';
import type { Frame } from '../../deep/explainers/kit';
import type { PlaneModel } from '../../../engine/plane/model';
import type { PlaneItem } from '../../../engine/scene/plane';
import type { Obj } from '../../../engine/scene';
import { applyOp, contradiction, decodeOps, echelon, encodeOps, kind, nextOp, num, solve, vec, zeroRow, type Op, type Row } from './logic';
import '../m00/plane-legend.css';

type V3 = [number, number, number];

export const SYSTEMS: Record<string, { rows: Row[]; centre: V3; ru: string; en: string }> = {
  one: { rows: [[1, 1, 1, 6], [2, 1, -1, 1], [1, -1, 2, 5]], centre: [1, 2, 3], ru: 'одно решение', en: 'one solution' },
  parallel: { rows: [[1, 1, 1, 2], [2, 2, 2, 9], [1, -1, 1, 1]], centre: [1, 0.5, 1], ru: 'две параллельные плоскости', en: 'two parallel planes' },
  prism: { rows: [[1, 1, 1, 1], [1, -1, 1, 1], [2, 0, 2, 7]], centre: [1, 0, 1], ru: '«призма»: прямые пересечения параллельны', en: 'a “prism”: the lines of intersection are parallel' },
  many: { rows: [[1, 1, 1, 3], [1, -1, 1, 1], [2, 0, 2, 4]], centre: [1, 1, 1], ru: 'прямая решений', en: 'a line of solutions' },
};

export interface ElimState {
  preset: string;
  rows: Row[];
  start: Row[];
  op: Op | null;
  step: number;
  broken: boolean;
}

/** The operations kept in the hidden parameter belong to the preset written before the bar: «one|s1,0,2». */
export function opsOf(p: Record<string, unknown>): Op[] {
  const [preset, list] = String(p.ops ?? '').split('|');
  return preset === String(p.preset) ? decodeOps(list ?? '') : [];
}
const withOp = (p: Record<string, unknown>, op: Op) => ({ ...p, ops: `${p.preset}|${encodeOps([...opsOf(p), op])}` });

export function elimRun(p: Record<string, unknown>, broken: Set<string> = new Set()): Frame<ElimState>[] {
  const preset = SYSTEMS[String(p.preset)] ? String(p.preset) : 'one';
  const start = SYSTEMS[preset].rows;
  const bad = broken.has('no-rhs');
  const frames: Frame<ElimState>[] = [{ id: 'start', caption: bi('Исходная система: три уравнения, три плоскости.', 'The original system: three equations, three planes.'), state: { preset, rows: start, start, op: null, step: 0, broken: bad } }];
  let rows = start;
  opsOf({ ...p, preset }).slice(0, 12).forEach((op, n) => {
    rows = applyOp(rows, op, bad);
    frames.push({ id: `op${n + 1}`, caption: caption(op, rows, start, bad), state: { preset, rows, start, op, step: n + 1, broken: bad } });
  });
  return frames;
}

const R = (i: number) => i + 1;

function caption(op: Op, rows: Row[], start: Row[], bad: boolean): Bi {
  if (op.t === 'swap') return bi(`Строки ${R(op.i)} и ${R(op.j)} поменялись местами. Уравнения те же, поэтому плоскости и их общие точки не изменились, сменился только порядок.`, `Rows ${R(op.i)} and ${R(op.j)} were swapped. The equations are the same, so the planes and their common points did not change, only the order did.`);
  const k = num(op.k), kEn = num(op.k, 'en');
  const head = bi(`Из строки ${R(op.i)} вычли строку ${R(op.j)}, умноженную на ${k}.`, `Row ${R(op.j)} times ${kEn} was subtracted from row ${R(op.i)}.`);
  let tail: Bi;
  if (bad) tail = bi(' Правую часть программа не изменила, поэтому плоскость строки не повернулась вокруг общих точек, а сдвинулась, и решения стали другими.', ' The program did not change the right-hand side, so the plane of the row did not turn about the common points but moved, and the solutions changed.');
  else if (contradiction(rows[op.i])) tail = bi(` Получилось уравнение 0 = ${num(rows[op.i][3])}: оно не выполняется ни при каких x, y, z, значит, у системы нет решений. Плоскости и раньше не имели общей точки, исключение это только показало.`, ` The result is the equation 0 = ${num(rows[op.i][3], 'en')}: it fails for every x, y, z, so the system has no solutions. The planes had no common point before either; elimination only revealed it.`);
  else if (zeroRow(rows[op.i])) tail = bi(' Строка обнулилась целиком, 0 = 0: это уравнение следовало из остальных, и решений бесконечно много, они лежат на общей прямой.', ' The row became all zeros, 0 = 0: this equation followed from the others, and there are infinitely many solutions lying on the common line.');
  else tail = bi(` Новая строка — следствие двух старых, поэтому плоскость строки ${R(op.i)} повернулась, но прошла через те же общие точки, что и раньше.${echelon(rows) && kind(start) === 'one' ? ' Матрица приняла ступенчатый вид: последняя строка даёт z, а дальше остальные неизвестные находятся снизу вверх.' : ''}`, ` The new row follows from the two old ones, so the plane of row ${R(op.i)} turned but passes through the same common points as before.${echelon(rows) && kind(start) === 'one' ? ' The matrix is now in echelon form: the last row gives z, and the other unknowns follow from the bottom up.' : ''}`);
  return bi(head.ru + tail.ru, head.en + tail.en);
}

const rowChoice = (id: string, ru: string, en: string, d: string) => ({
  id, label: bi(ru, en), kind: 'choice' as const, default: d, group: bi('Операция со строками', 'Row operation'),
  options: [0, 1, 2].map((i) => ({ id: String(i), label: bi(`строка ${R(i)}`, `row ${R(i)}`) })),
});

const fmt = (x: number) => num(x, 'en').padStart(5);
const rowText = (r: Row) => `${fmt(r[0])} ${fmt(r[1])} ${fmt(r[2])} │ ${fmt(r[3])}`;

function status(s: ElimState): Bi {
  if (s.rows.some(contradiction)) return bi('Есть строка 0 = число: решений нет', 'A row 0 = number: no solutions');
  const k = kind(s.rows);
  if (!echelon(s.rows)) return bi('Цель — нули под диагональю', 'The goal: zeros below the diagonal');
  if (k === 'one') {
    const x = solve(s.rows);
    return x ? bi(`Ступенчатый вид: решение ${vec(x)}`, `Echelon form: solution ${vec(x, 'en')}`) : bi('', '');
  }
  return k === 'many' ? bi('Строка 0 = 0: решений бесконечно много', 'A row 0 = 0: infinitely many solutions') : bi('Решений нет', 'No solutions');
}

const FAMS = ['accent', 'muted', 'model'] as const;
/** Where the number of each row is written on its plane: the point of the plane nearest to this spot. */
const TAGS: V3[] = [[1.6, -1.2, 1.2], [-1.6, 1.2, 1.2], [1.2, 1.6, -1.2]];

export const eliminationModel: PlaneModel<ElimState> = {
  id: 'csmath.m14.elimination',
  block: 'csmath',
  title: bi('Исключение', 'Elimination'),
  summary: bi(
    'Слева — расширенная матрица системы: в каждой строке коэффициенты при x, y, z и после черты правая часть. Справа — три плоскости этих уравнений, и номер строки подписан на её плоскости. Выберите, из какой строки что вычесть и с каким множителем, и нажмите «Вычесть»; кнопка «Следующий шаг за меня» делает очередной шаг метода Гаусса сама. Смотрите, как плоскость изменённой строки поворачивается, а общие точки трёх плоскостей остаются на месте. Каждая операция — отдельный шаг, полоса шагов над рисунком прокручивает их заново.',
    'On the left is the augmented matrix of the system: each row holds the coefficients of x, y, z and, after the bar, the right-hand side. On the right are the three planes of these equations, and the number of each row is written on its plane. Choose which row to subtract from which and with what factor, and press “Subtract”; the button “Next step for me” performs the next step of Gaussian elimination itself. Watch how the plane of the changed row turns while the common points of the three planes stay in place. Every operation is a step of its own, and the step bar above the drawing replays them.',
  ),
  concepts: ['csmath.linear-system', 'csmath.gaussian-elimination'],
  knobs: [
    {
      id: 'preset', label: bi('Система', 'System'), kind: 'choice', default: 'one', group: bi('Система', 'System'),
      options: Object.entries(SYSTEMS).map(([id, s]) => ({ id, label: bi(s.ru, s.en) })),
    },
    rowChoice('target', 'Из какой строки вычитать', 'Row to subtract from', '1'),
    rowChoice('source', 'Какую строку вычитать', 'Row to subtract', '0'),
    { id: 'k', label: bi('Множитель k', 'Factor k'), kind: 'range', default: 2, min: -3, max: 3, step: 0.5, group: bi('Операция со строками', 'Row operation') },
    { id: 'yaw', label: bi('Поворот рисунка, градусы', 'Turn of the drawing, degrees'), kind: 'range', default: 30, min: 0, max: 345, step: 15, group: bi('Вид', 'View') },
    { id: 'pitch', label: bi('Наклон камеры, градусы', 'Camera tilt, degrees'), kind: 'range', default: 20, min: 0, max: 90, step: 15, group: bi('Вид', 'View') },
    { id: 'ops', label: bi('Сделанные операции', 'Operations done'), kind: 'choice', default: '', hidden: true },
  ],
  actions: [
    {
      id: 'sub', label: bi('Вычесть: строка − k · другая строка', 'Subtract: row − k · other row'),
      apply: (p) => withOp(p, { t: 'sub', i: Number(p.target), j: Number(p.source), k: Number(p.k) }),
      when: (p) => p.target !== p.source && Number(p.k) !== 0 && opsOf(p).length < 12,
    },
    { id: 'swap', label: bi('Поменять эти две строки местами', 'Swap these two rows'), apply: (p) => withOp(p, { t: 'swap', i: Number(p.target), j: Number(p.source) }), when: (p) => p.target !== p.source && opsOf(p).length < 12 },
    {
      id: 'next', label: bi('Следующий шаг за меня', 'Next step for me'),
      apply: (p) => {
        const f = elimRun(p).slice(-1)[0];
        const op = nextOp(f.state.rows);
        return op ? withOp(p, op) : p;
      },
      when: (p) => nextOp(elimRun(p).slice(-1)[0].state.rows) !== null && opsOf(p).length < 12,
    },
    { id: 'reset', label: bi('Начать заново', 'Start over'), apply: (p) => ({ ...p, ops: '' }), when: (p) => opsOf(p).length > 0 },
  ],
  breaks: [{ id: 'no-rhs', label: bi('Вычитать строки, не трогая правую часть', 'Subtract rows without touching the right-hand side') }],
  breakTitle: bi('Сломать исключение', 'Break the elimination'),
  rotate: { yaw: 'yaw', pitch: 'pitch', step: 15 },
  cards: {
    plane: { title: bi('Три плоскости', 'Three planes'), what: bi('Каждое уравнение ax + by + cz = d задаёт плоскость в пространстве. Решения системы — точки, общие для всех трёх плоскостей: одна точка, прямая или ничего. Рисунок сдвинут так, что в его центре лежит общая точка или середина картины.', 'Each equation ax + by + cz = d defines a plane in space. The solutions of the system are the points common to all three planes: a point, a line or nothing. The drawing is shifted so that its centre holds the common point or the middle of the picture.'), who: bi('Перетащите рисунок, чтобы повернуть камеру.', 'Drag the drawing to turn the camera.'), whoLabel: bi('Как повернуть', 'How to turn it') },
    matrix: { title: bi('Расширенная матрица', 'The augmented matrix'), what: bi('Коэффициенты уравнений по строкам, правые части — после черты. Метод Гаусса добивается нулей под диагональю, вычитая из строк кратные других строк.', 'The coefficients of the equations by rows, the right-hand sides after the bar. Gaussian elimination aims for zeros below the diagonal by subtracting multiples of rows from other rows.'), who: bi('Выберите строки и множитель на ручках и нажмите «Вычесть».', 'Choose the rows and the factor on the knobs and press “Subtract”.'), whoLabel: bi('Как изменить', 'How to change it') },
  },
  legend: [
    { cls: 'pl-fam-accent', text: bi('плоскость строки 1', 'the plane of row 1') },
    { cls: 'pl-fam-muted', text: bi('плоскость строки 2', 'the plane of row 2') },
    { cls: 'pl-fam-model', text: bi('плоскость строки 3', 'the plane of row 3') },
    { cls: 'pl-fam-error', text: bi('общая точка или прямая решений', 'the common point or line of solutions') },
  ],
  asks: [
    {
      id: 'point-stays',
      prompt: bi('Вы уже сделали одну операцию и видели, как повернулась плоскость. Теперь вы снова вычитаете из строки другую строку, умноженную на число. Что станет с плоскостями и с точкой, где все три пересекаются?', 'You have already done one operation and seen a plane turn. Now you again subtract another row times a number from a row. What happens to the planes and to the point where all three meet?'),
      options: [
        { id: 'same', text: bi('Плоскость этой строки повернётся, а общая точка останется на месте', 'The plane of that row turns, and the common point stays in place') },
        { id: 'moves', text: bi('Общая точка сдвинется: у новой системы другое решение', 'The common point moves: the new system has another solution') },
        { id: 'gone', text: bi('Плоскость этой строки исчезнет, и уравнений станет два', 'The plane of that row disappears, and two equations remain') },
      ],
      trigger: (c, p) => c.kind === 'action' && (c.id === 'sub' || c.id === 'next') && String(p.preset) === 'one' && opsOf(p).length > 0,
      resolve: (f) => {
        const s = f[f.length - 1].state;
        const a = solve(s.start), b = solve(s.rows);
        return a && b && a.every((x, i) => Math.abs(x - b[i]) < 1e-9) ? 'same' : 'moves';
      },
      why: bi('Точка, которая удовлетворяет двум уравнениям, удовлетворяет и их разности с любым множителем. Поэтому новая плоскость проходит через все общие точки старых, а обратный шаг вернёт старое уравнение: решения системы не меняются, меняется только вид уравнений.', 'A point that satisfies two equations also satisfies their difference with any factor. So the new plane passes through all the common points of the old ones, and the reverse step brings the old equation back: the solutions of the system do not change, only the form of the equations does.'),
    },
  ],
  tasks: [
    { id: 'triangle', label: bi('Для системы с одним решением получите нули под диагональю.', 'For the system with one solution get zeros below the diagonal.'), check: { when: 'plane.values.isone = true && plane.values.echelon = true' }, hint: bi('Сначала уберите x из строк 2 и 3, вычитая строку 1, затем уберите y из строки 3, вычитая новую строку 2.', 'First remove x from rows 2 and 3 by subtracting row 1, then remove y from row 3 by subtracting the new row 2.') },
    { id: 'contra', label: bi('Для системы без решений получите строку 0 = 5.', 'For a system with no solutions get the row 0 = 5.'), check: { when: 'plane.values.contradiction = true' }, hint: bi('Выберите «две параллельные плоскости» и вычтите из строки 2 строку 1 с множителем 2.', 'Choose two parallel planes and subtract row 1 times 2 from row 2.') },
    { id: 'line', label: bi('Для прямой решений получите строку из одних нулей.', 'For the line of solutions get a row of zeros.'), check: { when: 'plane.values.ismany = true && plane.values.zerorow = true' }, hint: bi('Третье уравнение — сумма первых двух. Вычтите строку 1, а затем новую строку 2.', 'The third equation is the sum of the first two. Subtract row 1, then the new row 2.') },
  ],
  firstTouch: 'act-sub',
  run: (p, broken) => elimRun(p, broken),
  size: (n) => (n ? { w: 360, h: 560 } : { w: 700, h: 420 }),
  plane: (f, p, narrow) => {
    const s = f.state;
    const c = SYSTEMS[s.preset].centre;
    const items: PlaneItem[] = [];
    s.rows.forEach((r, i) => {
      if (r.slice(0, 3).every((x) => Math.abs(x) < 1e-9)) return;
      const n: V3 = [r[0], r[1], r[2]];
      // The scene is centred on c: the plane n·x = d becomes n·y = d − n·c.
      const d = r[3] - (n[0] * c[0] + n[1] * c[1] + n[2] * c[2]);
      items.push({ t: 'plane3', normal: n, d, fam: FAMS[i] });
      // The row number sits on its plane: a tiny arrow along the normal carries the label.
      const tg = TAGS[i], nn = n[0] * n[0] + n[1] * n[1] + n[2] * n[2];
      const k = (n[0] * tg[0] + n[1] * tg[1] + n[2] * tg[2] - d) / nn;
      const at: V3 = [tg[0] - k * n[0], tg[1] - k * n[1], tg[2] - k * n[2]];
      const e = 0.02 / Math.sqrt(nn);
      items.push({ t: 'vector3', from: at, to: [at[0] + e * n[0], at[1] + e * n[1], at[2] + e * n[2]], fam: FAMS[i], label: String(R(i)) });
    });
    if (!s.broken) {
      if (s.preset === 'one') items.push({ t: 'cloud3', pts: [[0, 0, 0], [0.06, 0, 0], [-0.06, 0, 0], [0, 0.06, 0], [0, -0.06, 0], [0, 0, 0.06], [0, 0, -0.06]], fam: 'error' });
      if (s.preset === 'many') items.push({ t: 'cloud3', pts: Array.from({ length: 25 }, (_, k) => { const tt = -2.4 + k * 0.2; return [tt, 0, -tt] as V3; }), fam: 'error' });
    }
    const box = narrow ? { x: 0, y: 170, w: 360, h: 390 } : { x: 290, y: 0, w: 410, h: 420 };
    return { props: { d3: { yaw: Number(p.yaw), pitch: Number(p.pitch), radius: 2.5 }, axes: false, items }, box };
  },
  extra: (f, v) => {
    const s = f.state;
    const x0 = v.narrow ? 10 : 10, y0 = v.narrow ? 6 : 90;
    const out: Obj[] = [
      { key: 'm-head', kind: 'text', x: x0, y: y0, w: 270, h: 16, label: `      x     y     z │     b`, state: 'muted', props: { mono: true } },
    ];
    s.rows.forEach((r, i) => {
      out.push({ key: `m-row${i}`, kind: 'text', x: x0, y: y0 + 24 * (i + 1), w: 270, h: 16, label: `${R(i)}: ${rowText(r)}`, state: contradiction(r) ? 'err' : undefined, props: { mono: true }, card: 'matrix' });
    });
    const st = status(s);
    out.push({ key: 'm-status', kind: 'text', x: x0, y: y0 + 24 * 4 + 6, w: 270, h: 16, label: t(st), state: s.rows.some(contradiction) ? 'err' : echelon(s.rows) ? 'ok' : 'muted', props: { size: 'small' } });
    if (s.op) {
      const o = s.op;
      const opText = o.t === 'swap' ? bi(`шаг ${s.step}: строки ${R(o.i)} ↔ ${R(o.j)}`, `step ${s.step}: rows ${R(o.i)} ↔ ${R(o.j)}`) : bi(`шаг ${s.step}: строка ${R(o.i)} − ${num(o.k)} · строка ${R(o.j)}`, `step ${s.step}: row ${R(o.i)} − ${num(o.k, 'en')} · row ${R(o.j)}`);
      out.push({ key: 'm-op', kind: 'text', x: x0, y: y0 + 24 * 5 + 6, w: 270, h: 16, label: t(opText), props: { size: 'small' } });
    }
    return out;
  },
  values: (f) => {
    const s = f.state;
    return { preset: s.preset, isone: s.preset === 'one', ismany: s.preset === 'many', echelon: echelon(s.rows), contradiction: s.rows.some(contradiction), zerorow: s.rows.some(zeroRow), steps: s.step, kind: kind(s.rows) };
  },
  describe: (f) => {
    const s = f.state;
    const sys = SYSTEMS[s.preset];
    const rowsRu = s.rows.map((r, i) => `строка ${R(i)}: ${r.slice(0, 3).map((x) => num(x)).join(', ')} | ${num(r[3])}`).join('; ');
    const rowsEn = s.rows.map((r, i) => `row ${R(i)}: ${r.slice(0, 3).map((x) => num(x, 'en')).join(', ')} | ${num(r[3], 'en')}`).join('; ');
    const st = status(s);
    return bi(`Система «${sys.ru}», сделано операций: ${s.step}. ${rowsRu}. ${st.ru}.`, `System “${sys.en}”, operations done: ${s.step}. ${rowsEn}. ${st.en}.`);
  },
  delta: (_prev, next, c) => {
    if (c.kind === 'param' && c.id === 'preset') {
      const s = next[0]?.state;
      return s ? bi(`Новая система: ${SYSTEMS[s.preset].ru}. Операции начинаются заново.`, `A new system: ${SYSTEMS[s.preset].en}. The operations start over.`) : null;
    }
    if (c.kind === 'break') return next[0]?.state.broken ? bi('Теперь вычитание не меняет правую часть. Сделайте операцию и посмотрите: плоскость сдвигается, и общая точка уходит.', 'Now subtraction does not change the right-hand side. Do an operation and watch: the plane moves, and the common point leaves.') : bi('Вычитание снова меняет всю строку, включая правую часть.', 'Subtraction changes the whole row again, including the right-hand side.');
    return null;
  },
  done: bi('Пройдите все четыре системы до конца: у одной исключение заканчивается решением, у двух — строкой 0 = 5, у последней — строкой 0 = 0.', 'Take all four systems to the end: for one, elimination ends with a solution, for two of them with the row 0 = 5, and for the last with the row 0 = 0.'),
};
