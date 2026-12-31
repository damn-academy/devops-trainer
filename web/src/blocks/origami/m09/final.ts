// Lesson origami.m09.final «Итоги модуля 9» (module 9, lesson 7): what the
// module covered, the module quiz and what comes next in the course.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem, Section } from '../../../core/types';
import { BLOCK, NB, mcq, options, quiz, text } from './kit';
import { S9, src } from './sources';

export const M09_FINAL_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m09-choose',
    bi('Подруга хочет сложить из квадрата 30 см маску с плавными щеками и подарить её на день рождения. Что вы ей посоветуете?', 'A friend wants to fold a mask with smooth cheeks from a 30 cm square and give it as a birthday present. What do you advise?'),
    options(
      [bi('Слоновью кожу 110 г/м², увлажнить и лепить щёки в конце.', '110 gsm elephant hide, dampened, with the cheeks shaped at the end.'), bi('Плотная проклеенная бумага выдерживает воду, а высохнув, держит изгиб щёк. Лепят в конце, когда все складки уже сделаны.', 'A heavy sized paper takes water and, once dry, holds the curve of the cheeks. Shaping comes at the end, when all the folds are made.')],
      [bi('Ками 60 г/м², сухую.', 'Dry 60 gsm kami.'), bi('Сухая ками не держит плавный изгиб, а мокрой размокает. Маска выйдет плоской.', 'Dry kami does not hold a smooth curve, and wet it soaks through. The mask will come out flat.')],
      [bi('Фольгу, увлажнённую с обеих сторон.', 'Foil, dampened on both sides.'), bi('Фольга не впитывает воду, так что увлажнять её бесполезно.', 'Foil does not absorb water, so dampening it is pointless.')],
    ),
    ['origami.wet-folding', 'origami.paper-weight-gsm'],
  ),
  mcq(
    'origami.q.m09-crack',
    bi('На сгибе тёмно-синей модели из плотной бумаги проступила белая полоса. Как избежать этого в следующий раз?', 'A white streak showed along a fold of a dark blue model made of heavy paper. How do you avoid it next time?'),
    options(
      [bi('Положить длинные складки вдоль волокон или увлажнить лист.', 'Lay the long folds along the grain, or dampen the sheet.'), bi('Белая полоса — это сломанные волокна. Вдоль волокон складка пересекает их мало, а во влажном листе они гнутся, а не ломаются.', 'The white streak is broken fibres. Along the grain a fold crosses few of them, and in a damp sheet they bend instead of breaking.')],
      [bi('Проглаживать складку сильнее.', 'Crease the fold harder.'), bi('Сильнее проглаженная складка ломает ещё больше волокон, и полоса станет ярче.', 'A harder crease breaks even more fibres, and the streak gets brighter.')],
      [bi('Складывать горой вместо долины.', 'Fold a mountain instead of a valley.'), bi('Гора — та же складка с другой стороны листа. Трещина окажется на другой стороне модели.', 'A mountain is the same fold from the other side of the sheet. The crack just ends up on the other side of the model.')],
    ),
    ['origami.paper-grain', 'origami.wet-folding'],
  ),
];

export const M09_FINAL_SECTIONS: Section[] = [
  text('summary',
    `Модуль начался с того, что бумага — это сетка волокон целлюлозы, и большая часть волокон машинной бумаги лежит в одном направлении. Складка вдоль волокон пересекает их немного и выходит ровной, а поперёк волокон на толстой бумаге появляется трещина. Плотность в граммах на квадратный метр говорит, насколько лист толстый, а проклейка делает его жёстким и меньше впитывающим воду.

Из этого вырос выбор бумаги: ками 60${NB}г/м² для первых моделей, фольга с тишью для сложных, слоновья кожа для мокрого складывания. Мокрое складывание, приём Акиры Ёсидзавы, держится на том, что влажная проклеенная бумага гнётся без складок, а высохнув, сохраняет форму. Лепка доводит плоскую модель до объёма, а правильный свет и фон показывают этот объём на фотографии.`,
    `The module started from paper being a mat of cellulose fibres, with most fibres of machine-made paper lying one way. A fold along the grain crosses few of them and comes out clean, while across the grain thick paper cracks. The weight in grams per square metre tells how thick the sheet is, and sizing makes it stiff and less absorbent.

The choice of paper grew out of this: 60${NB}gsm kami for first models, tissue foil for complex ones, elephant hide for wet folding. Wet folding, Akira Yoshizawa’s technique, rests on damp sized paper bending without creases and keeping its shape once dry. Shaping takes a flat model to volume, and the right light and background show that volume on a photo.`),
  text('quiz-intro',
    `Вопросы ниже помогают вспомнить три вещи: как выбрать бумагу для модели, как по описанию понять, что пошло не так, и как читать схему лепки.`,
    `The questions below help you recall three things: how to choose the paper for a model, how to tell from a description what went wrong, and how to read a shaping diagram.`,
    'exit'),
  quiz('quiz', 'origami.q.m09-choose', 'origami.q.m09-crack', 'origami.q.wet-spring', 'origami.q.shaping-crease', 'origami.q.paper-match'),
  text('next',
    `Модуль лучше всего закрепить, если сложить одну и ту же модель из двух разных бумаг, например из ками и из фольги с тишью, и сравнить, где складки получились чище и какая модель лучше держит форму. В десятом модуле вы научитесь размечать на листе сетку, складывать на ней повороты и собирать из них мозаику, а затем сложите узоры из повторяющихся складок, которые покрывают весь лист.`,
    `The best way to settle the module is to fold one model from two different papers, for example from kami and from tissue foil, and compare where the creases came out cleaner and which model holds its shape better. In the tenth module you will learn to lay out a grid on the sheet, fold twists on it and join them into a mosaic, and then fold patterns of repeating creases that cover the whole sheet.`,
    'exit'),
];

export const m09Final: Lesson = {
  id: 'origami.m09.final',
  block: BLOCK,
  title: bi('Итоги модуля 9', 'Module 9 summary'),
  summary: bi('Что дал модуль о бумаге, воде и форме, итоговые вопросы и рассказ о том, чем займётся следующий модуль.', 'What the module on paper, water and form covered, the closing questions and what the next module is about.'),
  introduces: [],
  uses: ['origami.paper-grain', 'origami.paper-weight-gsm', 'origami.sizing', 'origami.tissue-foil', 'origami.wet-folding', 'origami.shaping'],
  tier: 'core',
  minutes: 15,
  sections: M09_FINAL_SECTIONS,
  sources: src([S9.paper, S9.wetFolding, S9.yoshizawa, S9.sizing], [S9.paper, S9.wetFolding, S9.ruYoshizawa, S9.sizing]),
};
