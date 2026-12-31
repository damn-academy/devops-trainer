// Exam of part 1 «Первые модели» (modules 1–4; plan §10, §5). Reading an
// unknown diagram is the critical task; then a virtual folding, the bases,
// the notation, modules and the knotted pentagon, and one task beyond the
// course in the FOLD specification.
//
// Sources of the facts in the questions: FOLD-ENGINE.md §6 (the notation
// symbols); Yoshizawa–Randlett system, https://en.wikipedia.org/wiki/Yoshizawa%E2%80%93Randlett_system;
// Pentagon, https://en.wikipedia.org/wiki/Pentagon («A regular pentagon may be
// created from just a strip of paper by tying an overhand knot into the strip»);
// FOLD format 1.2, https://github.com/edemaine/fold/blob/main/doc/spec.md
// (edges_assignment, «Flat creases ("F") represent creases that are present but
// not folded»).

import { bi } from '../../../core/i18n';
import { exercise, foldTask, mcq, predictTask } from './shared';
import { after, dia, no, pickTask, yes } from '../pick-kit';
import type { OrigamiExamDef } from './types';

const READ = ['origami.notation', 'origami.diagram-step', 'origami.arrow-valley', 'origami.arrow-mountain', 'origami.turn-over'];
const FOLD = ['origami.valley', 'origami.mountain', 'origami.landmark'];

export const PART1: OrigamiExamDef = {
  id: 'origami.exam.part1',
  block: 'origami',
  kind: 'block',
  title: bi('Экзамен части 1: первые модели', 'Part 1 exam: first models'),
  intro: bi(
    'Экзамен проверяет то, чему учили первые четыре модуля: читать схему, складывать по ней, знать базовые формы и значки, собирать модули. Модели экзамена в курсе не встречались, поэтому предсказывать шаги придётся по значкам, а не по памяти. Задания со складыванием выполняются на виртуальном листе и засчитываются по состоянию бумаги.',
    'The exam checks what the first four modules taught: reading a diagram, folding from it, the bases and the symbols, assembling modules. The models of the exam have not appeared in the course, so you predict the steps from the symbols, not from memory. Folding tasks are done on a virtual sheet and judged by the state of the paper.',
  ),
  minutes: 45,
  pass: 0.7,
  allowedDocs: [],
  tasks: [
    predictTask({ id: 'p1-read-penguin', weight: 25, critical: true, pool: 'read' }, 'penguin', bi('пингвин', 'penguin'), READ),
    predictTask({ id: 'p1-read-house', weight: 25, critical: true, pool: 'read' }, 'house-card', bi('открытка с домиком', 'house card'), READ),
    predictTask({ id: 'p1-read-boat', weight: 25, critical: true, pool: 'read' }, 'sailboat', bi('парусник', 'sailboat'), READ),
    foldTask(
      { id: 'p1-fold-tree', weight: 20, pool: 'fold' },
      'fir-tree',
      exercise('fir-tree'),
      bi('Ёлка: сложить по образцу', 'Fir tree: fold to the reference'),
      bi('Справа показано, какой должна стать бумага, а на листе слева она лежит в начальном состоянии. Сложите лист так, чтобы он пришёл в то же состояние, что и на образце. Засчитывается результат, а не порядок сгибов.', 'The reference on the right shows what the paper must become; the sheet on the left lies in its starting state. Fold the sheet into the same state as the reference. The result counts, not the order of the folds.'),
      FOLD,
    ),
    foldTask(
      { id: 'p1-fold-boat', weight: 20, pool: 'fold' },
      'sailboat',
      exercise('sailboat'),
      bi('Парусник: сложить по образцу', 'Sailboat: fold to the reference'),
      bi('Справа показано, какой должна стать бумага, а на листе слева она лежит в начальном состоянии. Сложите лист так, чтобы он пришёл в то же состояние, что и на образце. Засчитывается результат, а не порядок сгибов.', 'The reference on the right shows what the paper must become; the sheet on the left lies in its starting state. Fold the sheet into the same state as the reference. The result counts, not the order of the folds.'),
      FOLD,
    ),
    foldTask(
      { id: 'p1-fold-house', weight: 20, pool: 'fold' },
      'house-card',
      exercise('house-card'),
      bi('Открытка с домиком: сложить по образцу', 'House card: fold to the reference'),
      bi('Справа показано, какой должна стать бумага, а на листе слева она лежит в начальном состоянии. Сложите лист так, чтобы он пришёл в то же состояние, что и на образце. Засчитывается результат, а не порядок сгибов.', 'The reference on the right shows what the paper must become; the sheet on the left lies in its starting state. Fold the sheet into the same state as the reference. The result counts, not the order of the folds.'),
      FOLD,
    ),
    pickTask('p1-base-kite', {
      weight: 10,
      pool: 'base',
      title: bi('База по шагу схемы', 'A base from a diagram step'),
      goal: bi('Выбрана форма, которая получается после этого шага.', 'The base this step gives is chosen.'),
      concepts: ['origami.base', 'origami.kite-base'],
      prompt: bi('На схеме последний шаг одной из базовых форм. Какая форма получится после него?', 'The diagram shows the last step of one of the bases. Which base do you get after it?'),
      figure: dia('origami.base.kite', 3),
      options: [
        yes({ pic: after('origami.base.kite', 'last') }, bi('Это «воздушный змей»: две соседние стороны легли на одну диагональ, и с одной стороны получился узкий острый угол.', 'This is the kite base: two neighbouring sides lie on one diagonal, giving a narrow sharp point on one side.')),
        no({ pic: after('origami.base.fish', 'last') }, bi('«Рыба» складывается с обоих концов диагонали и даёт ещё два клапана, а на схеме края кладут только с одной стороны.', 'The fish base is folded from both ends of the diagonal and gives two more flaps, while the diagram lays edges on one side only.')),
        no({ pic: after('origami.base.preliminary', 'last') }, bi('Предварительную базовую форму собирают по обеим диагоналям и обеим средним линиям, а на схеме только одна диагональ.', 'The preliminary base collapses along both diagonals and both middle lines, while the diagram has a single diagonal.')),
        no({ pic: after('origami.base.waterbomb', 'last') }, bi('Бомбочка собирается по тем же линиям, что и предварительная базовая форма, и получается треугольник, а не узкий угол.', 'The waterbomb base collapses along the same lines as the preliminary base and gives a triangle, not a narrow point.')),
      ],
    }),
    {
      id: 'p1-base-twins',
      weight: 10,
      pool: 'base',
      kind: 'quiz',
      item: mcq(
        'origami.exam.part1.base-twins',
        bi('Предварительная базовая форма и «водяная бомбочка» складываются по одним и тем же линиям: двум диагоналям и двум средним линиям. Почему же одна получается квадратной, а другая треугольной?', 'The preliminary base and the waterbomb base are folded along the same lines: two diagonals and two midlines. Why does one come out square and the other triangular?'),
        [bi('Горы и долины у них поменялись ролями: где у одной диагонали согнуты долиной, а средние линии горой, у другой наоборот.', 'Mountains and valleys have swapped roles: where one has the diagonals as valleys and the midlines as mountains, the other has the opposite.'), bi('При тех же линиях бумага складывается по-разному, потому что меняется назначение каждой линии, а не её место.', 'With the same lines the paper collapses differently, because the assignment of each line changes, not its place.')],
        [
          [bi('Для бомбочки берут лист вдвое больше.', 'The waterbomb base needs a sheet twice as large.'), bi('Размер листа меняет размер формы, но не её очертания.', 'The size of the sheet changes the size of the base, not its outline.')],
          [bi('Бомбочку складывают цветной стороной вверх, а предварительную базовую форму складывают белой стороной вверх, и от этого меняется форма.', 'The waterbomb base is folded colour side up and the preliminary base white side up, and that changes the shape.'), bi('Если перевернуть лист, все горы станут долинами, но это только начальная сторона; форму меняет то, какие линии согнуты горой, а какие долиной.', 'Turning the sheet over turns every mountain into a valley, but that is only the starting side; the shape depends on which lines are mountains and which are valleys.')],
          [bi('У бомбочки на два сгиба больше.', 'The waterbomb base has two more creases.'), bi('Линий у обеих форм одинаково: две диагонали и две средние линии.', 'Both bases have the same lines: two diagonals and two midlines.')],
        ],
        ['origami.preliminary-base', 'origami.waterbomb-base', 'origami.valley', 'origami.mountain'],
      ),
    },
    pickTask('p1-notation', {
      weight: 10,
      title: bi('Знак горы на схеме', 'The mountain sign on a diagram'),
      goal: bi('Выбран шаг, на котором складывают горой.', 'The step with a mountain fold is chosen.'),
      concepts: ['origami.notation', 'origami.valley', 'origami.mountain', 'origami.crease'],
      prompt: bi('На каком из этих шагов схемы лебедя сгиб делают горой?', 'In which of these steps of the swan’s diagram is the fold a mountain?'),
      options: [
        yes({ pic: dia('origami.model.swan', 5) }, bi('Гору рисуют линией из штриха и точек, а стрелка уводит половину модели за лист: здесь левая половина уходит назад.', 'A mountain is drawn as a line of dashes and dots, and the arrow takes half of the model behind the sheet: here the left half goes back.')),
        no({ pic: dia('origami.model.swan', 4) }, bi('Здесь линии из коротких штрихов, а стрелки кладут края поверх листа: это сгибы долиной.', 'Here the lines are short dashes, and the arrows bring the edges over the top: these are valley folds.')),
        no({ pic: dia('origami.model.swan', 2) }, bi('Стрелка с двумя наконечниками значит «сложить и развернуть»: после шага на листе останется только след сгиба.', 'An arrow with two heads means fold and unfold: after the step the sheet keeps only the crease.')),
      ],
    }),
    {
      id: 'p1-sonobe-octa',
      weight: 10,
      pool: 'units',
      kind: 'quiz',
      item: mcq(
        'origami.exam.part1.sonobe-octa',
        bi('Из модулей Сонобе собирают октаэдр, у которого каждая из восьми треугольных граней стала пирамидкой. Каждый модуль ложится вдоль одного ребра октаэдра и даёт по половине двум соседним пирамидкам. Сколько модулей нужно?', 'Sonobe units are assembled into an octahedron whose eight triangular faces have each become a pyramid. Each unit lies along one edge of the octahedron and gives a half to each of the two neighbouring pyramids. How many units are needed?'),
        ['12', bi('У октаэдра восемь треугольных граней, по три ребра у каждой, и каждое ребро общее для двух граней: 8 × 3 / 2 = 12 рёбер, по модулю на ребро.', 'The octahedron has eight triangular faces with three edges each, and every edge is shared by two faces: 8 × 3 / 2 = 12 edges, one unit per edge.')],
        [
          ['8', bi('Восемь — это число граней; модуль ложится на ребро, а рёбер больше.', 'Eight is the number of faces; a unit lies on an edge, and there are more edges.')],
          ['24', bi('24 получится, если не учесть, что каждое ребро принадлежит двум граням сразу.', '24 comes from forgetting that every edge belongs to two faces at once.')],
          ['6', bi('Шесть — это число вершин октаэдра, а модули считают по рёбрам.', 'Six is the number of vertices of the octahedron, but units are counted by edges.')],
        ],
        ['origami.sonobe-unit', 'origami.polyhedron-edge-vertex-face', 'origami.assembly-map'],
      ),
    },
    {
      id: 'p1-sonobe-icosa',
      weight: 10,
      pool: 'units',
      kind: 'quiz',
      item: mcq(
        'origami.exam.part1.sonobe-icosa',
        bi('Из модулей Сонобе собирают икосаэдр, у которого каждая из двадцати треугольных граней стала пирамидкой. Каждый модуль ложится вдоль одного ребра икосаэдра и даёт по половине двум соседним пирамидкам. Сколько модулей нужно?', 'Sonobe units are assembled into an icosahedron whose twenty triangular faces have each become a pyramid. Each unit lies along one edge of the icosahedron and gives a half to each of the two neighbouring pyramids. How many units are needed?'),
        ['30', bi('У икосаэдра двадцать треугольных граней, по три ребра у каждой, и каждое ребро общее для двух граней: 20 × 3 / 2 = 30 рёбер, по модулю на ребро.', 'The icosahedron has twenty triangular faces with three edges each, and every edge is shared by two faces: 20 × 3 / 2 = 30 edges, one unit per edge.')],
        [
          ['20', bi('Двадцать — это число граней; модуль ложится на ребро, а рёбер больше.', 'Twenty is the number of faces; a unit lies on an edge, and there are more edges.')],
          ['60', bi('60 получится, если не учесть, что каждое ребро принадлежит двум граням сразу.', '60 comes from forgetting that every edge belongs to two faces at once.')],
          ['12', bi('Двенадцать — это число вершин икосаэдра, а модули считают по рёбрам.', 'Twelve is the number of vertices of the icosahedron, but units are counted by edges.')],
        ],
        ['origami.sonobe-unit', 'origami.polyhedron-edge-vertex-face', 'origami.assembly-map'],
      ),
    },
    {
      id: 'p1-knot',
      weight: 10,
      kind: 'quiz',
      item: mcq(
        'origami.exam.part1.knot',
        bi('Для звёздочки из полоски бумагу завязывают простым узлом, затягивают его и аккуратно сплющивают, чтобы ни один сгиб не перекосился. Какую фигуру даёт сплющенный узел?', 'For a strip star the paper is tied in a simple overhand knot, tightened and flattened carefully so that no crease is skewed. What shape does the flattened knot make?'),
        [bi('правильный пятиугольник', 'a regular pentagon'), bi('Затянутый плоский узел из полоски постоянной ширины даёт правильный пятиугольник; на этом держится звёздочка из полоски.', 'A tight flat knot in a strip of constant width makes a regular pentagon; the strip star is built on it.')],
        [
          [bi('правильный шестиугольник', 'a regular hexagon'), bi('Шестиугольник из квадрата строят сгибами по третям угла, а простой узел даёт пять сторон.', 'A hexagon is constructed from a square by folding thirds of an angle; a simple knot gives five sides.')],
          [bi('квадрат', 'a square'), bi('Узел из полоски квадрата не даёт: в нём пять сгибов, и каждый становится стороной.', 'A knotted strip does not make a square: the knot has five bends, and each becomes a side.')],
          [bi('равносторонний треугольник', 'an equilateral triangle'), bi('Треугольник получается из полоски, которую складывают зигзагом под углом 60°, а не завязывают.', 'A triangle comes from a strip folded in a zig-zag at 60°, not from a knot.')],
        ],
        ['origami.strip-folding', 'origami.pentagon-from-square'],
      ),
    },
    {
      id: 'p1-beyond-fold',
      weight: 15,
      beyond: true,
      kind: 'quiz',
      item: mcq(
        'origami.exam.part1.beyond-fold',
        bi('Движок курса сохраняет состояние бумаги в формате FOLD, и его можно открыть в других программах. У каждой линии в этом формате есть буква назначения в поле `edges_assignment`; курс разбирал буквы M и V. Найдите в спецификации формата (https://github.com/edemaine/fold/blob/main/doc/spec.md), что означает буква F.', 'The course engine saves the paper in the FOLD format, which other programs can open. Every line in this format has an assignment letter in the field `edges_assignment`; the course covered M and V. Find in the format specification (https://github.com/edemaine/fold/blob/main/doc/spec.md) what the letter F means.'),
        [bi('Сгиб есть на бумаге, но не согнут: он не гора и не долина.', 'The crease is on the paper but not folded: it is neither a mountain nor a valley.'), bi('Спецификация называет F плоским сгибом (flat crease), который присутствует, но не сложена.', 'The specification calls F a flat crease that is present but not folded.')],
        [
          [bi('Это край листа.', 'It is the edge of the sheet.'), bi('Край листа обозначает буква B (boundary).', 'The edge of the sheet is the letter B (boundary).')],
          [bi('Это разрез.', 'It is a cut.'), bi('Разрез обозначает буква C (cut).', 'A cut is the letter C (cut).')],
          [bi('Это сгиб, назначение которого ещё не выбрано, и он может стать горой или долиной.', 'It is a crease whose assignment is not chosen yet and may become a mountain or a valley.'), bi('Такой сгиб обозначает буква U (unassigned).', 'Such a crease is the letter U (unassigned).')],
        ],
        ['origami.notation', 'origami.crease'],
      ),
    },
  ],
};
