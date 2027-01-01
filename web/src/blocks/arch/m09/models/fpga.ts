// arch.m09.fpga — «Кристалл ПЛИС» (lesson arch.fpga-lut). A grid of logic
// blocks, each with a four-input lookup table, switch boxes at the corners
// between blocks and pads on the edges. The model opens by placing an adder
// on the die: the engine's `mapToLuts` lays the gates out on tables and
// computes the sixteen rows of each, `place` puts the tables on the grid,
// and every wire runs through the switch boxes it passes. With «мои ручные
// правки» the learner taps a table and then another block, the engine's
// `moveLut` moves it there and routes again, and the model says how much
// longer the wires became.

import { bi, fmt, pluralRu, type Bi } from '../../../../core/i18n';
import type { Mapping, Placement, Site } from '../../../../engine/logic/fpga';
import type { Obj } from '../../../../engine/scene';
import '../../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene } from '../../../deep/explainers/kit';
import { ADD2C, ADD4C, FA, fmtBi, type M09Engine } from '../engine';
import '../kinds';

export const FPGA_META = {
  id: 'arch.m09.fpga',
  title: bi('Кристалл ПЛИС', 'The FPGA die'),
  summary: bi(
    'Сетка логических блоков, в каждом таблица соответствия на четыре входа: шестнадцать клеток — её строки, закрашенная клетка с 1 — строка, где записана единица. Между блоками стоят переключатели, а по краям кристалла — выводы входов слева и выходов справа. Подсвеченный переключатель пропускает провод.',
    'A grid of logic blocks, each with a four-input lookup table: the sixteen cells are its rows, and a filled cell with 1 is a row that holds a one. Switch boxes stand between the blocks, and the die has input pads on the left edge and output pads on the right. A lit switch box passes a wire.',
  ),
};

const CIRCUITS = { fa: FA, add2: ADD2C, add4: ADD4C };
/** «18 переключателей», «1 переключатель»: a count of switch boxes with its word. */
const SW = (n: number): Bi => bi(`${n} ${pluralRu(n, ['переключатель', 'переключателя', 'переключателей'])}`, `${n} switch box${n === 1 ? '' : 'es'}`);
/** «3 таблицы», «1 таблицу»: a count of tables in the accusative. */
const TB = (n: number): Bi => bi(`${n} ${pluralRu(n, ['таблицу', 'таблицы', 'таблиц'])}`, `${n} table${n === 1 ? '' : 's'}`);
type CircuitId = keyof typeof CIRCUITS;
const GATES_IN: Record<CircuitId, number> = { fa: 5, add2: 10, add4: 20 };
const NAME: Record<CircuitId, Bi> = {
  fa: bi('полный сумматор', 'a full adder'),
  add2: bi('двухбитный сумматор из двух полных', 'a two-bit adder of two full adders'),
  add4: bi('четырёхбитный сумматор из четырёх полных', 'a four-bit adder of four full adders'),
};

/** One die for every circuit of the model: five columns and three rows of blocks. */
const DIE = { cols: 5, rows: 3 };
const X0 = 74, Y0 = 34, PX = 116, PY = 92, BW = 92, BH = 70;
const corner = (c: Site): [number, number] => [X0 + c.col * PX - (PX - BW) / 2, Y0 + c.row * PY - (PY - BH) / 2];

export interface FState {
  circuit: CircuitId;
  mapping: Mapping;
  placement: Placement;
  /** The length of the automatic placement, to compare after a manual move. */
  autoLength: number;
  show: 'grid' | 'luts' | 'wires';
  pick: string;
  manual: boolean;
}

const parseMoves = (v: unknown): [string, Site][] => (typeof v === 'string' && v ? v.split('|').map((x) => { const [id, rc] = x.split('@'); const [c, r] = rc.split(',').map(Number); return [id, { col: c, row: r }]; }) : []);

export function fpgaScene(eng: M09Engine): Scene<FState> {
  const cache = new Map<CircuitId, { mapping: Mapping; placement: Placement }>();
  const auto = (id: CircuitId) => {
    let x = cache.get(id);
    if (!x) { const mapping = eng.mapToLuts(CIRCUITS[id]); x = { mapping, placement: eng.place(mapping, DIE) }; cache.set(id, x); }
    return x;
  };
  const card = (title: Bi, what: Bi, who: Bi): Card => ({ title, what, who });

  const run = (p: Params): Frame<FState>[] => {
    const id = (String(p.circuit ?? 'fa') in CIRCUITS ? String(p.circuit ?? 'fa') : 'fa') as CircuitId;
    const { mapping, placement: autoP } = auto(id);
    let placement = autoP;
    for (const [lut, to] of parseMoves(p.moves)) placement = eng.moveLut(placement, mapping, lut, to);
    const manual = !!p.manual;
    const base: FState = { circuit: id, mapping, placement, autoLength: autoP.length, show: 'wires', pick: String(p.pick ?? ''), manual };
    const n = mapping.luts.length;
    const first = mapping.luts[0];
    const ones = first ? first.table.map((v, a) => (v ? a : -1)).filter((a) => a >= 0) : [];
    if (manual) {
      const moved = parseMoves(p.moves).length > 0;
      if (base.pick) return [{ id: `pick-${base.pick}`, caption: fmt(bi('Таблица {l} выбрана. Нажмите на блок, куда её перенести: свободный блок примет её, а занятый обменяется с ней местами.', 'Table {l} is picked. Tap the block to move it to: a free block takes it, and an occupied one swaps places with it.'), { l: base.pick }), focus: `lut-${base.pick}`, state: base }];
      if (moved) {
        const d = placement.length - autoP.length;
        return [{
          id: `moved-${p.moves}`,
          caption: d > 0
            ? fmtBi(bi('После ваших перестановок провода проходят {l}, а при размещении движка проходили {a}, то есть на {d} больше. Самый длинный путь от входа к выходу теперь идёт через {s}, и сигнал по нему приходит позже.', 'After your moves the wires pass {l}, and with the engine’s placement they passed {a}, that is, {d} more. The longest path from an input to an output now goes through {s}, and the signal arrives along it later.'), { l: SW(placement.length), a: SW(autoP.length), d, s: SW(placement.critical.switches) })
            : fmtBi(bi('Провода проходят {l}, столько же, сколько при размещении движка. Отнесите таблицу подальше от тех, с кем она связана, и путь станет длиннее.', 'The wires pass {l}, as many as with the engine’s placement. Carry a table farther from the ones it is wired to, and the path grows longer.'), { l: SW(placement.length) }),
          focus: 'die', state: base,
        }];
      }
      return [{ id: 'manual', caption: bi('Ручные правки включены. Нажмите на занятую таблицу, а потом на другой блок, и движок проложит провода заново.', 'Manual edits are on. Tap an occupied table, then another block, and the engine routes the wires again.'), focus: 'die', state: base }];
    }
    return [
      { id: 'grid', caption: fmtBi(bi('Кристалл пока пуст, потому что блоки ещё ничего не хранят, а переключатели разомкнуты. На него встанет {c} из {g} вентилей, и движок сейчас разложит эту схему по таблицам на четыре входа.', 'The die is empty for now, because the blocks hold nothing yet and the switch boxes are open. It is about to take {c} of {g} gates, and the engine will now lay that circuit out on four-input tables.'), { c: NAME[id], g: GATES_IN[id] }), focus: 'die', state: { ...base, show: 'grid' } },
      { id: 'luts', caption: first ? fmtBi(bi('Схема уместилась в {n}. Таблица {l} выдаёт {s} по входам {i}, и в её строках {o} записана единица, а в остальных ноль. Номер строки складывается из значений входов, поэтому таблица выдаёт тот же ответ, что и вентили.', 'The circuit fits into {n}. Table {l} puts out {s} from inputs {i}, and its rows {o} hold a one, while the others hold a zero. The number of a row is made of the values of the inputs, so the table gives the same answer as the gates.'), { n: TB(n), l: first.id, s: first.signal, i: first.inputs.join(', '), o: ones.join(', ') }) : bi('Таблиц не понадобилось.', 'No tables were needed.'), focus: first ? `lut-${first.id}` : 'die', state: { ...base, show: 'luts' } },
      { id: 'wires', caption: fmtBi(bi('Движок соединил таблицы проводами через переключатели, и всего провода проходят {l}. Самый длинный путь от входа к выходу идёт через {t} и {s}.', 'The engine has joined the tables with wires through the switch boxes, and altogether the wires pass {l}. The longest path from an input to an output goes through {t} and {s}.'), { l: SW(placement.length), t: TB(placement.critical.luts), s: SW(placement.critical.switches) }), focus: 'die', state: base },
    ];
  };

  return {
    id: FPGA_META.id,
    title: FPGA_META.title,
    summary: FPGA_META.summary,
    knobs: [
      { id: 'circuit', label: bi('Схема', 'Circuit'), kind: 'choice', default: 'fa', options: [{ id: 'fa', label: bi('полный сумматор', 'full adder') }, { id: 'add2', label: bi('двухбитный сумматор', 'two-bit adder') }, { id: 'add4', label: bi('четырёхбитный сумматор', 'four-bit adder') }] },
      { id: 'manual', label: bi('Мои ручные правки', 'My manual edits'), kind: 'toggle', default: false },
      { id: 'moves', label: bi('Перестановки', 'Moves'), kind: 'choice', default: '', hidden: true },
      { id: 'pick', label: bi('Выбранная таблица', 'Picked table'), kind: 'choice', default: '', hidden: true },
    ],
    actions: [
      { id: 'reset', label: bi('Вернуть размещение движка', 'Restore the engine’s placement'), apply: (p) => ({ ...p, moves: '', pick: '' }), when: (p) => !!p.moves },
    ],
    cards: {
      die: card(bi('Кристалл ПЛИС', 'The FPGA die'), bi('Сетка одинаковых логических блоков. Какую схему выполняет кристалл, решает только то, что записано в таблицы и в переключатели, поэтому ту же микросхему можно перезаписать другой схемой.', 'A grid of identical logic blocks. Which circuit the die runs depends only on what is written into the tables and the switch boxes, so the same chip can be rewritten with another circuit.'), bi('Производитель делает кристалл, а его содержимое пишет программа размещения и трассировки.', 'The vendor makes the die, and a place-and-route program writes its contents.')),
      lut: card(bi('Таблица соответствия', 'A lookup table'), bi('Шестнадцать однобитных ячеек памяти. Четыре входа i0–i3 составляют номер строки, а выход выдаёт то, что записано в этой строке. Вход, который функции не нужен, на ответ не влияет: строки с ним и без него одинаковы.', 'Sixteen one-bit memory cells. The four inputs i0–i3 make up the number of a row, and the output puts out what is written in that row. An input the function does not need does not affect the answer: the rows with and without it are the same.'), bi('В паспорте Lattice iCE40 такая таблица названа LUT4 и работает как ПЗУ на 16 слов по одному биту.', 'The Lattice iCE40 data sheet calls such a table LUT4; it works as a ROM of 16 one-bit words.')),
      free: card(bi('Свободный блок', 'A free block'), bi('Блок, в таблицу которого ничего не записано. В режиме ручных правок на него можно перенести таблицу.', 'A block whose table holds nothing. In the manual edit mode a table can be moved onto it.'), bi('Кристалл.', 'The die.')),
      sw: card(bi('Переключатель', 'A switch box'), bi('Узел, в котором сходятся провода между блоками. Подсвеченный переключатель замкнут и пропускает сигнал дальше. Каждый пройденный переключатель добавляет сигналу задержку, поэтому длинный путь медленнее.', 'A node where the wires between blocks meet. A lit switch box is closed and passes the signal on. Each switch box passed adds delay to the signal, so a long path is slower.'), bi('Его состояние записывает программа трассировки.', 'The routing program writes its state.')),
      wire: card(bi('Провод', 'A wire'), bi('Путь сигнала от выхода одной таблицы или от вывода кристалла ко входу другой таблицы. Он идёт вдоль ряда переключателей, потом вдоль столбца.', 'The path of a signal from the output of one table or from a pad of the die to the input of another table. It runs along a row of switch boxes, then along a column.'), bi('Трассировка.', 'Routing.')),
      pad: card(bi('Вывод кристалла', 'A pad'), bi('Контакт на краю кристалла. Слева стоят входы сумматора, а справа его выходы.', 'A contact on the edge of the die: the adder’s inputs on the left, its outputs on the right.'), bi('Кристалл.', 'The die.')),
    },
    autoplay: true,
    firstTouch: 'knob-manual',
    firstTouchLabel: bi('Включите ручные правки', 'Turn on manual edits'),
    scrollOnPhone: true,
    size: () => ({ w: 720, h: 330 }),
    run,
    tap: (id, p, api) => {
      if (!api || !p.manual) return null;
      const lut = /^lut-(L\d+)$/.exec(id);
      const site = /^site-(\d+)-(\d+)$/.exec(id);
      const pick = String(p.pick ?? '');
      if (lut && !pick) { api.change({ kind: 'param', id: 'pick', value: lut[1] }); return true; }
      if (!pick) return null;
      const { placement } = auto((String(p.circuit ?? 'fa')) as CircuitId);
      let to: Site | undefined;
      if (site) to = { col: Number(site[1]), row: Number(site[2]) };
      else if (lut) {
        let cur = placement;
        for (const [l, s] of parseMoves(p.moves)) cur = eng.moveLut(cur, auto(String(p.circuit ?? 'fa') as CircuitId).mapping, l, s);
        to = cur.at[lut[1]];
      }
      if (!to) return null;
      const moves = [...parseMoves(p.moves), [pick, to] as [string, Site]].map(([l, s]) => `${l}@${s.col},${s.row}`).join('|');
      api.change({ kind: 'param', id: 'moves', value: moves }, { pick: '' });
      return true;
    },
    objects(f) {
      const s = f.state;
      const { cols, rows } = s.placement;
      const out: Obj[] = [];
      const byAt = new Map(Object.entries(s.placement.at).map(([id, a]) => [`${a.col},${a.row}`, id]));
      const lit = new Set(s.show === 'wires' ? s.placement.routes.flatMap((r) => r.switches.map((c) => `${c.col},${c.row}`)) : []);
      for (let i = 0; i <= cols; i++) for (let j = 0; j <= rows; j++) {
        const [x, y] = corner({ col: i, row: j });
        out.push({ key: `sw-${i}-${j}`, kind: 'm9-switch', x: x - 6, y: y - 6, w: 12, h: 12, state: lit.has(`${i},${j}`) ? 'on' : 'off', card: 'sw' });
      }
      if (s.show === 'wires') {
        const site = (id: string): Site => s.placement.at[id] ?? s.placement.pads[id];
        s.placement.routes.forEach((r, k) => {
          const a = site(r.from), b = site(r.to);
          const right = b.col >= a.col;
          const edge = (q: Site, side: 'left' | 'right'): [number, number] => q.col < 0 ? [52, Y0 + q.row * PY + BH / 2] : q.col >= cols ? [X0 + cols * PX - 4, Y0 + q.row * PY + BH / 2] : [X0 + q.col * PX + (side === 'right' ? BW : 0), Y0 + q.row * PY + BH / 2];
          const pts: [number, number][] = [edge(a, right ? 'right' : 'left'), ...r.switches.map(corner), edge(b, b.col > a.col ? 'left' : 'right')];
          out.push({ key: `w-${k}-${r.from}-${r.to}`, kind: 'm9-wire', props: { pts, hot: !!s.pick && (r.from === s.pick || r.to === s.pick), label: false }, card: 'wire' });
        });
      }
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
        const id = byAt.get(`${c},${r}`);
        const x = X0 + c * PX, y = Y0 + r * PY;
        if (id && s.show !== 'grid') {
          const l = s.mapping.luts.find((q) => q.id === id)!;
          const table = Array.from({ length: 16 }, (_, a) => l.table[a % l.table.length]);
          const short = (sig: string) => s.mapping.luts.find((q) => q.signal === sig)?.id ?? sig;
          const ext = s.mapping.outputs.some((o) => o.name === l.signal);
          out.push({ key: `lut-${id}`, kind: 'm9-clb', x, y, w: BW, h: BH, props: { id, signal: ext ? l.signal : '', inputs: l.inputs.map(short), table, sel: s.pick === id, note: l.inputs.length < 4 ? t4(l.inputs.length) : '' }, card: 'lut' });
        } else out.push({ key: `site-${c}-${r}`, kind: 'm9-clb', x, y, w: BW, h: BH, props: { table: null, free: '', target: s.manual && !!s.pick }, card: 'free' });
      }
      for (const [name, pad] of Object.entries(s.placement.pads)) {
        const isIn = name.startsWith('in:');
        const y = Y0 + pad.row * PY + BH / 2 - 9;
        out.push({ key: `pad-${name}`, kind: 'm9-pad', x: isIn ? 8 : X0 + cols * PX - 4, y, w: 44, h: 18, label: name.slice(isIn ? 3 : 4), card: 'pad' });
      }
      return out;
    },
    delta(prev, next, c) {
      const a = prev[prev.length - 1]?.state, b = next[next.length - 1].state;
      if (c.kind === 'param' && c.id === 'circuit') return fmtBi(bi('На кристалл поставлена другая схема, {c}, и она заняла {n}.', 'Another circuit is on the die, {c}, and it took {n}.'), { c: NAME[b.circuit], n: TB(b.mapping.luts.length) });
      if (c.kind === 'param' && c.id === 'moves' && a) return fmtBi(bi('Таблица перенесена. Раньше провода проходили {p}, а теперь проходят {n}.', 'The table is moved. The wires passed {p} before, and now they pass {n}.'), { p: SW(a.placement.length), n: SW(b.placement.length) });
      if (c.kind === 'action' && c.id === 'reset') return bi('Восстановлено размещение, которое выбрал движок.', 'The placement the engine chose is restored.');
      return null;
    },
    done: bi('Включите ручные правки и отнесите таблицу в дальний угол кристалла, а потом сравните длину проводов с размещением движка. Переключите схему на четырёхбитный сумматор и посмотрите, сколько таблиц он займёт.', 'Turn on manual edits and carry a table into a far corner of the die, then compare the wire length with the engine’s placement. Switch the circuit to the four-bit adder and see how many tables it takes.'),
  };
}

/** The note under a table that uses fewer than four inputs. */
const t4 = (k: number) => (k === 3 ? 'i3: —' : `i${k}–i3: —`);
