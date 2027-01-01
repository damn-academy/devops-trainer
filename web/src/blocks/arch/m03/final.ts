// The final lesson of module 3 (arch.m03.final): a recap and a module quiz of
// five items of four kinds on the whole module, with application items (a
// resistor for an LED, a reverse-biased junction, the hole).

import { bi } from '../../../core/i18n';
import type { Lesson, MatchItem, OrderItem, QuizItem } from '../../../core/types';
import { mcq, options, quiz, text } from '../../csintro/shared';
import { R } from './refs';

export const FINAL_ORDER: OrderItem = {
  id: 'arch.m03.qf-order',
  kind: 'order',
  prompt: bi('Расставьте по порядку, как из кристалла полупроводника получается светодиод, который светится.', 'Put in order how a semiconductor crystal becomes a glowing LED.'),
  steps: [
    { id: 'crystal', text: bi('Вырастить кристалл с правильной решёткой, где все связи целы', 'Grow a crystal with a regular lattice where all the bonds are whole') },
    { id: 'dope', text: bi('Легировать одну часть донорами, а соседнюю акцепторами', 'Dope one part with donors and the neighbouring part with acceptors') },
    { id: 'junction', text: bi('На границе сама собой складывается обеднённая область со встроенным полем', 'A depletion region with a built-in field forms by itself at the border') },
    { id: 'forward', text: bi('Подать прямое смещение через резистор, чтобы понизить барьер', 'Apply forward bias through a resistor to lower the barrier') },
    { id: 'light', text: bi('Электроны рекомбинируют с дырками и отдают энергию светом', 'Electrons recombine with holes and give off their energy as light') },
  ],
  concepts: ['arch.doping', 'arch.pn-junction', 'arch.bias', 'arch.led'],
};

export const FINAL_MATCH: MatchItem = {
  id: 'arch.m03.qf-match',
  kind: 'match',
  prompt: bi('Сопоставьте движение носителей с его причиной.', 'Match each motion of carriers with its cause.'),
  pairs: [
    { id: 'drift', left: bi('Дрейф', 'Drift'), right: bi('Электрическое поле тянет электроны к плюсу, а дырки к минусу', 'An electric field pulls electrons towards the plus and holes towards the minus'), why: bi('Дрейф идёт в поле, и его скорость равна подвижности, умноженной на поле.', 'Drift goes on in a field, and its speed is the mobility times the field.') },
    { id: 'diffusion', left: bi('Диффузия', 'Diffusion'), right: bi('Носителей в одном месте больше, чем в соседнем, а поля нет', 'There are more carriers in one place than in the next, and there is no field'), why: bi('Диффузию движет разница концентраций и беспорядочное тепловое движение.', 'Diffusion is driven by a difference of concentrations and random thermal motion.') },
    { id: 'recombination', left: bi('Рекомбинация', 'Recombination'), right: bi('Свободный электрон встретил дырку и заполнил её', 'A free electron met a hole and filled it'), why: bi('После встречи связь снова цела, и пара носителей исчезает.', 'After the meeting the bond is whole again, and the pair of carriers disappears.') },
    { id: 'generation', left: bi('Рождение пары', 'Birth of a pair'), right: bi('Тепловой толчок разорвал ковалентную связь', 'A thermal kick broke a covalent bond'), why: bi('Электрон улетает, а в связи остаётся дырка.', 'The electron flies off, and a hole is left in the bond.') },
  ],
  concepts: ['arch.drift', 'arch.diffusion', 'arch.recombination', 'arch.covalent-bond'],
};

export const FINAL_QUIZ: QuizItem[] = [
  FINAL_ORDER,
  FINAL_MATCH,
  mcq('arch.m03.qf-led', bi('Зелёный светодиод из даташита при 20 мА падает 2,2 В. Какой резистор поставить, чтобы от 5 В через него шло 20 мА?', 'According to its datasheet a green LED drops 2.2 V at 20 mA. What resistor gives 20 mA through it from 5 V?'),
    options(
      [bi('140 Ом', '140 Ω'), bi('На резисторе остаётся 5 − 2,2 = 2,8 В, и R = 2,8 В / 0,02 А = 140 Ом.', 'The resistor takes 5 − 2.2 = 2.8 V, and R = 2.8 V / 0.02 A = 140 Ω.')],
      [bi('250 Ом', '250 Ω'), bi('5 В / 0,02 А — это резистор без светодиода. Светодиод забирает 2,2 В, и ток вышел бы около 11 мА.', '5 V / 0.02 A is the resistor without the LED. The LED takes 2.2 V, and the current would come out at about 11 mA.')],
      [bi('110 Ом', '110 Ω'), bi('2,2 В / 0,02 А — это сопротивление самого светодиода в рабочей точке, а резистор должен принять остальные 2,8 В.', '2.2 V / 0.02 A is the resistance of the LED itself at its working point, while the resistor must take the other 2.8 V.')],
    ), { concepts: ['arch.led'] }),
  mcq('arch.m03.qf-reverse', bi('Диод в цепи с источником 5 В и резистором 1 кОм поставили катодом к плюсу. Какое напряжение покажет вольтметр на диоде?', 'A diode in a circuit with a 5 V source and a 1 kΩ resistor was put with its cathode towards the plus. What voltage will a voltmeter across the diode show?'),
    options(
      [bi('Почти все 5 В', 'Almost all of the 5 V'), bi('На переходе обратное смещение, обеднённая область расширилась, и ток — пикоамперы. По закону Ома на резисторе почти ноль, значит, всё напряжение источника приходится на диод.', 'The junction is under reverse bias, the depletion region has widened, and the current is picoamperes. By Ohm’s law there is almost nothing across the resistor, so the whole source voltage falls across the diode.')],
      [bi('0,7 В, как на любом кремниевом диоде', '0.7 V, as on any silicon diode'), bi('0,6–0,7 В бывает на открытом диоде. Запертый диод ведёт себя как разрыв цепи, и на нём всё напряжение.', '0.6–0.7 V appears across an open diode. A closed diode behaves like a break in the circuit and gets the whole voltage.')],
      [bi('0 В: через запертый диод ток не идёт', '0 V: no current flows through a closed diode'), bi('Нет тока через резистор, поэтому на резисторе нет напряжения. А на разрыве цепи, то есть на запертом диоде, оказывается всё напряжение источника.', 'No current flows through the resistor, so there is no voltage across it. The break in the circuit, the closed diode, gets the whole source voltage.')],
    ), { concepts: ['arch.bias', 'arch.diode'] }),
  mcq('arch.m03.qf-hole', bi('Почему в кремнии p-типа ток течёт, хотя свободных электронов в нём почти нет?', 'Why does current flow in p-type silicon although it has almost no free electrons?'),
    options(
      [bi('Его несут дырки, а не электроны', 'Holes carry it, not electrons'), bi('Да: электроны связей перескакивают в соседние пустые места, и дырки дрейфуют к минусу. Дырка — это отсутствие электрона, и её движение — это движение многих электронов связей, каждый на одну связь.', 'Yes: the bond electrons jump into neighbouring empty places, and the holes drift towards the minus. A hole is the absence of an electron, and its motion is the motion of many bond electrons, each by one bond.')],
      [bi('Его несут ионы бора', 'The boron ions carry it'), bi('Ионы бора встроены в решётку и стоят на месте. Ток несут дырки, которые они создали.', 'The boron ions are built into the lattice and stay in place. The current is carried by the holes they created.')],
      [bi('Его несут позитроны, которые рождаются в кристалле', 'It is carried by positrons born in the crystal'), bi('Позитронов в кристалле нет. Дырка — не частица, а пустое место в связи.', 'There are no positrons in the crystal. A hole is not a particle but an empty place in a bond.')],
    ), { concepts: ['arch.electron-hole', 'arch.p-type'] }),
];

export const FINAL: Lesson = {
  id: 'arch.m03.final',
  block: 'arch',
  title: bi('Итог модуля 3', 'Module 3 summary'),
  summary: bi('Квиз по всему модулю проверяет, понимаете ли вы, откуда в кремнии берутся носители, что делает легирование, почему p-n-переход проводит в одну сторону и как подобрать резистор для светодиода.', 'A quiz on the whole module checks whether you understand where carriers in silicon come from, what doping does, why a p-n junction conducts one way and how to pick a resistor for an LED.'),
  introduces: [],
  uses: ['arch.crystal-lattice', 'arch.covalent-bond', 'arch.electron-hole', 'arch.recombination', 'arch.drift', 'arch.diffusion', 'arch.doping', 'arch.p-type', 'arch.pn-junction', 'arch.bias', 'arch.diode', 'arch.led'],
  tier: 'core',
  minutes: 15,
  sources: { ru: [R.ledGreen, R.ioffeBand], en: [R.ledGreen, R.ioffeBand] },
  sections: [
    text('recap',
      'В этом модуле вы прошли от атома кремния до светодиода. В чистом кристалле все электроны заняты в ковалентных связях, и свободные носители появляются только парами, когда тепло рвёт связь: электрон и дырка. Легирование задаёт число носителей и их знак, фосфор даёт электроны, бор даёт дырки. На границе n-области и p-области диффузия и рекомбинация оставляют обеднённую область с неподвижными ионами, а встроенное поле останавливает поток. Прямое смещение понижает барьер, и ток растёт по экспоненте, обратное повышает барьер, и ток почти исчезает. Поэтому диод проводит в одну сторону, а светодиоду нужен резистор. Пять вопросов ниже проверяют, как вы применяете это к новым случаям.',
      'In this module you went from a silicon atom to an LED. In a pure crystal all the electrons are busy in covalent bonds, and free carriers appear only in pairs, when heat breaks a bond: an electron and a hole. Doping sets the number of carriers and their sign: phosphorus gives electrons, boron gives holes. At the border of an n region and a p region, diffusion and recombination leave a depletion region of fixed ions, and the built-in field stops the flow. Forward bias lowers the barrier and the current grows exponentially; reverse bias raises the barrier and the current almost vanishes. That is why a diode conducts one way and an LED needs a resistor. The five questions below check how you apply this to new cases.',
      'look'),
    quiz('quiz', FINAL_QUIZ.map((q) => q.id), bi('Квиз модуля', 'Module quiz')),
    {
      id: 'to-exam', kind: 'callout', tone: 'note', title: bi('Экзамен модуля', 'The module exam'),
      body: bi('Экзамен проверяет то же на новых задачах: резистор для светодиода на плате, поведение перехода под смещением, легирование и задачу по настоящему даташиту.', 'The exam checks the same on new tasks: a resistor for an LED on the board, the behaviour of a junction under bias, doping and a task from a real datasheet.'),
      action: { label: bi('Перейти к экзамену', 'Go to the exam'), href: '#/exam/arch.exam.m03' },
    },
  ],
};
