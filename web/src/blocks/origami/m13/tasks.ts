// The construction tasks of module 13 (widget `fold.construct`). Each task
// gives a sheet, maybe a few marks, and a goal: a point or a line to build
// with the operations O1–O7. Goals are written as closed forms (thirds,
// tan 22.5°, ∛2, 2cos(2π/7)…), never copied from a solver, and the module
// test (tests/origami-m13.test.ts) runs every reference with an independent
// solver and checks that it reaches the goal, that the untouched sheet does
// not, and that other sequences count too.
//
// Lill's method frames (`lill`) place a cubic's path on the sheet: the path
// starts at O, goes a3 to the right, turns left and goes a2, turns left and
// goes a1, turns left and goes a0, and ends at T (a negative length goes
// backwards). The fold that puts O on the line L1 and T on the line L2 (O6)
// crosses the line a of the second segment at R1, and the root is
// r = −(R1.y − O.y) / (a3·s), where s is the scale of the drawing.

import { bi } from '../../../core/i18n';
import type { ConstructTaskDef, Pt } from './construct-types';

const D = Math.PI / 180;
/** A line through the bottom-left corner at `deg` degrees to the bottom edge. */
const ray = (deg: number): [Pt, Pt] => [[0, 0], [Math.cos(deg * D), Math.sin(deg * D)]];
const hline = (y: number): [Pt, Pt] => [[0, y], [1, y]];
const vline = (x: number): [Pt, Pt] => [[x, 0], [x, 1]];

/** The marks of Lill's method for a3·x³ + a2·x² + a1·x + a0 drawn from O at scale s. */
export function lill(co: [number, number, number, number], O: Pt, s: number) {
  const [a3, a2, a1, a0] = co;
  const T: Pt = [O[0] + s * (a3 - a1), O[1] + s * (a2 - a0)];
  const xA = O[0] + a3 * s;
  const yB = O[1] + a2 * s;
  return {
    given: {
      points: { O, T },
      lines: { a: vline(xA), b: hline(yB), L1: vline(O[0] + 2 * a3 * s), L2: hline(2 * yB - T[1]) },
    },
    /** The point where the fold for root r crosses line a. */
    R1: (r: number): Pt => [xA, O[1] - r * a3 * s],
  };
}

const CBRT2 = Math.cbrt(2);
const PLASTIC = Math.cbrt((9 + Math.sqrt(69)) / 18) + Math.cbrt((9 - Math.sqrt(69)) / 18);
const HEPT = 2 * Math.cos((2 * Math.PI) / 7);

const LILL_CBRT2 = lill([1, 0, 0, -2], [0.15, 0.62], 0.12);
const LILL_TRI = lill([1, 0, -3, 1], [0.1, 0.55], 0.16);
const LILL_PLASTIC = lill([1, 0, -1, -1], [0.15, 0.6], 0.2);
export const LILL_HEPT = lill([1, 1, -2, -1], [0.1, 0.55], 0.18);

/** The heptagon frame: centre C, radius ρ, the start vertex A = C + (ρ, 0). */
const HC: Pt = [0.5, 0.5];
const HR = 0.35;
const HA: Pt = [HC[0] + HR, HC[1]];
const HV1: Pt = [HC[0] + HR * Math.cos((2 * Math.PI) / 7), HC[1] + HR * Math.sin((2 * Math.PI) / 7)];

const ABE = (theta: number) => ({ points: {}, lines: { g: ray(theta), l1: hline(0.5), l2: hline(0.25) } });

// ── Lesson origami.axioms: one task per operation ─────────────────────────

export const AXIOM_TASKS: ConstructTaskDef[] = [
  {
    id: 'origami.c.o1-diagonal',
    level: 1,
    title: bi('Операция О1: складка через две точки', 'Operation O1: a fold through two points'),
    prompt: bi(
      'Постройте диагональ квадрата, которая идёт из левого нижнего угла в правый верхний. Выберите операцию О1 и укажите два угла, через которые должна пройти складка.',
      'Build the diagonal of the square that runs from the bottom left corner to the top right one. Choose operation O1 and pick the two corners the fold must pass through.',
    ),
    hints: [bi('Обе точки уже есть на листе: это углы квадрата.', 'Both points are already on the sheet: they are corners of the square.')],
    explain: bi(
      'Операция О1 проводит единственную складку через две точки. На бумаге это самое привычное движение: вы прикладываете линию сгиба к двум углам и проглаживаете.',
      'Operation O1 makes the one fold through two points. On paper it is the most familiar move: you lay the fold line on two corners and crease.',
    ),
    concepts: ['origami.o1'],
    ops: ['O1'],
    goal: { kind: 'line', through: [[0, 0], [1, 1]], label: bi('диагональ из левого нижнего угла в правый верхний', 'the diagonal from the bottom left corner to the top right one') },
    reference: [{ op: 'O1', args: ['bl', 'tr'] }],
  },
  {
    id: 'origami.c.o2-corner-to-corner',
    level: 1,
    title: bi('Операция О2: совместить точку с точкой', 'Operation O2: one point onto another'),
    prompt: bi(
      'Совместите левый нижний угол с правым верхним операцией О2. Какая складка получится и почему она проходит через два других угла?',
      'Bring the bottom left corner onto the top right one with operation O2. Which fold do you get, and why does it pass through the other two corners?',
    ),
    hints: [bi('Складка О2 — это серединный перпендикуляр к отрезку между двумя точками.', 'An O2 fold is the perpendicular bisector of the segment between the two points.')],
    explain: bi(
      'Складка, которая кладёт одну точку на другую, состоит из точек, одинаково удалённых от обеих. Это серединный перпендикуляр к отрезку между углами, то есть вторая диагональ квадрата. Ту же складку дала бы операция О1 через левый верхний и правый нижний углы, и эта задача засчитывается при любом из двух способов.',
      'A fold that lays one point on another consists of the points equally far from both. It is the perpendicular bisector of the segment between the corners, that is, the other diagonal of the square. Operation O1 through the top left and bottom right corners gives the same fold, and the task counts either way.',
    ),
    concepts: ['origami.o2'],
    goal: { kind: 'line', through: [[1, 0], [0, 1]], label: bi('диагональ из правого нижнего угла в левый верхний', 'the diagonal from the bottom right corner to the top left one') },
    reference: [{ op: 'O2', args: ['bl', 'tr'] }],
  },
  {
    id: 'origami.c.o3-bisect',
    level: 1,
    title: bi('Операция О3: положить линию на линию', 'Operation O3: one line onto another'),
    prompt: bi(
      'Из левого нижнего угла проведена линия g к середине правой стороны. Разделите пополам угол между нижним краем и линией g: положите нижний край на линию g операцией О3.',
      'A line g runs from the bottom left corner to the middle of the right side. Halve the angle between the bottom edge and line g: lay the bottom edge on line g with operation O3.',
    ),
    hints: [bi('У двух пересекающихся линий две биссектрисы; лист пересекает только одна из них.', 'Two crossing lines have two bisectors; only one of them crosses the sheet.')],
    explain: bi(
      'Операция О3 кладёт одну линию на другую. Если линии пересекаются, складка проходит по биссектрисе угла между ними, поэтому О3 — бумажный способ делить угол пополам. Вторая биссектриса здесь проходит мимо листа, и движок её не предлагает.',
      'Operation O3 lays one line on another. When the lines cross, the fold runs along the bisector of the angle between them, so O3 is the paper way of halving an angle. The other bisector misses the sheet here, and the engine does not offer it.',
    ),
    concepts: ['origami.o3'],
    given: { lines: { g: [[0, 0], [1, 0.5]] } },
    goal: { kind: 'line', through: [[0, 0], [Math.cos(Math.atan(0.5) / 2), Math.sin(Math.atan(0.5) / 2)]], label: bi('биссектриса угла между нижним краем и линией g', 'the bisector of the angle between the bottom edge and line g') },
    reference: [{ op: 'O3', args: ['bottom', 'g'] }],
  },
  {
    id: 'origami.c.o4-perpendicular',
    level: 1,
    title: bi('Операция О4: перпендикуляр через точку', 'Operation O4: a perpendicular through a point'),
    prompt: bi(
      'На листе поставлена точка P. Проведите через неё складку, перпендикулярную нижнему краю.',
      'A point P is marked on the sheet. Make a fold through it perpendicular to the bottom edge.',
    ),
    hints: [bi('На бумаге вы кладёте нижний край сам на себя так, чтобы сгиб прошёл через P.', 'On paper you lay the bottom edge on itself so that the crease passes through P.')],
    explain: bi(
      'Операция О4 проводит через точку складку, перпендикулярную линии. Руками это делают, складывая линию саму на себя: её половины совпадают, только если сгиб перпендикулярен ей.',
      'Operation O4 makes a fold through a point perpendicular to a line. By hand you fold the line onto itself: its halves coincide only when the crease is perpendicular to it.',
    ),
    concepts: ['origami.o4'],
    given: { points: { P: [0.35, 0.7] } },
    goal: { kind: 'line', through: [[0.35, 0], [0.35, 1]], label: bi('вертикальная складка через точку P', 'the vertical fold through P') },
    reference: [{ op: 'O4', args: ['P', 'bottom'] }],
  },
  {
    id: 'origami.c.o5-thirty',
    level: 2,
    title: bi('Операция О5: угол в 30° из квадрата', 'Operation O5: a 30° angle from a square'),
    prompt: bi(
      'Постройте складку через левый нижний угол под углом 30° к нижнему краю. Сначала сложите вертикальную среднюю линию, затем операцией О5 проведите складку через левый нижний угол так, чтобы правый нижний угол лёг на среднюю линию.',
      'Build a fold through the bottom left corner at 30° to the bottom edge. First fold the vertical middle line, then use operation O5 to fold through the bottom left corner so that the bottom right corner lands on the middle line.',
    ),
    hints: [
      bi('Среднюю линию даёт О2: совместите два нижних угла.', 'O2 gives the middle line: bring the two bottom corners together.'),
      bi('Правый нижний угол ляжет на среднюю линию на расстоянии 1 от левого нижнего угла, то есть на высоте √3/2.', 'The bottom right corner lands on the middle line at distance 1 from the bottom left corner, that is at height √3/2.'),
    ],
    explain: bi(
      'Складка через неподвижную точку q оставляет на месте расстояние до q, поэтому образ точки p лежит на окружности с центром q. Операция О5 находит, где эта окружность пересекает линию: здесь угол оказывается на средней линии в точке (1/2; √3/2), и треугольник из левого нижнего угла, правого нижнего угла и его образа равносторонний. Складка делит его угол в 60° пополам, поэтому идёт под углом 30°. Так О5 делает то, что в классических построениях делает циркуль.',
      'A fold through a fixed point q keeps distances to q, so the image of point p lies on a circle centred at q. Operation O5 finds where that circle meets the line: here the corner lands on the middle line at (1/2, √3/2), and the bottom left corner, the bottom right corner and its image form an equilateral triangle. The fold halves its 60° angle, so it runs at 30°. This is how O5 does what the compass does in classical constructions.',
    ),
    concepts: ['origami.o5'],
    goal: { kind: 'line', through: ray(30), label: bi('складка через левый нижний угол под углом 30°', 'the fold through the bottom left corner at 30°') },
    reference: [{ op: 'O2', args: ['bl', 'br'], name: 'mid' }, { op: 'O5', args: ['br', 'mid', 'bl'] }],
  },
  {
    id: 'origami.c.o6-two-at-once',
    level: 2,
    title: bi('Операция О6: две точки на две линии сразу', 'Operation O6: two points onto two lines at once'),
    prompt: bi(
      'Сложите лист так, чтобы левый нижний угол лёг на верхний край, а правый верхний угол одновременно лёг на нижний край. Движок покажет все складки, которые это делают; выберите ту, что параллельна краям.',
      'Fold the sheet so that the bottom left corner lands on the top edge and, at the same time, the top right corner lands on the bottom edge. The engine shows every fold that does this; choose the one parallel to the edges.',
    ),
    hints: [bi('Одна из складок очевидна: горизонтальная средняя линия кладёт каждый нижний угол на верхний и наоборот.', 'One of the folds is obvious: the horizontal middle line lays each bottom corner on the top one and the other way round.')],
    explain: bi(
      'Операция О6 ставит сразу два условия, и в общем случае ей удовлетворяют до трёх складок, потому что условие сводится к уравнению третьей степени. Здесь одна из складок — горизонтальная средняя линия, а остальные наклонные. Ниже в модуле эта способность решать кубические уравнения позволит разделить угол на три части и удвоить куб.',
      'Operation O6 sets two conditions at once, and in general up to three folds meet them, because the condition comes down to an equation of the third degree. Here one of the folds is the horizontal middle line, and the others are slanted. Later in the module this very ability to solve cubic equations will let you trisect an angle and double a cube.',
    ),
    concepts: ['origami.o6'],
    goal: { kind: 'line', through: [[0, 0.5], [1, 0.5]], label: bi('горизонтальная средняя линия', 'the horizontal middle line') },
    reference: [{ op: 'O6', args: ['bl', 'top', 'tr', 'bottom'], pick: 0 }],
  },
  {
    id: 'origami.c.o7-onto-diagonal',
    level: 2,
    title: bi('Операция О7: точку на линию, складку поперёк другой', 'Operation O7: a point onto a line, the fold across another'),
    prompt: bi(
      'На листе поставлена точка P. Сложите диагональ из левого нижнего угла в правый верхний, а затем вертикальную складку, которая кладёт P на эту диагональ.',
      'A point P is marked on the sheet. Fold the diagonal from the bottom left corner to the top right one, then a vertical fold that lays P on that diagonal.',
    ),
    hints: [bi('Вертикальная складка перпендикулярна нижнему краю: это и есть вторая линия операции О7.', 'A vertical fold is perpendicular to the bottom edge: that is the second line of operation O7.')],
    explain: bi(
      'Складка, перпендикулярная нижнему краю, двигает точку P по горизонтали. На диагонали P окажется в точке с той же высотой 0,9, то есть в (0,9; 0,9), и складка пройдёт посередине, по линии x = 0,55. Эту операцию в начале 2000-х заново открыл Косиро Хатори, хотя Жак Жюстен перечислил её ещё в 1980-х; она последняя из семи.',
      'A fold perpendicular to the bottom edge moves P horizontally. On the diagonal P lands at the same height 0.9, at (0.9, 0.9), and the fold runs halfway, along x = 0.55. Koshiro Hatori rediscovered this operation in the early 2000s, although Jacques Justin had listed it back in the 1980s; it is the last of the seven.',
    ),
    concepts: ['origami.o7'],
    given: { points: { P: [0.2, 0.9] } },
    goal: { kind: 'line', through: [[0.55, 0], [0.55, 1]], label: bi('вертикальная складка, которая кладёт P на диагональ', 'the vertical fold that lays P on the diagonal') },
    reference: [{ op: 'O1', args: ['bl', 'tr'], name: 'diag' }, { op: 'O7', args: ['P', 'diag', 'bottom'] }],
  },
];

// ── Lesson origami.haga: dividing a side ──────────────────────────────────

export const HAGA_TASKS: ConstructTaskDef[] = [
  {
    id: 'origami.c.half',
    level: 1,
    title: bi('Середина нижнего края', 'The middle of the bottom edge'),
    prompt: bi('Отметьте середину нижнего края одной складкой.', 'Mark the middle of the bottom edge with one fold.'),
    explain: bi(
      'Складка, которая кладёт левый нижний угол на правый, вертикальна и проходит посередине. Её пересечение с нижним краем и есть середина. Тот же результат дают О3, положив левый край на правый, и любой из двух способов засчитывается.',
      'The fold that lays the bottom left corner on the bottom right one is vertical and runs through the middle. Where it meets the bottom edge is the midpoint. O3, laying the left edge on the right one, gives the same, and either way counts.',
    ),
    concepts: ['origami.o2', 'origami.o3'],
    goal: { kind: 'point', at: [0.5, 0], label: bi('середина нижнего края', 'the middle of the bottom edge') },
    reference: [{ op: 'O2', args: ['bl', 'br'] }],
  },
  {
    id: 'origami.c.quarters',
    level: 1,
    title: bi('Четверти нижнего края', 'Quarters of the bottom edge'),
    prompt: bi('Разделите нижний край на четыре равные части: нужны все три точки деления.', 'Divide the bottom edge into four equal parts: all three division points are needed.'),
    hints: [bi('Сначала середина, потом каждую половину снова пополам: положите край на среднюю складку.', 'First the middle, then halve each half again: lay an edge on the middle crease.')],
    explain: bi(
      'Деление пополам повторяется сколько угодно раз, поэтому на 2, 4, 8 и на любую другую степень двойки сторону делят одними складками «край к краю» и «край к складке». Трудности начинаются с нечётных чисел, и о них следующие задачи.',
      'Halving repeats as often as you like, so sides are divided into 2, 4, 8 and any power of two with «edge to edge» and «edge to crease» folds alone. Odd numbers are where the difficulty starts, and the next tasks are about them.',
    ),
    concepts: ['origami.o2', 'origami.o3'],
    goal: { kind: 'points', at: [[0.25, 0], [0.5, 0], [0.75, 0]], label: bi('три точки деления нижнего края на четверти', 'the three points dividing the bottom edge into quarters') },
    reference: [{ op: 'O2', args: ['bl', 'br'], name: 'mid' }, { op: 'O3', args: ['left', 'mid'] }, { op: 'O3', args: ['right', 'mid'] }],
  },
  {
    id: 'origami.c.eighths',
    level: 1,
    title: bi('Одна восьмая высоты', 'One eighth of the height'),
    prompt: bi('Отметьте на левом крае точку на высоте 1/8 от нижнего края за три складки.', 'Mark the point at height 1/8 above the bottom edge on the left edge in three folds.'),
    explain: bi(
      'Три деления пополам дают 1/2, 1/4 и 1/8. Можно начать с горизонтальной средней линии, положив нижний край на верхний, а можно совместить левый нижний угол с левым верхним: обе складки одинаковы, и обе последовательности засчитываются.',
      'Three halvings give 1/2, 1/4 and 1/8. You can start with the horizontal middle line by laying the bottom edge on the top one, or bring the bottom left corner onto the top left one: both folds are the same, and both sequences count.',
    ),
    concepts: ['origami.o2', 'origami.o3'],
    goal: { kind: 'point', at: [0, 1 / 8], label: bi('точка на левом крае на высоте 1/8', 'the point on the left edge at height 1/8') },
    reference: [{ op: 'O2', args: ['bl', 'tl'], name: 'h2' }, { op: 'O3', args: ['bottom', 'h2'], name: 'h4' }, { op: 'O3', args: ['bottom', 'h4'] }],
  },
  {
    id: 'origami.c.haga-point',
    level: 2,
    title: bi('Точка Хаги одними складками', 'Haga’s point by folds alone'),
    prompt: bi(
      'Складка Хаги кладёт правый нижний угол на середину верхнего края, и сложенный нижний край пересекает левый край на высоте 1/3. В построении можно только складывать и разворачивать, поэтому найдите ту же точку пересечением складок: диагонали из левого верхнего угла в правый нижний и линии из правого верхнего угла к середине нижнего края.',
      'Haga’s fold lays the bottom right corner on the middle of the top edge, and the folded bottom edge crosses the left edge at height 1/3. A construction may only fold and unfold, so find the same point as a crossing of folds: the diagonal from the top left corner to the bottom right one and the line from the top right corner to the middle of the bottom edge.',
    ),
    hints: [
      bi('Середину нижнего края даёт вертикальная средняя линия.', 'The vertical middle line gives the middle of the bottom edge.'),
      bi('Две складки пересекаются в точке (2/3; 1/3). Осталось перенести её высоту на левый край перпендикуляром.', 'The two folds cross at (2/3, 1/3). It remains to carry its height to the left edge with a perpendicular.'),
    ],
    explain: bi(
      'Диагональ — это линия y = 1 − x, а линия из (1; 1) в (1/2; 0) проходит через точки (1 − t/2; 1 − t). Они встречаются, когда 1 − t = t/2, то есть при t = 2/3, в точке (2/3; 1/3). Горизонтальная складка через неё отмечает на левом крае высоту 1/3, ту же, что даёт складка Хаги: по его теореме точка лежит на расстоянии 2x/(1 + x) от левого верхнего угла, где x — расстояние от середины верхнего края до правого верхнего угла, а при x = 1/2 это 2/3.',
      'The diagonal is the line y = 1 − x, and the line from (1, 1) to (1/2, 0) passes through the points (1 − t/2, 1 − t). They meet when 1 − t = t/2, that is at t = 2/3, at (2/3, 1/3). A horizontal fold through that point marks height 1/3 on the left edge, the same as Haga’s fold: by his theorem the point lies 2x/(1 + x) below the top left corner, where x is the distance from the middle of the top edge to the top right corner, and for x = 1/2 that is 2/3.',
    ),
    concepts: ['origami.haga-theorems', 'origami.o1', 'origami.o4'],
    goal: { kind: 'point', at: [0, 1 / 3], label: bi('точка на левом крае на высоте 1/3', 'the point on the left edge at height 1/3') },
    reference: [
      { op: 'O2', args: ['bl', 'br'], name: 'mid' },
      { op: 'O1', args: ['tl', 'br'], name: 'anti' },
      { op: 'O1', args: ['tr', 'x(mid,bottom)'], name: 'haga' },
      { op: 'O4', args: ['x(anti,haga)', 'left'] },
    ],
  },
  {
    id: 'origami.c.thirds',
    level: 2,
    title: bi('Трети нижнего края', 'Thirds of the bottom edge'),
    prompt: bi('Разделите нижний край на три равные части: нужны обе точки деления.', 'Divide the bottom edge into three equal parts: both division points are needed.'),
    hints: [
      bi('Пересечение диагонали из левого нижнего угла в правый верхний с линией из правого нижнего угла к середине верхнего края лежит над точкой 2/3.', 'The crossing of the diagonal from the bottom left corner to the top right one with the line from the bottom right corner to the middle of the top edge lies above the point 2/3.'),
      bi('Когда есть 2/3, точку 1/3 даёт половина отрезка от левого края до неё.', 'Once you have 2/3, the point 1/3 is half of the stretch from the left edge to it.'),
    ],
    explain: bi(
      'Точка (2/3; 2/3), где пересекаются эти две линии, даёт вертикаль x = 2/3, а складка, которая кладёт левый нижний угол на её основание, или складка «левый край к этой вертикали» даёт x = 1/3. Засчитывается любая из них.',
      'The point (2/3, 2/3) where the two lines cross gives the vertical x = 2/3, and the fold that lays the bottom left corner on its foot, or the fold «left edge onto that vertical», gives x = 1/3. Either counts.',
    ),
    concepts: ['origami.haga-theorems'],
    goal: { kind: 'points', at: [[1 / 3, 0], [2 / 3, 0]], label: bi('две точки деления нижнего края на трети', 'the two points dividing the bottom edge into thirds') },
    reference: [
      { op: 'O2', args: ['bl', 'br'], name: 'mid' },
      { op: 'O1', args: ['bl', 'tr'], name: 'diag' },
      { op: 'O1', args: ['br', 'x(mid,top)'], name: 'haga' },
      { op: 'O4', args: ['x(diag,haga)', 'bottom'], name: 'v23' },
      { op: 'O2', args: ['bl', 'x(v23,bottom)'] },
    ],
  },
  {
    id: 'origami.c.sixths',
    level: 3,
    title: bi('Одна шестая высоты', 'One sixth of the height'),
    prompt: bi(
      'Отметьте на левом крае точку на высоте 1/6. Подсказка в устройстве самого числа: шестая — это половина трети.',
      'Mark the point at height 1/6 on the left edge. The number itself is the hint: a sixth is half of a third.',
    ),
    hints: [
      bi('Сложите горизонтальную среднюю линию и диагональ из левого верхнего угла в правый нижний.', 'Fold the horizontal middle line and the diagonal from the top left corner to the bottom right one.'),
      bi('Линия из левого нижнего угла в точку на правом крае на высоте 1/n пересекает эту диагональ на высоте 1/(n + 1).', 'The line from the bottom left corner to the point on the right edge at height 1/n crosses that diagonal at height 1/(n + 1).'),
    ],
    explain: bi(
      'Линия из левого нижнего угла в точку (1; 1/2) — это y = x/2, а диагональ — y = 1 − x. Они пересекаются при x = 2/3, на высоте 1/3. Горизонталь через эту точку переносит треть на правый край, а складка «нижний край к этой горизонтали» делит её пополам и даёт 1/6.',
      'The line from the bottom left corner to (1, 1/2) is y = x/2, and the diagonal is y = 1 − x. They cross at x = 2/3, at height 1/3. A horizontal through that point carries the third to the right edge, and the fold «bottom edge onto that horizontal» halves it and gives 1/6.',
    ),
    concepts: ['origami.haga-theorems'],
    goal: { kind: 'point', at: [0, 1 / 6], label: bi('точка на левом крае на высоте 1/6', 'the point on the left edge at height 1/6') },
    reference: [
      { op: 'O2', args: ['br', 'tr'], name: 'h2' },
      { op: 'O1', args: ['tl', 'br'], name: 'diag' },
      { op: 'O1', args: ['bl', 'x(h2,right)'], name: 'ray' },
      { op: 'O4', args: ['x(diag,ray)', 'right'], name: 'h3' },
      { op: 'O3', args: ['bottom', 'h3'] },
    ],
  },
  {
    id: 'origami.c.fifths',
    level: 3,
    title: bi('Одна пятая высоты', 'One fifth of the height'),
    prompt: bi('Отметьте на левом крае точку на высоте 1/5 не больше чем за пять складок.', 'Mark the point at height 1/5 on the left edge in five folds at most.'),
    hints: [
      bi('Пятая получается из четверти по правилу 1/n → 1/(n + 1).', 'A fifth comes from a quarter by the rule 1/n → 1/(n + 1).'),
      bi('Четверть на правом крае дают два деления пополам.', 'Two halvings give the quarter on the right edge.'),
    ],
    explain: bi(
      'Линия из левого нижнего угла в точку (1; 1/4) — это y = x/4. С диагональю y = 1 − x она встречается при x = 4/5, на высоте 1/5. Горизонталь через эту точку отмечает 1/5 на обоих краях.',
      'The line from the bottom left corner to (1, 1/4) is y = x/4. It meets the diagonal y = 1 − x at x = 4/5, at height 1/5. A horizontal through that point marks 1/5 on both edges.',
    ),
    concepts: ['origami.haga-theorems'],
    goal: { kind: 'point', at: [0, 1 / 5], label: bi('точка на левом крае на высоте 1/5', 'the point on the left edge at height 1/5') },
    reference: [
      { op: 'O2', args: ['br', 'tr'], name: 'h2' },
      { op: 'O3', args: ['bottom', 'h2'], name: 'h4' },
      { op: 'O1', args: ['tl', 'br'], name: 'diag' },
      { op: 'O1', args: ['bl', 'x(h4,right)'], name: 'ray' },
      { op: 'O4', args: ['x(diag,ray)', 'right'] },
    ],
  },
  {
    id: 'origami.c.three-sevenths',
    level: 3,
    title: bi('Три седьмых высоты', 'Three sevenths of the height'),
    prompt: bi(
      'Отметьте на левом крае точку на высоте 3/7. Правило с диагональю работает и для дробей с числителем больше единицы: линия в точку на высоте k/n пересекает диагональ на высоте k/(n + k).',
      'Mark the point at height 3/7 on the left edge. The diagonal rule works for fractions with a numerator above one too: the line to the point at height k/n crosses the diagonal at height k/(n + k).',
    ),
    hints: [bi('Нужна точка на правом крае на высоте 3/4: это половина пути от середины до верхнего края.', 'You need the point on the right edge at height 3/4: it is halfway from the middle to the top edge.')],
    explain: bi(
      'Линия y = 3x/4 встречает диагональ y = 1 − x при x = 4/7, на высоте 3/7. Горизонталь через эту точку отмечает 3/7, и седьмые доли становятся доступны: к остальным седьмым ведут дополнение 4/7 и деления пополам, которые дают 2/7 и 1/7.',
      'The line y = 3x/4 meets the diagonal y = 1 − x at x = 4/7, at height 3/7. A horizontal through that point marks 3/7, and sevenths are within reach: the complement 4/7 and halvings, which give 2/7 and 1/7, lead to the other sevenths.',
    ),
    concepts: ['origami.haga-theorems'],
    goal: { kind: 'point', at: [0, 3 / 7], label: bi('точка на левом крае на высоте 3/7', 'the point on the left edge at height 3/7') },
    reference: [
      { op: 'O2', args: ['br', 'tr'], name: 'h2' },
      { op: 'O3', args: ['top', 'h2'], name: 'h34' },
      { op: 'O1', args: ['tl', 'br'], name: 'diag' },
      { op: 'O1', args: ['bl', 'x(h34,right)'], name: 'ray' },
      { op: 'O4', args: ['x(diag,ray)', 'right'] },
    ],
  },
];

// ── Lesson origami.limits: what O1–O5 share with the compass ──────────────

export const LIMITS_TASKS: ConstructTaskDef[] = [
  {
    id: 'origami.c.sqrt2',
    level: 2,
    title: bi('Отрезок √2 − 1 на правом крае', 'The length √2 − 1 on the right edge'),
    prompt: bi('Отметьте на правом крае точку на высоте √2 − 1 двумя складками.', 'Mark the point at height √2 − 1 on the right edge in two folds.'),
    hints: [bi('Разделите угол в 45° между нижним краем и диагональю пополам.', 'Halve the 45° angle between the bottom edge and the diagonal.')],
    explain: bi(
      'Биссектриса угла между нижним краем и диагональю идёт под углом 22,5°, и на правом крае её высота равна tg 22,5° = √2 − 1. Это квадратичная иррациональность: такие числа строят и циркулем с линейкой, и операциями О1–О5.',
      'The bisector of the angle between the bottom edge and the diagonal runs at 22.5°, and its height at the right edge is tan 22.5° = √2 − 1. This is a quadratic irrational: such numbers are built both with compass and straightedge and with operations O1–O5.',
    ),
    concepts: ['origami.ruler-compass-limits'],
    ops: ['O1', 'O2', 'O3', 'O4', 'O5'],
    goal: { kind: 'point', at: [1, Math.SQRT2 - 1], label: bi('точка на правом крае на высоте √2 − 1', 'the point on the right edge at height √2 − 1') },
    reference: [{ op: 'O1', args: ['bl', 'tr'], name: 'diag' }, { op: 'O3', args: ['bottom', 'diag'] }],
  },
  {
    id: 'origami.c.sqrt3',
    level: 2,
    title: bi('Отрезок 1/√3 на правом крае', 'The length 1/√3 on the right edge'),
    prompt: bi('Отметьте на правом крае точку на высоте 1/√3 = √3/3.', 'Mark the point at height 1/√3 = √3/3 on the right edge.'),
    hints: [bi('Это тангенс угла 30°, а складку под 30° вы уже строили операцией О5.', 'It is the tangent of 30°, and you have already built a 30° fold with operation O5.')],
    explain: bi(
      'Складка под углом 30° через левый нижний угол поднимается на правом крае на tg 30° = 1/√3. В этом построении работает операция О5, которая ищет пересечение окружности с прямой, то есть делает работу циркуля.',
      'A 30° fold through the bottom left corner rises to tan 30° = 1/√3 at the right edge. This construction uses operation O5, which finds where a circle meets a line, that is, does the compass’s job.',
    ),
    concepts: ['origami.ruler-compass-limits'],
    ops: ['O1', 'O2', 'O3', 'O4', 'O5'],
    goal: { kind: 'point', at: [1, 1 / Math.sqrt(3)], label: bi('точка на правом крае на высоте 1/√3', 'the point on the right edge at height 1/√3') },
    reference: [{ op: 'O2', args: ['bl', 'br'], name: 'mid' }, { op: 'O5', args: ['br', 'mid', 'bl'] }],
  },
  {
    id: 'origami.c.golden',
    level: 3,
    title: bi('Золотое сечение', 'The golden ratio'),
    prompt: bi(
      'Отметьте на правом крае точку на высоте (√5 − 1)/2 ≈ 0,618, то есть разделите правый край в золотом сечении.',
      'Mark the point at height (√5 − 1)/2 ≈ 0.618 on the right edge, that is, divide the right edge in the golden ratio.',
    ),
    hints: [
      bi('Проведите линию из левого нижнего угла к середине верхнего края: тангенс её угла с нижним краем равен 2.', 'Draw the line from the bottom left corner to the middle of the top edge: the tangent of its angle with the bottom edge is 2.'),
      bi('Тангенс половины угла с тангенсом 2 равен (√5 − 1)/2.', 'The tangent of half the angle whose tangent is 2 equals (√5 − 1)/2.'),
    ],
    explain: bi(
      'Если tg φ = 2, то sin φ = 2/√5 и cos φ = 1/√5, а tg(φ/2) = sin φ/(1 + cos φ) = 2/(√5 + 1) = (√5 − 1)/2. Складка «нижний край к линии» делит угол φ пополам, и её высота на правом крае и есть золотое сечение.',
      'If tan φ = 2, then sin φ = 2/√5 and cos φ = 1/√5, and tan(φ/2) = sin φ/(1 + cos φ) = 2/(√5 + 1) = (√5 − 1)/2. The fold «bottom edge onto the line» halves the angle φ, and its height at the right edge is the golden ratio.',
    ),
    concepts: ['origami.ruler-compass-limits'],
    ops: ['O1', 'O2', 'O3', 'O4', 'O5'],
    goal: { kind: 'point', at: [1, (Math.sqrt(5) - 1) / 2], label: bi('точка золотого сечения на правом крае', 'the golden-ratio point on the right edge') },
    reference: [{ op: 'O2', args: ['bl', 'br'], name: 'mid' }, { op: 'O1', args: ['bl', 'x(mid,top)'], name: 'ray' }, { op: 'O3', args: ['bottom', 'ray'] }],
  },
];

// ── Lesson origami.trisection: Abe's method ───────────────────────────────

export const TRISECTION_TASKS: ConstructTaskDef[] = [
  {
    id: 'origami.c.abe-75',
    level: 3,
    title: bi('Трисекция угла в 75° по Абэ', 'Trisecting a 75° angle by Abe’s method'),
    prompt: bi(
      'Из левого нижнего угла проведена линия g под углом 75° к нижнему краю, а горизонтальные складки l1 на высоте 1/2 и l2 на высоте 1/4 уже сложены. Сделайте складку Абэ: левый нижний угол на l2, а точку, где l1 встречает левый край, на линию g. Затем проведите через левый нижний угол перпендикуляр к этой складке: он делит угол на три.',
      'A line g runs from the bottom left corner at 75° to the bottom edge, and the horizontal folds l1 at height 1/2 and l2 at height 1/4 are already made. Make Abe’s fold: the bottom left corner onto l2, and the point where l1 meets the left edge onto line g. Then make the fold through the bottom left corner perpendicular to Abe’s fold: it cuts the angle in three.',
    ),
    hints: [
      bi('У операции О6 здесь три решения. Нужное то, при котором точка с l1 ложится на g внутри листа.', 'Operation O6 has three solutions here. You need the one where the point from l1 lands on g inside the sheet.'),
      bi('Перпендикуляр из угла к складке проходит через образ угла, потому что складка — серединный перпендикуляр к отрезку между углом и его образом.', 'The perpendicular from the corner to the fold passes through the corner’s image, because the fold is the perpendicular bisector of the segment between the corner and its image.'),
    ],
    explain: bi(
      'После складки Абэ образ угла O′ лежит на l2, а линия OO′ образует с нижним краем угол 25°, то есть треть от 75°. Доказательство в уроке: три прямоугольных треугольника с общей высотой 1/4 оказываются равными, поэтому делят угол на равные части.',
      'After Abe’s fold the corner’s image O′ lies on l2, and the line OO′ makes 25° with the bottom edge, exactly a third of 75°. The proof is in the lesson: three right triangles with the common height 1/4 turn out to be congruent, so they split the angle into equal parts.',
    ),
    concepts: ['origami.angle-trisection', 'origami.o6'],
    given: ABE(75),
    goal: { kind: 'line', through: ray(25), label: bi('складка через левый нижний угол под углом 25°', 'the fold through the bottom left corner at 25°') },
    reference: [{ op: 'O6', args: ['bl', 'l2', 'x(l1,left)', 'g'], pick: 1, name: 'abe' }, { op: 'O4', args: ['bl', 'abe'] }],
  },
  {
    id: 'origami.c.abe-60',
    level: 4,
    title: bi('Угол в 20°, которого нет у циркуля', 'The 20° angle the compass cannot give'),
    prompt: bi(
      'Из левого нижнего угла проведена линия g под углом 60°. Постройте складку под углом 20° через левый нижний угол: сами сложите l1 и l2, затем выполните складку Абэ и проведите перпендикуляр.',
      'A line g runs from the bottom left corner at 60°. Build the fold through the bottom left corner at 20°: make l1 and l2 yourself, then make Abe’s fold and the perpendicular.',
    ),
    hints: [bi('l1 — горизонтальная средняя линия, l2 — середина между нижним краем и l1. Высоты здесь не важны, важно только, что l2 посередине.', 'l1 is the horizontal middle line, l2 halfway between the bottom edge and l1. The heights do not matter here; what matters is that l2 is halfway.')],
    explain: bi(
      'Угол в 60° строится циркулем и линейкой, а угол в 20° — нет: Ванцель в 1837 году доказал, что cos 20° — корень неприводимого кубического уравнения 8x³ − 6x − 1 = 0, а циркуль и линейка решают только квадратные. Складка Абэ решает это кубическое уравнение одним движением.',
      'A 60° angle is built with compass and straightedge, but a 20° angle is not: Wantzel proved in 1837 that cos 20° is a root of the irreducible cubic 8x³ − 6x − 1 = 0, while compass and straightedge solve only quadratics. Abe’s fold solves that cubic in one move.',
    ),
    concepts: ['origami.angle-trisection', 'origami.ruler-compass-limits'],
    given: { lines: { g: ray(60) } },
    goal: { kind: 'line', through: ray(20), label: bi('складка через левый нижний угол под углом 20°', 'the fold through the bottom left corner at 20°') },
    reference: [
      { op: 'O2', args: ['bl', 'tl'], name: 'l1' },
      { op: 'O3', args: ['bottom', 'l1'], name: 'l2' },
      { op: 'O6', args: ['bl', 'l2', 'x(l1,left)', 'g'], pick: 1, name: 'abe' },
      { op: 'O4', args: ['bl', 'abe'] },
    ],
  },
  {
    id: 'origami.c.abe-54-second',
    level: 4,
    title: bi('Вторая линия трисекции', 'The second trisecting line'),
    prompt: bi(
      'Линия g идёт из левого нижнего угла под углом 54°. Постройте вторую линию трисекции, под углом 36°: сначала первую, под 18°, по Абэ, затем одной складкой ту, что между ней и g.',
      'Line g runs from the bottom left corner at 54°. Build the second trisecting line, at 36°: first the one at 18° by Abe’s method, then, with one fold, the one between it and g.',
    ),
    hints: [bi('Линия под 36° — биссектриса угла между линией под 18° и линией g.', 'The 36° line is the bisector of the angle between the 18° line and line g.')],
    explain: bi(
      'Когда угол θ уже разделён на θ/3 и 2θ/3, вторая линия трисекции — это биссектриса угла между первой линией и g, её даёт операция О3. Тот же угол в 36° — центральный угол правильного десятиугольника, а его половина в 18° даёт точку пятиугольника.',
      'Once the angle θ is split into θ/3 and 2θ/3, the second trisecting line is the bisector of the angle between the first line and g, and operation O3 gives it. The same 36° angle is the central angle of a regular decagon, and its half, 18°, gives a point of a pentagon.',
    ),
    concepts: ['origami.angle-trisection'],
    given: { lines: { g: ray(54) } },
    goal: { kind: 'line', through: ray(36), label: bi('складка через левый нижний угол под углом 36°', 'the fold through the bottom left corner at 36°') },
    reference: [
      { op: 'O2', args: ['bl', 'tl'], name: 'l1' },
      { op: 'O3', args: ['bottom', 'l1'], name: 'l2' },
      { op: 'O6', args: ['bl', 'l2', 'x(l1,left)', 'g'], pick: 1, name: 'abe' },
      { op: 'O4', args: ['bl', 'abe'], name: 't1' },
      { op: 'O3', args: ['t1', 'g'] },
    ],
  },
];

// ── Lesson origami.cube-root: Messer's method ─────────────────────────────

const MESSER_C = 1 / (1 + CBRT2);

export const CUBE_TASKS: ConstructTaskDef[] = [
  {
    id: 'origami.c.messer',
    level: 3,
    title: bi('Складка Мессера', 'Messer’s fold'),
    prompt: bi(
      'Лист уже разделён горизонтальными складками t1 и t2 на три полосы. Сложите его так, чтобы правый нижний угол лёг на левый край, а точка, где t1 встречает правый край, легла на t2. Затем отметьте, куда пришёл угол: проведите через правый нижний угол перпендикуляр к складке.',
      'The sheet is already divided by the horizontal folds t1 and t2 into three strips. Fold it so that the bottom right corner lands on the left edge and the point where t1 meets the right edge lands on t2. Then mark where the corner went: make the fold through the bottom right corner perpendicular to the first fold.',
    ),
    hints: [bi('Образ угла лежит на перпендикуляре из угла к складке и на левом крае.', 'The corner’s image lies on the perpendicular from the corner to the fold and on the left edge.')],
    explain: bi(
      'Угол делит левый край на две части, и верхняя в ∛2 раз длиннее нижней. Эту пропорцию нашёл Петер Мессер в 1986 году; она решает древнюю задачу удвоения куба, потому что ребро куба вдвое большего объёма в ∛2 раз длиннее исходного.',
      'The corner divides the left edge into two parts, and the upper one is ∛2 times as long as the lower one. Peter Messer found this proportion in 1986; it solves the ancient problem of doubling the cube, because the edge of a cube of twice the volume is ∛2 times the original edge.',
    ),
    concepts: ['origami.doubling-cube', 'origami.o6'],
    given: { lines: { t1: hline(1 / 3), t2: hline(2 / 3) } },
    goal: { kind: 'point', at: [0, MESSER_C], label: bi('точка на левом крае, которая делит его в отношении ∛2 : 1', 'the point on the left edge that divides it in the ratio ∛2 : 1') },
    reference: [{ op: 'O6', args: ['br', 'left', 'x(t1,right)', 't2'], pick: 0, name: 'messer' }, { op: 'O4', args: ['br', 'messer'] }],
  },
  {
    id: 'origami.c.messer-full',
    level: 5,
    title: bi('Удвоение куба с чистого листа', 'Doubling the cube from a blank sheet'),
    prompt: bi(
      'Повторите построение Мессера на чистом листе: сначала разделите его по высоте на трети одними складками, затем выполните складку Мессера и отметьте точку на левом крае.',
      'Repeat Messer’s construction on a blank sheet: first divide its height into thirds with folds alone, then make Messer’s fold and mark the point on the left edge.',
    ),
    hints: [
      bi('Высоту 2/3 даёт пересечение диагонали из левого нижнего угла с линией из правого нижнего угла к середине верхнего края, как в уроке о делении сторон.', 'The crossing of the diagonal from the bottom left corner with the line from the bottom right corner to the middle of the top edge gives the height 2/3, as in the lesson on dividing sides.'),
      bi('Высота 1/3 — половина от 2/3: совместите левый нижний угол с точкой 2/3 на левом крае.', 'The height 1/3 is half of 2/3: bring the bottom left corner onto the point 2/3 on the left edge.'),
    ],
    explain: bi(
      'Подготовка занимает пять складок, сама складка Мессера одну, а отметка образа угла ещё одну. Так из квадрата без измерений получается отрезок, длину которого нельзя построить циркулем и линейкой.',
      'The preparation takes five folds, Messer’s fold itself one, and marking the corner’s image one more. So, from a square and without measuring, you get a length that compass and straightedge cannot construct.',
    ),
    concepts: ['origami.doubling-cube', 'origami.haga-theorems'],
    goal: { kind: 'point', at: [0, MESSER_C], label: bi('точка на левом крае, которая делит его в отношении ∛2 : 1', 'the point on the left edge that divides it in the ratio ∛2 : 1') },
    reference: [
      { op: 'O2', args: ['bl', 'br'], name: 'mid' },
      { op: 'O1', args: ['bl', 'tr'], name: 'diag' },
      { op: 'O1', args: ['br', 'x(mid,top)'], name: 'haga' },
      { op: 'O4', args: ['x(diag,haga)', 'left'], name: 't2' },
      { op: 'O2', args: ['bl', 'x(t2,left)'], name: 't1' },
      { op: 'O6', args: ['br', 'left', 'x(t1,right)', 't2'], pick: 0, name: 'messer' },
      { op: 'O4', args: ['br', 'messer'] },
    ],
  },
];

// ── Lesson origami.beloch: O6 solves cubic equations ──────────────────────

const lillTask = (
  id: string,
  level: 3 | 4,
  frame: ReturnType<typeof lill>,
  root: number,
  pick: number,
  eq: string,
  rootName: { ru: string; en: string },
  explain: { ru: string; en: string },
): ConstructTaskDef => ({
  id,
  level,
  title: bi(`Корень уравнения ${eq}`, `A root of ${eq}`),
  prompt: bi(
    `На листе начерчен путь Лилля для уравнения ${eq}: он начинается в точке O и кончается в точке T, линия a продолжает его второй отрезок, линия b третий. Линии L1 и L2 проведены так, как требует складка Белох. Сложите лист так, чтобы O лёг на L1, а T на L2, и отметьте точку, где складка пересекает линию a: расстояние от неё до уровня начала пути O, делённое на длину первого отрезка пути, даёт ${rootName.ru}.`,
    `Lill’s path for ${eq} is drawn on the sheet: it starts at point O and ends at point T, line a extends its second segment and line b its third. Lines L1 and L2 are drawn as Beloch’s fold requires. Fold the sheet so that O lands on L1 and T on L2, and mark the point where the fold crosses line a: how far it lies below the start O, measured in lengths of the path’s first segment, gives ${rootName.en}.`,
  ),
  hints: [
    bi('Это одна складка операции О6; её пересечение с линией a движок отмечает сам.', 'This is one O6 fold; the engine marks its crossing with line a by itself.'),
    bi('Если решений несколько, у каждого свой корень: выберите тот, при котором точка на линии a даёт нужный корень.', 'If there are several solutions, each has its own root: choose the one whose point on line a gives the root you need.'),
  ],
  explain: bi(explain.ru, explain.en),
  concepts: ['origami.beloch-fold', 'origami.lill-method', 'origami.cubic-equation'],
  given: frame.given,
  goal: { kind: 'point', at: frame.R1(root), label: bi('точка пересечения складки с линией a', 'the point where the fold crosses line a') },
  reference: [{ op: 'O6', args: ['O', 'L1', 'T', 'L2'], pick, name: 'beloch' }],
});

export const BELOCH_TASKS: ConstructTaskDef[] = [
  lillTask('origami.c.lill-cbrt2', 3, LILL_CBRT2, CBRT2, 0, 'x³ − 2 = 0', { ru: 'кубический корень из двух', en: 'the cube root of two' }, {
    ru: 'У уравнения x³ − 2 = 0 один вещественный корень, ∛2, и складка Белох здесь единственная. Это второе решение удвоения куба, независимое от способа Мессера: оба опираются на операцию О6.',
    en: 'The equation x³ − 2 = 0 has one real root, ∛2, and Beloch’s fold is the only one here. This is a second solution of doubling the cube, independent of Messer’s method: both rest on operation O6.',
  }),
  lillTask('origami.c.lill-trisect-big', 3, LILL_TRI, 2 * Math.cos(40 * D), 0, 'x³ − 3x + 1 = 0', { ru: 'наибольший корень', en: 'the largest root' }, {
    ru: 'Корни уравнения x³ − 3x + 1 = 0 — числа 2cos 40°, 2cos 80° и 2cos 160°, поэтому оно и есть задача трисекции угла в 120°. Наибольший корень, 2cos 40° ≈ 1,532, даёт одна из трёх складок Белох, и узнать её можно по точке на линии a.',
    en: 'The roots of x³ − 3x + 1 = 0 are 2cos 40°, 2cos 80° and 2cos 160°, so the equation is the trisection of a 120° angle. The largest root, 2cos 40° ≈ 1.532, comes from one of the three Beloch folds; which one shows in the point on line a.',
  }),
  lillTask('origami.c.lill-trisect-mid', 4, LILL_TRI, 2 * Math.cos(80 * D), 1, 'x³ − 3x + 1 = 0', { ru: 'средний корень', en: 'the middle root' }, {
    ru: 'Та же пара точек и линий допускает три складки, по одной на каждый корень. Средний корень равен 2cos 80° ≈ 0,347; выбирая другую складку, вы выбираете другой корень того же уравнения.',
    en: 'The same pair of points and lines allows three folds, one for each root. The middle root is 2cos 80° ≈ 0.347; choosing another fold, you choose another root of the same equation.',
  }),
  lillTask('origami.c.lill-plastic', 4, LILL_PLASTIC, PLASTIC, 0, 'x³ − x − 1 = 0', { ru: 'пластическое число', en: 'the plastic number' }, {
    ru: 'Единственный вещественный корень уравнения x³ − x − 1 = 0 называют пластическим числом, он примерно равен 1,3247. Циркулем и линейкой его не построить, а складкой Белох — одним движением.',
    en: 'The one real root of x³ − x − 1 = 0 is called the plastic number, about 1.3247. Compass and straightedge cannot construct it, and Beloch’s fold gives it in one move.',
  }),
];

// ── Lesson origami.heptagon ───────────────────────────────────────────────

export const HEPTAGON_TASKS: ConstructTaskDef[] = [
  lillTask('origami.c.hept-root', 4, LILL_HEPT, HEPT, 0, 'x³ + x² − 2x − 1 = 0', { ru: 'число 2cos(2π/7)', en: 'the number 2cos(2π/7)' }, {
    ru: 'Корни уравнения x³ + x² − 2x − 1 = 0 — числа 2cos(2π/7), 2cos(4π/7) и 2cos(6π/7). Наибольший из них, примерно 1,247, задаёт вершину правильного семиугольника, соседнюю с A.',
    en: 'The roots of x³ + x² − 2x − 1 = 0 are 2cos(2π/7), 2cos(4π/7) and 2cos(6π/7). The largest, about 1.247, sets the vertex of the regular heptagon next to A.',
  }),
  {
    id: 'origami.c.hept-vertex',
    level: 4,
    title: bi('Вершина семиугольника по отметке косинуса', 'A heptagon vertex from the cosine mark'),
    prompt: bi(
      'Центр семиугольника C и его вершина A отмечены, а вертикальная складка m проведена на расстоянии ρ·cos(2π/7) правее центра, где ρ — расстояние от C до A. Найдите соседнюю вершину над A: сложите лист через C так, чтобы A лёг на m, и отметьте, куда пришла точка A.',
      'The heptagon’s centre C and its vertex A are marked, and the vertical fold m lies ρ·cos(2π/7) to the right of the centre, where ρ is the distance from C to A. Find the next vertex above A: fold the sheet through C so that A lands on m, and mark where A went.',
    ),
    hints: [bi('Складка через C сохраняет расстояние до C, поэтому образ A лежит на окружности семиугольника. Образ отмечает перпендикуляр из A к складке.', 'A fold through C keeps the distance to C, so the image of A lies on the heptagon’s circle. The perpendicular from A to the fold marks the image.')],
    explain: bi(
      'Образ A лежит на m и на расстоянии ρ от центра, поэтому его координаты — C + ρ(cos(2π/7); sin(2π/7)). Это и есть следующая вершина. Повторяя тот же приём с новой вершиной, можно обойти весь семиугольник.',
      'The image of A lies on m and at distance ρ from the centre, so it is C + ρ(cos(2π/7), sin(2π/7)). That is the next vertex. Repeating the move from the new vertex walks round the whole heptagon.',
    ),
    concepts: ['origami.heptagon', 'origami.o5'],
    given: { points: { C: HC, A: HA }, lines: { m: vline(HC[0] + HR * Math.cos((2 * Math.PI) / 7)) } },
    goal: { kind: 'point', at: HV1, label: bi('вторая вершина семиугольника', 'the second vertex of the heptagon') },
    reference: [{ op: 'O5', args: ['A', 'm', 'C'], pick: 0, name: 'turn' }, { op: 'O4', args: ['A', 'turn'] }],
  },
  {
    id: 'origami.c.hept-from-root',
    level: 5,
    title: bi('Вершина семиугольника по корню уравнения', 'A heptagon vertex from the root of the equation'),
    prompt: bi(
      'Центр C и вершина A отмечены, а вертикальная складка r проведена на расстоянии ρ·2cos(2π/7) правее центра: это корень уравнения, отложенный в масштабе ρ. Получите из неё отметку косинуса и найдите вершину над A.',
      'The centre C and the vertex A are marked, and the vertical fold r lies ρ·2cos(2π/7) to the right of the centre: it is the root of the equation laid off at scale ρ. Get the cosine mark from it and find the vertex above A.',
    ),
    hints: [
      bi('Корень вдвое больше косинуса: нужна вертикаль посередине между центром и r.', 'The root is twice the cosine: you need the vertical halfway between the centre and r.'),
      bi('Вертикаль через центр даёт О4, середину между двумя вертикалями — О3.', 'O4 gives the vertical through the centre, and O3 gives the one halfway between two verticals.'),
    ],
    explain: bi(
      'Четыре складки замыкают путь от уравнения к фигуре: вертикаль через центр, середина между ней и корнем, складка через центр, которая кладёт A на эту середину, и перпендикуляр, отмечающий образ A. По теореме Гаусса — Ванцеля правильный семиугольник циркулем и линейкой не построить, а бумаге хватает одной кубической складки.',
      'Four folds close the path from the equation to the figure: the vertical through the centre, the line halfway between it and the root, the fold through the centre that lays A on that line, and the perpendicular that marks the image of A. By the Gauss–Wantzel theorem compass and straightedge cannot construct the regular heptagon, while paper needs one cubic fold.',
    ),
    concepts: ['origami.heptagon'],
    given: { points: { C: HC, A: HA }, lines: { r: vline(HC[0] + HR * HEPT) } },
    goal: { kind: 'point', at: HV1, label: bi('вторая вершина семиугольника', 'the second vertex of the heptagon') },
    reference: [
      { op: 'O4', args: ['C', 'bottom'], name: 'axis' },
      { op: 'O3', args: ['axis', 'r'], name: 'm' },
      { op: 'O5', args: ['A', 'm', 'C'], pick: 0, name: 'turn' },
      { op: 'O4', args: ['A', 'turn'] },
    ],
  },
];

// ── Lesson origami.m13.practice ───────────────────────────────────────────

export const PRACTICE_TASKS: ConstructTaskDef[] = [
  {
    id: 'origami.c.centre',
    level: 1,
    title: bi('Центр квадрата за две складки', 'The centre of the square in two folds'),
    prompt: bi('Отметьте центр квадрата двумя складками.', 'Mark the centre of the square in two folds.'),
    explain: bi(
      'Центр — пересечение любых двух из четырёх линий симметрии квадрата: двух диагоналей или двух средних линий. Засчитывается любая пара.',
      'The centre is where any two of the square’s four lines of symmetry cross: the two diagonals or the two middle lines. Any pair counts.',
    ),
    concepts: ['origami.o1', 'origami.o2'],
    goal: { kind: 'point', at: [0.5, 0.5], label: bi('центр квадрата', 'the centre of the square') },
    reference: [{ op: 'O1', args: ['bl', 'tr'] }, { op: 'O1', args: ['br', 'tl'] }],
  },
  {
    id: 'origami.c.equilateral',
    level: 2,
    title: bi('Вершина равностороннего треугольника', 'The apex of an equilateral triangle'),
    prompt: bi(
      'Отметьте вершину равностороннего треугольника, основание которого — нижний край квадрата.',
      'Mark the apex of the equilateral triangle whose base is the bottom edge of the square.',
    ),
    hints: [bi('Вершина лежит на вертикальной средней линии на расстоянии 1 от нижних углов.', 'The apex lies on the vertical middle line at distance 1 from the bottom corners.')],
    explain: bi(
      'Операция О5 кладёт правый нижний угол на среднюю линию складкой через левый нижний угол, и образ угла оказывается в точке (1/2; √3/2). Перпендикуляр из угла к складке отмечает этот образ на средней линии.',
      'Operation O5 lays the bottom right corner on the middle line with a fold through the bottom left corner, and the corner’s image lands at (1/2, √3/2). The perpendicular from the corner to the fold marks that image on the middle line.',
    ),
    concepts: ['origami.o5', 'origami.o4'],
    goal: { kind: 'point', at: [0.5, Math.sqrt(3) / 2], label: bi('вершина равностороннего треугольника', 'the apex of the equilateral triangle') },
    reference: [{ op: 'O2', args: ['bl', 'br'], name: 'mid' }, { op: 'O5', args: ['br', 'mid', 'bl'], name: 'f30' }, { op: 'O4', args: ['br', 'f30'] }],
  },
  {
    id: 'origami.c.third-third',
    level: 2,
    title: bi('Точка (1/3; 1/3)', 'The point (1/3, 1/3)'),
    prompt: bi('Отметьте точку диагонали, которая отстоит на треть от левого и от нижнего края.', 'Mark the point of the diagonal that lies a third away from the left and the bottom edge.'),
    hints: [bi('Пересеките диагональ из левого нижнего угла с линией из левого верхнего угла к середине нижнего края.', 'Cross the diagonal from the bottom left corner with the line from the top left corner to the middle of the bottom edge.')],
    explain: bi(
      'Линия из (0; 1) в (1/2; 0) проходит через точки (t/2; 1 − t), а на диагонали y = x, поэтому t/2 = 1 − t и t = 2/3. Точка пересечения — (1/3; 1/3).',
      'The line from (0, 1) to (1/2, 0) passes through the points (t/2, 1 − t), and on the diagonal y = x, so t/2 = 1 − t and t = 2/3. The crossing is (1/3, 1/3).',
    ),
    concepts: ['origami.haga-theorems'],
    goal: { kind: 'point', at: [1 / 3, 1 / 3], label: bi('точка (1/3; 1/3)', 'the point (1/3, 1/3)') },
    reference: [{ op: 'O2', args: ['bl', 'br'], name: 'mid' }, { op: 'O1', args: ['bl', 'tr'] }, { op: 'O1', args: ['tl', 'x(mid,bottom)'] }],
  },
  {
    id: 'origami.c.fifteen',
    level: 2,
    title: bi('Складка под углом 15°', 'A fold at 15°'),
    prompt: bi('Постройте складку через левый нижний угол под углом 15° к нижнему краю.', 'Build a fold through the bottom left corner at 15° to the bottom edge.'),
    hints: [bi('15° — половина от 30°.', '15° is half of 30°.')],
    explain: bi(
      'Сначала складка под 30° операцией О5, затем биссектриса угла между ней и нижним краем операцией О3. Другие пути к той же складке тоже засчитываются.',
      'First the 30° fold with operation O5, then the bisector of the angle between it and the bottom edge with operation O3. Other routes to the same fold count as well.',
    ),
    concepts: ['origami.o5', 'origami.o3'],
    goal: { kind: 'line', through: ray(15), label: bi('складка через левый нижний угол под углом 15°', 'the fold through the bottom left corner at 15°') },
    reference: [{ op: 'O2', args: ['bl', 'br'], name: 'mid' }, { op: 'O5', args: ['br', 'mid', 'bl'], name: 'f30' }, { op: 'O3', args: ['bottom', 'f30'] }],
  },
  {
    id: 'origami.c.octagon',
    level: 2,
    title: bi('Срез угла для правильного восьмиугольника', 'The corner cut of a regular octagon'),
    prompt: bi(
      'Отметьте на нижнем крае точку на расстоянии √2 − 1 от левого нижнего угла: если срезать все углы квадрата по таким точкам, выйдет правильный восьмиугольник. Хватит двух складок.',
      'Mark the point on the bottom edge at distance √2 − 1 from the bottom left corner: cutting every corner of the square at such points gives a regular octagon. Two folds are enough.',
    ),
    hints: [bi('Положите левый край на диагональ из левого верхнего угла в правый нижний.', 'Lay the left edge on the diagonal from the top left corner to the bottom right one.')],
    explain: bi(
      'Биссектриса угла в 45° между левым краем и диагональю выходит из левого верхнего угла и пересекает нижний край в точке x = tg 22,5° = √2 − 1.',
      'The bisector of the 45° angle between the left edge and the diagonal leaves the top left corner and meets the bottom edge at x = tan 22.5° = √2 − 1.',
    ),
    concepts: ['origami.o3'],
    goal: { kind: 'point', at: [Math.SQRT2 - 1, 0], label: bi('точка на нижнем крае на расстоянии √2 − 1 от угла', 'the point on the bottom edge at distance √2 − 1 from the corner') },
    reference: [{ op: 'O1', args: ['tl', 'br'], name: 'diag' }, { op: 'O3', args: ['left', 'diag'] }],
  },
  {
    id: 'origami.c.two-fifths',
    level: 4,
    title: bi('Две пятых высоты', 'Two fifths of the height'),
    prompt: bi('Отметьте на левом крае точку на высоте 2/5.', 'Mark the point at height 2/5 on the left edge.'),
    hints: [
      bi('По правилу k/n → k/(n + k) из 2/3 получается 2/5.', 'By the rule k/n → k/(n + k), 2/3 gives 2/5.'),
      bi('Высоту 2/3 на правом крае даёт пересечение диагонали из левого нижнего угла с линией из правого нижнего угла к середине верхнего края.', 'The crossing of the diagonal from the bottom left corner with the line from the bottom right corner to the middle of the top edge gives the height 2/3 on the right edge.'),
    ],
    explain: bi(
      'Сначала точка (2/3; 2/3) и горизонталь через неё, затем линия из левого нижнего угла в точку (1; 2/3), то есть y = 2x/3. С диагональю y = 1 − x она встречается при x = 3/5, на высоте 2/5.',
      'First the point (2/3, 2/3) and the horizontal through it, then the line from the bottom left corner to (1, 2/3), that is y = 2x/3. It meets the diagonal y = 1 − x at x = 3/5, at height 2/5.',
    ),
    concepts: ['origami.haga-theorems'],
    goal: { kind: 'point', at: [0, 2 / 5], label: bi('точка на левом крае на высоте 2/5', 'the point on the left edge at height 2/5') },
    reference: [
      { op: 'O2', args: ['bl', 'br'], name: 'mid' },
      { op: 'O1', args: ['bl', 'tr'], name: 'diag' },
      { op: 'O1', args: ['br', 'x(mid,top)'], name: 'haga' },
      { op: 'O4', args: ['x(diag,haga)', 'right'], name: 'h23' },
      { op: 'O1', args: ['tl', 'br'], name: 'anti' },
      { op: 'O1', args: ['bl', 'x(h23,right)'], name: 'ray' },
      { op: 'O4', args: ['x(anti,ray)', 'left'] },
    ],
  },
];

// ── The module exam: pools of variants ────────────────────────────────────

export const EXAM_TASKS: ConstructTaskDef[] = [
  {
    id: 'origami.c.exam-quarter-a',
    level: 2,
    title: bi('Точка (1/4; 1/4)', 'The point (1/4, 1/4)'),
    prompt: bi('Отметьте точку (1/4; 1/4) не больше чем за три складки.', 'Mark the point (1/4, 1/4) in three folds at most.'),
    explain: bi('Вертикаль x = 1/4 дают два деления пополам, а диагональ y = x пересекает её в нужной точке.', 'Two halvings give the vertical x = 1/4, and the diagonal y = x crosses it at the point.'),
    concepts: ['origami.huzita-justin'],
    goal: { kind: 'point', at: [0.25, 0.25], label: bi('точка (1/4; 1/4)', 'the point (1/4, 1/4)') },
    reference: [{ op: 'O2', args: ['bl', 'br'], name: 'mid' }, { op: 'O3', args: ['left', 'mid'] }, { op: 'O1', args: ['bl', 'tr'] }],
  },
  {
    id: 'origami.c.exam-quarter-b',
    level: 2,
    title: bi('Точка (3/4; 1/4)', 'The point (3/4, 1/4)'),
    prompt: bi('Отметьте точку (3/4; 1/4) не больше чем за три складки.', 'Mark the point (3/4, 1/4) in three folds at most.'),
    explain: bi('Вертикаль x = 3/4 дают два деления пополам, а диагональ y = 1 − x пересекает её в нужной точке.', 'Two halvings give the vertical x = 3/4, and the diagonal y = 1 − x crosses it at the point.'),
    concepts: ['origami.huzita-justin'],
    goal: { kind: 'point', at: [0.75, 0.25], label: bi('точка (3/4; 1/4)', 'the point (3/4, 1/4)') },
    reference: [{ op: 'O2', args: ['bl', 'br'], name: 'mid' }, { op: 'O3', args: ['right', 'mid'] }, { op: 'O1', args: ['tl', 'br'] }],
  },
  {
    id: 'origami.c.exam-abe-66',
    level: 3,
    title: bi('Трисекция угла в 66°', 'Trisecting a 66° angle'),
    prompt: bi(
      'Линия g идёт из левого нижнего угла под углом 66°, складки l1 на высоте 1/2 и l2 на высоте 1/4 уже сделаны. Постройте складку через левый нижний угол, которая отсекает треть угла у нижнего края.',
      'Line g runs from the bottom left corner at 66°, and the folds l1 at height 1/2 and l2 at height 1/4 are made. Build the fold through the bottom left corner that cuts off a third of the angle next to the bottom edge.',
    ),
    explain: bi('Складка Абэ и перпендикуляр из угла к ней дают линию под 22°.', 'Abe’s fold and the perpendicular from the corner to it give the 22° line.'),
    concepts: ['origami.angle-trisection'],
    given: ABE(66),
    goal: { kind: 'line', through: ray(22), label: bi('складка под углом 22°', 'the fold at 22°') },
    reference: [{ op: 'O6', args: ['bl', 'l2', 'x(l1,left)', 'g'], pick: 1, name: 'abe' }, { op: 'O4', args: ['bl', 'abe'] }],
  },
  {
    id: 'origami.c.exam-abe-48',
    level: 3,
    title: bi('Трисекция угла в 48°', 'Trisecting a 48° angle'),
    prompt: bi(
      'Линия g идёт из левого нижнего угла под углом 48°, складки l1 на высоте 1/2 и l2 на высоте 1/4 уже сделаны. Постройте складку через левый нижний угол, которая отсекает треть угла у нижнего края.',
      'Line g runs from the bottom left corner at 48°, and the folds l1 at height 1/2 and l2 at height 1/4 are made. Build the fold through the bottom left corner that cuts off a third of the angle next to the bottom edge.',
    ),
    explain: bi('Складка Абэ и перпендикуляр из угла к ней дают линию под 16°.', 'Abe’s fold and the perpendicular from the corner to it give the 16° line.'),
    concepts: ['origami.angle-trisection'],
    given: ABE(48),
    goal: { kind: 'line', through: ray(16), label: bi('складка под углом 16°', 'the fold at 16°') },
    reference: [{ op: 'O6', args: ['bl', 'l2', 'x(l1,left)', 'g'], pick: 1, name: 'abe' }, { op: 'O4', args: ['bl', 'abe'] }],
  },
  {
    id: 'origami.c.exam-fifth',
    level: 3,
    title: bi('Одна пятая нижнего края', 'One fifth of the bottom edge'),
    prompt: bi('Отметьте на нижнем крае точку на расстоянии 1/5 от левого нижнего угла.', 'Mark the point on the bottom edge at distance 1/5 from the bottom left corner.'),
    explain: bi(
      'Вертикаль x = 1/4 отмечает на верхнем крае точку (1/4; 1); линия из левого нижнего угла в неё, y = 4x, встречает диагональ y = 1 − x при x = 1/5, и вертикаль через эту точку переносит 1/5 на нижний край.',
      'The vertical x = 1/4 marks the point (1/4, 1) on the top edge; the line from the bottom left corner to it, y = 4x, meets the diagonal y = 1 − x at x = 1/5, and the vertical through that point carries 1/5 to the bottom edge.',
    ),
    concepts: ['origami.haga-theorems'],
    goal: { kind: 'point', at: [0.2, 0], label: bi('точка на нижнем крае на расстоянии 1/5 от угла', 'the point on the bottom edge at distance 1/5 from the corner') },
    reference: [
      { op: 'O2', args: ['bl', 'br'], name: 'mid' },
      { op: 'O3', args: ['left', 'mid'], name: 'v4' },
      { op: 'O1', args: ['tl', 'br'], name: 'diag' },
      { op: 'O1', args: ['bl', 'x(v4,top)'], name: 'ray' },
      { op: 'O4', args: ['x(diag,ray)', 'bottom'] },
    ],
  },
  {
    id: 'origami.c.exam-messer',
    level: 3,
    title: bi('Отрезок для удвоения куба', 'The length for doubling the cube'),
    prompt: bi(
      'Лист разделён по высоте на трети складками t1 и t2. Отметьте на левом крае точку, которая делит его так, что верхняя часть в ∛2 раз длиннее нижней.',
      'The sheet’s height is divided into thirds by the folds t1 and t2. Mark the point on the left edge that divides it so that the upper part is ∛2 times as long as the lower one.',
    ),
    explain: bi('Складка Мессера и перпендикуляр из правого нижнего угла к ней отмечают нужную точку.', 'Messer’s fold and the perpendicular from the bottom right corner to it mark the point.'),
    concepts: ['origami.doubling-cube'],
    given: { lines: { t1: hline(1 / 3), t2: hline(2 / 3) } },
    goal: { kind: 'point', at: [0, MESSER_C], label: bi('точка ∛2 : 1 на левом крае', 'the ∛2 : 1 point on the left edge') },
    reference: [{ op: 'O6', args: ['br', 'left', 'x(t1,right)', 't2'], pick: 0, name: 'messer' }, { op: 'O4', args: ['br', 'messer'] }],
  },
];

/** Every task of the lessons in course order (the exam's variants are separate). */
export const LESSON_TASKS: ConstructTaskDef[] = [...AXIOM_TASKS, ...HAGA_TASKS, ...LIMITS_TASKS, ...TRISECTION_TASKS, ...CUBE_TASKS, ...BELOCH_TASKS, ...HEPTAGON_TASKS, ...PRACTICE_TASKS];
export const M13_TASKS: ConstructTaskDef[] = [...LESSON_TASKS, ...EXAM_TASKS];

/** Other sequences that reach the same goal: the test checks they are accepted too. */
export const ALTERNATIVES: Record<string, ConstructTaskDef['reference']> = {
  'origami.c.o2-corner-to-corner': [{ op: 'O1', args: ['br', 'tl'] }],
  'origami.c.half': [{ op: 'O3', args: ['left', 'right'] }],
  'origami.c.eighths': [{ op: 'O3', args: ['bottom', 'top'], name: 'h2' }, { op: 'O2', args: ['bl', 'x(h2,left)'], name: 'h4' }, { op: 'O2', args: ['bl', 'x(h4,left)'] }],
  'origami.c.thirds': [
    { op: 'O2', args: ['bl', 'br'], name: 'mid' },
    { op: 'O1', args: ['bl', 'tr'], name: 'diag' },
    { op: 'O1', args: ['br', 'x(mid,top)'], name: 'haga' },
    { op: 'O4', args: ['x(diag,haga)', 'bottom'], name: 'v23' },
    { op: 'O3', args: ['left', 'v23'] },
  ],
  'origami.c.centre': [{ op: 'O2', args: ['bl', 'br'] }, { op: 'O2', args: ['bl', 'tl'] }],
  'origami.c.exam-quarter-a': [{ op: 'O2', args: ['bl', 'tl'], name: 'h2' }, { op: 'O3', args: ['bottom', 'h2'] }, { op: 'O1', args: ['bl', 'tr'] }],
};
