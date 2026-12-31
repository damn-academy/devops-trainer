// The last lesson of module 19: the module quiz (4–6 items, at least two
// types, an application item) and the close of the course.

import { bi } from '../../../core/i18n';
import type { Lesson, OrderItem, QuizItem } from '../../../core/types';
import { mcq } from '../exams/shared';
import { S, src } from './sources';

const order: OrderItem = {
  id: 'origami.q.m19-stages',
  kind: 'order',
  prompt: bi('Расставьте этапы проектирования своей модели по порядку.', 'Put the stages of designing your own model in order.'),
  concepts: ['origami.tree', 'origami.circle-packing', 'origami.crease-pattern', 'origami.diagram-step'],
  steps: [
    { id: 'idea', text: bi('описать модель словами: части и их длины', 'describe the model in words: its parts and their lengths'), why: bi('Описание задаёт, что вообще нужно получить.', 'The description sets what is to be made at all.') },
    { id: 'tree', text: bi('построить дерево модели', 'build the model’s tree'), why: bi('Части становятся ветками, а места, где они соединяются, становятся узлами.', 'The parts become branches and the joints become nodes.') },
    { id: 'pack', text: bi('упаковать круги и реки на квадрате', 'pack circles and rivers on the square'), why: bi('Упаковка решает, где на листе лежит каждый клапан.', 'The packing decides where on the sheet each flap lies.') },
    { id: 'cp', text: bi('построить узор складок и проверить складываемость', 'build the crease pattern and check foldability'), why: bi('Узор строится из упаковки, и только он доказывает, что модель складывается.', 'The pattern is built from the packing, and only it proves that the model folds.') },
    { id: 'steps', text: bi('записать шаги и получить из них схему', 'write the steps and get the diagram from them'), why: bi('Шаги нужны, чтобы модель мог сложить человек, а не только программа.', 'The steps let a person fold the model, not only a program.') },
    { id: 'paper', text: bi('сложить модель из бумаги', 'fold the model from paper'), why: bi('Бумага проверяет схему так, как её проверит читатель.', 'Paper tests the diagram the way a reader will.') },
  ],
};

export const M19_QUIZ: QuizItem[] = [
  order,
  mcq(
    'origami.q.m19-overlap',
    bi('В упаковке вашей модели круги хвоста и задней лапы перекрываются, а масштаб уже меньше, чем хотелось бы. Что разумно сделать первым?', 'In your model’s packing the circles of the tail and a hind leg overlap, and the scale is already lower than you would like. What is sensible to do first?'),
    [bi('Вернуться к дереву и подумать, нельзя ли укоротить хвост или вынести его на угол листа.', 'Go back to the tree and think whether the tail can be shortened or moved to a corner of the sheet.'), bi('Перекрытие означает, что двум клапанам не хватает бумаги; укороченная ветка или угол листа дают её, не уменьшая остальную модель.', 'An overlap means two flaps lack paper; a shorter branch or a corner of the sheet gives it without shrinking the rest of the model.')],
    [
      [bi('Оставить перекрытие: при складывании бумага растянется.', 'Leave the overlap: the paper will stretch when folded.'), bi('Бумага не растягивается: перекрытие станет местом, где бумаги не хватает, и узор не сложится.', 'Paper does not stretch: an overlap becomes a place without enough paper, and the pattern will not fold.')],
      [bi('Сразу перейти к шагам и решить вопрос при складывании.', 'Go straight to the steps and solve it while folding.'), bi('Шаги строятся из узора, а узор из упаковки; ошибка упаковки дойдёт до шагов.', 'The steps come from the pattern and the pattern from the packing; a packing error reaches the steps.')],
      [bi('Взять лист меньшего размера.', 'Take a smaller sheet.'), bi('Размер листа меняет все длины одинаково и перекрытия не убирает.', 'The size of the sheet changes all lengths alike and does not remove overlaps.')],
    ],
    ['origami.circle-packing', 'origami.scale-of-base', 'origami.tree'],
  ),
  mcq(
    'origami.q.m19-reference',
    bi('Какую подпись к шагу схемы читатель сможет выполнить без гадания?', 'Which step caption can a reader do without guessing?'),
    [bi('«Сложите левый угол к точке, где диагональ пересекает среднюю линию».', '«Fold the left corner to the point where the diagonal crosses the midline».'), bi('Шаг опирается на то, что читатель видит на бумаге: угол, диагональ и среднюю линию.', 'The step rests on what the reader sees on the paper: a corner, a diagonal and the midline.')],
    [
      [bi('«Сложите примерно на треть».', '«Fold about a third of the way».'), bi('«Примерно» каждый поймёт по-своему, и ошибка накопится в следующих шагах.', 'Everyone reads «about» differently, and the error builds up in later steps.')],
      [bi('«Сложите, как вам удобно».', '«Fold as you like».'), bi('Такой шаг не задаёт складки вовсе.', 'Such a step sets no fold at all.')],
      [bi('«Сложите так, чтобы вышло красиво».', '«Fold so that it looks nice».'), bi('Красота — цель модели, но не способ найти линию складки.', 'Beauty is the aim of a model, not a way to find a fold line.')],
    ],
    ['origami.landmark', 'origami.reference-point', 'origami.diagram-step'],
  ),
  mcq(
    'origami.q.m19-original',
    bi('В базе моделей вы нашли лису другого автора, сложенную из той же базы, с тем же узором и почти теми же шагами, что ваша. Как поступить?', 'In the database of models you found another designer’s fox folded from the same base, with the same pattern and nearly the same steps as yours. What should you do?'),
    [bi('Назвать в описании автора первой модели и публиковать схему, только если он разрешит.', 'Name the designer of the first model in the description and publish the diagram only with their permission.'), bi('Права на модель принадлежат её автору, даже если вы пришли к ней сами.', 'The rights to a model belong to its designer, even if you arrived at it yourself.')],
    [
      [bi('Публиковать как свою: вы же придумали её сами.', 'Publish it as your own: you designed it yourself.'), bi('Независимое открытие не отменяет того, что модель уже есть у другого автора.', 'Independent discovery does not change the fact that another designer already has the model.')],
      [bi('Перерисовать схему другим стилем, и тогда это будет ваша модель.', 'Redraw the diagram in another style, and it becomes your model.'), bi('Перерисованная схема чужой модели остаётся производной работой.', 'A redrawn diagram of someone else’s model remains a derivative work.')],
      [bi('Изменить один шаг в конце.', 'Change one step at the end.'), bi('Модель с тем же узором и почти теми же шагами остаётся той же моделью.', 'A model with the same pattern and nearly the same steps remains the same model.')],
    ],
    ['origami.crease-pattern'],
  ),
];

export const m19Final: Lesson = {
  id: 'origami.m19.final',
  block: 'origami',
  title: bi('Итог проекта и курса', 'Wrapping up the project and the course'),
  summary: bi('Четыре вопроса о том, как связаны этапы проекта, и несколько слов о том, куда двигаться после курса.', 'Four questions on how the stages of the project fit together, and a few words on where to go after the course.'),
  introduces: [],
  uses: ['origami.tree', 'origami.circle-packing', 'origami.crease-pattern', 'origami.diagram-step', 'origami.landmark'],
  tier: 'core',
  minutes: 15,
  sections: [
    {
      id: 'intro',
      kind: 'text',
      step: 'exit',
      body: bi(
        'Проект прошёл весь путь, которому учит курс: от замысла через дерево, упаковку и узор складок к шагам, схеме и модели из бумаги. Четыре вопроса ниже помогают вспомнить, как этапы связаны между собой: что делать, когда упаковка не сходится, какая подпись к шагу понятна читателю и как поступить, если похожая модель уже есть у другого автора.',
        'The project has gone the whole way the course teaches: from the idea through the tree, the packing and the crease pattern to the steps, the diagram and the paper model. The four questions below help you recall how the stages fit together: what to do when the packing does not work out, which step caption a reader understands and what to do if another designer already has a similar model.',
      ),
    },
    { id: 'quiz', kind: 'quiz', step: 'review', items: M19_QUIZ.map((q) => q.id) },
    {
      id: 'next',
      kind: 'callout',
      tone: 'note',
      step: 'exit',
      title: bi('Что дальше', 'What comes next'),
      body: bi(
        'Курс на этом закончен, а складывание на этом не заканчивается. Сложите свою модель ещё раз из бумаги побольше или потоньше, покажите схему другу и посмотрите, на каком шаге он остановится, а потом придумайте следующую модель. В каталоге больше трёхсот моделей, и любую из них можно открыть и сложить, когда захочется.',
        'The course ends here, but folding does not. Fold your model again from a larger or thinner sheet, show the diagram to a friend and see at which step they stop, and then design the next model. The catalogue holds over three hundred models, and you can open and fold any of them whenever you like.',
      ),
    },
  ],
  sources: src(S.ods, S.gilad, S.langCopyright),
};
