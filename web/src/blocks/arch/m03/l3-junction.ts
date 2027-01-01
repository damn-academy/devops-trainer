// Lesson 3.3 «p-n-переход» (arch.pn-junction): what happens at the border of
// an n region and a p region in one crystal, the model «Переход» on the
// drift-diffusion solver (the moment of contact, the depletion region, the
// built-in field and the barrier), bias in both directions and the
// current–voltage characteristic collected from the learner's own points.

import { bi } from '../../../core/i18n';
import type { LabelItem, Lesson, OrderItem, QuizItem } from '../../../core/types';
import { mcq, more, options, quiz, text } from '../../csintro/shared';
import { R } from './refs';

export const CONTACT_ORDER: OrderItem = {
  id: 'arch.m03.q3-order',
  kind: 'order',
  prompt: bi('Расставьте по порядку, что происходит, когда в одном кристалле встречаются n-область и p-область.', 'Put in order what happens when an n region and a p region meet in one crystal.'),
  steps: [
    { id: 'diff', text: bi('Электроны из n-области диффундируют в p-область, а дырки в обратную сторону', 'Electrons from the n region diffuse into the p region, and holes the other way') },
    { id: 'rec', text: bi('У границы электроны и дырки встречаются и рекомбинируют', 'Near the border the electrons and holes meet and recombine') },
    { id: 'ions', text: bi('У границы остаются открытые ионы: «+» в n-области и «−» в p-области', 'Bare ions are left near the border: «+» in the n region and «−» in the p region') },
    { id: 'field', text: bi('Ионы создают встроенное поле, и оно толкает носители обратно', 'The ions create a built-in field, and it pushes the carriers back') },
    { id: 'eq', text: bi('Дрейф в поле уравновешивает диффузию, и поток через границу останавливается', 'Drift in the field balances diffusion, and the flow across the border stops') },
  ],
  concepts: ['arch.pn-junction', 'arch.depletion-region', 'arch.built-in-field'],
};

export const JUNCTION_LABEL: LabelItem = {
  id: 'arch.m03.q3-label',
  kind: 'label',
  prompt: bi('На рисунке p-n-переход под прямым смещением. Подпишите его части: перетащите подписи на пустые места.', 'The drawing shows a p-n junction under forward bias. Label its parts: drag the labels onto the empty places.'),
  diagram: {
    width: 360,
    height: 200,
    slots: [
      { id: 'n', x: 10, y: 20, w: 120, h: 44, answer: 'n', family: 'node' },
      { id: 'dep', x: 140, y: 20, w: 80, h: 44, answer: 'dep', family: 'neutral' },
      { id: 'p', x: 230, y: 20, w: 120, h: 44, answer: 'p', family: 'obj' },
      { id: 'minus', x: 10, y: 130, w: 120, h: 44, answer: 'minus', family: 'flow' },
      { id: 'plus', x: 230, y: 130, w: 120, h: 44, answer: 'plus', family: 'flow' },
    ],
    edges: [{ from: 'n', to: 'dep' }, { from: 'dep', to: 'p' }, { from: 'minus', to: 'n' }, { from: 'plus', to: 'p' }],
  },
  labels: [
    { id: 'n', text: bi('n-область: ионы «+» и электроны', 'n region: «+» ions and electrons'), why: bi('Кремний с фосфором, основные носители — электроны.', 'Silicon with phosphorus; the majority carriers are electrons.') },
    { id: 'dep', text: bi('обеднённая область', 'depletion region'), why: bi('Полоса у границы, где носителей почти нет; при прямом смещении она узкая.', 'The band at the border with almost no carriers; under forward bias it is narrow.') },
    { id: 'p', text: bi('p-область: ионы «−» и дырки', 'p region: «−» ions and holes'), why: bi('Кремний с бором, основные носители — дырки.', 'Silicon with boron; the majority carriers are holes.') },
    { id: 'minus', text: bi('минус источника', 'minus of the source'), why: bi('При прямом смещении минус подключён к n-области.', 'Under forward bias the minus is connected to the n region.') },
    { id: 'plus', text: bi('плюс источника', 'plus of the source'), why: bi('При прямом смещении плюс подключён к p-области.', 'Under forward bias the plus is connected to the p region.') },
  ],
  concepts: ['arch.pn-junction', 'arch.depletion-region', 'arch.bias'],
};

export const L3_QUIZ: QuizItem[] = [
  mcq('arch.m03.q3-reverse', bi('На p-область подали −3 В относительно n-области. Что показывает модель?', 'The p region was given −3 V relative to the n region. What does the model show?'),
    options(
      [bi('Обеднённая область расширилась с 0,41 до 0,97 мкм, барьер вырос до 3,7 эВ, а ток почти нулевой', 'The depletion region widened from 0.41 to 0.97 μm, the barrier grew to 3.7 eV, and the current is almost zero'), bi('Внешний минус на p-области добавляется к полю ионов: носители отходят от границы дальше, открытых ионов становится больше, и основные носители не могут подняться на высокий барьер.', 'An external minus on the p region adds to the field of the ions: the carriers move further from the border, more ions are left bare, and the majority carriers cannot climb the high barrier.')],
      [bi('Обеднённая область исчезла, и потёк большой ток в обратную сторону', 'The depletion region vanished, and a large current flowed the other way'), bi('Так было бы, если бы переход проводил одинаково в обе стороны. Обратное напряжение, наоборот, расширяет обеднённую область.', 'That would be so if the junction conducted equally both ways. A reverse voltage, on the contrary, widens the depletion region.')],
      [bi('Ничего не изменилось, потому что переход уже в равновесии', 'Nothing changed, because the junction is already in equilibrium'), bi('Равновесие держится, пока внешнего напряжения нет. Напряжение на переходе складывается с высотой барьера, и ширина области меняется.', 'The equilibrium holds while there is no external voltage. The voltage across the junction adds to the barrier height, and the width of the region changes.')],
    ), { concepts: ['arch.bias', 'arch.depletion-region'] }),
  mcq('arch.m03.q3-exp', bi('При прямом напряжении 0,55 В через переход модели течёт около 0,04 мА. Какой примерно ток будет при 0,65 В?', 'At a forward voltage of 0.55 V about 0.04 mA flows through the model’s junction. About what current will flow at 0.65 V?'),
    options(
      [bi('Около 1,6 мА, примерно в 40 раз больше', 'About 1.6 mA, roughly 40 times more'), bi('Ток растёт как exp(V / 0,026 В), и каждые 0,1 В умножают его примерно на exp(3,9) ≈ 48; в модели при таком токе уже сказывается большое число носителей, и выходит около 40. Поэтому вольт-амперная характеристика почти лежит на оси до 0,5 В и взлетает после 0,6 В.', 'The current grows as exp(V / 0.026 V), and every 0.1 V multiplies it by about exp(3.9) ≈ 48; at such a current the large number of carriers already tells in the model, and it comes to about 40. That is why the current–voltage characteristic almost lies on the axis up to 0.5 V and shoots up beyond 0.6 V.')],
      [bi('Около 0,05 мА, на 20 % больше, как напряжение', 'About 0.05 mA, 20 % more, like the voltage'), bi('Пропорционально напряжению растёт ток через резистор. Через p-n-переход ток растёт по экспоненте, потому что число электронов, способных подняться на барьер, растёт экспоненциально.', 'Current through a resistor grows in proportion to the voltage. Through a p-n junction it grows exponentially, because the number of electrons able to climb the barrier grows exponentially.')],
      [bi('Около 0,08 мА, вдвое больше', 'About 0.08 mA, twice as much'), bi('Вдвое ток вырастает всего за 0,018 В прибавки. За 0,1 В он вырастает примерно в 50 раз.', 'The current doubles with an extra 0.018 V only. Over 0.1 V it grows about 50 times.')],
    ), { concepts: ['arch.iv-curve', 'arch.bias'] }),
];

export const L3: Lesson = {
  id: 'arch.pn-junction',
  block: 'arch',
  title: bi('p-n-переход: граница, которая пропускает ток в одну сторону', 'The p-n junction: a border that passes current one way'),
  summary: bi(
    'Если одну часть кристалла легировать фосфором, а соседнюю бором, на границе между ними появляется p-n-переход. Урок показывает на модели, которая решает уравнения дрейфа и диффузии, момент соприкосновения: носители пересекают границу, встречаются и исчезают, а открытые ионы создают обеднённую область и встроенное поле. Затем вы подаёте на переход напряжение в обе стороны, записываете точки и строите вольт-амперную характеристику.',
    'If one part of a crystal is doped with phosphorus and the neighbouring part with boron, a p-n junction appears at the border between them. The lesson shows, on a model that solves the drift and diffusion equations, the moment of contact: the carriers cross the border, meet and vanish, and the bare ions create a depletion region and a built-in field. Then you apply a voltage to the junction in both directions, record points and build the current–voltage characteristic.'),
  introduces: ['arch.pn-junction', 'arch.depletion-region', 'arch.built-in-field', 'arch.bias', 'arch.iv-curve'],
  uses: ['arch.n-type', 'arch.p-type', 'arch.majority-carrier', 'arch.diffusion', 'arch.drift', 'arch.recombination', 'arch.electron-hole', 'arch.energy-band'],
  tier: 'core',
  minutes: 40,
  sources: { ru: [R.sze, R.ioffeBand, R.ioffeBasic], en: [R.sze, R.ioffeBand, R.ioffeBasic] },
  sections: [
    text('hook',
      'В конце прошлого урока вы могли закрасить одну половину полосы фосфором, а другую бором. Граница внутри одного кристалла, по одну сторону которой кремний n-типа, а по другую p-типа, называется **p-n-переходом**. Слева много свободных электронов и почти нет дырок, справа наоборот, и диффузия немедленно погонит электроны вправо, а дырки влево. Модель ниже показывает, чем это кончится и почему через такую границу ток идёт только в одну сторону.',
      'At the end of the previous lesson you could paint one half of the strip with phosphorus and the other with boron. A border inside one crystal with n-type silicon on one side and p-type on the other is called a **p-n junction**. On the left there are many free electrons and almost no holes, on the right the reverse, and diffusion at once drives the electrons to the right and the holes to the left. The model below shows how this ends and why current crosses such a border only one way.',
      'hook'),
    {
      id: 'junction', kind: 'explainer', step: 'look', explainer: 'arch.m03.junction',
      howto: bi('Сначала модель сама проигрывает соприкосновение двух частей: подпись над полосой говорит, что происходит. Когда переход сложится, передвиньте ручку напряжения: вправо — плюс на p-области, влево — минус. Кнопка «Записать точку» ставит точку на график справа; запишите точки при разных напряжениях. Щелчок по любому элементу открывает его карточку.', 'First the model plays the contact of the two parts by itself: the caption above the strip says what is happening. Once the junction has formed, move the voltage knob: to the right is a plus on the p region, to the left a minus. The button Record a point puts a point on the plot on the right; record points at different voltages. A click on any element opens its card.'),
      caption: bi('Точки на графике справа — ваша вольт-амперная характеристика p-n-перехода. В следующем уроке этот переход станет деталью цепи, и по ней вы будете выбирать, какое напряжение на нём окажется.', 'The points on the plot on the right are your current–voltage characteristic of a p-n junction. In the next lesson the junction becomes a part of a circuit, and you will use the characteristic to work out what voltage it gets.'),
    },
    text('depletion',
      'Электроны, перешедшие границу, встретили дырки и рекомбинировали с ними. На их месте остались неподвижные ионы: «+» фосфора слева от границы и «−» бора справа. Полосу у границы, где свободных носителей почти нет и остались одни ионы, называют **обеднённой областью**; в модели при одинаковом легировании 10¹⁶ см⁻³ её ширина 0,41 мкм. Открытые ионы создают **встроенное поле**, направленное от «+» к «−». Оно толкает электроны обратно в n-область, а дырки в p-область, и когда дрейф в этом поле уравновешивает диффузию, поток через границу останавливается. На графике энергии это видно как барьер высотой 0,71 эВ, на который электрону нужно подняться, чтобы перейти вправо.',
      'The electrons that crossed the border met holes and recombined with them. The fixed ions were left in their place: phosphorus «+» to the left of the border and boron «−» to the right. The band at the border where there are almost no free carriers and only ions are left is called the **depletion region**; in the model, with equal doping of 10¹⁶ cm⁻³, it is 0.41 μm wide. The bare ions create a **built-in field** directed from «+» to «−». It pushes the electrons back into the n region and the holes into the p region, and when drift in this field balances diffusion, the flow across the border stops. On the energy plot this shows as a barrier 0.71 eV high, which an electron must climb to cross to the right.',
      'explain'),
    text('bias',
      'Внешнее напряжение на переходе называют **смещением**. Плюс на p-области и минус на n-области — прямое смещение: оно вычитается из барьера, обеднённая область сужается, и всё больше электронов перебирается через понизившийся барьер. Минус на p-области — обратное смещение: оно добавляется к барьеру, область расширяется, и ток почти исчезает. График тока через деталь в зависимости от напряжения на ней называют **вольт-амперной характеристикой**. У p-n-перехода она лежит почти на нуле при обратном напряжении и взлетает по экспоненте после 0,5–0,6 В при прямом.',
      'An external voltage across the junction is called **bias**. A plus on the p region and a minus on the n region is forward bias: it is subtracted from the barrier, the depletion region narrows, and more and more electrons get over the lowered barrier. A minus on the p region is reverse bias: it adds to the barrier, the region widens, and the current almost vanishes. A plot of the current through a part against the voltage across it is called the **current–voltage characteristic**. For a p-n junction it lies almost at zero at a reverse voltage and shoots up exponentially beyond 0.5–0.6 V at a forward one.',
      'explain'),
    quiz('check', [CONTACT_ORDER.id, ...L3_QUIZ.map((q) => q.id), JUNCTION_LABEL.id]),
    ...more(text('solver',
      'Графики модели не нарисованы от руки. Программа делит кристалл длиной несколько микрометров на двести точек и в каждой ищет потенциал и концентрации электронов и дырок так, чтобы выполнялись уравнение Пуассона (заряд ионов и носителей создаёт поле) и уравнения непрерывности (носители дрейфуют в поле, диффундируют и рекомбинируют). Ширина обеднённой области и высота барьера у неё сходятся с формулами приближения полного обеднения из учебника Зи с точностью до нескольких процентов, а ток при прямом напряжении — с формулой Шокли.\n\nВ модели переход одномерный, а легирование резко меняется на границе с фосфора на бор. В настоящем кристалле переход объёмный, примесь вводят диффузией или ионами, и граница размыта, а при больших прямых токах сказывается сопротивление самих n-области и p-области, и характеристика становится положе экспоненты.',
      'The model’s plots are not drawn by hand. The program divides a crystal a few micrometres long into two hundred points and at each one finds the potential and the electron and hole concentrations so that Poisson’s equation (the charge of the ions and carriers creates the field) and the continuity equations (carriers drift in the field, diffuse and recombine) hold. The width of the depletion region and the barrier height agree with the full-depletion formulas of Sze’s textbook within a few percent, and the forward current agrees with the Shockley formula.\n\nIn the model the junction is one-dimensional, and the doping changes sharply at the border from phosphorus to boron. In a real crystal the junction is three-dimensional, the impurity is put in by diffusion or by ions, and the border is blurred, while at large forward currents the resistance of the n region and p region themselves comes into play, and the characteristic becomes flatter than an exponential.',
      'explain')),
  ],
};
