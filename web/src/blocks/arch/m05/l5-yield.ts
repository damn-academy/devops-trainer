// Lesson 5.5 «Выход годных и цена кристалла» (arch.yield-and-cost): the
// answer to the startup of lesson 1. Dies per 300 mm wafer counted die by
// die, the Poisson yield model Y = e^(−A·D0) (Leachman; MIT 2.830J), the cost
// of a good die as the wafer cost over the good dies (Patterson and
// Hennessy), the model «Пластина» with its budget task, and the reticle
// limit of 26 × 33 mm.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { calc, mcq, options, quiz, text } from '../m02/kit';
import { R } from './refs';
import { CHIPS } from '../data/chips';

const BLACKWELL = CHIPS.find((c) => c.id === 'nvidia-blackwell')!.source;
const blackwell = { title: BLACKWELL.title, url: BLACKWELL.url };

export const YIELD_CALC = calc('arch.m05.q5-yield',
  bi('Кристалл площадью 150 мм² делают на фабрике с плотностью дефектов 0,2 на квадратный сантиметр. Какую долю годных кристаллов даёт модель Пуассона? Ответ дайте в процентах.', 'A die of 150 mm² is made in a fab with a defect density of 0.2 per square centimetre. What share of good dies does the Poisson model give? Give the answer in percent.'),
  100 * Math.exp(-1.5 * 0.2),
  {
    rel: 0.05,
    hints: [bi('Переведите площадь в квадратные сантиметры: в одном квадратном сантиметре 100 мм². Затем посчитайте e^(−A·D0).', 'Convert the area to square centimetres: one square centimetre holds 100 mm². Then work out e^(−A·D0).')],
    mistakes: [
      { answer: 100 * Math.exp(-150 * 0.2), why: bi('Площадь нужно подставить в квадратных сантиметрах, 1,5 см², потому что плотность дефектов дана на квадратный сантиметр.', 'The area must go in as square centimetres, 1.5 cm², because the defect density is given per square centimetre.') },
      { answer: 100 * (1 - 1.5 * 0.2), why: bi('1 − A·D0 — это только первое приближение экспоненты, и оно занижает выход годных. Модель Пуассона даёт e^(−0,3).', '1 − A·D0 is only the first approximation of the exponential, and it understates the yield. The Poisson model gives e^(−0.3).') },
    ],
    explain: bi('A = 1,5 см², A·D0 = 0,3, и Y = e^(−0,3) ≈ 0,741, то есть около 74 %.', 'A = 1.5 cm², A·D0 = 0.3, and Y = e^(−0.3) ≈ 0.741, that is, about 74%.'),
    concepts: ['arch.yield'],
  });

export const L5_QUIZ: QuizItem[] = [
  YIELD_CALC,
  mcq('arch.m05.q5-reticle', bi('Команда хочет кристалл площадью 1000 мм², чтобы уместить на нём всё сразу. Какое препятствие встанет раньше, чем цена?', 'A team wants a die of 1000 mm² to fit everything on it at once. What obstacle comes up before the cost does?'),
    options(
      [bi('Литограф не напечатает его за одну экспозицию', 'The scanner cannot print it in one exposure'), bi('Да. Поле одной экспозиции 26 × 33 мм, то есть 858 мм², и кристалл крупнее пришлось бы собирать из нескольких экспозиций со стыками. Это предел фотошаблона, а у литографов High-NA поле вдвое меньше.', 'Yes. One exposure field is 26 × 33 mm, that is, 858 mm², and a larger die would have to be built from several exposures with seams. This is the reticle limit, and High-NA scanners have half that field.')],
      [bi('Такой кристалл не поместится на пластину 300 мм', 'Such a die will not fit on a 300 mm wafer'), bi('На пластину диаметром 300 мм поместится несколько десятков таких кристаллов. Препятствие в другом: литограф печатает за раз поле не больше 858 мм².', 'A wafer 300 mm across holds several dozen such dies. The obstacle is elsewhere: a scanner prints a field of at most 858 mm² at a time.')],
      [bi('Дефекты испортят все такие кристаллы до единого', 'Defects will spoil every single such die'), bi('При плотности дефектов 0,1 на квадратный сантиметр годных останется около 37 %: дорого, но не ноль. Раньше встанет размер поля литографа.', 'At a defect density of 0.1 per square centimetre about 37% stay good: expensive, but not zero. The size of the scanner field comes up first.')],
    ), { concepts: ['arch.reticle-limit'], slot: 1 }),
];

export const L5: Lesson = {
  id: 'arch.yield-and-cost',
  block: 'arch',
  title: bi('Выход годных и цена кристалла', 'Yield and the cost of a die'),
  summary: bi(
    'Продуктовая команда из первого урока спрашивала, почему кристалл вдвое большей площади стоит в два с половиной раза дороже. Урок отвечает на этот вопрос на живой модели пластины: крупных кристаллов помещается меньше, у края пропадает место, а случайные дефекты губят крупный кристалл чаще, чем мелкий. Вы посчитаете выход годных по модели Пуассона, цену годного кристалла и узнаете, почему кристалл нельзя сделать больше поля литографа.',
    'The product team of the first lesson asked why a die of twice the area costs two and a half times more. The lesson answers the question on a living model of a wafer: fewer large dies fit, room is lost at the edge, and random defects kill a large die more often than a small one. You will work out the yield with the Poisson model and the cost of a good die, and learn why a die cannot be larger than the scanner field.'),
  introduces: ['arch.yield', 'arch.die-cost', 'arch.reticle-limit'],
  uses: ['arch.wafer', 'arch.cleanroom', 'arch.euv', 'arch.high-na', 'arch.photomask'],
  tier: 'core',
  minutes: 30,
  sources: { ru: [R.leachman, R.mitYield, R.phCost, R.asmlSteps, R.spectrumHighNa, R.asmlHighNa, blackwell], en: [R.leachman, R.mitYield, R.phCost, R.asmlSteps, R.spectrumHighNa, R.asmlHighNa, blackwell] },
  sections: [
    text('hook',
      'Вернёмся к продуктовой команде из первого урока. Фабрика назвала ей цену обработки одной пластины диаметром 300 мм, в нашем примере 20 000 условных единиц; это вымышленное число, но реальные цены устроены так же. Кристалл площадью 100 мм² вышел в 37 условных единиц, а кристалл площадью 200 мм² — в 94, то есть в два с половиной раза дороже. Разберёмся, откуда берутся эти числа.',
      'Let us return to the product team of the first lesson. The fab quoted it the price of processing one 300 mm wafer, in our example 20,000 units; the number is fictional, but real prices work the same way. A die of 100 mm² came out at 37 units, and a die of 200 mm² at 94, two and a half times more. Let us see where these numbers come from.',
      'hook'),
    text('count',
      'Первая причина — геометрия. Грубо число кристаллов на пластине равно площади пластины, делённой на площадь кристалла: у пластины 300 мм площадь около 70 700 мм², и кристаллов по 100 мм² получилось бы около 707. Но пластина круглая, а кристаллы квадратные, и те, что у края вылезли бы за круг, в дело не идут. Если сосчитать кристаллы по одному, на пластину помещается 657 целых кристаллов по 100 мм² и только 316 по 200 мм², меньше половины от 657. Чем крупнее кристалл, тем большая доля пластины пропадает у края.',
      'The first reason is geometry. Roughly, the number of dies on a wafer is the wafer area divided by the die area: a 300 mm wafer has an area of about 70,700 mm², so it would hold about 707 dies of 100 mm². But the wafer is round and the dies are square, and those at the edge that would stick out of the circle are wasted. Counted one by one, the wafer holds 657 whole dies of 100 mm² and only 316 of 200 mm², less than half of 657. The larger the die, the greater the share of the wafer lost at the edge.',
      'explain'),
    text('poisson',
      'Вторая причина — дефекты. Даже в чистой комнате на пластину попадают пылинки, царапины и сбои отдельных шагов, и кристалл, в который попал дефект, не работает. Долю работающих кристаллов называют **выходом годных**. Простейшая модель считает дефекты случайными точками, рассыпанными по пластине независимо друг от друга, и считает, что каждый дефект губит свой кристалл. Тогда доля кристаллов без единого дефекта равна Y = e^(−A·D0), где A — площадь кристалла, а D0 — плотность дефектов, их среднее число на квадратный сантиметр. Эту формулу называют моделью Пуассона. При D0 = 0,2 кристалл в 1 см² выходит годным в 82 % случаев, а кристалл в 2 см² — только в 67 %.',
      'The second reason is defects. Even in a cleanroom, dust specks, scratches and faults of individual steps land on a wafer, and a die a defect hits does not work. The share of working dies is called the **yield**. The simplest model treats defects as random points scattered over the wafer independently of one another and assumes that each defect kills its die. Then the share of dies with no defect at all is Y = e^(−A·D0), where A is the die area and D0 is the defect density, their mean number per square centimetre. This formula is called the Poisson model. At D0 = 0.2 a die of 1 cm² comes out good 82% of the time, and a die of 2 cm² only 67% of the time.',
      'explain'),
    text('cost',
      'Обе причины сходятся в одной формуле. Цена пластины делится только между годными кристаллами, поэтому **стоимость кристалла** равна цене пластины, делённой на число кристаллов на пластине и на выход годных. Для кристалла в 100 мм² это 20 000 / (657 · 0,82) ≈ 37, а для кристалла в 200 мм² это 20 000 / (316 · 0,67) ≈ 94. Вдвое большая площадь дала вдвое меньше кристаллов с лишней потерей у края, и к тому же каждый из них чаще ловит дефект.',
      'Both reasons meet in one formula. The price of the wafer is shared only among the good dies, so the **die cost** is the wafer price divided by the number of dies on the wafer and by the yield. For a die of 100 mm² this is 20,000 / (657 · 0.82) ≈ 37, and for a die of 200 mm² it is 20,000 / (316 · 0.67) ≈ 94. Twice the area gave half as many dies with an extra loss at the edge, and each of them also catches a defect more often.',
      'explain'),
    text('wafer-intro',
      'Модель ниже — пластина 300 мм, нарезанная на квадратные кристаллы. На неё падают случайные дефекты, и каждый кристалл, в который попал дефект, темнеет. Справа график показывает долю годных и цену годного кристалла в зависимости от площади, а пунктир отмечает поле литографа. Меняйте площадь кристалла и плотность дефектов и найдите самый большой кристалл, который укладывается в бюджет команды.',
      'The model below is a 300 mm wafer cut into square dies. Random defects fall on it, and every die a defect hits goes dark. On the right a chart shows the yield and the cost of a good die against the area, and the dashed line marks the scanner field. Change the die area and the defect density, and find the largest die that fits the team’s budget.',
      'look'),
    {
      id: 'wafer', kind: 'explainer', step: 'look', explainer: 'arch.m05.wafer',
      howto: bi('Модель роняет дефекты сама, партия за партией, а подпись над пластиной считает погасшие кристаллы. Откройте список «Площадь кристалла», на который указывает метка, и выберите 200 мм²; модель сначала спросит, как изменится цена. Потом выполните задачу под пластиной: поставьте «Плотность дефектов» 0,1 на см² и увеличивайте площадь, пока цена годного кристалла не перейдёт бюджет. Щелчок по кристаллу, дефекту или графику открывает карточку.', 'The model drops the defects by itself, batch after batch, and the caption above the wafer counts the dark dies. Open the list Die area that the mark points at and pick 200 mm²; the model will first ask how the cost will change. Then do the task under the wafer: set Defect density to 0.1 per cm² and increase the area until the cost of a good die goes over the budget. A click on a die, a defect or the chart opens its card.'),
      caption: bi('В модели дефекты падают равномерно и каждый губит свой кристалл, а край пластины не вычитается. На настоящей пластине дефекты собираются скоплениями, и модель Пуассона для крупных кристаллов занижает выход годных; зато у края пластины плёнки ложатся хуже, и кристаллы там чаще выходят бракованными. Но главный вывод остаётся прежним: цена кристалла растёт с площадью быстрее самой площади.', 'In the model defects fall evenly and each one kills its die, and the wafer edge is not excluded. On a real wafer defects gather in clusters, and for large dies the Poisson model understates the yield; on the other hand, films are laid less evenly near the wafer edge, and dies there fail more often. The main conclusion stays the same: the cost of a die grows faster than its area.'),
    },
    quiz('check-yield', [YIELD_CALC.id]),
    text('reticle',
      'У площади кристалла есть и жёсткий потолок, который не зависит от денег. Литограф печатает за одну экспозицию поле не больше 26 × 33 мм, то есть 858 мм², и кристалл крупнее за один раз не напечатать. Эту границу называют **пределом фотошаблона**. У литографов High-NA поле вдвое меньше, 26 × 16,5 мм, и кристалл крупнее половины прежнего поля приходится печатать двумя кусками со стыком. Поэтому самые большие чипы собирают из нескольких кристаллов: графический процессор NVIDIA Blackwell, например, состоит из двух кристаллов предельного размера, соединённых друг с другом в один процессор. Как устроены такие сборки, покажет часть курса о сегодняшних процессорах.',
      'Die area also has a hard ceiling that does not depend on money. A scanner prints a field of at most 26 × 33 mm in one exposure, that is, 858 mm², and a larger die cannot be printed in one go. This boundary is called the **reticle limit**. High-NA scanners have half that field, 26 × 16.5 mm, and a die larger than half the old field has to be printed in two pieces with a seam. That is why the largest chips are assembled from several dies: NVIDIA’s Blackwell GPU, for example, is made of two dies of the maximum size connected into one processor. The part of the course on today’s processors shows how such assemblies work.',
      'explain'),
    quiz('check-reticle', [L5_QUIZ[1].id]),
  ],
};
