// Module 17, the final lesson: the module quiz (mixing the eight lessons,
// with application items) and the way to the module exam.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { match, mcq, multi, options, order, src, text } from './kit';
import { M17_SOURCES as S } from './sources';

export const FINAL_QUIZ: QuizItem[] = [
  match(
    'origami.q.m17-match',
    bi('Сопоставьте изделие и то, что заставляет его раскрыться или сложиться.', 'Match each product with what makes it open or fold.'),
    [
      ['stent', bi('Стент Курибаяси', 'Kuribayashi’s stent'), bi('Тепло тела переводит сплав в высокотемпературную фазу.', 'Body heat brings the alloy into its high-temperature phase.')],
      ['dna', bi('Фигура из ДНК-оригами', 'A DNA origami shape'), bi('Скрепки связываются со своими участками, пока смесь остывает.', 'Staples bind to their pieces while the mix cools.')],
      ['robot', bi('Робот Фелтона', 'Felton’s robot'), bi('Нагретый полистирол сжимается на шарнирах.', 'Heated polystyrene shrinks at the hinges.')],
      ['panel', bi('Панель Миуры', 'A Miura panel'), bi('Два противоположных угла разводят в стороны.', 'Two opposite corners are pulled apart.')],
    ],
    ['origami.stent', 'origami.dna-origami', 'origami.self-folding', 'origami.deployable-structure'],
  ),
  multi(
    'origami.q.m17-which-deploy',
    bi('Какие из этих изделий — раскрываемые конструкции, то есть хранятся сложенными и раскрываются в работе?', 'Which of these products are deployable structures, stored folded and opened in service?'),
    [
      { id: 'a', text: bi('Подушка безопасности в руле.', 'An airbag in the steering wheel.'), correct: true, why: bi('Она лежит пакетом в модуле руля и раскрывается при аварии за миллисекунды.', 'It lies as a packet in the wheel module and opens in milliseconds in a crash.') },
      { id: 'b', text: bi('Звёздный экран NASA.', 'NASA’s starshade.'), correct: true, why: bi('Он летит сложенным под обтекателем и раскрывается в космосе до 26\u00a0м.', 'It flies folded under the fairing and opens in space to 26\u00a0m.') },
      { id: 'c', text: bi('Стент из фольги с памятью формы.', 'A stent of shape-memory foil.'), correct: true, why: bi('Сложенным он проходит по катетеру, а в сосуде раскрывается в трубку.', 'Folded, it passes through a catheter, and in the vessel it opens into a tube.') },
      { id: 'd', text: bi('Фигура из ДНК-оригами.', 'A DNA origami shape.'), why: bi('Она не хранится сложенной: нить сама складывается в фигуру один раз, при остывании смеси.', 'It is not stored folded: the strand folds into the shape once, as the mix cools.') },
    ],
    ['origami.deployable-structure', 'origami.dna-origami'],
  ),
  order(
    'origami.q.m17-robot-order',
    bi('Расставьте шаги самосборки робота Фелтона по порядку.', 'Put the steps of Felton’s robot folding itself in order.'),
    [
      ['legs', bi('Складываются ноги и рычаги передачи.', 'The legs and linkages fold.')],
      ['motors', bi('Моторы поворачиваются на 180°.', 'The motors turn by 180°.')],
      ['body', bi('Складывается корпус, защёлки фиксируют стенки.', 'The body folds, and locking tabs fix the walls.')],
      ['stand', bi('Робот встаёт на ноги.', 'The robot stands up.')],
      ['middle', bi('Складываются средние ноги.', 'The middle legs fold.')],
    ],
    ['origami.self-folding'],
  ),
  mcq(
    'origami.q.m17-pick-tube',
    bi(
      'Конструктор делает складную опору для датчика. Опора должна держать две высоты, рабочую и транспортную, без питания и без защёлок. Какой узор выбрать?',
      'A designer is making a folding mount for a sensor. The mount has to hold two heights, working and transport, with no power and no latches. Which pattern should be chosen?',
    ),
    options(
      [bi('Узор Креслинга.', 'The Kresling pattern.'), bi('Башенка Креслинга бистабильна: она устойчиво стоит и раскрытой, и сложенной, и держит обе высоты сама, потому что между ними лежит барьер энергии.', 'A Kresling tower is bistable: it stands stably both open and folded and holds both heights by itself, because an energy barrier lies between them.')],
      [bi('Узор Миуры, как у солнечных панелей.', 'The Miura pattern, as on solar panels.'), bi('Лист Миуры складывается жёстко и плавно, у него нет двух защёлкивающихся состояний, поэтому промежуточную высоту без опоры он не удержит.', 'A Miura sheet folds rigidly and smoothly; it has no two snapping states, so it will not hold a height without support.')],
      [bi('Гармошка.', 'An accordion.'), bi('Гармошка складывается в любом положении и ни одного из них не держит сама.', 'An accordion folds to any position and holds none of them by itself.')],
    ),
    ['origami.kresling', 'origami.metamaterial', 'origami.miura-ori'],
  ),
];

export const finalLesson: Lesson = {
  id: 'origami.m17.final',
  block: 'origami',
  title: bi('Итоги модуля 17', 'Module 17 wrap-up'),
  summary: bi(
    'Короткая проверка по восьми урокам модуля об оригами в инженерии и переход к экзамену, где нужно выбрать узор для инженерной задачи.',
    'A short check across the eight lessons of the module on origami in engineering and the way to the exam, where you choose a pattern for an engineering problem.',
  ),
  introduces: [],
  uses: ['origami.deployable-structure', 'origami.stent', 'origami.dna-origami', 'origami.self-folding', 'origami.kresling', 'origami.metamaterial', 'origami.miura-ori'],
  tier: 'core',
  minutes: 15,
  sources: src([S.jplSolar, S.kuribayashi, S.rothemund, S.felton, S.cai, S.schenkGuest]),
  sections: [
    text(
      'intro',
      'В модуле вы видели, как узоры складок работают за пределами бумаги: в космосе, в сосудах, в автомобилях, в молекулах и в роботах. Вопросы ниже перемешивают эти темы и спрашивают не определения, а то, какой узор и какой механизм раскрытия подойдут для задачи.',
      'In this module you saw crease patterns at work beyond paper: in space, in blood vessels, in cars, in molecules and in robots. The questions below mix these topics and ask not for definitions but for which pattern and which opening mechanism suit a problem.',
      'review',
    ),
    { id: 'quiz', kind: 'quiz', step: 'exit', items: FINAL_QUIZ.map((q) => q.id) },
    {
      id: 'exam',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Экзамен модуля проверяет то же на новых задачах: нужно выбрать узор для инженерной задачи, подобрать сплав для стента, ширину зазора для самоскладывающегося шарнира и объяснить, как устроены ДНК-оригами и расчёт подушки безопасности. Проходной балл 70\u00a0%, а задание с выбором узора обязательно.',
        'The module exam checks the same on new problems: you choose a pattern for an engineering problem, an alloy for a stent and a gap width for a self-folding hinge, and explain how DNA origami and airbag simulation work. The pass mark is 70\u00a0%, and the pattern-choice task is required.',
      ),
      action: { label: bi('Перейти к экзамену модуля', 'Go to the module exam'), href: '#/exam/origami.exam.m17' },
    },
  ],
};
