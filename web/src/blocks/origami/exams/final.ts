// The final exam of the course (plan §10), `origami.exam.final`: only virtual
// tasks and «explain», variants drawn from pools by the seed, a retake after
// 24 hours with another variant, 70% and every critical task to pass. Its
// models, patterns and trees are not in the lessons: the exam models live in
// models/exam/ and are hidden from the catalogue.
//
//  Part A (25): reading an unknown diagram, three steps in a row (critical);
//               an inside reverse fold and a petal fold on new models.
//  Part B (15): colouring a modular assembly, counting its units.
//  Part C (35): mountains and valleys on an unknown pattern (critical), the
//               crease that breaks a pattern, a fifth of a side, trisection.
//  Part D (25): a circle packing for a given tree (critical), engineering and
//               history (with two «explain» questions), and 10 points beyond
//               the course in the documentation of Origami Simulator and
//               Flat-Folder.
//
// Sources of the quiz facts: those of part4.ts, part5.ts and part6.ts;
// Origami Simulator, https://github.com/amandaghassaei/OrigamiSimulator
// («Export FOLD files or 3D models ( STL or OBJ ) of the folded state»);
// Flat-Folder, https://github.com/origamimagiro/flat-folder (the Kawasaki
// check flags a vertex whose error «is greater than 0.00001»).

import { FINAL_EXAM_ID } from './ids';
import { bi } from '../../../core/i18n';
import { miuraBlock, squareTwist, twinVertices } from './patterns';
import { assignTask, constructFold, cpFold, fifthTask, findTask, trisectTask } from './part4';
import { animalPack, birdPack } from './part5';
import { engineering, explainEngineering, explainHistory, history } from './part6';
import { foldTask, mcq, predictTask, technique } from './shared';
import type { FoldTask, OrigamiExamDef } from './types';

const READ = ['origami.notation', 'origami.diagram-step', 'origami.inside-reverse', 'origami.petal-fold'];

const reversePrompt = bi(
  'Модель на листе остановилась перед шагом, в котором клапан выворачивают обратной складкой внутрь. Справа показано, какой она должна стать. Сложите её до образца: найдите, где проходит линия сгиба, и выверните клапан между его слоями. Засчитывается результат, а не порядок движений.',
  'The model on the sheet has stopped before the step in which a flap is turned with an inside reverse fold. The reference on the right shows what it must become. Fold it to the reference: find where the fold line runs and turn the flap inside out between its layers. The result counts, not the order of the moves.',
);
const petalPrompt = bi(
  'Модель на листе остановилась перед шагом с «лепестком»: верхний слой поднимают вверх, а его края складываются к середине по заранее намеченным линиям. Справа показано, какой модель должна стать. Сложите её до образца. Засчитывается результат, а не порядок движений.',
  'The model on the sheet has stopped before a petal fold: the top layer is lifted while its edges fold to the middle along the creases made beforehand. The reference on the right shows what the model must become. Fold it to the reference. The result counts, not the order of the moves.',
);

const assembly = (id: string, model: string, name: { ru: string; en: string }, units: number): FoldTask => ({
  id,
  weight: 10,
  pool: 'b-colour',
  title: bi(`Раскраска сборки: ${name.ru}`, `Colouring an assembly: ${name.en}`),
  prompt: bi(
    `Перед вами сборочная карта модели «${name.ru}» из ${units} модулей Сонобе. Раскрасьте модули в три цвета так, чтобы у каждой пирамидки все три модуля были разного цвета. Цвет модуля меняется нажатием на него; засчитывается любая раскраска, которая выполняет правило.`,
    `This is the assembly map of “${name.en}”, made of ${units} Sonobe units. Colour the units in three colours so that the three units of every pyramid have different colours. A click on a unit changes its colour; any colouring that keeps the rule is accepted.`,
  ),
  goal: bi('У каждой пирамидки три модуля разного цвета', 'Every pyramid has three units of different colours'),
  concepts: ['origami.assembly-map', 'origami.colouring-rule', 'origami.three-colouring'],
  fold: {
    widget: 'fold.assembly',
    model,
    colours: 3,
    rule: 'faces-distinct',
    reference: 'Colour each unit by the edge class of its polyhedron edge: a proper 3-edge-colouring in which every triangular face sees three colours (octahedron: the axis the edge does not touch; icosahedron: a Tait colouring of the dual dodecahedron).',
  },
});

export const FINAL: OrigamiExamDef = {
  id: FINAL_EXAM_ID,
  block: 'origami',
  kind: 'capstone',
  title: bi('Итоговый экзамен курса «Оригами»', 'Final exam of the origami course'),
  intro: bi(
    'Итоговый экзамен проверяет весь курс: чтение схем и приёмы, модульные сборки, математику складывания, проектирование, инженерию и историю. Модели, узоры и деревья экзамена в уроках не встречались, поэтому опираться придётся на понятое, а не на запомненное. Все задания виртуальные: складывание, узоры, построения и упаковки проверяет движок по состоянию бумаги и по геометрии, и засчитывается любое верное решение. Для сдачи нужно 70 % баллов и все три критических задания; повторить экзамен с другим вариантом можно через сутки.',
    'The final exam checks the whole course: reading diagrams and techniques, modular assemblies, the mathematics of folding, design, engineering and history. Its models, patterns and trees have not appeared in the lessons, so you rely on what you understood, not on what you remember. Every task is virtual: the engine checks folding, patterns, constructions and packings by the state of the paper and by geometry, and any correct solution is accepted. To pass you need 70% of the points and all three critical tasks; a retake with another variant opens after a day.',
  ),
  minutes: 120,
  pass: 0.7,
  allowedDocs: [],
  explain: [explainEngineering, explainHistory],
  tasks: [
    // Part A: reading diagrams and techniques.
    predictTask({ id: 'f-a-read-penguin', weight: 15, critical: true, pool: 'a-read' }, 'penguin', bi('пингвин', 'penguin'), READ),
    predictTask({ id: 'f-a-read-sailfish', weight: 15, critical: true, pool: 'a-read' }, 'sailfish', bi('рыба-парусник', 'sailfish'), READ),
    predictTask({ id: 'f-a-read-heron', weight: 15, critical: true, pool: 'a-read' }, 'heron', bi('цапля', 'heron'), READ),
    foldTask({ id: 'f-a-reverse-heron', weight: 5, pool: 'a-reverse' }, 'heron', technique('heron', 'insideReverse'), bi('Цапля: обратная складка внутрь', 'Heron: the inside reverse fold'), reversePrompt, ['origami.inside-reverse']),
    foldTask({ id: 'f-a-reverse-tit', weight: 5, pool: 'a-reverse' }, 'crested-tit', technique('crested-tit', 'insideReverse'), bi('Хохлатая синица: обратная складка внутрь', 'Crested tit: the inside reverse fold'), reversePrompt, ['origami.inside-reverse']),
    foldTask({ id: 'f-a-reverse-hare', weight: 5, pool: 'a-reverse' }, 'hare', technique('hare', 'insideReverse'), bi('Заяц: обратная складка внутрь', 'Hare: the inside reverse fold'), reversePrompt, ['origami.inside-reverse']),
    foldTask({ id: 'f-a-petal-tit', weight: 5, pool: 'a-petal' }, 'crested-tit', technique('crested-tit', 'petal'), bi('Хохлатая синица: «лепесток»', 'Crested tit: the petal fold'), petalPrompt, ['origami.petal-fold']),
    foldTask({ id: 'f-a-petal-hare', weight: 5, pool: 'a-petal' }, 'hare', technique('hare', 'petal'), bi('Заяц: «лепесток»', 'Hare: the petal fold'), petalPrompt, ['origami.petal-fold']),

    // Part B: modular assembly.
    assembly('f-b-colour-octa', 'origami.model.sonobe-octahedron-12', { ru: 'звёздчатый октаэдр', en: 'stellated octahedron' }, 12),
    assembly('f-b-colour-icosa', 'origami.model.sonobe-icosahedron-30', { ru: 'звёздчатый икосаэдр', en: 'stellated icosahedron' }, 30),
    {
      id: 'f-b-count',
      weight: 5,
      kind: 'quiz',
      item: mcq(
        'origami.exam.final.count',
        bi('Друг хочет сложить к празднику шар из модулей Сонобе, у которого каждая грань додекаэдра стала пятигранной пирамидкой. Модуль, как всегда, ложится вдоль одного ребра и даёт по половине двум соседним пирамидкам. Сколько модулей понадобится?', 'A friend wants to fold a ball of Sonobe units for the holiday in which every face of a dodecahedron has become a five-sided pyramid. As always, a unit lies along one edge and gives a half to each of the two neighbouring pyramids. How many units are needed?'),
        ['30', bi('У додекаэдра двенадцать пятиугольных граней, по пять рёбер у каждой, и каждое ребро общее для двух граней: 12 × 5 / 2 = 30. Пирамидки над пятиугольниками отличаются от треугольных, но счёт модулей по рёбрам тот же.', 'The dodecahedron has twelve pentagonal faces with five edges each, and every edge is shared by two faces: 12 × 5 / 2 = 30. Pyramids over pentagons differ from triangular ones, but units are counted by edges all the same.')],
        [
          ['12', bi('Двенадцать — это число граней додекаэдра; модули считают по рёбрам.', 'Twelve is the number of faces of the dodecahedron; units are counted by edges.')],
          ['60', bi('60 получится, если не учесть, что каждое ребро принадлежит двум граням сразу.', '60 comes from forgetting that every edge belongs to two faces at once.')],
          ['20', bi('Двадцать — это число вершин додекаэдра, а модули считают по рёбрам.', 'Twenty is the number of vertices of the dodecahedron, but units are counted by edges.')],
        ],
        ['origami.sonobe-unit', 'origami.polyhedron-edge-vertex-face', 'origami.euler-formula'],
      ),
    },

    // Part C: the mathematics of folding.
    cpFold(assignTask('f-c-assign-45', twinVertices(45), 'global', bi('Две вершины с углами по 45°', 'Two vertices with 45° angles'), bi('На листе две вершины по четыре складки, связанные общей складкой; маленькие углы у них по 45°. Назначений нет. Расставьте горы и долины так, чтобы весь узор сложился плоско.', 'The sheet has two vertices of four creases joined by a shared crease; their small angles are 45° each. There are no assignments. Assign mountains and valleys so that the whole pattern folds flat.'), bi('В каждой вершине три складки одного вида и одна другого (Маэкава), и отличаться должна складка у маленького угла («большой — маленький — большой»); общая складка должна подойти обеим вершинам.', 'Each vertex has three creases of one kind and one of the other (Maekawa), and the odd one must border a small angle (big–little–big); the shared crease must suit both vertices.')), { id: 'f-c-assign-45', weight: 15, critical: true, pool: 'c-assign' }),
    cpFold(assignTask('f-c-assign-70', twinVertices(70), 'global', bi('Две вершины с углами по 70°', 'Two vertices with 70° angles'), bi('На листе две вершины по четыре складки, связанные общей складкой; маленькие углы у них по 70°. Назначений нет. Расставьте горы и долины так, чтобы весь узор сложился плоско.', 'The sheet has two vertices of four creases joined by a shared crease; their small angles are 70° each. There are no assignments. Assign mountains and valleys so that the whole pattern folds flat.'), bi('В каждой вершине три складки одного вида и одна другого (Маэкава), и отличаться должна складка у маленького угла («большой — маленький — большой»); общая складка должна подойти обеим вершинам.', 'Each vertex has three creases of one kind and one of the other (Maekawa), and the odd one must border a small angle (big–little–big); the shared crease must suit both vertices.')), { id: 'f-c-assign-70', weight: 15, critical: true, pool: 'c-assign' }),
    cpFold(findTask('f-c-find-miura', miuraBlock(), 7, [7], bi('Ошибка в узоре Миуры', 'The error in a Miura pattern'), bi('В этом куске узора Миуры горы и долины расставлены, но одна складка согнута не тем способом, и узор не складывается. Найдите её и нажмите на неё.', 'The mountains and valleys of this piece of a Miura pattern are assigned, but one crease is folded the wrong way and the pattern does not fold. Find it and click it.'), bi('Горизонтальная складка в середине нижнего ряда согнута так же, как её соседки, а в узоре Миуры назначение горизонтальной складки меняется на каждом пересечении с зигзагом.', 'The horizontal crease in the middle of the lower row is folded like its neighbours, while in a Miura pattern a horizontal crease changes its assignment at every crossing with a zig-zag.')), { id: 'f-c-find-miura', weight: 8, pool: 'c-find' }),
    cpFold(findTask('f-c-find-twist', squareTwist(), 4, [4], bi('Ошибка в квадратном повороте', 'The error in a square twist'), bi('В этом квадратном повороте горы и долины расставлены, но одна складка согнута не тем способом, и поворот не складывается. Найдите её и нажмите на неё.', 'The mountains and valleys of this square twist are assigned, but one crease is folded the wrong way and the twist does not fold. Find it and click it.'), bi('У нижнего левого угла центрального квадрата обе складки-ступеньки согнуты одинаково, а в паре ступенек должны быть одна гора и одна долина.', 'At the bottom left corner of the central square both pleat creases are folded the same way, while a pair of pleats must be one mountain and one valley.')), { id: 'f-c-find-twist', weight: 8, pool: 'c-find' }),
    constructFold(fifthTask('f-c-fifth-left', 'left'), { id: 'f-c-fifth-left', weight: 6, pool: 'c-fifth' }, 5),
    constructFold(fifthTask('f-c-fifth-bottom', 'bottom'), { id: 'f-c-fifth-bottom', weight: 6, pool: 'c-fifth' }, 5),
    constructFold(trisectTask('f-c-trisect-54', 54), { id: 'f-c-trisect-54', weight: 6, pool: 'c-trisect' }),
    constructFold(trisectTask('f-c-trisect-81', 81), { id: 'f-c-trisect-81', weight: 6, pool: 'c-trisect' }),

    // Part D: design, engineering, history, beyond the course.
    animalPack({ id: 'f-d-pack-animal', weight: 10, critical: true, pool: 'd-pack' }),
    birdPack({ id: 'f-d-pack-bird', weight: 10, critical: true, pool: 'd-pack' }),
    { id: 'f-d-engineering', weight: 3, kind: 'quiz', item: { ...engineering, id: 'origami.exam.final.engineering' } },
    { id: 'f-d-history', weight: 2, kind: 'quiz', item: { ...history, id: 'origami.exam.final.history' } },
    {
      id: 'f-d-beyond-export',
      weight: 10,
      beyond: true,
      pool: 'd-beyond',
      kind: 'quiz',
      item: mcq(
        'origami.exam.final.beyond-export',
        bi('Вы сложили свою модель в Origami Simulator и хотите напечатать её на 3D-принтере. Найдите в описании программы (https://github.com/amandaghassaei/OrigamiSimulator), в каких форматах трёхмерной модели она сохраняет сложенное состояние.', 'You folded your model in Origami Simulator and want to print it on a 3D printer. Find in the program’s description (https://github.com/amandaghassaei/OrigamiSimulator) which 3D model formats it saves the folded state in.'),
        ['STL, OBJ', bi('Описание говорит, что сложенное состояние можно сохранить как FOLD или как трёхмерную модель в формате STL или OBJ.', 'The description says the folded state can be saved as FOLD or as a 3D model in STL or OBJ.')],
        [
          ['SVG, PDF', bi('SVG программа читает как узор складок, а PDF не сохраняет вовсе; трёхмерных моделей в этих форматах нет.', 'The program reads SVG as a crease pattern and does not save PDF at all; neither is a 3D model format.')],
          ['OPX, CP', bi('OPX и CP — форматы узоров, которые принимает Flat-Folder, а не трёхмерные модели.', 'OPX and CP are pattern formats Flat-Folder accepts, not 3D models.')],
          ['PNG, GIF', bi('Это форматы картинок, а не трёхмерных моделей.', 'These are image formats, not 3D models.')],
        ],
        ['origami.crease-pattern'],
      ),
    },
    {
      id: 'f-d-beyond-kawasaki',
      weight: 10,
      beyond: true,
      pool: 'd-beyond',
      kind: 'quiz',
      item: mcq(
        'origami.exam.final.beyond-kawasaki',
        bi('Flat-Folder отмечает вершины, которые нарушают теорему Кавасаки. Углы в файле никогда не бывают точными, поэтому программа сравнивает ошибку с порогом. Найдите в её описании (https://github.com/origamimagiro/flat-folder), какой это порог.', 'Flat-Folder marks the vertices that break Kawasaki’s theorem. Angles in a file are never exact, so the program compares the error with a threshold. Find in its description (https://github.com/origamimagiro/flat-folder) what the threshold is.'),
        ['0.00001', bi('Описание говорит, что вершина отмечается, когда ошибка по Кавасаки больше 0.00001.', 'The description says a vertex is marked when its Kawasaki error is greater than 0.00001.')],
        [
          ['0.01', bi('Такой порог пропустил бы заметно кривые узоры; в описании порог в тысячу раз меньше.', 'Such a threshold would let visibly skewed patterns through; the description gives one a thousand times smaller.')],
          ['1°', bi('Порог в описании задан числом без градусов и гораздо меньше одного градуса.', 'The description gives the threshold as a plain number, far below one degree.')],
          [bi('порога нет, нужна точность до последнего знака', 'there is no threshold, every digit must match'), bi('Без порога любая погрешность округления отметила бы вершину; поэтому программа и сравнивает с порогом.', 'Without a threshold any rounding error would mark a vertex; that is why the program compares with one.')],
        ],
        ['origami.kawasaki'],
      ),
    },
  ],
};

