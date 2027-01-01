// The lab of module 4 (arch.m04.lab-cmos): a small gate library from
// transistors in the switch mode of the logic engine, ending with the
// AND-OR-INVERT gate; and the final lesson (arch.m04.final) with a recap and a
// module quiz of five items of three kinds.

import { bi } from '../../../core/i18n';
import type { Lesson, MatchItem, OrderItem, QuizItem, Section } from '../../../core/types';
import type { LogicEditorProps } from '../../../engine/logic/editor/widget';
import { mcq, options, quiz, text } from '../../csintro/shared';
import { AOI21_START, NAND2_START } from './logic-specs';
import { DENNARD_END, NAND_PREDICT, POWER_CALC } from './quiz';
import { both, R } from './refs';

const SWITCH_PALETTE = ['pmos', 'nmos', 'power', 'ground'];
const editor = (id: string, props: LogicEditorProps): Section => ({ id, kind: 'widget', step: 'practice', widget: 'logic.editor', props } as Section);

export const LAB_NAND: LogicEditorProps = {
  id: 'arch.m04.lab-nand2',
  spec: 'arch.m04.nand2',
  start: NAND2_START,
  mode: 'switch',
  palette: SWITCH_PALETTE,
  noDemo: true,
  task: bi('Соберите НЕ-И на два входа по памяти: nMOS последовательно к земле, pMOS параллельно к питанию.', 'Build a two-input NAND from memory: nMOS in series to ground, pMOS in parallel to the supply.'),
};

export const LAB_AOI: LogicEditorProps = {
  id: 'arch.m04.lab-aoi21',
  spec: 'arch.m04.aoi21',
  start: AOI21_START,
  mode: 'switch',
  palette: SWITCH_PALETTE,
  noDemo: true,
  task: bi('Соберите И-ИЛИ-НЕ: y = НЕ ((a И b) ИЛИ c). Начните со стягивающей сети: выход уходит в землю, когда a и b обе в единице или когда c в единице. Затем выведите подтягивающую сеть по правилу дополнения.', 'Build an AND-OR-INVERT: y = NOT ((a AND b) OR c). Start with the pull-down network: the output goes to ground when a and b are both 1 or when c is 1. Then derive the pull-up network by the rule of complements.'),
};

export const LAB_QUIZ: QuizItem[] = [mcq('arch.m04.qlab-aoi', bi('Сколько транзисторов в вашем вентиле И-ИЛИ-НЕ, и сколько понадобилось бы, если собрать ту же функцию из отдельных вентилей НЕ-И, НЕ-ИЛИ и инверторов?', 'How many transistors are in your AND-OR-INVERT gate, and how many would the same function take if built from separate NAND gates, NOR gates and inverters?'),
  options(
    [bi('Шесть в сложном вентиле и десять в отдельных', 'Six in the complex gate and ten in separate ones'), bi('Отдельно нужно НЕ-И для a и b (4), инвертор, чтобы получить И (2), и НЕ-ИЛИ с c (4). Один сложный вентиль делает то же шестью транзисторами.', 'Separately you need a NAND for a and b (4), an inverter to get AND (2) and a NOR with c (4). One complex gate does the same with six transistors.')],
    [bi('Шесть в сложном вентиле и шесть в отдельных', 'Six in the complex gate and six in separate ones'), bi('Из отдельных вентилей без инверсии не обойтись: И требует НЕ-И и инвертор.', 'Separate gates cannot do without inversion: AND needs a NAND and an inverter.')],
    [bi('Двенадцать в сложном вентиле и шесть в отдельных', 'Twelve in the complex gate and six in separate ones'), bi('Сложный вентиль как раз экономнее: по одному nMOS и одному pMOS на вход.', 'The complex gate is the thrifty one: one nMOS and one pMOS per input.')],
  ), { concepts: ['arch.cmos-nand-nor', 'arch.pull-up-pull-down'] })];

export const LAB: Lesson = {
  id: 'arch.m04.lab-cmos',
  block: 'arch',
  title: bi('Лабораторная: библиотека вентилей на транзисторах', 'Lab: a gate library from transistors'),
  summary: bi(
    'Библиотека вентилей — набор готовых схем, из которых конструкторы собирают кристалл. В лабораторной вы собираете её начало из nMOS и pMOS: НЕ-И по памяти и сложный вентиль И-ИЛИ-НЕ, который делает за один каскад то, на что отдельным вентилям нужно три. Проверка перебирает все сочетания входов, ищет пути от питания к земле и висящий выход и сравнивает число ваших транзисторов с эталоном.',
    'A gate library is a set of ready circuits that designers build a chip from. In the lab you build its beginning from nMOS and pMOS: a NAND from memory and the complex AND-OR-INVERT gate, which does in one stage what separate gates need three for. The check goes through every combination of inputs, looks for paths from the supply to ground and for a floating output, and compares the number of your transistors with the reference.'),
  introduces: [],
  uses: ['arch.nmos', 'arch.pmos', 'arch.cmos-inverter', 'arch.cmos-nand-nor', 'arch.pull-up-pull-down'],
  tier: 'core',
  minutes: 30,
  sources: both(R.harrisCircuits, R.harrisIntro),
  sections: [
    text('task',
      'Начните с НЕ-И на два входа: его вы видели в показе урока 4.4, а теперь соберите сами, без подсказки. Когда проверка пройдёт, она скажет, сколько транзисторов в вашей схеме и сколько в эталонной.',
      'Start with a two-input NAND: you saw it in the demo of lesson 4.4, and now build it yourself, without a hint. When the check passes, it tells you how many transistors your circuit has and how many the reference one has.',
      'practice'),
    editor('nand2', LAB_NAND),
    text('aoi',
      'Сложный вентиль строят тем же правилом, что и НЕ-И. Функцию y = НЕ ((a И b) ИЛИ c) читают так: выход уходит в землю, если в единице a и b вместе или c. «И» в стягивающей сети значит последовательное соединение, «ИЛИ» — параллельное. Значит, nMOS входов a и b стоят друг за другом, а nMOS входа c стоит параллельно этой паре. Подтягивающая сеть получается заменой: pMOS входов a и b параллельно, и эта пара последовательно с pMOS входа c.',
      'A complex gate is built by the same rule as a NAND. The function y = NOT ((a AND b) OR c) reads like this: the output goes to ground if a and b are 1 together or if c is 1. “AND” in the pull-down network means a series connection, “OR” a parallel one. So the nMOS of inputs a and b stand one after the other, and the nMOS of input c stands in parallel with that pair. The pull-up network follows by swapping: the pMOS of inputs a and b in parallel, and that pair in series with the pMOS of input c.',
      'explain'),
    editor('aoi21', LAB_AOI),
    quiz('check', LAB_QUIZ.map((q) => q.id)),
  ],
};

// ── final ──

export const FINAL_ORDER: OrderItem = {
  id: 'arch.m04.qf-order',
  kind: 'order',
  prompt: bi('Расставьте по порядку, что происходит в nMOS, когда напряжение затвора поднимают от нуля, а на стоке держат 1,5 В.', 'Put in order what happens in an nMOS when the gate voltage is raised from zero while the drain is held at 1.5 V.'),
  steps: [
    { id: 'push', text: bi('Плюс на затворе отталкивает дырки от поверхности', 'The plus on the gate pushes the holes away from the surface') },
    { id: 'depl', text: bi('Под оксидом открывается обеднённая область с ионами бора', 'A depletion region with boron ions opens under the oxide') },
    { id: 'inv', text: bi('У порога электронов у поверхности становится столько же, сколько было дырок', 'At the threshold the surface holds as many electrons as there were holes') },
    { id: 'flow', text: bi('Электроны текут по каналу от истока к стоку', 'Electrons flow along the channel from the source to the drain') },
    { id: 'pinch', text: bi('Канал у стока пережат, и ток стока задаёт затвор', 'The channel is pinched off at the drain, and the gate sets the drain current') },
  ],
  concepts: ['arch.mos-capacitor', 'arch.threshold-voltage', 'arch.mosfet-regions'],
};

export const FINAL_MATCH: MatchItem = {
  id: 'arch.m04.qf-match',
  kind: 'match',
  prompt: bi('Сопоставьте форму транзистора с тем, как его затвор охватывает канал.', 'Match each shape of transistor with how its gate covers the channel.'),
  pairs: [
    { left: bi('Планарный транзистор', 'Planar transistor'), right: bi('Затвор лежит на канале сверху', 'The gate lies on the channel from above') },
    { left: bi('FinFET', 'FinFET'), right: bi('Затвор обнимает ребро с трёх сторон', 'The gate wraps the fin on three sides') },
    { left: bi('GAA', 'GAA'), right: bi('Затвор окружает каждый нанолист со всех сторон', 'The gate surrounds each nanosheet on all sides') },
    { left: bi('CFET', 'CFET'), right: bi('nMOS стоит над pMOS под общим затвором', 'The nMOS stands above the pMOS under a shared gate') },
  ],
  concepts: ['arch.finfet', 'arch.gaa', 'arch.cfet'],
} as MatchItem;

export const FINAL_QUIZ: QuizItem[] = [
  FINAL_ORDER,
  { ...NAND_PREDICT, id: 'arch.m04.qf-nand' } as QuizItem,
  { ...POWER_CALC, id: 'arch.m04.qf-power' } as QuizItem,
  { ...DENNARD_END, id: 'arch.m04.qf-end' } as QuizItem,
  FINAL_MATCH,
];

export const FINAL: Lesson = {
  id: 'arch.m04.final',
  block: 'arch',
  title: bi('Итог модуля 4', 'Module 4 summary'),
  summary: bi('Квиз по всему модулю проверяет, понимаете ли вы, как затвор собирает канал, в каком режиме работает транзистор, как из nMOS и pMOS получаются вентили и почему частоты перестали расти.', 'A quiz on the whole module checks whether you understand how the gate gathers a channel, what region a transistor works in, how gates come from nMOS and pMOS and why frequencies stopped growing.'),
  introduces: [],
  uses: ['arch.mos-capacitor', 'arch.threshold-voltage', 'arch.mosfet-regions', 'arch.nmos', 'arch.pmos', 'arch.cmos-inverter', 'arch.cmos-nand-nor', 'arch.pull-up-pull-down', 'arch.dynamic-power', 'arch.dennard-scaling', 'arch.finfet', 'arch.gaa', 'arch.cfet'],
  tier: 'core',
  minutes: 15,
  sources: both(R.harrisTheory, R.harrisPower, R.dennard, R.horowitz),
  sections: [
    text('recap',
      'В этом модуле вы прошли от МОП-конденсатора до транзисторов 2025 года. Затвор, отделённый от кремния оксидом, не пропускает ток, но своим полем собирает у поверхности электроны, и выше порога из них складывается канал. Напряжение стока гонит электроны по каналу, и транзистор проходит отсечку, линейную область и насыщение. Пара из nMOS и pMOS даёт инвертор, который в покое почти не тратит энергию, а последовательные и параллельные сети дают НЕ-И, НЕ-ИЛИ и сложные вентили. Каждое переключение стоит C·V², и пока напряжение снижали вместе с размерами, частота росла без роста нагрева. Когда напряжение застыло, рост частоты прекратился, а затвор пришлось обернуть вокруг канала со всех сторон.',
      'In this module you went from the MOS capacitor to the transistors of 2025. A gate separated from the silicon by oxide passes no current, yet its field gathers electrons at the surface, and above the threshold they form a channel. The drain voltage drives the electrons along the channel, and the transistor passes through cutoff, the linear region and saturation. A pair of an nMOS and a pMOS gives an inverter that spends almost no energy at rest, and series and parallel networks give NAND, NOR and complex gates. Each switching costs C·V², and while the voltage was lowered together with the dimensions, the frequency grew without more heating. When the voltage froze, the growth of frequency stopped, and the gate had to be wrapped around the channel from all sides.',
      'look'),
    quiz('quiz', FINAL_QUIZ.map((q) => q.id), bi('Квиз модуля', 'Module quiz')),
    {
      id: 'to-exam', kind: 'callout', tone: 'note', title: bi('Экзамен модуля', 'The module exam'),
      body: bi('Экзамен проверяет то же на новых задачах: сложный вентиль из транзисторов в редакторе, режим транзистора по напряжениям, мощность и объяснение, почему частоты перестали расти.', 'The exam checks the same on new tasks: a complex gate from transistors in the editor, the region of a transistor from its voltages, power, and an explanation of why frequencies stopped growing.'),
      action: { label: bi('Перейти к экзамену', 'Go to the exam'), href: '#/exam/arch.exam.m04' },
    } as Section,
  ],
};
