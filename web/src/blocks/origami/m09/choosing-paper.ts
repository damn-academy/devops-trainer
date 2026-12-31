// Lesson origami.choosing-paper «Какую бумагу для какой модели» (module 9,
// lesson 2): the papers folders use, what each is good for, and how the
// catalogue's paper filter reads.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, NB, match, mcq, options, quiz, text, titled } from './kit';
import { S9, src } from './sources';

export const CHOOSING_QUIZ: QuizItem[] = [
  match(
    'origami.q.paper-match',
    bi('Сопоставьте модель и бумагу, которая подойдёт ей лучше всего.', 'Match each model with the paper that suits it best.'),
    [
      [bi('Первый журавлик ребёнка', 'A child’s first crane'), bi('ками 15 × 15 см', 'kami, 15 × 15 cm')],
      [bi('Маска с плавными скулами, которую будут лепить', 'A mask with smooth cheekbones that will be modelled'), bi('слоновья кожа, мокрое складывание', 'elephant hide, wet folded')],
      [bi('Насекомое с тонкими лапками из сотни шагов', 'An insect with thin legs, a hundred steps long'), bi('фольга с тишью', 'tissue foil')],
      [bi('Пробная сборка новой модели, которую придумываете сами', 'A test fold of a new model you are designing'), bi('крафт или офисная бумага', 'kraft or office paper')],
    ],
    ['origami.tissue-foil', 'origami.paper-weight-gsm'],
  ),
  mcq(
    'origami.q.paper-foil-why',
    bi('Почему фольгу с тишью берут для моделей с тонкими длинными лапками?', 'Why is tissue foil used for models with long thin legs?'),
    options(
      [bi('Фольга держит любой изгиб, а тонкий лист выдерживает много слоёв.', 'The foil holds any bend, and the thin sheet takes many layers.'), bi('Лапки складывают из многих слоёв, и толстый лист в них не сойдётся. Фольга же держит лапку в той позе, которую вы ей придали.', 'Legs are folded from many layers, and a thick sheet will not close in them. The foil keeps the leg in the pose you gave it.')],
      [bi('Её легко увлажнять.', 'It is easy to dampen.'), bi('Фольга не впитывает воду, и мокрое складывание к ней не применяют.', 'Foil does not absorb water, and wet folding is not used with it.')],
      [bi('Она самая дешёвая.', 'It is the cheapest.'), bi('Наоборот, фольга с тишью дороже большинства бумаг. Самая дешёвая и доступная бумага — ками.', 'On the contrary, tissue foil costs more than most papers. The cheapest and most available paper is kami.')],
    ),
    ['origami.tissue-foil'],
  ),
];

export const choosingPaperLesson: Lesson = {
  id: 'origami.choosing-paper',
  block: BLOCK,
  title: bi('Какую бумагу для какой модели', 'Which paper for which model'),
  summary: bi(
    'Ками, тант, фольга, фольга с тишью, слоновья кожа, васи и крафт: что каждая бумага умеет и для каких моделей её берут.',
    'Kami, tant, foil, tissue foil, elephant hide, washi and kraft: what each paper does well and which models it is used for.'),
  introduces: ['origami.tissue-foil'],
  uses: ['origami.paper-weight-gsm', 'origami.paper-grain', 'origami.sizing'],
  tier: 'core',
  minutes: 20,
  sections: [
    text('hook',
      `Единственное, чего оригами требует от бумаги, — держать складку. Этому требованию отвечает почти любой лист, но сложная модель из неподходящей бумаги не получится даже у мастера: лапки не сойдутся, тонкий лист порвётся, толстый не ляжет. Выбор бумаги — это первое решение, которое принимают, глядя на модель, и в этом уроке мы разберём бумаги, с которыми вы встретитесь в каталоге курса и в магазине.`,
      `The only thing origami asks of paper is to hold a crease. Almost any sheet meets that demand, yet a complex model from the wrong paper will not come out even for a master: the legs will not close, a thin sheet will tear, a thick one will not lie down. Choosing the paper is the first decision you make when you look at a model, and in this lesson we go through the papers you will meet in the course catalogue and in a shop.`,
      'hook'),
    titled('kami', bi('Ками и тант', 'Kami and tant'),
      `**Ками** — самая дешёвая и доступная бумага для оригами, её придумали для школ. Она весит около 60${NB}г/м², окрашена с одной стороны и продаётся квадратами от 7,5 до 25${NB}см. Ками хорошо держит складки и легко прощает ошибки, поэтому с неё начинают, и почти все простые модели курса рассчитаны на неё.

**Тант** окрашен с обеих сторон и чуть плотнее, 70–80${NB}г/м². Он годится и для простых, и для сложных моделей, хорошо переносит мокрое складывание, но рвётся легче, чем кажется, так что его складывают аккуратно.`,
      `**Kami** is the cheapest and most available origami paper; it was made for schools. It weighs about 60${NB}gsm, is coloured on one side and is sold in squares from 7.5 to 25${NB}cm. Kami holds creases well and forgives mistakes, so beginners start with it, and almost all the simple models of the course are meant for it.

**Tant** is coloured on both sides and slightly heavier, 70–80${NB}gsm. It suits both simple and complex models and handles wet folding well, but it tears more easily than it seems, so it is folded with care.`),
    titled('foil', bi('Фольга и фольга с тишью', 'Foil and tissue foil'),
      `**Фольга** — тонкий слой металла, наклеенный на очень тонкую бумагу. Она держит складки даже слишком хорошо: любой лишний сгиб остаётся на ней навсегда. Зато фольга не боится многих слоёв и подходит для моделей любой сложности, кроме тех, что складывают мокрыми.

**Фольга с тишью** — бутерброд из фольги и папиросной бумаги. Фольга делает лист жёстким и послушным, а тишью придаёт ему приятный вид. Её берут для самых сложных моделей с тонкими лапками, усами и рогами, а ещё для форм, которые нужно выгнуть в объём: изогнутая лапка остаётся в той позе, которую ей придали. Такую бумагу продают готовой, а многие мастера делают её сами, склеивая кухонную фольгу с тишью.`,
      `**Foil** is a thin layer of metal glued to a very thin paper. It holds creases almost too well: every stray fold stays on it for good. On the other hand, foil does not mind many layers and suits models of any complexity, except the wet folded ones.

**Tissue foil** is a sandwich of foil and tissue paper. The foil makes the sheet stiff and obedient, and the tissue makes it look good. It is used for the most complex models with thin legs, antennae and horns, and for forms that need to be curved into volume: a bent leg stays in the pose it was given. This paper is sold ready-made, and many folders make their own by gluing kitchen foil to tissue.`),
    titled('thick', bi('Слоновья кожа и васи', 'Elephant hide and washi'),
      `**Слоновья кожа** — плотная бумага с пропитанной поверхностью, похожей на пергамент. Её делает немецкая фабрика Zanders, и выпускают её плотностью 110 и 190${NB}г/м². Она прочная, почти не рвётся, а увлажнённая становится податливой, поэтому её любят для мокрого складывания, масок и округлых животных. Для моделей с множеством слоёв она слишком толстая, и детям складывать её трудно.

**Васи** — японская бумага ручной работы из длинных волокон. Она прочна даже в тонком листе, мягкая на ощупь, но острую складку держит хуже ками. Из васи складывают модели, где важна фактура бумаги, а не точность мелких деталей.`,
      `**Elephant hide** is a heavy paper with an impregnated, parchment-like surface. It is made by the German Zanders mill and comes at 110 and 190${NB}gsm. It is strong, hardly tears, and becomes pliable when damp, which is why folders like it for wet folding, masks and rounded animals. For models with many layers it is too thick, and children find it hard to fold.

**Washi** is Japanese handmade paper of long fibres. It is strong even in a thin sheet and soft to the touch, but it holds a sharp crease worse than kami. Washi is used for models where the texture of the paper matters more than the precision of small details.`),
    titled('kraft', bi('Крафт и бумага для проб', 'Kraft and paper for trials'),
      `**Крафт** — прочная коричневая обёрточная бумага. Она дешёвая и годится для пробных сборок, когда вы разбираете новую модель или придумываете свою. Перевернуть на ней складку с долины на гору трудно, а со временем она желтеет, поэтому для готовых моделей её берут редко. Для проб подходит и офисная бумага: квадрат из неё получают, положив короткий край на длинный и оторвав лишнюю полосу.`,
      `**Kraft** is strong brown wrapping paper. It is cheap and suits test folds, when you work through a new model or design your own. Reversing a crease on it from valley to mountain is hard, and it yellows with time, so it is rarely used for finished models. Office paper works for trials too: you get a square from it by laying the short edge on the long one and tearing off the extra strip.`),
    titled('catalogue', bi('Как это читать в каталоге', 'How to read this in the catalogue'),
      `У каждой модели каталога указана бумага, на которую она рассчитана, и размер квадрата. Поставьте в фильтре «Бумага» значение «слоновья кожа», и каталог покажет модели, которые складывают мокрыми. Если нужной бумаги нет, выбирайте ближайшую по плотности: вместо танта подойдёт ками, вместо слоновьей кожи — плотный тант, а вместо фольги с тишью для простой модели — обычная фольга.

Размер решает не меньше бумаги. Чем больше в модели мелких деталей, тем крупнее лист: голову из треугольника складывают из квадрата 15${NB}см, а маску для мокрого складывания — из 25–35${NB}см.`,
      `Every model in the catalogue names the paper it is meant for and the size of the square. Set the “Paper” filter to “elephant hide”, and the catalogue shows the models that are wet folded. If you do not have the right paper, choose the nearest by weight: kami instead of tant, heavy tant instead of elephant hide, and plain foil instead of tissue foil for a simple model.

Size matters as much as the paper. The more small details a model has, the larger the sheet: a head from a triangle is folded from a 15${NB}cm square, and a mask for wet folding from 25–35${NB}cm.`),
    quiz('quiz', 'origami.q.paper-match', 'origami.q.paper-foil-why'),
  ],
  sources: src([S9.origamiPaper, S9.paperGuide, S9.elephantHide]),
};
