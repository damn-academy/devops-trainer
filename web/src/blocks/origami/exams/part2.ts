// Exam of part 2 «Ремесло» (modules 5–9). The critical task is a composite
// technique on a model the course does not teach; then reading a diagram of a
// box or an action model, the size of a box, the flexagon, paper for wet
// folding, Euler's formula and a task beyond the course in the Origami
// Simulator manual.
//
// Sources: masu box proportions follow from its folds (the base is half of
// the blintzed square, so a box scales with its sheet); Flexagon,
// https://en.wikipedia.org/wiki/Flexagon («A hexaflexagon with three faces is
// the simplest of the hexaflexagons to make»); Wet-folding,
// https://en.wikipedia.org/wiki/Wet-folding («Wet-folders usually employ
// thicker paper»), Akira Yoshizawa, https://en.wikipedia.org/wiki/Akira_Yoshizawa
// («normal origami paper is very thin and thus prone to tearing when using the
// wet-folding technique»); Euler's polyhedron formula, Hull, «Origametry»,
// 2020; Origami Simulator, https://github.com/amandaghassaei/OrigamiSimulator
// («-100% is fully folded with the opposite mountain/valley assignments»).

import { bi } from '../../../core/i18n';
import { foldTask, mcq, predictTask, technique } from './shared';
import type { OrigamiExamDef } from './types';

const techPrompt = (what: { ru: string; en: string }) =>
  bi(
    `На листе лежит модель, которой нет в курсе, в том состоянии, в каком её оставили перед ключевым шагом. Справа показано, какой она должна стать. Сложите её до образца; главный приём этого шага — ${what.ru}. Засчитывается результат, а не порядок движений, и отменять ходы можно сколько угодно.`,
    `The sheet holds a model the course does not teach, in the state it was left in before its key step. The reference on the right shows what it must become. Fold it to the reference; the main technique of this step is ${what.en}. The result counts, not the order of the moves, and you may undo as often as you like.`,
  );

export const PART2: OrigamiExamDef = {
  id: 'origami.exam.part2',
  block: 'origami',
  kind: 'block',
  title: bi('Экзамен части 2: ремесло', 'Part 2 exam: craft'),
  intro: bi(
    'Экзамен проверяет ремесло пятого–девятого модулей: сложные приёмы, коробки, модели с действием, многогранники и выбор бумаги. Ключевое задание выполняется на модели, которой в курсе нет, поэтому приём придётся узнать по образцу и выполнить самому. Задания со складыванием засчитываются по состоянию бумаги.',
    'The exam checks the craft of modules five to nine: composite techniques, boxes, action models, polyhedra and the choice of paper. The key task is on a model the course does not teach, so you recognise the technique from the reference and perform it yourself. Folding tasks are judged by the state of the paper.',
  ),
  minutes: 50,
  pass: 0.7,
  allowedDocs: [],
  tasks: [
    foldTask({ id: 'p2-tech-rabbit', weight: 25, critical: true, pool: 'tech' }, 'arrowhead', technique('arrowhead', 'rabbitEar'), bi('Наконечник стрелы: «заячье ухо»', 'Arrowhead: the rabbit ear'), techPrompt({ ru: '«заячье ухо»', en: 'the rabbit ear' }), ['origami.rabbit-ear', 'origami.flap']),
    foldTask({ id: 'p2-tech-reverse', weight: 25, critical: true, pool: 'tech' }, 'lantern', technique('lantern', 'insideReverse'), bi('Фонарик: обратная складка внутрь', 'Lantern: the inside reverse fold'), techPrompt({ ru: 'обратная складка внутрь', en: 'the inside reverse fold' }), ['origami.inside-reverse', 'origami.flap']),
    foldTask({ id: 'p2-tech-sink', weight: 25, critical: true, pool: 'tech' }, 'diamond-sink', technique('diamond-sink', 'sink'), bi('Ромб: открытое утапливание', 'Diamond: the open sink'), techPrompt({ ru: 'открытое утапливание', en: 'the open sink' }), ['origami.open-sink', 'origami.preliminary-base']),
    predictTask({ id: 'p2-read-tray', weight: 20, pool: 'read' }, 'card-tray', bi('лоток для карточек', 'card tray'), ['origami.diagram-step', 'origami.masu', 'origami.lock']),
    predictTask({ id: 'p2-read-snapper', weight: 20, pool: 'read' }, 'snapper', bi('щёлкающий рот', 'snapper'), ['origami.diagram-step', 'origami.action-model']),
    {
      id: 'p2-box-30',
      weight: 10,
      pool: 'box',
      kind: 'quiz',
      item: mcq(
        'origami.exam.part2.box-30',
        bi('Коробка масу из квадрата со стороной 15 см получается со стороной дна около 5,3 см. Подарок требует коробку со стороной дна 10,6 см. Квадрат какого размера взять?', 'A masu box from a 15 cm square comes out with a base of about 5.3 cm. A present needs a box with a 10.6 cm base. What size of square should you take?'),
        [bi('30 см', '30 cm'), bi('Все складки масу строятся от сторон и середин листа, поэтому коробка растёт вместе с листом: дно вдвое больше, значит, и лист вдвое больше.', 'Every fold of the masu is built from the edges and midpoints of the sheet, so the box grows with the sheet: a base twice as large needs a sheet twice as large.')],
        [
          [bi('около 21 см', 'about 21 cm'), bi('21 см получится, если умножить сторону на √2, будто нужно удвоить площадь дна; но удвоить нужно сторону, а не площадь.', '21 cm comes from multiplying by √2 as if the area of the base were doubled; the side must double, not the area.')],
          [bi('60 см', '60 cm'), bi('60 см учетверяют лист, а с ним и дно: коробка выйдет со стороной около 21 см.', '60 cm quadruples the sheet and the base with it: the box would come out about 21 cm wide.')],
          [bi('20,6 см', '20.6 cm'), bi('Прибавлять к листу разницу размеров дна нельзя: размеры коробки пропорциональны листу, а не отстоят от него на постоянную величину.', 'Adding the difference of the bases to the sheet does not work: the box is proportional to the sheet, not offset from it by a constant.')],
        ],
        ['origami.masu', 'origami.box-size-formula'],
      ),
    },
    {
      id: 'p2-box-7',
      weight: 10,
      pool: 'box',
      kind: 'quiz',
      item: mcq(
        'origami.exam.part2.box-7',
        bi('Коробка масу из квадрата со стороной 15 см получается со стороной дна около 5,3 см. Набор открыток требует коробку со стороной дна около 7,9 см. Квадрат какого размера взять?', 'A masu box from a 15 cm square comes out with a base of about 5.3 cm. A set of cards needs a box with a base of about 7.9 cm. What size of square should you take?'),
        [bi('около 22,5 см', 'about 22.5 cm'), bi('Коробка растёт вместе с листом: 7,9 / 5,3 ≈ 1,5, значит, и лист нужен в полтора раза больше, 15 × 1,5 = 22,5 см.', 'The box grows with the sheet: 7.9 / 5.3 ≈ 1.5, so the sheet must be one and a half times as large, 15 × 1.5 = 22.5 cm.')],
        [
          [bi('около 17,6 см', 'about 17.6 cm'), bi('Прибавлять к листу разницу размеров дна нельзя: размеры коробки пропорциональны листу.', 'Adding the difference of the bases to the sheet does not work: the box is proportional to the sheet.')],
          [bi('около 33,8 см', 'about 33.8 cm'), bi('Так получится, если увеличить лист по площади дна, то есть в 1,5² раза; увеличивать нужно сторону.', 'That is scaling the sheet by the area of the base, by 1.5²; the side must scale.')],
          [bi('около 18,4 см', 'about 18.4 cm'), bi('Так получится, если увеличить сторону в √1,5 раза, будто площадь дна должна вырасти в полтора раза; в полтора раза растёт сторона.', 'That is scaling the side by √1.5 as if the area had to grow by half; the side grows by half.')],
        ],
        ['origami.masu', 'origami.box-size-formula'],
      ),
    },
    {
      id: 'p2-flexagon',
      weight: 10,
      kind: 'quiz',
      item: mcq(
        'origami.exam.part2.flexagon',
        bi('Простейший гексафлексагон складывают из полоски, размеченной на равносторонние треугольники, и при каждом перегибании он показывает новую сторону. Сколько разных сторон у этого простейшего гексафлексагона, тригексафлексагона?', 'The simplest hexaflexagon is folded from a strip marked into equilateral triangles, and every flex shows another face. How many different faces does this simplest hexaflexagon, the trihexaflexagon, have?'),
        ['3', bi('Приставка «три» в названии и есть число сторон: тригексафлексагон показывает три стороны по очереди.', 'The prefix tri- in the name is the number of faces: the trihexaflexagon shows three faces in turn.')],
        [
          ['6', bi('Шесть сторон у гексагексафлексагона, который складывают из более длинной полоски.', 'Six faces belong to the hexahexaflexagon, folded from a longer strip.')],
          ['2', bi('Две стороны были бы у плоского листа без перегибания; флексагон открывает третью.', 'Two faces would belong to a flat sheet that is not flexed; the flexagon reveals a third.')],
          ['10', bi('Десять — это число треугольников на полоске, а не число сторон, которые она показывает.', 'Ten is the number of triangles on the strip, not the number of faces it shows.')],
        ],
        ['origami.flexagon'],
      ),
    },
    {
      id: 'p2-wet',
      weight: 10,
      kind: 'quiz',
      item: mcq(
        'origami.exam.part2.wet',
        bi('Вы собираетесь сложить мягкую объёмную фигуру мокрым складыванием. Почему для него берут бумагу заметно толще обычной бумаги для оригами?', 'You are going to fold a soft, rounded figure by wet folding. Why is paper noticeably thicker than ordinary origami paper used for it?'),
        [bi('Тонкая бумага от влаги быстро рвётся, а толстая выдерживает лепку и, высохнув, держит форму.', 'Thin paper tears quickly when damp, while thick paper survives the shaping and keeps its form when it dries.'), bi('Ёсидзава, который придумал мокрое складывание, работал с плотной бумагой: обычная бумага для оригами слишком тонкая и при смачивании рвётся.', 'Yoshizawa, who developed wet folding, worked with heavy paper: ordinary origami paper is too thin and tears when moistened.')],
        [
          [bi('Толстую бумагу не нужно смачивать: она гнётся мягко и сухой.', 'Thick paper need not be moistened: it bends softly when dry.'), bi('Плотную бумагу как раз смачивают, иначе на сгибах она ломается и трескается.', 'Heavy paper is exactly what gets moistened, otherwise it cracks along the folds.')],
          [bi('Толстая бумага лучше впитывает воду и быстрее сохнет.', 'Thick paper absorbs water better and dries faster.'), bi('Толстая бумага сохнет медленнее тонкой; выбирают её за прочность, а не за скорость.', 'Thick paper dries more slowly than thin paper; it is chosen for strength, not speed.')],
          [bi('На толстой бумаге легче делать точные острые складки.', 'Sharp, precise creases are easier on thick paper.'), bi('Острые точные складки даёт тонкая бумага; мокрое складывание ценят за мягкие округлые формы.', 'Sharp precise creases come from thin paper; wet folding is valued for soft rounded forms.')],
        ],
        ['origami.wet-folding', 'origami.paper-weight-gsm'],
      ),
    },
    {
      id: 'p2-euler-icosa',
      weight: 10,
      pool: 'euler',
      kind: 'quiz',
      item: mcq(
        'origami.exam.part2.euler-icosa',
        bi('У выпуклого многогранника 12 вершин и 30 рёбер. Сколько у него граней?', 'A convex polyhedron has 12 vertices and 30 edges. How many faces does it have?'),
        ['20', bi('По формуле Эйлера В − Р + Г = 2, поэтому Г = 2 − 12 + 30 = 20. Это икосаэдр.', 'By Euler’s formula V − E + F = 2, so F = 2 − 12 + 30 = 20. It is the icosahedron.')],
        [
          ['18', bi('18 получится, если забыть двойку в формуле: 30 − 12.', '18 comes from dropping the 2 of the formula: 30 − 12.')],
          ['12', bi('Двенадцать — это число вершин, а не граней.', 'Twelve is the number of vertices, not of faces.')],
          ['44', bi('44 получится, если сложить все три числа со знаком плюс: формула вычитает рёбра.', '44 comes from adding all three numbers: the formula subtracts the edges.')],
        ],
        ['origami.euler-formula', 'origami.platonic-solids'],
      ),
    },
    {
      id: 'p2-euler-octa',
      weight: 10,
      pool: 'euler',
      kind: 'quiz',
      item: mcq(
        'origami.exam.part2.euler-octa',
        bi('У выпуклого многогранника 6 вершин и 12 рёбер. Сколько у него граней?', 'A convex polyhedron has 6 vertices and 12 edges. How many faces does it have?'),
        ['8', bi('По формуле Эйлера В − Р + Г = 2, поэтому Г = 2 − 6 + 12 = 8. Это октаэдр.', 'By Euler’s formula V − E + F = 2, so F = 2 − 6 + 12 = 8. It is the octahedron.')],
        [
          ['6', bi('Шесть граней у куба, но у куба восемь вершин, а не шесть.', 'The cube has six faces, but it has eight vertices, not six.')],
          ['4', bi('Четыре грани у тетраэдра, у которого четыре вершины и шесть рёбер.', 'Four faces belong to the tetrahedron, which has four vertices and six edges.')],
          ['20', bi('20 получится, если сложить все числа с плюсом и прибавить двойку: формула вычитает рёбра.', '20 comes from adding all the numbers and the 2: the formula subtracts the edges.')],
        ],
        ['origami.euler-formula', 'origami.platonic-solids'],
      ),
    },
    {
      id: 'p2-beyond-sim',
      weight: 15,
      beyond: true,
      kind: 'quiz',
      item: mcq(
        'origami.exam.part2.beyond-sim',
        bi('В программе Origami Simulator ползунок Fold Percent показывает, насколько сложен узор: 0 % — лист развёрнут, 100 % — сложен полностью. Найдите в описании программы (https://github.com/amandaghassaei/OrigamiSimulator), что показывает значение −100 %.', 'In Origami Simulator the Fold Percent slider shows how far the pattern is folded: 0% is the flat sheet, 100% is fully folded. Find in the program’s description (https://github.com/amandaghassaei/OrigamiSimulator) what the value −100% shows.'),
        [bi('Узор сложен полностью, но горы и долины поменялись местами.', 'The pattern is fully folded with mountains and valleys swapped.'), bi('В описании сказано, что при −100 % узор сложен полностью с противоположным назначением гор и долин.', 'The description says that at −100% the pattern is fully folded with the opposite mountain and valley assignments.')],
        [
          [bi('Лист развёрнут, и все складки стёрты.', 'The sheet is flat and every crease is erased.'), bi('Развёрнутому листу соответствует 0 %, а складки при этом остаются.', 'The flat sheet is 0%, and the creases stay.')],
          [bi('Модель сложена вдвое сильнее, чем при 100 %.', 'The model is folded twice as far as at 100%.'), bi('Дальше полностью сложенного состояния бумагу сложить нельзя: 100 % уже предел.', 'Paper cannot fold beyond fully folded: 100% is already the limit.')],
          [bi('Программа показывает ту же сложенную модель с обратной стороны листа.', 'The program shows the same folded model from the other side of the sheet.'), bi('Вид с обратной стороны меняет только точку зрения, а модель остаётся той же; при −100 % программа складывает узор по-другому, с обратными горами и долинами.', 'A view from the other side changes only the point of view and the model stays the same; at −100% the program folds the pattern differently, with mountains and valleys reversed.')],
        ],
        ['origami.mountain', 'origami.valley'],
      ),
    },
  ],
};
