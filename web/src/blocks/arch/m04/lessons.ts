// Lessons 4.1–4.6 of module 4 «МОП-транзистор и КМОП» (plan §6, module 4):
// the MOS structure and the threshold on the two-dimensional MOSFET solver,
// the drain current and the three regions, the CMOS inverter, NAND and NOR
// from transistors in the switch mode of the logic engine, power and the end
// of Dennard scaling, and the three-dimensional gate (FinFET, GAA, CFET).

import { bi, type Bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import type { LogicEditorProps } from '../../../engine/logic/editor/widget';
import { quiz, text } from '../../csintro/shared';
import { CHIPS } from '../data/chips';
import { story } from '../shared';
import { INV_START, NAND3_START, NOR2_START } from './logic-specs';
import { L1_QUIZ, L2_QUIZ, L3_QUIZ, L4_QUIZ, L5_QUIZ, L6_QUIZ } from './quiz';
import { both, R } from './refs';

const chip = (id: string) => CHIPS.find((c) => c.id === id)!.facts;
const c4004 = chip('intel-4004'), w4004 = chip('intel-4004-wafer'), m4 = chip('apple-m4');

const ex = (id: string, explainer: string, howto: Bi, caption: Bi, step: Section['step'] = 'look'): Section => ({ id, kind: 'explainer', step, explainer, howto, caption } as Section);
const editor = (id: string, props: LogicEditorProps, step: Section['step'] = 'practice'): Section => ({ id, kind: 'widget', step, widget: 'logic.editor', props } as Section);

const SWITCH_PALETTE = ['pmos', 'nmos', 'power', 'ground'];

export const INV_EDITOR: LogicEditorProps = {
  id: 'arch.m04.inv',
  demo: 'arch.m04.inv-demo',
  spec: 'arch.m04.inv',
  start: INV_START,
  mode: 'switch',
  palette: SWITCH_PALETTE,
  task: bi(
    'Соберите КМОП-инвертор: pMOS между питанием и выходом, nMOS между выходом и землёй, затворы обоих на входе a. Проверка переберёт оба значения входа и убедится, что выход всегда соединён ровно с одной шиной.',
    'Build a CMOS inverter: a pMOS between the supply and the output, an nMOS between the output and ground, and the gates of both on input a. The check tries both values of the input and makes sure the output is always joined to exactly one rail.'),
};

export const NOR_EDITOR: LogicEditorProps = {
  id: 'arch.m04.nor2',
  demo: 'arch.m04.nand-demo',
  spec: 'arch.m04.nor2',
  start: NOR2_START,
  mode: 'switch',
  palette: SWITCH_PALETTE,
  task: bi(
    'Соберите НЕ-ИЛИ на два входа: выход в нуле, если хотя бы один вход в единице. Сначала решите, как соединить два nMOS, чтобы выход уходил в землю от любого из них, а затем поставьте pMOS по правилу дополнения.',
    'Build a two-input NOR: the output is 0 if at least one input is 1. First decide how to join the two nMOS so that either of them takes the output to ground, then place the pMOS by the rule of complements.'),
};

export const NAND3_EDITOR: LogicEditorProps = {
  id: 'arch.m04.nand3',
  spec: 'arch.m04.nand3',
  start: NAND3_START,
  mode: 'switch',
  palette: SWITCH_PALETTE,
  noDemo: true,
  task: bi(
    'Соберите НЕ-И на три входа: выход в нуле, только если все три входа в единице. Проверка переберёт восемь сочетаний входов.',
    'Build a three-input NAND: the output is 0 only if all three inputs are 1. The check goes through the eight combinations of inputs.'),
};

// ── 4.1 ─────────────────────────────────────────────────────────────────────

export const L1: Lesson = {
  id: 'arch.mos-structure',
  block: 'arch',
  title: bi('Затвор, оксид и канал', 'The gate, the oxide and the channel'),
  summary: bi(
    'Транзистор, из которых собраны все процессоры, устроен как конденсатор: металлический затвор, тонкий слой изолятора и кремний. Напряжение на затворе не пропускает ток через изолятор, но собирает у поверхности кремния электроны, и из них складывается канал. Урок показывает это на разрезе транзистора, посчитанном решателем, и вы находите напряжение, при котором канал появляется.',
    'The transistor every processor is built of works like a capacitor: a metal gate, a thin layer of insulator and silicon. The voltage on the gate passes no current through the insulator, yet it gathers electrons at the surface of the silicon, and they form a channel. The lesson shows this on a cross-section of a transistor computed by the solver, and you find the voltage at which the channel appears.'),
  introduces: ['arch.mos-capacitor', 'arch.gate-oxide', 'arch.inversion-channel', 'arch.threshold-voltage'],
  uses: ['arch.voltage', 'arch.charge', 'arch.capacitance', 'arch.switch', 'arch.p-type', 'arch.n-type', 'arch.electron-hole', 'arch.majority-carrier', 'arch.doping', 'arch.depletion-region', 'arch.pn-junction'],
  tier: 'core',
  minutes: 35,
  sources: both(R.chm4004b, R.chm4004, R.appleM4, R.harrisTheory, R.sze),
  sections: [
    story(bi(
      `В 1971 году в Intel 4004 было ${c4004.transistors} транзисторов, а самая узкая линия на его кристалле была шириной ${w4004.minLineUm} мкм. В 2024 году в Apple M4 поместилось ${m4.transistorsBillion} миллиардов транзисторов. Транзисторов на кристалле стало больше чем в десять миллионов раз, но устроены они так же, как в 1971 году: затвор, тонкий изолятор и кремний под ним. Этот модуль разбирает, как такой транзистор работает и почему с середины 2000-х его уменьшение перестало поднимать частоту.`,
      `In 1971 the Intel 4004 had ${c4004.transistors} transistors, and the narrowest line on its chip was ${w4004.minLineUm} μm wide. In 2024 the Apple M4 fitted ${m4.transistorsBillion} billion transistors. There are more than ten million times as many transistors on a chip, yet they are built as in 1971: a gate, a thin insulator and silicon under it. This module takes apart how such a transistor works and why, from the mid-2000s, shrinking it stopped raising the frequency.`)),
    text('hook',
      'В первом модуле ключом служило реле: катушка притягивала контакт, и он замыкал цепь. Реле большое, медленное и тратит ток на катушку. В кремнии тот же ключ делают без движущихся частей: поле затвора само собирает носители, и в кремнии появляется проводящая дорожка. Посмотрите на модель ниже: она уже проигрывает, как это происходит.',
      'In the first module the switch was a relay: a coil pulled a contact, and the contact closed the circuit. A relay is large, slow and spends current on its coil. In silicon the same switch is made without moving parts: the field of the gate gathers carriers by itself, and a conducting path appears in the silicon. Look at the model below: it is already playing how this happens.',
      'hook'),
    text('mos',
      'Слева на модели разрез. Внизу кремний p-типа, который называют подложкой: в нём много дырок и почти нет свободных электронов. Сверху на подложке лежит тонкий слой изолятора, а на нём проводящий электрод, **затвор**. Слой изолятора называют **подзатворным оксидом**: в классическом транзисторе это диоксид кремния, и в модели его толщина 4 нм. Тройка «металл — оксид — полупроводник» дала структуре имя МОП, а по-английски MOS. Это конденсатор: затвор — одна обкладка, кремний под оксидом — другая. Поэтому её называют **МОП-конденсатором**. Ток через оксид не идёт, но поле затвора проходит сквозь него и действует на носители в кремнии. По краям затвора в подложку вставлены две области n⁺, густо легированные донорами; их назовём истоком и стоком. Между ними два p-n-перехода навстречу друг другу, и без канала ток между истоком и стоком не течёт.',
      'On the left of the model is a cross-section. At the bottom is p-type silicon, called the substrate: it has many holes and almost no free electrons. On top of the substrate lies a thin layer of insulator, and on it a conducting electrode, the **gate**. The insulating layer is called the **gate oxide**: in the classic transistor it is silicon dioxide, and in the model it is 4 nm thick. The trio “metal, oxide, semiconductor” gave the structure its name, MOS. It is a capacitor: the gate is one plate, and the silicon under the oxide is the other. That is why it is called a **MOS capacitor**. No current flows through the oxide, but the field of the gate passes through it and acts on the carriers in the silicon. At the ends of the gate two n⁺ regions heavily doped with donors are set into the substrate; we shall call them the source and the drain. Between them are two p-n junctions facing each other, and without a channel no current flows between the source and the drain.',
      'explain'),
    ex('gate', 'arch.m04.gate',
      bi('Модель сама поднимает напряжение затвора от нуля: подпись над разрезом говорит, что происходит на каждом шаге. Потом двигайте ручку «Напряжение затвора» и смотрите на разрез и на точку графика. Нажмите на любую часть разреза, чтобы прочитать, что это.', 'The model raises the gate voltage from zero by itself: the caption over the cross-section says what happens at each step. Then move the Gate voltage knob and watch the cross-section and the point on the plot. Tap any part of the cross-section to read what it is.'),
      bi('Разрез и график посчитал решатель: он находит потенциал у поверхности для каждого столбца под затвором и по нему концентрации электронов и дырок. В модели нет квантовых эффектов, а подвижность электронов постоянна; в настоящем транзисторе длиной в десятки нанометров это не так.', 'The solver computed the cross-section and the plot: it finds the potential at the surface for each column under the gate and from it the concentrations of electrons and holes. The model has no quantum effects, and the mobility of electrons is constant; in a real transistor tens of nanometres long this is not so.')),
    text('threshold',
      'Пока затвор под небольшим плюсом, он только отталкивает дырки вглубь, и под оксидом открывается обеднённая область, знакомая по p-n-переходу. Чем выше напряжение, тем больше электронов притягивается к поверхности, и в какой-то момент их у поверхности становится столько же, сколько дырок было в подложке. Кремний у поверхности как бы меняет тип с p на n: этот тонкий слой электронов называют **инверсионным каналом**. Напряжение затвора относительно истока, при котором это случается, называют **пороговым напряжением**. Выше порога канал соединяет исток со стоком, и транзистор проводит. Ниже порога канала нет, и ток стока падает в десять раз с каждыми 75 мВ, на которые опустили затвор: это значение решатель даёт для транзистора модели.',
      'While the gate is at a small plus, it only pushes the holes deeper, and the depletion region familiar from the p-n junction opens under the oxide. The higher the voltage, the more electrons are drawn to the surface, and at some point the surface holds as many electrons as the substrate held holes. At the surface the silicon seems to change type from p to n: this thin layer of electrons is called the **inversion channel**. The gate voltage relative to the source at which this happens is called the **threshold voltage**. Above the threshold the channel joins the source to the drain, and the transistor conducts. Below the threshold there is no channel, and the drain current falls tenfold for every 75 mV the gate is lowered: this is the value the solver gives for the model’s transistor.',
      'explain'),
    quiz('predict', [L1_QUIZ[0].id], bi('Прогноз', 'Prediction')),
    text('task',
      'Вернитесь к модели и выполните задачу под ней: найдите самое низкое напряжение затвора, при котором электронов у поверхности не меньше, чем дырок в подложке. Подсказка в самой модели: на графике пунктиром отмечена концентрация дырок в подложке, и порог там, где кривая её пересекает.',
      'Go back to the model and do the task under it: find the lowest gate voltage at which the surface holds at least as many electrons as the substrate holds holes. The model itself gives the hint: the dashes on the plot mark the hole concentration of the substrate, and the threshold is where the curve crosses it.',
      'practice'),
    quiz('check', L1_QUIZ.slice(1).map((q) => q.id)),
  ],
};

// ── 4.2 ─────────────────────────────────────────────────────────────────────

export const L2: Lesson = {
  id: 'arch.mosfet-current',
  block: 'arch',
  title: bi('Ток стока: от отсечки до насыщения', 'The drain current: from cutoff to saturation'),
  summary: bi(
    'Когда канал есть, плюс на стоке гонит по нему электроны. Урок поднимает напряжение стока на модели транзистора и показывает, как канал у стока истончается и пережимается, а ток перестаёт расти. Вы строите семейство кривых для разных напряжений затвора и переключаете транзистор в pMOS, его зеркального близнеца.',
    'Once there is a channel, a plus on the drain drives electrons along it. The lesson raises the drain voltage on the model transistor and shows how the channel thins at the drain and pinches off, while the current stops growing. You build a family of curves for different gate voltages and switch the transistor to a pMOS, its mirror twin.'),
  introduces: ['arch.nmos', 'arch.pmos', 'arch.mosfet-regions'],
  uses: ['arch.voltage', 'arch.current', 'arch.resistance', 'arch.drift', 'arch.electron-hole', 'arch.p-type', 'arch.n-type', 'arch.mos-capacitor', 'arch.gate-oxide', 'arch.inversion-channel', 'arch.threshold-voltage', 'arch.depletion-region'],
  tier: 'core',
  minutes: 30,
  sources: both(R.harrisTheory, R.sze),
  sections: [
    text('hook',
      'Транзистор из прошлого урока называют **nMOS**: его исток и сток n-типа, ток в нём несут электроны, а открывает его плюс на затворе. До сих пор на стоке было всего 0,1 В. В процессоре на стоке бывает и всё напряжение питания, и тогда канал ведёт себя иначе: модель ниже поднимает сток и показывает, что с ним происходит.',
      'The transistor of the previous lesson is called an **nMOS**: its source and drain are n-type, electrons carry its current, and a plus on the gate turns it on. So far the drain had only 0.1 V. In a processor the drain may carry the whole supply voltage, and then the channel behaves differently: the model below raises the drain and shows what happens to it.',
      'hook'),
    ex('drain', 'arch.m04.drain',
      bi('Модель поднимает напряжение стока при затворе 1,2 В. Затем меняйте ручки затвора и стока; кнопка «Оставить кривую на графике» сохраняет кривую для текущего затвора серым цветом. Переключатель сверху делает из транзистора pMOS.', 'The model raises the drain voltage with the gate at 1.2 V. Then change the gate and drain knobs; the button Keep the curve on the plot saves the curve for the present gate in grey. The switch at the top turns the transistor into a pMOS.'),
      bi('Ток решатель считает по заряду канала вдоль всей его длины. Транзистор модели длинный, 1 мкм, поэтому в насыщении ток совсем не растёт; в настоящем коротком транзисторе он немного растёт, потому что место пережатия сдвигается к истоку.', 'The solver computes the current from the charge of the channel along its whole length. The model transistor is long, 1 μm, so in saturation the current does not grow at all; in a real short transistor it grows a little, because the pinch-off point moves towards the source.')),
    text('regions',
      'Вы видели все три **режима МОП-транзистора**. Ниже порога канала нет, и это **отсечка**: ток почти нулевой. Выше порога при небольшом напряжении стока канал цел от истока до стока, и ток растёт с напряжением стока почти как у резистора: это **линейная область**. Когда напряжение стока превышает разность между затвором и порогом, затвор у стока уже не удерживает канал, и канал там пережимается. Электроны проскакивают узкое место в сильном поле, а ток перестаёт расти: это **насыщение**. В насыщении ток задаёт затвор, а не сток, и грубо он растёт как квадрат превышения затвора над порогом. Поэтому кривые семейства, которые вы оставили на графике, расходятся всё шире с каждым шагом затвора.',
      'You have seen all three **MOSFET operating regions**. Below the threshold there is no channel, and this is **cutoff**: the current is almost zero. Above the threshold, with a small drain voltage, the channel is whole from the source to the drain, and the current grows with the drain voltage almost as in a resistor: this is the **linear region**. When the drain voltage exceeds the difference between the gate and the threshold, the gate at the drain no longer holds the channel, and the channel pinches off there. The electrons race through the narrow place in a strong field, and the current stops growing: this is **saturation**. In saturation the gate sets the current, not the drain, and roughly it grows as the square of the gate’s excess over the threshold. That is why the curves of the family you kept on the plot spread wider with each step of the gate.',
      'explain'),
    text('pmos',
      'Переключите модель на **pMOS**. Это зеркальный близнец nMOS: подложка n-типа, исток и сток p⁺, а ток несут дырки. pMOS открывается, когда затвор ниже истока больше чем на порог, и в схемах его исток обычно соединён с питанием. Подвижность дырок примерно втрое меньше, чем электронов, поэтому при тех же напряжениях pMOS такой же ширины пропускает втрое меньше тока. В следующем уроке nMOS и pMOS встанут в пару, и pMOS придётся сделать шире.',
      'Switch the model to a **pMOS**. It is the mirror twin of the nMOS: an n-type substrate, a p⁺ source and drain, and holes carry the current. A pMOS turns on when its gate is more than a threshold below its source, and in circuits its source is usually joined to the supply. The mobility of holes is about three times lower than that of electrons, so at the same voltages a pMOS of the same width passes a third of the current. In the next lesson an nMOS and a pMOS will form a pair, and the pMOS will have to be made wider.',
      'explain'),
    quiz('check', L2_QUIZ.map((q) => q.id)),
  ],
};

// ── 4.3 ─────────────────────────────────────────────────────────────────────

export const L3: Lesson = {
  id: 'arch.cmos-inverter',
  block: 'arch',
  title: bi('КМОП-инвертор', 'The CMOS inverter'),
  summary: bi(
    'pMOS над nMOS между питанием и землёй, затворы на одном входе: это КМОП-инвертор, самый простой вентиль. В покое в нём открыт ровно один транзистор, и ток от питания к земле почти не течёт. Урок показывает инвертор на модели с ёмкостью нагрузки, строит его передаточную характеристику, и вы собираете инвертор из транзисторов сами.',
    'A pMOS above an nMOS between the supply and ground, with the gates on one input: this is the CMOS inverter, the simplest gate. At rest exactly one of its transistors is on, and almost no current flows from the supply to ground. The lesson shows the inverter on a model with a load capacitance, builds its transfer characteristic, and you build an inverter from transistors yourself.'),
  introduces: ['arch.cmos-inverter', 'arch.transfer-curve'],
  uses: ['arch.nmos', 'arch.pmos', 'arch.mosfet-regions', 'arch.threshold-voltage', 'arch.voltage', 'arch.current', 'arch.capacitance', 'arch.charge', 'arch.logic-level', 'arch.switch', 'arch.gate-idea'],
  tier: 'core',
  minutes: 35,
  sources: both(R.harrisCircuits, R.harrisIntro, R.harrisTheory),
  sections: [
    text('hook',
      'Вентиль из одних nMOS можно построить: транзистор тянет выход к земле, а резистор подтягивает его к питанию. Но пока транзистор открыт, через резистор от питания к земле всё время течёт ток, и вентиль греется даже в покое. Пара из nMOS и pMOS решает это: один тянет выход вниз, другой вверх, и они никогда не открыты вместе. Такую пару называют комплементарной, а технологию — КМОП, по-английски CMOS.',
      'A gate can be built from nMOS alone: a transistor pulls the output to ground, and a resistor pulls it up to the supply. But while the transistor is on, current keeps flowing through the resistor from the supply to ground, and the gate heats up even at rest. A pair of an nMOS and a pMOS solves this: one pulls the output down, the other up, and they are never on together. Such a pair is called complementary, and the technology is called CMOS.',
      'hook'),
    text('pair',
      '**КМОП-инвертор** — это pMOS, исток которого соединён с питанием, и nMOS, исток которого соединён с землёй. Их стоки соединены и образуют выход, а затворы соединены и образуют вход. Когда на входе ноль, затвор pMOS на всё напряжение питания ниже его истока, и pMOS открыт, а nMOS закрыт: выход соединён с питанием. Когда на входе единица, всё наоборот, и выход соединён с землёй. В обоих случаях пути от питания к земле нет, поэтому в покое инвертор почти не тратит энергию.',
      'A **CMOS inverter** is a pMOS with its source joined to the supply and an nMOS with its source joined to ground. Their drains are joined and form the output, and their gates are joined and form the input. When the input is 0, the pMOS gate is the whole supply voltage below its source, so the pMOS is on and the nMOS is off: the output is joined to the supply. When the input is 1, it is the other way round, and the output is joined to ground. In neither case is there a path from the supply to ground, so at rest the inverter spends almost no energy.',
      'explain'),
    ex('inverter', 'arch.m04.inverter',
      bi('Модель сама переключает вход: ведро нагрузки сливается через nMOS и наполняется через pMOS. Потом двигайте ручку входа и смотрите на точку передаточной характеристики. Переключатель «Быстрый вход» проводит вход от нуля до питания и показывает сквозной ток.', 'The model switches the input by itself: the load bucket drains through the nMOS and fills through the pMOS. Then move the input knob and watch the point on the transfer characteristic. The switch Fast input sweeps the input from zero to the supply and shows the short current.'),
      bi('Напряжение выхода модель находит из равенства токов двух транзисторов, посчитанных тем же решателем, что и разрез в уроке 4.1. Питание модели 1,5 В.', 'The model finds the output voltage from the equality of the currents of the two transistors, computed by the same solver as the cross-section of lesson 4.1. The model’s supply is 1.5 V.')),
    text('curve',
      'График справа называют **передаточной характеристикой**: это напряжение выхода в зависимости от напряжения входа. У инвертора он почти ступенька. Пока вход ниже примерно 0,6 В, выход держится у 1,5 В, а между 0,7 и 0,8 В он падает почти до нуля. Точку, где выход равен входу, называют порогом переключения; у инвертора модели он 0,75 В, ровно половина питания, потому что pMOS сделан втрое шире nMOS. Крутая ступенька и делает вентиль цифровым: вход, искажённый шумом на десятые доли вольта, всё равно даёт чистый ноль или чистую единицу на выходе.',
      'The plot on the right is called the **transfer characteristic**: it is the output voltage against the input voltage. For an inverter it is almost a step. While the input is below about 0.6 V, the output stays at 1.5 V, and between 0.7 and 0.8 V it drops almost to zero. The point where the output equals the input is called the switching threshold; for the model’s inverter it is 0.75 V, exactly half the supply, because the pMOS is made three times wider than the nMOS. The steep step is what makes a gate digital: an input distorted by a few tenths of a volt of noise still gives a clean 0 or a clean 1 at the output.',
      'explain'),
    text('task',
      'Теперь соберите инвертор сами в редакторе схем. Редактор работает в ключевом режиме: каждый транзистор либо проводит, либо нет, а проверка перебирает все значения входа. Для каждого значения она проверяет три вещи: выход правильный, от питания к земле нет пути через открытые транзисторы, и выход не висит, то есть соединён с питанием или с землёй. Если путь от питания к земле есть, редактор подсветит его красным.',
      'Now build an inverter yourself in the circuit editor. The editor works in switch mode: each transistor either conducts or does not, and the check goes through every value of the input. For each value it checks three things: the output is right, there is no path from the supply to ground through transistors that are on, and the output does not float, that is, it is joined to the supply or to ground. If there is a path from the supply to ground, the editor highlights it in red.',
      'practice'),
    editor('inv', INV_EDITOR),
    quiz('check', L3_QUIZ.map((q) => q.id)),
  ],
};

// ── 4.4 ─────────────────────────────────────────────────────────────────────

export const L4: Lesson = {
  id: 'arch.cmos-gates',
  block: 'arch',
  title: bi('НЕ-И и НЕ-ИЛИ из транзисторов', 'NAND and NOR from transistors'),
  summary: bi(
    'Два nMOS друг за другом тянут выход к земле, только если открыты оба, а два pMOS рядом тянут его к питанию, если открыт любой: так получается НЕ-И. Урок разбирает правило, по которому из одной сети транзисторов выводится другая, и вы собираете НЕ-ИЛИ и НЕ-И на три входа, а затем считаете транзисторы.',
    'Two nMOS one after the other pull the output to ground only if both are on, and two pMOS side by side pull it to the supply if either is on: this gives a NAND. The lesson takes apart the rule by which one network of transistors is derived from the other, and you build a NOR and a three-input NAND, then count the transistors.'),
  introduces: ['arch.cmos-nand-nor', 'arch.pull-up-pull-down'],
  uses: ['arch.cmos-inverter', 'arch.nmos', 'arch.pmos', 'arch.switch', 'arch.gate-idea', 'arch.logic-level'],
  tier: 'core',
  minutes: 35,
  sources: both(R.harrisCircuits, R.harrisIntro),
  sections: [
    text('hook',
      'В первом модуле вы соединяли реле друг за другом и рядом и получали И и ИЛИ. С транзисторами то же самое, только у КМОП-вентиля две половины, и каждая соединяет выход со своей шиной. Посмотрите показ в редакторе ниже: он перебирает входы готового вентиля НЕ-И.',
      'In the first module you joined relays one after the other and side by side and got AND and OR. With transistors it is the same, except that a CMOS gate has two halves, and each joins the output to its own rail. Watch the demo in the editor below: it goes through the inputs of a ready NAND gate.',
      'hook'),
    text('networks',
      'У каждого КМОП-вентиля есть **подтягивающая сеть** из pMOS между питанием и выходом и стягивающая сеть из nMOS между выходом и землёй. Для любого сочетания входов проводит ровно одна из них: тогда выход никогда не висит, и пути от питания к земле нет. Отсюда правило дополнения. Транзисторы, которые в стягивающей сети стоят последовательно, в подтягивающей ставят параллельно, и наоборот. Последовательные nMOS соединяют выход с землёй, только если открыты все, а параллельные pMOS соединяют его с питанием, если закрыт хотя бы один nMOS. Из двух последовательных nMOS и двух параллельных pMOS получается НЕ-И, а из двух параллельных nMOS и двух последовательных pMOS получается НЕ-ИЛИ. Такие вентили называют **КМОП-вентилями**.',
      'Every CMOS gate has a **pull-up network** of pMOS between the supply and the output and a pull-down network of nMOS between the output and ground. For any combination of inputs exactly one of them conducts: then the output never floats, and there is no path from the supply to ground. Hence the rule of complements. Transistors that are in series in the pull-down network go in parallel in the pull-up network, and the other way round. nMOS in series join the output to ground only if all are on, while pMOS in parallel join it to the supply if at least one nMOS is off. Two nMOS in series with two pMOS in parallel give a NAND, and two nMOS in parallel with two pMOS in series give a NOR. Such gates are called **CMOS gates**.',
      'explain'),
    editor('nor', NOR_EDITOR),
    text('count',
      'Посчитайте транзисторы. Инвертору их нужно два, вентилю НЕ-И или НЕ-ИЛИ на два входа четыре, на три входа шесть: по паре на каждый вход. И без инверсии, то есть И и ИЛИ, в КМОП получаются только так: НЕ-И и инвертор за ним, шесть транзисторов вместо четырёх. Поэтому в кристаллах основа — вентили с инверсией, а И строят из них. Длинные цепочки последовательных транзисторов медленные: ток через них течёт как через несколько резисторов подряд, поэтому длинных цепочек последовательных транзисторов в одной сети избегают.',
      'Count the transistors. An inverter needs two, a two-input NAND or NOR four, a three-input one six: a pair for each input. Gates without inversion, AND and OR, come out in CMOS only one way: a NAND followed by an inverter, six transistors instead of four. That is why gates with inversion are the basis of chips, and AND is built from them. Long chains of transistors in series are slow: current flows through them as through several resistors in a row, so long chains of transistors in series in one network are avoided.',
      'explain'),
    editor('nand3', NAND3_EDITOR),
    quiz('check', L4_QUIZ.map((q) => q.id)),
  ],
};

// ── 4.5 ─────────────────────────────────────────────────────────────────────

export const L5: Lesson = {
  id: 'arch.power-and-scaling',
  block: 'arch',
  title: bi('Почему частоты упёрлись в стену', 'Why frequencies hit a wall'),
  summary: bi(
    'Каждое переключение вентиля перезаряжает ёмкость, и на это уходит энергия. Пока транзисторы уменьшали вместе с напряжением, мощность на квадратный миллиметр оставалась прежней, и частота росла бесплатно. Урок разбирает правило Деннарда 1974 года на модели кристалла и показывает, что случилось, когда напряжение перестало снижаться.',
    'Each switching of a gate recharges a capacitance, and this takes energy. While transistors were shrunk together with the voltage, the power per square millimetre stayed the same, and the frequency grew for free. The lesson takes apart Dennard’s rule of 1974 on a model chip and shows what happened when the voltage stopped going down.'),
  introduces: ['arch.dynamic-power', 'arch.static-power', 'arch.dennard-scaling', 'arch.moores-law'],
  uses: ['arch.power', 'arch.capacitance', 'arch.voltage', 'arch.current', 'arch.switching-energy', 'arch.cmos-inverter', 'arch.threshold-voltage', 'arch.gate-oxide', 'arch.mosfet-regions'],
  tier: 'core',
  minutes: 35,
  sources: both(R.harrisPower, R.dennard, R.moore1965, R.moore1975, R.chmMoore, R.horowitz),
  sections: [
    text('hook',
      'Аналитик отдела закупок в вымышленной стране Ливарии сравнивает ноутбуки для ведомства и замечает странность. Частоты новых процессоров почти не отличаются от частот тех, что продавались двадцать лет назад, хотя транзисторов в новых процессорах гораздо больше. Транзисторы продолжают уменьшаться и становятся быстрее, так почему частота перестала расти? Ответ лежит в мощности, и этот урок его разбирает.',
      'A purchasing analyst in the fictional country of Livaria compares laptops for a ministry and notices something odd. The frequencies of new processors hardly differ from those of processors sold twenty years ago, although the new ones have far more transistors. Transistors keep shrinking and getting faster, so why did the frequency stop growing? The answer lies in power, and this lesson takes it apart.',
      'hook'),
    text('power',
      'Когда выход вентиля переходит из нуля в единицу, pMOS наполняет ёмкость нагрузки зарядом от питания, а когда переходит обратно, nMOS сливает этот заряд в землю. За один полный цикл ёмкость C забирает от питания энергию C·V². Если за такт переключается доля α всех ёмкостей кристалла, мощность переключений равна P = α·C·V²·f, где f — частота. Её называют **динамической мощностью**. Кроме неё есть **статическая мощность**: закрытый транзистор пропускает небольшой ток утечки, а через очень тонкий оксид проходят электроны, и кристалл тратит энергию, даже когда ничего не переключается. Обратите внимание на квадрат напряжения: снизить напряжение вдвое — значит вчетверо снизить мощность.',
      'When a gate’s output goes from 0 to 1, the pMOS fills the load capacitance with charge from the supply, and when it goes back, the nMOS drains this charge to ground. Over one full cycle the capacitance C takes energy C·V² from the supply. If a share α of all the capacitances of the chip switches per clock, the switching power is P = α·C·V²·f, where f is the frequency. It is called **dynamic power**. Besides it there is **static power**: a transistor that is off passes a small leakage current, and electrons get through a very thin oxide, so the chip spends energy even when nothing switches. Note the square of the voltage: halving the voltage cuts the power fourfold.',
      'explain'),
    text('dennard',
      'В 1974 году Роберт Деннард и его соавторы из IBM опубликовали правило уменьшения транзисторов. Если уменьшить длину, ширину и толщину оксида в κ раз и во столько же раз снизить напряжение, то ток и ёмкость тоже уменьшатся в κ раз, задержка переключения сократится в κ раз, а мощность одного вентиля упадёт в κ² раз. Площадь вентиля при этом тоже уменьшается в κ² раз, поэтому плотность мощности остаётся прежней. Это правило называют **масштабированием Деннарда**: каждое поколение давало больше транзисторов, более высокую частоту и тот же нагрев на квадратный миллиметр. Модель ниже показывает его на кристалле.',
      'In 1974 Robert Dennard and his co-authors at IBM published a rule for shrinking transistors. If the length, width and oxide thickness are reduced κ times and the voltage is lowered by the same factor, then the current and the capacitance also fall κ times, the switching delay shrinks κ times, and the power of one gate falls κ² times. The area of the gate also shrinks κ² times, so the power density stays the same. This rule is called **Dennard scaling**: each generation gave more transistors, a higher frequency and the same heating per square millimetre. The model below shows it on a chip.',
      'explain'),
    ex('scaling', 'arch.m04.scaling',
      bi('Модель сама делает три шага по Деннарду. Затем включите «Напряжение больше не снижается» и смотрите, как меняется цвет кристалла, а потом верните его ручками частоты и выключенной части.', 'The model takes three steps by Dennard by itself. Then switch on The voltage no longer shrinks and watch how the colour of the chip changes, then bring it back with the frequency and switched-off knobs.'),
      bi('Модель считает только динамическую мощность с постоянной долей α; капли утечки — качественная картина, которая растёт, пока вместе с напряжением снижают порог.', 'The model computes only the dynamic power with a fixed share α; the drops of leakage are a qualitative picture that grows while the threshold is lowered together with the voltage.')),
    text('moore',
      'Рядом с правилом Деннарда стоит наблюдение Гордона Мура. В 1965 году он заметил, что число компонентов, которые выгоднее всего размещать на одном кристалле, росло примерно вдвое каждый год, и предсказал 65 000 компонентов к 1975 году. В 1975 году Мур поправил прогноз: к концу десятилетия рост замедлится до удвоения раз в два года. Это наблюдение называют **законом Мура**, хотя оно описывает экономику производства, а не закон природы. Мур говорил о числе транзисторов, а Деннард объяснил, почему вместе с ним растёт частота и не растёт нагрев.',
      'Next to Dennard’s rule stands Gordon Moore’s observation. In 1965 he noticed that the number of components it paid best to put on one chip had grown about twofold every year, and he predicted 65,000 components by 1975. In 1975 Moore revised the forecast: by the end of the decade growth would slow to a doubling every two years. This observation is called **Moore’s law**, although it describes the economics of production, not a law of nature. Moore spoke of the number of transistors, and Dennard explained why the frequency grew along with it while the heating did not.',
      'explain'),
    text('end',
      'Правило Деннарда держится, пока вместе с напряжением можно снижать порог. Порог же нельзя опустить сколько угодно: ниже порога ток закрытого транзистора падает не быстрее чем в десять раз на каждые 60 мВ при комнатной температуре (в транзисторе модели из урока 4.1 на каждые 75 мВ), и с низким порогом закрытые транзисторы текут. Эти 60 мВ задаёт тепловое движение электронов, и уменьшение транзистора их не меняет. Горовиц и соавторы в 2005 году писали, что начиная с технологии 130 нм напряжение питания снижается медленно или не снижается вовсе. Частота до того росла примерно вдвое за поколение, и плотность мощности стала расти по экспоненте. С тех пор производители больше не поднимают частоту с каждым поколением, а тратят новые транзисторы на ядра и специальные блоки. Это и есть ответ аналитику из Ливарии: частоту держит не скорость транзисторов, а тепло, которое кристалл может отвести.',
      'Dennard’s rule holds while the threshold can be lowered together with the voltage. The threshold, however, cannot go down as far as one likes: below the threshold the current of a closed transistor falls no faster than tenfold for every 60 mV at room temperature (for every 75 mV in the model transistor of lesson 4.1), and with a low threshold closed transistors leak. These 60 mV are set by the thermal motion of electrons, and shrinking the transistor does not change them. Horowitz and co-authors wrote in 2005 that from the 130 nm technology onwards the supply voltage has been scaling slowly, if at all. Until then the frequency had grown about twofold per generation, and the power density began to grow exponentially. Since then manufacturers no longer raise the frequency with each generation and spend the new transistors on cores and special units instead. This is the answer for the analyst from Livaria: what holds the frequency back is not the speed of the transistors but the heat the chip can carry away.',
      'explain'),
    quiz('check', L5_QUIZ.map((q) => q.id)),
  ],
};

// ── 4.6 ─────────────────────────────────────────────────────────────────────

export const L6: Lesson = {
  id: 'arch.finfet-gaa',
  block: 'arch',
  title: bi('FinFET, GAA и что дальше', 'FinFET, GAA and what comes next'),
  summary: bi(
    'Когда канал становится совсем коротким, сток своим полем начинает открывать транзистор вместо затвора, и закрытый транзистор течёт. Производители ответили на это тем, что затвор стал охватывать канал со всех сторон: сначала ребро с трёх сторон, затем стопку нанолистов со всех четырёх. Урок показывает эти формы на модели, которую можно поворачивать, и доводит историю до транзисторов, которые пошли в массовое производство в 2025 году.',
    'When the channel becomes very short, the drain starts to turn the transistor on with its field instead of the gate, and a closed transistor leaks. Manufacturers answered by making the gate cover the channel from all sides: first a fin from three sides, then a stack of nanosheets from all four. The lesson shows these shapes on a model you can turn, and brings the story up to the transistors that went into volume production in 2025.'),
  introduces: ['arch.short-channel', 'arch.finfet', 'arch.gaa', 'arch.cfet'],
  uses: ['arch.nmos', 'arch.pmos', 'arch.gate-oxide', 'arch.inversion-channel', 'arch.threshold-voltage', 'arch.static-power', 'arch.dennard-scaling', 'arch.cmos-inverter'],
  tier: 'core',
  minutes: 25,
  sources: both(R.tsmcN2, R.intel18a, R.imecCfet, R.harrisPower, R.sze),
  sections: [
    text('hook',
      'В разрезе из урока 4.1 канал был длиной 1 мкм, и его держал только затвор. Когда длина канала становится сравнимой с глубиной обеднённых областей у истока и стока, поле стока дотягивается до канала и понижает барьер у истока. Порог падает, а закрытый транзистор пропускает всё больше тока. Через оксид толщиной в несколько атомов электроны к тому же проходят насквозь. Всё это называют **короткоканальными эффектами**. Модель ниже начинается с плоского транзистора; укоротите затвор и посмотрите на капли утечки.',
      'In the cross-section of lesson 4.1 the channel was 1 μm long, and only the gate held it. When the channel length becomes comparable with the depth of the depletion regions at the source and drain, the drain’s field reaches the channel and lowers the barrier at the source. The threshold drops, and a closed transistor passes more and more current. Through an oxide a few atoms thick electrons also pass straight through. All this is called **short-channel effects**. The model below starts with a planar transistor; shorten the gate and look at the drops of leakage.',
      'hook'),
    ex('gate3d', 'arch.m04.gate3d',
      bi('Модель проходит по трём формам транзистора. Потом укоротите затвор ручкой и перебирайте формы; перетаскивайте рисунок, чтобы повернуть его. Нажмите на затвор, канал или капли, чтобы прочитать, что это.', 'The model goes through three shapes of transistor. Then shorten the gate with the knob and try the shapes; drag the drawing to turn it. Tap the gate, the channel or the drops to read what they are.'),
      bi('Капли утечки — качественная картина: они показывают направление, в котором меняется ток утечки, а не его величину в каком-либо настоящем транзисторе.', 'The drops of leakage are a qualitative picture: they show the direction in which the leakage current changes, not its size in any real transistor.')),
    text('shapes',
      'В **FinFET** канал поставлен на ребро: это вертикальная полоска кремния, и затвор обнимает её с трёх сторон. В транзисторе с **затвором вокруг канала**, по-английски gate-all-around или GAA, канал разрезан на несколько тонких горизонтальных нанолистов, сложенных стопкой, и затвор окружает каждый со всех четырёх сторон. По странице TSMC, её технология 2 нм, N2, с транзисторами на нанолистах начала массовое производство в четвёртом квартале 2025 года. Intel называет свой вариант RibbonFET: по странице Intel Foundry, это архитектура с затвором вокруг канала, и технология Intel 18A с ней находится в массовом производстве в США.',
      'In a **FinFET** the channel is stood on its edge: it is a vertical strip of silicon, and the gate wraps it on three sides. In a **gate-all-around** transistor, GAA for short, the channel is cut into several thin horizontal nanosheets stacked one above another, and the gate surrounds each one on all four sides. According to TSMC’s page, its 2 nm technology, N2, with nanosheet transistors started volume production in the fourth quarter of 2025. Intel calls its variant RibbonFET: according to Intel Foundry’s page, it is a gate-all-around architecture, and the Intel 18A technology built on it is in high-volume production in the United States.',
      'explain'),
    text('cfet',
      'Следующий шаг пока в лабораториях. В **CFET** nMOS и pMOS стоят не рядом, а один над другим под общим затвором, и пара инвертора занимает площадь одного транзистора. В июне 2024 года исследовательский центр imec сообщил о первых работающих монолитных CFET с нижними и верхними контактами: длина затвора 18 нм, шаг затворов 60 нм, а транзисторы разделены по вертикали на 50 нм. imec рассчитывает применить CFET в одном из будущих поколений производства, которое называет A7.',
      'The next step is still in the labs. In a **CFET** the nMOS and the pMOS stand not side by side but one above the other under a shared gate, and the pair of an inverter takes the area of one transistor. In June 2024 the research centre imec reported the first working monolithic CFETs with bottom and top contacts: a gate length of 18 nm, a gate pitch of 60 nm, and the transistors separated vertically by 50 nm. imec expects to use CFETs in a future generation of manufacturing that it calls A7.',
      'explain'),
    quiz('check', L6_QUIZ.map((q) => q.id)),
  ],
};
