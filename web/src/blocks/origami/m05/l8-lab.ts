// Practice lesson of module 5 (plan §7, М5 п. 8): models on real paper that
// use the module's moves, each with «Смотреть сборку», self-checks and the
// photo check. Iris and lily are P1's, crab and penguin are P5's, pinwheel,
// pyramid box and star box are P3's (requests.md, P3 item 7).

import { bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import { callout, photo, player, src, text } from './shared';

const LAB: { id: string; model: string; ru: string; en: string }[] = [
  { id: 'iris', model: 'origami.model.iris', ru: 'Ирис складывают из лягушки, а лепестки сужают так, чтобы они вышли одинаковыми: здесь пригодится всё, что вы узнали о точности.', en: 'The iris is folded from the frog base, and the petals are narrowed so that they come out equal: everything you learned about accuracy is useful here.' },
  { id: 'lily', model: 'origami.model.lily', ru: 'У лилии из квадрата четыре лепестка, и все четыре должны выйти одинаковыми, поэтому ошибка первых складок лягушки здесь заметнее всего.', en: 'A lily from a square has four petals, and all four must come out equal, so an error in the first folds of the frog base shows most here.' },
  { id: 'crab', model: 'origami.model.crab', ru: 'Рак проверяет приёмы модуля на модели с множеством клапанов: из одного листа выходят клешни, лапы и хвост.', en: 'The crab tests the module’s moves on a model with many flaps: claws, legs and a tail come out of one sheet.' },
  { id: 'pinwheel', model: 'origami.model.pinwheel', ru: 'Вертушка складывается из мельницы, и её можно сразу проверить на ветру.', en: 'The pinwheel is folded from the windmill base, and you can test it in the wind right away.' },
  { id: 'pyramid-box', model: 'origami.model.pyramid-box', ru: 'Коробка-пирамида складывается из квадрата с шестнадцатью предварительными складками и открывает следующий модуль о коробках: квадрат с готовыми складками становится пирамидкой, которой накрывают маленький подарок.', en: 'The pyramid box is folded from a square with sixteen precreases and opens the next module about boxes: a precreased square becomes a small pyramid that covers a little gift.' },
  { id: 'star-box', model: 'origami.model.star-box', ru: 'Звёздная коробочка начинается с предварительной формы, четырёх расплющиваний и четырёх лепестков, а в конце раскрывается в коробку с четырьмя острыми лучами над краями: здесь сходятся приёмы второго модуля и этого.', en: 'The star box starts from the preliminary base, four squash folds and four petal folds, and at the end opens into a box with four sharp points above its rim: the moves of module 2 and of this module meet here.' },
  { id: 'penguin', model: 'origami.model.penguin', ru: 'Пингвин придуман для курса и складывается простыми складками: после трудных моделей модуля он проверяет, насколько точно вы попадаете углами в центр листа.', en: 'The penguin was designed for the course and is folded with simple folds: after the module’s hard models it tests how exactly you bring corners to the centre of the sheet.' },
];

export const lab: Lesson = {
  id: 'origami.m05.lab',
  block: 'origami',
  title: bi('Практика модуля 5: модели на настоящей бумаге', 'Module 5 practice: models on real paper'),
  summary: bi(
    'Семь моделей на приёмы модуля: ирис, лилия, рак, вертушка, коробка-пирамида, звёздная коробочка и пингвин, каждая со сборкой по шагам, самопроверкой и проверкой по фотографии.',
    'Seven models for the module’s moves: an iris, a lily, a crab, a pinwheel, a pyramid box, a star box and a penguin, each with a step-by-step fold, self-checks and a photo check.',
  ),
  introduces: [],
  uses: ['origami.accuracy', 'origami.reference-point', 'origami.windmill-base', 'origami.rabbit-ear', 'origami.crimp', 'origami.open-sink', 'origami.collapse'],
  tier: 'core',
  minutes: 90,
  sources: src(['kasahara-omnibus-1988', 'gilad-db', 'pphp-lily'], ['kasahara-omnibus-1988', 'gilad-db', 'pphp-lily']),
  sections: [
    text(
      'intro',
      'В этом уроке нет новой теории: вы складываете на настоящей бумаге модели, в которых встречаются приёмы модуля. Порядок любой, но если вы впервые утапливаете или делаете заячье ухо, начните с вертушки и коробки-пирамиды, а рак оставьте напоследок. Для каждой модели возьмите квадрат со стороной 15–20\u00a0см тонкой бумаги для оригами: на офисной бумаге многослойные места получаются толстыми и неточными.\n\nПосле каждого шага сверяйтесь с эталоном. Если модель выглядит иначе, нажмите «Нет, иначе» и посмотрите галерею ошибок этого шага. Готовую модель можно сфотографировать и совместить с контуром эталона.',
      'This lesson has no new theory: you fold on real paper models that use the module’s moves. Any order works, but if you are sinking or folding a rabbit ear for the first time, start with the pinwheel and the pyramid box and leave the crab for last. For each model take a 15–20\u00a0cm square of thin origami paper: with office paper the places with many layers come out thick and inaccurate.\n\nAfter each step compare with the reference. If your model looks different, press «Нет, иначе» and look at the gallery of mistakes for that step. You can photograph the finished model and match it with the reference outline.',
      'hook',
    ),
    ...LAB.flatMap((m): Section[] => [
      text(`about-${m.id}`, m.ru, m.en, 'practice'),
      player(`player-${m.id}`, m.model),
      photo(`photo-${m.id}`, m.model),
    ]),
    callout(
      'done',
      'note',
      'Урок засчитывается, когда вы прошли все шаги хотя бы одной модели с самопроверкой и подтвердили последний шаг. Остальные модели остаются в каталоге, и к ним можно вернуться в любой момент.',
      'The lesson counts as done when you have gone through all the steps of at least one model with self-checks and confirmed the last step. The other models stay in the catalogue, and you can come back to them at any time.',
      undefined,
      'review',
    ),
  ],
};
