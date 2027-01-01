// csintro.switches — «Выключатели и лампа» (lesson 4.1). A battery, a lamp
// and switches in one of three circuits: two switches one after the other
// (the lamp is lit only when both are closed: AND), two switches on two
// parallel paths (either closed path is enough: OR) and a push button whose
// spring holds the contact closed until it is pressed (pressing breaks the
// circuit: NOT). The learner flips the switches; current runs as moving
// dots along the closed path, and each combination tried fills its row of
// the truth table beside the circuit.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import './m04.css';
import { el, line, path, rect, text, type Frame, type Params, type Pt, type Scene } from '../../../deep/explainers/kit';

export type Circ = 'and' | 'or' | 'not';

export interface SW {
  circ: Circ;
  a: number;
  b: number;
  lit: boolean;
  phase: 'set' | 'flow';
  /** Combinations tried in this circuit, as keys «ab» (or «a» for the button). */
  tried: string[];
}

export function litOf(circ: Circ, a: number, b: number): boolean {
  if (circ === 'and') return a === 1 && b === 1;
  if (circ === 'or') return a === 1 || b === 1;
  return a === 0;
}

const keyOf = (circ: Circ, a: number, b: number) => (circ === 'not' ? `${a}` : `${a}${b}`);
const rowsOf = (circ: Circ) => (circ === 'not' ? ['0', '1'] : ['00', '01', '10', '11']);

function triedOf(p: Params, circ: Circ): string[] {
  return String(p.tried ?? '').split(',').filter((x) => x.startsWith(`${circ}:`)).map((x) => x.slice(circ.length + 1));
}

const NAME: Record<Circ, Bi> = {
  and: bi('два выключателя один за другим', 'two switches one after the other'),
  or: bi('два выключателя на параллельных путях', 'two switches on parallel paths'),
  not: bi('кнопка с пружиной', 'a push button with a spring'),
};

export function switchesRun(p: Params): Frame<SW>[] {
  const circ = (p.circ as Circ) ?? 'and';
  const a = Number(p.a ?? 0), b = Number(p.b ?? 0);
  const lit = litOf(circ, a, b);
  const k = keyOf(circ, a, b);
  const tried = [...new Set([...triedOf(p, circ), k])];
  const st: SW = { circ, a, b, lit, phase: 'set', tried: tried.filter((x) => x !== k) };
  const pos = (v: number) => (v ? bi('замкнут', 'closed') : bi('разомкнут', 'open'));
  const setCap: Record<Circ, Bi> = {
    and: fmt(bi('Выключатель A {a}, выключатель B {b}. Они стоят на одном проводе один за другим, поэтому току от батареи к лампе нужно пройти через оба.', 'Switch A is {a}, switch B is {b}. They sit on one wire one after the other, so the current from the battery to the lamp has to pass through both.'), { a: t(pos(a)), b: t(pos(b)) }),
    or: fmt(bi('Выключатель A {a}, выключатель B {b}. Каждый стоит на своём пути от батареи к лампе, и току достаточно одного свободного пути.', 'Switch A is {a}, switch B is {b}. Each sits on its own path from the battery to the lamp, and one clear path is enough for the current.'), { a: t(pos(a)), b: t(pos(b)) }),
    not: a
      ? bi('Кнопка нажата: она отжала пластину от контактов, и провод разорван. Нажатую кнопку мы обозначаем A = 1.', 'The button is pressed: it has pushed the plate away from the contacts, and the wire is broken. We write a pressed button as A = 1.')
      : bi('Кнопка отпущена: пружина прижимает пластину к контактам, и провод цел. Отпущенную кнопку мы обозначаем A = 0.', 'The button is released: the spring presses the plate against the contacts, and the wire is whole. We write a released button as A = 0.'),
  };
  const row = circ === 'not' ? `A = ${a}` : `A = ${a}, B = ${b}`;
  const flowCap = lit
    ? fmt(bi('Путь от батареи к лампе замкнут: ток бежит по проводу, и лампа горит. В таблице заполнилась строка {row}, и в столбце лампы в ней стоит 1.', 'The path from the battery to the lamp is closed: current runs along the wire, and the lamp is lit. The row {row} of the table is filled in, with 1 in the lamp column.'), { row })
    : fmt(bi('Пути от батареи к лампе нет: где-то провод разомкнут, ток не идёт, и лампа не горит. В таблице заполнилась строка {row}, и в столбце лампы в ней стоит 0.', 'There is no path from the battery to the lamp: the wire is open somewhere, no current flows, and the lamp is dark. The row {row} of the table is filled in, with 0 in the lamp column.'), { row });
  // One frame: the lamp and the table show the result of a flip at once, without «Проиграть»
  // (persona walkthrough 31.12.2026: the lamp showed «…» until the run was played).
  return [{ id: `flow-${circ}-${k}`, caption: bi(`${setCap[circ].ru} ${flowCap.ru}`, `${setCap[circ].en} ${flowCap.en}`), focus: 'lamp', state: { ...st, phase: 'flow', tried } }];
}

/** The tried list after a flip: the combination shown before the flip counts as tried too, since its row was already filled in. */
const add = (p: Params, circ: Circ, a: number, b: number) => {
  const list = String(p.tried ?? '').split(',').filter(Boolean);
  const keys = [`${circ}:${keyOf(circ, Number(p.a ?? 0), Number(p.b ?? 0))}`, `${circ}:${keyOf(circ, a, b)}`];
  return [...new Set([...list, ...keys])].join(',');
};

const LIT_OPTS = [
  { id: 'on', text: bi('Лампа загорится', 'The lamp lights up') },
  { id: 'off', text: bi('Лампа не загорится', 'The lamp stays dark') },
];

export const switchesScene: Scene<SW> = {
  id: 'csintro.switches',
  title: bi('Выключатели и лампа', 'Switches and a lamp'),
  summary: bi(
    'На схеме батарея, лампа и выключатели, соединённые одним из трёх способов. Ток показан точками, которые бегут только по замкнутому пути, а каждое сочетание выключателей, которое вы попробовали, заполняет свою строку таблицы рядом со схемой.',
    'The diagram shows a battery, a lamp and switches joined in one of three ways. Current is shown as dots that run only along a closed path, and every combination of switches you try fills its own row of the table beside the circuit.',
  ),
  legend: [
    { cls: 'sw-ok', text: bi('ток бежит по проводу', 'current runs along the wire') },
    { cls: 'sw-warn', text: bi('строка таблицы для нынешнего положения выключателей', 'the row of the table for the present position of the switches') },
  ],
  knobs: [
    { id: 'circ', label: bi('Как соединены выключатели', 'How the switches are joined'), kind: 'choice', default: 'and', options: [
      { id: 'and', label: bi('один за другим', 'one after the other') },
      { id: 'or', label: bi('на параллельных путях', 'on parallel paths') },
      { id: 'not', label: bi('кнопка с пружиной', 'push button with a spring') },
    ] },
    { id: 'a', label: bi('A', 'A'), kind: 'range', default: 0, hidden: true },
    { id: 'b', label: bi('B', 'B'), kind: 'range', default: 0, hidden: true },
    { id: 'tried', label: bi('Попробованные сочетания', 'Combinations tried'), kind: 'choice', default: '', hidden: true },
  ],
  actions: [
    { id: 'flip-a', label: bi('Щёлкнуть выключателем A', 'Flip switch A'), when: (p) => p.circ !== 'not', apply: (p) => { const a = 1 - Number(p.a ?? 0); return { ...p, a, tried: add(p, p.circ as Circ, a, Number(p.b ?? 0)) }; } },
    { id: 'flip-b', label: bi('Щёлкнуть выключателем B', 'Flip switch B'), when: (p) => p.circ !== 'not', apply: (p) => { const b = 1 - Number(p.b ?? 0); return { ...p, b, tried: add(p, p.circ as Circ, Number(p.a ?? 0), b) }; } },
    { id: 'press', label: bi('Нажать или отпустить кнопку', 'Press or release the button'), when: (p) => p.circ === 'not', apply: (p) => { const a = 1 - Number(p.a ?? 0); return { ...p, a, tried: add(p, 'not', a, 0) }; } },
  ],
  asks: [
    {
      id: 'and-one',
      prompt: bi('Выключатели стоят один за другим, оба разомкнуты. Вы замыкаете только A. Что будет с лампой?', 'The switches sit one after the other, both open. You close only A. What happens to the lamp?'),
      options: LIT_OPTS,
      trigger: (c, p) => c.kind === 'action' && c.id === 'flip-a' && p.circ === 'and' && Number(p.b ?? 0) === 0 && Number(p.a) === 1,
      resolve: (f) => (f[f.length - 1].state.lit ? 'on' : 'off'),
      why: bi('Ток должен пройти через оба выключателя по очереди, а B по-прежнему разрывает провод. Лампа горит, только когда замкнуты A и B.', 'The current has to pass through both switches in turn, and B still breaks the wire. The lamp is lit only when A and B are both closed.'),
    },
    {
      id: 'or-one',
      prompt: bi('Выключатели стоят на параллельных путях, оба разомкнуты. Вы замыкаете только A. Что будет с лампой?', 'The switches sit on parallel paths, both open. You close only A. What happens to the lamp?'),
      options: LIT_OPTS,
      trigger: (c, p) => c.kind === 'action' && c.id === 'flip-a' && p.circ === 'or' && Number(p.b ?? 0) === 0 && Number(p.a) === 1,
      resolve: (f) => (f[f.length - 1].state.lit ? 'on' : 'off'),
      why: bi('У тока два пути, и путь через A теперь свободен. Чтобы лампа горела, хватает одного замкнутого выключателя: A или B.', 'The current has two paths, and the path through A is now clear. One closed switch is enough for the lamp: A or B.'),
    },
    {
      id: 'not-press',
      prompt: bi('Кнопка отпущена, и лампа горит. Вы нажимаете кнопку. Что будет с лампой?', 'The button is released, and the lamp is lit. You press the button. What happens to the lamp?'),
      options: LIT_OPTS,
      trigger: (c, p) => c.kind === 'action' && c.id === 'press' && Number(p.a) === 1,
      resolve: (f) => (f[f.length - 1].state.lit ? 'on' : 'off'),
      why: bi('Нажатие отжимает пластину от контактов, и провод рвётся. Лампа ведёт себя противоположно кнопке: когда кнопка равна 1, лампа равна 0.', 'Pressing pushes the plate off the contacts, and the wire breaks. The lamp does the opposite of the button: button 1, lamp 0.'),
    },
  ],
  cards: {
    battery: { title: bi('Батарея', 'The battery'), what: bi('Батарея служит источником тока: ток выходит из одного её полюса и может вернуться в другой только по замкнутому пути через лампу.', 'The battery is the source of current. Current leaves one of its terminals and can return to the other only along a closed path through the lamp.'), who: bi('Батарея включена всегда, а от положения выключателей зависит только то, есть ли у тока путь к лампе.', 'The battery is always on; the switches decide only whether the current has a path to the lamp.'), whoLabel: bi('Что от неё зависит', 'What depends on it') },
    switchA: { title: bi('Выключатель A', 'Switch A'), what: bi('Замкнутый выключатель пропускает ток и обозначается 1, разомкнутый разрывает провод и обозначается 0.', 'A closed switch lets current through and is written 1; an open one breaks the wire and is written 0.'), who: bi('Выключатель A переключает кнопка «Щёлкнуть выключателем A» над схемой.', 'The button “Flip switch A” above the circuit.'), whoLabel: bi('Чем переключить', 'How to flip it') },
    switchB: { title: bi('Выключатель B', 'Switch B'), what: bi('Выключатель B устроен так же, как A, и стоит либо на том же проводе после A, либо на соседнем пути.', 'Switch B works like A and sits either on the same wire after A or on the neighbouring path.'), who: bi('Выключатель B переключает кнопка «Щёлкнуть выключателем B» над схемой.', 'The button “Flip switch B” above the circuit.'), whoLabel: bi('Чем переключить', 'How to flip it') },
    button: { title: bi('Кнопка с пружиной', 'The push button with a spring'), what: bi('Пружина держит пластину прижатой к контактам, поэтому в покое провод цел. Нажатие отжимает пластину и рвёт провод: кнопка переворачивает сигнал.', 'The spring keeps the plate pressed to the contacts, so at rest the wire is whole. Pressing pushes the plate away and breaks the wire: the button turns the signal over.'), who: bi('Кнопку с пружиной нажимает и отпускает кнопка «Нажать или отпустить кнопку» над схемой.', 'The button “Press or release the button” above the circuit.'), whoLabel: bi('Чем нажать', 'How to press it') },
    lamp: { title: bi('Лампа', 'The lamp'), what: bi('Лампа горит (1), когда от батареи к ней есть замкнутый путь, и не горит (0), когда пути нет.', 'The lamp is lit (1) when there is a closed path to it from the battery and dark (0) when there is none.'), who: bi('Состояние лампы показывает, как цепь отвечает на положение выключателей.', 'Its state is the circuit’s answer to the position of the switches.'), whoLabel: bi('Что она показывает', 'What it shows') },
    table: { title: bi('Таблица истинности', 'The truth table'), what: bi('В таблице по строке на каждое сочетание выключателей, а в последнем столбце записано состояние лампы. Строка заполняется, когда вы попробовали это сочетание; знак «?» значит, что его ещё не пробовали.', 'One row for each combination of switches, and the state of the lamp in the last column. A row is filled in when you have tried that combination; “?” means it has not been tried yet.'), who: bi('Таблица заполняется сама, пока вы щёлкаете выключателями.', 'It fills itself in while you flip the switches.'), whoLabel: bi('Кто заполняет', 'Who fills it in') },
  },
  // A tap on a drawn switch or the button flips it, like the buttons under the drawing.
  tap: (id) => ({ switchA: 'act:flip-a', switchB: 'act:flip-b', button: 'act:press' } as Record<string, string>)[id] ?? null,
  size: (n) => (n ? { w: 380, h: 540 } : { w: 860, h: 330 }),
  run: (p) => switchesRun(p),
  draw(g, f, v) {
    const st = f.state;
    const flow = st.phase === 'flow' && st.lit;
    const top = 60, bot = 250, bx = 40, lx = v.narrow ? 330 : 540;
    // battery
    g.append(el('battery', switchesScene, '', rect(bx - 22, 125, 44, 60, 'box-kernel', 6), text(bx, 120, '+', 'dx-small', 0, 'middle'), text(bx, 200, '−', 'dx-small', 0, 'middle'), text(bx, 160, t(bi('батарея', 'battery')), 'dx-small dx-muted', 0, 'middle')));
    g.append(line([bx, 125], [bx, top], 'wire'), line([bx, 185], [bx, bot], 'wire'), line([bx, bot], [lx, bot], 'wire'), line([lx, bot], [lx, 175], 'wire'));
    // lamp
    const lamp = el('lamp', switchesScene, '');
    if (st.lit && st.phase === 'flow') lamp.append(path(`M${lx - 34},150 a34,34 0 1,0 68,0 a34,34 0 1,0 -68,0`, 'cs-glow'));
    lamp.append(path(`M${lx - 22},150 a22,22 0 1,0 44,0 a22,22 0 1,0 -44,0`, st.lit && st.phase === 'flow' ? 'cs-lamp-on' : 'cs-lamp'), text(lx, 154, st.phase === 'flow' ? (st.lit ? '1' : '0') : '…', 'dx-mono', 0, 'middle'), (v.narrow ? text(lx, 196, t(bi('лампа', 'lamp')), 'dx-small dx-muted', 0, 'middle') : text(lx + 30, 190, t(bi('лампа', 'lamp')), 'dx-small dx-muted')));
    g.append(lamp);
    const sw = (id: string, x: number, y: number, closed: boolean, name: string): void => {
      const w = 60;
      const arm: Pt = closed ? [x + w, y] : [x + w - 8, y - 26];
      g.append(el(id, switchesScene, '', rect(x - 6, y - 34, w + 12, 44, 'box', 6), line([x, y], arm, 'cs-metal'), text(x + w / 2, y + 22, `${name} = ${closed ? 1 : 0}`, 'dx-small dx-mono', 0, 'middle')));
    };
    const flows: string[] = [];
    if (st.circ === 'and') {
      const x1 = v.narrow ? 90 : 170, x2 = v.narrow ? 200 : 340;
      g.append(line([bx, top], [x1, top], 'wire'), line([x1 + 60, top], [x2, top], 'wire'), line([x2 + 60, top], [lx, top], 'wire'), line([lx, top], [lx, 128], 'wire'));
      sw('switchA', x1, top, st.a === 1, 'A');
      sw('switchB', x2, top, st.b === 1, 'B');
      if (flow) flows.push(`M${bx},125 L${bx},${top} L${lx},${top} L${lx},128 M${lx},175 L${lx},${bot} L${bx},${bot} L${bx},185`);
    } else if (st.circ === 'or') {
      const sx = v.narrow ? 80 : 120, mx = v.narrow ? 270 : 440, ya = top - 25, yb = top + 55, x = v.narrow ? 140 : 250;
      g.append(line([bx, top], [sx, top], 'wire'), line([sx, ya], [sx, yb], 'wire'), line([mx, ya], [mx, yb], 'wire'), line([mx, top], [lx, top], 'wire'), line([lx, top], [lx, 128], 'wire'));
      g.append(line([sx, ya], [x, ya], 'wire'), line([x + 60, ya], [mx, ya], 'wire'), line([sx, yb], [x, yb], 'wire'), line([x + 60, yb], [mx, yb], 'wire'));
      sw('switchA', x, ya, st.a === 1, 'A');
      sw('switchB', x, yb, st.b === 1, 'B');
      if (flow) {
        const rest = `M${mx},${top} L${lx},${top} L${lx},128 M${lx},175 L${lx},${bot} L${bx},${bot} L${bx},185 M${bx},125 L${bx},${top} L${sx},${top}`;
        if (st.a) flows.push(`M${sx},${top} L${sx},${ya} L${mx},${ya} L${mx},${top}`);
        if (st.b) flows.push(`M${sx},${top} L${sx},${yb} L${mx},${yb} L${mx},${top}`);
        flows.push(rest);
      }
    } else {
      const x = v.narrow ? 140 : 250;
      g.append(line([bx, top], [x, top], 'wire'), line([x + 70, top], [lx, top], 'wire'), line([lx, top], [lx, 128], 'wire'));
      const plateY = st.a ? top + 22 : top - 4;
      g.append(el('button', switchesScene, '', rect(x - 8, top - 60, 86, 100, 'box', 6),
        line([x, top], [x + 8, top], 'cs-metal'), line([x + 62, top], [x + 70, top], 'cs-metal'),
        line([x + 4, plateY], [x + 66, plateY], 'cs-metal'),
        path(`M${x + 35},${plateY} l-6,-6 l12,-6 l-12,-6 l12,-6 l-6,-6`, 'wire-thin'),
        rect(x + 25, plateY - (st.a ? 46 : 40), 20, 10, st.a ? 'box-warn' : 'box-proc', 3),
        text(x + 35, top + 34, `A = ${st.a}`, 'dx-small dx-mono', 0, 'middle')));
      if (flow) flows.push(`M${bx},125 L${bx},${top} L${lx},${top} L${lx},128 M${lx},175 L${lx},${bot} L${bx},${bot} L${bx},185`);
    }
    for (const d of flows) g.append(path(d, 'cs-flow'));
    // truth table
    const rows = rowsOf(st.circ);
    const [tx, ty] = v.narrow ? [40, 330] : [640, 40];
    const tab = el('table', switchesScene, '', text(tx, ty, st.circ === 'not' ? t(bi('A   лампа', 'A   lamp')) : t(bi('A  B   лампа', 'A  B   lamp')), 'dx-mono dx-small dx-muted'));
    const now = keyOf(st.circ, st.a, st.b);
    rows.forEach((r, i) => {
      const y = ty + 30 + i * 30;
      if (r === now) tab.append(rect(tx - 8, y - 18, 170, 26, 'box-warn', 4));
      const known = st.tried.includes(r);
      const [a, b] = [Number(r[0]), Number(r[1] ?? 0)];
      const val = known ? (litOf(st.circ, a, b) ? '1' : '0') : '?';
      tab.append(text(tx, y, st.circ === 'not' ? `${r}   ${val}` : `${r[0]}  ${r[1]}   ${val}`, 'dx-mono'));
    });
    g.append(tab);
    // The legend on the canvas: what the green dots and the yellow row mean.
    const [gx, gy] = v.narrow ? [20, 505] : [40, 300];
    g.append(path(`M${gx},${gy} L${gx + 40},${gy}`, 'cs-flow'), text(gx + 50, gy + 5, t(bi('ток бежит по проводу', 'current runs along the wire')), 'dx-small'),
      rect(v.narrow ? gx : gx + 260, v.narrow ? gy + 12 : gy - 10, 40, 20, 'box-warn', 4), text(v.narrow ? gx + 50 : gx + 310, v.narrow ? gy + 27 : gy + 5, t(bi('строка таблицы для нынешнего положения', 'the table row for the present position')), 'dx-small'));
  },
  delta(prev, next, c) {
    const st = next[next.length - 1].state;
    const was = prev[prev.length - 1]?.state;
    if (c.kind === 'param' && c.id === 'circ') return fmt(bi('Собрана другая цепь: {name}. Таблица для неё начинается заново.', 'Another circuit is built: {name}. Its table starts afresh.'), { name: t(NAME[st.circ]) });
    if (c.kind === 'action' && was && was.circ === st.circ && was.lit === st.lit) return st.lit
      ? bi('Выключатель переключён, а лампа по-прежнему горит: ток всё ещё находит замкнутый путь к ней.', 'The switch has flipped, and the lamp is still lit: the current still finds a closed path to it.')
      : bi('Выключатель переключён, но лампа по-прежнему не горит: замкнутого пути к ней всё ещё нет.', 'The switch has flipped, but the lamp is still dark: there is still no closed path to it.');
    if (c.kind === 'action') return st.lit ? bi('Теперь путь к лампе замкнут, и лампа горит.', 'Now the path to the lamp is closed, and the lamp is lit.') : bi('Теперь пути к лампе нет, и лампа не горит.', 'Now there is no path to the lamp, and the lamp is dark.');
    return null;
  },
  doneFor(frames) {
    const st = frames[frames.length - 1].state;
    const left = rowsOf(st.circ).filter((r) => !st.tried.includes(r)).length;
    if (left) return { ok: false, text: fmt(bi('В таблице осталось строк со знаком «?»: {n}. Щёлкайте выключателями, пока не попробуете все сочетания, а затем выберите другой способ соединения.', 'Rows with “?” left in the table: {n}. Flip the switches until you have tried every combination, then choose another way of joining them.'), { n: left }) };
    return { ok: true, text: bi('Таблица заполнена целиком. Сравните её с таблицами двух других способов соединения: в одном лампа горит в одной строке из четырёх, а в другом горит в трёх строках.', 'The table is complete. Compare it with the tables of the two other ways of joining: in one the lamp is lit in one row of four, in the other in three.') };
  },
};
