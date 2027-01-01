// Module 15, lesson 2 «22,5° и смешанные сетки». The crane's crease pattern
// has angles that are multiples of 22.5°, not 45°: the second regular design
// system. Reference points by bisectors, economy, and mixed designs where a
// 22.5° molecule sits inside a grid. Living model: fold.design mode grid with
// the 22.5° overlay on the bird tree.

import type { Lesson, QuizItem } from '../../../core/types';
import { bi, design, mcq, multi, note, options, quiz, src, text } from '../m14/kit';
import { M15_SOURCES as S } from './sources';

export const T225_QUIZ: QuizItem[] = [
  multi(
    'origami.q.m15-225-angles',
    bi(
      'Какие из этих углов между складками могут встретиться в проекте системы 22,5°?',
      'Which of these angles between creases can occur in a design of the 22.5° system?',
    ),
    [
      { id: 'a', text: '67,5° / 67.5°', correct: true, why: bi('Три раза по 22,5°.', 'Three times 22.5°.') },
      { id: 'b', text: '45°', correct: true, why: bi('Два раза по 22,5°: сетка 45° — частный случай этой системы.', 'Twice 22.5°: the 45° grid is a special case of this system.') },
      { id: 'c', text: '30°', why: bi('30° не делится на 22,5°; такие углы дают шестиугольные сетки.', '30° is not a multiple of 22.5°; such angles come from hexagonal grids.') },
      { id: 'd', text: '112,5° / 112.5°', correct: true, why: bi('Пять раз по 22,5°.', 'Five times 22.5°.') },
      { id: 'e', text: '60°', why: bi('60° тоже угол шестиугольной сетки, а не системы 22,5°.', '60° is also an angle of a hexagonal grid, not of the 22.5° system.') },
    ],
    ['origami.22-5-grid'],
  ),
  mcq(
    'origami.q.m15-225-bisector',
    bi(
      'В проекте 22,5° нужна складка из левого нижнего угла под углом 22,5° к нижнему краю. Как получить её точно?',
      'A 22.5° design needs a crease from the bottom left corner at 22.5° to the bottom edge. How do you get it exactly?',
    ),
    options(
      [bi('Сложить диагональ из левого нижнего угла, а затем положить нижний край на эту диагональ.', 'Fold the diagonal from the bottom left corner, then lay the bottom edge on that diagonal.'), bi('Диагональ стоит под 45°, и складка, которая кладёт на неё нижний край, делит этот угол пополам. Так работает вся система 22,5°: её линии и опорные точки дают биссектрисы.', 'The diagonal runs at 45°, and the fold that lays the bottom edge on it halves that angle. The whole 22.5° system works this way: its lines and reference points come from bisectors.')],
      [bi('Разделить правый край на 16 частей и провести складку из угла в ближайшую к 0,41 отметку.', 'Divide the right edge into 16 parts and fold from the corner to the mark nearest 0.41.'), bi('Складка под 22,5° приходит на правый край в точку √2 − 1 ≈ 0,414, а это иррациональная доля стороны. Деление на равные части даёт к ней только приближение, например 7/16 = 0,4375.', 'A 22.5° crease meets the right edge at √2 − 1 ≈ 0.414, an irrational fraction of the side. Dividing into equal parts only approximates it, for example 7/16 = 0.4375.')],
      [bi('Отложить угол транспортиром и прогладить по линейке.', 'Measure the angle with a protractor and crease along a ruler.'), bi('Так складка выйдет только приблизительной. В оригами все линии проекта 22,5° строят складками, без измерений.', 'That gives only an approximate crease. In origami every line of a 22.5° design is built by folding, without measuring.')],
    ),
    ['origami.22-5-grid'],
  ),
];

export const t225Lesson: Lesson = {
  id: 'origami.22-5',
  block: 'origami',
  title: bi('22,5° и смешанные сетки', '22.5° and mixed grids'),
  summary: bi(
    'Вторая регулярная система проектирования разрешает складкам углы, кратные 22,5°. К ней принадлежат птичья база и журавль. Опорные точки в ней строятся биссектрисами, проекты получаются экономными, а сетку 45° и молекулы 22,5° можно сочетать в одном узоре.',
    'The second regular design system allows crease angles that are multiples of 22.5°. The bird base and the crane belong to it. Its reference points are built with bisectors, its designs are economical, and the 45° grid and 22.5° molecules can be combined in one pattern.',
  ),
  introduces: ['origami.22-5-grid'],
  uses: ['origami.box-pleating', 'origami.molecule', 'origami.circle-packing', 'origami.flap', 'origami.crease-pattern'],
  tier: 'core',
  minutes: 30,
  sources: src([S.ods2, S.bpStudioApp, S.mathFolding]),
  sections: [
    text(
      'hook',
      'Разверните журавля, которого вы сложили во втором модуле, и посмотрите на [[origami.crease-pattern|узор складок]]. Линии в нём идут не только под 45° и 90°: многие из них наклонены на 22,5° и 67,5°. Журавль не помещается на квадратную сетку, и всё же его узор регулярен, а все точки строятся одним приёмом. Это вторая большая система проектирования, и полезно знать, когда она выгоднее сетки.',
      'Unfold the crane you folded in module 2 and look at its [[origami.crease-pattern|crease pattern]]. Its lines run not only at 45° and 90°: many of them lean at 22.5° and 67.5°. The crane does not fit a square grid, and yet its pattern is regular and all its points are built by one technique. This is the second large design system, and it pays to know when it beats the grid.',
      'hook',
    ),
    text(
      'idea',
      'В [[origami.22-5-grid|системе 22,5°]] складки могут идти под любыми углами, кратными 22,5°, то есть шестнадцатой части полного оборота. Сетка 45° — частный случай этой системы, поэтому всё, что можно сложить на сетке, можно записать и здесь, но не наоборот. Опорные точки находятся не делением стороны, а складыванием биссектрис: биссектриса прямого угла даёт линию под 45°, биссектриса угла 45° — линию под 22,5°, и там, где такие линии пересекают края листа и друг друга, лежат точки проекта. Многие из этих точек в долях стороны иррациональны, например 0,4142, то есть √2 − 1, поэтому их не найти делением на равные части, зато они строятся точно.\n\nПроекты 22,5° часто экономнее сеточных. Молекула из прошлого модуля, у которой стороны многоугольника встречаются под такими углами, укладывает клапаны плотнее квадратов, и база выходит крупнее. Цена в том, что узор не повторяется: каждая молекула складывается немного по-своему, и такой проект труднее придумать и сложить без схемы.',
      'In [[origami.22-5-grid|the 22.5° system]] creases may run at any multiple of 22.5°, a sixteenth of a full turn. The 45° grid is a special case of this system, so everything that folds on the grid can be written here too, but not the other way round. Reference points are found not by dividing the edge but by folding bisectors: the bisector of a right angle gives a line at 45°, the bisector of a 45° angle a line at 22.5°, and where such lines cross the edges of the sheet and each other lie the points of the design. Many of those points are irrational fractions of the side, 0.4142 for example, which is √2 − 1, so no division into equal parts finds them, but they can be built exactly.\n\n22.5° designs are often more economical than grid designs. A molecule of the previous module whose polygon sides meet at such angles packs flaps more tightly than squares do, and the base comes out larger. The price is that the pattern does not repeat: each molecule folds slightly differently, and such a design is harder to invent and to fold without a diagram.',
    ),
    text(
      'mixed',
      'На практике проектировщики часто смешивают обе системы. Основу кладут на сетку 45°, потому что её легко разметить, а в тех местах, где сетка тратит слишком много бумаги, например у основания длинного клапана в середине листа, вставляют молекулу 22,5°. Такой узор складывается в два приёма: сначала сетка и её ступеньки, затем отдельные молекулы. Документация Box Pleating Studio, программы, о которой пойдёт речь в конце модуля, прямо сравнивает эти подходы и называет сеточный более предсказуемым, чем систему 22,5° и упаковку кругов.',
      'In practice designers often mix both systems. They lay the main structure on the 45° grid, because it is easy to mark out, and where the grid wastes too much paper, for example at the base of a long [[origami.flap|flap]] in the middle of the sheet, they insert a 22.5° molecule. Such a pattern folds in two stages: first the grid and its pleats, then the individual molecules. The documentation of Box Pleating Studio, the program discussed at the end of the module, compares these approaches directly and calls the grid approach more predictable than the 22.5° system and circle packing.',
    ),
    ...design(
      'look-225',
      { mode: 'grid', preset: 'bird', grid: 8, grid225: true },
      bi(
        'На листе ниже поверх сетки 8 × 8 нарисованы линии под 22,5° и 67,5°, выходящие из углов листа. Дерево — птица с головой, хвостом, двумя крыльями и двумя лапами. Сначала расставьте узлы по сетке так, чтобы квадраты не перекрывались, и запишите масштаб. Затем посмотрите, где наклонные линии пересекают края листа и друг друга: почти ни одна из этих точек не совпадает с узлом сетки. Именно в таких точках лежат кончики клапанов в проектах 22,5°, и поэтому их строят складыванием биссектрис, а не делением стороны.',
        'On the sheet below, lines at 22.5° and 67.5° from the corners of the sheet are drawn over an 8 × 8 grid. The tree is a bird with a head, a tail, two wings and two legs. First place the nodes on the grid so that no squares overlap, and note the scale. Then look at where the slanted lines cross the edges of the sheet and each other: almost none of these points falls on a grid point. Such points are where the flap tips of 22.5° designs lie, and that is why they are built by folding bisectors rather than by dividing the edge.',
      ),
      bi(
        'Переключатель «Сетка 22,5°» показывает и скрывает наклонные линии. Узлы перетаскиваются мышью или пальцем и прилипают к узлам квадратной сетки, а квадраты клапанов модель считает так же, как в сеточном проекте, поэтому выигрыш системы 22,5° она не вычисляет: это делает Box Pleating Studio. Масштаб базы и длины клапанов выводятся справа, щелчок по квадрату объясняет его размер.',
        'The “22.5° grid” switch shows and hides the slanted lines. Nodes are dragged with the mouse or a finger and snap to the points of the square grid, and the model counts the flap squares as in a grid design, so it does not compute the gain of the 22.5° system: Box Pleating Studio does that. The scale of the base and the flap lengths are shown on the right; clicking a square explains its size.',
      ),
    ),
    quiz('quiz', 'origami.q.m15-225-angles', 'origami.q.m15-225-bisector'),
    note(
      'summary',
      'В системе 22,5° складки идут под углами, кратными шестнадцатой части оборота, и к ней принадлежат птичья база и журавль. Опорные точки строятся биссектрисами и бывают иррациональными в долях стороны. Такие проекты экономнее сеточных, но труднее, поэтому на практике сетку 45° и молекулы 22,5° часто сочетают в одном узоре.',
      'In the 22.5° system creases run at multiples of a sixteenth of a turn, and the bird base and the crane belong to it. Reference points are built with bisectors and can be irrational fractions of the side. Such designs are more economical than grid designs but harder, so in practice the 45° grid and 22.5° molecules are often combined in one pattern.',
    ),
  ],
};
