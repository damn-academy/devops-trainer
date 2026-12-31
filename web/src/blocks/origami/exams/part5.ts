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
import { mcq, predictTask } from './shared';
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
    predictTask({ id: 'p5-read-frame', weight: 15 }, 'frame-tile', bi('рамка со сменой цвета', 'colour-change frame'), ['origami.diagram-step', 'origami.colour-change']),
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
        'origami.exam.part5.river',
        bi('В упаковке для модели с туловищем между кругами передних и задних лап лежит полоса постоянной ширины, которая огибает круги, как река. Чему в дереве модели соответствует эта река?', 'In the packing of a model with a body, a band of constant width lies between the circles of the front and the hind legs and winds round them like a river. What does the river stand for in the model’s tree?'),
        [bi('Внутренней ветке дерева, туловищу между плечами и бёдрами: ширина реки равна длине этой ветки в масштабе.', 'An inner branch of the tree, the body between the shoulders and the hips: the river’s width is that branch’s length at the scale.'), bi('Круги отвечают концевым веткам, а реки внутренним, которые разделяют группы клапанов.', 'Circles stand for the end branches and rivers for the inner ones that separate groups of flaps.')],
        [
          [bi('Хвосту, потому что он длиннее лап.', 'The tail, because it is longer than the legs.'), bi('Хвост — концевая ветка, и ему соответствует круг, а не река.', 'The tail is an end branch, and it gets a circle, not a river.')],
          [bi('Пустому месту листа, которое уйдёт в отходы.', 'Empty paper that will be wasted.'), bi('Река — не отходы: эта часть бумаги станет туловищем модели.', 'A river is not waste: this part of the paper becomes the body of the model.')],
          [bi('Складке, по которой модель сгибают пополам.', 'The crease that folds the model in half.'), bi('Река — полоса бумаги, а не одна складка; её ширина задаёт длину туловища.', 'A river is a band of paper, not a single crease; its width sets the length of the body.')],
        ],
        ['origami.river', 'origami.tree', 'origami.circle-packing'],
      ),
    },
    {
      id: 'p5-bp',
      weight: 10,
      kind: 'quiz',
      item: mcq(
        'origami.exam.part5.bp',
        bi('В классическом box pleating узор строится на квадратной сетке. Под какими углами к сторонам листа идут все складки такого узора?', 'In classic box pleating the pattern is built on a square grid. At which angles to the sides of the sheet do all its creases run?'),
        [bi('под углами, кратными 45°: вдоль сетки и по диагоналям её клеток', 'at multiples of 45°: along the grid and along the diagonals of its cells'), bi('Классический box pleating обходится горизонтальными, вертикальными и диагональными складками; сетку 22,5° добавляют, когда нужны другие углы.', 'Classic box pleating uses horizontal, vertical and diagonal creases only; the 22.5° grid is added when other angles are needed.')],
        [
          [bi('под любыми углами, которые получились при упаковке', 'at whatever angles the packing produced'), bi('Произвольные углы дают узоры по методу кругов, а box pleating как раз сводит все складки к сетке.', 'Arbitrary angles come from the circle method; box pleating is exactly what reduces every crease to the grid.')],
          [bi('только вдоль сетки, без диагоналей', 'along the grid only, without diagonals'), bi('Без диагоналей бумага сложится только в гармошки; клапаны в box pleating держатся на диагональных складках.', 'Without diagonals the paper only pleats; flaps in box pleating rest on diagonal creases.')],
          [bi('под углами, кратными 30°', 'at multiples of 30°'), bi('Углы 30° и 60° дают треугольную сетку, а box pleating строится на квадратной.', '30° and 60° belong to a triangular grid; box pleating is built on a square one.')],
        ],
        ['origami.box-pleating', 'origami.grid'],
      ),
    },
    {
      id: 'p5-foldcut',
      weight: 10,
      kind: 'quiz',
      item: mcq(
        'origami.exam.part5.foldcut',
        bi('Вам нужно вырезать из листа силуэт ёлки из прямых отрезков, сделав всего один прямой разрез ножницами. Что говорит теорема об одном разрезе?', 'You need to cut a fir tree silhouette made of straight segments out of a sheet with a single straight cut of the scissors. What does the fold-and-cut theorem say?'),
        [bi('Лист всегда можно сложить так, что все стороны силуэта лягут на одну прямую, и тогда одного разреза хватит.', 'The sheet can always be folded so that every side of the silhouette lies on one line, and then one cut is enough.'), bi('Демейн, Демейн и Любив доказали в 1998 году, что так можно вырезать любой набор многоугольников из прямых отрезков.', 'Demaine, Demaine and Lubiw proved in 1998 that any set of polygons with straight sides can be cut out this way.')],
        [
          [bi('Одним разрезом можно вырезать только выпуклые фигуры.', 'Only convex shapes can be cut out with one cut.'), bi('Теорема не требует выпуклости: звёзды и ёлки тоже вырезаются одним разрезом.', 'The theorem does not need convexity: stars and fir trees are cut with one cut too.')],
          [bi('Одним разрезом можно вырезать только симметричные фигуры.', 'Only symmetric shapes can be cut out with one cut.'), bi('Симметрия упрощает складывание, но теорема верна для любых многоугольников.', 'Symmetry makes folding easier, but the theorem holds for any polygons.')],
          [bi('Для ёлки нужно столько разрезов, сколько у неё сторон.', 'A fir tree needs as many cuts as it has sides.'), bi('Теорема опровергает это утверждение, потому что складывание сводит все стороны к одной прямой.', 'That is exactly what the theorem refutes: folding brings all the sides onto one line.')],
        ],
        ['origami.fold-and-cut-theorem'],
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
