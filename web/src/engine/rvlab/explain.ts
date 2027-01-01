// Explanations for the learner: what an exception or an interrupt means and
// why the machine stopped, as full sentences in Russian and English.

import type { Bi } from '../../core/i18n';
import { disasm } from './disasm';
import type { Halt } from './machine';

const hex = (v: number) => '0x' + (v >>> 0).toString(16).padStart(8, '0');

const MODE_RU = ['в режиме пользователя', 'в режиме супервизора', '', 'в машинном режиме'];
const MODE_EN = ['in user mode', 'in supervisor mode', '', 'in machine mode'];

/** What an exception (irq false) or an interrupt with this code means. */
export function explainTrap(code: number, irq: boolean, tval: number, pc: number, word?: number): Bi {
  if (irq) {
    switch (code) {
      case 1:
      case 3:
        return { ru: 'Пришло программное прерывание: другое ядро или сама программа записали единицу в регистр запроса прерывания.', en: 'A software interrupt arrived: another hart or the program itself wrote a one into the interrupt request register.' };
      case 5:
      case 7:
        return { ru: 'Сработал таймер: время машины дошло до значения, записанного в регистр сравнения mtimecmp.', en: 'The timer fired: the machine time reached the value written into the compare register mtimecmp.' };
      case 9:
      case 11:
        return { ru: 'Устройство потребовало внимания процессора: контроллер прерываний передал ядру запрос от UART, клавиатуры, DMA или GPIO.', en: 'A device asked for attention: the interrupt controller passed a request from the UART, the keyboard, DMA or GPIO to the hart.' };
    }
    return { ru: `Пришло прерывание с номером ${code}.`, en: `Interrupt number ${code} arrived.` };
  }
  switch (code) {
    case 0:
      return { ru: `Программа перешла на адрес ${hex(tval)}, который не делится на 4, а команды лежат только по адресам, кратным 4.`, en: `The program jumped to ${hex(tval)}, which is not a multiple of 4, and instructions sit only at addresses that are multiples of 4.` };
    case 1:
      return { ru: `По адресу ${hex(tval)} нет памяти, из которой можно взять команду: программа перешла туда, где ничего нет.`, en: `There is no memory at ${hex(tval)} to fetch an instruction from: the program jumped to a place where nothing is.` };
    case 2: {
      const w = word ?? tval;
      const d = disasm(w, pc);
      return d
        ? { ru: `Команда ${d} по адресу ${hex(pc)} недоступна в текущем режиме или обращается к регистру управления, которого нет или который нельзя менять.`, en: `The instruction ${d} at ${hex(pc)} is not allowed in the current mode, or it accesses a control register that does not exist or cannot be changed.` }
        : { ru: `Слово ${hex(w)} по адресу ${hex(pc)} не является командой RISC-V: программа, скорее всего, дошла до данных или до пустой памяти.`, en: `The word ${hex(w)} at ${hex(pc)} is not a RISC-V instruction: the program has most likely run into data or empty memory.` };
    }
    case 3:
      return { ru: `Команда ebreak по адресу ${hex(pc)} остановила программу, как точка останова.`, en: `The ebreak instruction at ${hex(pc)} stopped the program like a breakpoint.` };
    case 4:
    case 6:
      return {
        ru: `Программа ${code === 4 ? 'читала' : 'записывала'} данные по адресу ${hex(tval)}, который не делится на их размер, а эта машина требует выровненных адресов.`,
        en: `The program ${code === 4 ? 'read' : 'wrote'} data at ${hex(tval)}, which is not a multiple of the data size, and this machine requires aligned addresses.`,
      };
    case 5:
    case 7:
      return {
        ru: `Программа ${code === 5 ? 'читала' : 'записывала'} память по адресу ${hex(tval)}, а там нет ни памяти, ни устройства${code === 7 ? ', или туда нельзя писать, как в ПЗУ шрифта' : ''}.`,
        en: `The program ${code === 5 ? 'read' : 'wrote'} memory at ${hex(tval)}, and there is neither memory nor a device there${code === 7 ? ', or it cannot be written, like the font ROM' : ''}.`,
      };
    case 8:
    case 9:
    case 11:
      return { ru: `Программа выполнила команду ecall ${MODE_RU[code - 8]}: так программа обращается к операционной системе с просьбой что-то сделать.`, en: `The program executed ecall ${MODE_EN[code - 8]}: this is how a program asks the operating system to do something for it.` };
    case 12:
    case 13:
    case 15: {
      const what = code === 12 ? ['взять команду', 'fetch an instruction'] : code === 13 ? ['прочитать данные', 'read data'] : ['записать данные', 'write data'];
      return {
        ru: `Программа хотела ${what[0]} по виртуальному адресу ${hex(tval)}, но таблица страниц не отображает этот адрес или не разрешает такое обращение.`,
        en: `The program tried to ${what[1]} at the virtual address ${hex(tval)}, but the page table does not map this address or does not allow this access.`,
      };
    }
  }
  return { ru: `Произошло исключение с номером ${code}.`, en: `Exception number ${code} occurred.` };
}

/** Why the machine stopped. */
export function explainHalt(h: Halt, word?: number): Bi {
  switch (h.reason) {
    case 'exit':
      return { ru: `Программа завершилась с кодом ${h.code}.`, en: `The program finished with exit code ${h.code}.` };
    case 'ebreak':
      return { ru: `Программа остановилась на команде ebreak по адресу ${hex(h.pc ?? 0)}.`, en: `The program stopped at the ebreak instruction at ${hex(h.pc ?? 0)}.` };
    case 'idle':
      return {
        ru: 'Все ядра ждут прерывания командой wfi, а ни таймер, ни устройства его не пришлют, поэтому машина остановилась.',
        en: 'Every hart waits for an interrupt in wfi, and neither the timer nor a device will send one, so the machine stopped.',
      };
    default: {
      const e = explainTrap(h.cause ?? 0, false, h.tval ?? 0, h.pc ?? 0, word);
      return {
        ru: `${e.ru} Обработчик ловушек не установлен (в mtvec ноль), поэтому машина остановилась, а не перешла к обработчику.`,
        en: `${e.en} No trap handler is installed (mtvec is zero), so the machine stopped instead of jumping to a handler.`,
      };
    }
  }
}
