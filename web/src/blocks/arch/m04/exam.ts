// The exam of module 4 (arch.exam.m04): a complex CMOS gate from transistors
// in the circuit editor, drawn from a pool of three (AOI22, OAI21, inverted
// majority; critical, 40), the region of a transistor from its voltages
// (critical, 15), dynamic power (15), the network rule (10), the end of
// Dennard scaling (10) and a question beyond the course from Dennard's paper
// (10), plus an "explain" question. The quiz tasks have alternatives in
// pools, so a retake draws another variant.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import type { LogicEditorProps } from '../../../engine/logic/editor/widget';
import { mcq, options } from '../../csintro/shared';
import { AOI22_START, NMAJ_START, OAI21_START } from './logic-specs';
import { DENNARD_END, NAND_BUG, POWER_CALC } from './quiz';
import { R } from './refs';

const SWITCH_PALETTE = ['pmos', 'nmos', 'power', 'ground'];
const ed = (id: string, spec: string, start: LogicEditorProps['start'], task: LogicEditorProps['task']): LogicEditorProps => ({ id, spec, start, task, mode: 'switch', palette: SWITCH_PALETTE, noDemo: true });

export const EXAM_EDITORS: Record<string, LogicEditorProps> = {
  'arch.exam.m04.e-aoi22': ed('arch.m04.exam-aoi22', 'arch.m04.aoi22', AOI22_START, bi('Соберите из транзисторов вентиль y = НЕ ((a И b) ИЛИ (c И d)). Для каждого сочетания входов выход должен быть соединён ровно с одной шиной.', 'Build the gate y = NOT ((a AND b) OR (c AND d)) from transistors. For every combination of inputs the output must be joined to exactly one rail.')),
  'arch.exam.m04.e-oai21': ed('arch.m04.exam-oai21', 'arch.m04.oai21', OAI21_START, bi('Соберите из транзисторов вентиль y = НЕ ((a ИЛИ b) И c). Для каждого сочетания входов выход должен быть соединён ровно с одной шиной.', 'Build the gate y = NOT ((a OR b) AND c) from transistors. For every combination of inputs the output must be joined to exactly one rail.')),
  'arch.exam.m04.e-nmaj': ed('arch.m04.exam-nmaj', 'arch.m04.nmaj', NMAJ_START, bi('Соберите из транзисторов инверсию большинства: y = 0, когда хотя бы два из трёх входов в единице. Для каждого сочетания входов выход должен быть соединён ровно с одной шиной.', 'Build the inverted majority from transistors: y = 0 when at least two of the three inputs are 1. For every combination of inputs the output must be joined to exactly one rail.')),
};

const SOLUTIONS: Record<string, [string, string]> = {
  'arch.exam.m04.e-aoi22': ['Стягивающая сеть: две пары последовательных nMOS (a с b и c с d), соединённые параллельно. Подтягивающая сеть — дополнение: pMOS a и b параллельно, pMOS c и d параллельно, и эти две пары последовательно. Всего восемь транзисторов.', 'Pull-down network: two pairs of nMOS in series (a with b and c with d), joined in parallel. The pull-up network is the complement: pMOS a and b in parallel, pMOS c and d in parallel, and these two pairs in series. Eight transistors in all.'],
  'arch.exam.m04.e-oai21': ['Стягивающая сеть: nMOS a и b параллельно, и эта пара последовательно с nMOS c. Подтягивающая сеть: pMOS a и b последовательно, и эта цепочка параллельно с pMOS c. Всего шесть транзисторов.', 'Pull-down network: nMOS a and b in parallel, and that pair in series with nMOS c. Pull-up network: pMOS a and b in series, and that chain in parallel with pMOS c. Six transistors in all.'],
  'arch.exam.m04.e-nmaj': ['Стягивающая сеть: три последовательные пары nMOS (a с b, a с c, b с c), соединённые параллельно. Подтягивающая сеть — дополнение: три параллельные пары pMOS (a или b, a или c, b или c), соединённые последовательно. Всего двенадцать транзисторов.', 'Pull-down network: three series pairs of nMOS (a with b, a with c, b with c), joined in parallel. The pull-up network is the complement: three parallel pairs of pMOS (a or b, a or c, b or c), joined in series. Twelve transistors in all.'],
};

export const EXAM_QUIZ: QuizItem[] = [
  mcq('arch.exam.m04.e-region-a', bi('У nMOS порог 0,4 В. Затвор на 1,0 В, сток на 0,2 В. В каком он режиме?', 'An nMOS has a threshold of 0.4 V. The gate is at 1.0 V and the drain at 0.2 V. What region is it in?'),
    options(
      [bi('В линейной области', 'In the linear region'), bi('Затвор выше порога на 0,6 В, а сток ниже этих 0,6 В, поэтому канал цел до самого стока.', 'The gate is 0.6 V above the threshold, and the drain is below those 0.6 V, so the channel is whole right up to the drain.')],
      [bi('В насыщении', 'In saturation'), bi('Насыщение наступило бы при стоке выше 0,6 В. Здесь сток на 0,2 В.', 'Saturation would need a drain above 0.6 V. Here the drain is at 0.2 V.')],
      [bi('В отсечке', 'In cutoff'), bi('Затвор выше порога, и канал есть.', 'The gate is above the threshold, and there is a channel.')],
    ), { concepts: ['arch.mosfet-regions'] }),
  mcq('arch.exam.m04.e-region-b', bi('У pMOS исток на питании 1,2 В, порог по модулю 0,4 В. Затвор на 1,0 В, сток на 0 В. В каком он режиме?', 'A pMOS has its source on a 1.2 V supply and a threshold magnitude of 0.4 V. The gate is at 1.0 V and the drain at 0 V. What region is it in?'),
    options(
      [bi('В отсечке', 'In cutoff'), bi('Затвор ниже истока всего на 0,2 В, меньше порога, и канала нет, какое бы напряжение ни было на стоке.', 'The gate is only 0.2 V below the source, less than the threshold, and there is no channel whatever the drain voltage.')],
      [bi('В насыщении', 'In saturation'), bi('Сток далеко от истока, но без канала пережимать нечего: сначала затвор должен опуститься ниже истока больше чем на порог.', 'The drain is far from the source, but without a channel there is nothing to pinch off: first the gate must go more than a threshold below the source.')],
      [bi('В линейной области', 'In the linear region'), bi('Линейная область требует канала, а его нет: затвору не хватает 0,2 В до порога.', 'The linear region needs a channel, and there is none: the gate is 0.2 V short of the threshold.')],
    ), { concepts: ['arch.mosfet-regions', 'arch.pmos'] }),
  { ...POWER_CALC, id: 'arch.exam.m04.e-power-a' } as QuizItem,
  mcq('arch.exam.m04.e-power-b', bi('Напряжение питания кристалла снизили с 1,2 до 0,9 В, а частоту оставили прежней. Во сколько раз упала динамическая мощность?', 'A chip’s supply voltage was lowered from 1.2 to 0.9 V while the frequency stayed the same. By how many times did the dynamic power fall?'),
    options(
      [bi('Примерно в 1,8 раза', 'About 1.8 times'), bi('Мощность пропорциональна квадрату напряжения: (1,2 / 0,9)² ≈ 1,78.', 'The power is proportional to the square of the voltage: (1.2 / 0.9)² ≈ 1.78.')],
      [bi('Примерно в 1,3 раза', 'About 1.3 times'), bi('1,2 / 0,9 ≈ 1,33 — это отношение напряжений, а мощность зависит от квадрата напряжения.', '1.2 / 0.9 ≈ 1.33 is the ratio of the voltages, while the power depends on the square of the voltage.')],
      [bi('Не изменилась, потому что частота та же', 'It did not change, because the frequency is the same'), bi('Частота — только один из множителей α·C·V²·f; квадрат напряжения упал.', 'The frequency is only one of the factors of α·C·V²·f; the square of the voltage fell.')],
    ), { concepts: ['arch.dynamic-power'] }),
  { ...NAND_BUG, id: 'arch.exam.m04.e-net-a' } as QuizItem,
  mcq('arch.exam.m04.e-net-b', bi('В стягивающей сети вентиля nMOS входов a и b стоят параллельно. Как должны стоять pMOS этих входов в подтягивающей сети?', 'In a gate’s pull-down network the nMOS of inputs a and b are in parallel. How must the pMOS of these inputs stand in the pull-up network?'),
    options(
      [bi('Последовательно', 'In series'), bi('Правило дополнения: параллельное в одной сети становится последовательным в другой, иначе при одной единице проводили бы обе сети.', 'The rule of complements: parallel in one network becomes series in the other; otherwise with a single 1 both networks would conduct.')],
      [bi('Тоже параллельно', 'Also in parallel'), bi('Тогда при a = 1, b = 0 открыты nMOS a и pMOS b, и от питания к земле появляется путь.', 'Then at a = 1, b = 0 the nMOS of a and the pMOS of b are on, and a path from the supply to ground appears.')],
      [bi('Их можно не ставить: хватит подтягивающего резистора', 'They can be left out: a pull-up resistor will do'), bi('С резистором вентиль уже не КМОП: пока nMOS открыт, через резистор постоянно течёт ток.', 'With a resistor the gate is no longer CMOS: while an nMOS is on, current keeps flowing through the resistor.')],
    ), { concepts: ['arch.pull-up-pull-down'] }),
  { ...DENNARD_END, id: 'arch.exam.m04.e-end-a' } as QuizItem,
  mcq('arch.exam.m04.e-end-b', bi('Почему порог транзистора нельзя снижать вместе с напряжением питания без конца?', 'Why can the transistor threshold not be lowered together with the supply voltage without end?'),
    options(
      [bi('Ниже порога ток падает не круче чем вдесятеро на 60 мВ, и закрытые транзисторы начинают течь', 'Below the threshold the current falls no faster than tenfold per 60 mV, and closed transistors start to leak'), bi('Эти 60 мВ задаёт тепловое движение электронов при комнатной температуре, и уменьшение транзистора их не меняет.', 'These 60 mV are set by the thermal motion of electrons at room temperature, and shrinking the transistor does not change them.')],
      [bi('Порог задан шириной запрещённой зоны кремния и не меняется', 'The threshold is set by the band gap of silicon and cannot change'), bi('Порог меняют легированием и толщиной оксида. Предел ставит утечка закрытого транзистора.', 'The threshold is changed by doping and by the oxide thickness. The limit is set by the leakage of a closed transistor.')],
      [bi('При низком пороге транзистор перестаёт открываться', 'With a low threshold the transistor stops turning on'), bi('Наоборот, с низким порогом он открывается легче, а плохо закрывается.', 'On the contrary, with a low threshold it turns on more easily and turns off poorly.')],
    ), { concepts: ['arch.static-power', 'arch.threshold-voltage', 'arch.dennard-scaling'] }),
  mcq('arch.exam.m04.e-beyond-a', bi(`Этого не было в курсе. Откройте [статью Деннарда и соавторов 1974 года](${R.dennard.url}) и найдите таблицу I на странице 265. Во сколько раз меняется задержка одной схемы (VC/I), если все размеры и напряжение уменьшить в κ раз?`, `This was not in the course. Open [the 1974 paper by Dennard and co-authors](${R.dennard.url}) and find Table I on page 265. By what factor does the delay time of one circuit (VC/I) change if all dimensions and the voltage are reduced κ times?`),
    options(
      [bi('Уменьшается в κ раз (1/κ)', 'It shrinks κ times (1/κ)'), bi('V падает в κ раз, C в κ раз, I в κ раз, и VC/I = (1/κ)(1/κ)/(1/κ) = 1/κ.', 'V falls κ times, C κ times and I κ times, so VC/I = (1/κ)(1/κ)/(1/κ) = 1/κ.')],
      [bi('Уменьшается в κ² раз (1/κ²)', 'It shrinks κ² times (1/κ²)'), bi('1/κ² в таблице у мощности одной схемы, VI, а не у задержки.', 'In the table 1/κ² belongs to the power of one circuit, VI, not to the delay.')],
      [bi('Не меняется (1)', 'It does not change (1)'), bi('1 в таблице I у плотности мощности VI/A.', 'In Table I the factor 1 belongs to the power density VI/A.')],
    ), { concepts: ['arch.dennard-scaling'] }),
  mcq('arch.exam.m04.e-beyond-b', bi(`Этого не было в курсе. Откройте [статью Деннарда и соавторов 1974 года](${R.dennard.url}) и найдите таблицу I на странице 265. Как меняется концентрация легирующей примеси Na при уменьшении размеров в κ раз?`, `This was not in the course. Open [the 1974 paper by Dennard and co-authors](${R.dennard.url}) and find Table I on page 265. How does the doping concentration Na change when the dimensions are reduced κ times?`),
    options(
      [bi('Растёт в κ раз', 'It grows κ times'), bi('В таблице у Na множитель κ: примесь нужна гуще, чтобы обеднённые области сжались вместе с транзистором.', 'In the table Na has the factor κ: the doping must be denser so that the depletion regions shrink together with the transistor.')],
      [bi('Падает в κ раз', 'It falls κ times'), bi('1/κ в таблице у размеров, напряжения, тока и ёмкости, а у легирования обратный множитель.', 'In the table 1/κ belongs to the dimensions, voltage, current and capacitance, while doping has the inverse factor.')],
      [bi('Не меняется', 'It does not change'), bi('Неизменной в таблице I остаётся только плотность мощности.', 'In Table I only the power density stays unchanged.')],
    ), { concepts: ['arch.dennard-scaling', 'arch.doping'] }),
];

const quizTask = (id: string, pool: string, weight: number, extra: Partial<ExamTask> = {}): ExamTask => ({ id, weight, pool, kind: 'quiz', item: EXAM_QUIZ.find((q) => q.id === id)!, ...extra } as ExamTask);

const gateTask = (id: string): ExamTask => ({
  id, weight: 40, critical: true, pool: 'gate', kind: 'real',
  real: {
    prompt: EXAM_EDITORS[id].task!,
    concepts: ['arch.cmos-nand-nor', 'arch.pull-up-pull-down'],
    goals: [{ id: 'gate', label: bi('Схема прошла проверку: выход правильный при каждом сочетании входов, пути от питания к земле нет, и выход не висит.', 'The circuit passed the check: the output is right for every combination of inputs, there is no path from the supply to ground, and the output does not float.'), on: EXAM_EDITORS[id].id, check: { when: `logic.passed has '${EXAM_EDITORS[id].spec}'` } }],
    solution: bi(...SOLUTIONS[id]),
  },
} as ExamTask);

export const EXAM_M04: Exam = {
  id: 'arch.exam.m04',
  block: 'arch',
  title: bi('Экзамен модуля 4', 'Module 4 exam'),
  intro: bi(
    'Экзамен проверяет, понимаете ли вы, как работает МОП-транзистор и как из транзисторов строят вентили, и умеете ли объяснить, почему частоты перестали расти. Главное задание решается в редакторе схем над списком заданий: соберите сложный вентиль из nMOS и pMOS, а проверка переберёт все сочетания входов.',
    'The exam checks whether you understand how a MOS transistor works and how gates are built from transistors, and whether you can explain why frequencies stopped growing. The main task is solved in the circuit editor above the list of tasks: build a complex gate from nMOS and pMOS, and the check goes through every combination of inputs.'),
  minutes: 40,
  pass: 0.7,
  allowedDocs: ['auburn.edu'],
  inTab: { widget: 'logic.exam', props: { editors: EXAM_EDITORS } },
  tasks: [
    gateTask('arch.exam.m04.e-aoi22'),
    gateTask('arch.exam.m04.e-oai21'),
    gateTask('arch.exam.m04.e-nmaj'),
    quizTask('arch.exam.m04.e-region-a', 'region', 15, { critical: true }),
    quizTask('arch.exam.m04.e-region-b', 'region', 15, { critical: true }),
    quizTask('arch.exam.m04.e-power-a', 'power', 15),
    quizTask('arch.exam.m04.e-power-b', 'power', 15),
    quizTask('arch.exam.m04.e-net-a', 'net', 10),
    quizTask('arch.exam.m04.e-net-b', 'net', 10),
    quizTask('arch.exam.m04.e-end-a', 'end', 10),
    quizTask('arch.exam.m04.e-end-b', 'end', 10),
    quizTask('arch.exam.m04.e-beyond-a', 'beyond', 10, { beyond: true }),
    quizTask('arch.exam.m04.e-beyond-b', 'beyond', 10, { beyond: true }),
  ],
  explain: [
    {
      id: 'arch.m04.x-frequency',
      prompt: bi('Аналитик отдела закупок спрашивает, почему частота процессоров с середины 2000-х почти не растёт, хотя транзисторов на кристалле становится всё больше. Объясните ему, что случилось.', 'A purchasing analyst asks why processor frequency has hardly grown since the mid-2000s, although chips hold more and more transistors. Explain to him what happened.'),
      keyPoints: [
        bi('Каждое переключение перезаряжает ёмкость, и динамическая мощность равна α·C·V²·f: она растёт с частотой и с квадратом напряжения.', 'Each switching recharges a capacitance, and the dynamic power is α·C·V²·f: it grows with the frequency and with the square of the voltage.'),
        bi('По правилу Деннарда при уменьшении размеров и напряжения в κ раз мощность вентиля падает в κ², а плотность мощности не меняется, поэтому частоту поднимали без роста нагрева.', 'By Dennard’s rule, when dimensions and voltage shrink κ times, the gate power falls κ² times and the power density stays the same, so the frequency was raised without more heating.'),
        bi('Напряжение перестало снижаться, потому что порог нельзя опустить без роста утечки закрытых транзисторов.', 'The voltage stopped going down, because the threshold cannot be lowered without more leakage from closed transistors.'),
        bi('При застывшем напряжении рост частоты и числа транзисторов поднимает плотность мощности, а тепло, которое можно отвести с кристалла, ограничено; поэтому новые транзисторы идут на ядра и блоки, а не на частоту.', 'With the voltage frozen, a higher frequency and more transistors raise the power density, while the heat that can be carried off the chip is limited; so new transistors go into cores and units rather than frequency.'),
      ],
    },
  ],
};
