// Lesson 5.3 «Почему нельзя напечатать тоньше длины волны»
// (arch.resolution-limit): diffraction blurs every point of the mask into a
// spot, the wavelengths lithography went through (ASML), the Rayleigh
// criterion CD = k1 · λ / NA, the model «Литограф» whose numeric kernel
// convolves the mask with the optics' point-spread function, a calculation,
// immersion lithography with water and NA 1.35, and double patterning.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { calc, mcq, options, quiz, text } from '../m02/kit';
import { R } from './refs';

export const CD_CALC = calc('arch.m05.q3-cd',
  bi('Литограф светит лазером ArF с длиной волны 193 нм через воду, его числовая апертура 1,35, а процесс фабрики держит k1 = 0,3. Какую наименьшую ширину линии CD он напечатает? Ответ дайте в нанометрах.', 'A scanner uses an ArF laser with a wavelength of 193 nm through water, its numerical aperture is 1.35, and the fab’s process holds k1 = 0.3. What is the smallest line width CD it prints? Give the answer in nanometres.'),
  (0.3 * 193) / 1.35,
  {
    rel: 0.05,
    hints: [bi('Подставьте числа в критерий Рэлея: CD = k1 · λ / NA.', 'Put the numbers into the Rayleigh criterion: CD = k1 · λ / NA.')],
    mistakes: [
      { answer: (0.3 * 193 * 1.35), why: bi('Апертура стоит в знаменателе: чем она больше, тем мельче линия. Нужно делить на 1,35, а не умножать.', 'The aperture is in the denominator: the larger it is, the finer the line. Divide by 1.35 rather than multiply.') },
      { answer: (2 * 0.3 * 193) / 1.35, why: bi('Это наименьший шаг, то есть линия вместе с просветом. Ширина одной линии CD вдвое меньше.', 'This is the smallest pitch, a line together with a space. The width of one line, CD, is half of that.') },
    ],
    explain: bi('CD = 0,3 · 193 / 1,35 ≈ 42,9 нм. Наименьший шаг вдвое больше, около 86 нм. ASML называет для своих иммерсионных машин ArF линии 38 нм: для этого процесс фабрики опускает k1 почти до 0,27.', 'CD = 0.3 · 193 / 1.35 ≈ 42.9 nm. The smallest pitch is twice that, about 86 nm. ASML gives 38 nm lines for its ArF immersion machines: for that the fab’s process brings k1 down to almost 0.27.'),
    concepts: ['arch.rayleigh'],
  });

export const L3_QUIZ: QuizItem[] = [
  CD_CALC,
  mcq('arch.m05.q3-double', bi('Иммерсионный литограф с длиной волны 193 нм и апертурой 1,35 при k1 = 0,27 печатает наименьший шаг около 77 нм. Слою нужен шаг 50 нм. Что из этого можно сделать на той же машине?', 'An immersion scanner with a wavelength of 193 nm and an aperture of 1.35 at k1 = 0.27 prints a smallest pitch of about 77 nm. A layer needs a pitch of 50 nm. What can be done on the same machine?'),
    options(
      [bi('Печатать слой в два экспонирования с шагом 100 нм каждое', 'Print the layer in two exposures with a pitch of 100 nm each'), bi('Да. Каждое экспонирование печатает только каждую вторую линию, то есть шаг 100 нм, а он машине по силам. Вместе два экспонирования дают шаг 50 нм, но слой проходит литографию и травление дважды и требует двух масок, совмещённых с точностью до нанометров.', 'Yes. Each exposure prints only every second line, that is, a pitch of 100 nm, which the machine can do. Together the two exposures give a pitch of 50 nm, but the layer goes through lithography and etching twice and needs two masks aligned to within nanometres.')],
      [bi('Экспонировать тот же рисунок вдвое дольше, чтобы линии стали резче', 'Expose the same pattern twice as long so the lines get sharper'), bi('Более долгое экспонирование делает изображение ярче, но не контрастнее: размытые пятна складываются так же, и линии сливаются.', 'A longer exposure makes the image brighter, not more contrasted: the blurred spots add up the same way, and the lines still merge.')],
      [bi('Ничего: шаг меньше 77 нм на этой машине недостижим', 'Nothing: a pitch below 77 nm is out of reach for this machine'), bi('Одним экспонированием так и есть. Но слой можно разделить на две маски с вдвое большим шагом и напечатать их по очереди.', 'With one exposure this is so. But the layer can be split into two masks with twice the pitch, printed one after the other.')],
    ), { concepts: ['arch.multipatterning', 'arch.rayleigh'], slot: 1 }),
];

export const L3: Lesson = {
  id: 'arch.resolution-limit',
  block: 'arch',
  title: bi('Почему нельзя напечатать тоньше длины волны', 'Why you cannot print finer than the wavelength'),
  summary: bi(
    'Свет огибает края маски, и каждая точка рисунка ложится на пластину размытым пятном. Из-за этого литограф не печатает линии тоньше некоторой доли длины волны, и эту границу задаёт критерий Рэлея. Урок показывает её на живой модели литографа, который считает изображение на резисте, а потом объясняет два способа обойти её без новой длины волны: воду между линзой и пластиной и печать слоя в несколько экспонирований.',
    'Light bends around the edges of the mask, and every point of the pattern lands on the wafer as a blurred spot. Because of this a scanner cannot print lines finer than a certain fraction of the wavelength, and the Rayleigh criterion sets that limit. The lesson shows the limit on a living model of a scanner that computes the image on the resist, and then explains two ways round it without a new wavelength: water between the lens and the wafer, and printing a layer in several exposures.'),
  introduces: ['arch.rayleigh', 'arch.immersion-litho', 'arch.multipatterning'],
  uses: ['arch.photolithography', 'arch.photomask', 'arch.photoresist', 'arch.wafer', 'arch.etching'],
  tier: 'core',
  minutes: 35,
  sources: { ru: [R.asmlRayleigh, R.asmlLight, R.asmlLenses, R.asmlK1, R.panDpl], en: [R.asmlRayleigh, R.asmlLight, R.asmlLenses, R.asmlK1, R.panDpl] },
  sections: [
    text('hook',
      'В прошлом уроке маска затвора печаталась на модели без потерь: где у маски окно, там свет, где хром, там тень. В настоящем литографе так не бывает. Свет огибает края окна, и каждая точка маски ложится на резист не точкой, а размытым пятном. Пока линии на маске широкие, пятна незаметны. Когда же линии становятся сравнимы с длиной волны света, пятна соседних просветов перекрываются, и резист засвечивается почти равномерно, так что рисунок пропадает. Поэтому вся история литографии — это история борьбы с размером пятна.',
      'In the previous lesson the model printed the gate mask without loss: where the mask had a window there was light, where it had chrome there was shadow. A real scanner is not like that. Light bends around the edges of a window, and every point of the mask lands on the resist not as a point but as a blurred spot. While the lines on the mask are wide, the spots go unnoticed. When the lines become comparable with the wavelength of the light, the spots of neighbouring spaces overlap, the resist is exposed almost evenly, and the pattern disappears. This is why the whole history of lithography is a fight with the size of the spot.',
      'hook'),
    text('waves',
      'Первый способ уменьшить пятно — взять свет с более короткой волной. Первые литографы ASML светили синим светом ртутной лампы с длиной волны 436 нм и печатали детали размером до 1 мкм. Затем перешли на ультрафиолет той же лампы, 365 нм, и дошли до 220 нм. С середины 1980-х годов источником стали лазеры: лазер KrF с длиной волны 248 нм печатает детали до 80 нм, а лазер ArF с длиной волны 193 нм позволил печатать детали в 38 нм. Каждый такой переход требовал нового источника, новой оптики и нового резиста.',
      'The first way to shrink the spot is to take light with a shorter wave. ASML’s first scanners used the blue light of a mercury lamp with a wavelength of 436 nm and printed features down to 1 µm. Then they moved to the ultraviolet of the same lamp, 365 nm, and reached 220 nm. From the mid-1980s lasers became the source: a KrF laser with a wavelength of 248 nm prints features down to 80 nm, and an ArF laser with a wavelength of 193 nm made 38 nm features possible. Each such move needed a new source, new optics and a new resist.',
      'explain'),
    text('rayleigh',
      'Насколько мелкую линию напечатает литограф, говорит **критерий Рэлея**: CD = k1 · λ / NA. Здесь CD — наименьшая ширина линии, λ — длина волны, а NA — числовая апертура оптики, число, которое показывает, насколько широкий конус света собирают линзы. Чем шире конус, тем больше света от мелких деталей маски попадает на пластину и тем уже пятно. Коэффициент k1 зависит от всего остального процесса: от резиста, от формы освещения, от поправок, которые вносят в рисунок маски. Фабрики опускают k1 всё ниже, например освещают маску под углом, но физический предел k1 = 0,25, и ниже него линии не печатаются ни при каком процессе.',
      'How fine a line a scanner prints is given by the **Rayleigh criterion**: CD = k1 · λ / NA. Here CD is the smallest line width, λ is the wavelength, and NA is the numerical aperture of the optics, a number that shows how wide a cone of light the lenses collect. The wider the cone, the more light from the fine details of the mask reaches the wafer and the narrower the spot. The factor k1 depends on everything else in the process: the resist, the shape of the illumination, the corrections made to the mask pattern. Fabs push k1 ever lower, for example by lighting the mask at an angle, but the physical limit is k1 = 0.25, and below it lines do not print with any process.',
      'explain'),
    text('litho-intro',
      'Модель ниже — литограф в разрезе. Наверху маска из линий хрома и просветов, под ней линза, ещё ниже синяя кривая показывает, сколько света приходит в каждую точку резиста, а внизу виден сам резист до и после проявления. Справа модель выписывает, что обещает критерий Рэлея для выбранного источника, апертуры и k1. Сейчас шаг маски 180 нм, а литограф светит лазером ArF через сухую оптику, и линии печатаются. Уменьшайте шаг и найдите, где линии сливаются.',
      'The model below is a scanner in cross-section. At the top is a mask of chrome lines and spaces, below it a lens, lower still a blue curve shows how much light reaches each point of the resist, and at the bottom is the resist itself before and after development. On the right the model writes out what the Rayleigh criterion promises for the chosen source, aperture and k1. Right now the mask pitch is 180 nm, the scanner uses an ArF laser through dry optics, and the lines print. Reduce the pitch and find where the lines merge.',
      'look'),
    {
      id: 'litho', kind: 'explainer', step: 'look', explainer: 'arch.m05.litho',
      howto: bi('Модель проигрывает печать сама: маска, линза, изображение на резисте, проявление. Откройте список «Шаг линий маски», на который указывает метка, и выберите 100 нм; модель сначала спросит, что получится. Затем меняйте «Длина волны источника» и «Числовая апертура оптики» и сравнивайте, где проходит граница печати, с числом «наименьший шаг 2 · CD» справа. Переключатель «Двойное экспонирование» печатает линии в два прохода. Щелчок по любому элементу открывает его карточку.', 'The model plays the print by itself: mask, lens, image on the resist, development. Open the list Pitch of the mask lines that the mark points at and pick 100 nm; the model will first ask what you expect. Then change Wavelength of the source and Numerical aperture of the optics and compare where the printing limit falls with the number smallest pitch 2 · CD on the right. The Double patterning switch prints the lines in two passes. A click on any element opens its card.'),
      caption: bi('Граница, на которой линии сливаются в кашу, в модели совпадает с числом Рэлея с точностью до пары процентов, хотя модель не подставляет формулу, а складывает размытые пятна от всех точек маски. В модели свет падает на маску равномерно, а порог резиста задан через k1; в настоящем литографе k1 складывается из формы освещения, свойств резиста и поправок маски, но предел 0,25 остаётся тем же.', 'In the model the limit at which the lines merge into mush matches the Rayleigh number to within a couple of percent, although the model does not plug in the formula but adds up the blurred spots from every point of the mask. In the model light falls on the mask evenly, and the resist threshold is set through k1; in a real scanner k1 comes from the shape of the illumination, the properties of the resist and the mask corrections, but the limit of 0.25 stays the same.'),
    },
    quiz('check-cd', [CD_CALC.id]),
    text('immersion',
      'Чтобы печатать мельче без новой длины волны, фабрики взялись за знаменатель формулы. В воздухе числовая апертура не может превысить единицу: сухие литографы ArF дошли до 0,93. В 2003 году ASML налила между последней линзой и пластиной слой воды. Вода преломляет свет сильнее воздуха, и апертура выросла до 1,35 при той же длине волны. Так появилась **иммерсионная литография**.',
      'To print finer without a new wavelength, fabs went after the denominator of the formula. In air the numerical aperture cannot exceed one: dry ArF scanners reached 0.93. In 2003 ASML put a layer of water between the last lens and the wafer. Water bends light more strongly than air, and the aperture grew to 1.35 at the same wavelength. This is how **immersion lithography** came about.',
      'explain'),
    text('double',
      'Когда и апертура дошла до предела, остался третий путь: печатать слой не за один раз. Рисунок делят на две маски, каждая из которых несёт только каждую вторую линию, то есть шаг вдвое больше. Литограф печатает первую маску, пластину травят, затем печатают вторую маску со сдвигом на половину шага и травят снова. Такой способ называют **многократным экспонированием**. Он уменьшает шаг вдвое на той же машине, но стоит дорого: слой проходит литографию и травление дважды, требует двух масок, а вторую нужно совместить с первой с точностью до нанометров. В модели двойное экспонирование упрощено: два изображения просто складываются на одном резисте, и модель не показывает промежуточного травления.',
      'When the aperture too reached its limit, a third way was left: printing a layer in more than one go. The pattern is split into two masks, each carrying only every second line, that is, twice the pitch. The scanner prints the first mask, the wafer is etched, then the second mask is printed shifted by half a pitch, and the wafer is etched again. This approach is called **multiple patterning**. It halves the pitch on the same machine, but it is expensive: the layer goes through lithography and etching twice, needs two masks, and the second must be aligned with the first to within nanometres. In the model double patterning is simplified: the two images are simply added on one resist, and the model does not show the etch in between.',
      'explain'),
    quiz('check-double', [L3_QUIZ[1].id]),
  ],
};
