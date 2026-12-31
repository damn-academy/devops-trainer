// The Manchester Small-Scale Experimental Machine ("Baby", 1948) as a profile
// of the teaching machine. Facts are taken from the SSEM Programmer's
// Reference Manual by Chris Burton and David Sharp
// (https://curation.cs.manchester.ac.uk/computer50/www.computer50.org/mark1/prog98/ssemref.html):
//
// - the store holds 32 lines of 32 binary digits; digit 0 is the least
//   significant and is written on the left;
// - negative numbers are in complement (two's complement) form;
// - an instruction keeps the line number S in digits 0–4 and the function
//   number in digits 13–15; the other digits are ignored;
// - "The CI is always incremented just prior to fetching an instruction",
//   so with CI = 0 the first instruction executed is in line 1, and a jump
//   to the value v continues at line v + 1;
// - there are seven functions: 0 JMP S (CI ← line S), 1 JRP S (CI ← CI +
//   line S), 2 LDN S (A ← −line S), 3 STO S, 4 and 5 SUB S, 6 CMP (skip the
//   next instruction if A is negative), 7 STP (halt).
//
// The two programs are Kilburn's highest-factor routine. The original
// listing of 21 June 1948 is lost; KILBURN_1948 is the 17-instruction
// reconstruction made by Tom Kilburn and Geoff Tootill on 31 March 1996 and
// published by Tootill in "The Original Original Program", Resurrection 20
// (Computer Conservation Society, 1998),
// https://www.computerconservationsociety.org/resurrection/res20.htm.
// KILBURN_JULY_1948 is the "Amended Version" of 18 July 1948 from Tootill's
// notebook, the only listing that survives from 1948 (same source). Both are
// historical texts in the public domain as facts; the comments are ours.

import { bi } from '../../../core/i18n';
import type { Expr, Profile } from '../core';

const A: ['reg', string] = ['reg', 'A'];
const S: ['mem', Expr] = ['mem', ['f', 's']];

export const ssem: Profile = {
  id: 'ssem',
  title: bi('Манчестерская «Бэби» (SSEM, 1948)', 'The Manchester Baby (SSEM, 1948)'),
  summary: bi(
    'Первая машина, выполнившая программу из собственной памяти: 32 строки по 32 бита на трубке Уильямса, аккумулятор A, счётчик команд CI и семь команд.',
    'The first machine that ran a program from its own memory: 32 lines of 32 bits on a Williams tube, the accumulator A, the control instruction register CI and seven instructions.',
  ),
  cellBits: 32,
  cells: 32,
  wordBits: 32,
  instrCells: 1,
  fetch: 'pre',
  pcStep: 1,
  signed: true,
  bitOrder: 'lsb',
  dataDirective: 'NUM',
  regs: [
    { name: 'CI', bits: 32, role: 'pc', title: bi('счётчик команд (control instruction)', 'control instruction'), doc: bi('Адрес текущей команды. Машина прибавляет к нему единицу перед тем, как взять следующую команду.', 'The address of the current instruction. The machine adds one to it before it fetches the next instruction.') },
    { name: 'PI', bits: 32, role: 'ir', title: bi('текущая команда (present instruction)', 'present instruction'), doc: bi('Команда, которую машина сейчас выполняет.', 'The instruction the machine is executing now.') },
    { name: 'A', bits: 32, role: 'acc', title: bi('аккумулятор', 'accumulator'), doc: bi('Единственный рабочий регистр машины.', 'The only working register of the machine.') },
  ],
  fields: [{ name: 's', parts: [[4, 0]], kind: 'addr' }],
  instrs: [
    {
      mnem: 'JMP', match: 0 << 13, mask: 7 << 13, operands: 's', exec: [['set', ['pc'], S]],
      say: bi('JMP {s}: машина записала в CI число {m} из строки {s}, поэтому следующей выполнится строка {next}.', 'JMP {s}: the machine copied the number {m} from line {s} into CI, so line {next} runs next.'),
      doc: bi('Скопировать содержимое строки S в CI (косвенный переход).', 'Copy the contents of line S into CI (an indirect jump).'),
    },
    {
      mnem: 'JRP', match: 1 << 13, mask: 7 << 13, operands: 's', exec: [['set', ['pc'], ['add', ['pc'], S]]],
      say: bi('JRP {s}: машина прибавила к CI число {m} из строки {s}, поэтому следующей выполнится строка {next}.', 'JRP {s}: the machine added the number {m} from line {s} to CI, so line {next} runs next.'),
      doc: bi('Прибавить содержимое строки S к CI (относительный переход).', 'Add the contents of line S to CI (a relative jump).'),
    },
    {
      mnem: 'LDN', match: 2 << 13, mask: 7 << 13, operands: 's', exec: [['set', A, ['neg', S]]],
      say: bi('LDN {s}: машина загрузила в аккумулятор число из строки {s} с обратным знаком, и там оказалось {acc}.', 'LDN {s}: the machine loaded the number in line {s} into the accumulator with its sign reversed, giving {acc}.'),
      doc: bi('Загрузить в аккумулятор содержимое строки S с обратным знаком.', 'Load the contents of line S, negated, into the accumulator.'),
    },
    {
      mnem: 'STO', match: 3 << 13, mask: 7 << 13, operands: 's', exec: [['set', ['mem', ['f', 's']], A]],
      say: bi('STO {s}: машина записала число {acc} из аккумулятора в строку {s}.', 'STO {s}: the machine wrote the number {acc} from the accumulator into line {s}.'),
      doc: bi('Записать содержимое аккумулятора в строку S.', 'Copy the accumulator into line S.'),
    },
    {
      mnem: 'SUB', match: 4 << 13, mask: 7 << 13, operands: 's', exec: [['alu', 'sub', A, A, S]],
      say: bi('SUB {s}: машина вычла {y} из строки {s} из {x} в аккумуляторе, и там оказалось {r}.', 'SUB {s}: the machine subtracted {y} in line {s} from {x} in the accumulator, giving {r}.'),
      doc: bi('Вычесть содержимое строки S из аккумулятора.', 'Subtract the contents of line S from the accumulator.'),
    },
    {
      mnem: 'SUB', match: 5 << 13, mask: 7 << 13, operands: 's', exec: [['alu', 'sub', A, A, S]],
      say: bi('SUB {s}: машина вычла {y} из строки {s} из {x} в аккумуляторе, и там оказалось {r}.', 'SUB {s}: the machine subtracted {y} in line {s} from {x} in the accumulator, giving {r}.'),
      doc: bi('То же, что функция 4: вычесть содержимое строки S из аккумулятора.', 'The same as function 4: subtract the contents of line S from the accumulator.'),
    },
    {
      mnem: 'CMP', match: 6 << 13, mask: 7 << 13, operands: '', exec: [['if', ['lt', ['s', A, 32], 0], [['set', ['pc'], ['add', ['pc'], 1]]]]],
      say: bi('CMP: {cmp}', 'CMP: {cmp}'),
      doc: bi('Пропустить следующую команду, если число в аккумуляторе отрицательное.', 'Skip the next instruction if the accumulator is negative.'),
    },
    {
      mnem: 'STP', match: 7 << 13, mask: 7 << 13, operands: '', exec: [['halt']],
      say: bi('STP: машина зажгла лампу «Стоп» и остановилась.', 'STP: the machine lit the Stop lamp and halted.'),
      doc: bi('Зажечь лампу «Стоп» и остановить машину.', 'Light the Stop lamp and halt the machine.'),
    },
  ],
};

/** The number whose highest proper factor the 1948 run found: 2^18. */
export const KILBURN_A = 2 ** 18;

/**
 * Kilburn's highest-factor routine, the 17-instruction original as
 * reconstructed by Kilburn and Tootill in 1996 (Resurrection 20). It tries
 * every b from a − 1 downwards, divides by repeated subtraction and stops
 * when the remainder is zero; line 20 then holds the answer minus one, as
 * the 21 June 1948 notebook page says ("line 20 Answer −1"). Tootill notes
 * that line 16 is uncertain; this listing keeps JMP 23 (back to line 2),
 * which Kilburn concluded was correct.
 */
export function kilburn1948(a = KILBURN_A): string {
  return `; Kilburn's highest-factor routine, 21 June 1948
; (reconstruction by Kilburn and Tootill, 1996)
        .org 1
        LDN 18    ; clear the accumulator
        LDN 19    ; load +a
        SUB 20    ; trial subtraction
        CMP       ; negative: the division is over
        JRP 21    ; still positive: back two lines
        SUB 22    ; add back b
        STO 24    ; the remainder r
        LDN 22    ; +b
        SUB 23    ; b - 1
        STO 20
        LDN 20
        STO 22    ; -b for the next trial
        LDN 24    ; -r
        CMP
        JMP 25    ; remainder zero: go to line 17
        JMP 23    ; not zero: go to line 2
        STP
        NUM 0           ; line 18
        NUM ${-a}       ; line 19: -a
        NUM ${a - 1}    ; line 20: b, starts at a - 1
        NUM -3          ; line 21
        NUM ${-(a - 1)} ; line 22: -b
        NUM 1           ; line 23
        NUM 0           ; line 24: the remainder
        NUM 16          ; line 25
`;
}

/** The amended version of 18 July 1948 from Tootill's notebook; it stops at line 13 with the answer in line 27. */
export function kilburnJuly1948(a = KILBURN_A): string {
  return `; Kilburn's highest-factor routine, amended version of 18 July 1948
; (Tootill's notebook)
        .org 1
        LDN 24    ; load -b1
        STO 26
        LDN 26    ; load +b1
        STO 27
        LDN 23    ; load a
        SUB 27    ; trial subtraction
        CMP
        JRP 20    ; still positive: back two lines
        SUB 26    ; add back b
        STO 25    ; +r
        LDN 25    ; -r
        CMP       ; remainder zero?
        STP       ; yes
        LDN 26    ; +b
        SUB 21    ; b(n+1) = b(n) - 1
        STO 27
        LDN 27
        STO 26
        JMP 22    ; to line 5
        NUM -3          ; line 20
        NUM 1           ; line 21
        NUM 4           ; line 22
        NUM ${-a}       ; line 23: -a
        NUM ${a - 1}    ; line 24: b1 = a - 1
        NUM 0           ; line 25: r
        NUM 0           ; line 26: -b
        NUM 0           ; line 27: b
`;
}
