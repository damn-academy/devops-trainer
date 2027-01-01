// Lesson 3.4 «Диод и светодиод» (arch.diode-led): the p-n junction as a part
// of a circuit, a diode put in backwards on the breadboard, the LED and the
// colour set by the band gap, the resistor that keeps an LED from burning out
// (10 mA ± 10 % from 3.3 V, judged by the solver current), and the datasheet
// numbers of real parts.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options, quiz, text } from '../../csintro/shared';
import { DIODE_BOARD, LED_BOARD } from './boards';
import { story } from '../shared';
import { R } from './refs';

export const LED_RESISTOR_CALC: QuizItem = {
  id: 'arch.m03.q4-calc',
  kind: 'mcq',
  prompt: bi('Светодиод при токе {i} мА падает {vf} В. Какой резистор поставить последовательно с ним, чтобы от источника {vs} В через светодиод шёл ток {i} мА?', 'At {i} mA an LED drops {vf} V. What resistor must go in series with it so that a {vs} V source drives {i} mA through the LED?'),
  params: { vs: { min: 5, max: 12, step: 1 }, vf: { min: 1.8, max: 2.2, step: 0.1 }, i: { min: 10, max: 20, step: 5 } },
  options: [
    { id: 'a', text: bi('{a} Ом', '{a} Ω'), value: '(vs - vf) / i * 1000', correct: true, why: bi('На резисторе остаётся напряжение источника минус напряжение светодиода, и по закону Ома R = (Vs − Vf) / I.', 'The resistor takes the source voltage minus the LED voltage, and by Ohm’s law R = (Vs − Vf) / I.') },
    { id: 'b', text: bi('{b} Ом', '{b} Ω'), value: 'vs / i * 1000', why: bi('Так считают резистор без светодиода. Светодиод забирает себе {vf} В, и на резистор остаётся меньше.', 'This is the resistor without the LED. The LED takes {vf} V for itself, and less is left for the resistor.') },
    { id: 'c', text: bi('{c} Ом', '{c} Ω'), value: 'vf / i * 1000', why: bi('Это сопротивление, которое получилось бы у самого светодиода в этой точке. Резистор должен принять на себя остаток напряжения источника.', 'This is the resistance the LED itself would have at this point. The resistor must take the rest of the source voltage.') },
  ],
  explain: bi('Ток в последовательной цепи один и тот же, а напряжения складываются: Vs = Vf + I·R. Напряжение на открытом светодиоде почти не меняется с током, поэтому ток задаёт резистор.', 'The current in a series circuit is the same everywhere, and the voltages add up: Vs = Vf + I·R. The voltage across an open LED hardly changes with the current, so the resistor sets the current.'),
  concepts: ['arch.led', 'arch.iv-curve'],
};

export const DIODE_CALC: QuizItem = mcq('arch.m03.q4-diode', bi('Тот же кремниевый диод поставили в прямом направлении последовательно с резистором 1 кОм и источником 9 В. Какой примерно ток пойдёт по цепи?', 'The same silicon diode was put in the forward direction in series with a 1 kΩ resistor and a 9 V source. About what current will flow in the circuit?'),
  options(
    [bi('Около 8,3 мА', 'About 8.3 mA'), bi('Открытый диод забирает около 0,7 В, на резистор остаётся 8,3 В, и по закону Ома ток 8,3 В / 1 кОм = 8,3 мА.', 'The open diode takes about 0.7 V, 8.3 V is left for the resistor, and by Ohm’s law the current is 8.3 V / 1 kΩ = 8.3 mA.')],
    [bi('9 мА', '9 mA'), bi('Так было бы без диода. Открытый диод забирает себе 0,6–0,7 В, и на резистор остаётся меньше.', 'That would be without the diode. An open diode takes 0.6–0.7 V for itself, and less is left for the resistor.')],
    [bi('Почти ноль: диод пропускает ток только при напряжении до 0,7 В', 'Almost zero: a diode passes current only at voltages up to 0.7 V'), bi('0,7 В — это напряжение на самом открытом диоде, а не предел для источника. Остальное напряжение ложится на резистор, и он задаёт ток.', '0.7 V is the voltage across the open diode itself, not a limit for the source. The rest of the voltage falls across the resistor, which sets the current.')],
  ), { concepts: ['arch.diode', 'arch.iv-curve'] });

export const L4_QUIZ: QuizItem[] = [
  DIODE_CALC,
  mcq('arch.m03.q4-burn', bi('Красный светодиод подключили прямо к источнику 3,3 В, без резистора, и он перегорел. Почему?', 'A red LED was connected straight to a 3.3 V source, with no resistor, and it burnt out. Why?'),
    options(
      [bi('Ток через открытый переход растёт по экспоненте и превысил 30 мА', 'The current through an open junction grows exponentially and went past 30 mA'), bi('Да. Каждая прибавка напряжения умножает ток, и ограничить его может только резистор, на котором оседает лишнее напряжение.', 'Yes. Each increase of voltage multiplies the current, and only a resistor that takes the extra voltage can limit it.')],
      [bi('3,3 В — это обратное напряжение для светодиода, и переход пробило', '3.3 V is a reverse voltage for an LED, and the junction broke down'), bi('Направление зависит от того, как светодиод подключён, а не от величины напряжения. В обратном направлении он не светился бы.', 'The direction depends on how the LED is connected, not on the size of the voltage. In reverse it would simply not light.')],
      [bi('Светодиод рассчитан только на переменный ток, а здесь постоянный', 'An LED is designed only for alternating current, and this one is direct'), bi('Светодиоды в индикаторах питаются постоянным током. Беда в том, что ток не был ограничен.', 'The LEDs of indicators run on direct current. The trouble is that the current was not limited.')],
    ), { concepts: ['arch.led', 'arch.iv-curve'] }),
  mcq('arch.m03.q4-color', bi('По даташитам у красного светодиода длина волны 627 нм и напряжение около 1,9 В, а у синего 460 нм и около 3,3 В. Почему синему нужно больше напряжения?', 'According to the datasheets, a red LED has a wavelength of 627 nm and a voltage of about 1.9 V, while a blue one has 460 nm and about 3.3 V. Why does the blue one need more voltage?'),
    options(
      [bi('У синего материала шире запрещённая зона', 'The blue material has a wider band gap'), bi('Энергия фотона E = 1240 / λ эВ·нм: 1,98 эВ для 627 нм и 2,7 эВ для 460 нм. Чтобы электрон отдал такую энергию, переход нужно открыть большим напряжением.', 'The photon energy is E = 1240 / λ eV·nm: 1.98 eV for 627 nm and 2.7 eV for 460 nm. For an electron to give off such energy, the junction must be opened by a larger voltage.')],
      [bi('Синий светодиод светит ярче, и ему нужно больше мощности', 'The blue LED is brighter and needs more power'), bi('Яркость задаёт ток, а не напряжение. Напряжение открытого перехода задаёт материал.', 'Brightness is set by the current, not the voltage. The voltage of an open junction is set by the material.')],
      [bi('У синего больше сопротивление', 'The blue one has more resistance'), bi('Разница видна уже при малом токе, когда сопротивление почти не сказывается. Она идёт от ширины запрещённой зоны.', 'The difference shows even at a small current, when resistance hardly tells. It comes from the width of the band gap.')],
    ), { concepts: ['arch.led', 'arch.energy-band'] }),
  LED_RESISTOR_CALC,
];

export const L4: Lesson = {
  id: 'arch.diode-led',
  block: 'arch',
  title: bi('Диод и светодиод в цепи', 'The diode and the LED in a circuit'),
  summary: bi(
    'p-n-переход, упакованный в корпус с двумя выводами, называется диодом и пропускает ток в одну сторону. Урок ставит диод на макетную плату задом наперёд, и вы находите, почему ток не идёт. Затем диод превращается в светодиод, цвет которого задаёт ширина запрещённой зоны, и вы подбираете резистор, чтобы светодиод от 3,3 В получил свои 10 мА и не перегорел.',
    'A p-n junction packed into a case with two leads is called a diode, and it passes current one way. The lesson puts a diode on the breadboard backwards, and you find out why no current flows. Then the diode turns into an LED, whose colour is set by the band gap, and you pick a resistor so that an LED on 3.3 V gets its 10 mA and does not burn out.'),
  introduces: ['arch.diode', 'arch.led'],
  uses: ['arch.current', 'arch.voltage', 'arch.resistance', 'arch.pn-junction', 'arch.bias', 'arch.iv-curve', 'arch.depletion-region', 'arch.energy-band', 'arch.recombination'],
  tier: 'core',
  minutes: 35,
  sources: { ru: [R.chmRectifier, R.diode1n914, R.ledRed, R.ledGreen, R.ledBlue, R.sze], en: [R.chmRectifier, R.diode1n914, R.ledRed, R.ledGreen, R.ledBlue, R.sze] },
  sections: [
    text('hook',
      'p-n-переход из прошлого урока, упакованный в корпус с двумя выводами, называется **диодом**. Вывод от p-области называют анодом, вывод от n-области — катодом, и ток через диод идёт от анода к катоду. На схемах диод рисуют треугольником, который указывает направление тока, с чертой у катода. На корпусе настоящего диода катод отмечен полоской. На плате ниже диод поставлен задом наперёд, и ток в цепи почти не идёт: найдите, как это исправить.',
      'The p-n junction of the previous lesson, packed into a case with two leads, is called a **diode**. The lead from the p region is called the anode, the lead from the n region the cathode, and current through a diode flows from the anode to the cathode. On diagrams a diode is drawn as a triangle pointing in the direction of the current, with a bar at the cathode. On the case of a real diode the cathode is marked with a stripe. On the board below the diode is put in backwards, and almost no current flows in the circuit: find out how to fix it.',
      'hook'),
    { id: 'diode-board', kind: 'widget', step: 'try', widget: 'semi.breadboard', props: DIODE_BOARD },
    text('diode-meaning',
      'Пока диод стоял анодом к минусу, на его переходе было обратное смещение, и амперметр показывал почти ноль. Развёрнутый диод открылся, и через него пошло 4,3 мА, а напряжение на нём стало около 0,69 В. Остальные 4,3 В пришлись на резистор. У настоящего диода 1N914B по даташиту при токе 5 мА напряжение от 0,62 до 0,72 В: открытый кремниевый переход почти всегда забирает себе 0,6–0,7 В, сколько бы ни было у источника.',
      'While the diode had its anode towards the minus, its junction was under reverse bias, and the ammeter read almost zero. Turned around, the diode opened, a current of 4.3 mA went through it, and the voltage across it became about 0.69 V. The remaining 4.3 V fell across the resistor. A real 1N914B diode, according to its datasheet, has 0.62 to 0.72 V at 5 mA: an open silicon junction nearly always takes 0.6–0.7 V for itself, whatever the source has.',
      'explain'),
    story(bi(
      'Выпрямлять ток в одну сторону умели задолго до p-n-перехода. В 1906 году инженер Гринлиф Пикард подал патент на детектор радиосигналов из кристалла кремния, к которому прижимали тонкую металлическую проволочку, «кошачий ус». Такой детектор пропускал ток в одну сторону и позволял слушать радио без батарей, но работал только при удачно найденной точке на кристалле. Диод с p-n-переходом делает то же самое предсказуемо: направление задано легированием, а не удачей.',
      'Current was rectified in one direction long before the p-n junction. In 1906 the engineer Greenleaf Pickard filed a patent for a radio signal detector made of a silicon crystal with a thin metal wire pressed against it, the “cat’s whisker”. Such a detector passed current one way and let people listen to the radio without batteries, but it worked only at a luckily found spot on the crystal. A diode with a p-n junction does the same predictably: the direction is set by doping, not by luck.')),
    quiz('check-diode', [DIODE_CALC.id]),
    text('led',
      'Когда электрон из n-области рекомбинирует с дыркой, он падает с верхнего этажа энергии на нижний и отдаёт энергию, равную ширине запрещённой зоны. В кремнии эта энергия уходит в тепло, а в арсениде-фосфиде галлия, фосфиде галлия и нитриде индия и галлия она уходит светом. Диод, который светится, называют **светодиодом**. Цвет света задаёт ширина запрещённой зоны: фотон с энергией E эВ имеет длину волны 1240 / E нм. Чем шире зона, тем больше напряжение, которое нужно, чтобы открыть переход: по даташитам красному светодиоду из арсенида-фосфида галлия с длиной волны 627 нм нужно около 1,9 В, зелёному из фосфида галлия с 565 нм около 2,2 В, а синему из нитрида индия и галлия с 460 нм около 3,3 В.',
      'When an electron from the n region recombines with a hole, it falls from the upper floor of energy to the lower one and gives off energy equal to the band gap. In silicon this energy goes into heat, while in gallium arsenide phosphide, gallium phosphide and indium gallium nitride it goes into light. A diode that glows is called a **light-emitting diode**, an **LED**. The colour of the light is set by the band gap: a photon with an energy of E eV has a wavelength of 1240 / E nm. The wider the gap, the higher the voltage needed to open the junction: according to the datasheets, a red gallium arsenide phosphide LED with a wavelength of 627 nm needs about 1.9 V, a green gallium phosphide one with 565 nm about 2.2 V, and a blue indium gallium nitride one with 460 nm about 3.3 V.',
      'explain'),
    text('led-task',
      'В прошлом уроке ток через переход взлетал по экспоненте: прибавка 0,1 В умножала его в сорок раз. Поэтому светодиод нельзя подключать прямо к источнику, и ток ему задают резистором, на котором оседает лишнее напряжение. На плате ниже красный светодиод модели падает 1,8 В при 10 мА и перегорает при токе больше 30 мА. Подберите резистор так, чтобы от 3,3 В через светодиод шло 10 мА.',
      'In the previous lesson the current through the junction shot up exponentially: an extra 0.1 V multiplied it forty times. That is why an LED must not be connected straight to a source, and its current is set by a resistor that takes the extra voltage. On the board below the model’s red LED drops 1.8 V at 10 mA and burns out above 30 mA. Pick the resistor so that 3.3 V drives 10 mA through the LED.',
      'practice'),
    { id: 'led-board', kind: 'widget', step: 'practice', widget: 'semi.breadboard', props: LED_BOARD },
    quiz('check', L4_QUIZ.filter((q) => q.id !== DIODE_CALC.id).map((q) => q.id)),
  ],
};
