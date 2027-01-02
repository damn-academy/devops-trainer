// The titles and summaries of the living models of module 12, apart from the
// models themselves: the module index registers the explainers with these,
// and the models with their engine load only when a lesson mounts them.

import { bi } from '../../../core/i18n';

export const KROKHA_META = {
  id: 'arch.m12.krokha',
  title: bi('«Кроха-8»: одна команда за несколько тактов', 'Krokha-8: one instruction in several clocks'),
  summary: bi(
    'Учебная машина курса с одной шиной посередине: счётчик команд, регистр адреса, память на 16 байт, регистр команды, аккумулятор A, регистр B, АЛУ и регистр вывода. На каждом микрошаге подсвечены тот, кто пишет на шину, и те, кто с неё читает, а значение на шине написано крупно. Машину считает движок логических схем.',
    'The course machine with one bus in the middle: the program counter, the address register, a 16-byte memory, the instruction register, accumulator A, register B, the ALU and the output register. At every microstep the one who writes the bus and those who read it are lit, and the value on the bus is written in large digits. The logic engine computes the machine.',
  ),
};

export const MATRIX_META = {
  id: 'arch.m12.matrix',
  title: bi('Диодная матрица: память микропрограмм', 'The diode matrix: the control store'),
  summary: bi(
    'Вверху строки памяти микропрограмм «Крохи-8», столбцы — управляющие сигналы, точка в пересечении включает сигнал. Курсор бежит по строкам, а внизу активные столбцы зажигают провода машины. Точки можно ставить и снимать, и движок схем сразу прогоняет программу заново.',
    'At the top are rows of the control store of Krokha-8; the columns are control signals, and a dot at a crossing turns a signal on. The cursor runs down the rows, and at the bottom the active columns light the wires of the machine. Dots can be set and cleared, and the circuit engine runs the program again at once.',
  ),
};
