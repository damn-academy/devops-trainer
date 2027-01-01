// The titles and summaries of the two living models of module 11, apart
// from the models: the module index registers the explainers with these,
// and the models with their engine load only when a lesson mounts them.

import { bi } from '../../../core/i18n';

export const DATAPATH_META = {
  id: 'arch.m11.datapath',
  title: bi('Тракт данных однотактного процессора', 'The datapath of a single-cycle processor'),
  summary: bi(
    'Процессор курса выполняет маленькую программу, и за каждый такт одна команда проходит по тракту данных от счётчика команд до записи результата. Провода, по которым сейчас идут данные, подсвечены и подписаны шестнадцатеричными значениями, а блоки, которые команде не нужны, серые. Под схемой — команда в битах и поля, которые уходят в регистровый файл, генератор констант и блок управления.',
    'The course’s processor runs a small program, and in every clock period one instruction passes through the datapath from the program counter to the write of the result. The wires that carry data now are lit and labelled with hexadecimal values, and the blocks the instruction does not need are grey. Under the drawing is the instruction in bits with the fields that go to the register file, the immediate generator and the control unit.',
  ),
};

export const LONGEST_META = {
  id: 'arch.m11.longest',
  title: bi('Самый длинный путь', 'The longest path'),
  summary: bi(
    'Для каждой из пяти команд, add, addi, lw, sw и beq, движок логических схем прогоняет в режиме задержек цепочку блоков, через которые эта команда проходит, и измеряет, когда её результат готов. Полосы показывают время каждой команды в условных единицах, а вертикальная черта — период такта, который должен покрыть самую медленную из них.',
    'For each of five instructions, add, addi, lw, sw and beq, the logic engine runs the chain of blocks the instruction passes through in delay mode and measures when its result is ready. The bars show the time of each instruction in model units, and the vertical line is the clock period that has to cover the slowest of them.',
  ),
};
