// Module 17, the final lesson: the module quiz (mixing the eight lessons,
// with application items) and what comes next in the course.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { match, mcq, multi, options, src, text } from './kit';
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
  mcq(
    'origami.q.m17-hinge-flat',
    bi(
      'Шарнир самоскладывающегося листа должен согнуться на 90°, и зазор в бумаге вырезан шириной 2t, как требует формула. Плата грела этот шарнир столько же, сколько соседние, и соседние согнулись, а этот остался почти плоским. Что, скорее всего, забыли сделать при вырезании листа?',
      'A hinge of a self-folding sheet has to bend by 90°, and the paper gap is cut 2t wide, as the formula requires. The circuit heated this hinge as long as its neighbours, and the neighbours bent, but this one stayed almost flat. What was most likely forgotten when the sheet was cut?',
    ),
    options(
      [bi('Прорезать полистирол на выпуклой стороне шарнира.', 'Cut the polystyrene on the convex side of the hinge.'), bi('Целый внешний слой сжимался вместе с внутренним и тянул панели в обратную сторону, поэтому шарнир почти не сдвинулся.', 'The uncut outer layer shrank together with the inner one and pulled the panels the other way, so the hinge barely moved.')],
      [bi('Сделать зазор шире.', 'Make the gap wider.'), bi('Зазор 2t по формуле даёт 90°: края бумаги упираются друг в друга только на этом угле, а до него шарнир сгибается свободно.', 'By the formula a 2t gap gives 90°: the paper edges meet only at that angle, and up to it the hinge bends freely.')],
      [bi('Нагревать шарнир дольше.', 'Heat the hinge longer.'), bi('Соседние шарниры согнулись за то же время, значит, нагрева хватало, и мешало что-то в устройстве самого шарнира.', 'The neighbouring hinges bent in the same time, so the heating was enough, and something in the hinge itself was in the way.')],
      [bi('Взять бумагу толще.', 'Use thicker paper.'), bi('Толщина бумаги стоит в формуле рядом с шириной зазора и меняет только конечный угол, а не то, начнёт ли шарнир сгибаться.', 'The paper thickness sits in the formula next to the gap width and changes only the final angle, not whether the hinge starts to bend.')],
    ),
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
    'Короткое повторение восьми уроков модуля об оригами в инженерии: какой узор и какой механизм раскрытия подходят для задачи. В конце урока рассказано, чем займётся следующий модуль.',
    'A short review of the eight lessons of the module on origami in engineering: which pattern and which opening mechanism suit a problem. The end of the lesson tells you what the next module is about.',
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
      id: 'next',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      title: bi('Что дальше', 'What comes next'),
      body: bi(
        'Выберите задачу из жизни, например складной зонт, палатку или упаковку, и прикиньте, какой узор из модуля подошёл бы для неё и как конструкция будет раскрываться. Восемнадцатый модуль возвращается от инженерии к людям и рассказывает историю складывания: от японских обёрток и тысячи журавликов до Ёсидзавы, системы значков и революции в проектировании моделей.',
        'Pick a problem from everyday life, for instance a folding umbrella, a tent or a package, and work out which pattern of the module would suit it and how the structure would open. Module 18 turns from engineering back to people and tells the history of folding: from Japanese wrappings and a thousand cranes to Yoshizawa, the system of symbols and the revolution in model design.',
      ),
    },
  ],
};
