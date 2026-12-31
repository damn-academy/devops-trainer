// The final lesson of module 2 (plan §7, module 2, lesson 9): the module
// quiz and the way to the exam.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, mcq, options, order, quiz, text } from '../m01/kit';
import { after, no, pick, yes } from '../pick-kit';
import { S1, src } from '../m01/sources';

export const M02_FINAL_QUIZ: QuizItem[] = [
  order(
    'origami.q.m02-crane-order',
    bi('Расставьте этапы журавля по порядку.', 'Put the stages of the crane in order.'),
    [
      bi('Разметить квадрат следами диагоналей и средних линий.', 'Mark the square with the creases of the diagonals and middle lines.'),
      bi('Собрать предварительную форму.', 'Collapse the preliminary base.'),
      bi('Сделать лепесток спереди и сзади: получится база «птица».', 'Make a petal fold in front and behind: this gives the bird base.'),
      bi('Сузить нижние клапаны, положив края на среднюю линию.', 'Narrow the lower flaps by laying their edges on the middle line.'),
      bi('Поднять шею и хвост внутренними обратными складками.', 'Raise the neck and the tail with inside reverse folds.'),
      bi('Сделать голову обратной складкой и опустить крылья.', 'Make the head with a reverse fold and lower the wings.'),
    ],
    ['origami.bird-base', 'origami.petal-fold'],
  ),
  mcq(
    'origami.q.m02-xray',
    bi('На шаге схемы часть контура клапана нарисована точками. Что это значит?', 'In a diagram step, part of a flap’s outline is drawn as dots. What does it mean?'),
    options(
      [bi('Этот край скрыт за слоями бумаги, и схема показывает его, как будто бумага прозрачная.', 'This edge is hidden behind layers of paper, and the diagram shows it as if the paper were transparent.'), bi('Точками рисуют линию просвета: скрытый край или складку, которых не видно спереди.', 'Dots draw an x-ray line: a hidden edge or fold that cannot be seen from the front.')],
      [bi('Здесь нужно сложить горой: пунктир с точками показывает складку, которая уходит от вас за слои бумаги.', 'A mountain fold is to be made here: a dot-dash line shows a fold that goes away from you behind the layers of paper.'), bi('Гору рисуют штрихами с точками между ними. Ряд одних точек — линия просвета.', 'A mountain is drawn as dashes with dots between them. A row of dots alone is an x-ray line.')],
      [bi('Здесь бумагу нужно разрезать.', 'The paper is to be cut here.'), bi('Разрез рисуют сплошной линией со знаком ножниц. Точки показывают скрытое.', 'A cut is drawn as a solid line with a scissors sign. Dots show what is hidden.')],
    ),
    ['origami.xray'],
  ),
  mcq(
    'origami.q.m02-inflate',
    bi('Последний шаг схемы показывает стрелку, которая входит в отверстие снизу модели, и облачко у её конца. Что сделать?', 'The last step of a diagram shows an arrow entering a hole at the bottom of the model with a puff at its end. What do you do?'),
    options(
      [bi('Подуть в отверстие, чтобы модель расправилась в объём.', 'Blow into the hole so that the model opens out in three dimensions.'), bi('Это знак «надуть»: так заканчиваются бомбочка, лягушка и традиционный журавль.', 'This is the inflate symbol: the waterbomb, the frog and the traditional crane end this way.')],
      [bi('Вставить в отверстие клапан.', 'Tuck a flap into the hole.'), bi('Заправку клапана рисуют стрелкой, которая идёт от клапана к карману, без облачка.', 'Tucking a flap is drawn as an arrow from the flap to the pocket, with no puff.')],
      [bi('Раскрыть модель, разгладить все складки и сложить её заново, уже с объёмом.', 'Open the model, smooth out all the folds and fold it again, this time with volume.'), bi('Раскрытие рисуют стрелкой, которая тянет слои в стороны. Облачко означает воздух.', 'Opening is drawn as an arrow that pulls the layers apart. The puff stands for air.')],
    ),
    ['origami.inflate'],
  ),
];

export const m02Final: Lesson = {
  id: 'origami.bases-final',
  block: BLOCK,
  title: bi('Итог модуля: базы и приёмы', 'Module review: bases and moves'),
  summary: bi(
    'Квиз по модулю: какая модель из какой базы, этапы журавля по порядку, линия просвета и знак «надуть». После него — экзамен модуля.',
    'A quiz on the module: which model comes from which base, the stages of the crane in order, the x-ray line and the inflate symbol. The module exam follows it.',
  ),
  introduces: [],
  uses: ['origami.kite-base', 'origami.fish-base', 'origami.waterbomb-base', 'origami.bird-base', 'origami.frog-base', 'origami.xray', 'origami.inflate', 'origami.petal-fold'],
  tier: 'core',
  minutes: 15,
  sources: src([S1.yrSystem]),
  sections: [
    text(
      'hook',
      'Вы сложили восемь моделей из шести баз и выучили приёмы, которые встречаются в сотнях других моделей каталога. Квиз ниже проверяет, связались ли модели, базы и приёмы в одну картину.',
      'You have folded eight models from six bases and learnt moves that appear in hundreds of other catalogue models. The quiz below checks whether the models, the bases and the moves have come together into one picture.',
      'hook',
    ),
    pick('final-pick-crane-base', {
      prompt: bi('Из какой базовой формы складывают журавля?', 'Which base is the crane folded from?'),
      figure: after('origami.model.crane', 'last'),
      options: [
        yes({ pic: after('origami.base.bird', 'last') }, bi('Журавль складывается из «птицы»: её нижние клапаны сужают и выворачивают в шею и хвост, а верхние становятся крыльями.', 'The crane is folded from the bird base: its lower flaps are narrowed and turned into the neck and the tail, and the upper ones become the wings.')),
        no({ pic: after('origami.base.frog', 'last') }, bi('Из «лягушки» складывают лягушку и лилию. У неё восемь клапанов, а журавлю хватает четырёх.', 'The frog base gives the frog and the lily. It has eight flaps, while the crane needs four.')),
        no({ pic: after('origami.base.preliminary', 'last') }, bi('С предварительной формы журавль только начинается: длинных клапанов для шеи и хвоста у неё ещё нет.', 'The crane only starts from the preliminary base: it has no long flaps for the neck and the tail yet.')),
      ],
    }),
    pick('final-pick-whale-base', {
      prompt: bi('Из какой базовой формы складывают кита?', 'Which base is the whale folded from?'),
      figure: after('origami.model.whale', 'last'),
      options: [
        yes({ pic: after('origami.base.kite', 'last') }, bi('Кита складывают из «воздушного змея», как и лебедя: змея складывают пополам, а острый конец выворачивают в хвост.', 'The whale is folded from the kite, like the swan: the kite is folded in half, and the sharp end is turned into the tail.')),
        no({ pic: after('origami.base.fish', 'last') }, bi('По названию легко подумать на «рыбу», но у кита нет её двух боковых клапанов: хватает одного змея.', 'The name suggests the fish base, but the whale lacks its two side flaps: a kite is enough.')),
        no({ pic: after('origami.base.waterbomb', 'last') }, bi('Из бомбочки складывают надувную бомбочку. Кит плоский и начинается с одной диагонали.', 'The waterbomb base gives the inflatable waterbomb. The whale is flat and starts from one diagonal.')),
      ],
    }),
    quiz('final-quiz', 'origami.q.m02-crane-order', 'origami.q.m02-xray', 'origami.q.m02-inflate'),
    {
      id: 'to-exam',
      kind: 'callout',
      tone: 'note',
      step: 'exit',
      title: bi('Экзамен модуля', 'The module exam'),
      body: bi(
        'Экзамен состоит из шести заданий: узнать базу по разметке листа, собрать предварительную форму, выбрать обратную складку для заданного клапана, предсказать результат лепестка, расставить шаги журавля и найти шаг, на котором схема и модель расходятся. Чтобы сдать его, нужно набрать 70\u00a0% и решить задание о лепестке. Пересдать с другими вариантами можно через сутки.',
        'The exam has six tasks: recognise a base from the creases on the sheet, collapse the preliminary base, choose the reverse fold for a given flap, predict the result of a petal fold, put the crane’s steps in order and find the step where diagram and model part ways. To pass you need 70\u00a0% and the petal fold task solved. You can retake it with other variants a day later.',
      ),
      action: { label: bi('Перейти к экзамену', 'Go to the exam'), href: '#/exam/origami.exam.m02' },
    },
  ],
};
