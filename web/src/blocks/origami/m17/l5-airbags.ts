// Module 17, lesson 5 «Подушки безопасности». Robert Lang and EASi
// Engineering: to simulate an airbag inflating, the simulation needs the bag
// folded into its packet, and a 3D bag has to be flattened along computed
// creases first; Lang's universal molecule algorithm from tree theory does
// that. Living model: origami.x.eng-airbag.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { look, note, order, quiz, src, text } from './kit';
import { M17_SOURCES as S } from './sources';

export const AIRBAG_QUIZ: QuizItem[] = [
  order(
    'origami.q.m17-airbag-order',
    bi('Расставьте по порядку, как EASi готовит расчёт раскрытия подушки.', 'Put in order how EASi prepares the computation of an airbag opening.'),
    [
      ['shape', bi('Описать надутую подушку как многогранник с плоскими гранями.', 'Describe the inflated bag as a polyhedron with flat facets.')],
      ['creases', bi('Найти складки, по которым многогранник ложится плоско.', 'Find the creases along which the polyhedron lies flat.')],
      ['pack', bi('Сложить плоскую подушку в пакет для модуля руля.', 'Fold the flat bag into a packet for the wheel module.')],
      ['sim', bi('Запустить расчёт, в котором газ наполняет пакет и подушка раскрывается.', 'Run the computation: gas fills the packet, and the bag opens.')],
    ],
    ['origami.deployable-structure', 'origami.molecule'],
  ),
];

export const airbagsLesson: Lesson = {
  id: 'origami.airbags',
  block: 'origami',
  title: bi('Подушки безопасности', 'Airbags'),
  summary: bi(
    'Чтобы рассчитать на компьютере, как раскроется подушка безопасности, нужна подушка, сложенная в пакет. Урок рассказывает, как немецкая компания EASi Engineering решила эту задачу алгоритмом Роберта Лэнга, придуманным для проектирования оригами.',
    'To compute how an airbag opens, the computer needs the bag folded into its packet. The lesson tells how the German company EASi Engineering solved this with an algorithm by Robert Lang devised for designing origami.',
  ),
  introduces: [],
  uses: ['origami.deployable-structure', 'origami.molecule', 'origami.tree', 'origami.crease-pattern', 'origami.collapse'],
  tier: 'core',
  minutes: 20,
  sources: src([S.langAirbag, S.cabinet, S.langWiki]),
  sections: [
    text(
      'hook',
      'Подушка безопасности хранится сложенной в руле или в приборной панели, а при аварии должна полностью наполниться за несколько миллисекунд. Испытывать каждый вариант на настоящих машинах долго и дорого, поэтому раскрытие подушки рассчитывают на компьютере. У такого расчёта есть трудность, которая неожиданно оказалась задачей оригами, и этот урок о ней.',
      'An airbag is stored folded in the steering wheel or the dashboard, and in a crash it has to fill completely in a few milliseconds. Testing every design on real cars is slow and expensive, so the opening of the bag is computed. Such a computation has a difficulty that unexpectedly turned out to be an origami problem, and this lesson is about it.',
      'hook',
    ),
    text(
      'idea',
      'Роберт Лэнг пишет, что задачу ему описал Райнер Хоффман, руководитель группы подушек безопасности немецкой компании EASi Engineering. Компания делала программу, в которой автопроизводители могли бы проверять конструкцию подушек без настоящих краш-тестов. Расчёт надутой подушки должен начинаться с расчёта сложенной, потому что раскрытие идёт из пакета. Настоящую подушку сделать плоской легко, достаточно выдавить из неё воздух. В расчёте же подушку приходится представлять жёстким многогранником, как будто она сделана из картона, и искать складки, по которым этот многогранник ляжет плоско.\n\nДля этого подошёл алгоритм «универсальной [[origami.molecule|молекулы]]», который Лэнг разработал в своей теории деревьев для проектирования оригами. Лэнг пишет, что алгоритм оказался прямо применим к задаче о подушке, и EASi встроила его в свою программу. В интервью журналу Cabinet он добавил, что компания обратилась к нему, потому что он публиковал статьи об алгоритмах плоского складывания.',
      'Robert Lang writes that the problem was described to him by Rainer Hoffmann, manager of the airbag team at the German company EASi Engineering. The company was building software in which carmakers could test airbag designs without real crash tests. A simulation of an inflated airbag needs to start with a simulation of a folded one, because the opening starts from the packet. Flattening a real airbag is easy: you squash the air out of it. In the computation, however, the bag has to be treated as a rigid polyhedron, as if it were made of cardboard, and one has to find the creases along which that polyhedron lies flat.\n\nThe tool for this was the [[origami.molecule|universal molecule]] algorithm that Lang developed in his tree theory for origami design. Lang writes that the algorithm was directly applicable to the airbag problem, and EASi built it into its software. In an interview with Cabinet magazine he added that the company approached him because he had published papers on algorithms for flat folding.',
    ),
    ...look(
      'airbag',
      'origami.x.eng-airbag',
      bi(
        'На модели подушка, представленная как многогранник, так же, как её видит расчёт. Пройдите шаги: подушка уплощается по складкам, складывается в пакет и снова надувается в симуляции. Справа список трёх шагов подготовки, и галочки показывают, какие уже сделаны.',
        'The model shows the bag as a polyhedron, the way the computation sees it. Step through: the bag flattens along creases, folds into a packet and inflates again in the simulation. On the right is a list of the three preparation steps, and the ticks show which are done.',
      ),
      bi(
        'Кнопки над рисунком переключают шаги. Ручка «Форма подушки» переключает объёмную подушку и подушку из двух плоских панелей, ручка «Панелей в гармошке пакета» меняет укладку. В разделе «Сломать» можно попробовать начать симуляцию с надутой подушки.',
        'The buttons above the drawing switch steps. The «Bag shape» knob switches between a 3D bag and a bag of two flat panels, and the «Panels in the packet accordion» knob changes the packing. In the «Break» section you can try to start the simulation from the inflated bag.',
      ),
    ),
    text(
      'after-model',
      'Модель показывает, почему задача трудна только для объёмных подушек. Подушка из двух плоских панелей, сшитых по краю, уже лежит плоско, и её можно сразу складывать в пакет. Объёмная подушка, у которой есть боковые панели, плоско не ляжет, пока не найдены складки, при которых края сшитых панелей остаются совмещены. Складки на модели упрощены, как у бумажного пакета; настоящий алгоритм находит их для многогранника любой формы, и этим он похож на проектирование модели оригами по дереву.',
      'The model shows why the problem is hard only for 3D bags. A bag of two flat panels sewn at the rim already lies flat and can be folded into a packet at once. A 3D bag with side panels will not lie flat until creases are found that keep the edges of the sewn panels aligned. The creases on the model are simplified, like those of a paper bag; the real algorithm finds them for a polyhedron of any shape, and in this it is like designing an origami model from a tree.',
    ),
    quiz('quiz-1', 'origami.q.m17-airbag-order'),
    note(
      'summary',
      'Расчёт раскрытия подушки безопасности начинается со сложенного пакета. Чтобы его получить, объёмную подушку представляют жёстким многогранником и ищут складки, по которым она ляжет плоско. EASi Engineering сделала это алгоритмом универсальной молекулы Роберта Лэнга из теории проектирования оригами.',
      'The computation of an airbag opening starts from the folded packet. To get it, a 3D bag is treated as a rigid polyhedron, and creases are found along which it lies flat. EASi Engineering did this with Robert Lang’s universal molecule algorithm from origami design theory.',
    ),
  ],
};
