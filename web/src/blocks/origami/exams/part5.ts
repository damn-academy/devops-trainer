// Exam of part 5 «Проектирование» (modules 14–16). The critical task is a
// circle packing for a given tree; then reading a colour-change diagram, the
// scale of a base, rivers, box pleating, the fold-and-cut theorem and a task
// beyond the course in the Flat-Folder manual.
//
// Sources: Robert J. Lang, «Origami Design Secrets», 2nd ed., 2011 (tree
// method, circles and rivers, scale, box pleating on 90° and 45° lines);
// Demaine, Demaine, Lubiw, «Folding and cutting paper», 1998,
// https://erikdemaine.org/foldcut/; Flat-Folder,
// https://github.com/origamimagiro/flat-folder («upload a crease pattern in
// FOLD, SVG, OPX, or CP file formats»).

import { bi, type Bi } from '../../../core/i18n';
import { animalPacking, animalTree, birdPacking, birdTree } from './patterns';
import { foldUnfold } from '../../../engine/fold/ops';
import { L, P } from '../../../engine/fold/refs';
import { after, dia, no, ops, pickTask, yes } from '../pick-kit';
import { M, mcq } from './shared';
import type { FoldTask, OrigamiExamDef, TreeDef } from './types';

export function packTask(base: Pick<FoldTask, 'id' | 'weight' | 'critical' | 'pool'>, tree: TreeDef, ref: { scale: number; at: Record<string, [number, number]> }, minScale: number, name: Bi, shape: Bi): FoldTask {
  return {
    ...base,
    title: bi(`Упаковка кругов: ${name.ru}`, `Circle packing: ${name.en}`),
    prompt: bi(
      `Модель задана деревом: ${shape.ru} Длины веток указаны на дереве. Расставьте концы веток на квадратном листе так, чтобы круги и реки не перекрывались, то есть чтобы любые два конца стояли друг от друга не ближе, чем длина пути между ними по дереву, умноженная на масштаб. Масштаб должен получиться не меньше ${String(minScale).replace('.', ',')}.`,
      `The model is given by a tree: ${shape.en} The lengths of the branches are on the tree. Place the ends of the branches on the square sheet so that the circles and rivers do not overlap, that is, any two ends are at least the length of the path between them in the tree, times the scale, apart. The scale must be at least ${minScale}.`,
    ),
    goal: bi(`Упаковка без перекрытий с масштабом не меньше ${String(minScale).replace('.', ',')}`, `A packing without overlaps at a scale of at least ${minScale}`),
    concepts: ['origami.tree', 'origami.circle-packing', 'origami.river', 'origami.scale-of-base'],
    fold: { widget: 'fold.design', tree, minScale, reference: ref },
  };
}

export const animalPack = (base: Pick<FoldTask, 'id' | 'weight' | 'critical' | 'pool'>) =>
  packTask(base, animalTree, animalPacking, 0.25, bi('четвероногий зверь', 'a four-legged animal'), bi('от плеч отходят голова и две передние лапы, от бёдер две задние лапы и хвост, плечи и бёдра соединяет туловище, и все ветки одной длины.', 'the head and two front legs leave the shoulders, the two hind legs and the tail leave the hips, the body joins shoulders and hips, and all branches have the same length.'));
export const birdPack = (base: Pick<FoldTask, 'id' | 'weight' | 'critical' | 'pool'>) =>
  packTask(base, birdTree, birdPacking, 0.33, bi('птица с длинными крыльями', 'a bird with long wings'), bi('из одной точки тела выходят голова и хвост длиной 1 и два крыла длиной 2.', 'the head and the tail of length 1 and two wings of length 2 leave one point of the body.'));

export const PART5: OrigamiExamDef = {
  id: 'origami.exam.part5',
  block: 'origami',
  kind: 'block',
  title: bi('Экзамен части 5: проектирование', 'Part 5 exam: design'),
  intro: bi(
    'Экзамен проверяет модули с четырнадцатого по шестнадцатый: проектирование по дереву, box pleating, один разрез и жёсткое оригами. В ключевом задании нужно упаковать круги для дерева, которого в уроках не было; упаковку проверяет движок, и засчитывается любая расстановка без перекрытий с нужным масштабом.',
    'The exam checks modules fourteen to sixteen: design from a tree, box pleating, one cut and rigid origami. The key task is to pack circles for a tree the lessons have not shown; the engine checks the packing, and any placement without overlaps at the required scale is accepted.',
  ),
  minutes: 50,
  pass: 0.7,
  allowedDocs: [],
  tasks: [
    animalPack({ id: 'p5-pack-animal', weight: 30, critical: true, pool: 'pack' }),
    birdPack({ id: 'p5-pack-bird', weight: 30, critical: true, pool: 'pack' }),
    pickTask('p5-read-frame', {
      weight: 15,
      title: bi('Шаг схемы: рамка со сменой цвета', 'A diagram step: the colour-change frame'),
      goal: bi('Выбрана бумага после показанного шага', 'The paper after the shown step is chosen'),
      concepts: ['origami.diagram-step', 'origami.colour-change'],
      prompt: bi(
        'Перед вами последний шаг схемы рамки, которой нет в курсе: лист лежит цветной стороной вверх, верхняя и нижняя белые полосы уже загнуты. Какой станет бумага после этого шага?',
        'This is the last step of the diagram of a frame the course does not teach: the sheet lies colour side up, and the top and bottom white strips are already folded. What will the paper look like after this step?',
      ),
      figure: dia(M('frame-tile'), 5),
      options: [
        yes({ pic: after(M('frame-tile'), 5) }, bi('Левый и правый края сложены долиной к линиям четвертей вместе с уже загнутыми полосами, и белая рамка замкнулась со всех четырёх сторон.', 'The left and right edges are valley-folded to the quarter lines together with the strips already folded, and the white frame is closed on all four sides.')),
        no({ pic: after(M('frame-tile'), 4) }, bi('Это бумага до шага: белые полосы есть только сверху и снизу, а боковые края ещё не загнуты.', 'This is the paper before the step: there are white strips only at the top and bottom, and the side edges are not folded yet.')),
        no({ pic: after(M('frame-tile'), 3) }, bi('Здесь намечены только линии четвертей, и ни одна полоса не загнута, а шаг складывает боковые края поверх уже загнутых полос.', 'Here only the quarter lines are creased and no strip is folded, while the step folds the side edges over the strips already folded.')),
      ],
    }),
    {
      id: 'p5-scale',
      weight: 10,
      kind: 'quiz',
      item: mcq(
        'origami.exam.part5.scale',
        bi('Упаковка кругов для вашей модели дала масштаб 0,25: ветка дерева длиной 1 занимает четверть стороны листа. Вы складываете модель из квадрата со стороной 30 см. Какой длины выйдет лапа, которой на дереве соответствует ветка длиной 1?', 'The circle packing of your model gave a scale of 0.25: a branch of length 1 takes a quarter of the side of the sheet. You fold the model from a 30 cm square. How long will a leg come out whose branch in the tree has length 1?'),
        [bi('около 7,5 см', 'about 7.5 cm'), bi('Длина клапана равна длине ветки, умноженной на масштаб и на сторону листа: 1 × 0,25 × 30 = 7,5 см.', 'A flap’s length is the branch length times the scale times the side of the sheet: 1 × 0.25 × 30 = 7.5 cm.')],
        [
          [bi('около 30 см', 'about 30 cm'), bi('Вся сторона листа на одну лапу не уходит: масштаб показывает, какая доля стороны приходится на ветку длиной 1.', 'A leg does not take the whole side: the scale says what share of the side a branch of length 1 takes.')],
          [bi('около 15 см', 'about 15 cm'), bi('15 см получится при масштабе 0,5; здесь масштаб вдвое меньше.', '15 cm would need a scale of 0.5; this scale is half that.')],
          [bi('около 1,9 см', 'about 1.9 cm'), bi('Так выйдет, если умножить масштаб на себя, будто он относится к площади; масштаб относится к длине.', 'That comes from squaring the scale as if it referred to area; the scale refers to length.')],
        ],
        ['origami.scale-of-base', 'origami.tree'],
      ),
    },
    {
      id: 'p5-river',
      weight: 10,
      kind: 'quiz',
      item: mcq(
        'origami.exam.part5.river-gap',
        bi('У зверя ноги длиной 1 и туловище длиной 2, а масштаб упаковки 0,2. Передняя и задняя лапа одной стороны растут из разных концов туловища. На каком наименьшем расстоянии друг от друга можно поставить кончики этих лап на листе?', 'An animal has legs of length 1 and a body of length 2, and the scale of the packing is 0.2. The front and hind legs of one side grow from different ends of the body. What is the smallest distance at which the tips of these legs can stand on the sheet?'),
        [bi('0,8 стороны листа', '0.8 of the side of the sheet'), bi('Путь по дереву идёт по ноге, по туловищу и по второй ноге: 1 + 2 + 1 = 4, а в масштабе 0,2 это 0,8 стороны. Между кругами лап лежит река туловища шириной 0,4.', 'The path in the tree runs along a leg, the body and the other leg: 1 + 2 + 1 = 4, and at a scale of 0.2 that is 0.8 of the side. The river of the body, 0.4 wide, lies between the circles of the legs.')],
        [
          [bi('0,4 стороны листа', '0.4 of the side of the sheet'), bi('0,4 — сумма радиусов двух кругов. Так стоят лапы, растущие из одной развилки, а здесь между ними ещё река туловища.', '0.4 is the sum of the radii of the two circles. That is how legs from one branching stand, while here the river of the body lies between them too.')],
          [bi('0,6 стороны листа', '0.6 of the side of the sheet'), bi('Так выйдет, если положить туловищу ширину одной ноги. Река шириной равна длине туловища в масштабе, то есть 2 × 0,2 = 0,4.', 'That comes from giving the body the width of one leg. The river is as wide as the body is long at the scale, that is 2 × 0.2 = 0.4.')],
          [bi('4 стороны листа', '4 sides of the sheet'), bi('Длину пути забыли умножить на масштаб, и кончики не поместились бы на листе.', 'The path length was not multiplied by the scale, and the tips would not fit on the sheet.')],
        ],
        ['origami.river', 'origami.tree', 'origami.circle-packing', 'origami.scale-of-base'],
      ),
    },
    pickTask('p5-bp', {
      weight: 10,
      title: bi('Узор на сетке box pleating', 'A pattern on a box-pleating grid'),
      goal: bi('Выбран узор, который ложится на квадратную сетку', 'The pattern that fits the square grid is chosen'),
      concepts: ['origami.box-pleating', 'origami.grid'],
      prompt: bi('Какой из этих узоров складок можно целиком разметить на квадратной сетке классического box pleating?', 'Which of these crease patterns can be laid out entirely on the square grid of classic box pleating?'),
      options: [
        yes({ pic: ops([
          foldUnfold({ line: L.through(P.mid('bottom'), P.mid('top')), moving: P.corner('br') }),
          foldUnfold({ line: L.through(P.mid('left'), P.mid('right')), moving: P.corner('tl') }),
          foldUnfold({ line: L.diag('a'), moving: P.corner('br') }),
          foldUnfold({ line: L.diag('b'), moving: P.corner('tr') }),
        ], 'state') }, bi('Средние линии идут вдоль сетки, а диагонали под 45°, по диагоналям её клеток. Других направлений классический box pleating и не допускает.', 'The midlines run along the grid and the diagonals at 45°, along the diagonals of its cells. Classic box pleating allows no other directions.')),
        no({ pic: ops([
          foldUnfold({ line: L.through(P.mid('bottom'), P.mid('top')), moving: P.corner('br') }),
          foldUnfold({ line: L.diag('a'), moving: P.corner('br') }),
          foldUnfold({ line: L.through(P.corner('bl'), P.mid('top')), moving: P.corner('br') }),
        ], 'state') }, bi('Складка из левого нижнего угла в середину верхнего края идёт под углом около 63° к нижнему краю. Угол не кратен 45°, и на квадратной сетке такой линии нет.', 'The crease from the bottom left corner to the middle of the top edge runs at about 63° to the bottom edge. That angle is not a multiple of 45°, and the square grid has no such line.')),
        no({ pic: ops([
          foldUnfold({ line: L.diag('a'), moving: P.corner('br') }),
          foldUnfold({ line: L.diag('b'), moving: P.corner('tr') }),
          foldUnfold({ line: L.foldEdgeTo(L.edge('bottom'), L.diag('a')), moving: P.corner('br') }),
        ], 'state') }, bi('Складка, которая кладёт нижний край на диагональ, идёт под 22,5°. Такие линии дают сетку 22,5°, а не классический box pleating.', 'The crease that lays the bottom edge on the diagonal runs at 22.5°. Such lines belong to the 22.5° grid, not to classic box pleating.')),
      ],
    }),
    {
      id: 'p5-foldcut',
      weight: 10,
      kind: 'quiz',
      item: mcq(
        'origami.exam.part5.foldcut-frame',
        bi('Для открытки нужна рамка: квадрат со стороной 8\u00a0см, из середины которого вырезан квадрат со стороной 4\u00a0см. Можно ли вырезать всю рамку, внешний и внутренний контур, одним прямым разрезом?', 'A card needs a frame: an 8\u00a0cm square with a 4\u00a0cm square cut out of its middle. Can the whole frame, the outer and the inner outline, be cut out with one straight cut?'),
        [bi('Можно: лист складывают так, что все восемь сторон обоих квадратов ложатся на одну прямую, и один разрез отделяет рамку.', 'Yes: the sheet is folded so that all eight sides of both squares lie on one line, and one cut separates the frame.'), bi('Теорема об одном разрезе верна для любого набора отрезков, в том числе для фигуры с дырой: складки прямого скелета и перпендикуляров укладывают на линию разреза оба контура сразу.', 'The fold-and-cut theorem holds for any set of segments, a shape with a hole included: the creases of the straight skeleton and the perpendiculars lay both outlines on the cut line at once.')],
        [
          [bi('Нельзя: одним разрезом вырезают только одну фигуру без дыр.', 'No: one cut gives only a single shape without holes.'), bi('Теорема не ограничивает число контуров: Демейны и Любив доказали её для любого рисунка из прямых отрезков.', 'The theorem does not limit the number of outlines: the Demaines and Lubiw proved it for any drawing of straight segments.')],
          [bi('Нужно два разреза, по одному на каждый квадрат.', 'Two cuts are needed, one for each square.'), bi('Два разреза понадобились бы без складывания. Складки кладут оба контура на одну прямую, и хватает одного разреза.', 'Two cuts would be needed without folding. The creases lay both outlines on one line, and one cut is enough.')],
          [bi('Можно, только если внутренний квадрат повернуть на 45°.', 'Only if the inner square is turned by 45°.'), bi('Поворот меняет узор складок, но не возможность разреза: рамка вырезается одним разрезом при любом положении внутреннего квадрата.', 'Turning changes the crease pattern but not whether the cut is possible: the frame is cut out with one cut whatever the position of the inner square.')],
        ],
        ['origami.fold-and-cut-theorem', 'origami.straight-skeleton'],
      ),
    },
    {
      id: 'p5-beyond-formats',
      weight: 15,
      beyond: true,
      kind: 'quiz',
      item: mcq(
        'origami.exam.part5.beyond-formats',
        bi('Свой узор складок вы хотите проверить в программе Flat-Folder Джейсона Ку. Найдите в её описании (https://github.com/origamimagiro/flat-folder), в каких форматах она принимает узор.', 'You want to check your crease pattern in Jason Ku’s Flat-Folder. Find in its description (https://github.com/origamimagiro/flat-folder) which formats it accepts for a pattern.'),
        ['FOLD, SVG, OPX, CP', bi('Описание предлагает загрузить узор в форматах FOLD, SVG, OPX или CP.', 'The description asks you to upload a pattern in FOLD, SVG, OPX or CP format.')],
        [
          ['FOLD, STL, OBJ, PNG', bi('STL и OBJ — форматы трёхмерных моделей, в которые сохраняет сложенную форму Origami Simulator, а не форматы узоров для Flat-Folder.', 'STL and OBJ are 3D model formats that Origami Simulator exports the folded form to, not pattern formats of Flat-Folder.')],
          ['SVG, PNG, PDF', bi('Картинки PNG и PDF программа не читает: ей нужны линии с назначениями.', 'The program does not read PNG or PDF pictures: it needs lines with assignments.')],
          [bi('только FOLD', 'FOLD only'), bi('FOLD программа читает, но не только его.', 'The program reads FOLD, but not only FOLD.')],
        ],
        ['origami.crease-pattern'],
      ),
    },
  ],
};
