// Exam of part 4 «Математика складывания» (modules 12–13), and the source of
// the crease-pattern and construction tasks the final exam reuses. The
// critical task is to assign mountains and valleys on an unknown pattern;
// then finding the crease that breaks a pattern, a point at a fifth of the
// side, the trisection of a given angle, Kawasaki's condition and a task
// beyond the course in the Flat-Folder manual.
//
// Sources: Maekawa's theorem, https://en.wikipedia.org/wiki/Maekawa%27s_theorem;
// Kawasaki's theorem, https://en.wikipedia.org/wiki/Kawasaki%27s_theorem (the
// sum of the angles in either alternating subset is 180°); Hull, «Origametry»,
// 2020 (big–little–big, Abe's trisection); Mathematics of paper folding,
// https://en.wikipedia.org/wiki/Mathematics_of_paper_folding (Abe 1980);
// Flat-Folder, https://github.com/origamimagiro/flat-folder (SVG import:
// stroke red, blue, gray read as M, V, F).

import { bi, type Bi } from '../../../core/i18n';
import type { CpAssignTask, CpDef, CpFindTask } from '../../../engine/fold/check/types';
import type { ConstructTaskDef } from '../../../engine/fold/check/types';
import { letters, ray, sixFold, trisector, twinVertices, unassigned } from './patterns';
import { mcq } from './shared';
import type { FoldTask, OrigamiExamDef } from './types';

const FLAT = ['origami.crease-pattern', 'origami.mv-assignment', 'origami.maekawa', 'origami.kawasaki', 'origami.big-little-big'];

export function assignTask(id: string, cp: CpDef, scope: 'vertex' | 'global', title: Bi, prompt: Bi, explain: Bi): CpAssignTask {
  return { id, kind: 'assign', scope, level: 4, title, prompt, explain, concepts: FLAT, cp: unassigned(cp), reference: letters(cp) as CpAssignTask['reference'] };
}

/** A pattern with one crease flipped: the learner clicks a crease whose flip repairs it. */
export function findTask(id: string, cp: CpDef, flip: number, answer: number[], title: Bi, prompt: Bi, explain: Bi): CpFindTask {
  const creases = cp.creases.map(([a, b, x], i) => [a, b, i === flip ? (x === 'M' ? 'V' : 'M') : x] as [number, number, 'M' | 'V' | 'U']);
  return { id, kind: 'find', target: 'crease', fix: 'flip', level: 4, title, prompt, explain, concepts: FLAT, cp: { ...cp, creases }, answer };
}

export const twinAssign = assignTask(
  'p4-assign-twin',
  twinVertices(),
  'global',
  bi('Две вершины на одной складке', 'Two vertices on one crease'),
  bi('На листе две вершины, у каждой по четыре складки, и одна складка соединяет вершины между собой. Назначений у складок нет. Расставьте горы и долины так, чтобы весь узор сложился плоско. Помните, что общая складка участвует в обеих вершинах сразу.', 'The sheet has two vertices with four creases each, and one crease joins the two vertices. The creases have no assignment. Assign mountains and valleys so that the whole pattern folds flat. Remember that the shared crease takes part in both vertices at once.'),
  bi('У каждой вершины по теореме Маэкавы три складки одного вида и одна другого, а по правилу «большой — маленький — большой» отличаться должна складка у самого маленького угла. Общую складку выбирают так, чтобы оба условия выполнялись в обеих вершинах.', 'By Maekawa’s theorem each vertex has three creases of one kind and one of the other, and by the big–little–big rule the odd one must border a smallest angle. The shared crease is chosen so that both conditions hold at both vertices.'),
);

export const sixAssign = assignTask(
  'p4-assign-six',
  sixFold(),
  'vertex',
  bi('Вершина с шестью складками', 'A vertex with six creases'),
  bi('В вершине сходятся шесть складок под разными углами: 40°, 70°, 60°, 50°, 80° и 60°, если обходить её против часовой стрелки. Назначений нет. Расставьте горы и долины так, чтобы вершина сложилась плоско.', 'Six creases meet at a vertex at different angles: 40°, 70°, 60°, 50°, 80° and 60°, going round it counter-clockwise. There are no assignments. Assign mountains and valleys so that the vertex folds flat.'),
  bi('Шесть складок по теореме Маэкавы делятся на четыре одного вида и две другого. Угол 40° меньше обоих соседей, поэтому складки по его краям должны быть разными; дальше этот угол мысленно сворачивают ступенькой и продолжают с оставшимися углами.', 'By Maekawa’s theorem six creases split into four of one kind and two of the other. The 40° angle is smaller than both neighbours, so the creases on its sides must differ; then that angle is crimped away in the mind and the rest are handled the same way.'),
);

export const twinFind = findTask(
  'p4-find-twin',
  twinVertices(),
  2,
  [1, 2, 3],
  bi('Узор, который не складывается', 'A pattern that does not fold'),
  bi('Горы и долины в этом узоре уже расставлены, но одна складка согнута не тем способом, и узор не складывается плоско. Найдите складку, которую нужно перевернуть из горы в долину или наоборот, и нажмите на неё.', 'The mountains and valleys of this pattern are assigned, but one crease is folded the wrong way and the pattern does not fold flat. Find a crease that must be flipped from mountain to valley or back, and click it.'),
  bi('У левой вершины все четыре складки согнуты одинаково, а теорема Маэкавы требует, чтобы горы и долины отличались на две. Перевернуть можно любую из трёх складок этой вершины, которые выходят к краям листа: каждая из них ограничивает маленький угол, и правило «большой — маленький — большой» тоже выполнится.', 'All four creases of the left vertex are folded the same way, while Maekawa’s theorem needs mountains and valleys to differ by two. Any of the three creases of that vertex that run to the edges of the sheet can be flipped: each borders a small angle, so the big–little–big rule holds too.'),
);

export const sixFind = findTask(
  'p4-find-six',
  sixFold(),
  3,
  [3, 4],
  bi('Вершина, которая не складывается', 'A vertex that does not fold'),
  bi('Горы и долины у этой вершины с шестью складками уже расставлены, но одна складка согнута не тем способом, и вершина не складывается плоско. Найдите складку, которую нужно перевернуть, и нажмите на неё.', 'The mountains and valleys of this six-crease vertex are assigned, but one crease is folded the wrong way and the vertex does not fold flat. Find a crease that must be flipped, and click it.'),
  bi('Сейчас у вершины одна гора и пять долин, а нужно две горы и четыре долины. Новая гора должна лечь у угла 50°, который меньше соседей, поэтому подходит одна из двух складок по его краям.', 'The vertex now has one mountain and five valleys, and it needs two mountains and four valleys. The new mountain must border the 50° angle, which is smaller than its neighbours, so one of the two creases on its sides is the answer.'),
);

const CONSTRUCT = ['origami.huzita-justin'];

export function fifthTask(id: string, side: 'left' | 'bottom'): ConstructTaskDef {
  const left = side === 'left';
  return {
    id,
    level: 4,
    title: left ? bi('Пятая часть левой стороны', 'A fifth of the left side') : bi('Пятая часть нижней стороны', 'A fifth of the bottom side'),
    prompt: left
      ? bi('Постройте на левой стороне квадрата точку, которая отстоит от нижнего левого угла на пятую часть стороны. Пользуйтесь операциями складывания и выбирайте только точки и линии, которые уже есть на листе. Полный балл даётся, если хватило пяти складок.', 'Construct the point on the left side of the square that lies a fifth of the side above the bottom left corner. Use the folding operations and pick only points and lines already on the sheet. Full marks need no more than five folds.')
      : bi('Постройте на нижней стороне квадрата точку, которая отстоит от нижнего левого угла на пятую часть стороны. Пользуйтесь операциями складывания и выбирайте только точки и линии, которые уже есть на листе. Полный балл даётся, если хватило пяти складок.', 'Construct the point on the bottom side of the square that lies a fifth of the side from the bottom left corner. Use the folding operations and pick only points and lines already on the sheet. Full marks need no more than five folds.'),
    explain: left
      ? bi('Две средние линии дают середины сторон. Линия из левого верхнего угла в середину нижней стороны и линия из левого нижнего угла в середину правой стороны пересекаются в точке (2/5, 1/5); складка через неё перпендикулярно левой стороне отмечает на ней 1/5.', 'The two midlines give the midpoints of the sides. The line from the top left corner to the middle of the bottom side and the line from the bottom left corner to the middle of the right side cross at (2/5, 1/5); a fold through that point perpendicular to the left side marks 1/5 on it.')
      : bi('Две средние линии дают середины сторон. Линия из правого нижнего угла в середину левой стороны и линия из левого нижнего угла в середину верхней стороны пересекаются в точке (1/5, 2/5); складка через неё перпендикулярно нижней стороне отмечает на ней 1/5.', 'The two midlines give the midpoints of the sides. The line from the bottom right corner to the middle of the left side and the line from the bottom left corner to the middle of the top side cross at (1/5, 2/5); a fold through that point perpendicular to the bottom side marks 1/5 on it.'),
    concepts: CONSTRUCT,
    goal: left ? { kind: 'point', at: [0, 0.2], label: bi('точка на высоте 1/5 левой стороны', 'the point at 1/5 up the left side') } : { kind: 'point', at: [0.2, 0], label: bi('точка на 1/5 нижней стороны', 'the point at 1/5 along the bottom side') },
    reference: [
      { op: 'O3', args: ['left', 'right'], name: 'mv' },
      { op: 'O3', args: ['bottom', 'top'], name: 'mh' },
      left ? { op: 'O1', args: ['tl', 'x(mv,bottom)'], name: 'a' } : { op: 'O1', args: ['br', 'x(mh,left)'], name: 'a' },
      left ? { op: 'O1', args: ['bl', 'x(mh,right)'], name: 'b' } : { op: 'O1', args: ['bl', 'x(mv,top)'], name: 'b' },
      { op: 'O4', args: ['x(a,b)', left ? 'left' : 'bottom'] },
    ],
  };
}

export function trisectTask(id: string, d: number): ConstructTaskDef {
  return {
    id,
    level: 5,
    title: bi(`Трисекция угла ${d}°`, `Trisecting a ${d}° angle`),
    prompt: bi(
      `Из левого нижнего угла квадрата выходит складка под углом ${d}° к нижней стороне. Разделите этот угол на три равные части: постройте складку через левый нижний угол под углом ${d / 3}° к нижней стороне. Циркулем и линейкой такую задачу в общем виде не решить, а складыванием можно.`,
      `A crease leaves the bottom left corner of the square at ${d}° to the bottom side. Divide this angle into three equal parts: construct the crease through the bottom left corner at ${d / 3}° to the bottom side. Compass and straightedge cannot do this in general; folding can.`,
    ),
    explain: bi(
      'Способ Абэ: две складки дают линии на высоте 1/2 и 1/4. Затем одна складка совмещает левый нижний угол с линией 1/4, а точку на левой стороне на высоте 1/2 с данной складкой; это операция O6. Отражение угла при этой складке лежит на линии 1/4, и прямая из угла в эту точку делит угол на три. Её даёт складка через угол, перпендикулярная складке O6.',
      'Abe’s method: two folds give the lines at heights 1/2 and 1/4. Then one fold places the bottom left corner onto the 1/4 line and the point of the left side at height 1/2 onto the given crease; this is operation O6. The corner’s image under that fold lies on the 1/4 line, and the line from the corner to that image trisects the angle. A fold through the corner perpendicular to the O6 fold gives it.',
    ),
    concepts: ['origami.huzita-justin', 'origami.angle-trisection', 'origami.beloch-fold'],
    given: { lines: { ray: ray(d) } },
    goal: { kind: 'line', through: trisector(d), label: bi(`складка под углом ${d / 3}° через левый нижний угол`, `the crease at ${d / 3}° through the bottom left corner`) },
    reference: [
      { op: 'O3', args: ['bottom', 'top'], name: 'h2' },
      { op: 'O3', args: ['bottom', 'h2'], name: 'h1' },
      { op: 'O6', args: ['bl', 'h1', 'x(h2,left)', 'ray'], pick: 1, name: 'abe' },
      { op: 'O4', args: ['bl', 'abe'] },
    ],
  };
}

const goalFlat = bi('Узор с вашими горами и долинами складывается плоско', 'The pattern with your mountains and valleys folds flat');
const goalFind = bi('Найдена складка, которая исправляет узор', 'A crease that repairs the pattern is found');

export const cpFold = (t: CpAssignTask | CpFindTask, base: Pick<FoldTask, 'id' | 'weight' | 'critical' | 'pool'>): FoldTask => ({
  ...base,
  title: t.title,
  prompt: t.prompt,
  goal: t.kind === 'assign' ? goalFlat : goalFind,
  concepts: t.concepts,
  fold: { widget: 'fold.cp', task: { ...t, id: base.id } },
});

export const constructFold = (t: ConstructTaskDef, base: Pick<FoldTask, 'id' | 'weight' | 'critical' | 'pool'>, maxFolds?: number): FoldTask => ({
  ...base,
  title: t.title,
  prompt: t.prompt,
  goal: maxFolds ? bi(`${t.goal.label.ru}: построена не больше чем за ${maxFolds} складок`, `${t.goal.label.en}: constructed in at most ${maxFolds} folds`) : bi(`${t.goal.label.ru}: построена`, `${t.goal.label.en}: constructed`),
  concepts: t.concepts,
  fold: { widget: 'fold.construct', task: { ...t, id: base.id }, ...(maxFolds ? { maxFolds } : {}) },
});

export const PART4: OrigamiExamDef = {
  id: 'origami.exam.part4',
  block: 'origami',
  kind: 'block',
  title: bi('Экзамен части 4: математика складывания', 'Part 4 exam: the mathematics of folding'),
  intro: bi(
    'Экзамен проверяет двенадцатый и тринадцатый модули: почему узор складывается и как строить складыванием. Узоры и построения экзамена в уроках не встречались. Узоры проверяет движок, и засчитывается любое назначение гор и долин, при котором бумага складывается; построение засчитывается, когда нужная точка или линия есть на листе.',
    'The exam checks modules twelve and thirteen: why a pattern folds and how to construct by folding. The patterns and constructions of the exam have not appeared in the lessons. The engine checks the patterns, and any assignment of mountains and valleys with which the paper folds is accepted; a construction counts when the required point or line is on the sheet.',
  ),
  minutes: 60,
  pass: 0.7,
  allowedDocs: [],
  tasks: [
    cpFold(twinAssign, { id: 'p4-assign-twin', weight: 25, critical: true, pool: 'assign' }),
    cpFold(sixAssign, { id: 'p4-assign-six', weight: 25, critical: true, pool: 'assign' }),
    cpFold(twinFind, { id: 'p4-find-twin', weight: 15, pool: 'find' }),
    cpFold(sixFind, { id: 'p4-find-six', weight: 15, pool: 'find' }),
    constructFold(fifthTask('p4-fifth-left', 'left'), { id: 'p4-fifth-left', weight: 20, pool: 'fifth' }, 5),
    constructFold(fifthTask('p4-fifth-bottom', 'bottom'), { id: 'p4-fifth-bottom', weight: 20, pool: 'fifth' }, 5),
    constructFold(trisectTask('p4-trisect-60', 60), { id: 'p4-trisect-60', weight: 20, pool: 'trisect' }),
    constructFold(trisectTask('p4-trisect-72', 72), { id: 'p4-trisect-72', weight: 20, pool: 'trisect' }),
    {
      id: 'p4-kawasaki',
      weight: 10,
      kind: 'quiz',
      item: mcq(
        'origami.exam.part4.kawasaki',
        bi('В вершине сходятся четыре складки. Если обходить вершину против часовой стрелки, три угла между складками равны 50°, 90° и 130°. Каким должен быть четвёртый угол, чтобы вершина сложилась плоско?', 'Four creases meet at a vertex. Going round it counter-clockwise, three of the angles between the creases are 50°, 90° and 130°. What must the fourth angle be for the vertex to fold flat?'),
        ['90°', bi('Четвёртый угол и так равен 360° − 270° = 90°, и теорема Кавасаки выполняется: углы через один дают 50° + 130° = 180° и 90° + 90° = 180°.', 'The fourth angle is 360° − 270° = 90° anyway, and Kawasaki’s theorem holds: alternate angles give 50° + 130° = 180° and 90° + 90° = 180°.')],
        [
          ['130°', bi('С углом 130° сумма углов вокруг вершины превысит 360°, а на плоском листе она всегда 360°.', 'With 130° the angles round the vertex would exceed 360°, while on a flat sheet they always add up to 360°.')],
          ['50°', bi('50° получится, если считать, что противоположные углы должны быть равны; теорема требует другого: суммы углов через один равны 180°.', '50° comes from assuming opposite angles must be equal; the theorem asks something else: alternate angles add up to 180°.')],
          [bi('такой вершины не бывает', 'no such vertex exists'), bi('Бывает: углы в сумме дают 360°, а суммы через один равны 180°, так что вершина складывается.', 'It does exist: the angles add up to 360° and the alternate sums are 180°, so the vertex folds.')],
        ],
        ['origami.kawasaki', 'origami.single-vertex'],
      ),
    },
    {
      id: 'p4-beyond-svg',
      weight: 10,
      beyond: true,
      kind: 'quiz',
      item: mcq(
        'origami.exam.part4.beyond-svg',
        bi('Программа Flat-Folder Джейсона Ку находит порядок слоёв для узора складок, и узор можно загрузить в неё картинкой SVG. Найдите в её описании (https://github.com/origamimagiro/flat-folder), какого цвета должна быть линия в SVG, чтобы программа прочитала её как долину.', 'Jason Ku’s Flat-Folder finds the layer order of a crease pattern, and a pattern can be loaded into it as an SVG picture. Find in its description (https://github.com/origamimagiro/flat-folder) which colour a line in the SVG must have for the program to read it as a valley.'),
        [bi('синего', 'blue'), bi('Описание говорит, что цвета линии red, blue и gray читаются как M, V и F; долина — синяя.', 'The description says that stroke colours red, blue and gray are read as M, V and F; a valley is blue.')],
        [
          [bi('красного', 'red'), bi('Красную линию программа читает как гору.', 'The program reads a red line as a mountain.')],
          [bi('серого', 'gray'), bi('Серая линия — плоская складка F, которая не сгибается.', 'A gray line is a flat crease F that is not folded.')],
          [bi('чёрного', 'black'), bi('Линию другого цвета, в том числе чёрную, программа считает складкой без назначения (U).', 'A line of any other colour, black included, is read as an unassigned crease (U).')],
        ],
        ['origami.crease-pattern', 'origami.mv-assignment'],
      ),
    },
  ],
};
