// arch.m09.text — «Схема и текст рядом» (lesson arch.hdl-intro). On the left
// a full adder of five gates with the values on its wires from the engine's
// event simulator; on the right the same circuit as structural Verilog,
// produced by the engine's `toVerilog`. The model opens by walking through
// the text line by line, lighting each gate together with the line that
// describes it. Then the learner taps a gate to light its line, or a line to
// light its gate, and switches the inputs to see the values move. The switch
// «Описание поведением» shows the one-line behavioural description of the
// same adder and what a synthesis tool does with it.

import { bi, fmt, type Bi } from '../../../../core/i18n';
import type { Obj } from '../../../../engine/scene';
import '../../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene } from '../../../deep/explainers/kit';
import { FA, fmtBi, settle, type M09Engine } from '../engine';
import '../kinds';

export const TEXT_META = {
  id: 'arch.m09.text',
  title: bi('Схема и текст рядом', 'The circuit and its text side by side'),
  summary: bi(
    'Слева полный сумматор из пяти вентилей, на каждом проводе написано его значение, 0 или 1. Справа тот же сумматор текстом на языке Verilog. Выделенный вентиль и выделенная строка подсвечены одним цветом.',
    'On the left a full adder of five gates, with its value, 0 or 1, written on each wire. On the right the same adder as text in the Verilog language. The selected gate and the selected line are lit in the same colour.',
  ),
};

/** Where each gate of the adder sits and which wires join what (scene coordinates). */
const GATES: { id: string; type: string; x: number; y: number }[] = [
  { id: 'x1', type: 'xor', x: 100, y: 40 },
  { id: 'a1', type: 'and', x: 100, y: 112 },
  { id: 'x2', type: 'xor', x: 210, y: 60 },
  { id: 'a2', type: 'and', x: 210, y: 128 },
  { id: 'o1', type: 'or', x: 290, y: 120 },
];
const ORDER = ['x1', 'x2', 'a1', 'a2', 'o1'];
type Pt = [number, number];
/** The wires; `at` is the point the value is written at, and only the inputs carry a written value (a gate writes its own). */
const WIRES: { key: string; net: string; pts: Pt[]; at?: number }[] = [
  { key: 'w-a1', net: 'a', pts: [[50, 49], [70, 49], [70, 52], [100, 52]], at: 0 },
  { key: 'w-a2', net: 'a', pts: [[70, 52], [70, 124], [100, 124]] },
  { key: 'w-b1', net: 'b', pts: [[50, 89], [82, 89], [82, 68], [100, 68]], at: 0 },
  { key: 'w-b2', net: 'b', pts: [[82, 89], [82, 140], [100, 140]] },
  { key: 'w-c1', net: 'cin', pts: [[50, 179], [190, 179], [190, 156], [210, 156]], at: 0 },
  { key: 'w-c2', net: 'cin', pts: [[190, 156], [190, 88], [210, 88]] },
  { key: 'w-x1a', net: 'x1.y', pts: [[156, 60], [176, 60], [176, 72], [210, 72]] },
  { key: 'w-x1b', net: 'x1.y', pts: [[176, 72], [176, 140], [210, 140]] },
  { key: 'w-a1y', net: 'a1.y', pts: [[156, 132], [166, 132], [166, 104], [280, 104], [280, 132], [298, 132]] },
  { key: 'w-s', net: 's', pts: [[266, 80], [356, 80]] },
  { key: 'w-a2y', net: 'a2.y', pts: [[266, 148], [298, 148]] },
  { key: 'w-co', net: 'cout', pts: [[346, 140], [356, 140]] },
];
const NETS = ['a', 'b', 'cin', 'x1.y', 'a1.y', 'a2.y', 's', 'cout'];

const GATE_TEXT: Record<string, Bi> = {
  x1: bi('Вентиль x1 выдаёт исключающее ИЛИ входов a и b. Его строка начинается словом xor, то есть типом вентиля, за ним идёт имя детали x1, а в скобках сначала провод выхода x1_y, потом провода входов a и b.', 'Gate x1 is the XOR of inputs a and b. Its line starts with the word xor, the gate type, then comes the part name x1, and in the parentheses first the output wire x1_y, then the input wires a and b.'),
  x2: bi('Вентиль x2 складывает x1_y с переносом cin и выдаёт сумму s. Выход x2 подключён прямо к выводу микросхемы, поэтому в скобках стоит не новый провод, а имя вывода s.', 'Gate x2 adds x1_y to the carry cin and puts out the sum s. The output of x2 is wired straight to the chip’s pin, so the parentheses hold the pin name s rather than a new wire.'),
  a1: bi('Вентиль a1 — И входов a и b: он выдаёт перенос, когда оба входа равны единице. Его строка устроена так же, как строка x1, только вместо xor написано and.', 'Gate a1 is the AND of inputs a and b: it puts out a carry when both inputs are 1. Its line is built like the line of x1, only with and instead of xor.'),
  a2: bi('Вентиль a2 выдаёт перенос, когда x1_y и cin равны единице. Провод x1_y встречается в двух строках, у x2 и у a2: так текст показывает, что один выход питает два входа.', 'Gate a2 puts out a carry when x1_y and cin are both 1. The wire x1_y appears in two lines, at x2 and at a2: this is how the text shows that one output drives two inputs.'),
  o1: bi('Вентиль o1 — ИЛИ двух переносов, a1_y и a2_y, и его выход становится выводом cout. Каждая деталь схемы заняла одну строку, а каждый провод получил одно имя.', 'Gate o1 is the OR of the two carries, a1_y and a2_y, and its output becomes pin cout. Every part of the circuit has taken one line, and every wire has one name.'),
};

export interface TState {
  lines: string[];
  /** Highlighted lines and parts. */
  hl: number[];
  sel: string[];
  /** Nets lit as selected (ports and wires named by a selected line). */
  netSel: string[];
  values: Record<string, number>;
  behav: boolean;
}

const BEHAV = ['module fa (', '  input  a,', '  input  b,', '  input  cin,', '  output s,', '  output cout', ');', '  assign {cout, s} = a + b + cin;', 'endmodule'];

export function textScene(eng: M09Engine): Scene<TState> {
  const v = eng.toVerilog(FA);
  const lines = v.lines.map((l) => l.text);
  const lineOf = (part: string) => v.lines.findIndex((l) => l.part === part);
  const card = (title: Bi, what: Bi, who: Bi): Card => ({ title, what, who });
  const run = (p: Params): Frame<TState>[] => {
    const inputs = { a: p.a ? 1 : 0, b: p.b ? 1 : 0, cin: p.cin ? 1 : 0 };
    const values = settle(eng, FA, inputs, NETS);
    const behav = p.view === 'behav';
    const base: TState = { lines, hl: [], sel: [], netSel: [], values, behav };
    const sel = String(p.sel ?? '');
    if (behav) {
      const b = { ...base, lines: BEHAV };
      return [
        { id: 'b-text', caption: bi('Справа тот же сумматор, описанный поведением. Единственная строка assign говорит, что пара {cout, s} равна сумме a + b + cin, и ничего не говорит о вентилях.', 'On the right is the same adder described by its behaviour. The single assign line says that the pair {cout, s} equals the sum a + b + cin, and says nothing about gates.'), focus: 'code', state: { ...b, hl: [7] } },
        { id: 'b-synth', caption: bi('Такую строку читает программа-синтезатор. Она знает, из каких вентилей складывают сумму трёх битов, и подбирает их из библиотеки ячеек фабрики или из таблиц ПЛИС.', 'A synthesis tool reads such a line. It knows which gates make up the sum of three bits, and picks them from the foundry’s cell library or from the tables of an FPGA.'), focus: 'code', state: { ...b, hl: [7], sel: ORDER } },
        { id: 'b-same', caption: fmt(bi('Синтезатор может получить эти пять вентилей или другую схему с той же таблицей истинности. Проверяют его работу так же, как вашу схему: при a = {a}, b = {b}, cin = {c} и строка, и вентили дают s = {s} и cout = {co}.', 'The synthesis tool may arrive at these five gates or at another circuit with the same truth table. Its work is checked the same way as your circuit: at a = {a}, b = {b}, cin = {c} both the line and the gates give s = {s} and cout = {co}.'), { a: inputs.a, b: inputs.b, c: inputs.cin, s: values.s, co: values.cout }), focus: 'code', state: { ...b, hl: [7] } },
      ];
    }
    if (sel.startsWith('L')) {
      const i = Number(sel.slice(1));
      const l = v.lines[i];
      const net = l?.port ?? l?.net;
      const netKey = net ? (NETS.find((n) => n.replace('.', '_') === net || n === net) ?? net) : '';
      const what = l?.port
        ? fmt(bi('Строка {i} объявляет вывод микросхемы {n}: слово input или output говорит, входит сигнал в микросхему или выходит из неё. На схеме этот вывод подсвечен.', 'Line {i} declares pin {n} of the chip: the word input or output says whether the signal enters or leaves the chip. The pin is lit on the drawing.'), { i: i + 1, n: l.port })
        : l?.net
          ? fmt(bi('Строка {i} объявляет провод {n}. Он соединяет вентили внутри микросхемы и наружу не выходит, поэтому его нет среди выводов. На схеме этот провод подсвечен.', 'Line {i} declares wire {n}. It joins gates inside the chip and does not go outside, so it is not among the pins. The wire is lit on the drawing.'), { i: i + 1, n: l.net })
          : fmt(bi('Строка {i} открывает или закрывает описание модуля: между словами module и endmodule лежит вся микросхема.', 'Line {i} opens or closes the description of the module: the whole chip lies between the words module and endmodule.'), { i: i + 1 });
      return [{ id: `line-${i}`, caption: what, focus: 'code', state: { ...base, hl: [i], netSel: netKey ? [netKey] : [] } }];
    }
    if (sel) {
      const g = GATES.find((x) => x.id === sel)!;
      const ins = (FA.chips[0].wires.filter(([, to]) => to.startsWith(`${sel}.`)).map(([from]) => from));
      const vals = ins.map((n) => `${n.replace('.', '_')} = ${values[n] ?? '?'}`).join(', ');
      const outNet = sel === 'x2' ? 's' : sel === 'o1' ? 'cout' : `${sel}.y`;
      return [{
        id: `gate-${sel}`,
        caption: fmtBi(bi('{t} Сейчас на его входах {v}, поэтому на выходе {o}.', '{t} Its inputs now carry {v}, so its output is {o}.'), { t: GATE_TEXT[g.id], v: vals, o: values[outNet] }),
        focus: `g-${sel}`,
        state: { ...base, hl: [lineOf(sel)], sel: [sel] },
      }];
    }
    const portLines = v.lines.flatMap((l, i) => (l.port ? [i] : []));
    const wireLines = v.lines.flatMap((l, i) => (l.net ? [i] : []));
    return [
      { id: 'whole', caption: bi('Слева полный сумматор из пяти вентилей, справа тот же сумматор текстом. Движок курса написал этот текст сам, прочитав схему, и каждой детали в нём соответствует одна строка.', 'On the left a full adder of five gates, on the right the same adder as text. The course engine wrote this text itself by reading the circuit: each part has one line.'), focus: 'code', state: base },
      { id: 'ports', caption: bi('Первые строки называют микросхему fa и её выводы: три входа a, b, cin и два выхода s и cout. Это те же выводы, что слева на схеме.', 'The first lines name the chip fa and its pins: three inputs a, b, cin and two outputs s and cout. These are the same pins as on the drawing.'), focus: 'code', state: { ...base, hl: [0, ...portLines], netSel: ['a', 'b', 'cin', 's', 'cout'] } },
      { id: 'wires', caption: bi('Строки wire объявляют провода, которые соединяют вентили внутри и наружу не выходят. Имя провода движок составил из имени вентиля, который его ведёт, и его выхода y.', 'The wire lines declare the wires that join gates inside and do not go outside. The engine made each wire’s name from the gate that drives it and its output y.'), focus: 'code', state: { ...base, hl: wireLines, netSel: ['x1.y', 'a1.y', 'a2.y'] } },
      ...ORDER.map((id) => ({ id: `walk-${id}`, caption: GATE_TEXT[id], focus: `g-${id}`, state: { ...base, hl: [lineOf(id)], sel: [id] } })),
    ];
  };
  return {
    id: TEXT_META.id,
    title: TEXT_META.title,
    summary: TEXT_META.summary,
    knobs: [
      { id: 'a', label: bi('Вход a', 'Input a'), kind: 'toggle', default: true },
      { id: 'b', label: bi('Вход b', 'Input b'), kind: 'toggle', default: false },
      { id: 'cin', label: bi('Перенос cin', 'Carry cin'), kind: 'toggle', default: true },
      { id: 'view', label: bi('Текст', 'Text'), kind: 'choice', default: 'struct', options: [{ id: 'struct', label: bi('Вентили (структурное описание)', 'Gates (structural description)') }, { id: 'behav', label: bi('Одна строка (описание поведением)', 'One line (behavioural description)') }] },
      { id: 'sel', label: bi('Выделено', 'Selected'), kind: 'choice', default: '', hidden: true },
    ],
    actions: [
      { id: 'next', label: bi('Выделить следующий вентиль', 'Select the next gate'), apply: (p) => { const cur = ORDER.indexOf(String(p.sel ?? '')); return { ...p, view: 'struct', sel: ORDER[(cur + 1) % ORDER.length] }; } },
      { id: 'clear', label: bi('Снять выделение', 'Clear the selection'), apply: (p) => ({ ...p, sel: '' }), when: (p) => !!p.sel },
    ],
    cards: {
      gate: card(bi('Вентиль', 'A gate'), bi('Деталь схемы. Нажмите на вентиль, и в тексте справа подсветится строка, которая его описывает; на выходе вентиля написано его значение.', 'A part of the circuit. Tap a gate, and the line that describes it lights up in the text on the right; the gate’s value is written at its output.'), bi('Вы собирали такие вентили в модуле 6.', 'You built such gates in module 6.')),
      wire: card(bi('Провод', 'A wire'), bi('Провод несёт 0 или 1, и значение написано на нём. В тексте у каждого провода одно имя, и это либо вывод микросхемы, либо имя вида x1_y.', 'A wire carries 0 or 1, and the value is written on it. In the text each wire has one name: a chip pin or a name like x1_y.'), bi('Движок называет провод по вентилю, который его ведёт.', 'The engine names a wire after the gate that drives it.')),
      pad: card(bi('Вывод микросхемы', 'A pin of the chip'), bi('Вход или выход сумматора. В тексте выводы перечислены в начале модуля словами input и output. Переключайте входы ручками над схемой.', 'An input or an output of the adder. In the text the pins are listed at the start of the module with the words input and output. Switch the inputs with the controls above the drawing.'), bi('Объявлен в заголовке модуля.', 'Declared in the module header.')),
      code: card(bi('Текст на Verilog', 'The text in Verilog'), bi('Та же схема, записанная строками языка описания аппаратуры. Нажмите на строку, и на схеме подсветится деталь или провод, о котором она говорит.', 'The same circuit written as lines of a hardware description language. Tap a line, and the part or wire it speaks of lights up on the drawing.'), bi('Текст построил движок курса из вашей схемы; по стандарту IEEE 1364 его прочитает любой симулятор Verilog.', 'The course engine built the text from the circuit; following the IEEE 1364 standard, any Verilog simulator can read it.')),
    },
    autoplay: true,
    firstTouch: 'act-next',
    firstTouchLabel: bi('Выделите вентиль', 'Select a gate'),
    scrollOnPhone: true,
    size: () => ({ w: 660, h: 280 }),
    run,
    tap: (id, p, api) => {
      if (!api) return null;
      const g = /^gate-(\w+)$/.exec(id);
      if (g && GATES.some((x) => x.id === g[1])) { api.change({ kind: 'param', id: 'sel', value: g[1] }, { view: 'struct' }); return true; }
      const l = /^line-(\d+)$/.exec(id);
      if (l && p.view !== 'behav') { const i = Number(l[1]); const part = v.lines[i]?.part; api.change({ kind: 'param', id: 'sel', value: part ?? `L${i}` }); return true; }
      return null;
    },
    objects(f) {
      const s = f.state;
      const out: Obj[] = [];
      const lit = new Set(s.netSel);
      for (const w of WIRES) {
        const driverSel = s.sel.some((g) => w.net === `${g}.y` || (g === 'x2' && w.net === 's') || (g === 'o1' && w.net === 'cout'));
        out.push({ key: w.key, kind: 'm9-wire', state: String(s.values[w.net] ?? ''), props: { pts: w.pts, at: w.at ?? 0, hot: driverSel || lit.has(w.net), label: w.at !== undefined }, card: 'wire' });
      }
      for (const [k, y] of [['a', 40], ['b', 80], ['cin', 170]] as const) out.push({ key: `pad-${k}`, kind: 'm9-pad', x: 10, y, w: 40, h: 18, label: k, state: String(s.values[k]), cls: lit.has(k) ? 'm9-lit' : undefined, card: 'pad' });
      for (const [k, y] of [['s', 71], ['cout', 131]] as const) out.push({ key: `pad-${k}`, kind: 'm9-pad', x: 356, y, w: 40, h: 18, label: k, state: String(s.values[k]), card: 'pad' });
      for (const g of GATES) {
        const outNet = g.id === 'x2' ? 's' : g.id === 'o1' ? 'cout' : `${g.id}.y`;
        out.push({ key: `g-${g.id}`, kind: 'm9-gate', x: g.x, y: g.y, w: 56, h: 40, label: g.id, state: String(s.values[outNet]), props: { type: g.type, sel: s.sel.includes(g.id) }, card: 'gate' });
      }
      out.push({ key: 'code', kind: 'm9-code', x: 400, y: 4, w: 256, h: 272, label: s.behav ? bi('описание поведением', 'behavioural description').ru : 'Verilog', props: { lines: s.lines, hl: s.hl, lh: 15 }, card: 'code' });
      return out;
    },
    delta(_prev, next, c) {
      const s = next[next.length - 1];
      if (c.kind === 'param' && ['a', 'b', 'cin'].includes(c.id)) return fmt(bi('Вход {n} стал равен {v}. Движок пересчитал схему: s = {s}, cout = {co}. Текст справа не изменился, потому что он описывает устройство схемы, а не значения на проводах.', 'Input {n} is now {v}. The engine recomputed the circuit: s = {s}, cout = {co}. The text on the right did not change, because it describes how the circuit is built, not the values on its wires.'), { n: c.id, v: c.value ? 1 : 0, s: s.state.values.s, co: s.state.values.cout });
      if (c.kind === 'param' && c.id === 'view') return c.value === 'behav' ? bi('Текст заменён описанием поведением: одна строка вместо пяти строк вентилей.', 'The text is replaced by a behavioural description: one line instead of five gate lines.') : bi('Текст снова описывает схему вентиль за вентилем.', 'The text again describes the circuit gate by gate.');
      return null;
    },
    done: bi('Нажимайте на вентили и на строки текста по очереди и переключайте входы. Потом включите описание поведением и сравните одну строку с пятью.', 'Tap gates and lines of the text in turn and switch the inputs. Then turn on the behavioural description and compare one line with five.'),
  };
}
