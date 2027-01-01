// arch.m06.kmap — the interactive Karnaugh map (lesson arch.karnaugh). The
// sixteen rows of the truth table of one display segment are laid out as a
// 4 × 4 grid in Gray code order (00, 01, 11, 10), so neighbouring cells,
// including those across an edge, differ in one input bit. The codes 10–15
// never come from a decimal counter and are marked ×: a group may take them
// or leave them. The learner selects cells and circles them; a group is
// accepted when it is a rectangle of 1, 2, 4 or 8 cells (with wrap-around)
// that holds no 0, and it becomes one product of the formula: the inputs
// that stay constant over the group. When every 1 is covered the formula is
// complete. This is the course's own model; the circuit of the formula is
// then built and checked in the editor.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import type { Obj } from '../../../../engine/scene';
import '../../../deep/explainers/explainers.css';
import type { Card, Frame, Params, Scene } from '../../../deep/explainers/kit';
import { lit } from '../logic-specs';
import '../kinds';

/** Gray code order of two bits: the rows are b3 b2, the columns b1 b0. */
export const GRAY = [0, 1, 3, 2];
export const NAMES = ['b3', 'b2', 'b1', 'b0'];

/** The value of a cell: 1, 0, or 2 for a code that never comes (10–15). */
export const cellValue = (seg: string, n: number): number => (n > 9 ? 2 : lit(n, seg));
/** The code in row i, column j of the map. */
export const codeAt = (i: number, j: number): number => GRAY[i] * 4 + GRAY[j];

/** Every rectangle of the map with 1, 2, 4 or 8 cells, with wrap-around, as sorted code lists. */
export const RECTS: number[][] = (() => {
  const seen = new Map<string, number[]>();
  for (const h of [1, 2, 4]) for (const w of [1, 2, 4]) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    if (h * w === 16) continue;
    const cells: number[] = [];
    for (let di = 0; di < h; di++) for (let dj = 0; dj < w; dj++) cells.push(codeAt((i + di) % 4, (j + dj) % 4));
    cells.sort((a, b) => a - b);
    seen.set(cells.join('.'), cells);
  }
  return [...seen.values()];
})();

/** The product of a group: the inputs that keep one value over every cell («¬b0·b1»). */
export function term(cells: number[]): string {
  const lits: string[] = [];
  NAMES.forEach((n, k) => {
    const bit = (c: number) => (c >> (3 - k)) & 1;
    const v = bit(cells[0]);
    if (cells.every((c) => bit(c) === v)) lits.push(v ? n : `¬${n}`);
  });
  return lits.length ? lits.join('·') : '1';
}

/** Why a selection cannot be a group, or null when it can. */
export function groupProblem(seg: string, cells: number[]): Bi | null {
  if (!cells.length) return bi('Ничего не выделено.', 'Nothing is selected.');
  if (cells.some((c) => cellValue(seg, c) === 0)) return bi('В выделении есть клетка с нулём, а группа может накрывать только единицы и клетки ×.', 'The selection has a cell with 0, and a group may cover only ones and × cells.');
  const key = [...cells].sort((a, b) => a - b).join('.');
  if (![1, 2, 4, 8].includes(cells.length)) return fmt(bi('Выделено клеток: {n}. В группе должно быть 1, 2, 4 или 8 клеток.', 'Cells selected: {n}. A group must have 1, 2, 4 or 8 cells.'), { n: cells.length });
  if (!RECTS.some((r) => r.join('.') === key)) return bi('Эти клетки не образуют прямоугольник. Помните, что края карты соседние: левый столбец граничит с правым, а верхняя строка с нижней.', 'These cells do not form a rectangle. Remember that the edges of the map are neighbours: the left column touches the right one, and the top row the bottom one.');
  if (cells.every((c) => cellValue(seg, c) === 2)) return bi('Группа из одних клеток × не накрывает ни одной единицы и ничего не добавляет в формулу.', 'A group of × cells only covers no one and adds nothing to the formula.');
  return null;
}

/** The largest group that covers the most uncovered ones, for the hint. */
export function bestGroup(seg: string, covered: Set<number>): number[] | null {
  const ones = Array.from({ length: 16 }, (_, c) => c).filter((c) => cellValue(seg, c) === 1 && !covered.has(c));
  if (!ones.length) return null;
  let best: number[] | null = null;
  let score = -1;
  for (const r of RECTS) {
    if (r.some((c) => cellValue(seg, c) === 0)) continue;
    const gain = r.filter((c) => ones.includes(c)).length;
    if (!gain) continue;
    const s = r.length * 100 + gain;
    if (s > score) { score = s; best = r; }
  }
  return best;
}

/** «1 клетка», «4 клетки», «8 клеток» and "1 cell", "4 cells". */
export const cellsWord = (n: number): Bi => bi(`${n}\u00a0${n === 1 ? 'клетка' : n < 5 ? 'клетки' : 'клеток'}`, `${n}\u00a0${n === 1 ? 'cell' : 'cells'}`);

/** `fmt` with the placeholder {n} filled per language from a Bi. */
const fmtN = (b: Bi, vars: Record<string, string | number>, n: Bi): Bi => ({ ru: fmt(b, { ...vars, n: n.ru }).ru, en: fmt(b, { ...vars, n: n.en }).en });

const parseSet = (v: unknown): number[] => (typeof v === 'string' && v ? v.split('.').map(Number) : []);
const parseGroups = (v: unknown): number[][] => (typeof v === 'string' && v ? v.split('|').map((g) => g.split('.').map(Number)) : []);

export interface MState {
  seg: string;
  groups: number[][];
  sel: number[];
  hint: number[];
  /** What the cells show: 'values' once the table is copied in. */
  filled: boolean;
  problem: Bi | null;
  complete: boolean;
}

export const kmapScene: Scene<MState> = (() => {
  const run = (p: Params): Frame<MState>[] => {
    const seg = String(p.seg ?? 'e');
    const groups = parseGroups(p.groups);
    const sel = parseSet(p.sel);
    const covered = new Set(groups.flat());
    const hint = bestGroup(seg, covered) ?? [];
    const complete = !hint.length;
    const problem = p.err ? groupProblem(seg, sel) : null;
    const base: MState = { seg, groups, sel, hint, filled: true, problem, complete };
    const formula = groups.length ? `${seg} = ${groups.map(term).join(' + ')}` : '';
    if (!groups.length && !sel.length && !p.err) {
      return [
        { id: 'empty', caption: fmt(bi('Это карта Карно сегмента {s}. Каждая клетка — одна строка таблицы истинности: строка карты задаёт биты b3 b2, столбец задаёт биты b1 b0.', 'This is the Karnaugh map of segment {s}. Each cell is one row of the truth table: the row of the map gives bits b3 b2, the column gives bits b1 b0.'), { s: seg }), focus: 'map', state: { ...base, filled: false, hint: [] } },
        { id: 'fill', caption: fmt(bi('В клетки переписаны значения сегмента {s} из таблицы. Коды 10–15 десятичный счётчик не выдаёт никогда, поэтому там стоит ×: группа может взять такую клетку, а может и обойти.', 'The values of segment {s} have been copied from the table into the cells. A decimal counter never produces the codes 10–15, so they hold ×: a group may take such a cell or leave it.'), { s: seg }), focus: 'map', state: { ...base, hint: [] } },
        { id: 'order', caption: bi('Столбцы идут в порядке 00, 01, 11, 10, а не по возрастанию. Поэтому соседние клетки отличаются одним битом, и даже левый край карты соседствует с правым.', 'The columns go in the order 00, 01, 11, 10, not in ascending order. So neighbouring cells differ in one bit, and even the left edge of the map is a neighbour of the right one.'), focus: 'cols', state: { ...base, hint: [] } },
        { id: 'hint', caption: fmtN(bi('Пунктиром показана самая большая группа из единиц и клеток ×: {n}. Внутри неё не меняются только входы {t}, поэтому вся группа даёт одно произведение {t}.', 'The dashed outline shows the largest group of ones and × cells: {n}. Only the inputs {t} stay the same inside it, so the whole group gives one product {t}.'), { n: 0, t: term(hint) }, cellsWord(hint.length)), focus: 'map', state: base },
      ];
    }
    if (problem) return [{ id: 'bad', caption: problem, focus: 'map', state: base, stop: { tool: sel.map((c) => c.toString(2).padStart(4, '0')).join(' '), note: problem } }];
    if (complete) return [{ id: 'done', caption: fmt(bi('Все единицы накрыты, и формула готова: {f}. Каждая группа дала одно произведение, а их сумма включает сегмент на всех нужных цифрах и ни на одной лишней.', 'Every 1 is covered, and the formula is ready: {f}. Each group has given one product, and their sum lights the segment on every digit that needs it and on no other.'), { f: formula }), focus: 'formula', state: base }];
    if (sel.length) return [{ id: 'sel', caption: fmt(bi('Выделено клеток: {n}. Когда выделение станет прямоугольником из 1, 2, 4 или 8 клеток без нулей, нажмите «Обвести выделенные клетки».', 'Cells selected: {n}. When the selection is a rectangle of 1, 2, 4 or 8 cells with no zeros, press “Circle the selected cells”.'), { n: sel.length }), focus: 'map', state: base }];
    return [{ id: `groups-${groups.length}`, caption: fmt(bi('Группа обведена и дала произведение {t}. Пока в формуле {f}, но ещё не все единицы накрыты: пунктир подсказывает следующую группу.', 'The group is circled and has given the product {t}. The formula is now {f}, but not every 1 is covered yet: the dashed outline suggests the next group.'), { t: term(groups[groups.length - 1]), f: formula }), focus: 'formula', state: base }];
  };

  const card = (title: Bi, what: Bi, who: Bi): Card => ({ title, what, who });
  return {
    id: 'arch.m06.kmap',
    title: bi('Карта Карно: один сегмент индикатора', 'A Karnaugh map: one segment of a display'),
    summary: bi(
      'Карта из 16 клеток, по одной на каждую строку таблицы истинности сегмента. Слева подписаны биты b3 b2 строк, сверху биты b1 b0 столбцов, справа формула из обведённых групп и цифра с выделенным сегментом.',
      'A map of 16 cells, one for each row of the segment’s truth table. Bits b3 b2 of the rows are on the left, bits b1 b0 of the columns at the top, and on the right are the formula from the circled groups and a digit with the segment highlighted.',
    ),
    knobs: [
      { id: 'seg', label: bi('Сегмент', 'Segment'), kind: 'choice', default: 'e', options: [{ id: 'e', label: bi('e, нижний левый', 'e, lower left') }, { id: 'g', label: bi('g, средний', 'g, middle') }] },
      { id: 'groups', label: bi('Группы', 'Groups'), kind: 'choice', default: '', hidden: true },
      { id: 'sel', label: bi('Выделение', 'Selection'), kind: 'choice', default: '', hidden: true },
      { id: 'err', label: bi('Ошибка', 'Error'), kind: 'toggle', default: false, hidden: true },
    ],
    actions: [
      { id: 'hint', label: bi('Обвести подсказанную группу', 'Circle the suggested group'), apply: (p) => { const g = parseGroups(p.groups); const h = bestGroup(String(p.seg ?? 'e'), new Set(g.flat())); return h ? { ...p, groups: [...g, h].map((x) => x.join('.')).join('|'), sel: '', err: false } : p; }, when: (p) => !!bestGroup(String(p.seg ?? 'e'), new Set(parseGroups(p.groups).flat())) },
      { id: 'circle', label: bi('Обвести выделенные клетки', 'Circle the selected cells'), apply: (p) => { const sel = parseSet(p.sel).sort((a, b) => a - b); if (groupProblem(String(p.seg ?? 'e'), sel)) return { ...p, err: true }; return { ...p, groups: [...parseGroups(p.groups), sel].map((x) => x.join('.')).join('|'), sel: '', err: false }; }, when: (p) => parseSet(p.sel).length > 0 },
      { id: 'clear', label: bi('Начать заново', 'Start again'), apply: (p) => ({ ...p, groups: '', sel: '', err: false }), when: (p) => !!p.groups || !!p.sel },
    ],
    cards: {
      map: card(bi('Карта Карно', 'The Karnaugh map'), bi('Та же таблица истинности, разложенная квадратом. Нажмите на клетку, чтобы выделить её или снять выделение; соседние клетки различаются одним входом, поэтому пару соседних единиц описывает произведение на один вход короче.', 'The same truth table laid out as a square. Tap a cell to select it or clear it; neighbouring cells differ in one input, so a pair of neighbouring ones is described by a product one input shorter.'), bi('Морис Карно, Bell Labs, 1953.', 'Maurice Karnaugh, Bell Labs, 1953.')),
      cell: card(bi('Клетка', 'A cell'), bi('Одна строка таблицы: код цифры в строке и столбце и значение сегмента для неё. Знак × стоит на кодах 10–15, которых не бывает. Нажмите, чтобы выделить.', 'One row of the table: the digit’s code by row and column and the segment’s value for it. The × sign marks the codes 10–15, which never come. Tap to select.'), bi('Таблица истинности сегмента.', 'The segment’s truth table.')),
      rows: card(bi('Биты строк b3 b2', 'Row bits b3 b2'), bi('Старшие два бита кода цифры, в порядке 00, 01, 11, 10.', 'The top two bits of the digit’s code, in the order 00, 01, 11, 10.'), bi('Код Грея.', 'Gray code.')),
      cols: card(bi('Биты столбцов b1 b0', 'Column bits b1 b0'), bi('Младшие два бита кода, в порядке 00, 01, 11, 10: между соседними столбцами меняется один бит, и между крайними тоже.', 'The bottom two bits of the code, in the order 00, 01, 11, 10: one bit changes between neighbouring columns, and between the outermost ones too.'), bi('Код Грея.', 'Gray code.')),
      loop: card(bi('Группа', 'A group'), bi('Прямоугольник из 1, 2, 4 или 8 клеток без нулей. Чем больше группа, тем меньше входов в её произведении.', 'A rectangle of 1, 2, 4 or 8 cells with no zeros. The larger the group, the fewer inputs its product has.'), bi('Вы или подсказка.', 'You or the hint.')),
      formula: card(bi('Формула', 'The formula'), bi('Сумма произведений: каждая группа даёт одно произведение, а сумма включает сегмент, если код попал хотя бы в одну группу.', 'A sum of products: each group gives one product, and the sum lights the segment if the code falls into at least one group.'), bi('Собирается в редакторе ниже.', 'It is built in the editor below.')),
      digit: card(bi('Индикатор', 'The display'), bi('Семь сегментов a–g. Выделен сегмент, для которого строится карта.', 'Seven segments a–g. The segment the map is built for is highlighted.'), bi('Десятичный индикатор.', 'A decimal display.')),
    },
    autoplay: true,
    firstTouch: 'act-hint',
    firstTouchLabel: bi('Обведите подсказанную группу', 'Circle the suggested group'),
    scrollOnPhone: true,
    size: () => ({ w: 560, h: 300 }),
    run,
    tap: (id, p, api) => {
      const m = /^cell-(\d+)$/.exec(id);
      if (!m || !api) return null;
      const c = Number(m[1]);
      // A zero may be selected too: the check then says why it cannot join a group.
      const sel = parseSet(p.sel);
      const next = sel.includes(c) ? sel.filter((x) => x !== c) : [...sel, c];
      api.change({ kind: 'param', id: 'sel', value: next.join('.') }, { err: false });
      return true;
    },
    objects(f) {
      const s = f.state;
      const X = 70, Y = 50, W = 52, H = 40;
      const out: Obj[] = [];
      out.push({ key: 'h-rows', kind: 'text', x: 8, y: Y - 26, w: 60, label: 'b3 b2', props: { size: 'small' }, card: 'rows' });
      out.push({ key: 'h-cols', kind: 'text', x: X, y: Y - 40, w: 200, label: 'b1 b0', props: { size: 'small' }, card: 'cols' });
      GRAY.forEach((g, i) => {
        out.push({ key: `r-${i}`, kind: 'text', x: 24, y: Y + i * H + 12, w: 40, label: g.toString(2).padStart(2, '0'), props: { size: 'small' }, card: 'rows' });
        out.push({ key: `c-${i}`, kind: 'text', x: X + i * W + 16, y: Y - 20, w: 40, label: g.toString(2).padStart(2, '0'), props: { size: 'small' }, card: 'cols' });
      });
      const hintSet = new Set(f.id === 'hint' || f.id.startsWith('groups') ? s.hint : []);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        const c = codeAt(i, j);
        const v = cellValue(s.seg, c);
        out.push({ key: `cell-${c}`, kind: 'm6-cell', x: X + j * W, y: Y + i * H, w: W, h: H, state: s.filled ? (v === 2 ? '×' : String(v)) : ' ', sub: String(c), props: { sel: s.sel.includes(c), hint: hintSet.has(c) }, card: 'cell' });
      }
      // Each group is drawn as one outline per piece that does not cross an edge.
      s.groups.forEach((g, k) => {
        const pos = g.map((c) => [GRAY.indexOf(c >> 2), GRAY.indexOf(c & 3)]);
        const rowsOf = [...new Set(pos.map((q) => q[0]))].sort((a, b) => a - b);
        const colsOf = [...new Set(pos.map((q) => q[1]))].sort((a, b) => a - b);
        const runs = (xs: number[]) => { const r: number[][] = []; for (const x of xs) { const last = r[r.length - 1]; if (last && last[last.length - 1] === x - 1) last.push(x); else r.push([x]); } return r; };
        let piece = 0;
        for (const rr of runs(rowsOf)) for (const cc of runs(colsOf)) {
          const inset = 3 + k * 3;
          out.push({ key: `loop-${k}-${piece++}`, kind: 'm6-loop', x: X + cc[0] * W + inset, y: Y + rr[0] * H + inset, w: cc.length * W - 2 * inset, h: rr.length * H - 2 * inset, props: { c: k }, card: 'loop' });
        }
      });
      const formula = s.groups.length ? `${s.seg} = ${s.groups.map(term).join(' + ')}` : `${s.seg} = ?`;
      out.push({ key: 'formula', kind: 'text', x: 290, y: 60, w: 260, label: formula, props: { size: 'small' }, state: s.complete ? 'ok' : undefined, card: 'formula' });
      s.groups.forEach((g, k) => out.push({ key: `term-${k}`, kind: 'text', x: 290, y: 90 + k * 20, w: 260, label: t(fmtN(bi('группа {k}: {n} → {t}', 'group {k}: {n} → {t}'), { k: k + 1, n: 0, t: term(g) }, cellsWord(g.length))), props: { size: 'small' }, card: 'loop' }));
      out.push({ key: 'digit', kind: 'm6-seg', x: 470, y: 180, w: 60, h: 96, props: { mark: s.seg, on: '' }, card: 'digit' });
      return out;
    },
    delta(_prev, next, c) {
      const s = next[next.length - 1].state;
      if (c.kind === 'param' && c.id === 'seg') return fmt(bi('Карта перестроена для сегмента {s}.', 'The map is rebuilt for segment {s}.'), { s: s.seg });
      if (c.kind === 'action' && c.id === 'clear') return bi('Группы сняты, карту можно обводить заново.', 'The groups are cleared, and the map can be circled again.');
      if (c.kind === 'action') return s.problem ? bi('Такую группу обвести нельзя.', 'Such a group cannot be circled.') : bi('Группа обведена.', 'The group is circled.');
      return null;
    },
    done: bi('Сбросьте карту и обведите группы сами, выделяя клетки нажатием. Попробуйте обвести группу с нулём и посмотрите, что ответит карта.', 'Reset the map and circle the groups yourself, selecting cells by tapping. Try to circle a group with a zero and see what the map answers.'),
  };
})();
