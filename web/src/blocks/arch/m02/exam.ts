// The exam of module 2 (arch.exam.m02), plan §6 module 2: the chip's power
// from the number of switchings, the voltage and the frequency (critical,
// 30), a divider built on the exam board in the tab (30), the time to the
// threshold through RC (20), the energy of a real chip input found in its
// datasheet (beyond, 10) and the laptop that heats more at a higher
// frequency (10, plus an "explain" question). Every pooled task has
// alternatives, so a retake draws another variant.

import { bi } from '../../../core/i18n';
import type { Exam, QuizItem, RealTask } from '../../../core/types';
import { EXAM_BOARD } from './boards';
import { calc, mcq, options } from './kit';

const P = (n: number, a: number, c: number, v: number, f: number) => n * a * c * v * v * f;
const powerHints = [bi('P = N · α · C · V² · f, все величины в единицах СИ.', 'P = N · α · C · V² · f, all quantities in SI units.')];

export const EXAM_POWER: QuizItem[] = [
  calc('arch.exam.m02.power-a', bi(
    'В кристалле 4 миллиарда узлов, и в каждом цикле переключаются 2 % из них. Ёмкость узла 0,5 фФ, питание 0,75 В, частота 2 ГГц. Какую мощность кристалл тратит на переключения? Ответ дайте в ваттах.',
    'A chip has 4 billion nodes, and 2 % of them switch in each cycle. The node capacitance is 0.5 fF, the supply 0.75 V and the frequency 2 GHz. What power does the chip spend on switching? Give the answer in watts.',
  ), P(4e9, 0.02, 0.5e-15, 0.75, 2e9), { concepts: ['arch.power', 'arch.switching-energy'], hints: powerHints, mistakes: [{ answer: 4e9 * 0.02 * 0.5e-15 * 0.75 * 2e9, why: bi('Напряжение нужно возвести в квадрат.', 'The voltage has to be squared.') }] }),
  calc('arch.exam.m02.power-b', bi(
    'В кристалле 500 миллионов узлов, и в каждом цикле переключается пятая часть из них. Ёмкость узла 1 фФ, питание 1 В, частота 1,5 ГГц. Какую мощность кристалл тратит на переключения? Ответ дайте в ваттах.',
    'A chip has 500 million nodes, and a fifth of them switch in each cycle. The node capacitance is 1 fF, the supply 1 V and the frequency 1.5 GHz. What power does the chip spend on switching? Give the answer in watts.',
  ), P(5e8, 0.2, 1e-15, 1, 1.5e9), { concepts: ['arch.power', 'arch.switching-energy'], hints: powerHints, mistakes: [{ answer: 5e8 * 1e-15 * 1.5e9, why: bi('Вы забыли долю узлов, которые переключаются в каждом цикле.', 'You left out the share of nodes that switch in each cycle.') }] }),
  calc('arch.exam.m02.power-c', bi(
    'В кристалле 3 миллиарда узлов, и в каждом цикле переключаются 5 % из них. Ёмкость узла 0,2 фФ, питание 0,9 В, частота 4 ГГц. Какую мощность кристалл тратит на переключения? Ответ дайте в ваттах.',
    'A chip has 3 billion nodes, and 5 % of them switch in each cycle. The node capacitance is 0.2 fF, the supply 0.9 V and the frequency 4 GHz. What power does the chip spend on switching? Give the answer in watts.',
  ), P(3e9, 0.05, 0.2e-15, 0.9, 4e9), { concepts: ['arch.power', 'arch.switching-energy'], hints: powerHints, mistakes: [{ answer: 3e9 * 0.05 * 0.2e-15 * 0.9 * 4e9, why: bi('Напряжение нужно возвести в квадрат.', 'The voltage has to be squared.') }] }),
];

export const EXAM_RC: QuizItem[] = [
  calc('arch.exam.m02.rc-a', bi(
    'Выход заряжает вход через сопротивление 2 кОм, ёмкость входа 0,5 пФ. Через сколько наносекунд напряжение на входе дойдёт до половины питания?',
    'An output charges an input through a resistance of 2 kΩ, and the input capacitance is 0.5 pF. After how many nanoseconds does the input voltage reach half the supply?',
  ), Math.LN2 * 2000 * 0.5e-12 * 1e9, { rel: 0.03, concepts: ['arch.rc-delay'], mistakes: [{ answer: 1, why: bi('Это RC, время до 63 % питания. До половины питания кривая доходит за 0,69 · RC.', 'This is RC, the time to 63 % of the supply. The curve reaches half the supply in 0.69 · RC.') }] }),
  calc('arch.exam.m02.rc-b', bi(
    'Выход заряжает вход через сопротивление 8 кОм, ёмкость входа 0,25 пФ. Через сколько наносекунд напряжение на входе дойдёт до половины питания?',
    'An output charges an input through a resistance of 8 kΩ, and the input capacitance is 0.25 pF. After how many nanoseconds does the input voltage reach half the supply?',
  ), Math.LN2 * 8000 * 0.25e-12 * 1e9, { rel: 0.03, concepts: ['arch.rc-delay'], mistakes: [{ answer: 2, why: bi('Это RC, время до 63 % питания. До половины питания кривая доходит за 0,69 · RC.', 'This is RC, the time to 63 % of the supply. The curve reaches half the supply in 0.69 · RC.') }] }),
];

const hc00 = (which: 'typ' | 'max'): QuizItem => calc(`arch.exam.m02.hc00-${which}`, bi(
  `Микросхема SN74HC00 компании Texas Instruments содержит четыре логических элемента. Найдите в её документации ${which === 'typ' ? 'типичную' : 'наибольшую'} входную ёмкость одного входа (в таблице электрических характеристик она обозначена Ci) и посчитайте, сколько энергии питание 5 В отдаёт за один цикл, когда этот вход заряжается до 5 В и разряжается обратно. Ответ дайте в пикоджоулях.`,
  `The Texas Instruments SN74HC00 chip holds four logic elements. Find in its datasheet the ${which === 'typ' ? 'typical' : 'maximum'} input capacitance of one input (in the table of electrical characteristics it is called Ci) and work out how much energy a 5 V supply gives per cycle as this input charges to 5 V and discharges back. Give the answer in picojoules.`,
), (which === 'typ' ? 3e-12 : 10e-12) * 25 * 1e12, {
  concepts: ['arch.switching-energy', 'arch.capacitance'],
  mistakes: [{ answer: (which === 'typ' ? 3e-12 : 10e-12) * 12.5 * 1e12, why: bi('Это ½CV², энергия, которая остаётся на входе. Питание за цикл отдаёт CV².', 'This is ½CV², the energy that stays on the input. The supply gives CV² per cycle.') }],
});
export const EXAM_BEYOND: QuizItem[] = [hc00('typ'), hc00('max')];

export const EXAM_LAPTOP = mcq('arch.exam.m02.laptop', bi(
  'Ноутбук снизил частоту процессора с 3 до 1,5 ГГц и одновременно понизил напряжение питания ядра с 1 до 0,8 В. Программа та же. Во сколько раз уменьшилась мощность, которую кристалл тратит на переключения?',
  'A laptop lowered the processor frequency from 3 to 1.5 GHz and at the same time lowered the core supply voltage from 1 to 0.8 V. The program is the same. By what factor did the power the chip spends on switching drop?',
), options(
  [bi('Примерно в 3,1 раза', 'About 3.1 times'), bi('Частота уменьшилась вдвое, а квадрат напряжения — в 1 / 0,64 ≈ 1,56 раза. Вместе: 2 · 1,56 ≈ 3,1.', 'The frequency halved, and the square of the voltage dropped by 1 / 0.64 ≈ 1.56. Together: 2 · 1.56 ≈ 3.1.')],
  [bi('Вдвое', 'By half'), bi('Вдвое мощность упала бы, если бы изменилась только частота. Напряжение тоже снизилось, и оно входит в квадрате.', 'The power would halve if only the frequency changed. The voltage dropped too, and it enters squared.')],
  [bi('Примерно в 2,5 раза', 'About 2.5 times'), bi('Так выходит, если напряжение не возводить в квадрат: 2 · 1,25 = 2,5. Но энергия цикла CV² зависит от квадрата напряжения.', 'That is what you get without squaring the voltage: 2 · 1.25 = 2.5. But the cycle energy CV² depends on the square of the voltage.')],
  [bi('Не изменилась: программа та же', 'It did not change: the program is the same'), bi('За секунду происходит вдвое меньше переключений, и каждое стоит меньше, поэтому мощность падает.', 'There are half as many switchings per second, and each costs less, so the power drops.')],
), { concepts: ['arch.power', 'arch.switching-energy'], slot: 3 });

const divider = (id: string, target: number, ru: string, en: string): RealTask => ({
  prompt: bi(
    `На плате экзамена над заданиями собран делитель от батареи на 5 В. Измените его так, чтобы на выходе B4 было ${ru} В с точностью 3 %. Подойдёт любая схема, которая даёт это напряжение без короткого замыкания.`,
    `The exam board above the tasks holds a divider from a 5 V battery. Change it so that the output B4 has ${en} V within 3 %. Any circuit that gives this voltage without a short circuit will do.`,
  ),
  concepts: ['arch.voltage', 'arch.resistance', 'arch.kirchhoff'],
  goals: [{
    id,
    label: bi(`На выходе ${ru} В ±3 %, короткого замыкания нет`, `The output is ${en} V ±3 %, with no short circuit`),
    on: 'bench',
    check: { when: `semi.nodes[label=out].v >= ${(target * 0.97).toFixed(4)} && semi.nodes[label=out].v <= ${(target * 1.03).toFixed(4)} && semi.shorts = 0` },
  }],
  solution: bi(
    `Напряжение на нижнем резисторе делителя равно 5 В · R₂ / (R₁ + R₂). Например, для ${ru} В подходят R₁ = ${target === 2 ? '3' : '7'} кОм и R₂ = ${target === 2 ? '2' : '3'} кОм.`,
    `The voltage across the lower resistor of the divider is 5 V · R₂ / (R₁ + R₂). For ${en} V, for example, R₁ = ${target === 2 ? '3' : '7'} kΩ and R₂ = ${target === 2 ? '2' : '3'} kΩ work.`,
  ),
});

export const EXAM_DIVIDERS: RealTask[] = [divider('v20', 2, '2', '2'), divider('v15', 1.5, '1,5', '1.5')];

export const EXAM_M02: Exam = {
  id: 'arch.exam.m02',
  block: 'arch',
  title: bi('Экзамен модуля 2: электричество, из которого сделаны вычисления', 'Module 2 exam: the electricity computing is made of'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы считать мощность кристалла и время зарядки входа, собирать делитель напряжения на плате и объяснять, почему на большей частоте кристалл греется сильнее. Задание о мощности обязательное: без него экзамен не засчитывается, даже если остальные задания решены. Одно задание требует найти число в документации настоящей микросхемы; документация Texas Instruments открыта. В расчётах можно писать десятичную запятую или точку.',
    'The exam checks whether you can work out a chip’s power and the charging time of an input, build a voltage divider on a board and explain why a chip heats up more at a higher frequency. The power task is required: without it the exam does not count, even if the other tasks are solved. One task asks you to find a number in the datasheet of a real chip; the Texas Instruments documentation is open. In calculations you may type a decimal comma or point.',
  ),
  minutes: 40,
  pass: 0.7,
  allowedDocs: ['www.ti.com'],
  tasks: [
    ...EXAM_POWER.map((item, i) => ({ id: `power-${i}`, weight: 30, critical: true, pool: 'power', kind: 'quiz' as const, item })),
    ...EXAM_DIVIDERS.map((real, i) => ({ id: `divider-${i}`, weight: 30, pool: 'divider', kind: 'real' as const, real })),
    ...EXAM_RC.map((item, i) => ({ id: `rc-${i}`, weight: 20, pool: 'rc', kind: 'quiz' as const, item })),
    ...EXAM_BEYOND.map((item, i) => ({ id: `beyond-${i}`, weight: 10, beyond: true, pool: 'beyond', kind: 'quiz' as const, item })),
    { id: 'laptop', weight: 10, kind: 'quiz', item: EXAM_LAPTOP },
  ],
  inTab: {
    widget: 'semi.breadboard',
    props: EXAM_BOARD,
    how: [
      bi('Плата экзамена открыта на этой же странице, ниже заданий. Нажмите на резистор, чтобы открыть его карточку и ввести новое сопротивление, или поставьте новые детали кнопками «Добавить деталь».', 'The exam board is open right on this page, below the tasks. Tap a resistor to open its card and type a new resistance, or place new parts with the “Add a part” buttons.'),
      bi('Нажмите на точку B4, чтобы увидеть напряжение на выходе. Проверка читает напряжение, которое посчитал решатель цепи, когда вы сдаёте экзамен.', 'Tap the point B4 to see the output voltage. The check reads the voltage the circuit solver computed when you hand in the exam.'),
    ],
  },
  explain: [
    {
      id: 'laptop-heat',
      prompt: bi('Инженер спрашивает, почему его ноутбук греется сильнее на большей частоте, если программа та же. Объясните ему.', 'An engineer asks why his laptop heats up more at a higher frequency if the program is the same. Explain it to him.'),
      keyPoints: [
        bi('Каждое переключение узла заряжает его ёмкость от питания, и один цикл стоит энергии CV², которая превращается в тепло.', 'Each switching of a node charges its capacitance from the supply, and one cycle costs an energy of CV², which turns into heat.'),
        bi('На большей частоте те же переключения происходят чаще, поэтому энергии за секунду, то есть мощности, тратится больше.', 'At a higher frequency the same switchings happen more often, so more energy is spent per second, that is, more power.'),
        bi('Мощность на переключения равна N · α · C · V² · f и растёт пропорционально частоте.', 'The switching power equals N · α · C · V² · f and grows in proportion to the frequency.'),
        bi('На большей частоте обычно нужно и большее напряжение, а оно входит в мощность в квадрате, поэтому нагрев растёт быстрее частоты.', 'A higher frequency usually needs a higher voltage too, and it enters the power squared, so the heating grows faster than the frequency.'),
      ],
    },
  ],
};

export const M02_EXAM_QUIZ: QuizItem[] = [...EXAM_POWER, ...EXAM_RC, ...EXAM_BEYOND, EXAM_LAPTOP];
