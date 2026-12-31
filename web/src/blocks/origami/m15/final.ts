// Module 15, the final lesson: the module quiz (five items, four kinds, two
// application items) and the way to the module exam.

import type { CalloutSection, Lesson, QuizItem } from '../../../core/types';
import { bi, mcq, note, options, order, quiz, src, text } from '../m14/kit';
import { M15_SOURCES as S } from './sources';

export const FINAL_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m15-final-scale',
    bi(
      'На сетке 16 × 16 клапан головы стоит в узле (0, 16), клапан хвоста — в узле (16, 4), а путь между ними по дереву равен 4 единицам. Каков наибольший масштаб, при котором их квадраты не перекрываются?',
      'On a 16 × 16 grid the head flap stands at node (0, 16), the tail flap at node (16, 4), and the path between them along the tree is 4 units. What is the largest scale at which their squares do not overlap?',
    ),
    options(
      [bi('m = 4 клетки на единицу дерева', 'm = 4 cells per tree unit'), bi('Разности координат 16 и 12, наибольшая из них 16, и 16 ≥ 4·m даёт m ≤ 4.', 'The coordinate differences are 16 and 12, the larger is 16, and 16 ≥ 4·m gives m ≤ 4.')],
      [bi('m = 5', 'm = 5'), bi('Обычное расстояние √(16² + 12²) = 20 подходит для кругов, а квадраты касаются уже при 16.', 'The ordinary distance √(16² + 12²) = 20 fits circles, but squares touch already at 16.')],
      [bi('m = 7', 'm = 7'), bi('Сумма разностей 28 — расстояние «по кварталам», с ним квадраты наложились бы.', 'The sum of differences 28 is the “city block” distance, with which the squares would overlap.')],
    ),
    ['origami.box-pleating'],
  ),
  order(
    'origami.q.m15-final-order',
    bi('Расположите шаги сеточного проекта в том порядке, в каком их выполняют.', 'Put the steps of a grid design in the order in which they are done.'),
    [
      ['tree', bi('Нарисовать дерево модели и задать длины рёбер', 'Draw the model’s tree and set the edge lengths')],
      ['grid', bi('Выбрать размер сетки', 'Choose the grid size')],
      ['place', bi('Разложить квадраты клапанов и реки без наложений, длинные клапаны — в углы', 'Lay out the flap squares and rivers without overlaps, long flaps in the corners')],
      ['fill', bi('Заполнить промежутки ступеньками и получить узор складок', 'Fill the gaps with pleats and get the crease pattern')],
      ['graft', bi('Вставить полосы прививки для деталей и смены цвета', 'Insert grafted strips for details and colour changes')],
      ['fold', bi('Разметить сетку на листе, сложить базу целиком и сузить клапаны', 'Mark the grid on the sheet, collapse the base and narrow the flaps')],
    ],
    ['origami.box-pleating', 'origami.grafting'],
  ),
  mcq(
    'origami.q.m15-final-corner',
    bi(
      'У модели три длинных клапана длины 4 и четыре коротких длины 1. Куда разумнее всего поставить длинные клапаны на сетке?',
      'A model has three long flaps of length 4 and four short ones of length 1. Where is it wisest to put the long flaps on the grid?',
    ),
    options(
      [bi('В три угла листа', 'Into three corners of the sheet'), bi('Угловой клапан забирает только четверть своего квадрата, то есть 16 клеток вместо 64 в середине листа.', 'A corner flap takes only a quarter of its square, that is 16 cells instead of 64 in the middle of the sheet.')],
      [bi('В середину листа, чтобы они были ближе друг к другу', 'Into the middle of the sheet, so that they are closer together'), bi('В середине клапан забирает весь свой квадрат, и длинные клапаны съедят бумагу коротких.', 'In the middle a flap takes its whole square, and the long flaps eat the paper of the short ones.')],
      [bi('На середины трёх сторон', 'Onto the midpoints of three edges'), bi('На краю клапан забирает половину квадрата: лучше, чем в середине, но вдвое хуже угла.', 'At an edge a flap takes half its square: better than the middle but twice as costly as a corner.')],
    ),
    ['origami.pleat-flap'],
  ),
];

const examLink: CalloutSection = {
  id: 'exam',
  kind: 'callout',
  tone: 'why',
  step: 'review',
  title: bi('Экзамен модуля', 'The module exam'),
  body: bi(
    'На экзамене вы разложите на сетке незнакомое дерево, вставите полосы прививки, посчитаете масштаб и ответите на вопросы о системе 22,5°. Одно задание потребует найти ответ в документации Box Pleating Studio. Проходной балл — 70 %, и раскладка на сетке должна быть решена обязательно.',
    'In the exam you lay out an unfamiliar tree on the grid, insert grafted strips, compute a scale and answer questions about the 22.5° system. One task asks you to find the answer in the documentation of Box Pleating Studio. The pass mark is 70%, and the grid layout must be solved.',
  ),
  action: { label: bi('Открыть экзамен', 'Open the exam'), href: '#/exam/origami.exam.m15' },
};

export const final: Lesson = {
  id: 'origami.m15.final',
  block: 'origami',
  title: bi('Итоги модуля: box pleating', 'Module summary: box pleating'),
  summary: bi(
    'Повторение модуля в пяти вопросах: масштаб на сетке, порядок сеточного проекта, место клапанов, прививка и смена цвета, а затем экзамен модуля.',
    'A review of the module in five questions: the scale on the grid, the order of a grid design, where flaps go, grafting and colour change, then the module exam.',
  ),
  introduces: [],
  uses: ['origami.box-pleating', 'origami.22-5-grid', 'origami.pleat-flap', 'origami.grafting', 'origami.colour-change', 'origami.flap'],
  tier: 'core',
  minutes: 20,
  sources: src([S.ods2, S.bpStudioApp]),
  sections: [
    text(
      'recap',
      'В этом модуле вы перешли от кругов к квадратам. Сетка под 45° заставляет складки идти по линиям и диагоналям клеток, поэтому [[origami.flap|клапан]] занимает квадрат, а расстояние между узлами меряют наибольшей из разностей координат. Система 22,5° даёт более экономные, но менее регулярные проекты. Длинные клапаны ставят в углы, реки огибают группы клапанов квадратными кольцами, а прививка и смена цвета добавляют детали, не ломая раскладку.',
      'In this module you moved from circles to squares. The 45° grid makes creases run along cell lines and diagonals, so a [[origami.flap|flap]] takes a square, and the distance between nodes is measured by the larger difference of coordinates. The 22.5° system gives more economical but less regular designs. Long flaps go into the corners, rivers go round groups of flaps as square rings, and grafting and colour change add details without breaking the layout.',
      'review',
    ),
    quiz('quiz', 'origami.q.m15-final-scale', 'origami.q.m15-final-order', 'origami.q.m15-final-corner', 'origami.q.m15-graft', 'origami.q.m15-colour'),
    examLink,
    note(
      'next',
      'Следующий модуль уходит от баз к другим задачам складывания: разрез одним движением ножниц, жёсткие узоры, в которых грани не гнутся, и киригами, где к складкам добавляются разрезы.',
      'The next module moves from bases to other folding problems: a cut with one stroke of the scissors, rigid patterns whose faces do not bend, and kirigami, which adds cuts to folds.',
    ),
  ],
};
