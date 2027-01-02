// One sentence or three about a microstep of Krokha-8: who writes the bus
// and what value, who reads it, what else the row does and which row comes
// next. The widget and both models narrate with it, so the words for one
// signal are the same everywhere.

import { bi, type Bi } from '../../../core/i18n';
import { BY_CODE, disasm, has, SIG, SIGNAL_INFO, type Signal } from './isa';
import type { Micro } from './machine';

const does = (s: Signal): Bi => SIGNAL_INFO[SIG[s]].does;
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const and = (xs: string[], w: string) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${w} ${xs[xs.length - 1]}`);

/** The instruction a row belongs to, by the layout of the control store (four rows per operation code). */
export function rowOwner(row: number): string {
  if (row < 3) return 'fetch';
  return BY_CODE.get(row >> 2)?.m ?? '—';
}

function one(m: Micro, L: 'ru' | 'en'): string {
  const ru = L === 'ru';
  const parts: string[] = [];
  const insn = disasm(m.mem[m.at] ?? 0);
  if (m.row === 0) parts.push(ru ? `Начинается выборка команды по адресу ${m.at}.` : `The fetch of the instruction at address ${m.at} begins.`);
  else if (m.row >= 4 && m.row % 4 === 0) parts.push(ru ? `Начинается исполнение команды ${insn}.` : `The execution of ${insn} begins.`);
  const bus = m.bus === null ? '?' : String(m.bus);
  const readers = and(m.readers.map((r) => does(r)[L]), ru ? 'и' : 'and');
  let main: string;
  if (m.conflict) {
    const names = and(m.conflict.drivers.map((d) => `${SIGNAL_INFO[SIG[d.sig]].head[L]} (${d.value})`), ru ? 'и' : 'and');
    main = ru ? `в строке ${m.row} на шину пишут сразу ${names}, поэтому движок отметил конфликт на шине, и значение на ней неизвестно` : `in row ${m.row} ${names} write the bus at once, so the engine reports a bus conflict and the value on it is unknown`;
    if (readers) main += ru ? `, а ${readers}` : `, while ${readers}`;
  } else if (m.writers.length) {
    main = ru ? `в строке ${m.row} ${does(m.writers[0])[L]} (${bus})` : `in row ${m.row} ${does(m.writers[0])[L]} (${bus})`;
    main += readers ? (ru ? `, а ${readers}` : `, and ${readers}`) : (ru ? ', но с шины никто не читает' : ', but nobody reads the bus');
  } else main = ru ? `в строке ${m.row} на шину никто не пишет` : `in row ${m.row} nobody writes the bus`;
  parts.push(`${cap(main)}.`);
  const extra = (['pcinc', 'sub', 'cu', 'fi'] as Signal[]).filter((s) => has(m.ctl, s)).map((s) => does(s)[L]);
  if (extra.length) parts.push(ru ? `Кроме того, ${and(extra, 'и')}.` : `Besides, ${and(extra, 'and')}.`);
  if (has(m.ctl, 'hlt')) parts.push(ru ? 'Точка СТОП останавливает машину.' : 'The HALT dot stops the machine.');
  else if (has(m.ctl, 'disp')) parts.push(ru ? `Блок выбора строки видит код операции ${m.regs.ir >> 4} в регистре IR и переходит к строке ${(m.regs.ir >> 4) * 4}.` : `The row selector sees operation code ${m.regs.ir >> 4} in register IR and goes to row ${(m.regs.ir >> 4) * 4}.`);
  else if (has(m.ctl, 'end')) parts.push(ru ? 'Точка КОН заканчивает команду, и следующей будет строка 0.' : 'The END dot finishes the instruction, and the next row is row 0.');
  else if (has(m.ctl, 'endz')) parts.push(m.regs.z ? (ru ? 'В аккумуляторе ноль, поэтому курсор идёт на следующую строку.' : 'The accumulator holds zero, so the cursor goes on to the next row.') : (ru ? 'В аккумуляторе не ноль, поэтому команда заканчивается и следующей будет строка 0.' : 'The accumulator is not zero, so the instruction ends and the next row is row 0.'));
  return parts.join(' ');
}

/** What happened in this microstep, in both languages. */
export function microCaption(m: Micro): Bi {
  return bi(one(m, 'ru'), one(m, 'en'));
}
