// Offline help page of the machine engine for the beyond task of the module
// 17 exam (source `damn.academy`, the engine's own help): the indirect load
// LOADP of the toy computer. The text follows engine/machine/profiles/toycpu.ts
// and was checked by running the reference program
// (tests/csintro-m17-machine.test.ts).

import type { DocPage } from '../../../core/types';

export const LOADP_DOC: DocPage = {
  id: 'web/damn.academy/engines/machine/loadp',
  source: 'damn.academy',
  title: 'Toy computer: the indirect load LOADP',
  version: '1',
  sections: [
    { id: 'SYNOPSIS', title: 'Synopsis', body: 'LOADP\n\nMachine code: 00000011 (3). No operand.' },
    { id: 'DESCRIPTION', title: 'Description', body: 'LOADP takes the number in the accumulator A as the address of a cell and loads the contents of that cell into A. Only the low five bits of A are used, so the address is always one of the 32 cells. The flags Z and N are set from the loaded number, as after LOAD.\n\nLOAD a reads a cell whose address is written in the instruction and cannot change while the program runs. LOADP reads a cell whose address the program has computed, so a loop can walk over neighbouring cells: keep the address in a cell of its own, load it, run LOADP, and add one to the stored address on every round.' },
    { id: 'EXAMPLE', title: 'Example: read cell 20 through a pointer', body: '        LOAD ptr     ; A = 20, the address\n        LOADP        ; A = cell[20] = 99\n        OUT          ; prints 99\n        HALT\nptr:    DATA 20\n        .org 20\n        DATA 99\n\nThe cell ptr is called a pointer: it holds not a value but the address of a value.' },
  ],
};
