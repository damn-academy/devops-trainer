// Module 16, the final lesson: the module quiz (mixing the four lessons, with
// application items) and what comes next in the course.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { match, mcq, multi, options, order, src, text } from '../m14/kit';
import { M16_SOURCES as S } from './sources';

export const FINAL_QUIZ: QuizItem[] = [
  order(
    'origami.q.m16-order-foldcut',
    bi('Расставьте по порядку, как по способу Демейнов и Любив получить фигуру одним разрезом.', 'Put in order how to get a shape with one cut by the method of the Demaines and Lubiw.'),
    [
      ['shape', bi('Нарисовать фигуру из прямых отрезков на листе.', 'Draw the shape from straight segments on the sheet.')],
      ['skeleton', bi('Сдвинуть все стороны внутрь с одной скоростью и записать следы вершин: прямой скелет.', 'Move all sides inwards at one speed and record the traces of the vertices: the straight skeleton.')],
      ['perp', bi('Опустить из вершин скелета перпендикуляры на стороны и продолжить их, отражая на линиях скелета.', 'Drop perpendiculars from the skeleton’s vertices onto the sides and continue them, reflecting them at the skeleton’s lines.')],
      ['mv', bi('Расставить складкам горы и долины.', 'Assign mountains and valleys to the creases.')],
      ['fold', bi('Сложить лист плоско: стороны фигуры ложатся на одну прямую.', 'Fold the sheet flat: the sides of the shape lie on one line.')],
      ['cut', bi('Разрезать по этой прямой один раз.', 'Cut once along that line.')],
    ],
    ['origami.fold-and-cut-theorem', 'origami.straight-skeleton'],
  ),
  multi(
    'origami.q.m16-which-rigid',
    bi('Какие из этих узоров складываются жёстко, то есть при плоских гранях на всём пути?', 'Which of these patterns fold rigidly, that is, with flat faces all the way?'),
    [
      { id: 'a', text: bi('Складка Миуры.', 'The Miura fold.'), correct: true, why: bi('Одинаковые вершины из четырёх складок согласуются, и у листа одна степень свободы.', 'Identical four-crease vertices agree, and the sheet has one degree of freedom.') },
      { id: 'b', text: bi('Одна вершина из четырёх складок.', 'A single vertex of four creases.'), correct: true, why: bi('У такой вершины одна степень свободы: угол одной складки задаёт остальные.', 'Such a vertex has one degree of freedom: the angle of one crease sets the others.') },
      { id: 'c', text: bi('Стандартный бумажный пакет.', 'The standard paper bag.'), why: bi('Балкком и Демейны показали, что пакет складывается только с изгибом бумаги.', 'Balkcom and the Demaines showed that the bag folds only with the paper bending.') },
      { id: 'd', text: bi('Паттерн Ёсимуры на цилиндре.', 'The Yoshimura pattern on a cylinder.'), why: bi('Между гладким цилиндром и сложенными ромбами граням пришлось бы растягиваться.', 'Between the smooth cylinder and the folded rhombi the faces would have to stretch.') },
    ],
    ['origami.rigid-origami', 'origami.yoshimura-pattern'],
  ),
  match(
    'origami.q.m16-match',
    bi('Сопоставьте явление и то, что его объясняет.', 'Match each phenomenon with what explains it.'),
    [
      ['can', bi('Банка сминается ромбами рывком.', 'A can crumples into rhombi with a jump.'), bi('Узор Ёсимуры жёстко не складывается, и стенка теряет устойчивость.', 'The Yoshimura pattern does not fold rigidly, and the wall buckles.')],
      ['panel', bi('Солнечная панель раскрывается одним движением.', 'A solar panel opens with one motion.'), bi('У листа Миуры одна степень свободы.', 'A Miura sheet has one degree of freedom.')],
      ['star', bi('Несимметричная стрелка вырезается одним разрезом.', 'A non-symmetric arrow is cut out with one cut.'), bi('Складки прямого скелета и перпендикуляров укладывают все стороны на одну прямую.', 'The creases of the straight skeleton and the perpendiculars bring all sides onto one line.')],
      ['lattice', bi('Лист с надрезами растягивается в обе стороны.', 'A sheet with cuts stretches in both directions.'), bi('Квадраты, соединённые уголками, поворачиваются в разные стороны.', 'Squares joined at their corners turn in opposite directions.')],
    ],
    ['origami.yoshimura-pattern', 'origami.rigid-origami', 'origami.fold-and-cut-theorem', 'origami.kirigami'],
  ),
  mcq(
    'origami.q.m16-popup-design',
    bi(
      'В открытке-раскладушке ступенька поднимается на 5\u00a0см и выступает на 1\u00a0см, а нужно, чтобы она выступала на 3\u00a0см при той же высоте. Что изменить?',
      'In a pop-up card the step rises 5\u00a0cm and sticks out 1\u00a0cm, but it should stick out 3\u00a0cm at the same height. What should be changed?',
    ),
    options(
      [bi('Удлинить надрезы с 6 до 8\u00a0см и согнуть полоску в 5\u00a0см от её верхнего конца.', 'Lengthen the cuts from 6 to 8\u00a0cm and bend the strip 5\u00a0cm from its upper end.'), bi('Высота и глубина вместе равны длине надреза: 5 + 3 = 8\u00a0см, поэтому надрезы нужно удлинить на 2\u00a0см, а сгиб оставить на высоте 5\u00a0см.', 'The height and the depth together equal the cut length: 5 + 3 = 8\u00a0cm, so the cuts must be 2\u00a0cm longer, with the bend kept at a height of 5\u00a0cm.')],
      [bi('Оставить надрезы длиной 6\u00a0см, но перенести сгиб полоски и согнуть её в 3\u00a0см от верхнего конца.', 'Keep the 6\u00a0cm cuts but move the bend of the strip and fold it 3\u00a0cm from its upper end.'), bi('При надрезе 6\u00a0см глубина 3\u00a0см оставит на высоту тоже 3\u00a0см, а нужно 5\u00a0см.', 'With a 6\u00a0cm cut, a depth of 3\u00a0cm leaves 3\u00a0cm for the height as well, while 5\u00a0cm is needed.')],
      [bi('Раскрывать открытку не на 90°, а на 120°.', 'Open the card to 120° instead of 90°.'), bi('Угол раскрытия меняет наклон граней ступеньки, но не их длины, а они и задают высоту и глубину в раскрытой под прямым углом открытке.', 'The opening angle changes the slope of the step’s faces but not their lengths, and the lengths set the height and depth in a card opened at a right angle.')],
    ),
    ['origami.kirigami'],
  ),
];

export const finalLesson: Lesson = {
  id: 'origami.m16.final',
  block: 'origami',
  title: bi('Итоги модуля 16', 'Module 16 wrap-up'),
  summary: bi(
    'Короткое повторение четырёх уроков модуля о разрезе одним движением, жёстком оригами и киригами. В конце урока рассказано, чем займётся следующий модуль.',
    'A short review of the four lessons of the module on one cut, rigid origami and kirigami. The end of the lesson tells you what the next module is about.',
  ),
  introduces: [],
  uses: ['origami.fold-and-cut-theorem', 'origami.straight-skeleton', 'origami.rigid-origami', 'origami.yoshimura-pattern', 'origami.kirigami'],
  tier: 'core',
  minutes: 15,
  sources: src([S.foldcut, S.rigidWiki, S.yoshimuraWiki, S.kirigamiWiki], [S.foldcut, S.rigidWiki, S.yoshimuraWiki, S.kirigamiRuWiki]),
  sections: [
    text(
      'intro',
      'В модуле вы увидели три способа выйти за пределы обычного складывания: разрешить один разрез в конце, запретить бумаге гнуться и разрешить надрезы на развёрнутом листе. Вопросы ниже перемешивают эти темы и спрашивают не определения, а то, как применить их к открытке, банке или солнечной панели.',
      'In this module you saw three ways to step beyond ordinary folding: allow one cut at the end, forbid the paper to bend, and allow cuts on the unfolded sheet. The questions below mix these topics and ask not for definitions but for how to apply them to a card, a can or a solar panel.',
      'review',
    ),
    { id: 'quiz', kind: 'quiz', step: 'exit', items: [...FINAL_QUIZ.map((q) => q.id), 'origami.q.m16-skeleton-triangle'] },
    {
      id: 'next',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      title: bi('Что дальше', 'What comes next'),
      body: bi(
        'Попробуйте сами построить складки для одного разреза на невыпуклой фигуре, например на букве или звезде, и сложите жёсткий лист Миуры из открытки: на бумаге хорошо видно, где грани держат форму, а где им приходится гнуться. Семнадцатый модуль показывает, как те же узоры работают в инженерии: в солнечных панелях спутников, в стентах, в подушках безопасности, в ДНК-оригами и в роботах.',
        'Try to build the creases for one cut on a nonconvex shape yourself, for instance a letter or a star, and fold a rigid Miura sheet from a postcard: on paper you see clearly where the faces keep their shape and where they have to bend. Module 17 shows how the same patterns work in engineering: in the solar panels of satellites, in stents, in airbags, in DNA origami and in robots.',
      ),
    },
  ],
};
