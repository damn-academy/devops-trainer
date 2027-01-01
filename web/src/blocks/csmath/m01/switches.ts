// csmath.m01.switches — «Выключатели и лампа» (lesson 1.1). A battery, a lamp
// and two or three switches wired in one of four circuits: in series (the
// lamp burns when A and B are on), in parallel (A or B), through a spring
// switch that breaks the circuit when pressed (not A), and a mixed circuit
// A in series with B and C in parallel. The learner flips the switches, the
// lamp burns or not, and the row of the truth table under the circuit lights
// up. The walk through all rows fills the table. «Break it» jams one switch in
// the on position; the table then disagrees with the circuit's formula on
// some rows, and the learner finds the jammed switch from those rows.

import { s } from '../../../core/dom';
import { bi, fmt, pluralRu, t, type Bi } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import '../csmath.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';

export type Circuit = 'and' | 'or' | 'not' | 'mix';
type Sw = 'A' | 'B' | 'C';

export const CIRCUITS: Record<Circuit, { vars: Sw[]; formula: string; f: (v: Record<Sw, boolean>) => boolean; name: Bi }> = {
  and: { vars: ['A', 'B'], formula: 'A ∧ B', f: (v) => v.A && v.B, name: bi('последовательно: A и B', 'one after another: A and B') },
  or: { vars: ['A', 'B'], formula: 'A ∨ B', f: (v) => v.A || v.B, name: bi('параллельно: A или B', 'side by side: A or B') },
  not: { vars: ['A'], formula: '¬A', f: (v) => !v.A, name: bi('кнопка с пружиной: не A', 'a spring button: not A') },
  mix: { vars: ['A', 'B', 'C'], formula: 'A ∧ (B ∨ C)', f: (v) => v.A && (v.B || v.C), name: bi('A, а за ним B и C параллельно', 'A, then B and C side by side') },
};

/** The switch the break jams in the on position, for each circuit. */
export const JAMMED: Record<Circuit, Sw> = { and: 'B', or: 'A', not: 'A', mix: 'C' };

export interface SwState {
  circuit: Circuit;
  pos: Record<Sw, boolean>;
  /** Whether the lamp burns in this frame (with a jammed switch, as the real circuit behaves). */
  lit: boolean;
  /** Rows of the table filled so far: [assignment index, lamp]. */
  table: [number, boolean][];
  /** The row shown now. */
  row: number;
  jammed?: Sw;
}

const assignments = (vars: Sw[]) => Array.from({ length: 2 ** vars.length }, (_, i) => Object.fromEntries((['A', 'B', 'C'] as Sw[]).map((v) => [v, vars.includes(v) ? ((i >> (vars.length - 1 - vars.indexOf(v))) & 1) === 0 : false])) as Record<Sw, boolean>);
const rowOf = (vars: Sw[], pos: Record<Sw, boolean>) => vars.reduce((s, v, j) => s + (pos[v] ? 0 : 1) * 2 ** (vars.length - 1 - j), 0);
const onoff = (b: boolean): Bi => (b ? bi('включён', 'on') : bi('выключен', 'off'));
const posText = (vars: Sw[], pos: Record<Sw, boolean>) => vars.map((v) => `${v} ${t(onoff(pos[v]))}`).join(', ');

/** The lamp of a circuit, with the jammed switch held on. */
export function lamp(c: Circuit, pos: Record<Sw, boolean>, jammed?: Sw): boolean {
  const p = jammed ? { ...pos, [jammed]: c === 'not' ? false : true } : pos;
  return CIRCUITS[c].f(p);
}

export function switchesRun(p: Params, broken: Set<string>): Frame<SwState>[] {
  const circuit = String(p.circuit) as Circuit;
  const { vars, formula } = CIRCUITS[circuit];
  const jammed = broken.has('jam') ? JAMMED[circuit] : undefined;
  const pos = { A: !!p.a, B: !!p.b, C: !!p.c } as Record<Sw, boolean>;
  const lit = lamp(circuit, pos, jammed);
  const row = rowOf(vars, pos);
  const frames: Frame<SwState>[] = [
    {
      id: 'now',
      caption: fmt(
        bi('Схема собрана так: {name}, её формула {f}. Сейчас {pos}, поэтому ток {how}, и лампа {lit}. Под схемой подсвечена строка таблицы с этими положениями выключателей.', 'The circuit is wired {name}, and its formula is {f}. Now {pos}, so the current {how}, and the lamp {lit}. Under the circuit, the row of the table with these switch positions is lit.'),
        { name: t(CIRCUITS[circuit].name), f: formula, pos: posText(vars, pos), how: t(lit ? bi('находит замкнутый путь от батарейки к лампе', 'finds a closed path from the battery to the lamp') : bi('не находит замкнутого пути', 'finds no closed path')), lit: t(lit ? bi('горит', 'burns') : bi('не горит', 'stays dark')) },
      ),
      focus: 'lamp',
      state: { circuit, pos, lit, table: [[row, lit]], row, jammed },
    },
  ];
  const all = assignments(vars);
  const table: [number, boolean][] = [];
  all.forEach((a, i) => {
    const l = lamp(circuit, a, jammed);
    const want = CIRCUITS[circuit].f(a);
    table.push([i, l]);
    frames.push({
      id: `row-${i}`,
      caption: fmt(
        l === want
          ? bi('В строке {k} выключатели стоят так: {pos}. Лампа {lit}, и это совпадает с последним столбцом таблицы для формулы {f}.', 'In row {k} the switches are set like this: {pos}. The lamp {lit}, which matches the last column of the table for the formula {f}.')
          : bi('В строке {k} выключатели стоят так: {pos}. По формуле {f} лампа должна {want}, а она {lit}. Схема ведёт себя не так, как требует её формула, и эта строка подсказывает, какой выключатель неисправен.', 'In row {k} the switches are set like this: {pos}. By the formula {f} the lamp should {want}, but it {lit}. The circuit does not behave as its formula requires, and this row hints which switch is faulty.'),
        { k: i + 1, pos: posText(vars, a), f: formula, lit: t(l ? bi('горит', 'burns') : bi('не горит', 'stays dark')), want: t(want ? bi('гореть', 'burn') : bi('не гореть', 'stay dark')) },
      ),
      focus: 'table',
      state: { circuit, pos: a, lit: l, table: [...table], row: i, jammed },
    });
  });
  const bad = table.filter(([i, l]) => l !== CIRCUITS[circuit].f(all[i])).length;
  frames.push({
    id: 'verdict',
    caption: jammed
      ? fmt(bi('Таблица заполнена, и в {n} {rw} лампа повела себя не так, как требует формула {f}. В каждой такой строке выключатель {s} выключен, а лампа ведёт себя так, будто он включён, значит, залип выключатель {s}.', 'The table is filled, and in {n} rows the lamp behaved differently from what the formula {f} requires. In each such row switch {s} is off, yet the lamp behaves as if it were on, so switch {s} is jammed.'), { n: bad, rw: pluralRu(bad, ['строке', 'строках', 'строках']), f: formula, s: jammed })
      : fmt(bi('Таблица заполнена: в ней {k} {rw}, по одной на каждое сочетание положений выключателей, и последний столбец совпадает с формулой {f}. Такая таблица называется таблицей истинности формулы. Выключатели на схеме вернулись в положение, с которого начался проход: {pos}.', 'The table is filled: it has {k} rows, one for each combination of switch positions, and the last column matches the formula {f}. Such a table is called the truth table of the formula. The switches in the drawing are back where the walk started: {pos}.'), { k: all.length, rw: pluralRu(all.length, ['строка', 'строки', 'строк']), f: formula, pos: posText(vars, pos) }),
    focus: 'table',
    // After the walk the switches return to the positions the learner set, so the drawing agrees with the boxes above it.
    state: { circuit, pos, lit, table, row: -1, jammed },
  });
  return frames;
}

export const switchesScene: Scene<SwState> = {
  id: 'csmath.m01.switches',
  title: bi('Выключатели и лампа', 'Switches and a lamp'),
  summary: bi(
    'Батарейка, лампа и выключатели, соединённые одной из четырёх схем. Последовательное соединение работает как «и»: лампа горит, только если включены оба выключателя. Параллельное соединение работает как «или»: лампе хватает одного включённого выключателя. Кнопка с пружиной разрывает цепь, когда её нажимают, и работает как «не». Под схемой стоит таблица со всеми сочетаниями положений выключателей и столбцом «лампа».',
    'A battery, a lamp and switches wired in one of four circuits. Switches connected one after another work as “and”: the lamp burns only if both switches are on. Switches connected side by side work as “or”: one switched-on switch is enough. A spring button breaks the circuit when pressed and works as “not”. Under the circuit is a table with every combination of switch positions and a “lamp” column.',
  ),
  legend: [
    { cls: 'sw-ok', text: bi('провод, по которому идёт ток', 'a wire that carries current') },
    { cls: 'sw-err', text: bi('строка таблицы, где лампа повела себя не так, как требует формула', 'a row of the table where the lamp did not behave as the formula requires') },
  ],
  knobs: [
    {
      id: 'circuit', label: bi('Схема', 'Circuit'), kind: 'choice', default: 'and', group: bi('Как соединены выключатели', 'How the switches are wired'),
      options: (Object.keys(CIRCUITS) as Circuit[]).map((c) => ({ id: c, label: CIRCUITS[c].name })),
    },
    { id: 'a', label: bi('Выключатель A включён', 'Switch A is on'), kind: 'toggle', default: true, group: bi('Положения выключателей', 'Switch positions') },
    { id: 'b', label: bi('Выключатель B включён', 'Switch B is on'), kind: 'toggle', default: false, group: bi('Положения выключателей', 'Switch positions'), when: (p) => p.circuit !== 'not' },
    { id: 'c', label: bi('Выключатель C включён', 'Switch C is on'), kind: 'toggle', default: false, group: bi('Положения выключателей', 'Switch positions'), when: (p) => p.circuit === 'mix' },
  ],
  breaks: [{ id: 'jam', label: bi('Один выключатель залип во включённом положении', 'One switch is jammed in the on position') }],
  breakTitle: bi('Сломать: залипший выключатель', 'Break it: a jammed switch'),
  asks: [
    {
      id: 'lamp',
      prompt: bi('Схема «последовательно: A и B», A включён, B выключен. Вы включаете B. Что сделает лампа?', 'The circuit is “one after another: A and B”, A is on, B is off. You turn B on. What will the lamp do?'),
      options: [
        { id: 'on', text: bi('Загорится', 'It will light up') },
        { id: 'off', text: bi('Останется тёмной', 'It will stay dark') },
      ],
      trigger: (c, p, broken) => c.kind === 'param' && c.id === 'b' && c.value === true && p.circuit === 'and' && !!p.a && !broken?.has('jam'),
      resolve: (f) => (f[0].state.lit ? 'on' : 'off'),
      why: bi('При последовательном соединении ток проходит через оба выключателя по очереди, поэтому лампа горит, когда включены и A, и B. Теперь включены оба выключателя, поэтому лампа загорится.', 'When switches are connected one after another, the current goes through both switches one after the other, so the lamp burns when both A and B are on. Now both are on, so the lamp lights up.'),
    },
    {
      id: 'jammed',
      prompt: bi('Таблица заполнена, и в некоторых строках лампа ведёт себя не так, как требует формула. Какой выключатель залип?', 'The table is filled, and in some rows the lamp does not behave as the formula requires. Which switch is jammed?'),
      options: [
        { id: 'A', text: bi('Выключатель A', 'Switch A') },
        { id: 'B', text: bi('Выключатель B', 'Switch B') },
        { id: 'C', text: bi('Выключатель C', 'Switch C') },
      ],
      trigger: (c, _p, broken) => c.kind === 'frame' && c.id === 'verdict' && !!broken?.has('jam'),
      resolve: (f) => f[f.length - 1].state.jammed ?? 'A',
      why: bi('Посмотрите на красные строки: в каждой из них один и тот же выключатель выключен, а лампа ведёт себя так, будто он включён. В строках, где этот выключатель включён, залипание ничего не меняет, поэтому они совпадают с формулой.', 'Look at the red rows: in each of them the same switch is off, yet the lamp behaves as if it were on. In the rows where that switch is on, the jam changes nothing, so they match the formula.'),
    },
  ],
  cards: {
    battery: { title: bi('Батарейка', 'The battery'), what: bi('Батарейка служит источником тока. Ток идёт от неё к лампе, только если на пути есть замкнутая дорожка из проводов и включённых выключателей.', 'The battery is the source of current. Current flows from it to the lamp only if there is a closed path of wires and switched-on switches.'), who: bi('Она стоит в схеме всегда и ничем не управляется.', 'It is always in the circuit and nothing controls it.'), whoLabel: bi('Кто управляет', 'Who controls it') },
    lamp: { title: bi('Лампа', 'The lamp'), what: bi('Лампа горит, когда через неё идёт ток. Горящая лампа означает, что формула имеет значение «истина», а тёмная лампа означает значение «ложь».', 'The lamp burns when current flows through it. A burning lamp means that the formula has the value “true”, and a dark lamp means the value “false”.'), who: bi('Её состояние определяют только положения выключателей и то, как они соединены.', 'Its state is set only by the switch positions and how they are wired.'), whoLabel: bi('Кто управляет', 'Who controls it') },
    A: { title: bi('Выключатель A', 'Switch A'), what: bi('Включённый выключатель пропускает ток и соответствует высказыванию A со значением «истина».', 'A switched-on switch lets current through and stands for the proposition A with the value “true”.'), who: bi('Его положение задаёте вы: нажатием на выключатель на схеме или флажком «Выключатель A включён».', 'You set its position: by tapping the switch in the circuit or with the Switch A is on box.'), whoLabel: bi('Кто управляет', 'Who controls it') },
    B: { title: bi('Выключатель B', 'Switch B'), what: bi('Выключатель B соответствует второму высказыванию схемы, B. Если этот выключатель залип, он пропускает ток в любом положении рычажка.', 'Switch B stands for the second proposition of the circuit, B. If it is jammed, it lets current through whatever position its lever is in.'), who: bi('Его положение задаёте вы: нажатием на выключатель на схеме или флажком «Выключатель B включён».', 'You set its position: by tapping the switch in the circuit or with the Switch B is on box.'), whoLabel: bi('Кто управляет', 'Who controls it') },
    C: { title: bi('Выключатель C', 'Switch C'), what: bi('Выключатель C соответствует третьему высказыванию смешанной схемы. Он стоит параллельно выключателю B, поэтому вместе они дают «B или C».', 'Switch C stands for the third proposition of the mixed circuit. It stands side by side with B, so together they give “B or C”.'), who: bi('Его положение задаёте вы: нажатием на выключатель на схеме или флажком «Выключатель C включён».', 'You set its position: by tapping the switch in the circuit or with the Switch C is on box.'), whoLabel: bi('Кто управляет', 'Who controls it') },
    table: { title: bi('Таблица истинности', 'The truth table'), what: bi('В таблице по строке на каждое сочетание положений выключателей: при двух выключателях строк четыре, при трёх восемь. Последний столбец показывает, горит ли лампа, то есть значение формулы на этой строке.', 'The table has a row for each combination of switch positions: four rows with two switches, eight with three. The last column shows whether the lamp burns, that is, the value of the formula on this row.'), who: bi('Её заполняет модель, когда вы проходите шаги.', 'The model fills it as you step through.'), whoLabel: bi('Кто заполняет', 'Who fills it') },
  },
  size: (n) => (n ? { w: 380, h: 600 } : { w: 860, h: 360 }),
  run: switchesRun,
  autoplay: true,
  compactPhone: true,
  // A tap on a switch in the drawing flips it, as on a real switch; the battery, lamp and table open their cards.
  tap: (id, p) => (id === 'A' || id === 'B' || id === 'C' ? `knob:${id.toLowerCase()}=${p[id.toLowerCase()] ? 'false' : 'true'}` : null),
  // While the walk goes through the rows, the boxes above the drawing show the positions of the row on screen.
  knobsFor: (f, p) => (f.id.startsWith('row-') ? { ...p, a: f.state.pos.A, b: f.state.pos.B, c: f.state.pos.C } : p),
  // A flipped switch or a new circuit is shown on the first step, with the positions the learner set.
  jump: (c) => (c.kind === 'param' ? 0 : undefined),
  draw(g, f, v) {
    const n = v.narrow;
    const st = f.state;
    const c = CIRCUITS[st.circuit];
    const on = (s: Sw) => (st.jammed === s ? st.circuit !== 'not' : st.pos[s]);
    // geometry of the loop: battery on the left, lamp on the right, switches between
    const L = n ? 30 : 40, R = n ? 350 : 520, T = n ? 50 : 60, B = n ? 250 : 280;
    const wire = (a: [number, number], b: [number, number], live: boolean) => g.append(line(a, b, live ? 'wire' : 'wire-thin'));
    const lit = st.lit;
    g.append(el('battery', switchesScene, '', rect(L - 14, (T + B) / 2 - 30, 28, 60, 'box-proc', 4), text(L, (T + B) / 2 + 5, '+ −', 'dx-small', 0, 'middle'), text(L, B + 22, t(bi('батарейка', 'battery')), 'dx-small dx-muted', 0, 'middle')));
    wire([L, (T + B) / 2 - 30], [L, T], lit);
    wire([L, (T + B) / 2 + 30], [L, B], lit);
    wire([L, B], [R, B], lit);
    // lamp
    g.append(el('lamp', switchesScene, lit ? 'dx-pop' : '', s_circle(R, (T + B) / 2, 22, lit ? 'cm-lamp-on' : 'cm-lamp-off'), text(R, (T + B) / 2 + 44, t(lit ? bi('горит', 'burns') : bi('не горит', 'dark')), 'dx-small', 0, 'middle')));
    wire([R, T], [R, (T + B) / 2 - 22], lit);
    wire([R, (T + B) / 2 + 22], [R, B], lit);
    // a switch drawn as a lever between two contacts
    const sw = (s: Sw, x1: number, y: number, x2: number, live: boolean) => {
      const closed = on(s);
      const spring = st.circuit === 'not';
      const grp = el(s, switchesScene, st.jammed === s && f.id === 'verdict' ? 'box-err' : '');
      // A wide invisible target: the lever is a thin line, and a tap next to it must still flip the switch.
      grp.append(rect(x1 - 14, y - 44, x2 - x1 + 28, 76, 'cm-hit', 6));
      grp.append(s_circle(x1, y, 4, 'cm-contact'), s_circle(x2, y, 4, 'cm-contact'));
      const lifted: [number, number] = [x2 - 6, y - 22];
      // a spring button: pressed (A on) lifts the bridge and breaks the circuit
      const bridgeUp = spring ? st.pos[s] && st.jammed !== s : !closed;
      grp.append(line([x1, y], bridgeUp ? lifted : [x2, y], live ? 'wire' : 'wire-thin'));
      grp.append(text((x1 + x2) / 2, y - 28, `${s}${spring ? t(bi(' (кнопка)', ' (button)')) : ''}`, 'dx-small', 0, 'middle'));
      grp.append(text((x1 + x2) / 2, y + 20, t(st.jammed === s && f.id === 'verdict' ? bi('залип', 'jammed') : onoff(st.pos[s])), 'dx-small dx-muted', 0, 'middle'));
      g.append(grp);
    };
    const mid = (L + R) / 2;
    if (st.circuit === 'and') {
      wire([L, T], [mid - 120, T], lit); sw('A', mid - 120, T, mid - 60, lit); wire([mid - 60, T], [mid + 60, T], lit); sw('B', mid + 60, T, mid + 120, lit); wire([mid + 120, T], [R, T], lit);
    } else if (st.circuit === 'not') {
      wire([L, T], [mid - 30, T], lit); sw('A', mid - 30, T, mid + 30, lit); wire([mid + 30, T], [R, T], lit);
    } else if (st.circuit === 'or') {
      const y2 = T + 80;
      wire([L, T], [mid - 30, T], lit && on('A')); wire([mid - 70, T], [mid - 70, y2], lit && on('B'));
      sw('A', mid - 30, T, mid + 30, lit && on('A')); wire([mid + 30, T], [R, T], lit);
      wire([mid - 70, y2], [mid - 30, y2], lit && on('B')); sw('B', mid - 30, y2, mid + 30, lit && on('B')); wire([mid + 30, y2], [mid + 70, y2], lit && on('B')); wire([mid + 70, y2], [mid + 70, T], lit && on('B'));
    } else {
      const y2 = T + 80;
      wire([L, T], [L + 30, T], lit); sw('A', L + 30, T, L + 90, lit); wire([L + 90, T], [mid, T], lit);
      wire([mid, T], [mid + 20, T], lit && on('B')); sw('B', mid + 20, T, mid + 80, lit && on('B')); wire([mid + 80, T], [R, T], lit);
      wire([mid, T], [mid, y2], lit && on('C')); wire([mid, y2], [mid + 20, y2], lit && on('C')); sw('C', mid + 20, y2, mid + 80, lit && on('C')); wire([mid + 80, y2], [mid + 110, y2], lit && on('C')); wire([mid + 110, y2], [mid + 110, T], lit && on('C'));
    }
    g.append(text(n ? 190 : mid, n ? 296 : 340, `${t(bi('формула схемы', 'formula of the circuit'))}: ${c.formula}`, 'dx-small dx-mono', 0, 'middle'));
    // The first touch is led by the hand: when the walk of the series circuit with B off is over, a mark sends the learner to switch B.
    if (st.circuit === 'and' && !v.p.b && !st.jammed && f.id === 'verdict') {
      g.append(text(mid + 90, T + 46, t(bi('нажмите на B', 'tap B')), 'dx-small cm-tap-me', 0, 'middle'));
    }
    // the truth table
    const tx = n ? 40 : 600, ty = n ? 336 : 40;
    const cw = 52, rh = n ? 30 : 34;
    const tab = el('table', switchesScene, '');
    const cols = [...c.vars, t(bi('лампа', 'lamp'))];
    cols.forEach((h, j) => tab.append(text(tx + j * cw + cw / 2, ty, h, 'dx-small dx-mono', 0, 'middle')));
    const all = assignments(c.vars);
    all.forEach((a, i) => {
      const y = ty + 10 + i * rh;
      const filled = st.table.find(([k]) => k === i);
      const wrong = filled && filled[1] !== c.f(a);
      tab.append(rect(tx - 4, y, cols.length * cw + 8, rh - 4, st.row === i ? 'box-warn' : wrong ? 'box-err' : 'box', 4));
      c.vars.forEach((s, j) => tab.append(text(tx + j * cw + cw / 2, y + rh / 2 + 3, a[s] ? '1' : '0', 'dx-mono', 0, 'middle')));
      tab.append(text(tx + c.vars.length * cw + cw / 2, y + rh / 2 + 3, filled ? (filled[1] ? '1' : '0') : '·', wrong ? 'dx-mono dx-errt' : 'dx-mono', 0, 'middle'));
    });
    g.append(tab);
  },
  delta(_prev, next, c) {
    if (c.kind === 'break') return c.on ? bi('Один из выключателей залип: теперь он пропускает ток в любом положении рычажка. Пройдите все строки таблицы и найдите залипший выключатель.', 'One of the switches is jammed: now it lets current through in any position of its lever. Walk through all rows of the table and find the jammed switch.') : bi('Залипание устранено, и схема снова ведёт себя как её формула.', 'The jam is fixed, and the circuit behaves like its formula again.');
    if (c.kind === 'param' && c.id === 'circuit') return fmt(bi('Схема пересобрана, и её формула теперь {f}. В таблице {k} {rw}.', 'The circuit is rewired, and its formula is now {f}. The table has {k} rows.'), { f: CIRCUITS[next[0].state.circuit].formula, k: next.length - 2, rw: pluralRu(next.length - 2, ['строка', 'строки', 'строк']) });
    if (c.kind === 'param') {
      const st = next[0].state;
      const what = fmt(c.value ? bi('Вы включили выключатель {s}', 'You turned switch {s} on') : bi('Вы выключили выключатель {s}', 'You turned switch {s} off'), { s: c.id.toUpperCase() });
      return fmt(st.lit ? bi('{what}. Теперь {pos}, ток нашёл замкнутый путь, и лампа горит.', '{what}. Now {pos}, the current found a closed path, and the lamp burns.') : bi('{what}. Теперь {pos}, замкнутого пути нет, и лампа не горит.', '{what}. Now {pos}, there is no closed path, and the lamp stays dark.'), { what: t(what), pos: posText(CIRCUITS[st.circuit].vars, st.pos) });
    }
    return null;
  },
  done: bi('Включите поломку и найдите залипший выключатель по красным строкам таблицы, а затем выберите смешанную схему и проверьте, что её столбец совпадает с формулой A ∧ (B ∨ C).', 'Turn the break on and find the jammed switch from the red rows of the table, then choose the mixed circuit and check that its column matches the formula A ∧ (B ∨ C).'),
};

function s_circle(cx: number, cy: number, r: number, cls: string): SVGElement {
  return s('circle', { cx, cy, r, class: cls });
}
