// arch.m09.flow — «Маршрут проектирования» (lesson arch.asic-flow). A line of
// the six stages of a custom chip: the description in Verilog, synthesis,
// placement, routing, the timing check and tape-out. Under the line the
// current stage shows the circuit it takes in and the circuit it gives out,
// always the same full adder: a line of text, five gates, five cells on two
// rows, the cells with wires, the slowest path against the clock period,
// and the stack of photomasks. The timing check computes the arrival time of
// every gate output from the placement (a gate adds 2 units, a wire 1 unit
// per step between cells); the learner sets the clock period and, when the
// path does not fit, moves the cells of the slowest path closer together,
// which is what timing closure means.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import type { Obj } from '../../../../engine/scene';
import '../../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene } from '../../../deep/explainers/kit';
import '../kinds';

export const FLOW_META = {
  id: 'arch.m09.flow',
  title: bi('Маршрут проектирования', 'The design flow'),
  summary: bi(
    'Вверху шесть этапов пути заказной микросхемы; текущий этап подсвечен, пройденные зелёные. Внизу слева то, что этап получает на входе, справа то, что он выдаёт. Весь путь проходит один и тот же полный сумматор.',
    'At the top are the six stages of a custom chip’s path; the current stage is lit and the stages passed are green. Below, on the left, is what the stage takes in, and on the right, what it gives out. The same full adder goes through the whole path.',
  ),
};

export const STAGES: Bi[] = [
  bi('Описание', 'Description'),
  bi('Синтез', 'Synthesis'),
  bi('Размещение', 'Placement'),
  bi('Трассировка', 'Routing'),
  bi('Проверка времени', 'Timing check'),
  bi('В производство', 'Tape-out'),
];

/** The gates of the full adder and what feeds each (the same circuit as the other models of the module). */
export const FA_GATES: { id: string; type: string; ins: string[] }[] = [
  { id: 'x1', type: 'xor', ins: ['a', 'b'] },
  { id: 'a1', type: 'and', ins: ['a', 'b'] },
  { id: 'x2', type: 'xor', ins: ['x1', 'cin'] },
  { id: 'a2', type: 'and', ins: ['x1', 'cin'] },
  { id: 'o1', type: 'or', ins: ['a1', 'a2'] },
];
const OUTS: Record<string, string> = { s: 'x2', cout: 'o1' };

/** Cell sites (column, row) of the first placement and of the placement after timing closure. */
export const PLACE_FIRST: Record<string, [number, number]> = { x1: [0, 0], a1: [1, 1], x2: [3, 0], a2: [2, 1], o1: [0, 1] };
export const PLACE_CLOSED: Record<string, [number, number]> = { x1: [0, 1], a1: [0, 0], x2: [1, 0], a2: [1, 1], o1: [2, 1] };
const PIN_AT: Record<string, [number, number]> = { a: [-1, 0], b: [-1, 1], cin: [-1, 1], s: [4, 0], cout: [4, 1] };

export const GATE_DELAY = 2;
export const WIRE_DELAY = 1;

/** The arrival time at every gate output and output pin, and the slowest path, for a placement. */
export function timing(place: Record<string, [number, number]>): { arrive: Record<string, number>; delay: number; path: string[]; wire: number } {
  const at = (n: string) => place[n] ?? PIN_AT[n];
  const dist = (a: string, b: string) => Math.abs(at(a)[0] - at(b)[0]) + Math.abs(at(a)[1] - at(b)[1]);
  const arrive: Record<string, number> = { a: 0, b: 0, cin: 0 };
  const from: Record<string, string> = {};
  let wire = 0;
  for (const g of FA_GATES) {
    let best = -1;
    for (const i of g.ins) { const x = arrive[i] + dist(i, g.id) * WIRE_DELAY; if (x > best) { best = x; from[g.id] = i; } }
    arrive[g.id] = best + GATE_DELAY;
    for (const i of g.ins) wire += dist(i, g.id);
  }
  let delay = 0, last = '';
  for (const [o, g] of Object.entries(OUTS)) { const x = arrive[g] + dist(g, o) * WIRE_DELAY; arrive[o] = x; wire += dist(g, o); if (x > delay) { delay = x; last = o; } }
  const path = [last];
  let cur = OUTS[last];
  while (cur) { path.unshift(cur); cur = from[cur]; }
  return { arrive, delay, path, wire };
}

export interface FlowState {
  stage: number;
  period: number;
  closed: boolean;
  delay: number;
  path: string[];
  wire: number;
}

const GATE_XY: Record<string, [number, number]> = { x1: [40, 20], a1: [40, 90], x2: [140, 40], a2: [140, 110], o1: [230, 95] };

export const flowScene: Scene<FlowState> = (() => {
  const card = (title: Bi, what: Bi, who: Bi): Card => ({ title, what, who });
  const first = timing(PLACE_FIRST), closed = timing(PLACE_CLOSED);
  const run = (p: Params): Frame<FlowState>[] => {
    const period = Number(p.period ?? 14);
    const isClosed = !!p.closed;
    const tm = isClosed ? closed : first;
    const base: FlowState = { stage: 0, period, closed: isClosed, delay: tm.delay, path: tm.path, wire: tm.wire };
    const st = Number(p.stage ?? -1);
    const caption = (k: number): Bi => {
      switch (k) {
        case 0: return bi('Всё начинается с описания на языке Verilog. Инженер пишет, что должна делать схема: сумма трёх битов a, b и cin, а вентилей в тексте нет.', 'Everything starts with a description in Verilog. The engineer writes what the circuit must do: the sum of three bits a, b and cin, and there are no gates in the text.');
        case 1: return bi('Синтезатор превратил строку в пять вентилей из библиотеки ячеек фабрики. У каждой ячейки известны площадь и задержка, потому что фабрика их уже измерила.', 'The synthesis tool has turned the line into five gates from the foundry’s cell library. Each cell has a known area and delay, because the foundry has already measured them.');
        case 2: return bi('Размещение ставит каждую ячейку на своё место в рядах кристалла. Связанные ячейки стараются ставить рядом, потому что длинный провод медленнее короткого.', 'Placement puts each cell at its spot in the rows of the die. Cells that are wired together are placed close, because a long wire is slower than a short one.');
        case 3: return fmt(bi('Трассировка прокладывает провода между ячейками по слоям металла. В этой модели провода занимают {w} шагов сетки.', 'Routing lays the wires between the cells on the metal layers. In this model the wires take {w} grid steps.'), { w: tm.wire });
        case 4: return tm.delay <= period
          ? fmt(bi('Проверка по времени сложила задержки вентилей и проводов на самом медленном пути {p}: получилось {d} единиц, а период такта {t}. Путь укладывается в такт, запас {s}.', 'The timing check has added up the delays of the gates and wires on the slowest path {p}: {d} units, and the clock period is {t}. The path fits into the clock period with {s} to spare.'), { p: tm.path.join(' → '), d: tm.delay, t: period, s: period - tm.delay })
          : fmt(bi('Проверка по времени сложила задержки на самом медленном пути {p}: получилось {d} единиц, а период такта {t}. Путь не успевает на {s}, и чип с таким тактом будет ошибаться. Включите «Переставить ячейки ближе» или увеличьте период.', 'The timing check has added up the delays on the slowest path {p}: {d} units, and the clock period is {t}. The path is late by {s}, and a chip with this clock would make mistakes. Turn on “Move the cells closer” or make the period longer.'), { p: tm.path.join(' → '), d: tm.delay, t: period, s: tm.delay - period });
        default: return bi('Когда все проверки пройдены, чертежи слоёв уходят на фабрику, и по ним делают фотошаблоны. Исправить ошибку после этого можно только новым набором шаблонов и новыми пластинами.', 'When every check has passed, the drawings of the layers go to the foundry, and photomasks are made from them. A mistake found after that can be fixed only with a new set of masks and new wafers.');
      }
    };
    if (st >= 0) return [{ id: `stage-${st}-${isClosed}-${period}`, caption: caption(st), focus: `stage-${st}`, state: { ...base, stage: st } }];
    return STAGES.map((_, k) => ({ id: `walk-${k}`, caption: caption(k), focus: `stage-${k}`, state: { ...base, stage: k } }));
  };

  const code = ['module fa (input a, b, cin,', '           output s, cout);', '  assign {cout, s} = a + b + cin;', 'endmodule'];
  const gates = (ox: number, oy: number, hot: string[]): Obj[] => FA_GATES.map((g) => ({ key: `gate-${g.id}-${ox}`, kind: 'm9-gate', x: ox + GATE_XY[g.id][0] * 0.9, y: oy + GATE_XY[g.id][1] * 0.9, w: 44, h: 30, label: g.id, props: { type: g.type, sel: hot.includes(g.id) }, card: 'gates' }));
  const cells = (ox: number, oy: number, place: Record<string, [number, number]>, hot: string[], wires: boolean, key: string): Obj[] => {
    const xy = (n: string): [number, number] => { const s = place[n] ?? PIN_AT[n]; return [ox + 20 + s[0] * 42, oy + 30 + s[1] * 60]; };
    const out: Obj[] = [];
    out.push({ key: `row0-${key}`, kind: 'm9-wire', props: { pts: [[ox + 10, oy + 56], [ox + 290, oy + 56]], dim: true, label: false }, card: 'rows' });
    out.push({ key: `row1-${key}`, kind: 'm9-wire', props: { pts: [[ox + 10, oy + 116], [ox + 290, oy + 116]], dim: true, label: false }, card: 'rows' });
    if (wires) {
      for (const g of FA_GATES) for (const i of g.ins) {
        const a = xy(i), b = xy(g.id);
        const hotW = hot.includes(g.id) && hot.includes(i);
        out.push({ key: `w-${i}-${g.id}-${key}`, kind: 'm9-wire', props: { pts: [[a[0] + 18, a[1] + 12], [a[0] + 18 + (b[0] - a[0]) / 2, a[1] + 12], [a[0] + 18 + (b[0] - a[0]) / 2, b[1] + 12], [b[0], b[1] + 12]], hot: hotW, label: false }, card: 'wires' });
      }
      for (const [o, g] of Object.entries(OUTS)) { const a = xy(g), b = xy(o); out.push({ key: `w-${g}-${o}-${key}`, kind: 'm9-wire', props: { pts: [[a[0] + 36, a[1] + 12], [b[0], a[1] + 12], [b[0], b[1] + 12]], hot: hot.includes(g) && hot.includes(o), label: false }, card: 'wires' }); }
    }
    for (const g of FA_GATES) { const [x, y] = xy(g.id); out.push({ key: `cell-${g.id}-${key}`, kind: 'm9-cell', x, y, w: 36, h: 24, label: g.id, props: { hot: hot.includes(g.id) }, card: 'cells' }); }
    return out;
  };

  return {
    id: FLOW_META.id,
    title: FLOW_META.title,
    summary: FLOW_META.summary,
    knobs: [
      { id: 'period', label: bi('Период такта, в единицах задержки', 'Clock period, in delay units'), kind: 'range', default: 14, min: 8, max: 20, step: 1 },
      { id: 'closed', label: bi('Переставить ячейки ближе', 'Move the cells closer'), kind: 'toggle', default: false },
      { id: 'stage', label: bi('Этап', 'Stage'), kind: 'choice', default: -1, hidden: true },
    ],
    actions: [
      { id: 'timing', label: bi('Открыть проверку времени', 'Open the timing check'), apply: (p) => ({ ...p, stage: 4 }), when: (p) => Number(p.stage ?? -1) !== 4 },
      { id: 'next', label: bi('Следующий этап', 'The next stage'), apply: (p) => ({ ...p, stage: (Math.max(-1, Number(p.stage ?? -1)) + 1) % STAGES.length }) },
    ],
    cards: {
      stage: card(bi('Этап маршрута', 'A stage of the flow'), bi('Один шаг пути от текста к кристаллу. Нажмите на этап, чтобы увидеть, что он получает и что выдаёт.', 'One step of the path from text to die. Tap a stage to see what it takes in and what it gives out.'), bi('Каждый этап выполняет своя программа; в открытом маршруте OpenROAD они идут от RTL до GDSII без участия человека.', 'Each stage is run by its own program; in the open OpenROAD flow they go from RTL to GDSII without a person.')),
      code: card(bi('Описание на Verilog', 'The description in Verilog'), bi('Строка assign говорит, что должно получиться, а не из чего это собрать.', 'The assign line says what must come out, not what to build it from.'), bi('Инженер.', 'The engineer.')),
      gates: card(bi('Вентили после синтеза', 'Gates after synthesis'), bi('Пять ячеек из библиотеки фабрики и провода между ними. Подсвечены вентили самого медленного пути.', 'Five cells from the foundry’s library and the wires between them. The gates of the slowest path are lit.'), bi('Синтезатор.', 'The synthesis tool.')),
      cells: card(bi('Ячейка на ряду', 'A cell on a row'), bi('Вентиль, поставленный на своё место в ряду кристалла. Подсвечены ячейки самого медленного пути, и их перестановка меняет задержку.', 'A gate put at its spot in a row of the die. The cells of the slowest path are lit: moving them changes the delay.'), bi('Программа размещения.', 'The placement program.')),
      rows: card(bi('Ряд ячеек', 'A row of cells'), bi('Ячейки стоят рядами одной высоты, вдоль которых идут шины питания.', 'Cells stand in rows of one height, along which the power rails run.'), bi('План кристалла.', 'The floorplan.')),
      wires: card(bi('Провод', 'A wire'), bi('Путь сигнала между ячейками. В модели каждый шаг сетки добавляет единицу задержки.', 'The path of a signal between cells. In the model each grid step adds one unit of delay.'), bi('Программа трассировки.', 'The routing program.')),
      bar: card(bi('Задержка пути и период такта', 'The path delay and the clock period'), bi('Полоса — сумма задержек вентилей и проводов самого медленного пути, черта — период такта. Полоса за чертой означает, что сигнал не успевает до следующего такта.', 'The bar is the sum of the gate and wire delays of the slowest path, and the line is the clock period. A bar past the line means the signal is late for the next clock edge.'), bi('Программа статического анализа времени.', 'The static timing analysis program.')),
      mask: card(bi('Фотошаблон', 'A photomask'), bi('Рисунок одного слоя кристалла, по которому фабрика засвечивает пластину. Слоёв десятки, и для каждого нужен свой шаблон.', 'The drawing of one layer of the die, through which the foundry exposes the wafer. There are dozens of layers, and each needs its own mask.'), bi('Фабрика по чертежам, которые ей передали.', 'The foundry, from the drawings it was given.')),
      side: card(bi('Вход и выход этапа', 'The input and output of a stage'), bi('Слева то, что этап получил от предыдущего, справа то, что он передаст следующему.', 'On the left is what the stage got from the previous one, on the right what it passes to the next.'), bi('Маршрут проектирования.', 'The design flow.')),
    },
    autoplay: true,
    firstTouch: 'act-timing',
    firstTouchLabel: bi('Откройте проверку времени', 'Open the timing check'),
    scrollOnPhone: true,
    size: () => ({ w: 680, h: 330 }),
    run,
    tap: (id, _p, api) => {
      const m = /^stage-(\d)$/.exec(id);
      if (!m || !api) return null;
      api.change({ kind: 'param', id: 'stage', value: Number(m[1]) });
      return true;
    },
    objects(f) {
      const s = f.state;
      const out: Obj[] = [];
      STAGES.forEach((b, k) => out.push({ key: `stage-${k}`, kind: 'm9-stage', x: 8 + k * 112, y: 8, w: 104, h: 40, label: t(b), state: k < s.stage ? 'done' : k === s.stage ? 'now' : 'next', props: { i: k }, card: 'stage' }));
      out.push({ key: 'in-label', kind: 'text', x: 10, y: 60, w: 300, label: t(bi('На входе этапа', 'Into the stage')), props: { size: 'small' }, card: 'side' });
      out.push({ key: 'out-label', kind: 'text', x: 350, y: 60, w: 300, label: t(bi('На выходе этапа', 'Out of the stage')), props: { size: 'small' }, card: 'side' });
      const L = 10, R = 350, Y = 84;
      const hot = s.stage >= 4 ? s.path : [];
      const place = s.closed ? PLACE_CLOSED : PLACE_FIRST;
      const codeObj = (x: number, key: string): Obj => ({ key, kind: 'm9-code', x, y: Y, w: 310, h: 90, props: { lines: code, hl: [2], lh: 15 }, card: 'code' });
      switch (s.stage) {
        case 0:
          out.push({ key: 'need', kind: 'text', x: L, y: Y + 10, w: 300, label: t(bi('Нужно сложить три бита и выдать сумму и перенос.', 'Three bits must be added, giving a sum and a carry.')), props: { size: 'small' }, card: 'side' });
          out.push(codeObj(R, 'code-out'));
          break;
        case 1:
          out.push(codeObj(L, 'code-in'));
          out.push(...gates(R, Y, hot));
          break;
        case 2:
          out.push(...gates(L, Y, hot));
          out.push(...cells(R, Y, place, hot, false, 'out'));
          break;
        case 3:
          out.push(...cells(L, Y, place, hot, false, 'in'));
          out.push(...cells(R, Y, place, hot, true, 'out'));
          break;
        case 4: {
          out.push(...cells(L, Y, place, hot, true, 'in'));
          const max = 24;
          out.push({ key: 'bar-delay', kind: 'm9-bar', x: R, y: Y + 20, w: 310, h: 20, label: t(fmt(bi('путь: {d} единиц', 'path: {d} units'), { d: s.delay })), props: { value: s.delay, max, limit: s.period }, card: 'bar' });
          out.push({ key: 'bar-clock', kind: 'm9-bar', x: R, y: Y + 60, w: 310, h: 20, label: t(fmt(bi('период такта: {t}', 'clock period: {t}'), { t: s.period })), props: { value: s.period, max, limit: null }, card: 'bar' });
          out.push({ key: 'verdict', kind: 'text', x: R, y: Y + 100, w: 310, label: t(s.delay <= s.period ? fmt(bi('Путь успевает, запас {x}.', 'The path fits, {x} to spare.'), { x: s.period - s.delay }) : fmt(bi('Путь опаздывает на {x}.', 'The path is late by {x}.'), { x: s.delay - s.period })), state: s.delay <= s.period ? 'ok' : undefined, props: { size: 'small' }, card: 'bar' });
          break;
        }
        default:
          out.push(...cells(L, Y, place, [], true, 'in'));
          for (let k = 0; k < 4; k++) out.push({ key: `mask-${k}`, kind: 'm9-mask', x: R + 20 + k * 22, y: Y + 10 + k * 14, w: 60, h: 60, props: { k }, label: k === 3 ? t(bi('слои кристалла', 'layers of the die')) : '', card: 'mask' });
          out.push({ key: 'fab', kind: 'text', x: R + 160, y: Y + 40, w: 150, label: t(bi('→ фабрика', '→ foundry')), props: { size: 'small' }, card: 'mask' });
      }
      return out;
    },
    delta(prev, next, c) {
      const a = prev[prev.length - 1]?.state, b = next[next.length - 1].state;
      if (c.kind === 'param' && c.id === 'closed') return fmt(bi('Ячейки {w}: провода занимают {n} шагов вместо {o}, и самый медленный путь стал {d} единиц.', 'The cells {w}: the wires take {n} steps instead of {o}, and the slowest path is now {d} units.'), { w: b.closed ? t(bi('переставлены ближе друг к другу', 'are moved closer together')) : t(bi('вернулись на прежние места', 'are back in their first places')), n: b.wire, o: a?.wire ?? b.wire, d: b.delay });
      if (c.kind === 'param' && c.id === 'period') return fmt(bi('Период такта стал {t}. Самый медленный путь по-прежнему {d} единиц.', 'The clock period is now {t}. The slowest path is still {d} units.'), { t: b.period, d: b.delay });
      return null;
    },
    doneFor(frames) {
      const s = frames[frames.length - 1].state;
      if (s.stage !== 4) return null;
      return s.delay <= s.period
        ? { ok: true, text: bi('Путь укладывается в такт, и маршрут может идти дальше, к передаче в производство.', 'The path fits into the clock period, and the flow can go on to tape-out.') }
        : { ok: false, text: bi('Путь не укладывается в такт. Переставьте ячейки ближе или сделайте период длиннее.', 'The path does not fit into the clock period. Move the cells closer or make the period longer.') };
    },
    done: bi('Откройте проверку времени и при периоде 14 добейтесь, чтобы путь успевал, не меняя период. Потом найдите самый короткий период, при котором переставленные ячейки ещё успевают.', 'Open the timing check and, with the period at 14, make the path fit without changing the period. Then find the shortest period at which the moved cells still fit.'),
  };
})();
