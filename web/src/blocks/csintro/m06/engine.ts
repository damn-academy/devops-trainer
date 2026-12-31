// csintro.difference-engine — «Разностная машина» (lesson 6.5). Three
// columns of digit wheels hold the value of a polynomial and its first and
// second differences. One turn of the crank adds the first difference to the
// value and the second difference to the first, so the machine tabulates a
// polynomial of degree two with additions only, as Babbage's engines did
// (Computer History Museum, «How it works»). The break sets a wrong first
// difference: every later value is off, and the table beside the columns
// shows where the printed numbers part from the polynomial.

import { bi, fmt, t, type Bi } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';

interface Poly {
  id: string;
  label: string;
  f: (x: number) => number;
}

export const POLYS: Poly[] = [
  { id: 'euler', label: 'x² + x + 41', f: (x) => x * x + x + 41 },
  { id: 'square', label: 'x²', f: (x) => x * x },
  { id: 'tri', label: '(x² + x) / 2', f: (x) => (x * x + x) / 2 },
];

export interface DE {
  x: number;
  value: number;
  d1: number;
  d2: number;
  /** Printed rows: x, the machine's value, the polynomial's value. */
  printed: [number, number, number][];
  phase: 'set' | 'value' | 'diff';
}

/** The columns at the start: f(0), f(1) − f(0) and the constant second difference. */
export function startColumns(p: Poly, wrong: boolean): [number, number, number] {
  const f0 = p.f(0), f1 = p.f(1), f2 = p.f(2);
  return [f0, f1 - f0 + (wrong ? 1 : 0), f2 - 2 * f1 + f0];
}

export function engineRun(p: Params, broken: Set<string>): Frame<DE>[] {
  const poly = POLYS.find((x) => x.id === p.poly) ?? POLYS[0];
  const turns = Number(p.turns ?? 0);
  const wrong = broken.has('wrong-d1');
  let [value, d1, d2] = startColumns(poly, wrong);
  let st: DE = { x: 0, value, d1, d2, printed: [[0, value, poly.f(0)]], phase: 'set' };
  const frames: Frame<DE>[] = [
    {
      id: 'set',
      caption: fmt(
        wrong
          ? bi('Колонки выставлены для многочлена {p}, но в колонке первой разности стоит {d1}, на единицу больше верного. Машина не знает, что число неверно: она будет складывать то, что ей дали.', 'The columns are set for the polynomial {p}, but the first difference column holds {d1}, one more than it should. The machine does not know the number is wrong: it will add whatever it was given.')
          : bi('Колонки выставлены для многочлена {p}. Справа значение при x = 0, то есть {v}, в середине первая разность {d1}, то есть насколько вырастет значение при переходе к x = 1, а слева вторая разность {d2}: у многочлена второй степени она одна и та же при любом x. Поверните ручку.', 'The columns are set for the polynomial {p}. On the right is the value at x = 0, which is {v}; in the middle is the first difference {d1}, how much the value grows on the way to x = 1; and on the left is the second difference {d2}: for a polynomial of degree two it is the same for every x. Turn the crank.'),
        { p: poly.label, v: value, d1, d2 },
      ),
      focus: 'cols',
      state: st,
    },
  ];
  for (let k = 0; k < turns; k++) {
    value += d1;
    st = { ...st, x: st.x + 1, value, phase: 'value', printed: [...st.printed, [st.x + 1, value, poly.f(st.x + 1)]] };
    const ok = value === poly.f(st.x);
    frames.push({
      id: `turn-${k}-v`,
      caption: fmt(
        ok
          ? bi('В первой половине поворота колонка значения прибавила к себе первую разность и показывает {v}. Это значение многочлена при x = {x}, и машина печатает его в таблицу, ни разу не умножив.', 'First half of the turn: the value column added the first difference to itself and shows {v}. This is the polynomial’s value at x = {x}, and the machine prints it into the table without a single multiplication.')
          : bi('В первой половине поворота колонка значения показывает {v}, а многочлен при x = {x} равен {f}. Ошибка в первой разности вошла в сумму, и с каждым поворотом расхождение будет расти.', 'First half of the turn: the value column shows {v}, while the polynomial at x = {x} equals {f}. The error in the first difference went into the sum, and with every turn the gap will grow.'),
        { v: value, x: st.x, f: poly.f(st.x) },
      ),
      focus: 'value',
      state: st,
    });
    d1 += d2;
    st = { ...st, d1, phase: 'diff' };
    frames.push({
      id: `turn-${k}-d`,
      caption: fmt(bi('Во второй половине поворота колонка первой разности прибавила к себе вторую разность и стала равна {d1}. На эту величину вырастет значение при следующем повороте.', 'Second half of the turn: the first difference column added the second difference to itself and became {d1}. This is how much the value will grow at the next turn.'), { d1 }),
      focus: 'd1',
      state: st,
    });
  }
  return frames;
}

export const engineScene: Scene<DE> = {
  id: 'csintro.difference-engine',
  title: bi('Разностная машина', 'The difference engine'),
  summary: bi(
    'Три колонки зубчатых колёс хранят значение многочлена, его первую и вторую разности. Поворот ручки складывает соседние колонки, и машина печатает таблицу значений многочлена, используя только сложение.',
    'Three columns of toothed wheels hold the value of a polynomial and its first and second differences. A turn of the crank adds neighbouring columns, and the machine prints a table of the polynomial’s values using addition alone.',
  ),
  legend: [
    { cls: 'sw-env', text: bi('колонка, которая меняется на этом шаге', 'the column that changes at this step') },
    { cls: 'sw-pale', text: bi('строка таблицы, в которой число машины разошлось со значением многочлена', 'a table row where the engine’s number differs from the polynomial’s value') },
  ],
  knobs: [
    { id: 'poly', label: bi('Многочлен', 'Polynomial'), kind: 'choice', default: 'euler', options: POLYS.map((p) => ({ id: p.id, label: bi(p.label, p.label) })) },
    { id: 'turns', label: bi('Повороты ручки', 'Turns of the crank'), kind: 'range', default: 0, hidden: true },
  ],
  actions: [
    { id: 'crank', label: bi('Повернуть ручку', 'Turn the crank'), apply: (p) => ({ ...p, turns: Math.min(12, Number(p.turns ?? 0) + 1) }), when: (p) => Number(p.turns ?? 0) < 12 },
    { id: 'reset', label: bi('Выставить колонки заново', 'Set the columns again'), apply: (p) => ({ ...p, turns: 0 }) },
  ],
  breaks: [{ id: 'wrong-d1', label: bi('Выставить первую разность на единицу больше', 'Set the first difference one too high') }],
  breakTitle: bi('Сломать: ошибка при установке колонок', 'Break it: a mistake in setting the columns'),
  asks: [
    {
      id: 'next',
      prompt: bi('Что сделает колонка значения при следующем повороте ручки?', 'What will the value column do at the next turn of the crank?'),
      options: [
        { id: 'add', text: bi('Прибавит к себе первую разность', 'Add the first difference to itself') },
        { id: 'mul', text: bi('Умножит себя на номер шага', 'Multiply itself by the step number') },
        { id: 'd2', text: bi('Прибавит к себе вторую разность', 'Add the second difference to itself') },
      ],
      trigger: (c, p) => c.kind === 'action' && c.id === 'crank' && Number(p.turns ?? 0) === 1,
      resolve: () => 'add',
      why: bi('Колонка значения складывается только с соседней, с первой разностью. Вторая разность прибавляется к первой, а умножения в машине нет вовсе.', 'The value column is added only to its neighbour, the first difference. The second difference is added to the first, and the machine has no multiplication at all.'),
    },
  ],
  cards: {
    cols: { title: bi('Колонки колёс', 'The columns of wheels'), what: bi('Каждая колонка состоит из стопки колёс с цифрами от 0 до 9, по колесу на каждый разряд числа. В машине Бэббиджа колонок было больше, по одной на каждую разность, а здесь их три, потому что для многочлена второй степени хватает двух разностей.', 'Each column is a stack of wheels with the digits 0 to 9, one wheel per digit of the number. Babbage’s engine had more columns, one for each difference; here there are three, because two differences are enough for a polynomial of degree two.'), who: bi('Перед началом работы оператор выставляет колонки вручную по первым значениям многочлена.', 'Before the work starts, the operator sets the columns by hand from the first values of the polynomial.'), whoLabel: bi('Кто выставляет', 'Who sets them') },
    value: { title: bi('Колонка значения', 'The value column'), what: bi('Колонка показывает значение многочлена при текущем x. После каждого поворота машина печатает его в таблицу.', 'The column shows the polynomial’s value at the current x. After every turn the machine prints it into the table.'), who: bi('Колонка меняется в первой половине поворота, когда к ней прибавляется первая разность.', 'It changes in the first half of a turn: the first difference is added to it.'), whoLabel: bi('Когда меняется', 'When it changes') },
    d1: { title: bi('Колонка первой разности', 'The first difference column'), what: bi('Колонка показывает, насколько вырастет значение при следующем повороте.', 'The column shows how much the value will grow at the next turn.'), who: bi('Колонка меняется во второй половине поворота, когда к ней прибавляется вторая разность.', 'It changes in the second half of a turn: the second difference is added to it.'), whoLabel: bi('Когда меняется', 'When it changes') },
    d2: { title: bi('Колонка второй разности', 'The second difference column'), what: bi('Колонка показывает, насколько вырастет первая разность. У многочлена второй степени вторая разность постоянна, поэтому колонка не меняется никогда.', 'The column shows how much the first difference will grow. For a polynomial of degree two it is constant, so the column never changes.'), who: bi('Оператор выставляет эту колонку один раз перед началом работы.', 'The operator sets this column once before the work starts.'), whoLabel: bi('Когда меняется', 'When it changes') },
    table: { title: bi('Напечатанная таблица', 'The printed table'), what: bi('В таблице стоят значения, которые напечатала машина, а рядом с ними значения многочлена, посчитанные заново. Ради таких таблиц без ошибок Бэббидж и строил свои машины: таблицы, которые считали и набирали люди, содержали ошибки.', 'The table holds the values the machine printed, beside the polynomial’s values worked out afresh. Babbage built his engines for such tables without errors: tables computed and typeset by people contained mistakes.'), who: bi('Печатающее устройство машины добавляет в таблицу строку после каждого поворота.', 'The machine’s printing apparatus adds a row to the table after every turn.'), whoLabel: bi('Кто печатает', 'Who prints it') },
  },
  size: (n) => (n ? { w: 380, h: 560 } : { w: 860, h: 360 }),
  run: (p, broken) => engineRun(p, broken),
  draw(g, f, v) {
    const n = v.narrow;
    const st = f.state;
    const cols: [string, number, Bi, string][] = [
      ['d2', st.d2, bi('вторая разность', 'second difference'), ''],
      ['d1', st.d1, bi('первая разность', 'first difference'), st.phase === 'diff' ? 'box-ok' : ''],
      ['value', st.value, bi('значение', 'value'), st.phase === 'value' ? 'box-ok' : ''],
    ];
    const cw = n ? 100 : 120;
    const x0 = n ? 30 : 30;
    cols.forEach(([id, num, label, cls], i) => {
      const x = x0 + i * (cw + 10);
      const digits = String(Math.abs(num)).padStart(4, '0').split('');
      const col = el(id, engineScene, cls ? 'dx-pop' : '', text(x + cw / 2, 30, t(label), 'dx-small dx-muted', 0, 'middle'));
      digits.forEach((d, j) => {
        col.append(rect(x + 20, 44 + j * 52, cw - 40, 44, cls || 'box-proc', 20));
        col.append(text(x + cw / 2, 74 + j * 52, d, 'dx-big dx-mono', 0, 'middle'));
      });
      g.append(col);
      if (i < 2) g.append(line([x + cw - 10, 150], [x + cw + 20, 150], 'wire'));
    });
    // the printed table
    const tx = n ? 30 : 450, ty = n ? 300 : 40;
    const table = el('table', engineScene, '', text(tx, ty - 10, t(bi('x  машина  многочлен', 'x  engine  polynomial')), 'dx-small dx-muted dx-mono'));
    st.printed.slice(-(n ? 9 : 12)).forEach(([x, m, p], i) => {
      const ok = m === p;
      table.append(text(tx, ty + 12 + i * 22, `${String(x).padStart(2, ' ')}  ${String(m).padStart(6, ' ')}  ${String(p).padStart(6, ' ')}  ${ok ? '✓' : '✗'}`, `dx-mono dx-small ${ok ? '' : 'dx-errt'}`));
    });
    g.append(table);
  },
  delta(prev, next, c) {
    if (c.kind === 'break') return c.on ? bi('Первая разность выставлена неверно, и машина начинает заново.', 'The first difference is set wrong, and the machine starts again.') : bi('Первая разность снова верна.', 'The first difference is right again.');
    if (c.kind === 'param' && c.id === 'poly') return bi('Колонки выставлены для другого многочлена, и машина начинает с x = 0.', 'The columns are set for another polynomial, and the machine starts from x = 0.');
    if (c.kind === 'action' && c.id === 'crank') {
      const last = next[next.length - 1].state;
      return fmt(bi('Машина напечатала значение при x = {x}: {v}.', 'The machine printed the value at x = {x}: {v}.'), { x: last.x, v: last.value });
    }
    void prev;
    return null;
  },
  done: bi('Включите поломку и поверните ручку несколько раз: расхождение растёт на единицу с каждым поворотом, потому что лишняя единица в первой разности прибавляется к значению каждый раз заново.', 'Turn on the break and turn the crank a few times: the gap grows by one with every turn, because the extra one in the first difference is added to the value again each time.'),
};
