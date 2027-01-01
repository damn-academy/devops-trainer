// The titles and summaries of the living models of module 8, apart from the
// models themselves: the module index registers the explainers with these,
// and the models with their engine load only when a lesson mounts them.

import { bi } from '../../../core/i18n';

export const RS_META = {
  id: 'arch.m08.rs',
  title: bi('Защёлка RS из двух вентилей НЕ-ИЛИ', 'An SR latch of two NOR gates'),
  summary: bi(
    'Два вентиля НЕ-ИЛИ, выход каждого заведён на вход другого. Вверху схема с текущими значениями проводов, внизу осциллограмма входов S и R и выходов Q и ¬Q, которую записал движок логических схем.',
    'Two NOR gates, each output wired to the other gate’s input. At the top is the circuit with the current values of the wires, at the bottom the waveform of inputs S and R and outputs Q and ¬Q recorded by the logic engine.',
  ),
};

export const EDGE_META = {
  id: 'arch.m08.edge',
  title: bi('Фронт такта и окно установки', 'The clock edge and the setup window'),
  summary: bi(
    'Триггер D из двух защёлок на вентилях НЕ-И. Ручка сдвигает момент, когда D меняется с 0 на 1, относительно фронта такта; осциллограмма показывает такт, D, выход ведущей защёлки и Q, а полоса внизу — что триггер записал при каждом сдвиге.',
    'A D flip-flop of two NAND-gate latches. The knob moves the moment when D changes from 0 to 1 relative to the clock edge; the waveform shows the clock, D, the master latch’s output and Q, and the strip at the bottom shows what the flip-flop stored at every shift.',
  ),
};

export const PALM_META = {
  id: 'arch.m08.palm',
  title: bi('Автомат на ладони: светофор с кнопкой пешехода', 'A machine in the palm of your hand: a traffic light with a pedestrian button'),
  summary: bi(
    'Светофор как конечный автомат. Слева нарисована диаграмма состояний, а справа схема из регистра состояния, логики следующего состояния и ламп. Текущее состояние подсвечено в обоих рисунках.',
    'A traffic light as a finite-state machine. On the left is the state diagram, on the right the circuit: the state register, the next-state logic and the lamps. The current state is lit in both drawings.',
  ),
};

export const SRAM_META = {
  id: 'arch.m08.sram',
  title: bi('Ячейка SRAM из шести транзисторов', 'A six-transistor SRAM cell'),
  summary: bi(
    'Два инвертора в кольце хранят бит на узлах Q и ¬Q, два ключа на линии слова подключают их к линиям бита. На каждом транзисторе написано, открыт он или закрыт.',
    'Two inverters in a ring hold a bit on nodes Q and ¬Q, and two switches on the word line connect them to the bit lines. Each transistor is labelled open or closed.',
  ),
};

export const OVERCLOCK_META = {
  id: 'arch.m08.overclock',
  title: bi('Разгон: предельная частота такта', 'Overclocking: the maximum clock frequency'),
  summary: bi(
    'Регистр R1 считает такты, сумматор из вентилей прибавляет 5, регистр R2 записывает сумму на следующем фронте. Ручки задают период такта и задержку такта R2; таблица показывает каждый фронт, а полоса — при каких периодах движок видит ошибки.',
    'Register R1 counts clocks, an adder of gates adds 5, and register R2 stores the sum on the next edge. The knobs set the clock period and the delay of R2’s clock; the table shows every edge, and the strip shows at which periods the engine sees errors.',
  ),
};
