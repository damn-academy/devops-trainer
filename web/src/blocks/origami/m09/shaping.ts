// Lesson origami.shaping «Лепка объёма» (module 9, lesson 4): how a flat
// model becomes a 3D one by curving its surfaces without new creases. The
// 3D view lets the learner move the shaped regions of a model by hand.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, howto, mcq, options, order, quiz, shape, text, titled } from './kit';
import { S9, src } from './sources';

export const SHAPING_QUIZ: QuizItem[] = [
  order(
    'origami.q.shaping-order',
    bi('Расставьте по порядку работу над мордочкой медведя, которую складывают мокрой.', 'Put in order the work on a bear’s head folded wet.'),
    [
      bi('Увлажнить лист влажной тканью с обеих сторон.', 'Dampen the sheet with a damp cloth on both sides.'),
      bi('Сложить все складки по схеме, пока лист ровный.', 'Make all the folds of the diagram while the sheet is flat.'),
      bi('Выгнуть щёки вперёд от середины морды к краям.', 'Curve the cheeks forward from the middle of the face to the edges.'),
      bi('Закрепить форму скрепкой и оставить сохнуть.', 'Hold the shape with a clip and leave it to dry.'),
    ],
    ['origami.shaping', 'origami.wet-folding'],
  ),
  mcq(
    'origami.q.shaping-crease',
    bi('На схеме лепки нарисована стрелка-дуга поперёк щеки и подпись «скруглить». Что делают руками?', 'A shaping diagram shows a curved arrow across a cheek with the caption “round”. What do your hands do?'),
    options(
      [bi('Плавно выгибают поверхность щеки, не делая новой складки.', 'Curve the surface of the cheek smoothly without making a new fold.'), bi('Лепка меняет кривизну поверхности. Складка дала бы прямую линию, а дуга на схеме просит плавный изгиб.', 'Shaping changes the curvature of a surface. A fold would make a straight line, while the arc in the diagram asks for a smooth curve.')],
      [bi('Складывают щёку долиной по линии стрелки.', 'Valley-fold the cheek along the arrow.'), bi('Складку на схеме рисуют пунктиром, а дуга без пунктира означает изгиб без линии сгиба.', 'A fold is drawn dashed in a diagram, while an arc without a dashed line means a curve without a crease.')],
      [bi('Переворачивают модель.', 'Turn the model over.'), bi('Переворот рисуют петлёй со стрелкой и к лепке он не относится.', 'Turning over is drawn as a looped arrow and has nothing to do with shaping.')],
    ),
    ['origami.shaping'],
  ),
];

export const shapingLesson: Lesson = {
  id: 'origami.shaping',
  block: BLOCK,
  title: bi('Лепка объёма', 'Shaping the volume'),
  summary: bi(
    'Как плоская модель становится объёмной: изгибы поверхностей без новых складок, порядок работы и значки лепки на схеме.',
    'How a flat model becomes three-dimensional: curving surfaces without new folds, the order of work and the shaping symbols in a diagram.'),
  introduces: ['origami.shaping'],
  uses: ['origami.wet-folding', 'origami.crease'],
  tier: 'core',
  minutes: 30,
  sections: [
    text('hook',
      `Почти каждая модель в конце схемы плоская: все её складки лежат в одной плоскости, и именно в таком виде её проверяет тест курса. Но живой медведь или сова плоскими не бывают. Последний этап, когда модель приобретает объём, называют **лепкой**: поверхности выгибают, части раскрывают и скругляют руками, и новых линий складок при этом не появляется. Лепка отличает аккуратную модель от выразительной, и ей учатся отдельно.`,
      `Almost every model is flat at the end of its diagram: all its folds lie in one plane, and this is the form the course’s test checks. But a living bear or owl is never flat. The last stage, when the model gains volume, is called **shaping**: surfaces are curved, parts opened and rounded by hand, and no new fold lines appear. Shaping is what turns a neat model into an expressive one, and it is learned on its own.`,
      'hook'),
    titled('kinds', bi('Что делают руки', 'What the hands do'),
      `Лепка складывается из нескольких движений. Поверхность **выгибают**: щёку или крыло ведут пальцами по дуге, и плоская грань становится частью цилиндра или купола. Клапан **раскрывают**, разводя его слои, чтобы получилось ухо или лепесток с объёмом. Острый угол **скругляют**, подворачивая кончик внутрь, а прямую лапку **сгибают** в колене, слегка заламывая её. Слои можно **раздуть**, как раздувают водяную бомбочку, и тогда модель становится полой.

Каждое из этих движений меняет форму, но не оставляет новой прямой линии на бумаге. Если после лепки на модели появилась острая складка, это уже не лепка, а лишний сгиб, и на мокрой бумаге его трудно убрать.`,
      `Shaping is made of a few movements. A surface is **curved**: a cheek or a wing is led along an arc with the fingers, and a flat face becomes part of a cylinder or a dome. A flap is **opened** by spreading its layers to make an ear or a petal with volume. A sharp corner is **rounded** by turning its tip inside, and a straight leg is **bent** at the knee with a slight kink. Layers can be **inflated** the way a waterbomb is, and then the model becomes hollow.

Each of these movements changes the shape but leaves no new straight line on the paper. If a sharp crease appears on the model after shaping, that is not shaping but a stray fold, and on damp paper it is hard to remove.`),
    titled('rules', bi('Порядок работы', 'The order of work'),
      `Лепят в конце, когда все складки уже сделаны: иначе выгнутую поверхность придётся снова расплющить. Начинают от середины модели и идут к краям, потому что края свободнее и легче принимают форму. Изгибы делают постепенно, в несколько проходов, а не одним движением, и после каждого прохода смотрят на модель издали.

Лучше всего лепка удаётся на влажной проклеенной бумаге или на фольге с тишью: обе держат изгиб. Сухая ками изгиб не держит и распрямляется, поэтому лепка на ней сводится к лёгкому выгибу, который держится на самих складках.`,
      `Shaping comes at the end, when all the folds are made: otherwise a curved surface would have to be flattened again. Work starts in the middle of the model and moves to the edges, because the edges are freer and take a shape more easily. Curves are made gradually, in several passes rather than in one movement, and after each pass you look at the model from a distance.

Shaping works best on damp sized paper or on tissue foil: both hold a curve. Dry kami does not hold a curve and straightens out, so shaping on it comes down to a slight curve held by the folds themselves.`),
    howto('shape-how',
      'Это мордочка медведя после последнего шага схемы, в объёме. Захватите мышью или пальцем подсвеченную щёку и потяните её вперёд: модель выгнется, а складки останутся на месте. Если потянуть слишком сильно, бумага упрётся сама в себя, и область подсветится красным. Кнопка «Сначала» возвращает плоскую модель.',
      'This is the bear’s head after the last step of the diagram, in 3D. Grab the highlighted cheek with the mouse or a finger and pull it forward: the model curves, and the folds stay where they are. Pull too hard, and the paper runs into itself and the region turns red. The “Start over” button brings back the flat model.'),
    shape('shape-bear', 'origami.model.bear'),
    text('diagram',
      `На схемах лепку рисуют без пунктира: дугой со стрелкой поперёк поверхности, которую нужно выгнуть, и подписью «скруглить», «раскрыть» или «придать объём». Последний рисунок схемы показывает модель в объёме, чаще всего в трёх четвертях, и с него удобно сверять свою работу.`,
      `Diagrams draw shaping without dashed lines: an arc with an arrow across the surface to be curved, with a caption such as “round”, “open” or “give volume”. The last drawing of a diagram shows the model in 3D, most often in three-quarter view, and it is handy for checking your own work against.`),
    quiz('quiz', 'origami.q.shaping-order', 'origami.q.shaping-crease'),
  ],
  sources: src([S9.wetFolding, S9.langDesignSecrets]),
};
