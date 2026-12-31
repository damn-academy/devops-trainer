// csintro.boxes — «Имена и ящики» (lesson 8.3), the notional machine with
// arrows for every list. On the left the names of the frame, on the right
// the list objects as boxes of cells; an arrow leads from each name, and
// from each cell holding a list, to the box it refers to. Scenarios: `b = a`
// then `b.append(5)` (both arrows lead to one box), `b = a.copy()` (a second
// box), a nested list with a shallow copy (the inner boxes are shared), and
// `==` against `is`. The break forgets `.copy()`. Numbers are drawn inside
// the cells for brevity; the tracer of the code editor shows them as
// objects of their own.

import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import './m08-models.css';
import { el, line, path, rect, text, type Frame, type Scene } from '../../../deep/explainers/kit';

type Cell = number | { ref: number };
export interface Box { id: number; cells: Cell[]; born: boolean }
export interface BState {
  names: { name: string; ref: number; fresh?: boolean }[];
  boxes: Box[];
  line: number;
  code: string[];
  printed: string[];
  changed?: number;
}

const show = (boxes: Box[], id: number): string => `[${boxes.find((b) => b.id === id)!.cells.map((c) => (typeof c === 'number' ? String(c) : show(boxes, c.ref))).join(', ')}]`;

interface Step { code: string; caption: Bi; apply(s: BState): void; focus?: string }

function scenario(kind: string, forget: boolean): { code: string[]; steps: Step[] } {
  const copy = forget ? 'b = a' : 'b = a.copy()';
  const box = (s: BState, cells: Cell[]) => { const id = s.boxes.length ? Math.max(...s.boxes.map((b) => b.id)) + 1 : 1; s.boxes.push({ id, cells, born: true }); return id; };
  const bind = (s: BState, name: string, ref: number) => { const x = s.names.find((n) => n.name === name); if (x) { x.ref = ref; x.fresh = true; } else s.names.push({ name, ref, fresh: true }); };
  const ref = (s: BState, name: string) => s.names.find((n) => n.name === name)!.ref;
  const append = (s: BState, name: string, v: Cell) => { const b = s.boxes.find((x) => x.id === ref(s, name))!; b.cells.push(v); s.changed = b.id; };
  const out = (s: BState, name: string) => s.printed.push(show(s.boxes, ref(s, name)));
  if (kind === 'alias') return {
    code: ['a = [3, 1, 4]', 'b = a', 'b.append(5)', 'print(a)'],
    steps: [
      { code: 'a = [3, 1, 4]', apply: (s) => bind(s, 'a', box(s, [3, 1, 4])), caption: bi('Python создаёт объект-список с тремя числами, а имя `a` получает ссылку на него: стрелка ведёт от имени к ящику.', 'Python makes a list object with three numbers, and the name `a` gets a reference to it: an arrow leads from the name to the box.') },
      { code: 'b = a', apply: (s) => bind(s, 'b', ref(s, 'a')), caption: bi('Присваивание `b = a` не копирует список: имя `b` получает ту же ссылку, что у `a`. Теперь к одному ящику ведут две стрелки, и у списка два имени.', 'The assignment `b = a` does not copy the list: the name `b` gets the same reference as `a`. Now two arrows lead to one box, and the list has two names.') },
      { code: 'b.append(5)', focus: 'boxes', apply: (s) => append(s, 'b', 5), caption: bi('Метод `append` дописывает 5 в конец того ящика, на который указывает `b`. Это тот же ящик, на который указывает `a`, поэтому изменение видно через оба имени.', 'The method `append` adds 5 to the end of the box `b` refers to. It is the same box `a` refers to, so the change shows through both names.') },
      { code: 'print(a)', focus: 'out', apply: (s) => out(s, 'a'), caption: bi('`print(a)` печатает `[3, 1, 4, 5]`: через имя `a` список никто не трогал, но у этого списка два имени.', '`print(a)` prints `[3, 1, 4, 5]`: nobody touched the list through the name `a`, but this list has two names.') },
    ],
  };
  if (kind === 'copy') return {
    code: ['a = [3, 1, 4]', copy, 'b.append(5)', 'print(a)'],
    steps: [
      { code: 'a = [3, 1, 4]', apply: (s) => bind(s, 'a', box(s, [3, 1, 4])), caption: bi('Python создаёт список и связывает с ним имя `a`.', 'Python makes a list and binds the name `a` to it.') },
      forget
        ? { code: copy, apply: (s) => bind(s, 'b', ref(s, 'a')), caption: bi('Вызов `.copy()` забыт, и `b = a` даёт тому же списку второе имя, а новый ящик в памяти не появляется.', 'The call `.copy()` is forgotten, and `b = a` gives the same list a second name, while no new box appears in memory.') }
        : { code: copy, apply: (s) => bind(s, 'b', box(s, [3, 1, 4])), caption: bi('Метод `copy` создаёт новый ящик с теми же элементами, и `b` указывает на него. Теперь списков два, и они равны, но это разные объекты.', 'The method `copy` makes a new box with the same elements, and `b` refers to it. Now there are two lists, equal to each other, but they are different objects.') },
      { code: 'b.append(5)', focus: 'boxes', apply: (s) => append(s, 'b', 5), caption: forget ? bi('Метод `append` меняет общий ящик, поэтому изменение видно и через `a`.', 'The method `append` changes the shared box, so the change shows through `a` too.') : bi('Метод `append` меняет только ящик, на который указывает `b`, а ящик `a` остаётся прежним.', 'The method `append` changes only the box `b` refers to, and the box of `a` stays as it was.') },
      { code: 'print(a)', focus: 'out', apply: (s) => out(s, 'a'), caption: forget ? bi('`print(a)` печатает `[3, 1, 4, 5]`: прогноз стажёра испортил исходный список, как в истории со складом.', '`print(a)` prints `[3, 1, 4, 5]`: the trainee’s forecast has spoiled the original list, as in the warehouse story.') : bi('`print(a)` печатает `[3, 1, 4]`: благодаря копии исходный список не изменился.', '`print(a)` prints `[3, 1, 4]`: thanks to the copy, the original list has not changed.') },
    ],
  };
  if (kind === 'nested') return {
    code: ['a = [[1, 2], [3]]', copy, 'b[0].append(9)', 'b.append([7])', 'print(a)'],
    steps: [
      { code: 'a = [[1, 2], [3]]', apply: (s) => { const x = box(s, [1, 2]); const y = box(s, [3]); bind(s, 'a', box(s, [{ ref: x }, { ref: y }])); }, caption: bi('Внешний список хранит две ссылки на внутренние списки, поэтому в памяти три ящика: внешний и два внутренних.', 'The outer list holds two references to inner lists, so memory has three boxes: the outer one and two inner ones.') },
      forget
        ? { code: copy, apply: (s) => bind(s, 'b', ref(s, 'a')), caption: bi('Без `.copy()` имя `b` указывает на тот же внешний ящик.', 'Without `.copy()` the name `b` refers to the same outer box.') }
        : { code: copy, apply: (s) => { const o = s.boxes.find((x) => x.id === ref(s, 'a'))!; bind(s, 'b', box(s, o.cells.map((c) => (typeof c === 'number' ? c : { ref: c.ref })))); }, caption: bi('`copy` создаёт новый внешний ящик, но копирует в него ссылки, а не внутренние списки. Стрелки из обоих внешних ящиков ведут к одним и тем же внутренним: такая копия называется поверхностной.', '`copy` makes a new outer box, but it copies the references into it, not the inner lists. Arrows from both outer boxes lead to the same inner ones: such a copy is called shallow.') },
      { code: 'b[0].append(9)', focus: 'boxes', apply: (s) => { const o = s.boxes.find((x) => x.id === ref(s, 'b'))!; const inner = s.boxes.find((x) => x.id === (o.cells[0] as { ref: number }).ref)!; inner.cells.push(9); s.changed = inner.id; }, caption: bi('`b[0]` — это внутренний список, общий для обоих внешних списков. Девятка дописывается в него, и через `a` она тоже видна.', '`b[0]` is the inner list shared by both outer lists. The nine goes into it, and it shows through `a` too.') },
      { code: 'b.append([7])', focus: 'boxes', apply: (s) => { const id = box(s, [7]); append(s, 'b', { ref: id }); }, caption: forget ? bi('Внешний ящик общий, поэтому новый элемент появляется и у `a`.', 'The outer box is shared, so the new element appears in `a` too.') : bi('А вот новый элемент дописывается во внешний ящик `b`, и у `a` его нет: внешние ящики разные.', 'But the new element goes into the outer box of `b`, and `a` does not have it: the outer boxes are different.') },
      { code: 'print(a)', focus: 'out', apply: (s) => out(s, 'a'), caption: fmt(bi('`print(a)` печатает `{v}`. Чтобы копия не делила с оригиналом и внутренние списки, нужна глубокая копия: `copy.deepcopy(a)` копирует все вложенные объекты.', '`print(a)` prints `{v}`. For a copy to share no inner lists with the original, a deep copy is needed: `copy.deepcopy(a)` copies every nested object.'), { v: forget ? '[[1, 2, 9], [3], [7]]' : '[[1, 2, 9], [3]]' }) },
    ],
  };
  return {
    code: ['a = [1, 2]', 'b = [1, 2]', 'c = a', 'print(a == b, a is b, a is c)'],
    steps: [
      { code: 'a = [1, 2]', apply: (s) => bind(s, 'a', box(s, [1, 2])), caption: bi('Имя `a` указывает на новый список `[1, 2]`.', 'The name `a` refers to a new list `[1, 2]`.') },
      { code: 'b = [1, 2]', apply: (s) => bind(s, 'b', box(s, [1, 2])), caption: bi('Квадратные скобки создают ещё один список с теми же элементами, и `b` указывает на него. Теперь в памяти два ящика.', 'The square brackets make another list with the same elements, and `b` refers to it. Memory now holds two boxes.') },
      { code: 'c = a', apply: (s) => bind(s, 'c', ref(s, 'a')), caption: bi('Имя `c` получает ту же ссылку, что у `a`, поэтому к первому ящику теперь ведут две стрелки.', 'The name `c` gets the same reference as `a`, so two arrows now lead to the first box.') },
      { code: 'print(a == b, a is b, a is c)', focus: 'out', apply: (s) => s.printed.push('True False True'), caption: bi('Оператор `==` сравнивает содержимое: у `a` и `b` элементы одинаковые, поэтому `a == b` даёт `True`. Оператор `is` проверяет, один ли это объект, то есть ведут ли стрелки к одному ящику: для `a` и `b` ответ «нет», а для `a` и `c` — «да».', 'The operator `==` compares the contents: `a` and `b` have the same elements, so `a == b` gives `True`. The operator `is` checks whether it is one object, that is, whether the arrows lead to one box: for `a` and `b` the answer is no, and for `a` and `c` it is yes.') },
    ],
  };
}

export function boxesRun(kind: string, forget: boolean): Frame<BState>[] {
  const { code, steps } = scenario(kind, forget);
  const s: BState = { names: [], boxes: [], line: -1, code, printed: [] };
  const fr: Frame<BState>[] = [{ id: 'b-0', focus: 'code', caption: bi('Слева записана программа, справа показана память, в которой пока ничего нет. Нажимайте «Шаг вперёд», чтобы выполнять строки по одной.', 'On the left is the program, and on the right is the memory, which is still empty. Press Step forward to run the lines one by one.'), state: structuredClone(s) }];
  steps.forEach((st, i) => {
    s.names.forEach((n) => delete n.fresh);
    s.boxes.forEach((b) => (b.born = false));
    delete s.changed;
    st.apply(s);
    s.line = i;
    fr.push({ id: `b-${i + 1}`, focus: st.focus ?? 'names', caption: st.caption, state: structuredClone(s) });
  });
  return fr;
}

const arrow = (a: [number, number], b: [number, number], cls: string): SVGElement[] => {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const h = 8;
  const p1: [number, number] = [b[0] - h * Math.cos(ang - 0.4), b[1] - h * Math.sin(ang - 0.4)];
  const p2: [number, number] = [b[0] - h * Math.cos(ang + 0.4), b[1] - h * Math.sin(ang + 0.4)];
  return [line(a, b, cls), path(`M${b[0]},${b[1]} L${p1[0]},${p1[1]} L${p2[0]},${p2[1]} Z`, `${cls} cs-head`)];
};

export const boxesScene: Scene<BState> = {
  id: 'csintro.boxes',
  title: bi('Имена и ящики', 'Names and boxes'),
  summary: bi(
    'Слева записана программа, посередине стоят имена кадра, а справа нарисованы объекты-списки, каждый в виде ящика с ячейками. Стрелка ведёт от имени или от ячейки к ящику, на который они ссылаются. Новый ящик обведён зелёным, изменённый — жёлтым.',
    'On the left is the program, in the middle are the names of the frame, and on the right are the list objects, each drawn as a box of cells. An arrow leads from a name or a cell to the box it refers to. A new box is outlined in green, a changed one in yellow.',
  ),
  legend: [
    { cls: 'cs-born', text: bi('ящик, который только что создан', 'a box just made') },
    { cls: 'cs-changed', text: bi('ящик, который только что изменился', 'a box just changed') },
  ],
  knobs: [
    { id: 'kind', label: bi('Какую программу выполнить', 'Which program to run'), kind: 'choice', default: 'alias', options: [
      { id: 'alias', label: bi('b = a, затем b.append(5)', 'b = a, then b.append(5)') },
      { id: 'copy', label: bi('b = a.copy(), затем b.append(5)', 'b = a.copy(), then b.append(5)') },
      { id: 'equal', label: bi('== и is', '== and is') },
      { id: 'nested', label: bi('вложенный список и копия', 'a nested list and a copy') },
    ] },
  ],
  breaks: [{ id: 'forget', label: bi('Забыть .copy(): написать b = a', 'Forget .copy(): write b = a'), when: (p) => p.kind === 'copy' || p.kind === 'nested' }],
  asks: [
    {
      id: 'alias',
      prompt: bi('Сейчас выполнится `b.append(5)`. Что затем напечатает `print(a)`?', '`b.append(5)` runs next. What will `print(a)` print then?'),
      options: [
        { id: 'with', text: bi('[3, 1, 4, 5]', '[3, 1, 4, 5]') },
        { id: 'without', text: bi('[3, 1, 4]', '[3, 1, 4]') },
        { id: 'error', text: bi('Ошибку: у списка `a` метод не вызывали', 'An error: no method was called on the list `a`') },
      ],
      trigger: (c, p) => c.kind === 'frame' && c.id === 'b-3' && (p.kind === 'alias' || p.kind === 'copy'),
      resolve: (f) => (f[f.length - 1].state.printed[0] === '[3, 1, 4, 5]' ? 'with' : 'without'),
      why: bi('Ответ зависит от того, сколько ящиков в памяти. После `b = a` ящик один и у него два имени; после `b = a.copy()` ящиков два.', 'The answer depends on how many boxes are in memory. After `b = a` there is one box with two names; after `b = a.copy()` there are two boxes.'),
    },
  ],
  cards: {
    code: { title: bi('Программа', 'The program'), what: bi('Здесь записаны строки, которые выполняет схема, а текущая строка подсвечена.', 'These are the lines the diagram runs, and the current line is highlighted.'), who: bi('Строки выполняет Python, по одной за шаг.', 'Python runs the lines, one per step.'), whoLabel: bi('Кто выполняет', 'Who runs it') },
    names: { title: bi('Имена кадра', 'The names of the frame'), what: bi('Имя хранит не список, а ссылку на него. Присваивание `b = a` копирует ссылку, поэтому оба имени указывают на один ящик.', 'A name holds not the list but a reference to it. The assignment `b = a` copies the reference, so both names refer to one box.'), who: bi('Присваивание связывает имя с объектом.', 'An assignment binds a name to an object.'), whoLabel: bi('Что их меняет', 'What changes them') },
    boxes: { title: bi('Объекты-списки', 'The list objects'), what: bi('Каждый ящик — один объект в памяти. Метод `append` и запись в ячейку меняют сам ящик, и это видно через все ссылки на него.', 'Each box is one object in memory. The method `append` and writing to a cell change the box itself, and that shows through every reference to it.'), who: bi('Квадратные скобки и `copy()` создают новый ящик; `append` и присваивание ячейке меняют существующий.', 'Square brackets and `copy()` make a new box; `append` and assigning to a cell change an existing one.'), whoLabel: bi('Кто их создаёт и меняет', 'Who makes and changes them') },
    out: { title: bi('Вывод', 'The output'), what: bi('Здесь показано всё, что программа напечатала к этому шагу.', 'This is everything the program has printed by this step.'), who: bi('Текст выводит функция `print`.', 'The function `print` writes the text.'), whoLabel: bi('Кто пишет', 'Who writes it') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 520 } : { w: 860, h: 340 }),
  run: (p, broken) => boxesRun(String(p.kind ?? 'alias'), broken.has('forget')),
  draw(g, f, v) {
    const st = f.state;
    const narrow = v.narrow;
    // the program
    const cx = 10, cy = 14, lh = 24, cwid = narrow ? 360 : 280;
    const codeEl = el('code', boxesScene, '');
    st.code.forEach((c, i) => codeEl.append(rect(cx, cy + i * lh, cwid, lh - 3, i === st.line ? 'box-warn' : 'box', 3), text(cx + 8, cy + i * lh + 15, c, 'dx-mono dx-small')));
    g.append(codeEl);
    const outY = narrow ? cy + st.code.length * lh + 10 : cy + 5 * lh + 20;
    g.append(el('out', boxesScene, '', text(cx, outY + 4, t(bi('Вывод:', 'Output:')), 'dx-small dx-muted'), text(cx + (narrow ? 60 : 64), outY + 4, st.printed.join(' ') || '—', 'dx-mono dx-small')));
    // names and boxes
    const nx = narrow ? 20 : 320, ny = narrow ? outY + 40 : 30;
    const bx = narrow ? 130 : 470;
    const cellW = narrow ? 30 : 38, cellH = 28;
    const boxPos = new Map<number, [number, number]>();
    const named = new Set(st.names.map((n) => n.ref));
    const order = [...st.boxes].sort((a, b) => Number(named.has(b.id)) - Number(named.has(a.id)) || a.id - b.id);
    order.forEach((b, i) => boxPos.set(b.id, [bx, ny + i * (cellH + (narrow ? 22 : 26))]));
    const namesEl = el('names', boxesScene, '');
    st.names.forEach((n, i) => {
      const y = ny + i * 44;
      namesEl.append(rect(nx, y, 50, 28, n.fresh ? 'box-warn' : 'box-proc', 4), text(nx + 25, y + 19, n.name, 'dx-mono', 0, 'middle'));
      const to = boxPos.get(n.ref)!;
      namesEl.append(...arrow([nx + 50, y + 14], [to[0] - 2, to[1] + cellH / 2], 'cs-ref'));
    });
    const boxesEl = el('boxes', boxesScene, '');
    for (const b of order) {
      const [x, y] = boxPos.get(b.id)!;
      const cls = b.born ? 'cs-box cs-born' : st.changed === b.id ? 'cs-box cs-changed' : 'cs-box';
      boxesEl.append(rect(x - 4, y - 4, Math.max(1, b.cells.length) * cellW + 8, cellH + 8, cls, 5));
      b.cells.forEach((c, k) => {
        boxesEl.append(rect(x + k * cellW, y, cellW, cellH, 'cs-cell', 2));
        if (typeof c === 'number') boxesEl.append(text(x + k * cellW + cellW / 2, y + 19, String(c), 'dx-mono dx-small', 0, 'middle'));
        else {
          const to = boxPos.get(c.ref)!;
          const from: [number, number] = [x + k * cellW + cellW / 2, y + cellH / 2];
          boxesEl.append(path(`M${from[0] - 3},${from[1]} a3,3 0 1,0 6,0 a3,3 0 1,0 -6,0`, 'cs-dot'));
          const tx = to[0] + Math.min(2, b.cells.length) * 4;
          const down = to[1] > y;
          boxesEl.append(...arrow(from, [tx + cellW * 0.3 + k * 6, down ? to[1] - 4 : to[1] + cellH + 4], 'cs-ref cs-ref-inner'));
        }
      });
      if (!b.cells.length) boxesEl.append(text(x + 4, y + 19, '[]', 'dx-mono dx-small'));
    }
    g.append(namesEl, boxesEl);
  },
};
