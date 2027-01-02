# Module 12: microprogrammed control on «Кроха-8»

«Кроха-8» is the course's own 8-bit single-bus accumulator machine. It is a ready circuit of the `logic` engine (`machine.ts`), run by the cycle simulator, so a microprogram that opens two buffers onto the bus with different values gets the engine's own bus conflict with both drivers named. `isa.ts` holds the same machine as plain data: the instruction set, the microinstruction format, the reference microprograms, an assembler and a reference interpreter that the tests compare with the circuit.

## Units

PC (4 bits), MAR (4 bits), a 16-byte RAM addressed by MAR, IR (8 bits), accumulator A, register B, an ALU computing A + B or A + ¬B + carry-in, flag C, the output register OUT, and the microinstruction counter (6 bits) with its microsequencer. Flag Z is not stored: it is `A == 0`, computed by an eight-input NOR gate. Every unit that writes the bus does so through a tri-state buffer.

## Instruction set

One byte per instruction: the high nibble is the operation code, the low nibble an address `a` or a number `n`.

| Code | Instruction | Effect |
| --- | --- | --- |
| 0 | NOP | nothing |
| 1 | LDA a | A = M[a] |
| 2 | ADD a | A = A + M[a], C = carry, B = M[a] |
| 3 | SUB a | A = A − M[a], C = carry of A + ¬M[a] + 1, B = M[a] |
| 4 | STA a | M[a] = A |
| 5 | LDI n | A = n |
| 6 | JMP a | PC = a |
| 7 | JZ a | PC = a if A == 0 |
| 9 | SWP | swap A and B (exam) |
| A | SBC a | A = A + ¬M[a] + C, C = carry (exam) |
| B | LDN a | A = M[M[a]] (exam) |
| C | SUBI n | A = A − n, C = carry (lab) |
| E | OUT | OUT = A |
| F | HLT | halt |

Codes 8 and D are free. The assembler (`assemble`) takes statements separated by `;`, `N:` sets the address and `.x` emits a data byte.

## Microinstruction format

Horizontal, 21 bits, one bit per signal, in this order:

| Group | Signals |
| --- | --- |
| write the bus | `pco` PC→, `ramo` RAM→, `iro` IR→ (low nibble), `ao` A→, `bo` B→, `alo` Σ→ |
| read the bus | `mari` →MAR, `rami` →RAM, `iri` →IR, `ai` →A, `bi` →B, `pci` →PC, `outi` →OUT |
| ALU, PC and halt | `pcinc` PC+1, `sub` − (invert B, carry-in 1), `cu` +C (carry-in from flag C), `fi` →C, `hlt` HALT |
| next row | `disp` DISP (next row = opcode × 4), `end` END (next row = 0), `endz` Z? (next row = 0 if A ≠ 0, else the row below) |

Without a next-row bit the next row is the current one plus one. The control store has 64 rows; instruction `k` owns rows `4k … 4k+3`. Rows 0–2 are the shared fetch: `pco mari`, `ramo iri pcinc`, `disp`. Registers store the bus on the clock edge, so a value written into MAR in one row addresses memory only from the next row.

## Tasks

`TASKS` in `isa.ts` lists the editor tasks (ADD, JZ, SUBI, SWP, SBC, LDN) with their test programs. `checkTask` runs each program on the circuit with the learner's four rows and compares A, the output, memory, flag C and PC (and B for SWP) with the reference interpreter; a row with two bus writers fails even when their values happen to agree.
