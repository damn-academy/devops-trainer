// The exam of module 3 (arch.exam.m03): an LED resistor on the breadboard,
// judged by the solver current (critical, 30), the behaviour of a junction
// under bias (critical, 20), doping (15), the hole (10), the LED resistor by
// calculation (15) and an LED from a real datasheet (beyond, 10), plus an
// "explain" question. The quiz tasks have alternatives in pools, so a retake
// draws another variant.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import type { BreadboardProps } from '../../../engine/semi/breadboard';
import { mcq, options } from '../../csintro/shared';
import { LED_RESISTOR_CALC } from './l4-diode';
import { R } from './refs';

/** The exam board: a green LED from 5 V with a resistor the learner sets; the goal reads the LED current, 15 mA ± 10 %. */
export const EXAM_BOARD: BreadboardProps = {
  id: 'arch.m03.exam-led',
  machine: 'semi-arch.m03.exam-led',
  title: bi('Зелёный светодиод от 5 В', 'A green LED from 5 V'),
  layout: { cols: 4, rows: 3, ground: 'C1' },
  start: [
    { id: 'bat1', kind: 'source', from: 'A1', to: 'C1', value: 5, fixed: true },
    { id: 'w1', kind: 'wire', from: 'A1', to: 'A2' },
    { id: 'am1', kind: 'ammeter', from: 'A2', to: 'A4', fixed: true },
    { id: 'r1', kind: 'resistor', from: 'A4', to: 'B4', value: 1000 },
    { id: 'led1', kind: 'led', from: 'B4', to: 'C4', color: 'green', fixed: true },
    { id: 'w2', kind: 'wire', from: 'C4', to: 'C1' },
  ],
  palette: ['resistor', 'wire'],
  intro: bi('Зелёный светодиод модели падает 2,1 В при 10 мА. Сейчас резистор на 1 кОм пропускает меньше 3 мА.', 'The model’s green LED drops 2.1 V at 10 mA. Right now the 1 kΩ resistor lets through less than 3 mA.'),
};

export const EXAM_QUIZ: QuizItem[] = [
  mcq('arch.exam.m03.e-bias-a', bi('На p-n-переход подали обратное смещение 2 В вместо нуля. Что произойдёт?', 'A p-n junction gets a reverse bias of 2 V instead of zero. What happens?'),
    options(
      [bi('Область расширится, и ток станет ничтожным', 'The region widens, and the current becomes negligible'), bi('Обратное напряжение складывается с барьером: носители отходят от границы, и основные носители больше не могут его преодолеть.', 'A reverse voltage adds to the barrier: the carriers move away from the border, and the majority carriers can no longer get over it.')],
      [bi('Обеднённая область сузится, и потечёт большой ток', 'The depletion region narrows, and a large current flows'), bi('Так ведёт себя переход при прямом смещении, когда плюс подан на p-область.', 'That is how a junction behaves under forward bias, with a plus on the p region.')],
      [bi('Ничего: переход проводит в обе стороны', 'Nothing: it conducts both ways'), bi('Переход как раз и отличается тем, что проводит в одну сторону: барьер зависит от знака напряжения.', 'What sets a junction apart is that it conducts one way: the barrier depends on the sign of the voltage.')],
    ), { concepts: ['arch.bias', 'arch.depletion-region'] }),
  mcq('arch.exam.m03.e-bias-b', bi('Прямое напряжение на кремниевом диоде подняли с 0,6 до 0,7 В. Во сколько примерно раз вырос ток?', 'The forward voltage across a silicon diode was raised from 0.6 to 0.7 V. By about how many times did the current grow?'),
    options(
      [bi('Примерно в 50 раз', 'About 50 times'), bi('Ток растёт как exp(V / 0,026 В): прибавка 0,1 В даёт exp(3,9) ≈ 48.', 'The current grows as exp(V / 0.026 V): an extra 0.1 V gives exp(3.9) ≈ 48.')],
      [bi('Примерно на 17 %', 'By about 17 %'), bi('Пропорционально напряжению растёт ток через резистор. Через переход ток растёт по экспоненте.', 'The current through a resistor grows in proportion to the voltage. Through a junction it grows exponentially.')],
      [bi('Не изменился: выше 0,6 В диод уже открыт', 'It did not change: above 0.6 V the diode is already open'), bi('Открытый диод продолжает подчиняться экспоненте, поэтому ток ему задают резистором.', 'An open diode keeps following the exponential, which is why a resistor sets its current.')],
    ), { concepts: ['arch.iv-curve', 'arch.bias'] }),
  mcq('arch.exam.m03.e-dope-a', bi('Какую примесь нужно добавить в кремний, чтобы основными носителями стали электроны?', 'What impurity must be added to silicon to make electrons the majority carriers?'),
    options(
      [bi('Фосфор: пятый электрон отрывается', 'Phosphorus: the fifth electron breaks away'), bi('Четыре электрона фосфора уходят на связи, а пятый при комнатной температуре становится свободным. Получается n-тип.', 'Four of phosphorus’s electrons go into bonds, and the fifth becomes free at room temperature. The result is n-type.')],
      [bi('Бор: у него три внешних электрона', 'Boron: it has three outer electrons'), bi('Бору не хватает электрона для четвёртой связи, и он создаёт дырку. Получается p-тип.', 'Boron lacks an electron for its fourth bond and creates a hole. The result is p-type.')],
      [bi('Никакую: кристалл достаточно как следует нагреть', 'None: it is enough to heat the crystal well'), bi('Нагрев рождает электроны и дырки поровну, и основных носителей не появляется.', 'Heating gives birth to electrons and holes in equal numbers, and no majority carriers appear.')],
    ), { concepts: ['arch.doping', 'arch.n-type', 'arch.majority-carrier'] }),
  mcq('arch.exam.m03.e-dope-b', bi('В кремнии p-типа 10¹⁷ атомов бора в кубическом сантиметре. Сколько в нём свободных электронов при 300 K?', 'p-type silicon has 10¹⁷ boron atoms per cubic centimetre. How many free electrons does it have at 300 K?'),
    options(
      [bi('Около 10³ см⁻³', 'About 10³ cm⁻³'), bi('Произведение концентраций остаётся nᵢ² = 10²⁰, и электронов 10²⁰ / 10¹⁷ = 10³.', 'The product of the concentrations stays nᵢ² = 10²⁰, so there are 10²⁰ / 10¹⁷ = 10³ electrons.')],
      [bi('10¹⁰ см⁻³, как в чистом кремнии', '10¹⁰ cm⁻³, as in pure silicon'), bi('Дырок стало в десять миллионов раз больше, и они рекомбинируют со свободными электронами, так что электронов становится меньше.', 'There are ten million times more holes, and they recombine with the free electrons, so the electrons become fewer.')],
      [bi('10¹⁷ см⁻³, столько же, сколько дырок', '10¹⁷ cm⁻³, as many as holes'), bi('Электронов и дырок поровну только в чистом кремнии. Бор даёт дырки, а не электроны.', 'Electrons and holes are equal only in pure silicon. Boron gives holes, not electrons.')],
    ), { concepts: ['arch.p-type', 'arch.majority-carrier'] }),
  mcq('arch.exam.m03.e-hole-a', bi('Что такое дырка в кремнии?', 'What is a hole in silicon?'),
    options(
      [bi('Пустое место в ковалентной связи', 'An empty place in a covalent bond'), bi('Поэтому дырка движется как положительный заряд, хотя движутся на самом деле электроны связей.', 'That is why a hole moves like a positive charge, although what really moves are the bond electrons.')],
      [bi('Положительная частица, позитрон, запертый в кристалле', 'A positive particle, a positron locked in the crystal'), bi('Дырка существует только в кристалле и не может вылететь из него: это отсутствие электрона.', 'A hole exists only in a crystal and cannot fly out of it: it is the absence of an electron.')],
      [bi('Вакансия: нет атома в решётке', 'A vacancy: a missing atom'), bi('Атом на месте, в его связи не хватает одного электрона.', 'The atom is in place; its bond lacks one electron.')],
    ), { concepts: ['arch.electron-hole'] }),
  mcq('arch.exam.m03.e-hole-b', bi('В поле электроны и дырки кремния дрейфуют в разные стороны. Почему тогда их токи складываются, а не вычитаются?', 'In a field the electrons and holes of silicon drift in opposite directions. Why then do their currents add up rather than cancel?'),
    options(
      [bi('У них противоположные заряды', 'Their charges are opposite'), bi('Ток определяется переносом заряда. Электрон уносит минус к плюсу, дырка несёт плюс к минусу, и оба переносят заряд в одну сторону.', 'Current is the transfer of charge. An electron carries a minus towards the plus, a hole carries a plus towards the minus, and both transfer charge the same way.')],
      [bi('Не складываются: полный ток равен их разности', 'They do not: the total current is their difference'), bi('Если бы токи вычитались, чистый кремний с поровну электронами и дырками не проводил бы вообще, а он проводит.', 'If the currents cancelled, pure silicon with equal electrons and holes would not conduct at all, and it does.')],
      [bi('Потому что дырки быстрее электронов', 'Because holes are faster than electrons'), bi('Дырки как раз втрое медленнее: их подвижность 450 см²/(В·с), а у электронов 1400.', 'Holes are in fact three times slower: their mobility is 450 cm²/(V·s), and electrons have 1400.')],
    ), { concepts: ['arch.drift', 'arch.electron-hole'] }),
  { ...LED_RESISTOR_CALC, id: 'arch.exam.m03.e-calc-a' } as QuizItem,
  mcq('arch.exam.m03.e-calc-b', bi('Красный светодиод при 10 мА падает 1,8 В. От источника 3,3 В через резистор 150 Ом какой ток через него пойдёт?', 'A red LED drops 1.8 V at 10 mA. What current flows through it from a 3.3 V source through a 150 Ω resistor?'),
    options(
      [bi('10 мА', '10 mA'), bi('На резисторе 3,3 − 1,8 = 1,5 В, и ток 1,5 В / 150 Ом = 10 мА.', 'The resistor has 3.3 − 1.8 = 1.5 V, and the current is 1.5 V / 150 Ω = 10 mA.')],
      [bi('22 мА', '22 mA'), bi('3,3 В / 150 Ом — это ток без светодиода. Светодиод забирает себе 1,8 В.', '3.3 V / 150 Ω is the current without the LED. The LED takes 1.8 V for itself.')],
      [bi('12 мА', '12 mA'), bi('1,8 В / 150 Ом — это напряжение светодиода, поделённое на резистор, а на резисторе лежит разность, 1,5 В.', '1.8 V / 150 Ω divides the LED voltage by the resistor, while the resistor has the difference, 1.5 V.')],
    ), { concepts: ['arch.led'] }),
  mcq('arch.exam.m03.e-sheet-a', bi(`Откройте [даташит синего светодиода Kingbright WP7113QBC/D](${R.ledBlue.url}) и найдите его типичное прямое напряжение при 20 мА. Какой резистор нужен, чтобы от 5 В через него шло 20 мА?`, `Open the [datasheet of the Kingbright WP7113QBC/D blue LED](${R.ledBlue.url}) and find its typical forward voltage at 20 mA. What resistor gives 20 mA through it from 5 V?`),
    options(
      [bi('85 Ом', '85 Ω'), bi('Даташит даёт 3,3 В типично при 20 мА. На резисторе 5 − 3,3 = 1,7 В, и R = 1,7 В / 0,02 А = 85 Ом.', 'The datasheet gives 3.3 V typical at 20 mA. The resistor has 5 − 3.3 = 1.7 V, and R = 1.7 V / 0.02 A = 85 Ω.')],
      [bi('160 Ом', '160 Ω'), bi('Так вышло бы для красного светодиода на 1,8 В. У синего прямое напряжение больше, потому что шире запрещённая зона.', 'That would be for a red LED of 1.8 V. A blue one has a higher forward voltage, because its band gap is wider.')],
      [bi('50 Ом', '50 Ω'), bi('Это расчёт по максимальному напряжению 4,0 В. Резистор считают по типичному значению, а максимальное проверяют отдельно.', 'This uses the maximum voltage of 4.0 V. The resistor is worked out from the typical value, and the maximum is checked separately.')],
    ), { concepts: ['arch.led'] }),
  mcq('arch.exam.m03.e-sheet-b', bi(`Откройте [даташит зелёного светодиода Kingbright WP7113SGC](${R.ledGreen.url}) и найдите его типичное прямое напряжение при 20 мА. Какой резистор нужен, чтобы от 9 В через него шло 20 мА?`, `Open the [datasheet of the Kingbright WP7113SGC green LED](${R.ledGreen.url}) and find its typical forward voltage at 20 mA. What resistor gives 20 mA through it from 9 V?`),
    options(
      [bi('340 Ом', '340 Ω'), bi('Даташит даёт 2,2 В типично при 20 мА. На резисторе 9 − 2,2 = 6,8 В, и R = 6,8 В / 0,02 А = 340 Ом.', 'The datasheet gives 2.2 V typical at 20 mA. The resistor has 9 − 2.2 = 6.8 V, and R = 6.8 V / 0.02 A = 340 Ω.')],
      [bi('450 Ом', '450 Ω'), bi('9 В / 0,02 А — это резистор без светодиода.', '9 V / 0.02 A is the resistor without the LED.')],
      [bi('325 Ом', '325 Ω'), bi('Это расчёт по максимальному напряжению 2,5 В, а резистор считают по типичному.', 'This uses the maximum voltage of 2.5 V, while the resistor is worked out from the typical value.')],
    ), { concepts: ['arch.led'] }),
];

const quizTask = (id: string, pool: string, weight: number, extra: Partial<ExamTask> = {}): ExamTask => ({ id, weight, pool, kind: 'quiz', item: EXAM_QUIZ.find((q) => q.id === id)!, ...extra } as ExamTask);

export const EXAM_M03: Exam = {
  id: 'arch.exam.m03',
  block: 'arch',
  title: bi('Экзамен модуля 3', 'Module 3 exam'),
  intro: bi(
    'Экзамен проверяет, понимаете ли вы, что происходит внутри кремния и на p-n-переходе, и умеете ли применять это в цепи. Главное задание решается на макетной плате над списком заданий: подберите резистор так, чтобы зелёный светодиод получил свой ток, и проверка прочитает ток из решателя цепи. Одно задание выходит за рамки курса: его нужно решить по настоящему даташиту производителя. Задание на плате и задание о смещении перехода обязательны.',
    'The exam checks whether you understand what happens inside silicon and at a p-n junction, and whether you can apply it in a circuit. The main task is solved on the breadboard above the list of tasks: pick the resistor so that the green LED gets its current, and the check reads the current from the circuit solver. One task goes beyond the course: you solve it from a real manufacturer’s datasheet. The board task and the task on junction bias are required.'),
  minutes: 35,
  pass: 0.7,
  allowedDocs: ['kingbrightusa.com'],
  inTab: {
    widget: 'semi.breadboard',
    props: EXAM_BOARD,
    how: [
      bi('Задание на плате решается в блоке над списком заданий: нажмите на резистор и задайте ему номинал.', 'The board task is solved in the block above the list of tasks: tap the resistor and set its value.'),
      bi('Нажатие на светодиод показывает ток через него и напряжение на нём, как в уроке.', 'Tapping the LED shows the current through it and the voltage across it, as in the lesson.'),
      bi('Даташиты Kingbright открываются по ссылкам в тексте задания.', 'The Kingbright datasheets open from the links in the task text.'),
    ],
  },
  tasks: [
    {
      id: 'arch.exam.m03.e-board', weight: 30, critical: true, kind: 'real',
      real: {
        prompt: bi('На плате над заданиями зелёный светодиод подключён к 5 В через резистор. Подберите резистор так, чтобы через светодиод шло 15 мА ± 10 % и он не перегорел.', 'On the board above the tasks a green LED is connected to 5 V through a resistor. Pick the resistor so that the LED carries 15 mA ± 10 % and does not burn out.'),
        concepts: ['arch.led', 'arch.iv-curve'],
        goals: [{ id: 'led', on: 'semi-arch.m03.exam-led', label: bi('Через светодиод идёт от 13,5 до 16,5 мА, и он не перегорел', 'The LED carries 13.5 to 16.5 mA and has not burnt out'), check: { when: 'semi.parts[id=led1].i >= 0.0135 && semi.parts[id=led1].i <= 0.0165 && semi.parts[id=led1].burnt = false && semi.shorts = 0' } }],
        solution: bi('На зелёном светодиоде модели при 15 мА около 2,1 В, на резистор остаётся около 2,9 В, и R = 2,9 В / 0,015 А ≈ 190 Ом.', 'The model’s green LED has about 2.1 V at 15 mA, about 2.9 V is left for the resistor, and R = 2.9 V / 0.015 A ≈ 190 Ω.'),
      },
    },
    quizTask('arch.exam.m03.e-bias-a', 'bias', 20, { critical: true }),
    quizTask('arch.exam.m03.e-bias-b', 'bias', 20, { critical: true }),
    quizTask('arch.exam.m03.e-dope-a', 'dope', 15),
    quizTask('arch.exam.m03.e-dope-b', 'dope', 15),
    quizTask('arch.exam.m03.e-hole-a', 'hole', 10),
    quizTask('arch.exam.m03.e-hole-b', 'hole', 10),
    quizTask('arch.exam.m03.e-calc-a', 'calc', 15),
    quizTask('arch.exam.m03.e-calc-b', 'calc', 15),
    quizTask('arch.exam.m03.e-sheet-a', 'sheet', 10, { beyond: true }),
    quizTask('arch.exam.m03.e-sheet-b', 'sheet', 10, { beyond: true }),
  ],
  explain: [
    {
      id: 'arch.m03.x-burnt',
      prompt: bi('Новичок подключил красный светодиод прямо к источнику 3,3 В, и светодиод сразу перегорел, а светодиод с резистором 150 Ом светит много лет. Объясните, что происходит на p-n-переходе в обоих случаях и зачем нужен резистор.', 'A beginner connected a red LED straight to a 3.3 V source, and it burnt out at once, while an LED with a 150 Ω resistor shines for years. Explain what happens at the p-n junction in both cases and why the resistor is needed.'),
      keyPoints: [
        bi('Прямое смещение понижает барьер p-n-перехода, и ток растёт по экспоненте от напряжения: каждые 0,1 В умножают его в десятки раз.', 'Forward bias lowers the barrier of the p-n junction, and the current grows exponentially with the voltage: every 0.1 V multiplies it tens of times.'),
        bi('Без резистора на светодиод приходятся все 3,3 В вместо его 1,8–1,9 В, и ток получается во много раз больше допустимых 30 мА, переход перегревается и разрушается.', 'Without a resistor the LED gets the whole 3.3 V instead of its 1.8–1.9 V, the current is many times over the allowed 30 mA, and the junction overheats and is destroyed.'),
        bi('Резистор забирает лишнее напряжение: на нём 3,3 − 1,8 = 1,5 В, и по закону Ома ток 1,5 В / 150 Ом = 10 мА.', 'The resistor takes the extra voltage: it has 3.3 − 1.8 = 1.5 V, and by Ohm’s law the current is 1.5 V / 150 Ω = 10 mA.'),
        bi('Напряжение открытого светодиода почти не меняется с током, поэтому ток задаёт резистор, а не светодиод.', 'The voltage of an open LED hardly changes with the current, so the resistor sets the current, not the LED.'),
      ],
    },
  ],
};

