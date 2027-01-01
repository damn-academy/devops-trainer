// csmath.m01.gates — «Схема из вентилей» (lesson 1.4). A formula is drawn as
// a circuit: inputs on the left, AND, OR and NOT gates in layers, the output
// on the right. Zeros and ones travel along the wires gate by gate, and each
// gate's caption says what it received and what it gave. In the search mode
// the model tries every row of inputs, one after another, collects the rows
// where the output is 1 (a small satisfiability problem solved by brute
// force) and shows how the number of rows grows with the number of inputs.
// «Break it» swaps the type of the AND or OR gate nearest the output, and the model compares the
// circuit's table with the formula's table row by row.

import { h } from '../../../core/dom';
import { bi, fmt, pluralRu, t, type Bi } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import '../csmath.css';
import { parseFormula, show, type Formula } from '../../../engine/proofsteps/logic';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { evalProp, letters, rows, type Assign } from './logic';

export const GATE_FORMULAS: { id: string; f: string }[] = [
  { id: 'g1', f: '(A ∧ B) ∨ ¬C' },
  { id: 'g2', f: '¬(A ∨ B)' },
  { id: 'g3', f: '(A ∨ B) ∧ (¬A ∨ C)' },
  { id: 'g4', f: '(A ∨ B) ∧ (¬A ∧ ¬B)' },
];

export interface Gate { id: number; kind: 'in' | 'and' | 'or' | 'not'; name?: string; kids: number[]; depth: number; y: number }

/** The gates of a formula, children before parents, with layout coordinates. */
export function gatesOf(f: Formula, swapRoot = false): Gate[] {
  const out: Gate[] = [];
  let leaf = 0;
  const walk = (g: Formula): number => {
    if (g.k === 'atom') { out.push({ id: out.length, kind: 'in', name: g.p, kids: [], depth: 0, y: leaf++ }); return out.length - 1; }
    if (g.k === 'not') { const a = walk(g.a); const ga = out[a]; out.push({ id: out.length, kind: 'not', kids: [a], depth: ga.depth + 1, y: ga.y }); return out.length - 1; }
    if (g.k === 'and' || g.k === 'or') {
      const a = walk(g.a), b = walk(g.b);
      out.push({ id: out.length, kind: g.k, kids: [a, b], depth: Math.max(out[a].depth, out[b].depth) + 1, y: (out[a].y + out[b].y) / 2 });
      return out.length - 1;
    }
    throw new Error('only ¬, ∧ and ∨ are drawn as gates');
  };
  walk(f);
  if (swapRoot) {
    // The last AND or OR gate on the way to the output (a NOT at the root is skipped).
    const last = [...out].reverse().find((g) => g.kind === 'and' || g.kind === 'or');
    if (last) last.kind = last.kind === 'and' ? 'or' : 'and';
  }
  return out;
}

export function evalGates(gs: Gate[], a: Assign): number[] {
  const v: number[] = [];
  for (const g of gs) {
    v[g.id] = g.kind === 'in' ? (a[g.name!] ? 1 : 0) : g.kind === 'not' ? 1 - v[g.kids[0]] : g.kind === 'and' ? v[g.kids[0]] & v[g.kids[1]] : v[g.kids[0]] | v[g.kids[1]];
  }
  return v;
}

const KIND: Record<Gate['kind'], Bi> = { in: bi('вход', 'input'), and: bi('И', 'AND'), or: bi('ИЛИ', 'OR'), not: bi('НЕ', 'NOT') };

export interface GState {
  formula: string;
  gates: Gate[];
  /** Values known so far (undefined for gates not yet computed). */
  vals: (number | undefined)[];
  active?: number;
  /** Search mode: rows tried, with the circuit's output and the formula's. */
  tried: { row: string; out: number; want: number }[];
  mode: 'eval' | 'search';
}

const rowName = (vars: string[], a: Assign) => vars.map((v) => `${v}=${a[v] ? 1 : 0}`).join(' ');

export function gatesRun(p: Params, broken: Set<string>): Frame<GState>[] {
  const src = GATE_FORMULAS.find((x) => x.id === p.formula)?.f ?? GATE_FORMULAS[0].f;
  const f = parseFormula(src);
  const gates = gatesOf(f, broken.has('swap'));
  const vars = letters(f);
  const mode = p.mode === 'search' ? 'search' : 'eval';
  const base = { formula: src, gates, mode } as const;
  if (mode === 'eval') {
    const a: Assign = { A: !!p.a, B: !!p.b, C: !!p.c };
    const all = evalGates(gates, a);
    const vals: (number | undefined)[] = gates.map((g) => (g.kind === 'in' ? all[g.id] : undefined));
    const frames: Frame<GState>[] = [{
      id: 'inputs',
      caption: fmt(bi('На входы поданы {row}. Каждый вентиль ждёт, пока на его входы придут значения, и только потом выдаёт своё значение.', 'The inputs receive {row}. Each gate waits until values arrive at its inputs, and only then gives its own value.'), { row: rowName(vars, a) }),
      focus: 'inputs',
      state: { ...base, vals: [...vals], tried: [] },
    }];
    for (const g of gates) {
      if (g.kind === 'in') continue;
      vals[g.id] = all[g.id];
      const ins = g.kids.map((k) => all[k]).join(t(bi(' и ', ' and ')));
      const rule: Bi = g.kind === 'and' ? bi('И выдаёт 1, только если на обоих входах 1', 'AND gives 1 only if both inputs are 1') : g.kind === 'or' ? bi('ИЛИ выдаёт 1, если хотя бы на одном входе 1', 'OR gives 1 if at least one input is 1') : bi('НЕ меняет значение на противоположное', 'NOT flips the value');
      frames.push({
        id: `gate-${g.id}`,
        caption: fmt(bi('Вентиль {k} получил {ins} и выдал {out}: {rule}.', 'The {k} gate received {ins} and gave {out}: {rule}.'), { k: t(KIND[g.kind]), ins, out: all[g.id], rule: t(rule) }),
        focus: `gate-${g.id}`,
        state: { ...base, vals: [...vals], active: g.id, tried: [] },
      });
    }
    const out = all[gates.length - 1];
    const want = evalProp(f, a) ? 1 : 0;
    frames.push({
      id: 'out',
      caption: out === want
        ? fmt(bi('На выходе {o}, и это совпадает со значением формулы {f} на этой строке.', 'The output is {o}, which matches the value of the formula {f} on this row.'), { o: out, f: src })
        : fmt(bi('На выходе {o}, а формула {f} на этой строке равна {w}: в схеме перепутан ближайший к выходу вентиль И или ИЛИ.', 'The output is {o}, while the formula {f} equals {w} on this row: the AND or OR gate nearest the output is the wrong kind.'), { o: out, f: src, w: want }),
      focus: 'output',
      state: { ...base, vals: all, tried: [] },
    });
    return frames;
  }
  const tried: GState['tried'] = [];
  const frames: Frame<GState>[] = [];
  for (const r of rows(vars)) {
    const v = evalGates(gates, r);
    tried.push({ row: rowName(vars, r), out: v[gates.length - 1], want: evalProp(f, r) ? 1 : 0 });
    frames.push({
      id: `try-${tried.length}`,
      caption: fmt(bi('Строка {k} из {n}: {row}, на выходе {o}.{hit}', 'Row {k} of {n}: {row}, the output is {o}.{hit}'), { k: tried.length, n: 2 ** vars.length, row: rowName(vars, r), o: v[gates.length - 1], hit: t(v[gates.length - 1] ? bi(' Эти входы подходят: схема выдаёт 1.', ' These inputs fit: the circuit gives 1.') : bi('', '')) }),
      focus: 'table',
      state: { ...base, vals: v, tried: [...tried] },
    });
  }
  const hits = tried.filter((x) => x.out === 1);
  const bad = tried.filter((x) => x.out !== x.want);
  frames.push({
    id: 'found',
    caption: fmt(
      bi('Перебор закончен: модель проверила {n} {rw}, и единицу схема выдаёт в {k} из них. {sat} {cmp}', 'The search is over: {n} rows were checked, and the circuit gives 1 in {k} of them. {sat} {cmp}'),
      {
        n: tried.length,
        rw: pluralRu(tried.length, ['строку', 'строки', 'строк']),
        k: hits.length,
        sat: t(hits.length ? bi('Значит, входы, при которых схема даёт 1, существуют.', 'So there are inputs on which the circuit gives 1.') : bi('Значит, таких входов нет вовсе, и чтобы в этом убедиться, пришлось проверить все строки.', 'So there are no such inputs at all, and to be sure of that every row had to be checked.')),
        cmp: t(bad.length ? fmt(bi('Таблица схемы расходится с таблицей формулы в {b} {rw}, значит, схема собрана неверно.', 'The circuit’s table differs from the formula’s table in {b} rows, so the circuit is wired wrongly.'), { b: bad.length, rw: pluralRu(bad.length, ['строке', 'строках', 'строках']) }) : bi('Таблица схемы совпала с таблицей формулы во всех строках.', 'The circuit’s table matched the formula’s table in every row.')),
      },
    ),
    focus: 'table',
    state: { ...base, vals: evalGates(gates, rows(vars)[rows(vars).length - 1]), tried },
  });
  return frames;
}

export const gatesScene: Scene<GState> = {
  // Show first, act later: the walk plays by itself when the model comes into view (UX round of 31.12.2026).
  autoplay: true,
  id: 'csmath.m01.gates',
  title: bi('Схема из вентилей', 'A circuit of gates'),
  summary: bi(
    'Формула нарисована как схема: входы стоят слева, вентили И, ИЛИ и НЕ идут слоями, а выход находится справа. По проводам бегут нули и единицы, и каждый вентиль на своём шаге показывает, что получил и что выдал. В режиме перебора модель пробует все строки входов подряд, собирает те, где на выходе 1, и сверяет таблицу схемы с таблицей формулы.',
    'A formula is drawn as a circuit: inputs on the left, AND, OR and NOT gates in layers, the output on the right. Zeros and ones run along the wires, and each gate shows at its step what it received and what it gave. In search mode the model tries every row of inputs in turn, collects those where the output is 1, and compares the circuit’s table with the formula’s table.',
  ),
  legend: [
    { cls: 'sw-ok', text: bi('провод со значением 1', 'a wire carrying 1') },
    { cls: 'sw-warn', text: bi('вентиль, который срабатывает на этом шаге', 'the gate that fires at this step') },
    { cls: 'sw-err', text: bi('строка, где схема и формула расходятся', 'a row where the circuit and the formula differ') },
  ],
  knobs: [
    { id: 'formula', label: bi('Формула', 'Formula'), kind: 'choice', default: 'g1', options: GATE_FORMULAS.map((x) => ({ id: x.id, label: bi(x.f, x.f) })) },
    { id: 'mode', label: bi('Что делает модель', 'What the model does'), kind: 'choice', default: 'eval', options: [{ id: 'eval', label: bi('Считает одну строку', 'Computes one row') }, { id: 'search', label: bi('Перебирает все строки', 'Tries every row') }] },
    { id: 'a', label: bi('Вход A = 1', 'Input A = 1'), kind: 'toggle', default: true, group: bi('Входы', 'Inputs'), when: (p) => p.mode !== 'search' },
    { id: 'b', label: bi('Вход B = 1', 'Input B = 1'), kind: 'toggle', default: false, group: bi('Входы', 'Inputs'), when: (p) => p.mode !== 'search' },
    { id: 'c', label: bi('Вход C = 1', 'Input C = 1'), kind: 'toggle', default: true, group: bi('Входы', 'Inputs'), when: (p) => p.mode !== 'search' && /C/.test(GATE_FORMULAS.find((x) => x.id === p.formula)?.f ?? '') },
  ],
  breaks: [{ id: 'swap', label: bi('Перепутать ближайший к выходу вентиль И или ИЛИ: И вместо ИЛИ или наоборот', 'Swap the AND or OR gate nearest the output: AND instead of OR or the other way round') }],
  breakTitle: bi('Сломать: ошибка сборщика', 'Break it: an assembly mistake'),
  asks: [
    {
      id: 'unsat',
      prompt: bi('Выбрана формула (A ∨ B) ∧ (¬A ∧ ¬B). Сколько строк перебора дадут на выходе 1?', 'The formula (A ∨ B) ∧ (¬A ∧ ¬B) is chosen. How many rows of the search will give 1 at the output?'),
      options: [{ id: '0', text: bi('Ни одной', 'None') }, { id: '1', text: bi('Одна', 'One') }, { id: '2', text: bi('Две', 'Two') }],
      trigger: (c, p, broken) => ((c.kind === 'param' && c.id === 'mode' && c.value === 'search' && p.formula === 'g4') || (c.kind === 'param' && c.id === 'formula' && c.value === 'g4' && p.mode === 'search')) && !broken?.has('swap'),
      resolve: (f) => String(f[f.length - 1].state.tried.filter((x: { out: number }) => x.out === 1).length),
      why: bi('Левая скобка требует, чтобы хотя бы одна из переменных была 1, а правая скобка требует, чтобы обе переменные были равны 0. Одновременно это невозможно, поэтому схема никогда не даёт 1. Чтобы в этом убедиться перебором, пришлось проверить все четыре строки.', 'The left bracket requires at least one of the variables to be 1, and the right one requires both to be 0. Both cannot hold at once, so the circuit never gives 1. To be sure of that by brute force, all four rows had to be checked.'),
    },
  ],
  cards: {
    inputs: { title: bi('Входы', 'Inputs'), what: bi('Входы соответствуют переменным формулы. Одна и та же переменная может входить в формулу несколько раз, и тогда у неё несколько входов с одинаковым значением.', 'The inputs stand for the variables of the formula. One variable may occur in the formula several times, and then it has several inputs with the same value.'), who: bi('Значения задаёте вы переключателями «Вход A = 1» и другими.', 'You set the values with the Input A = 1 toggles and the others.'), whoLabel: bi('Кто задаёт', 'Who sets them') },
    output: { title: bi('Выход', 'Output'), what: bi('На выходе стоит значение последнего вентиля, то есть значение всей формулы на этой строке.', 'The output carries the value of the last gate, that is, the value of the whole formula on this row.'), who: bi('Значение на выходе вычисляет схема.', 'The circuit computes the output value.'), whoLabel: bi('Кто вычисляет', 'Who computes it') },
    table: { title: bi('Перебор строк', 'The search over rows'), what: bi('Каждая строка задаёт одно сочетание значений на входах. При n входах строк 2ⁿ: при 3 входах их 8, при 30 больше миллиарда, поэтому перебор годится только для маленьких схем.', 'Each row sets one combination of input values. With n inputs there are 2ⁿ rows: 8 with 3 inputs and over a billion with 30, so brute force works only for small circuits.'), who: bi('Строки перебирает модель в режиме «Перебирает все строки».', 'The model goes through the rows in the Tries every row mode.'), whoLabel: bi('Кто перебирает', 'Who goes through them') },
    ...Object.fromEntries(Array.from({ length: 16 }, (_, i) => [`gate-${i}`, { title: bi(`Вентиль ${i + 1}`, `Gate ${i + 1}`), what: bi('Вентиль — это устройство с одним или двумя входами и одним выходом. Вентиль И выдаёт 1, когда на обоих входах 1, вентиль ИЛИ выдаёт 1, когда хотя бы на одном входе 1, а вентиль НЕ меняет значение на противоположное.', 'A gate is a device with one or two inputs and one output. An AND gate gives 1 when both inputs are 1, an OR gate gives 1 when at least one input is 1, and a NOT gate flips the value.'), who: bi('Схему строит модель по формуле, а вентиль срабатывает, когда на все его входы пришли значения.', 'The model builds the circuit from the formula, and a gate fires when values have arrived at all its inputs.'), whoLabel: bi('Когда срабатывает', 'When it fires') }])),
  },
  size: (n) => (n ? { w: 380, h: 560 } : { w: 860, h: 340 }),
  run: gatesRun,
  draw(g, f, v) {
    const n = v.narrow;
    const st = f.state;
    const gs = st.gates;
    const maxD = Math.max(...gs.map((x) => x.depth));
    const leaves = gs.filter((x) => x.kind === 'in').length;
    const W = n ? 340 : 480, Hh = n ? 260 : 280;
    const x0 = n ? 30 : 40, y0 = n ? 40 : 30;
    const X = (d: number) => x0 + (d / Math.max(1, maxD)) * (W - 90);
    const Y = (y: number) => y0 + (leaves === 1 ? Hh / 2 : (y / (leaves - 1)) * (Hh - 40));
    const ins = el('inputs', gatesScene, '');
    g.append(ins);
    for (const gt of gs) for (const k of gt.kids) {
      const val = st.vals[k];
      g.append(line([X(gs[k].depth) + 22, Y(gs[k].y)], [X(gt.depth) - 22, Y(gt.y)], val === 1 ? 'wire' : 'wire-thin'));
      if (val !== undefined) g.append(text((X(gs[k].depth) + X(gt.depth)) / 2, (Y(gs[k].y) + Y(gt.y)) / 2 - 4, String(val), val ? 'dx-small dx-mono dx-okt' : 'dx-small dx-mono', 0, 'middle'));
    }
    for (const gt of gs) {
      const x = X(gt.depth), y = Y(gt.y);
      const val = st.vals[gt.id];
      if (gt.kind === 'in') {
        ins.append(rect(x - 22, y - 14, 44, 28, val ? 'box-ok' : 'box', 6), text(x, y + 5, `${gt.name}=${val ?? '?'}`, 'dx-small dx-mono', 0, 'middle'));
      } else {
        g.append(el(`gate-${gt.id}`, gatesScene, st.active === gt.id ? 'dx-pop' : '', rect(x - 22, y - 16, 44, 32, st.active === gt.id ? 'box-warn' : 'box-proc', 8), text(x, y + 5, t(KIND[gt.kind]), 'dx-small', 0, 'middle')));
      }
    }
    const root = gs[gs.length - 1];
    const out = st.vals[root.id];
    g.append(line([X(root.depth) + 22, Y(root.y)], [X(root.depth) + 60, Y(root.y)], out === 1 ? 'wire' : 'wire-thin'));
    g.append(el('output', gatesScene, '', rect(X(root.depth) + 60, Y(root.y) - 16, 44, 32, out === 1 ? 'box-ok' : out === 0 ? 'box-err' : 'box', 16), text(X(root.depth) + 82, Y(root.y) + 5, out === undefined ? '?' : String(out), 'dx-big dx-mono', 0, 'middle')));
    g.append(text(n ? 190 : x0, n ? 20 : 16, `${t(bi('формула', 'formula'))}: ${st.formula}`, 'dx-small dx-mono', 0, n ? 'middle' : 'start'));
    if (st.mode === 'search') {
      const tx = n ? 40 : 640, ty = n ? 330 : 40, rh = n ? 24 : 34;
      const tab = el('table', gatesScene, '');
      tab.append(text(tx, ty - 8, t(bi('строка → выход', 'row → output')), 'dx-small dx-muted'));
      st.tried.forEach((r, i) => {
        const y = ty + i * rh;
        tab.append(rect(tx - 4, y, 200, rh - 4, r.out !== r.want ? 'box-err' : r.out ? 'box-ok' : 'box', 4), text(tx + 4, y + rh / 2 + 2, `${r.row} → ${r.out}`, 'dx-small dx-mono'));
      });
      g.append(tab);
    }
  },
  below(_f, p) {
    const src = GATE_FORMULAS.find((x) => x.id === p.formula)?.f ?? GATE_FORMULAS[0].f;
    const k = letters(parseFormula(src)).length;
    return h('p.small', {}, t(fmt(bi('У этой формулы {k} {vw}, и перебор проверяет {r} {rw}. Каждая новая переменная удваивает число строк: при 10 переменных их 1024, при 20 больше миллиона, при 30 больше миллиарда.', 'This formula has {k} variables, and the search checks {r} rows. Each new variable doubles the number of rows: 1024 with 10 variables, over a million with 20, over a billion with 30.'), { k, vw: pluralRu(k, ['переменная', 'переменные', 'переменных']), r: 2 ** k, rw: pluralRu(2 ** k, ['строку', 'строки', 'строк']) })));
  },
  delta(_prev, next, c) {
    if (c.kind === 'break') return c.on ? bi('Ближайший к выходу вентиль И или ИЛИ заменён вентилем другого вида. Переключитесь на перебор и посмотрите, в каких строках схема разошлась с формулой.', 'The AND or OR gate nearest the output is replaced by a gate of the other kind. Switch to the search and see in which rows the circuit differs from the formula.') : bi('Схема снова собрана по формуле.', 'The circuit is wired according to the formula again.');
    if (c.kind === 'param' && c.id === 'formula') return fmt(bi('Схема перестроена по формуле {f}.', 'The circuit is rebuilt from the formula {f}.'), { f: show(parseFormula(next[0].state.formula)) });
    return null;
  },
  done: bi('Включите перебор для формулы (A ∨ B) ∧ (¬A ∧ ¬B): ни одна строка не даёт 1. Затем включите поломку и найдите строки, где схема с перепутанным вентилем расходится с формулой.', 'Turn on the search for the formula (A ∨ B) ∧ (¬A ∧ ¬B): no row gives 1. Then turn on the break and find the rows where the circuit with the swapped gate differs from the formula.'),
};
