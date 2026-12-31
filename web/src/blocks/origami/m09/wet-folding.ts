// Lesson origami.wet-folding «Мокрое складывание» (module 9, lesson 3):
// Yoshizawa's technique, why damp sized paper keeps a curve, how to dampen
// a sheet, and what too little and too much water do. The living model is
// the microscope of lesson 1 with the water knob shown.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, NB, callout, explainer, howto, mcq, options, player, quiz, text, titled } from './kit';
import { S9, src } from './sources';

export const WET_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.wet-spring',
    bi('Вы увлажнили лист, сложили маску и придали щекам изгиб, но через минуту щёки распрямились, а складки разошлись. Что пошло не так?', 'You dampened a sheet, folded a mask and curved its cheeks, but a minute later the cheeks straightened and the folds opened. What went wrong?'),
    options(
      [bi('Воды было мало: лист высох раньше, чем вы закончили.', 'There was too little water: the sheet dried before you finished.'), bi('Пока лист влажный, проклейка мягкая и волокна гнутся. Если он высыхает раньше, чем вы закончили лепить, бумага возвращается к прежней форме.', 'While the sheet is damp, the sizing is soft and the fibres bend. If it dries before you have finished modelling, the paper springs back to its old shape.')],
      [bi('Воды было слишком много.', 'There was too much water.'), bi('Лишняя вода не распрямляет бумагу, а размачивает её: края лохматятся, а лист расходится на сгибах.', 'Too much water does not straighten the paper, it soaks it: the edges fray and the sheet splits at the folds.')],
      [bi('Маску складывали поперёк волокон.', 'The mask was folded across the grain.'), bi('Поперёк волокон складка выходит рыхлой, но изгиб влажного листа держится в любом направлении, если лист высох в нужной форме.', 'Across the grain a fold comes out ragged, but the curve of a damp sheet holds in any direction if the sheet dries in the right shape.')],
    ),
    ['origami.wet-folding', 'origami.sizing'],
  ),
  mcq(
    'origami.q.wet-paper',
    bi('Какую бумагу вы возьмёте для маски, которую будете складывать мокрой?', 'Which paper will you take for a mask you will fold wet?'),
    options(
      [bi('Плотную проклеенную бумагу, например слоновью кожу 110 г/м².', 'A heavy sized paper, such as 110 gsm elephant hide.'), bi('Плотная бумага не рвётся, когда её увлажняют, а проклейка, высохнув, держит форму.', 'A heavy paper does not tear when dampened, and the sizing holds the shape once dry.')],
      [bi('Фольгу с тишью.', 'Tissue foil.'), bi('Фольга не впитывает воду. Изгибы она держит и без воды, но маска из неё будет блестеть металлом.', 'Foil does not absorb water. It holds curves without water, but a mask from it will have a metallic shine.')],
      [bi('Тонкую ками 60 г/м².', 'Thin 60 gsm kami.'), bi('Тонкий непроклеенный лист размокает и рвётся на сгибах. Для мокрого складывания берут бумагу толще обычной.', 'A thin unsized sheet soaks through and tears at the folds. Wet folding takes paper thicker than usual.')],
    ),
    ['origami.wet-folding', 'origami.paper-weight-gsm'],
  ),
];

export const wetFoldingLesson: Lesson = {
  id: 'origami.wet-folding',
  block: BLOCK,
  title: bi('Мокрое складывание', 'Wet folding'),
  summary: bi(
    'Приём Акиры Ёсидзавы: почему влажная проклеенная бумага держит плавный изгиб, как её увлажнять и что бывает, когда воды мало или слишком много.',
    'Akira Yoshizawa’s technique: why damp sized paper holds a smooth curve, how to dampen it, and what happens with too little or too much water.'),
  introduces: ['origami.wet-folding'],
  uses: ['origami.sizing', 'origami.paper-grain', 'origami.paper-weight-gsm'],
  tier: 'core',
  minutes: 35,
  sections: [
    text('hook',
      `Обычное оригами геометрично: прямые складки, острые углы, плоские грани. Но морда зверя, щека или крыло птицы состоят из плавных изгибов, и прямыми складками их не передать. Японский мастер Акира Ёсидзава, тот самый, чьи значки вы читаете на каждой схеме, придумал, как заставить бумагу держать кривую: её нужно слегка увлажнить. Этот приём называют **мокрым складыванием**, и в этом уроке вы узнаете, почему он работает и как не испортить им лист.`,
      `Ordinary origami is geometric: straight folds, sharp corners, flat faces. But an animal’s muzzle, a cheek or a bird’s wing are made of smooth curves, and straight folds cannot render them. The Japanese master Akira Yoshizawa, whose symbols you read in every diagram, found how to make paper hold a curve: you dampen it slightly. The technique is called **wet folding**, and in this lesson you will learn why it works and how not to ruin a sheet with it.`,
      'hook'),
    titled('why', bi('Почему влажная бумага держит изгиб', 'Why damp paper holds a curve'),
      `Вспомните, из чего состоит лист: волокна целлюлозы, скреплённые водородными связями, и проклейка, которая делает бумагу жёсткой. Вода ослабляет связи между волокнами и размягчает проклейку. Влажный лист становится податливым: волокна на изгибе не ломаются, а гнутся, и бумага принимает форму без складок и морщин.

Когда лист сохнет, вода уходит, связи между волокнами возникают заново, уже в изогнутом положении, а проклейка схватывается. Бумага становится жёстче и крепче, чем была, и держит форму, которую вы ей придали. Поэтому мокрое складывание любят для животных, лиц и масок: французский мастер Эрик Жуазель складывал так целые фигуры людей и сказочных существ.`,
      `Recall what the sheet is made of: cellulose fibres held together by hydrogen bonds, and sizing that makes the paper stiff. Water loosens the bonds between the fibres and softens the sizing. A damp sheet becomes pliable: the fibres at a curve bend instead of breaking, and the paper takes the shape without creases or wrinkles.

As the sheet dries, the water leaves, the bonds between the fibres form again, now in the curved position, and the sizing sets. The paper becomes stiffer and stronger than before and holds the shape you gave it. This is why wet folding is loved for animals, faces and masks: the French master Éric Joisel folded whole figures of people and fairy-tale creatures this way.`),
    howto('microscope-how',
      'Это та же схема волокон, что в первом уроке, но теперь у неё есть переключатель «Влажность листа». Поставьте линию поперёк волокон и слоновью кожу, затем пройдите шаги трижды: сухой лист, влажный и промокший. Сравните, сколько волокон сломалось и что происходит на последнем шаге.',
      'This is the same fibre diagram as in the first lesson, but now it has a “Moisture of the sheet” switch. Set the line across the grain and elephant hide, then go through the steps three times: a dry sheet, a damp one and a soaked one. Compare how many fibres broke and what happens at the last step.'),
    explainer('microscope', 'origami.paper-microscope', bi(
      'Сухой лист ломает волокна, влажный гнёт их и после высыхания держит изгиб, промокший расходится на сгибе.',
      'A dry sheet breaks fibres, a damp one bends them and keeps the curve once dry, a soaked one parts at the fold.'), { wet: true, water: 'damp', dir: 'across', paper: 'elephant' }),
    titled('paper', bi('Какая бумага нужна', 'Which paper you need'),
      `Мокрым складывают плотную проклеенную бумагу, толще обычной: тонкий лист размокает и рвётся. Лучше всех подходит слоновья кожа 110${NB}г/м²: увлажнённая, она становится мягкой и не рвётся. Хорошо переносит воду и тант. Ками для мокрого складывания слишком тонкая, а фольга не впитывает воду вовсе.

Модели курса, рассчитанные на мокрое складывание, отмечены в каталоге приёмом «мокрое складывание», и у их бумаги указана слоновья кожа или крафт.`,
      `Wet folding takes heavy sized paper, thicker than usual: a thin sheet soaks through and tears. Elephant hide at 110${NB}gsm suits it best: when damp it turns soft and does not tear. Tant handles water well too. Kami is too thin for wet folding, and foil does not absorb water at all.

The course models meant for wet folding carry the “wet folding” technique in the catalogue, and their paper names elephant hide or kraft.`),
    titled('how', bi('Как увлажнять лист', 'How to dampen the sheet'),
      `Лист не мочат, а увлажняют. Чаще всего его протирают влажной тканью или губкой с обеих сторон, пока бумага не станет прохладной и мягкой на ощупь, но не блестящей от воды. Затем складывают сначала прямые складки, пока лист ещё ровный, а изгибы и лепку оставляют на конец. Если лист начал подсыхать, его снова слегка увлажняют в том месте, где вы работаете.

Готовую модель оставляют сохнуть в нужной форме, иногда закрепив части скрепками или малярной лентой, и не трогают, пока бумага не высохнет полностью.`,
      `The sheet is dampened, not wetted. Most often it is wiped with a damp cloth or sponge on both sides until the paper feels cool and soft but does not shine with water. Then the straight folds go first, while the sheet is still flat, and the curves and modelling are left for the end. If the sheet starts to dry, dampen it lightly again where you are working.

The finished model is left to dry in the right shape, sometimes with parts held by clips or masking tape, and nobody touches it until the paper is completely dry.`),
    callout('mistakes', 'warn', bi('Две ошибки, которые портят лист', 'Two mistakes that ruin a sheet'), bi(
      'Слишком мало воды — и лист высыхает раньше, чем вы закончили: бумага возвращается к прежней форме, и изгибы пропадают. Слишком много воды — и края начинают лохматиться, а лист расходится там, где складка сильнее всего тянет волокна. Если бумага блестит и липнет к пальцам, промокните её сухой тканью и подождите минуту.',
      'Too little water, and the sheet dries before you have finished: the paper springs back to its old shape, and the curves are gone. Too much water, and the edges start to fray and the sheet splits where the fold pulls hardest on the fibres. If the paper shines and sticks to your fingers, blot it with a dry cloth and wait a minute.')),
    text('practice-intro',
      `Попробуйте приём на мордочке лисы. Её складывают из квадрата слоновьей кожи 25–35${NB}см: сначала все складки по схеме, пока лист влажный, а в конце щёки слегка выгибают вперёд, чтобы мордочка стала объёмной. Первую мордочку лучше сложить из сухого листа, чтобы запомнить шаги, а вторую — уже мокрой.`,
      `Try the technique on the fox face. It is folded from a 25–35${NB}cm square of elephant hide: first all the folds of the diagram while the sheet is damp, and at the end the cheeks are curved slightly forward so that the face gains volume. Fold the first face from a dry sheet to learn the steps, and the second one wet.`,
      'practice'),
    ...player('fox-face', 'origami.model.fox-face'),
    quiz('quiz', 'origami.q.wet-spring', 'origami.q.wet-paper'),
  ],
  sources: src([S9.wetFolding, S9.yoshizawa, S9.paper, S9.sizing, S9.paperGuide], [S9.wetFolding, S9.ruYoshizawa, S9.paper, S9.sizing, S9.paperGuide]),
};
