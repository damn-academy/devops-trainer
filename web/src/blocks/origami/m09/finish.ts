// Lesson origami.finish «Отделка, хранение, фотография модели» (module 9,
// lesson 5): what keeps a finished model in shape and colour, and how to
// photograph it so that the form reads.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, mcq, options, photo, quiz, text, titled } from './kit';
import { S9, src } from './sources';

export const FINISH_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.finish-photo',
    bi('Белая сова на белом листе на фотографии превратилась в плоское пятно. Что поможет больше всего?', 'On the photo a white owl on a white sheet turned into a flat blot. What helps most?'),
    options(
      [bi('Тёмный фон и свет сбоку, из окна.', 'A dark background and light from the side, from a window.'), bi('Тёмный фон отделяет модель, а боковой свет даёт тени на складках, и по теням глаз читает объём.', 'A dark background separates the model, and side light casts shadows on the folds, and the eye reads volume from the shadows.')],
      [bi('Вспышка прямо в лоб.', 'A flash straight on.'), bi('Свет спереди убирает тени, и модель становится ещё более плоской.', 'Light from the front removes the shadows, and the model looks even flatter.')],
      [bi('Снимать сверху, строго вниз, чтобы модель целиком попала в кадр.', 'Shoot from above, straight down, so that the whole model fits in the frame.'), bi('Сверху видно только плоскую проекцию. Объёмную модель снимают в три четверти, примерно с высоты её середины.', 'From above you see only a flat projection. A 3D model is shot in three-quarter view, from about the height of its middle.')],
    ),
    ['origami.shaping'],
  ),
];

export const finishLesson: Lesson = {
  id: 'origami.finish',
  block: BLOCK,
  title: bi('Отделка, хранение, фотография модели', 'Finishing, keeping and photographing a model'),
  summary: bi(
    'Как сохранить форму и цвет готовой модели и как снять её так, чтобы на фотографии был виден объём.',
    'How to keep the shape and colour of a finished model, and how to photograph it so that the volume shows.'),
  introduces: [],
  uses: ['origami.shaping', 'origami.wet-folding', 'origami.sizing'],
  tier: 'core',
  minutes: 20,
  sections: [
    text('hook',
      `Модель сложена и вылеплена, но работа над ней не закончена. Через месяц на полке она может выцвести, покрыться пылью или осесть, а на фотографии, которую вы отправите друзьям, превратиться в плоское цветное пятно. Этот урок о том, что происходит с моделью после последнего шага схемы.`,
      `The model is folded and shaped, but the work on it is not over. A month on a shelf can fade it, cover it with dust or make it sag, and the photo you send to friends can turn it into a flat coloured blot. This lesson is about what happens to a model after the last step of the diagram.`,
      'hook'),
    titled('finish', bi('Отделка', 'Finishing'),
      `Модель, сложенную мокрой, сначала оставляют полностью высохнуть в нужной форме. Части, которые расходятся, придерживают скрепками или малярной лентой, а внутрь полых форм иногда вкладывают комочек бумаги, чтобы они не осели. Мастера, которые складывают мокрыми, после высыхания иногда покрывают модель раствором метилцеллюлозы: это та же проклейка, и она делает форму жёстче.

Сухие модели из ками держатся на самих складках. Если какая-то часть раскрывается, её прижимают каплей клея изнутри, где клей не виден.`,
      `A wet folded model is first left to dry completely in the right shape. Parts that spread apart are held with clips or masking tape, and hollow forms are sometimes given a ball of paper inside so that they do not sag. Folders who work wet sometimes coat the dry model with a methylcellulose solution: it is the same kind of sizing, and it makes the form stiffer.

Dry models from kami hold on their folds. If some part opens, it is pressed with a drop of glue inside, where the glue does not show.`),
    titled('keep', bi('Хранение', 'Keeping'),
      `Бумаге вредят солнце, влага и пыль. На прямом солнце краска выцветает, во влажной комнате модель оседает, ведь мокрое складывание держится на том, что бумага сухая. Пыль с бумаги почти не стереть, поэтому модели, которые хотят сохранить, держат под стеклянным колпаком или в коробке.

Сама бумага тоже стареет. Канифольная проклейка, которой пользовались с середины XIX века, требует кислой среды и ускоряет разрушение даже лучших бумаг. Для моделей, которые должны прожить годы, берут бескислотную бумагу: на упаковке её называют acid-free.`,
      `Paper is harmed by sunlight, damp and dust. In direct sun the colour fades, and in a damp room a model loses its shape, since wet folding holds only while the paper stays dry. Dust can hardly be wiped off paper, so models meant to last are kept under a glass dome or in a box.

The paper itself ages too. Rosin sizing, in use since the middle of the 19th century, needs acidic conditions and speeds up the decay of even the finest papers. For models that should live for years, folders use acid-free paper, labelled so on the pack.`),
    titled('photo', bi('Как снять модель', 'How to photograph a model'),
      `Объём на фотографии читается по теням, поэтому свет ставят сбоку: лучше всего подходит рассеянный свет из окна. Вспышка спереди убирает тени, и модель становится плоской. Фон берут однотонный и контрастный: светлую модель снимают на тёмном, тёмную на светлом. Плоскую модель снимают сверху, а объёмную — в три четверти, примерно с высоты её середины, так, чтобы было видно и лицо, и бок.

Камера телефона справится, если подойти ближе и не пользоваться цифровым увеличением. Ниже — проверка курса: наведите камеру на свою модель, и поверх кадра ляжет контур эталона, по которому видно, где форма разошлась со схемой.`,
      `Volume on a photo is read from shadows, so the light goes to the side: soft light from a window works best. A flash from the front removes the shadows, and the model turns flat. The background is plain and contrasting: a light model is shot on dark, a dark one on light. A flat model is shot from above, and a 3D one in three-quarter view, from about the height of its middle, so that both the face and the side show.

A phone camera will do if you come closer and do not use digital zoom. Below is the course check: point the camera at your model, and the outline of the reference lies over the frame and shows where your shape has drifted from the diagram.`),
    photo('photo-lynx', 'origami.model.lynx'),
    quiz('quiz', 'origami.q.finish-photo'),
  ],
  sources: src([S9.sizing, S9.wetFolding]),
};
