// The lab of module 3 (arch.m03.lab-junction): five diode branches on one
// 5 V battery; the learner sets each resistor by Ohm's law so that the diodes
// carry 0.05, 0.5, 2, 5 and 10 mA (judged by the solver currents), reads the
// diode voltages and finds the opening voltage of silicon, 0.6–0.7 V.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options, quiz, text } from '../../csintro/shared';
import { LAB_BOARD } from './boards';
import { R } from './refs';

export const LAB_QUIZ: QuizItem[] = [
  mcq('arch.m03.qlab-open', bi('Вы прочитали напряжения на пяти диодах при токах от 0,05 до 10 мА. В каком промежутке они лежат?', 'You read the voltages of the five diodes at currents from 0.05 to 10 mA. In what range do they lie?'),
    options(
      [bi('Примерно от 0,58 до 0,71 В', 'From about 0.58 to 0.71 V'), bi('Каждое умножение тока в десять раз прибавляет к напряжению всего 0,06 В. Поэтому говорят, что кремниевый диод открывается при 0,6–0,7 В.', 'Each tenfold increase of the current adds only 0.06 V to the voltage. That is why a silicon diode is said to open at 0.6–0.7 V.')],
      [bi('От 0,05 до 10 В, пропорционально току', 'From 0.05 to 10 V, in proportion to the current'), bi('Пропорционально току растёт напряжение на резисторе. На диоде оно почти не меняется.', 'The voltage across a resistor grows in proportion to the current. Across the diode it hardly changes.')],
      [bi('Все пять напряжений одинаковы, 5 В', 'All five voltages are the same, 5 V'), bi('5 В приходится на всю ветвь, резистор и диод вместе. Большая часть этого напряжения ложится на резистор.', '5 V falls across the whole branch, the resistor and the diode together. Most of that voltage falls across the resistor.')],
    ), { concepts: ['arch.iv-curve', 'arch.diode'] }),
  mcq('arch.m03.qlab-r', bi('Какой резистор нужен в ветви, чтобы через диод шло 0,05 мА от батареи 5 В?', 'What resistor does a branch need so that the diode carries 0.05 mA from the 5 V battery?'),
    options(
      [bi('88 кОм', '88 kΩ'), bi('На диоде при таком малом токе около 0,58 В, на резистор остаётся 4,42 В, и R = 4,42 В / 0,05 мА ≈ 88 кОм.', 'At such a small current the diode has about 0.58 V, 4.42 V is left for the resistor, and R = 4.42 V / 0.05 mA ≈ 88 kΩ.')],
      [bi('100 кОм', '100 kΩ'), bi('Так было бы без диода: 5 В / 0,05 мА. Диод забирает себе около 0,58 В, и ток вышел бы меньше 0,045 мА.', 'That would be without the diode: 5 V / 0.05 mA. The diode takes about 0.58 V, and the current would come out below 0.045 mA.')],
      [bi('12 кОм', '12 kΩ'), bi('0,58 В / 0,05 мА — это сопротивление самого диода в этой точке, а резистор должен принять на себя остальные 4,42 В.', '0.58 V / 0.05 mA is the resistance of the diode itself at this point, while the resistor must take the other 4.42 V.')],
    ), { concepts: ['arch.diode'] }),
];

export const LAB: Lesson = {
  id: 'arch.m03.lab-junction',
  block: 'arch',
  title: bi('Лабораторная: характеристика диода по пяти точкам', 'Lab: the diode characteristic from five points'),
  summary: bi(
    'На макетной плате пять ветвей с диодами питаются от одной батареи на 5 В. Вы подбираете резистор в каждой ветви по закону Ома так, чтобы диоды пропускали от 0,05 до 10 мА, читаете напряжение на каждом и по пяти точкам находите напряжение, при котором открывается кремниевый диод.',
    'On the breadboard five diode branches run from one 5 V battery. You pick the resistor in each branch by Ohm’s law so that the diodes carry from 0.05 to 10 mA, read the voltage across each and from the five points find the voltage at which a silicon diode opens.'),
  introduces: [],
  uses: ['arch.current', 'arch.voltage', 'arch.resistance', 'arch.diode', 'arch.iv-curve', 'arch.pn-junction', 'arch.bias'],
  tier: 'core',
  minutes: 30,
  sources: { ru: [R.diode1n914, R.sze], en: [R.diode1n914, R.sze] },
  sections: [
    text('task',
      'В уроке о p-n-переходе вы собирали вольт-амперную характеристику на модели кристалла. Теперь соберите её на плате, как собирают в лаборатории: ток через диод задаёт резистор, а напряжение на диоде вы читаете, нажав на него. Каждой ветви нужен свой ток, от 0,05 до 10 мА. Резистор считайте по закону Ома, помня, что диод забирает себе около 0,6 В: R ≈ (5 В − 0,6 В) / I. Номинал меняется в карточке резистора, а цели под платой отмечаются, когда решатель подтверждает ток.',
      'In the lesson on the p-n junction you built the current–voltage characteristic on a model of the crystal. Now build it on the board, the way it is built in a lab: a resistor sets the current through the diode, and you read the diode voltage by tapping it. Each branch needs its own current, from 0.05 to 10 mA. Work out the resistor by Ohm’s law, remembering that the diode takes about 0.6 V for itself: R ≈ (5 V − 0.6 V) / I. The value is changed in the resistor’s card, and the goals under the board are ticked when the solver confirms the current.',
      'practice'),
    { id: 'lab-board', kind: 'widget', step: 'practice', widget: 'semi.breadboard', props: LAB_BOARD },
    text('result',
      'Когда все пять целей выполнены, нажмите на каждый диод и запишите напряжение на нём. Ток вырос в двести раз, а напряжение всего на 0,13 В, от 0,58 до 0,71 В. Это и есть вольт-амперная характеристика диода: ниже 0,5 В он почти заперт, а около 0,6–0,7 В открыт, и дальше ток задаёт уже резистор. У настоящего диода 1N914B даташит даёт при 5 мА от 0,62 до 0,72 В, и ваша точка при 5 мА попадает в этот промежуток.',
      'When all five goals are met, tap each diode and write down the voltage across it. The current grew two hundred times, while the voltage grew by only 0.13 V, from 0.58 to 0.71 V. This is the current–voltage characteristic of a diode: below 0.5 V it is almost closed, around 0.6–0.7 V it is open, and from then on the resistor sets the current. For a real 1N914B diode the datasheet gives 0.62 to 0.72 V at 5 mA, and your point at 5 mA falls within that range.',
      'explain'),
    quiz('check', LAB_QUIZ.map((q) => q.id)),
  ],
};
