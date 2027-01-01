// Module 15, lesson 3 «Клапаны-полосы и уголки». How a flap is built on the
// grid: a stack of pleats parallel to the grid lines; corner, edge and middle
// flaps and their cost; rivers as square bands; the uniaxial box-pleated base.
// Living model with a goal: fold.design mode grid, pack the bird on 16 × 16.

import type { Lesson, QuizItem } from '../../../core/types';
import { bi, design, match, note, quiz, src, text } from '../m14/kit';
import { M15_SOURCES as S } from './sources';

export const FLAPS_QUIZ: QuizItem[] = [
  match(
    'origami.q.m15-flap-cost',
    bi(
      'Сопоставьте место клапана длины L на листе с тем, сколько бумаги он занимает.',
      'Match where a flap of length L stands on the sheet with how much paper it takes.',
    ),
    [
      ['corner', bi('Клапан в углу листа', 'A flap in a corner of the sheet'), bi('Четверть квадрата со стороной 2L, то есть L²', 'A quarter of the square of side 2L, that is L²')],
      ['edge', bi('Клапан на краю листа', 'A flap on an edge of the sheet'), bi('Половина квадрата со стороной 2L, то есть 2L²', 'Half the square of side 2L, that is 2L²')],
      ['middle', bi('Клапан в середине листа', 'A flap in the middle of the sheet'), bi('Весь квадрат со стороной 2L, то есть 4L²', 'The whole square of side 2L, that is 4L²')],
    ],
    ['origami.pleat-flap'],
    bi(
      'Квадрат клапана центрирован на его листовом узле. У края половина квадрата выходит за бумагу, в углу — три четверти, и эта часть ничего не стоит. Поэтому самые длинные клапаны ставят в углы.',
      'The square of a flap is centred on its leaf node. At an edge half the square lies outside the paper, in a corner three quarters, and that part costs nothing. So the longest flaps go into the corners.',
    ),
  ),
];

export const bpFlapsLesson: Lesson = {
  id: 'origami.bp-flaps',
  block: 'origami',
  title: bi('Клапаны-полосы и уголки', 'Strip flaps and corners'),
  summary: bi(
    'На сетке клапан собирается из полосы бумаги, сложенной ступеньками параллельно линиям сетки. Угловой клапан занимает четверть своего квадрата, краевой — половину, средний — весь квадрат. Внутренние рёбра дерева становятся квадратными реками-полосами, и вся база складывается в одноосную форму, где все клапаны лежат вдоль одной линии.',
    'On the grid a flap is gathered from a strip of paper pleated parallel to the grid lines. A corner flap takes a quarter of its square, an edge flap half of it, a middle flap the whole square. The inner edges of the tree become square river bands, and the whole base folds into a uniaxial form in which all flaps lie along one line.',
  ),
  introduces: ['origami.pleat-flap'],
  uses: ['origami.box-pleating', 'origami.river', 'origami.uniaxial-base', 'origami.scale-of-base', 'origami.flap', 'origami.bird-base'],
  tier: 'core',
  minutes: 35,
  sources: src([S.ods2, S.bpStudioApp]),
  sections: [
    text(
      'hook',
      'Вы спроектировали жука на сетке, сложили базу, и одна лапа вышла вдвое толще остальных, а усики не хотят сужаться. Почти всегда причина в том, где на листе стоит [[origami.flap|клапан]] и сколько слоёв бумаги в него ушло. Когда понятно, из чего на сетке сделан клапан, такие ошибки видны ещё на чертеже.',
      'You designed a beetle on the grid, folded the base, and one leg came out twice as thick as the others while the antennae refuse to narrow. The reason is almost always where on the sheet the [[origami.flap|flap]] stands and how many layers of paper went into it. Once you know what a flap on the grid is made of, such mistakes show up on the drawing already.',
      'hook',
    ),
    text(
      'flap',
      'В сеточной базе каждый клапан собирается из полосы бумаги, сложенной гармошкой из ступенек, идущих параллельно линиям сетки. Такой [[origami.pleat-flap|клапан из складок-ступенек]] имеет ширину в одну-две клетки, а его длина равна полустороне квадрата клапана. Сколько бумаги клапан забирает, зависит от того, где стоит его листовой узел. Квадрат центрирован на узле, и если узел лежит в углу листа, на бумаге оказывается только четверть квадрата, на краю — половина, а в середине листа — весь квадрат. Угловой клапан длины L стоит L² бумаги, краевой — 2L², средний — 4L².\n\nИз этого следует первое правило раскладки: самые длинные клапаны ставят в углы, клапаны средней длины — на края, а в середину листа — только короткие или те, без которых нельзя. Птичья база устроена так же: четыре её длинных клапана выходят из четырёх углов квадрата.',
      'In a grid base every flap is gathered from a strip of paper folded into a concertina of pleats that run parallel to the grid lines. Such a [[origami.pleat-flap|pleated flap]] is one or two cells wide, and its length equals the half-side of the flap’s square. How much paper a flap takes depends on where its leaf node stands. The square is centred on the node, so if the node lies in a corner of the sheet only a quarter of the square is on the paper, at an edge half of it, and in the middle of the sheet the whole square. A corner flap of length L costs L² of paper, an edge flap 2L², a middle flap 4L².\n\nThe first rule of layout follows: the longest flaps go into the corners, medium flaps onto the edges, and into the middle only short flaps or those that cannot go anywhere else. The [[origami.bird-base|bird base]] is built the same way: its four long flaps come from the four corners of the square.',
    ),
    text(
      'rivers',
      'Внутреннее ребро дерева, например туловище между передними и задними лапами, в упаковке кругов становилось рекой постоянной ширины. На сетке река тоже есть, но её берега идут по линиям сетки, поэтому она огибает группу клапанов квадратным кольцом или идёт прямой полосой между двумя группами. Ширина реки по-прежнему равна длине ребра, умноженной на масштаб m. Когда все квадраты и реки разложены без наложений, бумага между ними заполняется ступеньками, и база складывается в одноосную форму: все клапаны ложатся вдоль одной линии, оси базы, как у птичьей базы и у баз прошлого модуля.',
      'An inner edge of the tree, for example the body between the front and the hind legs, became a river of constant width in circle packing. The grid has rivers too, but their banks run along grid lines, so a river goes round a group of flaps as a square ring or runs as a straight band between two groups. The width of the river is still the length of the edge times the scale m. When all squares and rivers are laid out without overlaps, the paper between them is filled with pleats, and the base folds into a uniaxial form: all flaps lie along one line, the axis of the base, as in the bird base and the bases of the previous module.',
    ),
    ...design(
      'try-pack',
      {
        mode: 'grid',
        preset: 'bird',
        grid: 16,
        task: {
          kind: 'grid-pack',
          id: 'origami.m15.t-bird-grid',
          prompt: bi('Разложите на сетке 16 × 16 клапаны птицы: голову, хвост, два крыла и две лапы, так чтобы ни квадраты, ни реки не перекрывались.', 'Lay out the flaps of the bird on a 16 × 16 grid: the head, the tail, two wings and two legs, so that neither the squares nor the rivers overlap.'),
          tree: 'bird',
          grid: 16,
        },
      },
      bi(
        'Теперь задача: разложить на сетке 16 × 16 птицу с головой, хвостом, двумя крыльями и двумя лапами. Начните с крыльев, самых длинных клапанов, и поставьте их в углы. Затем найдите место для головы и хвоста на краях и проверьте, хватает ли ширины реке туловища. Задача решена, когда на листе не остаётся ни одного красного наложения.',
        'Now a goal: lay out on a 16 × 16 grid a bird with a head, a tail, two wings and two legs. Start with the wings, the longest flaps, and put them in the corners. Then find places for the head and the tail on the edges and check that the river of the body is wide enough. The goal is reached when no red overlap is left on the sheet.',
      ),
      bi(
        'Перетаскивайте листовые узлы; квадраты клапанов и реки перерисовываются сразу. Красным выделены наложения, а строка под листом называет пару клапанов, которые мешают друг другу. Кнопка «Подобрать» показывает одно из решений, но больше пользы принесёт раскладка, которую вы найдёте сами.',
        'Drag the leaf nodes; the flap squares and the rivers are redrawn at once. Overlaps are red, and the line below the sheet names the pair of flaps that get in each other’s way. The “Fit” button shows one solution, but a layout you find yourself teaches you more.',
      ),
      'try',
    ),
    quiz('quiz', 'origami.q.m15-flap-cost'),
    note(
      'summary',
      'Сеточный клапан — полоса бумаги, сложенная ступеньками вдоль сетки. Угловой клапан стоит четверть своего квадрата, краевой — половину, средний — весь квадрат, поэтому длинные клапаны ставят в углы. Реки на сетке огибают группы клапанов квадратными кольцами, а разложенная без наложений база складывается в одноосную форму.',
      'A grid flap is a strip of paper pleated along the grid. A corner flap costs a quarter of its square, an edge flap half of it, a middle flap the whole square, so long flaps go into the corners. Rivers on the grid go round groups of flaps as square rings, and a base laid out without overlaps folds into a uniaxial form.',
    ),
  ],
};
