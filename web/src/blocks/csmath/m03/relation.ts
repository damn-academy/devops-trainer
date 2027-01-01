// csmath.m03.relation — «Стрелки и матрица» (lesson 3.2). Six points, the
// arrows of a relation between them and, under the drawing, the same
// relation as a 0/1 matrix whose cells are buttons: a click draws or erases an
// arrow. Four lamps say whether the relation is reflexive, symmetric,
// antisymmetric and transitive, and an unlit lamp shows the pair or triple
// that breaks the property. When reflexivity, symmetry and transitivity hold
// at once, the points gather into heaps, the equivalence classes; when
// reflexivity, antisymmetry and transitivity hold, they stand in levels with
// only the covering lines left, the Hasse diagram of the package dependencies.

import { h } from '../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Pt, type Scene } from '../../deep/explainers/kit';
import { arrow, circle, lamp, loop } from './draw';
import { bitsToPairs, classesOf, hasseEdges, hasseLevels, pairsToBits, reachClosure, relProps, type Pair, type RelProps } from './logic';

export const N = 6;

/** Package names: «y depends on x» puts x before y. */
export const PACKAGES = ['base', 'text', 'net', 'crypto', 'web', 'app'];
/** Direct dependencies (x, y): package y uses package x. */
export const DEPS: Pair[] = [[0, 1], [0, 2], [0, 3], [1, 4], [2, 4], [3, 4], [4, 5]];

type Kind = 'rem3' | 'le' | 'packages' | 'custom';

export function presetPairs(kind: Kind, broken: Set<string>): Pair[] {
  const all: Pair[] = [];
  for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) all.push([a, b]);
  if (kind === 'rem3') return all.filter(([a, b]) => (a + 1) % 3 === (b + 1) % 3);
  if (kind === 'le') return all.filter(([a, b]) => a <= b);
  return reachClosure(N, broken.has('cycle') ? [...DEPS, [5, 0]] : DEPS);
}

export interface RS {
  kind: Kind;
  pairs: Pair[];
  props: RelProps;
  /** How many checks are done: 0 none, 1 reflexive, 2 symmetric, 3 antisymmetric, 4 transitive. */
  checked: number;
  /** The final arrangement. */
  layout: 'ring' | 'classes' | 'hasse';
}

const label = (kind: Kind, i: number) => (kind === 'packages' ? PACKAGES[i] : String(i + 1));

export function relationPairs(p: Params, broken: Set<string>): Pair[] {
  const kind = String(p.kind ?? 'rem3') as Kind;
  return kind === 'custom' ? bitsToPairs(N, String(p.rel ?? '').padEnd(N * N, '0')) : presetPairs(kind, broken);
}

export function relationRun(p: Params, broken: Set<string>): Frame<RS>[] {
  const kind = String(p.kind ?? 'rem3') as Kind;
  const pairs = relationPairs(p, broken);
  const props = relProps(N, pairs);
  const L = (i: number) => label(kind, i);
  const base: RS = { kind, pairs, props, checked: 0, layout: 'ring' };
  const intro: Record<Kind, Bi> = {
    rem3: bi('Точки изображают числа от 1 до 6, а стрелка из a в b стоит, если a и b дают одинаковый остаток при делении на 3. Петля у точки означает пару (a, a), то есть число находится в этом отношении с самим собой.', 'The points are the numbers 1 to 6, and an arrow from a to b is there when a and b leave the same remainder on division by 3. A loop at a point stands for the pair (a, a): the number is related to itself.'),
    le: bi('Точки изображают числа от 1 до 6, а стрелка из a в b стоит, если a ≤ b. Петля у точки означает пару (a, a), потому что каждое число не больше самого себя.', 'The points are the numbers 1 to 6, and an arrow from a to b is there when a ≤ b. A loop at a point stands for the pair (a, a), because every number is at most itself.'),
    packages: bi('Точки изображают шесть пакетов программы, а стрелка из x в y стоит, если y зависит от x прямо или через другие пакеты, и ещё у каждого пакета есть петля: пакет стоит «не позже» самого себя. Это отношение «x нужно установить не позже y».', 'The points are six packages of a program, and an arrow from x to y is there when y depends on x directly or through other packages; every package also has a loop, since a package comes “no later” than itself. This is the relation “x must be installed no later than y”.'),
    custom: bi('Схема показывает ваше отношение: каждую стрелку вы нарисовали или стёрли щелчком по клетке матрицы под схемой. Клетка в строке a и столбце b отвечает за стрелку из a в b.', 'This is your own relation: you drew or erased each arrow by clicking a cell of the matrix under the diagram. The cell in row a and column b is the arrow from a to b.'),
  };
  const frames: Frame<RS>[] = [{ id: 'start', caption: intro[kind], focus: 'points', state: base }];
  const w = props.why;
  frames.push({
    id: 'refl',
    caption: props.reflexive
      ? bi('Первая лампа проверяет рефлексивность: у каждой точки должна быть петля, то есть каждый элемент находится в отношении с самим собой. Петли есть у всех шести точек, и лампа горит.', 'The first lamp checks reflexivity: every point must have a loop, that is, every element is related to itself. All six points have loops, and the lamp is lit.')
      : fmt(bi('Первая лампа проверяет рефлексивность: у каждой точки должна быть петля. У точки {a} петли нет, то есть пары ({a}, {a}) в отношении нет, поэтому лампа погасла.', 'The first lamp checks reflexivity: every point must have a loop. The point {a} has no loop, the pair ({a}, {a}) is not in the relation, so the lamp is off.'), { a: L(w.reflexive!) }),
    focus: 'lamp-r',
    state: { ...base, checked: 1 },
  });
  frames.push({
    id: 'sym',
    caption: props.symmetric
      ? bi('Вторая лампа проверяет симметричность: у каждой стрелки должна быть обратная стрелка. Все стрелки здесь парные, и лампа горит.', 'The second lamp checks symmetry: every arrow must have its reverse. All arrows here come in pairs, and the lamp is lit.')
      : fmt(bi('Вторая лампа проверяет симметричность: у каждой стрелки должна быть обратная стрелка. Стрелка из {a} в {b} есть, а стрелки из {b} в {a} нет, поэтому лампа погасла.', 'The second lamp checks symmetry: every arrow must have its reverse. There is an arrow from {a} to {b} but none from {b} to {a}, so the lamp is off.'), { a: L(w.symmetric![0]), b: L(w.symmetric![1]) }),
    focus: 'lamp-s',
    state: { ...base, checked: 2 },
  });
  frames.push({
    id: 'anti',
    caption: props.antisymmetric
      ? bi('Третья лампа проверяет антисимметричность: две разные точки не могут быть связаны стрелками в обе стороны. Таких встречных стрелок нет, и лампа горит.', 'The third lamp checks antisymmetry: two different points cannot have arrows both ways. There are no such opposite arrows, and the lamp is lit.')
      : fmt(bi('Третья лампа проверяет антисимметричность: две разные точки не могут быть связаны стрелками в обе стороны. Между {a} и {b} стрелки идут в обе стороны, поэтому лампа погасла.', 'The third lamp checks antisymmetry: two different points cannot have arrows both ways. Between {a} and {b} the arrows go both ways, so the lamp is off.'), { a: L(w.antisymmetric![0]), b: L(w.antisymmetric![1]) }),
    focus: 'lamp-a',
    state: { ...base, checked: 3 },
  });
  frames.push({
    id: 'trans',
    caption: props.transitive
      ? bi('Четвёртая лампа проверяет транзитивность: если можно пройти по двум стрелкам из a в b и из b в c, должна быть и прямая стрелка из a в c. Все такие обходные пути здесь сокращены прямыми стрелками, и лампа горит.', 'The fourth lamp checks transitivity: if you can walk two arrows from a to b and from b to c, there must also be a direct arrow from a to c. Every such detour here has a direct arrow, and the lamp is lit.')
      : fmt(bi('Четвёртая лампа проверяет транзитивность: если есть две стрелки подряд, должна быть и прямая стрелка из начала первой в конец второй. Есть стрелки из {a} в {b} и из {b} в {c}, а прямой стрелки из {a} в {c} нет, поэтому лампа погасла.', 'The fourth lamp checks transitivity: two arrows in a row need a direct one. There are arrows from {a} to {b} and from {b} to {c}, but no direct arrow from {a} to {c}, so the lamp is off.'), { a: L(w.transitive![0]), b: L(w.transitive![1]), c: L(w.transitive![2]) }),
    focus: 'lamp-t',
    state: { ...base, checked: 4 },
  });
  const equiv = props.reflexive && props.symmetric && props.transitive;
  const order = props.reflexive && props.antisymmetric && props.transitive;
  if (equiv) {
    const cls = classesOf(N, pairs);
    frames.push({
      id: 'classes',
      caption: fmt(
        bi('Рефлексивность, симметричность и транзитивность выполнены сразу, значит, это отношение эквивалентности. Точки собрались в кучки: внутри кучки все связаны со всеми, а между кучками стрелок нет. Кучек получилось {n}: {list}.', 'Reflexivity, symmetry and transitivity hold at once, so this is an equivalence relation. The points have gathered into heaps: inside a heap everything is related to everything, and there are no arrows between heaps. There are {n} heaps: {list}.'),
        { n: cls.length, list: cls.map((c) => `{${c.map(L).join(', ')}}`).join(', ') },
      ),
      focus: 'points',
      state: { ...base, checked: 4, layout: 'classes' },
    });
  } else if (order) {
    frames.push({
      id: 'hasse',
      caption: bi('Рефлексивность, антисимметричность и транзитивность выполнены, значит, это частичный порядок. Точки встали по уровням, а из стрелок остались только те, что связывают соседние уровни без промежуточной точки: петли и обходные стрелки восстанавливаются по рефлексивности и транзитивности, поэтому их не рисуют. Такая картинка называется диаграммой Хассе, и по ней видно, в каком порядке ставить пакеты.', 'Reflexivity, antisymmetry and transitivity hold, so this is a partial order. The points stand in levels, and only the arrows that link neighbouring levels with no point in between remain: the loops and the detour arrows can be recovered from reflexivity and transitivity, so they are not drawn. This picture is called a Hasse diagram, and it shows in which order to install the packages.'),
      focus: 'points',
      state: { ...base, checked: 4, layout: 'hasse' },
    });
  } else
    frames.push({
      id: 'neither',
      caption: bi('Отношение на схеме не оказалось ни эквивалентностью, ни частичным порядком, потому что каждому из них не хватает хотя бы одного свойства. Точки остаются на своих местах, а погасшие лампы показывают, какие стрелки нужно добавить или стереть.', 'The relation on the diagram is neither an equivalence nor a partial order, because each of them lacks at least one property. The points stay where they are, and the unlit lamps show which arrows to add or erase.'),
      focus: 'lamps',
      state: { ...base, checked: 4 },
    });
  return frames;
}

// ── drawing ──

function positions(st: RS, narrow: boolean): Pt[] {
  const cx = narrow ? 190 : 230, cy = narrow ? 170 : 190, R = narrow ? 115 : 140;
  if (st.layout === 'classes') {
    const cls = classesOf(N, st.pairs);
    const out: Pt[] = Array.from({ length: N }, () => [0, 0]);
    cls.forEach((c, k) => {
      const ang = (2 * Math.PI * k) / cls.length - Math.PI / 2;
      const gx = cx + (cls.length > 1 ? R * 0.62 : 0) * Math.cos(ang), gy = cy + (cls.length > 1 ? R * 0.62 : 0) * Math.sin(ang);
      c.forEach((a, j) => {
        const b = (2 * Math.PI * j) / c.length;
        const rr = c.length > 1 ? 30 : 0;
        out[a] = [gx + rr * Math.cos(b), gy + rr * Math.sin(b)];
      });
    });
    return out;
  }
  if (st.layout === 'hasse') {
    const lv = hasseLevels(N, st.pairs);
    const top = Math.max(...lv);
    const out: Pt[] = [];
    for (let a = 0; a < N; a++) {
      const same = Array.from({ length: N }, (_, b) => b).filter((b) => lv[b] === lv[a]);
      const j = same.indexOf(a);
      const span = narrow ? 300 : 340;
      const x = cx - span / 2 + (span * (j + 1)) / (same.length + 1);
      const y = cy + R - (top ? (2 * R * lv[a]) / top : R);
      out.push([x, y]);
    }
    return out;
  }
  return Array.from({ length: N }, (_, a) => [cx + R * Math.cos((2 * Math.PI * a) / N - Math.PI / 2), cy + R * Math.sin((2 * Math.PI * a) / N - Math.PI / 2)] as Pt);
}

function bad(st: RS): { pairs: Pair[]; points: number[] } {
  const w = st.props.why;
  const out = { pairs: [] as Pair[], points: [] as number[] };
  if (st.checked === 1 && w.reflexive !== undefined) out.points.push(w.reflexive);
  if (st.checked === 2 && w.symmetric) out.pairs.push(w.symmetric);
  if (st.checked === 3 && w.antisymmetric) out.pairs.push(w.antisymmetric, [w.antisymmetric[1], w.antisymmetric[0]]);
  if (st.checked === 4 && w.transitive) out.pairs.push([w.transitive[0], w.transitive[1]], [w.transitive[1], w.transitive[2]]);
  return out;
}

export const relationScene: Scene<RS> = {
  // Show first, act later: the walk plays by itself when the model comes into view (UX round of 31.12.2026).
  autoplay: true,
  id: 'csmath.m03.relation',
  title: bi('Стрелки и матрица', 'Arrows and a matrix'),
  summary: bi(
    'На схеме шесть точек и стрелки отношения между ними, а под схемой то же отношение записано матрицей из нулей и единиц, и щелчок по клетке рисует или стирает стрелку. Четыре лампы справа загораются, когда отношение рефлексивно, симметрично, антисимметрично и транзитивно; у погасшей лампы красным выделена пара или тройка точек, которая нарушает свойство. Когда горят первые две и последняя лампы, точки собираются в кучки; когда горят первая, третья и четвёртая, точки встают по уровням.',
    'The diagram shows six points and the arrows of a relation between them, and under the diagram the same relation is written as a matrix of zeros and ones, and a click on a cell draws or erases an arrow. Four lamps on the right light up when the relation is reflexive, symmetric, antisymmetric and transitive; for an unlit lamp the pair or triple of points that breaks the property is shown in red. When the first two lamps and the last one are lit, the points gather into heaps; when the first, third and fourth are lit, the points stand in levels.',
  ),
  legend: [
    { cls: 'sw-m3-lamp', text: bi('лампа горит: свойство выполнено', 'a lit lamp: the property holds') },
    { cls: 'sw-m3-bad', text: bi('пара или тройка, которая нарушает проверяемое свойство', 'the pair or triple that breaks the property being checked') },
  ],
  knobs: [
    {
      id: 'kind',
      label: bi('Какое отношение на схеме', 'Which relation is shown'),
      kind: 'choice',
      default: 'rem3',
      options: [
        { id: 'rem3', label: bi('Одинаковый остаток при делении на 3', 'Same remainder on division by 3') },
        { id: 'le', label: bi('a ≤ b', 'a ≤ b') },
        { id: 'packages', label: bi('Пакет x нужен не позже пакета y', 'Package x is needed no later than package y') },
        { id: 'custom', label: bi('Своё: рисую стрелки в матрице', 'My own: I draw arrows in the matrix') },
      ],
    },
    { id: 'rel', label: bi('Клетки матрицы', 'Matrix cells'), kind: 'choice', default: '', hidden: true },
  ],
  breaks: [{ id: 'cycle', label: bi('Пакет base начинает зависеть от пакета app, и зависимости замыкаются в круг', 'Package base starts to depend on package app, and the dependencies close into a circle'), when: (p) => p.kind === 'packages' }],
  breakTitle: bi('Сломать: круговая зависимость', 'Break it: a circular dependency'),
  asks: [
    {
      id: 'heaps',
      prompt: bi('Схема показывает отношение «одинаковый остаток при делении на 3» на числах от 1 до 6. На сколько кучек разобьются точки, если все нужные лампы загорятся?', 'The diagram shows the relation “same remainder on division by 3” on the numbers 1 to 6. Into how many heaps will the points split if all the lamps it needs light up?'),
      options: [
        { id: '3', text: bi('На три', 'Three') },
        { id: '2', text: bi('На две', 'Two') },
        { id: '6', text: bi('На шесть', 'Six') },
      ],
      trigger: (c, p) => c.kind === 'frame' && c.id === 'classes' && (p.kind ?? 'rem3') === 'rem3',
      resolve: (f) => String(classesOf(N, f[0].state.pairs).length),
      why: bi('Остаток при делении на 3 бывает 0, 1 или 2, и числа с одним остатком связаны друг с другом: {3, 6}, {1, 4}, {2, 5}. Каждый остаток даёт свою кучку.', 'The remainder on division by 3 is 0, 1 or 2, and numbers with the same remainder are related to one another: {3, 6}, {1, 4}, {2, 5}. Each remainder gives its own heap.'),
    },
    {
      id: 'cycle',
      prompt: bi('Пакет base начинает зависеть от пакета app, хотя app через web зависит от base. Что станет с лампами?', 'Package base starts to depend on package app, although app depends on base through web. What happens to the lamps?'),
      options: [
        { id: 'anti', text: bi('Погаснет только антисимметричность', 'Only antisymmetry goes off') },
        { id: 'trans', text: bi('Погаснет транзитивность', 'Transitivity goes off') },
        { id: 'all', text: bi('Погаснут все четыре лампы', 'All four lamps go off') },
      ],
      trigger: (c) => c.kind === 'break' && c.id === 'cycle' && c.on,
      resolve: (f) => {
        const pr = f[0].state.props;
        if (!pr.antisymmetric && pr.transitive && pr.reflexive) return 'anti';
        if (!pr.transitive) return 'trans';
        return 'all';
      },
      why: bi('Из-за круга каждый пакет оказывается нужен раньше каждого другого: стрелки идут между любыми двумя пакетами в обе стороны. Рефлексивность и транзитивность от этого не страдают, а антисимметричность нарушается, поэтому порядок установки пропадает. Заодно загорается лампа симметричности, и все шесть пакетов слипаются в одну кучку.', 'Because of the circle every package becomes needed before every other one: arrows go both ways between any two packages. Reflexivity and transitivity do not suffer, but antisymmetry breaks, so the installation order is gone. The symmetry lamp lights up as well, and all six packages stick into one heap.'),
    },
  ],
  cards: {
    points: { title: bi('Точки', 'Points'), what: bi('Точки изображают элементы множества, на котором задано отношение. В зависимости от ручки «Какое отношение на схеме» это числа от 1 до 6 или пакеты программы.', 'The elements of the set the relation is defined on. Depending on the “Which relation is shown” knob, these are the numbers 1 to 6 or packages of a program.'), who: bi('Множество задаёт выбранное отношение.', 'The chosen relation sets the set.') },
    arrows: { title: bi('Стрелки', 'Arrows'), what: bi('Стрелка из a в b означает, что пара (a, b) входит в отношение. Отношение — это множество таких пар, то есть подмножество декартова произведения множества на себя.', 'An arrow from a to b means that the pair (a, b) is in the relation. A relation is a set of such pairs, a subset of the Cartesian product of the set with itself.'), who: bi('Стрелки рисует правило отношения или вы, щёлкая по клеткам матрицы.', 'The rule of the relation draws the arrows, or you do by clicking the matrix cells.') },
    lamps: { title: bi('Лампы свойств', 'Property lamps'), what: bi('Лампы показывают четыре проверки, из которых складываются эквивалентность и частичный порядок. Каждая лампа горит, только если свойство выполнено для всех точек сразу; одна нарушающая пара её гасит.', 'Four checks that make up equivalence and partial order. Each lamp is lit only if the property holds for all points at once; one breaking pair turns it off.'), who: bi('Лампы пересчитывает модель после каждого изменения стрелок.', 'The model recomputes the lamps after every change of the arrows.') },
    'lamp-r': { title: bi('Рефлексивно', 'Reflexive'), what: bi('Для каждого a пара (a, a) есть в отношении, то есть у каждой точки есть петля.', 'For every a the pair (a, a) is in the relation: every point has a loop.'), who: bi('Нарушает свойство любая точка без петли.', 'Any point without a loop breaks the property.') },
    'lamp-s': { title: bi('Симметрично', 'Symmetric'), what: bi('Если пара (a, b) есть в отношении, то в нём есть и пара (b, a); иначе говоря, у каждой стрелки есть обратная стрелка.', 'If (a, b) is in the relation, so is (b, a): every arrow has its reverse.'), who: bi('Нарушает свойство одна стрелка без обратной.', 'One arrow without its reverse breaks the property.') },
    'lamp-a': { title: bi('Антисимметрично', 'Antisymmetric'), what: bi('Если (a, b) и (b, a) есть в отношении, то a = b: между разными точками нет встречных стрелок.', 'If (a, b) and (b, a) are both in the relation, then a = b: there are no opposite arrows between different points.'), who: bi('Нарушает свойство пара встречных стрелок между разными точками.', 'A pair of opposite arrows between different points breaks the property.') },
    'lamp-t': { title: bi('Транзитивно', 'Transitive'), what: bi('Если (a, b) и (b, c) есть в отношении, то есть и (a, c): любой путь из двух стрелок сокращён прямой стрелкой.', 'If (a, b) and (b, c) are in the relation, so is (a, c): every path of two arrows has a direct shortcut.'), who: bi('Нарушает свойство путь из двух стрелок без прямой стрелки.', 'A path of two arrows without the direct arrow breaks the property.') },
    matrix: { title: bi('Матрица отношения', 'The relation matrix'), what: bi('Матрица отношения — это таблица N × N, где в строке a и столбце b стоит 1, если пара (a, b) есть в отношении, и 0, если нет. По матрице свойства тоже видны: рефлексивность означает, что на главной диагонали стоят одни единицы, а симметричность означает, что матрица совпадает со своим отражением относительно диагонали.', 'An N × N table with 1 in row a and column b if the pair (a, b) is in the relation and 0 if not. The properties show in the matrix too: reflexivity means that the main diagonal holds only ones, and symmetry means that the matrix equals its mirror image across the diagonal.'), who: bi('Матрица стоит под схемой, и щелчок по клетке меняет 0 на 1 и обратно.', 'The matrix is under the diagram; a click on a cell turns 0 into 1 and back.') },
  },
  size: (n) => (n ? { w: 380, h: 500 } : { w: 860, h: 400 }),
  run: (p, broken) => relationRun(p, broken),
  draw(g, f, v) {
    const st = f.state;
    const n = v.narrow;
    const pos = positions(st, n);
    const wrong = bad(st);
    const isBad = (a: number, b: number) => wrong.pairs.some(([x, y]) => x === a && y === b);
    const has = (a: number, b: number) => st.pairs.some(([x, y]) => x === a && y === b);
    const arrows = el('arrows', relationScene, '');
    if (st.layout === 'classes') {
      for (const c of classesOf(N, st.pairs)) {
        const xs = c.map((a) => pos[a][0]), ys = c.map((a) => pos[a][1]);
        const mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2;
        arrows.append(circle(mx, my, (c.length > 1 ? 30 : 0) + 26, 'm3-class'));
      }
    }
    if (st.layout === 'hasse') {
      for (const [a, b] of hasseEdges(N, st.pairs)) arrows.append(line(pos[a], pos[b], 'wire'));
    } else {
      for (const [a, b] of st.pairs) {
        if (a === b) continue;
        const both = has(b, a);
        arrows.append(arrow(pos[a], pos[b], isBad(a, b) ? 'm3-arrow-bad' : st.layout === 'classes' ? 'm3-arrow-pale' : 'm3-arrow', 16, both ? 10 : 0));
      }
      for (let a = 0; a < N; a++) if (has(a, a) && st.layout === 'ring') arrows.append(loop(pos[a], 'm3-arrow', 15));
    }
    // a missing arrow that transitivity needs, dashed
    if (st.checked === 4 && st.props.why.transitive && st.layout === 'ring') {
      const [a, , c] = st.props.why.transitive;
      arrows.append(arrow(pos[a], pos[c], 'm3-arrow-new', 16, -18));
    }
    g.append(arrows);
    const pts = el('points', relationScene, f.focus === 'points' ? 'dx-focus' : '');
    for (let a = 0; a < N; a++) {
      const lab = label(st.kind, a);
      const r = st.kind === 'packages' ? 22 : 15;
      pts.append(circle(pos[a][0], pos[a][1], r, wrong.points.includes(a) ? 'm3-dot-bad' : 'm3-dot'), text(pos[a][0], pos[a][1] + 4, lab, 'dx-small dx-mono', 0, 'middle'));
    }
    g.append(pts);
    // lamps
    const lx = n ? 20 : 560, ly = n ? 360 : 60;
    const lamps = el('lamps', relationScene, '');
    lamps.append(rect(lx - 12, ly - 26, n ? 350 : 290, n ? 130 : 210, 'box', 6), text(lx, ly - 8, t(bi('Свойства отношения', 'Properties of the relation')), 'dx-small dx-muted'));
    g.append(lamps);
    const rows: [string, Bi, boolean][] = [
      ['lamp-r', bi('рефлексивно', 'reflexive'), st.props.reflexive],
      ['lamp-s', bi('симметрично', 'symmetric'), st.props.symmetric],
      ['lamp-a', bi('антисимметрично', 'antisymmetric'), st.props.antisymmetric],
      ['lamp-t', bi('транзитивно', 'transitive'), st.props.transitive],
    ];
    rows.forEach(([id, lab, ok], i) => {
      const known = st.checked > i;
      const y = n ? ly + 16 + Math.floor(i / 2) * 34 : ly + 16 + i * 40;
      const x = n ? lx + (i % 2) * 170 : lx;
      g.append(el(id, relationScene, f.focus === id ? 'dx-focus' : known ? '' : 'pale', ...lamp(x + 8, y, t(lab), known ? ok : false)));
    });
  },
  below(_f, p, api) {
    const kind = String(p.kind ?? 'rem3') as Kind;
    const pairs = relationPairs(p, new Set());
    const bits = pairsToBits(N, pairs);
    const L = (i: number) => label(kind, i);
    const toggle = (k: number) => {
      const next = bits.slice(0, k) + (bits[k] === '1' ? '0' : '1') + bits.slice(k + 1);
      api.change({ kind: 'param', id: 'rel', value: next }, { kind: 'custom' });
    };
    const table = h(
      'table.m3-matrix',
      { 'aria-label': t(bi('Матрица отношения: строка — откуда стрелка, столбец — куда', 'The relation matrix: the row is where an arrow starts, the column where it ends')) },
      h('tr', {}, h('th', {}, ''), ...Array.from({ length: N }, (_, b) => h('th', { scope: 'col' }, L(b)))),
      ...Array.from({ length: N }, (_, a) =>
        h('tr', {}, h('th', { scope: 'row' }, L(a)), ...Array.from({ length: N }, (_, b) => {
          const k = a * N + b;
          const on = bits[k] === '1';
          return h('td', {}, h('button', { type: 'button', 'aria-pressed': on ? 'true' : 'false', 'aria-label': t(fmt(bi('Пара ({a}, {b}): {v}', 'Pair ({a}, {b}): {v}'), { a: L(a), b: L(b), v: on ? '1' : '0' })), onclick: () => toggle(k) }, on ? '1' : '0'));
        })),
      ),
    );
    return h('div.dx-below', {}, h('p.m3-note', {}, t(bi('Перед вами матрица отношения: строка указывает точку, из которой выходит стрелка, а столбец указывает точку, в которую она входит. Щелчок по клетке рисует или стирает стрелку и переключает схему на ваше отношение.', 'This is the relation matrix: the row gives the point an arrow leaves, and the column gives the point it enters. A click on a cell draws or erases the arrow and switches the diagram to your own relation.'))), table);
  },
  delta(prev, next, c) {
    const pr = next[0].state.props, was = prev[0].state.props;
    const lit = (x: RelProps) => [x.reflexive, x.symmetric, x.antisymmetric, x.transitive];
    const names = [bi('рефлексивность', 'reflexivity'), bi('симметричность', 'symmetry'), bi('антисимметричность', 'antisymmetry'), bi('транзитивность', 'transitivity')];
    const a = lit(was), b = lit(pr);
    const on = names.filter((_, i) => !a[i] && b[i]).map((x) => t(x));
    const off = names.filter((_, i) => a[i] && !b[i]).map((x) => t(x));
    if (c.kind === 'param' && c.id === 'rel') {
      if (!on.length && !off.length) return bi('Стрелка изменилась, но ни одна лампа не переключилась: свойства отношения остались прежними.', 'An arrow changed, but no lamp switched: the properties of the relation are the same as before.');
      return fmt(bi('Стрелка изменилась. {on}{off}', 'An arrow changed. {on}{off}'), { on: on.length ? t(fmt(bi('Теперь выполняется: {x}. ', 'Now holds: {x}. '), { x: on.join(', ') })) : '', off: off.length ? t(fmt(bi('Перестало выполняться: {x}.', 'No longer holds: {x}.'), { x: off.join(', ') })) : '' });
    }
    if (c.kind === 'break') return c.on ? bi('Зависимости замкнулись в круг: каждый пакет теперь нужен раньше каждого другого, и антисимметричность нарушилась.', 'The dependencies closed into a circle: every package is now needed before every other, and antisymmetry broke.') : bi('Круговая зависимость убрана, и пакеты снова встают по уровням.', 'The circular dependency is gone, and the packages stand in levels again.');
    return null;
  },
  done: bi('Выберите «Своё» и попробуйте собрать отношение, у которого горят симметричность и транзитивность, но не горит рефлексивность. Подсказка: хватит одной точки без стрелок.', 'Choose “My own” and try to build a relation with symmetry and transitivity lit but reflexivity off. Hint: one point with no arrows is enough.'),
};
