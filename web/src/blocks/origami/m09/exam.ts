// The exam of module 9 (plan §7, module 9; §10 for module exams): choosing
// the paper for a model (critical), what went wrong from a description, and
// reading a shaping diagram. Weights per pool sum to 100, pass mark 70%,
// every task has two variants so a retake after 24 hours gets the other one.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { BLOCK, match, mcq, options } from './kit';

const q = (id: string, weight: number, pool: string, item: QuizItem, critical = false): ExamTask => ({ id, weight, pool, kind: 'quiz', item, ...(critical ? { critical: true } : {}) });

export const M09_EXAM: Exam = {
  id: 'origami.exam.m09',
  block: BLOCK,
  title: bi('Экзамен модуля 9: бумага, вода и форма', 'Module 9 exam: paper, water and form'),
  intro: bi(
    'Три задания: выбрать бумагу для модели, понять по описанию, что пошло не так, и прочитать схему лепки. Бумага не нужна. Чтобы сдать экзамен, нужно набрать 70\u00a0% и решить первое задание, о выборе бумаги.',
    'Three tasks: choose the paper for a model, work out from a description what went wrong, and read a shaping diagram. You need no paper. To pass you need 70\u00a0% and the first task, on choosing the paper, solved.'),
  minutes: 15,
  pass: 0.7,
  allowedDocs: [],
  retakeHours: 24,
  tasks: [
    q('choose-a', 40, 'choose', match(
      'origami.x.m09-choose-a',
      bi('Сопоставьте модель и бумагу.', 'Match each model with its paper.'),
      [
        [bi('Голова медведя из квадрата 15 см, которую будут лепить мокрой', 'A bear’s head from a 15 cm square, to be shaped wet'), bi('слоновья кожа 110 г/м²', '110 gsm elephant hide')],
        [bi('Жук с шестью тонкими лапками и усами', 'A beetle with six thin legs and antennae'), bi('фольга с тишью', 'tissue foil')],
        [bi('Первая мордочка собаки на уроке в детском саду', 'A first dog face in a kindergarten class'), bi('ками 60 г/м²', '60 gsm kami')],
      ],
      ['origami.paper-weight-gsm', 'origami.tissue-foil', 'origami.wet-folding'],
    ), true),
    q('choose-b', 40, 'choose', mcq(
      'origami.x.m09-choose-b',
      bi('Для маски быка из квадрата 30 см с выгнутым лбом есть три бумаги. Какую взять?', 'Three papers are at hand for a bull mask from a 30 cm square with a curved forehead. Which one do you take?'),
      options(
        [bi('Слоновью кожу 110 г/м² и сложить мокрой.', '110 gsm elephant hide, folded wet.'), bi('Плотная проклеенная бумага выдерживает воду и после высыхания держит изгиб лба.', 'A heavy sized paper takes water and holds the curve of the forehead once dry.')],
        [bi('Ками 60 г/м², сложить сухой.', '60 gsm kami, folded dry.'), bi('Сухая ками не держит плавный изгиб, и лоб распрямится.', 'Dry kami does not hold a smooth curve, and the forehead will straighten.')],
        [bi('Фольгу 50 г/м² и сложить мокрой, чтобы лоб лучше держал изгиб.', '50 gsm foil, folded wet so that the forehead holds its curve.'), bi('Фольга не впитывает воду, так что мокрое складывание к ней не применяют.', 'Foil does not absorb water, so wet folding does not apply to it.')],
      ),
      ['origami.wet-folding', 'origami.paper-weight-gsm'],
    ), true),
    q('wrong-a', 30, 'wrong', mcq(
      'origami.x.m09-wrong-a',
      bi('Мастер увлажнил лист танта губкой, и через минуту края листа начали лохматиться, а на углу морды лист разошёлся. Что произошло?', 'A folder dampened a sheet of tant with a sponge, and a minute later the edges began to fray and the sheet split at the corner of the muzzle. What happened?'),
      options(
        [bi('Воды было слишком много: связи между волокнами разошлись.', 'There was too much water: the bonds between the fibres let go.'), bi('Лишняя вода размачивает лист, волокна перестают держаться друг за друга, и бумага расходится там, где складка тянет сильнее всего.', 'Too much water soaks the sheet, the fibres stop holding on to one another, and the paper splits where the fold pulls hardest.')],
        [bi('Воды было мало.', 'There was too little water.'), bi('Когда воды мало, лист высыхает и распрямляется, но не рвётся.', 'With too little water the sheet dries and springs back, but does not tear.')],
        [bi('Тант вообще не годится для мокрого складывания, сколько бы воды ни было.', 'Tant is not suitable for wet folding at all, however much water is used.'), bi('Тант хорошо переносит мокрое складывание, если его увлажнить, а не намочить.', 'Tant handles wet folding well if it is dampened rather than wetted.')],
      ),
      ['origami.wet-folding'],
    )),
    q('wrong-b', 30, 'wrong', mcq(
      'origami.x.m09-wrong-b',
      bi('Длинная складка на модели из слоновьей кожи вышла рыхлой, а с наружной стороны проступила белая трещина. Лист был сухим. В чём причина?', 'A long fold on an elephant hide model came out ragged, with a white crack on its outside. The sheet was dry. What is the reason?'),
      options(
        [bi('Складка шла поперёк волокон толстой сухой бумаги.', 'The fold ran across the grain of thick dry paper.'), bi('Поперёк волокон линия встречает почти каждое волокно, а жёсткие волокна толстой бумаги ломаются. Сломанные волокна и есть белая трещина.', 'Across the grain the line meets almost every fibre, and the stiff fibres of thick paper break. The broken fibres are the white crack.')],
        [bi('Складку проглаживали слишком слабо, и она не легла до конца.', 'The fold was creased too lightly and never settled all the way.'), bi('Слабая складка остаётся мягкой, но не трескается: трещину дают сломанные волокна.', 'A light fold stays soft but does not crack: the crack comes from broken fibres.')],
        [bi('У слоновьей кожи нет проклейки.', 'Elephant hide has no sizing.'), bi('У слоновьей кожи пропитанная, проклеенная поверхность. Трещина связана с направлением волокон и сухостью листа.', 'Elephant hide has an impregnated, sized surface. The crack comes from the grain and the dryness of the sheet.')],
      ),
      ['origami.paper-grain', 'origami.paper-weight-gsm'],
    )),
    q('read-a', 30, 'read', mcq(
      'origami.x.m09-read-a',
      bi('Последний рисунок схемы маски показывает дугу со стрелкой поперёк каждой щеки, без пунктира, и подпись «выгнуть вперёд». Что сделать?', 'The last drawing of a mask diagram shows an arc with an arrow across each cheek, without a dashed line, and the caption “curve forward”. What do you do?'),
      options(
        [bi('Плавно выгнуть щёки вперёд пальцами, не делая новых складок.', 'Curve the cheeks forward smoothly with your fingers, without making new folds.'), bi('Дуга без пунктира на схеме — это лепка: поверхность выгибают, а линий сгиба не добавляют.', 'An arc without a dashed line in a diagram is shaping: the surface is curved, and no fold lines are added.')],
        [bi('Сложить каждую щёку долиной по стрелке.', 'Valley-fold each cheek along the arrow.'), bi('Складку рисуют пунктиром. Здесь пунктира нет, значит, складывать не нужно.', 'A fold is drawn dashed. There is no dashed line here, so nothing is folded.')],
        [bi('Перевернуть маску и повторить на обороте все шаги, сделанные спереди.', 'Turn the mask over and repeat on the back every step that was made on the front.'), bi('Переворот рисуют петлёй со стрелкой, а дуга поперёк поверхности просит изгиб.', 'Turning over is drawn as a looped arrow, while an arc across a surface asks for a curve.')],
      ),
      ['origami.shaping'],
    )),
    q('read-b', 30, 'read', mcq(
      'origami.x.m09-read-b',
      bi('Схема лепки рыси: сначала «раскрыть уши», затем «выгнуть скулы вперёд», затем «закрепить и дать высохнуть». Почему уши раскрывают первыми?', 'A lynx shaping diagram: first “open the ears”, then “curve the cheekbones forward”, then “hold and let dry”. Why are the ears opened first?'),
      options(
        [bi('Лепят от отдельных частей к общей форме, а сушат последней.', 'Shaping goes from the separate parts to the overall form, and drying comes last.'), bi('Раскрытые уши не мешают выгибать скулы, а выгнутые скулы не придётся расплющивать ради ушей. Сушат в самом конце, когда форма готова.', 'Opened ears do not get in the way of curving the cheekbones, and curved cheekbones will not have to be flattened for the ears. Drying comes at the very end, when the form is ready.')],
        [bi('Уши складывают по новым линиям складок.', 'The ears are folded along new fold lines.'), bi('Раскрывание — это лепка: слои разводят, но новых линий складок не делают.', 'Opening is shaping: the layers are spread, but no new fold lines are made.')],
        [bi('Порядок не важен.', 'The order does not matter.'), bi('Порядок важен: если сначала выгнуть скулы, то, раскрывая уши, их придётся снова сплющить.', 'The order matters: curve the cheekbones first, and opening the ears will flatten them again.')],
      ),
      ['origami.shaping'],
    )),
  ],
};
