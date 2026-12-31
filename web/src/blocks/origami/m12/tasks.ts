// The crease-pattern tasks of module 12 (widget `fold.cp`), by lesson.
// Every pattern is built from angles by the helpers of cp-types.ts. The
// module test (tests/origami-m12.test.ts) proves each task: the reference
// folds, the untouched pattern does not count, the answers of «find» tasks
// are exactly the creases or vertices that repair the pattern, and no two
// creases cross away from a vertex.

import { bi } from '../../../core/i18n';
import { assigns, fromSectors, net, radial, type CpDef, type CpTaskDef } from './cp-types';

const SQRT2_1 = Math.SQRT2 - 1; // tan 22.5°

// ── Patterns shared by several tasks ─────────────────────────────────────

/** The waterbomb base: both diagonals valley, the horizontal midline mountain (seen from the white side). */
export const WATERBOMB: CpDef = radial([0, 45, 135, 180, 225, 315], 'MVVMVV');
/** The preliminary base: the waterbomb vertex turned by 45° with the same assignment; the edge of the sheet makes it a square. */
export const PRELIMINARY: CpDef = radial([0, 45, 90, 180, 225, 270], 'VMVVMV');
/** The kite base: two creases from a corner that lay the two edges onto the diagonal. */
export const KITE: CpDef = { vertices: [[0, 0], [1, SQRT2_1], [SQRT2_1, 1]], creases: [[0, 1, 'V'], [0, 2, 'V']] };
/** The blintz: corners to the centre, creases join the midpoints of the edges. */
export const BLINTZ: CpDef = {
  vertices: [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]],
  creases: [[0, 1, 'V'], [1, 2, 'V'], [2, 3, 'V'], [3, 0, 'V']],
};
/** The cupboard fold: the left and right edges to the vertical midline. */
export const CUPBOARD: CpDef = {
  vertices: [[0.25, 0], [0.25, 1], [0.75, 0], [0.75, 1]],
  creases: [[0, 1, 'V'], [2, 3, 'V']],
};
/** The book fold: the sheet in half. */
export const BOOK: CpDef = { vertices: [[0.5, 0], [0.5, 1]], creases: [[0, 1, 'V']] };

/**
 * A square twist with 45° pleats: a central square of side 1/4, four
 * vertices of degree 4, the square's edges come first in crease order.
 */
export function squareTwist(edges: string, rays: string): CpDef {
  const a = 0.375;
  const b = 0.625;
  const e = assigns(edges);
  const r = assigns(rays);
  return net(
    [
      { at: [a, a], rays: [[135, r[0]], [225, r[1]]] },
      { at: [b, a], rays: [[225, r[2]], [315, r[3]]] },
      { at: [b, b], rays: [[315, r[4]], [45, r[5]]] },
      { at: [a, b], rays: [[45, r[6]], [135, r[7]]] },
    ],
    [[0, 1, e[0]], [1, 2, e[1]], [2, 3, e[2]], [3, 0, e[3]]],
  );
}

/**
 * A Miura-ori fragment: three vertical lines x = 1/4, 1/2, 3/4 and three
 * zigzag rows at heights 1/4, 1/2, 3/4, whose odd columns are raised by
 * `d`. Creases: the zigzag segments row by row (4 per row, left to right),
 * then the vertical segments line by line (4 per line, bottom to top).
 */
export function miura(zig: string, vert: string, d = 0.06): CpDef {
  const vertices: CpDef['vertices'] = [];
  const id = new Map<string, number>();
  const at = (x: number, y: number) => {
    const k = `${x.toFixed(9)},${y.toFixed(9)}`;
    if (!id.has(k)) {
      id.set(k, vertices.length);
      vertices.push([x, y]);
    }
    return id.get(k) as number;
  };
  const yOf = (i: number, j: number) => j / 4 + (i % 2 ? d : 0);
  const creases: CpDef['creases'] = [];
  const z = assigns(zig);
  const v = assigns(vert);
  let n = 0;
  for (let j = 1; j <= 3; j++) for (let i = 0; i < 4; i++) creases.push([at(i / 4, yOf(i, j)), at((i + 1) / 4, yOf(i + 1, j)), z[n++]]);
  n = 0;
  for (let i = 1; i <= 3; i++) {
    const ys = [0, yOf(i, 1), yOf(i, 2), yOf(i, 3), 1];
    for (let j = 0; j < 4; j++) creases.push([at(i / 4, ys[j]), at(i / 4, ys[j + 1]), v[n++]]);
  }
  return { vertices, creases };
}

// Two neighbouring vertices: A on the left with a plus of creases, B on the right.
const A: [number, number] = [0.35, 0.5];
const B: [number, number] = [0.65, 0.5];

// ── Lesson origami.cp-reading ────────────────────────────────────────────

const readOptions = (correct: 'waterbomb' | 'preliminary' | 'kite' | 'blintz' | 'cupboard' | 'book') => {
  const all = {
    waterbomb: { label: bi('Треугольник с четырьмя клапанами: базовая форма «водяная бомбочка»', 'A triangle with four flaps: the waterbomb base'), model: 'origami.base.waterbomb', cp: WATERBOMB },
    preliminary: { label: bi('Квадрат вчетверо меньше листа: «предварительная» базовая форма', 'A square a quarter of the sheet: the preliminary base'), model: 'origami.base.preliminary', cp: PRELIMINARY },
    kite: { label: bi('Дельтоид, похожий на воздушного змея: базовая форма «воздушный змей»', 'A kite-shaped quadrilateral: the kite base'), model: 'origami.base.kite', cp: KITE },
    blintz: { label: bi('Квадрат вдвое меньше листа, все углы в центре: «блинчик»', 'A square half the sheet with every corner at the centre: the blintz'), cp: BLINTZ },
    cupboard: { label: bi('Прямоугольник с двумя створками: складка «шкаф»', 'A rectangle with two doors: the cupboard fold'), cp: CUPBOARD },
    book: { label: bi('Прямоугольник из листа, сложенного пополам', 'A rectangle from the sheet folded in half'), cp: BOOK },
  } as const;
  const why = {
    waterbomb: bi('Треугольник получается, когда сложены обе диагонали и одна средняя линия, причём диагонали сложены долинами, а средняя линия горой.', 'A triangle comes out when both diagonals and one midline are folded, the diagonals as valleys and the midline as a mountain.'),
    preliminary: bi('Квадрат получается, когда в центре сходятся обе средние линии и одна диагональ: это та же вершина, повёрнутая на 45°, но на квадратном листе она даёт другую форму.', 'A square comes out when both midlines and one diagonal meet at the centre: the same vertex turned by 45°, which gives another shape on a square sheet.'),
    kite: bi('У змея нет ни одной вершины внутри листа: обе складки выходят из угла.', 'The kite has no vertex inside the sheet: both creases start at a corner.'),
    blintz: bi('У «блинчика» четыре складки соединяют середины сторон, и ни одна не проходит через центр.', 'In the blintz, four creases join the midpoints of the edges, and none passes through the centre.'),
    cupboard: bi('У «шкафа» две параллельные складки на четвертях листа и больше ничего.', 'The cupboard has two parallel creases at the quarters of the sheet and nothing else.'),
    book: bi('Сложенный пополам лист оставляет одну складку посередине.', 'A sheet folded in half leaves one crease in the middle.'),
  } as const;
  const pick: Record<string, (keyof typeof all)[]> = {
    waterbomb: ['waterbomb', 'preliminary', 'kite'],
    preliminary: ['preliminary', 'waterbomb', 'blintz'],
    kite: ['kite', 'book', 'waterbomb'],
    blintz: ['blintz', 'cupboard', 'preliminary'],
    cupboard: ['cupboard', 'book', 'blintz'],
    book: ['book', 'cupboard', 'kite'],
  };
  return pick[correct].map((k) => ({ id: k, ...all[k], ...(k === correct ? { correct: true } : { why: why[k] }) }));
};

export const READ_TASKS: CpTaskDef[] = [
  {
    id: 'origami.cp.read-waterbomb',
    kind: 'read',
    level: 1,
    title: bi('Шесть линий в центре', 'Six lines at the centre'),
    prompt: bi(
      'В центре листа сходятся шесть линий: обе диагонали нарисованы пунктиром долины, а горизонтальная средняя линия — штрихпунктиром горы. Во что сложится лист, если сложить все эти линии сразу?',
      'Six lines meet at the centre of the sheet: both diagonals are drawn as valleys and the horizontal midline as a mountain. What does the sheet fold into if all these lines are folded at once?',
    ),
    hints: [bi('Посчитайте горы и долины в центре: четыре долины и две горы. Долины поднимаются над листом, а горы уходят под лист.', 'Count the mountains and valleys at the centre: four valleys and two mountains. Valleys rise over the top of the sheet, and mountains go behind it.')],
    explain: bi(
      'Диагонали-долины подтягивают углы друг к другу, а средняя линия-гора уходит внутрь, поэтому верхняя и нижняя половины листа складываются в треугольник с вершиной в центре листа. Это базовая форма «водяная бомбочка» из второго модуля.',
      'The valley diagonals pull the corners together while the mountain midline goes inside, so the upper and lower halves collapse into a triangle with its apex at the centre of the sheet. This is the waterbomb base of module 2.',
    ),
    concepts: ['origami.crease-pattern', 'origami.mv-assignment'],
    cp: WATERBOMB,
    options: readOptions('waterbomb'),
  },
  {
    id: 'origami.cp.read-preliminary',
    kind: 'read',
    level: 1,
    title: bi('Те же шесть линий, повёрнутые', 'The same six lines, turned'),
    prompt: bi(
      'Теперь в центре сходятся обе средние линии и одна диагональ. Средние линии нарисованы долинами, а диагональ нарисована горой. Во что сложится лист?',
      'Now both midlines and one diagonal meet at the centre. The midlines are valleys and the diagonal is a mountain. What does the sheet fold into?',
    ),
    hints: [bi('Поверните узор на 45° и сравните его с узором «водяной бомбочки» из прошлого задания: вокруг центра линии и их назначение совпадут. Подумайте, чем тогда различаются эти два узора на квадратном листе.', 'Turn the pattern by 45° and compare it with the waterbomb pattern of the previous task: round the centre the lines and their assignment coincide. Think what then makes the two patterns differ on a square sheet.')],
    explain: bi(
      'Вокруг центра узор предварительной формы совпадает с узором «водяной бомбочки», повёрнутым на 45°. Различает их край листа: здесь долинами сложены короткие средние линии, а горой длинная диагональ, поэтому лист сходится в квадрат, у которого закрытый угол лежит в центре листа.',
      'Round the centre the preliminary pattern matches the waterbomb pattern turned by 45°. The edge of the sheet tells them apart: here the short midlines are the valleys and the long diagonal is the mountain, so the sheet closes into a square whose closed corner is the centre of the sheet.',
    ),
    concepts: ['origami.crease-pattern', 'origami.mv-assignment'],
    cp: PRELIMINARY,
    options: readOptions('preliminary'),
  },
  {
    id: 'origami.cp.read-kite',
    kind: 'read',
    level: 1,
    title: bi('Две линии из угла', 'Two lines from a corner'),
    prompt: bi(
      'Из левого нижнего угла выходят две долины: одна к правому краю, другая к верхнему, под углом 22,5° к ближайшему краю каждая. Что это за форма?',
      'Two valleys leave the lower left corner, one to the right edge and one to the top edge, each at 22.5° to the nearer edge. Which form is this?',
    ),
    explain: bi(
      'Каждая долина делит пополам угол между краем листа и диагональю, поэтому оба края ложатся на диагональ. Так складывается «воздушный змей»: вытянутый ромб с осью по диагонали.',
      'Each valley halves the angle between an edge and the diagonal, so both edges land on the diagonal. That is how the kite base folds: a long rhombus whose axis is the diagonal.',
    ),
    concepts: ['origami.crease-pattern'],
    cp: KITE,
    options: readOptions('kite'),
  },
  {
    id: 'origami.cp.read-blintz',
    kind: 'read',
    level: 1,
    title: bi('Квадрат внутри квадрата', 'A square inside a square'),
    prompt: bi(
      'Четыре долины соединяют середины соседних сторон листа и образуют квадрат, повёрнутый на 45°. Во что сложится лист?',
      'Four valleys join the midpoints of neighbouring edges and form a square turned by 45°. What does the sheet fold into?',
    ),
    explain: bi(
      'Каждая долина отсекает один угол листа, и все четыре угла ложатся в центр. Получается квадрат вдвое меньшей площади, «блинчик» из пятого модуля.',
      'Each valley cuts off one corner, and all four corners land at the centre. The result is a square of half the area, the blintz of module 5.',
    ),
    concepts: ['origami.crease-pattern'],
    cp: BLINTZ,
    options: readOptions('blintz'),
  },
];

// ── Lesson origami.maekawa ───────────────────────────────────────────────

export const MAEKAWA_TASKS: CpTaskDef[] = [
  {
    id: 'origami.cp.maekawa-plus',
    kind: 'assign',
    scope: 'vertex',
    level: 1,
    title: bi('Крест из четырёх складок', 'A cross of four creases'),
    prompt: bi(
      'Две средние линии листа пересекаются в центре под прямым углом, и ни одной из четырёх складок ещё не назначено, гора она или долина. Назначьте их так, чтобы вершина сложилась плоско.',
      'The two midlines cross at the centre at right angles, and none of the four creases is yet a mountain or a valley. Assign them so that the vertex folds flat.',
    ),
    hints: [
      bi('Щелчок по складке переключает её: гора, долина, не назначена.', 'A click on a crease switches it: mountain, valley, unassigned.'),
      bi('Теорема Маэкавы требует, чтобы гор было на две больше, чем долин, или наоборот. Из четырёх складок это значит три к одной.', 'Maekawa’s theorem requires two more mountains than valleys or the other way round. Out of four creases that means three to one.'),
    ],
    explain: bi(
      'Подходит любое распределение «три к одной»: все четыре угла равны, поэтому любая складка может оказаться той единственной, что идёт в другую сторону. Так складывают салфетку вчетверо: сначала пополам, потом ещё раз пополам, и одна из половинок второй складки поворачивается в обратную сторону.',
      'Any three-to-one assignment works: all four angles are equal, so any crease can be the one that goes the other way. That is how a napkin is folded in four: in half, then in half again, and one half of the second fold turns the other way.',
    ),
    concepts: ['origami.maekawa', 'origami.mv-assignment'],
    cp: radial([0, 90, 180, 270], 'UUUU'),
    reference: assigns('MMMV'),
  },
  {
    id: 'origami.cp.maekawa-two-locked',
    kind: 'assign',
    scope: 'vertex',
    level: 1,
    title: bi('Две горы уже есть', 'Two mountains are given'),
    prompt: bi(
      'В том же кресте правая и верхняя складки уже назначены горами. Назначьте левую и нижнюю.',
      'In the same cross, the right and the top creases are already mountains. Assign the left and the bottom ones.',
    ),
    explain: bi(
      'Две горы уже есть, поэтому для разницы в две складки нужна ещё одна гора и одна долина. Неважно, какая из двух оставшихся складок станет долиной: годятся оба способа.',
      'There are two mountains already, so a difference of two needs one more mountain and one valley. It does not matter which of the two remaining creases becomes the valley: both ways work.',
    ),
    concepts: ['origami.maekawa'],
    cp: radial([0, 90, 180, 270], 'MMUU'),
    reference: assigns('MMMV'),
  },
  {
    id: 'origami.cp.maekawa-six',
    kind: 'assign',
    scope: 'vertex',
    level: 2,
    title: bi('Шесть складок через 60°', 'Six creases 60° apart'),
    prompt: bi(
      'В центре сходятся шесть складок, и угол между соседними везде равен 60°. Назначьте горы и долины так, чтобы вершина сложилась плоско.',
      'Six creases meet at the centre, and the angle between neighbours is 60° everywhere. Assign mountains and valleys so that the vertex folds flat.',
    ),
    hints: [bi('Разница в две складки из шести означает четыре к двум.', 'A difference of two out of six means four to two.')],
    explain: bi(
      'Четыре складки одного вида и две другого дают разницу в две, как требует теорема Маэкавы. Все углы равны, поэтому годится любое такое распределение: где-нибудь обязательно стоят рядом складки разного вида, клапан между ними прячется, и остаётся вершина из четырёх складок с тем же соотношением три к одной.',
      'Four creases of one kind and two of the other give the difference of two that Maekawa’s theorem requires. All angles are equal, so any such assignment works: somewhere two neighbouring creases differ, the flap between them tucks away, and a vertex of four creases remains with the same three-to-one count.',
    ),
    concepts: ['origami.maekawa'],
    cp: radial([0, 60, 120, 180, 240, 300], 'UUUUUU'),
    reference: assigns('MMMMVV'),
  },
  {
    id: 'origami.cp.maekawa-find-vertex',
    kind: 'find',
    target: 'vertex',
    fix: 'none',
    level: 2,
    title: bi('Какая вершина не сложится', 'Which vertex will not fold'),
    prompt: bi(
      'На листе две вершины, соединённые горизонтальной складкой. Горы и долины уже назначены. Щёлкните вершину, которая не сложится плоско.',
      'The sheet has two vertices joined by a horizontal crease. Mountains and valleys are assigned. Click the vertex that will not fold flat.',
    ),
    hints: [bi('Посчитайте горы и долины у каждой вершины отдельно.', 'Count mountains and valleys at each vertex separately.')],
    explain: bi(
      'У левой вершины три горы и одна долина, а у правой две горы и две долины. Разница в ноль складок нарушает теорему Маэкавы, поэтому правая вершина плоско не сложится, как бы ни лежали слои.',
      'The left vertex has three mountains and one valley, the right one two of each. A difference of zero breaks Maekawa’s theorem, so the right vertex cannot fold flat whatever the layers do.',
    ),
    concepts: ['origami.maekawa'],
    cp: net(
      [
        { at: A, rays: [[90, 'M'], [180, 'V'], [270, 'M']] },
        { at: B, rays: [[0, 'V'], [90, 'V'], [270, 'M']] },
      ],
      [[0, 1, 'M']],
    ),
    answer: [1],
  },
  {
    id: 'origami.cp.maekawa-odd',
    kind: 'find',
    target: 'vertex',
    fix: 'none',
    level: 2,
    title: bi('Пять складок в одной точке', 'Five creases at one point'),
    prompt: bi(
      'Щёлкните вершину, которая не сложится плоско ни при каком назначении гор и долин.',
      'Click the vertex that cannot fold flat under any assignment of mountains and valleys.',
    ),
    hints: [bi('Если гор на две больше, чем долин, сколько всего складок может сходиться в вершине: чётное число или нечётное?', 'If there are two more mountains than valleys, how many creases can meet at the vertex in total: an even or an odd number?')],
    explain: bi(
      'Из теоремы Маэкавы следует, что число складок в плоско сложенной вершине чётное: M + V = 2V ± 2. У правой вершины пять складок, поэтому никакое назначение её не спасёт.',
      'Maekawa’s theorem implies that a flat-folded vertex has an even number of creases: M + V = 2V ± 2. The right vertex has five, so no assignment can save it.',
    ),
    concepts: ['origami.maekawa'],
    cp: net(
      [
        { at: A, rays: [[90, 'M'], [180, 'V'], [270, 'M']] },
        { at: B, rays: [[0, 'M'], [72, 'V'], [120, 'M'], [270, 'V']] },
      ],
      [[0, 1, 'M']],
    ),
    answer: [1],
  },
  {
    id: 'origami.cp.maekawa-flip',
    kind: 'find',
    target: 'crease',
    fix: 'flip',
    level: 3,
    title: bi('Одну складку перевернуть', 'Flip one crease'),
    prompt: bi(
      'У вершины две горы и две долины, поэтому она не складывается. Щёлкните складку, которую достаточно перевернуть (гору сделать долиной или наоборот), чтобы вершина сложилась.',
      'The vertex has two mountains and two valleys, so it does not fold. Click a crease that is enough to flip (mountain to valley or back) to make the vertex fold.',
    ),
    hints: [
      bi('После переворота любой одной складки получится три к одной, но этого мало: переверните по очереди каждую складку и посмотрите, при какой вершина складывается.', 'Flipping any one crease gives three to one, but that is not enough: flip each crease in turn and see which one makes the vertex fold.'),
    ],
    explain: bi(
      'Самый узкий угол, 50°, лежит между правой складкой и складкой над ней. Если обе складки одного вида, узкий клапан между ними некуда спрятать, поэтому переворачивать нужно одну из этих двух складок. Подходят обе: в каждом случае единственная складка другого вида оказывается рядом с узким углом. Правило, которое за этим стоит, разбирает урок «Большой — маленький — большой».',
      'The narrowest angle, 50°, lies between the right crease and the one above it. If both are of one kind, the narrow flap between them has nowhere to go, so one of these two creases must flip. Both work: either way, the single odd crease ends up next to the narrow angle. The lesson “Big–little–big” explains the rule behind it.',
    ),
    concepts: ['origami.maekawa'],
    cp: radial([0, 50, 150, 280], 'MMVV'),
    answer: [0, 1],
  },
];

// ── Lesson origami.kawasaki ──────────────────────────────────────────────

export const KAWASAKI_TASKS: CpTaskDef[] = [
  {
    id: 'origami.cp.kawasaki-fourth',
    kind: 'complete',
    vertex: 0,
    missing: 1,
    snapDeg: 5,
    level: 2,
    title: bi('Четвёртая складка', 'The fourth crease'),
    prompt: bi(
      'Из вершины выходят три складки: вправо, под 50° и под 150°. Проведите из вершины четвёртую складку до края листа (направления привязаны к шагу 5°) и назначьте горы и долины так, чтобы вершина сложилась.',
      'Three creases leave the vertex: to the right, at 50° and at 150°. Draw a fourth crease from the vertex to the edge (directions snap every 5°) and assign mountains and valleys so that the vertex folds.',
    ),
    hints: [
      bi('По теореме Кавасаки углы через один в сумме дают 180°. Два угла уже известны: 50° и 100°.', 'By Kawasaki’s theorem, alternate angles add up to 180°. Two angles are known already: 50° and 100°.'),
      bi('Угол, противоположный углу в 50°, должен быть 130°.', 'The angle opposite the 50° one must be 130°.'),
    ],
    explain: bi(
      'Новая складка идёт под 280°: тогда углы равны 50°, 100°, 130° и 80°, и суммы через один дают 50 + 130 = 180 и 100 + 80 = 180. В других промежутках между складками такой угол не найти, поэтому направление здесь единственное.',
      'The new crease runs at 280°: the angles are then 50°, 100°, 130° and 80°, and alternate sums give 50 + 130 = 180 and 100 + 80 = 180. No other gap between the creases admits such an angle, so the direction is unique here.',
    ),
    concepts: ['origami.kawasaki'],
    cp: radial([0, 50, 150], 'UUU'),
    reference: { addDeg: [280], assign: assigns('VMMM') },
  },
  {
    id: 'origami.cp.kawasaki-three-ways',
    kind: 'complete',
    vertex: 0,
    missing: 1,
    snapDeg: 5,
    level: 3,
    title: bi('Три способа достроить', 'Three ways to complete'),
    prompt: bi(
      'Складки выходят под 10°, 75° и 200°. Достройте вершину четвёртой складкой и назначьте горы и долины. Подходящих направлений здесь больше одного: найдите любое.',
      'Creases leave at 10°, 75° and 200°. Complete the vertex with a fourth crease and assign mountains and valleys. More than one direction works here: find any.',
    ),
    hints: [bi('Попробуйте поставить новую складку в каждый из трёх промежутков и для каждого решите уравнение Кавасаки.', 'Try the new crease in each of the three gaps and solve Kawasaki’s equation for each.')],
    explain: bi(
      'В каждом из трёх промежутков уравнение Кавасаки имеет решение: 65°, 85° или 315°. Например, при 315° углы равны 65°, 125°, 115° и 55°, и 65 + 115 = 180. Засчитывается любое из трёх направлений, если горы и долины назначены по правилам.',
      'Kawasaki’s equation has a solution in each of the three gaps: 65°, 85° or 315°. At 315°, for example, the angles are 65°, 125°, 115° and 55°, and 65 + 115 = 180. Any of the three directions counts, with mountains and valleys assigned by the rules.',
    ),
    concepts: ['origami.kawasaki'],
    cp: radial([10, 75, 200], 'UUU'),
    reference: { addDeg: [315], assign: assigns('MMMV') },
  },
  {
    id: 'origami.cp.kawasaki-sixth',
    kind: 'complete',
    vertex: 0,
    missing: 1,
    snapDeg: 5,
    level: 3,
    title: bi('Шестая складка', 'The sixth crease'),
    prompt: bi(
      'Пять складок выходят под 0°, 30°, 100°, 160° и 230°. Добавьте шестую и назначьте горы и долины.',
      'Five creases leave at 0°, 30°, 100°, 160° and 230°. Add the sixth and assign mountains and valleys.',
    ),
    hints: [bi('Углов с нечётными номерами теперь три, и их сумма должна быть 180°.', 'There are three odd-numbered angles now, and their sum must be 180°.')],
    explain: bi(
      'При шестой складке под 320° углы равны 30°, 70°, 60°, 70°, 90° и 40°. Суммы через один дают 30 + 60 + 90 = 180 и 70 + 70 + 40 = 180, как требует теорема Кавасаки.',
      'With the sixth crease at 320° the angles are 30°, 70°, 60°, 70°, 90° and 40°. Alternate sums give 30 + 60 + 90 = 180 and 70 + 70 + 40 = 180, as Kawasaki’s theorem requires.',
    ),
    concepts: ['origami.kawasaki'],
    cp: radial([0, 30, 100, 160, 230], 'UUUUU'),
    reference: { addDeg: [320], assign: assigns('MVMVVV') },
  },
  {
    id: 'origami.cp.kawasaki-find-vertex',
    kind: 'find',
    target: 'vertex',
    fix: 'none',
    level: 2,
    title: bi('Где не сходятся углы', 'Where the angles do not add up'),
    prompt: bi(
      'У обеих вершин по три горы и по одной долине, так что теорема Маэкавы выполнена. Щёлкните вершину, которая всё равно не сложится.',
      'Both vertices have three mountains and one valley, so Maekawa’s theorem holds. Click the vertex that still will not fold.',
    ),
    hints: [bi('Сложите углы через один у каждой вершины.', 'Add the alternate angles at each vertex.')],
    explain: bi(
      'У правой вершины углы 80°, 100°, 90° и 90°, и суммы через один дают 170° и 190°. По теореме Кавасаки у плоско сложенной вершины обе суммы равны 180°, поэтому правая вершина не сложится, как бы ни были назначены складки.',
      'The right vertex has angles of 80°, 100°, 90° and 90°, and alternate sums give 170° and 190°. By Kawasaki’s theorem a flat-folded vertex gives 180° exactly, so the right vertex will not fold under any assignment.',
    ),
    concepts: ['origami.kawasaki'],
    cp: net(
      [
        { at: A, rays: [[90, 'M'], [180, 'V'], [270, 'M']] },
        { at: B, rays: [[0, 'M'], [80, 'V'], [270, 'M']] },
      ],
      [[0, 1, 'M']],
    ),
    answer: [1],
  },
  {
    id: 'origami.cp.kawasaki-assign',
    kind: 'assign',
    scope: 'vertex',
    level: 2,
    title: bi('Неравные углы', 'Unequal angles'),
    prompt: bi(
      'Складки выходят под 0°, 50°, 150° и 280°, углы между ними 50°, 100°, 130° и 80°. Назначьте горы и долины.',
      'Creases leave at 0°, 50°, 150° and 280°; the angles between them are 50°, 100°, 130° and 80°. Assign mountains and valleys.',
    ),
    hints: [bi('Переберите четыре положения единственной складки другого вида и посмотрите, при каких вершина складывается.', 'Try the four positions of the single odd crease and see at which the vertex folds.')],
    explain: bi(
      'Теорема Кавасаки здесь выполнена: 50 + 130 = 180. Вершина складывается, только когда складка другого вида граничит с узким углом в 50° (почему так, объясняет следующий урок), поэтому годятся четыре назначения: единственной горой или единственной долиной становится складка под 0° или под 50°.',
      'Kawasaki’s theorem holds here: 50 + 130 = 180. The vertex folds only when the odd crease borders the narrow 50° angle (the next lesson explains why), so four assignments work: the single mountain or the single valley is the crease at 0° or the one at 50°.',
    ),
    concepts: ['origami.kawasaki', 'origami.maekawa'],
    cp: radial([0, 50, 150, 280], 'UUUU'),
    reference: assigns('MVVV'),
  },
  {
    id: 'origami.cp.kawasaki-extra',
    kind: 'find',
    target: 'crease',
    fix: 'remove',
    level: 3,
    title: bi('Лишняя складка', 'The extra crease'),
    prompt: bi(
      'В вершине сходятся пять складок, одна из них лишняя. Щёлкните складку, без которой вершина сложится плоско.',
      'Five creases meet at the vertex, and one of them is extra. Click the crease without which the vertex folds flat.',
    ),
    hints: [bi('Уберите мысленно каждую складку по очереди и проверьте суммы углов через один.', 'Remove each crease in turn in your head and check the alternate sums.')],
    explain: bi(
      'Без складки под 220° остаются углы 50°, 100°, 130° и 80°, и суммы через один равны 180°. Если убрать любую другую складку, суммы расходятся, так что лишняя складка здесь одна.',
      'Without the crease at 220° the angles are 50°, 100°, 130° and 80°, and the alternate sums are 180°. Removing any other crease leaves unequal sums, so there is only one extra crease.',
    ),
    concepts: ['origami.kawasaki'],
    cp: radial([0, 50, 150, 220, 280], 'VMMVM'),
    answer: [3],
  },
];

// ── Lesson origami.big-little-big ────────────────────────────────────────

const BLB6 = fromSectors([40, 60, 80, 100, 60, 20]); // 0, 40, 100, 180, 280, 340

export const BLB_TASKS: CpTaskDef[] = [
  {
    id: 'origami.cp.blb-find-vertex',
    kind: 'find',
    target: 'vertex',
    fix: 'none',
    level: 2,
    title: bi('Маэкава и Кавасаки выполнены', 'Maekawa and Kawasaki hold'),
    prompt: bi(
      'У обеих вершин три складки одного вида и одна другого, и углы через один дают по 180°. Одна вершина всё равно не сложится. Щёлкните её.',
      'Both vertices have three creases of one kind and one of the other, and alternate angles give 180° each. One vertex still will not fold. Click it.',
    ),
    hints: [bi('Найдите у каждой вершины самый узкий угол и посмотрите на две складки по его краям.', 'Find the narrowest angle at each vertex and look at the two creases at its sides.')],
    explain: bi(
      'У правой вершины самый узкий угол, 30°, лежит между двумя горами. Узкий клапан между двумя складками одного вида пришлось бы завернуть в одну сторону вместе с широкими соседями, а они длиннее и прошли бы сквозь бумагу. Поэтому правило «большой — маленький — большой» требует, чтобы складки по краям узкого угла были разного вида.',
      'At the right vertex the narrowest angle, 30°, lies between two mountains. A narrow flap between two creases of one kind would have to wrap the same way as its wide neighbours, which are longer and would pass through the paper. So the big–little–big rule requires the creases at the sides of a narrow angle to differ.',
    ),
    concepts: ['origami.big-little-big'],
    cp: net(
      [
        { at: A, rays: [[90, 'M'], [180, 'V'], [270, 'M']] },
        { at: B, rays: [[30, 'V'], [270, 'M'], [300, 'M']] },
      ],
      [[0, 1, 'M']],
    ),
    answer: [1],
  },
  {
    id: 'origami.cp.blb-assign-six',
    kind: 'assign',
    scope: 'vertex',
    level: 3,
    title: bi('Шесть неравных углов', 'Six unequal angles'),
    prompt: bi(
      'Углы между складками равны 40°, 60°, 80°, 100°, 60° и 20°. Назначьте горы и долины.',
      'The angles between the creases are 40°, 60°, 80°, 100°, 60° and 20°. Assign mountains and valleys.',
    ),
    hints: [
      bi('Начните с угла в 20°: складки по его краям должны быть разного вида.', 'Start from the 20° angle: the creases at its sides must differ.'),
      bi('Мысленно сожмите узкий угол вместе с его складками: соседние углы сольются в один, и останется вершина из четырёх складок.', 'Crimp the narrow angle with its two creases in your head: the neighbouring angles merge, and a vertex of four creases remains.'),
    ],
    explain: bi(
      'Складки у угла в 20° разного вида, и после того как этот угол сжат, соседние углы 60° и 40° сливаются в угол 60 − 20 + 40 = 80°. Остаётся вершина с углами 80°, 60°, 80° и 100°, в которой снова ищется самый узкий угол, и так до двух складок одного вида. Каждый шаг убирает одну гору и одну долину, поэтому назначение, полученное таким способом, само удовлетворяет теореме Маэкавы.',
      'The creases at the 20° angle differ, and once that angle is crimped, the neighbouring 60° and 40° angles merge into 60 − 20 + 40 = 80°. A vertex with angles of 80°, 60°, 80° and 100° remains, where the narrowest angle is found again, and so on down to two creases of one kind. Each step removes one mountain and one valley, so Maekawa’s theorem holds by itself at the end.',
    ),
    concepts: ['origami.big-little-big', 'origami.kawasaki', 'origami.maekawa'],
    cp: radial(BLB6, 'UUUUUU'),
    reference: assigns('MVMMMV'),
  },
  {
    id: 'origami.cp.blb-locked',
    kind: 'assign',
    scope: 'vertex',
    level: 3,
    title: bi('Две складки уже назначены', 'Two creases are given'),
    prompt: bi(
      'Та же вершина, но складки под 0° и под 180° уже назначены горами. Назначьте остальные четыре.',
      'The same vertex, but the creases at 0° and at 180° are already mountains. Assign the other four.',
    ),
    hints: [bi('Складка под 340° граничит с углом в 20° вместе со складкой под 0°, которая гора.', 'The crease at 340° borders the 20° angle together with the crease at 0°, which is a mountain.')],
    explain: bi(
      'Узкий угол в 20° заставляет складку под 340° стать долиной, раз складка под 0° гора. Дальше решает вершина, оставшаяся после сжатия этого угла, и правило «большой — маленький — большой» применяется к ней тем же способом.',
      'The narrow 20° angle forces the crease at 340° to be a valley, since the crease at 0° is a mountain. Then the vertex left after crimping that angle decides, and the big–little–big rule applies to it in the same way.',
    ),
    concepts: ['origami.big-little-big'],
    cp: radial(BLB6, 'MUUMUU'),
    reference: assigns('MVMMMV'),
  },
  {
    id: 'origami.cp.blb-flip',
    kind: 'find',
    target: 'crease',
    fix: 'flip',
    level: 3,
    title: bi('Узкий угол между одинаковыми складками', 'A narrow angle between like creases'),
    prompt: bi(
      'Углы равны 30°, 70°, 150° и 110°, у вершины две горы и две долины. Щёлкните складку, переворот которой даёт плоскую вершину.',
      'The angles are 30°, 70°, 150° and 110°, and the vertex has two mountains and two valleys. Click the crease whose flip gives a flat vertex.',
    ),
    explain: bi(
      'Переворачивать нужно одну из двух складок у угла в 30°: тогда складки у узкого угла станут разного вида, а гор и долин окажется три к одной. Переворот любой из двух других складок даёт три к одной, но оставляет узкий угол между одинаковыми складками.',
      'One of the two creases at the 30° angle must flip: then the creases at the narrow angle differ, and the count becomes three to one. Flipping either of the other two also gives three to one but leaves the narrow angle between like creases.',
    ),
    concepts: ['origami.big-little-big', 'origami.maekawa'],
    cp: radial([0, 30, 100, 250], 'MMVV'),
    answer: [0, 1],
  },
  {
    id: 'origami.cp.blb-complete',
    kind: 'complete',
    vertex: 0,
    missing: 1,
    snapDeg: 5,
    level: 4,
    title: bi('Достроить и не нарушить правило', 'Complete without breaking the rule'),
    prompt: bi(
      'Складки выходят под 0° (гора), под 20° и под 110°. Добавьте четвёртую складку и назначьте все неназначенные так, чтобы вершина сложилась.',
      'Creases leave at 0° (a mountain), at 20° and at 110°. Add a fourth crease and assign every unassigned one so that the vertex folds.',
    ),
    hints: [bi('Сначала найдите направление по теореме Кавасаки, потом посмотрите на угол в 20°.', 'Find the direction by Kawasaki’s theorem first, then look at the 20° angle.')],
    explain: bi(
      'Теорема Кавасаки даёт направление 270°: углы 20°, 90°, 160° и 90°. Узкий угол в 20° лежит между горой под 0° и складкой под 20°, поэтому складка под 20° обязана быть долиной. Дальше подходят два назначения: либо долина остаётся единственной, а остальные складки горы, либо единственной горой остаётся складка под 0°.',
      'Kawasaki’s theorem gives the direction 270°: angles of 20°, 90°, 160° and 90°. The narrow 20° angle lies between the mountain at 0° and the crease at 20°, so the crease at 20° must be a valley. Then two assignments work: either that valley stays the only one and the rest are mountains, or the crease at 0° stays the only mountain.',
    ),
    concepts: ['origami.big-little-big', 'origami.kawasaki'],
    cp: radial([0, 20, 110], 'MUU'),
    reference: { addDeg: [270], assign: assigns('MVMM') },
  },
];

// ── Lesson origami.two-colour ────────────────────────────────────────────

export const TWO_COLOUR_TASKS: CpTaskDef[] = [
  {
    id: 'origami.cp.twist-assign',
    kind: 'assign',
    scope: 'global',
    level: 3,
    title: bi('Квадратный поворот', 'The square twist'),
    prompt: bi(
      'Это узор квадратного поворота из модуля 10. Стороны центрального квадрата уже назначены горами. Назначьте восемь складок, которые выходят из его углов к краям листа.',
      'This is the square twist pattern of module 10. The edges of the central square are already mountains. Assign the eight creases that run from its corners to the edges of the sheet.',
    ),
    hints: [bi('У каждого угла квадрата самый узкий угол, 45°, лежит между стороной квадрата и одной из выходящих складок.', 'At each corner of the square the narrowest angle, 45°, lies between a side of the square and one of the outgoing creases.')],
    explain: bi(
      'В каждой вершине узкий угол в 45° заставляет соседнюю со стороной квадрата складку стать долиной, а теорема Маэкавы делает вторую выходящую складку горой. Все четыре вершины решаются одинаково, и лист складывается целиком: центральный квадрат поворачивается на 90°, а вокруг него ложатся четыре складки-ступеньки.',
      'At each vertex the narrow 45° angle forces the crease next to the square’s side to be a valley, and Maekawa’s theorem makes the other outgoing crease a mountain. All four vertices are solved alike, and the whole sheet folds: the central square turns by 90° and four pleats lie around it.',
    ),
    concepts: ['origami.layer-order', 'origami.big-little-big'],
    cp: squareTwist('MMMM', 'UUUUUUUU'),
    reference: assigns('MMMM' + 'VMVMVMVM'),
  },
  {
    id: 'origami.cp.two-colour-odd',
    kind: 'find',
    target: 'vertex',
    fix: 'none',
    level: 2,
    title: bi('Грани не красятся в два цвета', 'The faces do not take two colours'),
    prompt: bi(
      'Попробуйте мысленно раскрасить грани узора в два цвета так, чтобы соседние через складку грани были разного цвета. Где-то это не удаётся. Щёлкните вершину, вокруг которой раскраска ломается.',
      'Try to colour the faces of the pattern in two colours so that faces across a crease differ. Somewhere it fails. Click the vertex around which the colouring breaks.',
    ),
    hints: [bi('Обойдите вершину по кругу, меняя цвет на каждой складке. Сколько складок нужно, чтобы вернуться к исходному цвету?', 'Walk round a vertex, switching colour at each crease. How many creases does it take to return to the colour you started with?')],
    explain: bi(
      'Вокруг вершины с тремя складками цвет меняется три раза, и последняя грань оказывается того же цвета, что первая, хотя они соседние. Грани плоско сложенного узора всегда красятся в два цвета: один цвет у граней, лежащих лицом вверх, другой у перевёрнутых. Поэтому вершина нечётной степени выдаёт узор, который плоско не сложится.',
      'Round a vertex with three creases the colour switches three times, and the last face ends up the same colour as the first although they are neighbours. The faces of a flat-folded pattern always take two colours: one for faces lying face up, the other for flipped ones. So a vertex of odd degree marks a pattern that will not fold flat.',
    ),
    concepts: ['origami.two-colourability'],
    cp: net(
      [
        { at: A, rays: [[90, 'M'], [180, 'V'], [270, 'M']] },
        { at: B, rays: [[45, 'V'], [315, 'V']] },
      ],
      [[0, 1, 'M']],
    ),
    answer: [1],
  },
  {
    id: 'origami.cp.miura-assign',
    kind: 'assign',
    scope: 'global',
    level: 4,
    title: bi('Складка Миуры', 'The Miura fold'),
    prompt: bi(
      'Фрагмент складки Миуры из модуля 10: зигзаги уже назначены, верхний и нижний горами, средний долиной. Назначьте двенадцать отрезков трёх прямых линий.',
      'A fragment of the Miura fold of module 10: the zigzags are assigned, the top and bottom ones as mountains and the middle one as a valley. Assign the twelve segments of the three straight lines.',
    ),
    hints: [
      bi('В каждой вершине два узких угла стоят рядом, а между ними проходит тот отрезок прямой линии, который смотрит в сторону узких углов: вверх или вниз.', 'At each vertex two narrow angles stand side by side, with the segment of the straight line that points towards them, up or down, between them.'),
      bi('Отрезки прямой линии чередуются: гора, долина, гора, долина.', 'The segments of a straight line alternate: mountain, valley, mountain, valley.'),
    ],
    explain: bi(
      'В каждой вершине Миуры зигзаг назначен одинаково по обе стороны, а прямая линия меняет вид в самой вершине. Так все девять вершин получают по три складки одного вида и одну другого, и лист складывается целиком, одним движением.',
      'At each Miura vertex the zigzag has the same assignment on both sides, while the straight line changes kind at the vertex itself. So all nine vertices get three creases of one kind and one of the other, and the whole sheet folds in one motion.',
    ),
    concepts: ['origami.layer-order', 'origami.maekawa'],
    cp: miura('MMMMVVVVMMMM', 'UUUUUUUUUUUU'),
    reference: assigns('MMMMVVVVMMMM' + 'VMVM' + 'MVMV' + 'VMVM'),
  },
];

// ── Lesson origami.global ────────────────────────────────────────────────

export const GLOBAL_TASKS: CpTaskDef[] = [
  {
    id: 'origami.cp.global-pair',
    kind: 'assign',
    scope: 'global',
    level: 3,
    title: bi('Общая складка двух вершин', 'A crease shared by two vertices'),
    prompt: bi(
      'Две вершины связаны горизонтальной складкой. У левой узкий угол лежит над общей складкой, у правой — под ней. Назначьте все складки так, чтобы сложились обе вершины.',
      'Two vertices are linked by a horizontal crease. At the left one the narrow angle lies above the shared crease, at the right one below it. Assign every crease so that both vertices fold.',
    ),
    hints: [bi('Общая складка принадлежит обеим вершинам сразу: её вид, выбранный для одной, действует и для другой.', 'The shared crease belongs to both vertices: the kind chosen for one holds for the other too.')],
    explain: bi(
      'Каждая вершина отдельно складывается несколькими способами, но общая складка связывает их выбор. Здесь это ещё легко увидеть, а на листе из сотни вершин такие связи переплетаются, и выбор в одном месте отзывается далеко от него.',
      'Each vertex alone folds in several ways, but the shared crease ties their choices. Here it is still easy to see; on a sheet with a hundred vertices such ties interlace, and a choice in one place echoes far from it.',
    ),
    concepts: ['origami.local-vs-global'],
    cp: net(
      [
        { at: [0.3, 0.5], rays: [[100, 'U'], [130, 'U'], [210, 'U']] },
        { at: [0.7, 0.5], rays: [[30, 'U'], [280, 'U'], [310, 'U']] },
      ],
      [[0, 1, 'U']],
    ),
    reference: assigns('M' + 'VMM' + 'MVM'),
  },
  {
    id: 'origami.cp.global-pair-locked',
    kind: 'assign',
    scope: 'global',
    level: 3,
    title: bi('Выбор справа решает слева', 'The right choice decides the left'),
    prompt: bi(
      'Тот же узор, но у правой вершины уже назначены две складки. Назначьте остальные.',
      'The same pattern, but two creases of the right vertex are given. Assign the rest.',
    ),
    explain: bi(
      'Две назначенные складки правой вершины определяют вид общей складки, а она в свою очередь сужает выбор у левой вершины. Решение распространяется по узору от вершины к вершине, как сигнал по цепочке.',
      'The two given creases of the right vertex fix the shared crease, which in turn narrows the choice at the left vertex. The solution spreads through the pattern from vertex to vertex, like a signal along a chain.',
    ),
    concepts: ['origami.local-vs-global'],
    cp: net(
      [
        { at: [0.3, 0.5], rays: [[100, 'U'], [130, 'U'], [210, 'U']] },
        { at: [0.7, 0.5], rays: [[30, 'V'], [280, 'U'], [310, 'M']] },
      ],
      [[0, 1, 'U']],
    ),
    reference: assigns('V' + 'MVV' + 'VVM'),
  },
  {
    id: 'origami.cp.global-twist-free',
    kind: 'assign',
    scope: 'global',
    level: 4,
    title: bi('Квадратный поворот без подсказок', 'The square twist without hints'),
    prompt: bi(
      'Перед вами узор квадратного поворота, в котором не назначена ни одна складка. Назначьте все двенадцать.',
      'The square twist pattern with no crease assigned. Assign all twelve.',
    ),
    explain: bi(
      'Каждая вершина отдельно допускает четыре назначения, но стороны квадрата общие для соседних вершин, и выбор в одном углу ограничивает выбор в соседнем. Привычное назначение — все стороны квадрата горы, у каждого угла сначала долина, потом гора — складывает лист целиком, а проверка принимает любое другое, при котором лист тоже складывается.',
      'Each vertex alone admits four assignments, but the square’s sides are shared by neighbouring vertices, so a choice at one corner limits the next one. The usual assignment, with every side of the square a mountain and at each corner a valley followed by a mountain, folds the whole sheet, and the check accepts any other one under which the sheet folds too.',
    ),
    concepts: ['origami.local-vs-global', 'origami.layer-order'],
    cp: squareTwist('UUUU', 'UUUUUUUU'),
    reference: assigns('MMMM' + 'VMVMVMVM'),
  },
];

// ── Practice: twenty tasks of growing difficulty ─────────────────────────

const t = (ru: string, en: string) => bi(ru, en);

export const PRACTICE_TASKS: CpTaskDef[] = [
  {
    id: 'origami.cp.p01-book',
    kind: 'read',
    level: 1,
    title: t('Одна складка', 'One crease'),
    prompt: t('Одна долина делит лист пополам по вертикали. Во что он сложится?', 'One valley halves the sheet vertically. What does it fold into?'),
    explain: t('Одна прямая складка через весь лист не создаёт вершин внутри него, поэтому лист ложится пополам, и больше ничего не происходит.', 'One straight crease across the sheet makes no vertex inside it, so the sheet simply folds in half.'),
    concepts: ['origami.crease-pattern'],
    cp: BOOK,
    options: readOptions('book'),
  },
  {
    id: 'origami.cp.p02-cupboard',
    kind: 'read',
    level: 1,
    title: t('Две параллельные долины', 'Two parallel valleys'),
    prompt: t('Две вертикальные долины проходят на четверти и на трёх четвертях ширины листа. Что получится?', 'Two vertical valleys run at a quarter and three quarters of the width. What comes out?'),
    explain: t('Обе складки заворачивают края к середине, и лист складывается «шкафом»: прямоугольником с двумя створками.', 'Both creases turn the edges to the middle, and the sheet folds as a cupboard: a rectangle with two doors.'),
    concepts: ['origami.crease-pattern'],
    cp: CUPBOARD,
    options: readOptions('cupboard'),
  },
  {
    id: 'origami.cp.p03-plus-v',
    kind: 'assign',
    scope: 'vertex',
    level: 1,
    title: t('Крест, одна долина задана', 'A cross with one valley given'),
    prompt: t('Нижняя складка креста уже долина. Назначьте три остальные.', 'The bottom crease of the cross is already a valley. Assign the other three.'),
    explain: t('Если нижняя складка останется единственной долиной, три остальные станут горами. Возможен и обратный выбор: долин три, а гора одна.', 'If the bottom crease stays the only valley, the other three are mountains. The opposite choice also works: three valleys and one mountain.'),
    concepts: ['origami.maekawa'],
    cp: radial([0, 90, 180, 270], 'UUUV'),
    reference: assigns('MMMV'),
  },
  {
    id: 'origami.cp.p04-waterbomb-assign',
    kind: 'assign',
    scope: 'vertex',
    level: 2,
    title: t('Узор «водяной бомбочки»', 'The waterbomb pattern'),
    prompt: t('В центре сходятся обе диагонали и горизонтальная средняя линия, и ни одна складка не назначена. Назначьте шесть складок.', 'Both diagonals and the horizontal midline, nothing assigned. Assign the six creases.'),
    hints: [t('Узкие углы по 45° лежат по обе стороны средней линии.', 'The narrow 45° angles lie on both sides of the midline.')],
    explain: t('По обе стороны средней линии лежат узкие углы в 45°, и хотя бы у одного из них складки по краям должны быть разного вида. Привычное назначение, диагонали долинами и средняя линия горой, даёт «водяную бомбочку», но проверка принимает любое назначение, при котором вершина складывается плоско.', 'Narrow 45° angles lie on both sides of the midline, and at least one of them must have creases of different kinds at its sides. The usual assignment, diagonals as valleys and the midline as a mountain, gives the waterbomb, but the check accepts any assignment under which the vertex folds flat.'),
    concepts: ['origami.maekawa', 'origami.big-little-big'],
    cp: radial([0, 45, 135, 180, 225, 315], 'UUUUUU'),
    reference: assigns('MVVMVV'),
  },
  {
    id: 'origami.cp.p05-fourth-a',
    kind: 'complete',
    vertex: 0,
    missing: 1,
    snapDeg: 5,
    level: 2,
    title: t('Достроить вершину со складками под 0°, 70° и 160°', 'Complete a vertex with creases at 0°, 70° and 160°'),
    prompt: t('Складки выходят под 0°, 70° и 160°. Добавьте четвёртую и назначьте все.', 'Creases leave at 0°, 70° and 160°. Add the fourth and assign them all.'),
    explain: t('Направление 270° даёт углы 70°, 90°, 110° и 90°: суммы через один равны 180°.', 'The direction 270° gives angles of 70°, 90°, 110° and 90°: the alternate sums are 180°.'),
    concepts: ['origami.kawasaki'],
    cp: radial([0, 70, 160], 'UUU'),
    reference: { addDeg: [270], assign: assigns('VMMM') },
  },
  {
    id: 'origami.cp.p06-find-maekawa',
    kind: 'find',
    target: 'vertex',
    fix: 'none',
    level: 2,
    title: t('Посчитать горы', 'Count the mountains'),
    prompt: t('Щёлкните вершину, у которой нарушена теорема Маэкавы.', 'Click the vertex that breaks Maekawa’s theorem.'),
    explain: t('У левой вершины все четыре складки горы: разница четыре, а не две.', 'At the left vertex all four creases are mountains: the difference is four, not two.'),
    concepts: ['origami.maekawa'],
    cp: net(
      [
        { at: A, rays: [[90, 'M'], [180, 'M'], [270, 'M']] },
        { at: B, rays: [[0, 'V'], [90, 'M'], [270, 'M']] },
      ],
      [[0, 1, 'M']],
    ),
    answer: [0],
  },
  {
    id: 'origami.cp.p07-assign-60-120',
    kind: 'assign',
    scope: 'vertex',
    level: 2,
    title: t('Углы 60° и 120°', 'Angles of 60° and 120°'),
    prompt: t('Складки под 0°, 60°, 180° и 300° дают углы 60°, 120°, 120° и 60°. Назначьте их.', 'Creases at 0°, 60°, 180° and 300° give angles of 60°, 120°, 120° and 60°. Assign them.'),
    hints: [t('Два узких угла по 60° стоят рядом, общая у них складка под 0°.', 'The two narrow 60° angles stand side by side; their shared crease is at 0°.')],
    explain: t('Два узких угла по 60° стоят рядом, и хотя бы у одного из них складки по краям должны быть разного вида. Поэтому единственной складкой своего вида может стать складка под 0°, общая для обоих узких углов, или одна из складок по их внешним краям, под 60° или под 300°.', 'The two narrow 60° angles stand side by side, and at least one of them must have creases of different kinds at its sides. So the single odd crease can be the one at 0°, shared by both narrow angles, or one of the creases at their outer sides, at 60° or at 300°.'),
    concepts: ['origami.big-little-big'],
    cp: radial([0, 60, 180, 300], 'UUUU'),
    reference: assigns('VMMM'),
  },
  {
    id: 'origami.cp.p08-find-kawasaki',
    kind: 'find',
    target: 'vertex',
    fix: 'none',
    level: 2,
    title: t('Сумма углов', 'The angle sum'),
    prompt: t('Щёлкните вершину, у которой нарушена теорема Кавасаки.', 'Click the vertex that breaks Kawasaki’s theorem.'),
    explain: t('У правой вершины складки под 0°, 100°, 180° и 270°: одна сумма через один равна 100 + 90 = 190°, а другая 170°, а не по 180°.', 'The right vertex has creases at 0°, 100°, 180° and 270°: one alternate sum is 100 + 90 = 190° and the other 170°, not 180° each.'),
    concepts: ['origami.kawasaki'],
    cp: net(
      [
        { at: A, rays: [[90, 'V'], [180, 'M'], [270, 'M']] },
        { at: B, rays: [[0, 'M'], [100, 'V'], [270, 'M']] },
      ],
      [[0, 1, 'M']],
    ),
    answer: [1],
  },
  {
    id: 'origami.cp.p09-fourth-b',
    kind: 'complete',
    vertex: 0,
    missing: 1,
    snapDeg: 5,
    level: 3,
    title: t('Достроить вершину со складками под 30°, 100° и 250°', 'Complete a vertex with creases at 30°, 100° and 250°'),
    prompt: t('Складки выходят под 30°, 100° и 250°. Добавьте четвёртую и назначьте все.', 'Creases leave at 30°, 100° and 250°. Add the fourth and assign them all.'),
    explain: t('Подходят три направления. При 0° углы равны 30°, 70°, 150° и 110°, при 60° углы равны 30°, 40°, 150° и 140°, а при 140° они равны 70°, 40°, 110° и 140°, и в каждом случае суммы углов через один равны 180°. Засчитывается любое из них.', 'Three directions work. At 0° the angles are 30°, 70°, 150° and 110°, at 60° they are 30°, 40°, 150° and 140°, and at 140° they are 70°, 40°, 110° and 140°; each time the alternate sums are 180°. Any of them counts.'),
    concepts: ['origami.kawasaki'],
    cp: radial([30, 100, 250], 'UUU'),
    reference: { addDeg: [0], assign: assigns('MVVV') },
  },
  {
    id: 'origami.cp.p10-preliminary-assign',
    kind: 'assign',
    scope: 'vertex',
    level: 2,
    title: t('Узор предварительной формы', 'The preliminary pattern'),
    prompt: t('Обе средние линии и диагональ из левого нижнего угла в правый верхний. Назначьте шесть складок.', 'Both midlines and the diagonal from the lower left to the upper right corner. Assign the six creases.'),
    explain: t('Диагональ стоит между двумя узкими углами в 45°, и хотя бы у одного из них складки по краям должны быть разного вида. Это узор предварительной базовой формы, то есть «водяная бомбочка», повёрнутая на 45°: средние линии долинами и диагональ горой дают привычную форму, а проверка принимает и другие плоские назначения.', 'The diagonal stands between two narrow 45° angles, and at least one of them must have creases of different kinds at its sides. This is the preliminary base pattern, the waterbomb turned by 45°: midlines as valleys and the diagonal as a mountain give the usual base, and the check accepts other flat assignments too.'),
    concepts: ['origami.big-little-big'],
    cp: radial([0, 45, 90, 180, 225, 270], 'UUUUUU'),
    reference: assigns('VMVVMV'),
  },
  {
    id: 'origami.cp.p11-flip-a',
    kind: 'find',
    target: 'crease',
    fix: 'flip',
    level: 3,
    title: t('Перевернуть одну складку', 'Flip one crease'),
    prompt: t('Углы 40°, 100°, 140° и 80°, две горы и две долины. Щёлкните складку, переворот которой даёт плоскую вершину.', 'Angles of 40°, 100°, 140° and 80°, two mountains and two valleys. Click the crease whose flip gives a flat vertex.'),
    explain: t('Переворачивать нужно одну из складок у угла в 40°, тогда единственная складка другого вида встанет рядом с ним.', 'One of the creases at the 40° angle must flip; then the single odd crease stands next to it.'),
    concepts: ['origami.big-little-big', 'origami.maekawa'],
    cp: radial([0, 40, 140, 280], 'VVMM'),
    answer: [0, 1],
  },
  {
    id: 'origami.cp.p12-sixth-b',
    kind: 'complete',
    vertex: 0,
    missing: 1,
    snapDeg: 5,
    level: 3,
    title: t('Шестая складка, вторая попытка', 'The sixth crease, second try'),
    prompt: t('Складки под 0°, 45°, 90°, 180° и 225°. Добавьте шестую и назначьте все.', 'Creases at 0°, 45°, 90°, 180° and 225°. Add the sixth and assign them all.'),
    explain: t('Шестая складка под 270° даёт углы 45°, 45°, 90°, 45°, 45° и 90°: суммы через один равны 180°. Получился узор предварительной формы.', 'A sixth crease at 270° gives angles of 45°, 45°, 90°, 45°, 45° and 90°: alternate sums are 180°. It is the preliminary pattern.'),
    concepts: ['origami.kawasaki'],
    cp: radial([0, 45, 90, 180, 225], 'UUUUU'),
    reference: { addDeg: [270], assign: assigns('VMVVMV') },
  },
  {
    id: 'origami.cp.p13-blb-find',
    kind: 'find',
    target: 'vertex',
    fix: 'none',
    level: 3,
    title: t('Правило узкого угла', 'The narrow-angle rule'),
    prompt: t('Обе теоремы выполнены у обеих вершин. Щёлкните ту, что всё же не сложится.', 'Both theorems hold at both vertices. Click the one that still will not fold.'),
    explain: t('У левой вершины два узких угла по 30° стоят рядом, и все три складки по их краям — долины. Единственная гора досталась общей складке, далёкой от узких углов, поэтому ни один узкий клапан не лежит между складками разного вида, и спрятать его некуда.', 'At the left vertex two narrow 30° angles stand side by side, and all three creases at their sides are valleys. The only mountain is the shared crease, far from the narrow angles, so no narrow flap lies between creases of different kinds, and it has nowhere to go.'),
    concepts: ['origami.big-little-big'],
    cp: net(
      [
        { at: A, rays: [[150, 'V'], [180, 'V'], [210, 'V']] },
        { at: B, rays: [[0, 'V'], [90, 'M'], [270, 'M']] },
      ],
      [[0, 1, 'M']],
    ),
    answer: [0],
  },
  {
    id: 'origami.cp.p14-eight',
    kind: 'assign',
    scope: 'vertex',
    level: 3,
    title: t('Восемь складок через 45°', 'Eight creases 45° apart'),
    prompt: t('Обе диагонали и обе средние линии сходятся в центре. Назначьте восемь складок.', 'Both diagonals and both midlines meet at the centre. Assign the eight creases.'),
    hints: [t('Из восьми складок нужно пять одного вида и три другого.', 'Out of eight creases you need five of one kind and three of the other.')],
    explain: t('Пять складок одного вида и три другого дают разницу в две. Все углы равны, поэтому годится любое такое распределение: рядом всегда найдутся складки разного вида, клапан между ними прячется, и вершина уменьшается, пока не останутся две складки одного вида.', 'Five creases of one kind and three of the other give the difference of two. All angles are equal, so any such assignment works: some neighbours always differ, the flap between them tucks away, and the vertex shrinks until two creases of one kind remain.'),
    concepts: ['origami.maekawa'],
    cp: radial([0, 45, 90, 135, 180, 225, 270, 315], 'UUUUUUUU'),
    reference: assigns('MMMMMVVV'),
  },
  {
    id: 'origami.cp.p15-extra-b',
    kind: 'find',
    target: 'crease',
    fix: 'remove',
    level: 3,
    title: t('Лишняя складка, вторая', 'The extra crease, again'),
    prompt: t('Пять складок под 0°, 70°, 160°, 200° и 270°. Щёлкните ту, без которой вершина сложится.', 'Five creases at 0°, 70°, 160°, 200° and 270°. Click the one without which the vertex folds.'),
    explain: t('Без складки под 200° остаются 0°, 70°, 160° и 270°, углы 70°, 90°, 110° и 90°, суммы через один по 180°.', 'Without the crease at 200°, the creases at 0°, 70°, 160° and 270° give angles of 70°, 90°, 110° and 90°, alternate sums of 180°.'),
    concepts: ['origami.kawasaki'],
    cp: radial([0, 70, 160, 200, 270], 'VMMVM'),
    answer: [3],
  },
  {
    id: 'origami.cp.p16-blb-six-b',
    kind: 'assign',
    scope: 'vertex',
    level: 4,
    title: t('Шесть углов, узкий второй', 'Six angles, the narrow one second'),
    prompt: t('Углы равны 70°, 30°, 50°, 70°, 60° и 80°. Назначьте складки.', 'The angles are 70°, 30°, 50°, 70°, 60° and 80°. Assign the creases.'),
    hints: [t('Начните с угла в 30° и сожмите его.', 'Start from the 30° angle and crimp it.')],
    explain: t('Угол в 30° требует разных складок по краям; после его сжатия соседние 70° и 50° сливаются в 90°, и остаётся вершина с углами 90°, 70°, 60° и 80°. Теперь самый узкий угол, 60°, лежит между складками разного вида; после его сжатия остаются два угла по 90° и две горы.', 'The 30° angle needs different creases at its sides; after crimping it, the neighbouring 70° and 50° merge into 90°, leaving angles of 90°, 70°, 60° and 80°. Now the narrowest angle, 60°, lies between creases of different kinds; crimping it leaves two angles of 90° and two mountains.'),
    concepts: ['origami.big-little-big'],
    cp: radial(fromSectors([70, 30, 50, 70, 60, 80]), 'UUUUUU'),
    reference: assigns('MVMMMV'),
  },
  {
    id: 'origami.cp.p17-two-colour',
    kind: 'find',
    target: 'vertex',
    fix: 'none',
    level: 3,
    title: t('Две краски', 'Two colours'),
    prompt: t('Щёлкните вершину, вокруг которой грани не раскрашиваются в два цвета.', 'Click the vertex round which the faces cannot take two colours.'),
    explain: t('У левой вершины пять складок: обходя её, вы меняете цвет пять раз и возвращаетесь не к тому цвету, с которого начали.', 'The left vertex has five creases: walking round it you switch colour five times and come back to the other colour.'),
    concepts: ['origami.two-colourability'],
    cp: net(
      [
        { at: A, rays: [[90, 'M'], [150, 'V'], [210, 'M'], [270, 'V']] },
        { at: B, rays: [[0, 'M'], [90, 'V'], [270, 'M']] },
      ],
      [[0, 1, 'M']],
    ),
    answer: [0],
  },
  {
    id: 'origami.cp.p18-twist-half',
    kind: 'assign',
    scope: 'global',
    level: 4,
    title: t('Поворот наполовину назначен', 'A half-assigned twist'),
    prompt: t('В квадратном повороте назначены стороны квадрата и складки у двух нижних вершин. Назначьте остальные четыре.', 'In the square twist the square’s sides and the creases at the two lower vertices are given. Assign the other four.'),
    explain: t('Верхние вершины устроены так же, как нижние, повёрнутые на 180°, поэтому их складки получают тот же порядок: долина у стороны квадрата, затем гора.', 'The upper vertices are the lower ones turned by 180°, so their creases get the same order: a valley next to the square’s side, then a mountain.'),
    concepts: ['origami.layer-order'],
    cp: squareTwist('MMMM', 'VMVMUUUU'),
    reference: assigns('MMMM' + 'VMVMVMVM'),
  },
  {
    id: 'origami.cp.p19-miura-zig',
    kind: 'assign',
    scope: 'global',
    level: 4,
    title: t('Миура: зигзаги', 'Miura: the zigzags'),
    prompt: t('Во фрагменте складки Миуры назначены прямые линии. Назначьте двенадцать отрезков зигзагов.', 'In the Miura fragment the straight lines are assigned. Assign the twelve zigzag segments.'),
    explain: t('Отрезок прямой линии меняет вид в каждой вершине, поэтому зигзаг через вершину сохраняет один вид, и соседние зигзаги чередуются: гора, долина, гора.', 'A straight line changes kind at each vertex, so a zigzag keeps one kind through it, and neighbouring zigzags alternate: mountain, valley, mountain.'),
    concepts: ['origami.layer-order'],
    cp: miura('UUUUUUUUUUUU', 'VMVMMVMVVMVM'),
    reference: assigns('MMMMVVVVMMMM' + 'VMVM' + 'MVMV' + 'VMVM'),
  },
  {
    id: 'origami.cp.p20-chain',
    kind: 'assign',
    scope: 'global',
    level: 5,
    title: t('Цепочка из трёх вершин', 'A chain of three vertices'),
    prompt: t('Три вершины на одной горизонтали связаны двумя складками. Назначьте все складки.', 'Three vertices on one horizontal line are linked by two creases. Assign every crease.'),
    hints: [t('Назначьте сначала две общие складки, а затем проверьте, какие назначения остаются у каждой вершины.', 'Assign the two shared creases first, then check which assignments remain at each vertex.')],
    explain: t('Каждая вершина допускает несколько назначений, но общая складка должна подойти обеим своим вершинам сразу, поэтому выбор у одной вершины ограничивает соседнюю. Так растёт сложность больших узоров: каждая вершина проста, а цепочки связей длинные.', 'Each vertex admits several assignments, but a shared crease must suit both its vertices at once, so a choice at one vertex limits its neighbour. That is how large patterns get hard: each vertex is simple, while the chains of ties are long.'),
    concepts: ['origami.local-vs-global'],
    cp: net(
      [
        { at: [0.25, 0.5], rays: [[110, 'U'], [180, 'U'], [250, 'U']] },
        { at: [0.5, 0.5], rays: [[90, 'U'], [270, 'U']] },
        { at: [0.75, 0.5], rays: [[0, 'U'], [70, 'U'], [290, 'U']] },
      ],
      [[0, 1, 'U'], [1, 2, 'U']],
    ),
    reference: assigns('MM' + 'VMM' + 'MV' + 'MVM'),
  },
];

/** The tasks of the module exam (critical first). */
export const EXAM_TASKS: CpTaskDef[] = [
  {
    id: 'origami.cp.exam-assign',
    kind: 'assign',
    scope: 'vertex',
    level: 3,
    title: t('Назначить горы и долины', 'Assign mountains and valleys'),
    prompt: t('Углы между складками равны 50°, 30°, 90°, 110°, 40° и 40°. Назначьте складки так, чтобы вершина сложилась.', 'The angles between the creases are 50°, 30°, 90°, 110°, 40° and 40°. Assign the creases so that the vertex folds.'),
    explain: t('Угол в 30° требует разных складок по краям. После его сжатия углы 50° и 90° сливаются в угол 50 − 30 + 90 = 110°, и остаётся вершина с углами 110°, 110°, 40° и 40°. Два угла по 40° стоят рядом, и хотя бы одна пара соседних складок у них должна быть разного вида; после ещё одного сжатия остаются две складки одного вида.', 'The 30° angle needs different creases at its sides. After crimping it, the 50° and 90° angles merge into 50 − 30 + 90 = 110°, leaving a vertex with angles of 110°, 110°, 40° and 40°. The two 40° angles stand side by side, and at least one pair of neighbouring creases there must differ; after one more crimp, two creases of one kind remain.'),
    concepts: ['origami.mv-assignment', 'origami.big-little-big'],
    cp: radial(fromSectors([50, 30, 90, 110, 40, 40]), 'UUUUUU'),
    reference: assigns('MVMMMV'),
  },
  {
    id: 'origami.cp.exam-find-vertex',
    kind: 'find',
    target: 'vertex',
    fix: 'none',
    level: 3,
    title: t('Найти плохую вершину', 'Find the bad vertex'),
    prompt: t('Щёлкните вершину, которая не сложится плоско.', 'Click the vertex that will not fold flat.'),
    explain: t('У правой вершины углы через один дают 160° и 200°: нарушена теорема Кавасаки.', 'At the right vertex the alternate angles give 160° and 200°: Kawasaki’s theorem fails.'),
    concepts: ['origami.kawasaki', 'origami.maekawa'],
    cp: net(
      [
        { at: A, rays: [[90, 'M'], [180, 'M'], [270, 'V']] },
        { at: B, rays: [[20, 'V'], [90, 'V'], [270, 'V']] },
      ],
      [[0, 1, 'M']],
    ),
    answer: [1],
  },
  {
    id: 'origami.cp.exam-complete',
    kind: 'complete',
    vertex: 0,
    missing: 1,
    snapDeg: 5,
    level: 3,
    title: t('Достроить вершину', 'Complete the vertex'),
    prompt: t('Складки выходят под 20°, 80° и 200°. Добавьте четвёртую и назначьте все.', 'Creases leave at 20°, 80° and 200°. Add the fourth and assign them all.'),
    explain: t('Подходит направление 320°: углы равны 60°, 120°, 120° и 60°, и 60 + 120 = 180.', 'The direction 320° works: the angles are 60°, 120°, 120° and 60°, and 60 + 120 = 180.'),
    concepts: ['origami.kawasaki'],
    cp: radial([20, 80, 200], 'UUU'),
    reference: { addDeg: [320], assign: assigns('VMMM') },
  },
  {
    id: 'origami.cp.exam-read',
    kind: 'read',
    level: 2,
    title: t('Прочитать узор', 'Read the pattern'),
    prompt: t('Перед вами узор. Выберите, во что он складывается.', 'Here is a pattern. Choose what it folds into.'),
    explain: t('Шесть складок в центре, обе средние линии и одна диагональ, средние линии долины: это предварительная базовая форма.', 'Six creases at the centre, both midlines and one diagonal, the midlines valleys: this is the preliminary base.'),
    concepts: ['origami.crease-pattern'],
    cp: PRELIMINARY,
    options: readOptions('preliminary'),
  },
];

export const M12_CP_TASKS: CpTaskDef[] = [...READ_TASKS, ...MAEKAWA_TASKS, ...KAWASAKI_TASKS, ...BLB_TASKS, ...TWO_COLOUR_TASKS, ...GLOBAL_TASKS, ...PRACTICE_TASKS, ...EXAM_TASKS];
