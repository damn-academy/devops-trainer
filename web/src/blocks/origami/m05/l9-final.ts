// The last lesson of module 5: the module quiz (4–6 items, two kinds or more,
// an application item) and what comes next in the course.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { callout, mcq, options, quiz, src, text } from './shared';
import { after, no, pick, yes } from '../pick-kit';

export const FINAL_QUIZ: QuizItem[] = [
  {
    id: 'origami.q.m05-final-match',
    kind: 'match',
    prompt: bi('Сопоставьте задачу в модели с приёмом, который её решает', 'Match a problem in a model with the move that solves it'),
    pairs: [
      { id: 'leg', left: bi('из треугольника нужно вытянуть узкий клапан для лапы', 'a narrow flap for a leg must come out of a triangle'), right: bi('заячье ухо', 'rabbit ear') },
      { id: 'tip', left: bi('острая вершина мешает, её нужно спрятать внутрь', 'a sharp tip is in the way and must be hidden inside'), right: bi('утапливание', 'sink') },
      { id: 'neck', left: bi('сложенную пополам шею нужно согнуть ломаной линией', 'a neck folded in half must bend in a broken line'), right: bi('излом', 'crimp') },
      { id: 'third', left: bi('лист нужно разделить на три равные полосы', 'the sheet must be divided into three equal strips'), right: bi('деление на трети по Хаге', 'Haga thirds') },
    ],
    concepts: ['origami.rabbit-ear', 'origami.open-sink', 'origami.crimp', 'origami.haga-thirds'],
  },
  {
    id: 'origami.q.m05-final-order',
    kind: 'order',
    prompt: bi('Расставьте по порядку шаги открытого утапливания верхушки предварительной базовой формы', 'Put in order the steps of an open sink of the tip of a preliminary base'),
    steps: [
      { id: 'crease', text: bi('Загните верхушку вниз через все слои и разверните, чтобы получился опорный сгиб.', 'Fold the tip down through all the layers and unfold it to make the reference crease.') },
      { id: 'open', text: bi('Раскройте форму почти до плоского листа.', 'Open the form almost to a flat sheet.') },
      { id: 'mountain', text: bi('Переделайте квадратную рамку вокруг центра в гору.', 'Turn the square frame around the centre into a mountain.') },
      { id: 'push', text: bi('Надавите на центр и сложите форму обратно, чтобы центр ушёл внутрь.', 'Press on the centre and fold the form back so that the centre goes inside.') },
    ],
    concepts: ['origami.open-sink'],
  },
  mcq(
    'origami.q.m05-final-apply',
    bi(
      'Вы складываете звезду из восьми одинаковых модулей, и у последнего модуля клапан не входит в карман соседа: щель около 3\u00a0мм. Что вероятнее всего пошло не так?',
      'You are folding a star from eight identical units, and the last unit’s tab does not go into its neighbour’s pocket: the gap is about 3\u00a0mm. What most likely went wrong?',
    ),
    options(
      [bi('Каждый модуль вышел чуть шире, и эта небольшая ошибка сложилась по кругу из восьми модулей.', 'Each unit came out slightly too wide, and this small error added up around the ring of eight units.'), bi('Модули встают один к другому цепочкой, поэтому ошибка меньше половины миллиметра в каждом за восемь модулей набирает несколько миллиметров.', 'The units sit one after another like a chain, so an error of under half a millimetre in each adds up to several millimetres over eight units.')],
      [bi('Последний модуль сложен неправильно, остальные в порядке.', 'The last unit is folded wrongly and the others are fine.'), bi('Если бы ошибся один модуль, щель была бы и у его соседей. Ровная щель в конце круга говорит об ошибке, которая повторилась в каждом модуле.', 'If one unit were wrong, its neighbours would show a gap too. An even gap at the end of the ring points to an error repeated in every unit.')],
      [bi('Бумага слишком тонкая.', 'The paper is too thin.'), bi('Тонкая бумага, наоборот, даёт меньше ошибок от толщины слоёв.', 'Thin paper, on the contrary, gives fewer errors from the thickness of the layers.')],
    ),
    ['origami.accuracy'],
  ),
  {
    id: 'origami.q.m05-final-multi',
    kind: 'multi',
    prompt: bi('Какие утверждения о закрытом утапливании верны?', 'Which statements about the closed sink are true?'),
    options: [
      { id: 'a', text: bi('Форму при нём не раскрывают.', 'The form is not opened during it.'), correct: true },
      { id: 'b', text: bi('Вершина выворачивается внутри кармана.', 'The tip turns inside out within the pocket.'), correct: true },
      { id: 'c', text: bi('Его можно сложить, не изгибая ни одной грани.', 'It can be folded without bending any face.'), why: bi('Этим он и отличается от открытого: грани приходится на время изогнуть.', 'This is what sets it apart from the open sink: the faces have to bend for a while.') },
      { id: 'd', text: bi('Для него нужен опорный сгиб, сделанный заранее.', 'It needs a reference crease made in advance.'), correct: true },
    ],
    concepts: ['origami.closed-sink'],
  },
];

export const final: Lesson = {
  id: 'origami.m05.final',
  block: 'origami',
  title: bi('Итоги модуля 5: повторение и что дальше', 'Module 5 wrap-up: review and what comes next'),
  summary: bi(
    'Вопросы по всему модулю помогают вспомнить, какой приём решает какую задачу в модели и откуда в модели берётся ошибка. В конце урока рассказано, чем займётся следующий модуль.',
    'Questions on the whole module help you recall which move solves which problem in a model and where the error in a model comes from. The end of the lesson tells you what the next module is about.',
  ),
  introduces: [],
  uses: ['origami.accuracy', 'origami.rabbit-ear', 'origami.open-sink', 'origami.closed-sink', 'origami.crimp', 'origami.haga-thirds', 'origami.windmill-base'],
  tier: 'core',
  minutes: 10,
  sources: src(['lang-ods-2011', 'haga-theorem'], ['lang-ods-2011', 'haga-theorem']),
  sections: [
    text(
      'intro',
      'Вопросы ниже перемешивают уроки модуля: важно не помнить определения, а узнавать, какой приём нужен в каждой модели и откуда в ней берётся ошибка.',
      'The questions below mix the module’s lessons: what matters is not remembering definitions but recognising which move a given model needs and where its error comes from.',
      'hook',
    ),
    pick('module-pick-pinwheel', {
      prompt: bi('Из какой базовой формы складывают вертушку?', 'Which base is the pinwheel folded from?'),
      figure: after('origami.model.pinwheel', 'last'),
      options: [
        yes({ pic: after('origami.base.windmill', 'last') }, bi('Вертушка складывается из «мельницы»: четыре её клапана отгибают в одну сторону по кругу, и получаются лопасти.', 'The pinwheel is folded from the windmill base: its four flaps are turned the same way round, and they become the blades.')),
        no({ pic: after('origami.base.blintz', 'last') }, bi('У «блинчика» нет клапанов, которые торчат наружу, а у вертушки четыре лопасти.', 'The blintz base has no flaps sticking out, while the pinwheel has four blades.')),
        no({ pic: after('origami.base.preliminary', 'last') }, bi('Предварительная базовая форма складывается по диагоналям и средним линиям, а вертушке нужны края, сложенные к средним линиям, как в шкафу.', 'The preliminary base folds along the diagonals and the middle lines, while the pinwheel needs edges folded to the middle lines, as in the cupboard.')),
      ],
    }),
    quiz('module-quiz', ...FINAL_QUIZ.map((q) => q.id)),
    callout(
      'next',
      'note',
      'Если вопрос об утапливании поставил вас в тупик, сложите открытое и закрытое утапливание ещё раз на большом листе: на нём хорошо видно, как вершина уходит внутрь модели. В шестом модуле те же приёмы работают на вещи, которыми пользуются: вы сложите коробки масу с крышкой, конверты и перегородки и научитесь рассчитывать лист для коробки нужного размера.',
      'If the question on sinks left you stuck, fold the open and closed sinks once more on a large sheet: it shows clearly how the point goes inside the model. In the sixth module the same moves serve things you use: you will fold masu boxes with lids, envelopes and dividers and learn to work out the sheet for a box of the size you need.',
      bi('Что дальше', 'What comes next'),
      'exit',
    ),
  ],
};
