// The quiz items of lessons 4.1–4.6 of module 4. The numbers in them come
// from the solver of the lesson models (threshold 0.44 V, inverter switching
// threshold 0.75 V) or from the sources of the lessons (Dennard's Table I,
// Harris's αCV²f).

import { bi } from '../../../core/i18n';
import type { QuizItem } from '../../../core/types';
import { mcq, options } from '../../csintro/shared';

// ── 4.1 ──
export const L1_QUIZ: QuizItem[] = [
  mcq('arch.m04.q1-predict', bi('Затвор модели поднимают от нуля. Что появится под оксидом раньше: обеднённая область или слой электронов?', 'The model’s gate is raised from zero. What appears under the oxide first: the depletion region or a layer of electrons?'),
    options(
      [bi('Сначала обеднённая область, потом слой электронов', 'First the depletion region, then the layer of electrons'), bi('Слабый плюс на затворе только отталкивает дырки, и остаются ионы бора. Электронов у поверхности становится больше, чем было дырок, лишь у порога.', 'A weak plus on the gate only pushes the holes away, and the boron ions are left. Electrons outnumber the former holes at the surface only near the threshold.')],
      [bi('Сначала слой электронов, потом обеднённая область', 'First the layer of electrons, then the depletion region'), bi('Электронов в подложке p-типа почти нет, и собрать их в слой можно, только когда дырки уже ушли от поверхности.', 'A p-type substrate has almost no electrons, and they can gather into a layer only after the holes have left the surface.')],
      [bi('Оба появляются одновременно при любом плюсе', 'Both appear together at any plus'), bi('На модели видно, что при 0,25 В обеднённая область уже есть, а канала ещё нет.', 'The model shows that at 0.25 V the depletion region is already there while the channel is not.')],
    ), { concepts: ['arch.mos-capacitor', 'arch.inversion-channel'] }),
  mcq('arch.m04.q1-oxide', bi('Почему ток с затвора не уходит в кремний, хотя затвор лежит прямо на нём?', 'Why does no current flow from the gate into the silicon, although the gate lies right on it?'),
    options(
      [bi('Их разделяет подзатворный оксид, а он изолятор', 'The gate oxide separates them, and it is an insulator'), bi('Через оксид проходит только поле, и затвор действует на кремний как обкладка конденсатора.', 'Only the field passes through the oxide, and the gate acts on the silicon like a capacitor plate.')],
      [bi('Затвор сделан из материала, который не проводит ток', 'The gate is made of a material that conducts no current'), bi('Затвор как раз проводник: на нём должно быть одно напряжение по всей длине. Изолятор — слой под ним.', 'The gate is a conductor: it must hold one voltage along its whole length. The insulator is the layer under it.')],
      [bi('Ток уходит, но он очень мал и быстро иссякает', 'Current does flow, but it is tiny and soon dies out'), bi('В модели ток затвора нулевой: оксид не пропускает носители. Утечку через очень тонкий оксид урок 4.5 разберёт отдельно.', 'In the model the gate current is zero: the oxide passes no carriers. Leakage through a very thin oxide is taken apart separately in lesson 4.5.')],
    ), { concepts: ['arch.gate-oxide', 'arch.mos-capacitor'] }),
  mcq('arch.m04.q1-threshold', bi('Затвор модели поставили на 0,3 В, ниже порога в 0,44 В. Что показывает разрез?', 'The model’s gate is set to 0.3 V, below the threshold of 0.44 V. What does the cross-section show?'),
    options(
      [bi('Обеднённую область без канала и почти нулевой ток стока', 'A depletion region without a channel and almost no drain current'), bi('Ниже порога электронов у поверхности меньше, чем дырок в подложке, и пути для тока между истоком и стоком нет.', 'Below the threshold the surface has fewer electrons than the substrate has holes, and there is no path for current between the source and the drain.')],
      [bi('Тонкий канал и ток, вдвое меньший, чем при 0,6 В', 'A thin channel and half the current at 0.6 V'), bi('Ниже порога ток падает не вдвое, а в десять раз на каждые 75 мВ: при 0,3 В он в сотни раз меньше, чем при 0,6 В.', 'Below the threshold the current falls not by half but tenfold for every 75 mV: at 0.3 V it is hundreds of times smaller than at 0.6 V.')],
      [bi('Дырки, собранные у поверхности плюсом затвора', 'Holes gathered at the surface by the plus on the gate'), bi('Плюс отталкивает дырки, а не притягивает их: одноимённые заряды отталкиваются.', 'A plus repels holes rather than attracting them: like charges repel.')],
    ), { concepts: ['arch.threshold-voltage', 'arch.inversion-channel'] }),
];

// ── 4.2 ──
export const L2_QUIZ: QuizItem[] = [
  mcq('arch.m04.q2-region', bi('У nMOS порог 0,44 В. Затвор на 1,2 В, сток на 1,5 В. В каком он режиме?', 'An nMOS has a threshold of 0.44 V. The gate is at 1.2 V and the drain at 1.5 V. What region is it in?'),
    options(
      [bi('В насыщении', 'In saturation'), bi('Сток выше разности затвора и порога, 1,2 − 0,44 = 0,76 В, поэтому канал у стока пережат.', 'The drain is above the difference of the gate and the threshold, 1.2 − 0.44 = 0.76 V, so the channel is pinched off at the drain.')],
      [bi('В линейной области', 'In the linear region'), bi('Линейная область была бы при стоке ниже 0,76 В, когда канал цел до самого стока.', 'The linear region would need a drain below 0.76 V, when the channel is whole right up to the drain.')],
      [bi('В отсечке', 'In cutoff'), bi('Отсечка бывает, когда затвор ниже порога. Здесь он на 0,76 В выше.', 'Cutoff happens when the gate is below the threshold. Here it is 0.76 V above it.')],
    ), { concepts: ['arch.mosfet-regions', 'arch.nmos'] }),
  mcq('arch.m04.q2-sat', bi('Транзистор в насыщении. Как поднять его ток стока?', 'A transistor is in saturation. How can its drain current be raised?'),
    options(
      [bi('Поднять напряжение затвора', 'Raise the gate voltage'), bi('В насыщении ток задаёт затвор: он растёт примерно как квадрат превышения затвора над порогом.', 'In saturation the gate sets the current: it grows roughly as the square of the gate’s excess over the threshold.')],
      [bi('Поднять напряжение стока', 'Raise the drain voltage'), bi('Канал у стока уже пережат, и добавочное напряжение стока ложится на узкое место, почти не меняя ток.', 'The channel is already pinched off at the drain, and extra drain voltage falls across the narrow place, hardly changing the current.')],
      [bi('Опустить напряжение затвора ниже порога', 'Lower the gate voltage below the threshold'), bi('Тогда канал исчезнет, и транзистор уйдёт в отсечку.', 'Then the channel vanishes, and the transistor goes into cutoff.')],
    ), { concepts: ['arch.mosfet-regions'] }),
  mcq('arch.m04.q2-pmos', bi('Исток pMOS соединён с питанием 1,5 В, порог по модулю 0,44 В. При каком напряжении на затворе pMOS открыт?', 'The source of a pMOS is joined to a 1.5 V supply, and the magnitude of its threshold is 0.44 V. At what gate voltage is the pMOS on?'),
    options(
      [bi('При 0 В', 'At 0 V'), bi('Затвор на 1,5 В ниже истока, больше чем на порог, и дырки собираются в канал.', 'The gate is 1.5 V below the source, more than the threshold, and holes gather into a channel.')],
      [bi('При 1,5 В', 'At 1.5 V'), bi('Тогда затвор на уровне истока, разница ноль, и канала нет.', 'Then the gate is level with the source, the difference is zero, and there is no channel.')],
      [bi('При 1,2 В', 'At 1.2 V'), bi('Затвор ниже истока всего на 0,3 В, это меньше порога.', 'The gate is only 0.3 V below the source, which is less than the threshold.')],
    ), { concepts: ['arch.pmos'] }),
];

// ── 4.3 ──
export const L3_QUIZ: QuizItem[] = [
  mcq('arch.m04.q3-rest', bi('Почему КМОП-инвертор в покое почти не потребляет ток?', 'Why does a CMOS inverter draw almost no current at rest?'),
    options(
      [bi('Открыт только один транзистор, и пути от питания к земле нет', 'Only one transistor is on, and there is no path from the supply to ground'), bi('Когда на входе ноль, закрыт nMOS, а когда единица, закрыт pMOS. Цепочка от питания к земле всегда разорвана.', 'When the input is 0 the nMOS is off, and when it is 1 the pMOS is off. The chain from the supply to ground is always broken.')],
      [bi('Транзисторы слишком малы, чтобы пропустить заметный ток', 'The transistors are too small to pass a noticeable current'), bi('Открытый транзистор в модели пропускает сотни микроампер. Дело в том, что два транзистора не открыты вместе.', 'An open transistor in the model passes hundreds of microamps. The point is that the two transistors are never on together.')],
      [bi('Выход отключён от обеих шин питания, пока вход не меняется', 'The output is cut off from both rails while the input stays put'), bi('Выход всегда соединён с одной из шин, иначе он висел бы и терял уровень.', 'The output is always joined to one of the rails; otherwise it would float and lose its level.')],
    ), { concepts: ['arch.cmos-inverter'] }),
  mcq('arch.m04.q3-mid', bi('Вход инвертора модели на 0,75 В, на пороге переключения. Что происходит?', 'The model inverter’s input is at 0.75 V, at the switching threshold. What happens?'),
    options(
      [bi('Оба транзистора приоткрыты, и течёт сквозной ток', 'Both transistors are partly on, and a short current flows'), bi('В середине затвор каждого выше порога относительно его истока. Поэтому вход должен проходить середину быстро.', 'In the middle each gate is above its threshold relative to its source. That is why the input must cross the middle quickly.')],
      [bi('Оба транзистора закрыты, и выход висит', 'Both transistors are off, and the output floats'), bi('При 0,75 В обоим транзисторам до порога далеко: nMOS на 0,31 В выше порога, pMOS тоже.', 'At 0.75 V both transistors are well past their thresholds: the nMOS is 0.31 V above its threshold, and so is the pMOS.')],
      [bi('Открыт только nMOS, и выход в нуле', 'Only the nMOS is on, and the output is 0'), bi('На пороге переключения выход равен входу, 0,75 В, а не нулю.', 'At the switching threshold the output equals the input, 0.75 V, not zero.')],
    ), { concepts: ['arch.transfer-curve', 'arch.cmos-inverter'] }),
  mcq('arch.m04.q3-wide', bi('Почему pMOS в инверторе модели сделан втрое шире nMOS?', 'Why is the pMOS of the model inverter made three times wider than the nMOS?'),
    options(
      [bi('Дырки втрое менее подвижны, и pMOS иначе тянул бы слабее', 'Holes are three times less mobile, and the pMOS would otherwise pull weaker'), bi('При равной ширине порог переключения сдвинулся бы к земле, и вверх выход поднимался бы втрое медленнее, чем опускался.', 'With equal widths the switching threshold would shift towards ground, and the output would rise three times slower than it falls.')],
      [bi('pMOS соединён с питанием и должен выдерживать больший ток', 'The pMOS is joined to the supply and must carry a larger current'), bi('Через оба транзистора идёт один и тот же заряд нагрузки. Ширина выравнивает их силу, а не ток.', 'The same load charge goes through both transistors. The width evens out their strength, not the current.')],
      [bi('Так проще изготовить, и на работу схемы это не влияет', 'It is easier to make, and it does not affect the circuit'), bi('Ширина меняет порог переключения и скорость подъёма выхода.', 'The width changes the switching threshold and how fast the output rises.')],
    ), { concepts: ['arch.cmos-inverter', 'arch.pmos'] }),
];

// ── 4.4 ──
export const NAND_PREDICT: QuizItem = {
  id: 'arch.m04.q4-nand-on',
  kind: 'mcq',
  prompt: bi('КМОП-вентиль НЕ-И на два входа: nMOS последовательно, pMOS параллельно. На входе a единица, на входе b ноль. Какие транзисторы открыты?', 'A two-input CMOS NAND: nMOS in series, pMOS in parallel. Input a is 1 and input b is 0. Which transistors are on?'),
  options: [
    { id: 'a', text: bi('nMOS входа a и pMOS входа b; выход в единице', 'The nMOS of input a and the pMOS of input b; the output is 1'), correct: true, why: bi('nMOS открыт единицей, pMOS нулём. Цепочка nMOS к земле разорвана закрытым nMOS входа b, а pMOS входа b соединяет выход с питанием.', 'An nMOS is turned on by a 1, a pMOS by a 0. The nMOS chain to ground is broken by the closed nMOS of input b, and the pMOS of input b joins the output to the supply.') },
    { id: 'b', text: bi('оба nMOS; выход в нуле', 'both nMOS; the output is 0'), why: bi('nMOS входа b получает ноль и закрыт. Выход в нуле только при двух единицах.', 'The nMOS of input b gets a 0 and is off. The output is 0 only with two 1s.') },
    { id: 'c', text: bi('pMOS входа a и nMOS входа b; выход в единице', 'The pMOS of input a and the nMOS of input b; the output is 1'), why: bi('Здесь перепутаны типы: pMOS открывается нулём на затворе, а на входе a единица.', 'The types are mixed up here: a pMOS turns on with a 0 on its gate, and input a carries a 1.') },
  ],
  concepts: ['arch.cmos-nand-nor', 'arch.pull-up-pull-down'],
};

export const NAND_BUG: QuizItem = mcq('arch.m04.q4-bug', bi('Студент собрал НЕ-И так: два nMOS последовательно к земле и два pMOS тоже последовательно к питанию. Проверка нашла ошибку. Какую?', 'A student built a NAND like this: two nMOS in series to ground and two pMOS also in series to the supply. The check found an error. Which one?'),
  options(
    [bi('При a = 1, b = 0 выход висит: ни одна сеть не проводит', 'At a = 1, b = 0 the output floats: neither network conducts'), bi('Последовательные pMOS соединяют выход с питанием, только если оба входа в нуле. При одной единице разорваны обе сети. pMOS нужно поставить параллельно.', 'pMOS in series join the output to the supply only if both inputs are 0. With a single 1 both networks are broken. The pMOS must go in parallel.')],
    [bi('При a = b = 1 замыкаются питание и земля', 'At a = b = 1 the supply and ground are shorted'), bi('При двух единицах оба pMOS закрыты, и пути от питания нет. Беда в сочетаниях с одной единицей.', 'With two 1s both pMOS are off, and there is no path from the supply. The trouble is with the combinations that have a single 1.')],
    [bi('Ошибки нет: получился НЕ-ИЛИ', 'There is no error: it came out as a NOR'), bi('НЕ-ИЛИ требует параллельных nMOS. Здесь обе сети последовательные, и для некоторых входов выход не соединён ни с чем.', 'A NOR needs nMOS in parallel. Here both networks are in series, and for some inputs the output is joined to nothing.')],
  ), { concepts: ['arch.pull-up-pull-down', 'arch.cmos-nand-nor'] });

export const L4_QUIZ: QuizItem[] = [
  NAND_PREDICT,
  NAND_BUG,
  mcq('arch.m04.q4-count', bi('Сколько транзисторов нужно КМОП-вентилю И на два входа?', 'How many transistors does a two-input CMOS AND gate need?'),
    options(
      [bi('Шесть', 'Six'), bi('КМОП даёт вентили с инверсией, поэтому И строят как НЕ-И на четыре транзистора и инвертор на два.', 'CMOS gives gates with inversion, so an AND is built as a four-transistor NAND and a two-transistor inverter.')],
      [bi('Четыре', 'Four'), bi('Четыре транзистора у НЕ-И. Сеть из nMOS может тянуть выход только вниз, поэтому прямое И без инвертора не получается.', 'Four transistors make a NAND. A network of nMOS can only pull the output down, so a plain AND without an inverter does not work.')],
      [bi('Два', 'Two'), bi('Два транзистора у инвертора, у которого один вход.', 'Two transistors make an inverter, which has one input.')],
    ), { concepts: ['arch.cmos-nand-nor'] }),
];

// ── 4.5 ──
export const POWER_CALC: QuizItem = {
  id: 'arch.m04.q5-power',
  kind: 'mcq',
  prompt: bi('Кристалл с переключаемой ёмкостью {cap} нФ работает на частоте {f} ГГц при напряжении {v} В, и за такт переключается доля α = 0,1 ёмкости. Какова динамическая мощность?', 'A chip with a switched capacitance of {cap} nF runs at {f} GHz and {v} V, and a share α = 0.1 of the capacitance switches per clock. What is the dynamic power?'),
  params: { cap: { min: 20, max: 60, step: 10 }, f: { min: 2, max: 4, step: 1 }, v: { min: 0.8, max: 1.2, step: 0.2 } },
  options: [
    { id: 'a', text: bi('{a} Вт', '{a} W'), value: '0.1 * cap * v * v * f', correct: true, why: bi('P = α·C·V²·f = 0,1 · {cap}·10⁻⁹ Ф · ({v} В)² · {f}·10⁹ Гц.', 'P = α·C·V²·f = 0.1 · {cap}·10⁻⁹ F · ({v} V)² · {f}·10⁹ Hz.') },
    { id: 'b', text: bi('{b} Вт', '{b} W'), value: '0.1 * cap * v * f', why: bi('Здесь напряжение взято в первой степени. Энергия заряда ёмкости пропорциональна квадрату напряжения.', 'Here the voltage is taken to the first power. The energy of charging a capacitance is proportional to the square of the voltage.') },
    { id: 'c', text: bi('{c} Вт', '{c} W'), value: 'cap * v * v * f', why: bi('Здесь забыта доля α: за такт переключается только десятая часть ёмкостей кристалла.', 'Here the share α is forgotten: only a tenth of the chip’s capacitances switch per clock.') },
  ],
  explain: bi('Динамическая мощность P = α·C·V²·f: каждое переключение заряжает ёмкость от питания, и квадрат напряжения делает напряжение главным рычагом.', 'Dynamic power is P = α·C·V²·f: each switching charges a capacitance from the supply, and the square of the voltage makes the voltage the main lever.'),
  concepts: ['arch.dynamic-power'],
};

export const DENNARD_END: QuizItem = mcq('arch.m04.q5-end', bi('Почему с середины 2000-х частота процессоров перестала расти с каждым поколением?', 'Why did processor frequency stop growing with each generation from the mid-2000s?'),
  options(
    [bi('Напряжение перестало снижаться, и плотность мощности стала расти', 'The voltage stopped going down, and the power density began to rise'), bi('Порог нельзя опустить без роста утечки, поэтому напряжение застыло. Без снижения напряжения каждое поколение с ростом частоты грело бы кристалл сильнее.', 'The threshold cannot be lowered without more leakage, so the voltage froze. Without a lower voltage, each generation with a higher frequency would heat the chip more.')],
    [bi('Транзисторы перестали уменьшаться и ускоряться', 'Transistors stopped shrinking and speeding up'), bi('Транзисторы продолжают уменьшаться: у TSMC N2 и Intel 18A уже нанолисты. Частоту держит тепло, а не скорость транзисторов.', 'Transistors keep shrinking: TSMC N2 and Intel 18A already use nanosheets. Heat holds the frequency back, not transistor speed.')],
    [bi('Закон Мура запретил поднимать частоту выше заданной', 'Moore’s law forbade raising the frequency beyond a set value'), bi('Закон Мура — наблюдение о числе транзисторов, и о частоте он ничего не говорит.', 'Moore’s law is an observation about the number of transistors, and it says nothing about frequency.')],
  ), { concepts: ['arch.dennard-scaling', 'arch.static-power'] });

export const L5_QUIZ: QuizItem[] = [
  POWER_CALC,
  DENNARD_END,
  mcq('arch.m04.q5-dennard', bi('По таблице Деннарда размеры и напряжение уменьшили в 2 раза. Что стало с мощностью одного вентиля и с плотностью мощности?', 'By Dennard’s table, the dimensions and the voltage were halved. What happened to the power of one gate and to the power density?'),
    options(
      [bi('Мощность вентиля упала вчетверо, плотность мощности не изменилась', 'The gate power fell fourfold, and the power density did not change'), bi('Мощность вентиля падает как 1/κ², и площадь вентиля тоже падает как 1/κ², поэтому на квадратный миллиметр выходит столько же.', 'The gate power falls as 1/κ², and the gate area also falls as 1/κ², so the power per square millimetre stays the same.')],
      [bi('Обе упали вчетверо', 'Both fell fourfold'), bi('На той же площади теперь вчетверо больше вентилей, и они съедают выигрыш каждого.', 'The same area now holds four times as many gates, and they eat up the gain of each.')],
      [bi('Мощность вентиля вдвое меньше, плотность вдвое больше', 'The gate power halved, and the density doubled'), bi('Мощность вентиля пропорциональна V·I, и оба множителя падают вдвое, так что мощность падает вчетверо.', 'The gate power is proportional to V·I, and both factors halve, so the power falls fourfold.')],
    ), { concepts: ['arch.dennard-scaling'] }),
  mcq('arch.m04.q5-moore', bi('Что предсказал Гордон Мур в 1975 году?', 'What did Gordon Moore predict in 1975?'),
    options(
      [bi('Что рост замедлится до удвоения раз в два года', 'That growth would slow to a doubling every two years'), bi('В 1965 году он видел удвоение каждый год, а в 1975 году поправил прогноз на удвоение раз в два года к концу десятилетия.', 'In 1965 he saw a doubling every year, and in 1975 he revised the forecast to a doubling every two years by the end of the decade.')],
      [bi('Что частота процессоров будет удваиваться каждый год', 'That processor frequency would double every year'), bi('Мур говорил о числе компонентов на кристалле, а не о частоте.', 'Moore spoke of the number of components on a chip, not of frequency.')],
      [bi('Что на кристалле к 1975 году будет 65 000 компонентов', 'That a chip would hold 65,000 components by 1975'), bi('Этот прогноз был сделан в 1965 году. В 1975 году Мур уже подводил его итоги.', 'That forecast was made in 1965. In 1975 Moore was already taking stock of it.')],
    ), { concepts: ['arch.moores-law'] }),
];

// ── 4.6 ──
export const L6_QUIZ: QuizItem[] = [
  mcq('arch.m04.q6-why', bi('Почему при очень коротком канале производители перешли от плоского транзистора к FinFET и GAA?', 'Why did manufacturers move from the planar transistor to FinFET and GAA when the channel became very short?'),
    options(
      [bi('Затвор с нескольких сторон лучше держит короткий канал закрытым', 'A gate on several sides keeps a short channel closed better'), bi('У короткого канала сток своим полем открывает транзистор вместо затвора. Чем больше сторон канала охватывает затвор, тем меньше у стока возможности вмешаться.', 'In a short channel the drain turns the transistor on with its field instead of the gate. The more sides of the channel the gate covers, the less chance the drain has to interfere.')],
      [bi('Вертикальный канал проще изготовить, чем плоский', 'A vertical channel is easier to make than a flat one'), bi('Рёбра и нанолисты изготовить труднее. Их выбрали за управление каналом, а не за простоту.', 'Fins and nanosheets are harder to make. They were chosen for control of the channel, not for simplicity.')],
      [bi('Плоский транзистор не может быть pMOS', 'A planar transistor cannot be a pMOS'), bi('Плоские транзисторы бывают обоих типов: в уроке 4.2 вы переключали плоский транзистор в pMOS.', 'Planar transistors come in both types: in lesson 4.2 you switched a planar transistor to a pMOS.')],
    ), { concepts: ['arch.short-channel', 'arch.finfet', 'arch.gaa'] }),
  mcq('arch.m04.q6-cfet', bi('Чем CFET отличается от транзистора GAA?', 'How does a CFET differ from a GAA transistor?'),
    options(
      [bi('nMOS и pMOS стоят друг над другом под общим затвором', 'The nMOS and pMOS stand one above the other under a shared gate'), bi('Так пара инвертора занимает площадь одного транзистора. imec показал работающие CFET в 2024 году.', 'This way the pair of an inverter takes the area of one transistor. imec showed working CFETs in 2024.')],
      [bi('У CFET затвор охватывает канал только сверху', 'In a CFET the gate covers the channel only from above'), bi('В CFET затвор тоже окружает нанолисты со всех сторон. Новое в нём — вертикальная пара nMOS и pMOS.', 'In a CFET the gate also surrounds the nanosheets on all sides. What is new is the vertical pair of nMOS and pMOS.')],
      [bi('CFET работает без подзатворного изолятора', 'A CFET works without a gate insulator'), bi('Изолятор между затвором и каналом есть у всех МОП-транзисторов, иначе ток шёл бы в затвор.', 'Every MOS transistor has an insulator between the gate and the channel; otherwise current would flow into the gate.')],
    ), { concepts: ['arch.cfet', 'arch.gaa'] }),
];
