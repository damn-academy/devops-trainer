# Teaching machine

English · [Русский](README.ru.md)

This engine is one configurable stored-program machine shared by the courses of the computer science line. The intro course (csintro) uses it as the toy computer, and the architecture course adds its own machines to it, such as RISC-V and the historical machines, without touching the core. A machine is described as data, a *profile*: its registers, register files, memory, instruction fields and the meaning of every instruction. The core compiles that meaning into closures once per profile, so a run of millions of instructions takes well under a second. A lesson uses the widget `machine`.

## Files

| File | What it holds |
|---|---|
| `core.ts` | Profile types, the register-transfer language, `createState`, `step`, `undo`, `run`, `disasm` |
| `asm.ts` | An assembler driven by the profile: labels, `.org`, `.word`, the profile's data directive, operand templates |
| `profiles/toycpu.ts` | The toy computer of csintro |
| `profiles/ssem.ts` | The Manchester Baby (1948) and Kilburn's program |
| `profiles/index.ts` | `PROFILES`, `registerProfile`, `profileById` |
| `check.ts` | Checking a program by facts after it stops, with cases generated from the seed of the attempt |
| `facts.ts` | Facts in the platform's `dt.facts/v1` format, scope `machine` |
| `seed.ts` | Seeds of attempts, shared with the Turing machine engine |
| `widget.ts`, `machine.css` | The lesson widget |

## How a step works

`step(state)` fetches the instruction word, decodes it by `match` and `mask`, reads the operand fields and runs the instruction's statements. It returns a trace entry with every write (old and new value), the index of the writes that belong to the fetch phase, the memory reads, the ALU event of an addition or subtraction (operands, carries, flags), the output and the input. `undo(state, entry)` restores the state from the entry, which is how the widget goes back. A write over a cell that already ran as an instruction marks `selfModify` on the entry and `selfModified` in the facts. A run ends with one of `halt`, `limit`, `illegal` (a word that matches no instruction) and `input` (IN with the input used up).

## Adding a profile

A profile is a plain object of type `Profile`; register it with `registerProfile(profile)` from the course's own module, and the widget accepts `profile: '<id>'`. The fields:

- `cellBits`, `cells`, `wordBits`, `instrCells`, `endian`: the memory and how many cells an instruction takes. RISC-V uses 8-bit cells, 32-bit words of four cells and little-endian order; the Baby uses 32-bit lines with one line per instruction.
- `regs`: named registers with a role. The roles `pc` and `ir` are required for the view, `acc` is the accumulator, and `flag` registers named Z, N, V and C are set by `alu` and `zn` statements.
- `files`: register files such as `x0…x31`, with `zero: true` for a register that always reads 0, and assembler aliases.
- `fetch`: `post` (fetch at PC, then advance) or `pre` (advance, then fetch, as the Baby's CI did); `pcStep` is the advance in cells.
- `fields`: bit fields of the instruction word. A field may be scattered over several ranges (`[hi, lo, at]`), signed, scaled (`scale: 1` for RISC-V branch offsets that drop bit 0) and relative to the instruction address (`pcrel`).
- `instrs`: `mnem`, `match`, `mask`, an operand template such as `'rd, imm(rs1)'`, the statements `exec`, a sentence `say` for the caption and a `doc`.

The register-transfer language has the expressions `['reg', name]`, `['rf', file, index]`, `['f', field]`, `['mem', addr, bits?]`, `['pc']`, `['ia']` (the instruction's own address), `['in']`, `['s', e, bits]` (read signed), unary `neg`, `not`, `bool` and binary `add`, `sub`, `mul`, `and`, `or`, `xor`, `shl`, `shr`, `sra`, `lt`, `ltu`, `eq`, `ne`, `ge`, `geu`. The statements are `['set', lvalue, e]`, `['alu', 'add' | 'sub', lvalue, a, b]` (sets the flags the profile has and records the adder chain), `['zn', e]`, `['if', cond, then, else?]`, `['out', e]` and `['halt']`. The test suite (`tests/machine-core.test.ts`) builds a small RV32I subset in about forty lines and checks its encodings against the RISC-V specification, which is the pattern for the architecture course.

## The toy computer (toycpu)

The toy computer has 32 cells of 8 bits, an 8-bit accumulator A, a 5-bit program counter, an instruction register and the flags Z, N and V. Numbers are signed bytes from −128 to 127. The top three bits of an instruction are the operation and the low five bits are a cell address, except in the group with the top bits 000:

| Code | Instruction | What it does |
|---|---|---|
| `0x00` | `HALT` | stops the machine |
| `0x01` | `IN` | reads the next input number into A |
| `0x02` | `OUT` | prints A |
| `0x03` | `LOADP` | A ← the cell whose address is in A (indirect load, for beyond tasks) |
| `0x10`–`0x1F` | `LOADI i` | A ← i, a constant from 0 to 15 |
| `0x20 \| a` | `LOAD a` | A ← cell a |
| `0x40 \| a` | `STORE a` | cell a ← A |
| `0x60 \| a` | `ADD a` | A ← A + cell a |
| `0x80 \| a` | `SUB a` | A ← A − cell a |
| `0xA0 \| a` | `JMP a` | jump to a |
| `0xC0 \| a` | `JZ a` | jump to a if Z = 1 |
| `0xE0 \| a` | `JN a` | jump to a if N = 1 |

Twelve instructions with a five-bit address do not fit into three-bit operation codes, so the instructions without an address share the group 000. The assembler writes data with `DATA n`. The ALU of the view is a chain of eight full adders, and subtraction is shown as addition of the inverted operand with a carry of one.

## The Manchester Baby (ssem)

The profile follows the *Programmer's Reference Manual* for the Baby by Christopher P. Burton and David Sharp: 32 lines of 32 bits, digit 0 is the least significant and is drawn on the left, numbers are in two's complement, the line number S sits in digits 0–4 and the function in digits 13–15. The control register CI is incremented before each fetch, so execution starts at line 1 and a jump to the value v continues at line v + 1. The seven functions are `JMP`, `JRP`, `LDN` (load negated), `STO`, `SUB` (functions 4 and 5), `CMP` (skip the next instruction if A is negative) and `STP`.

`kilburn1948(a)` is Kilburn's highest-factor program in the 17-instruction reconstruction by Tom Kilburn and Geoff Tootill (1996), published in G. Tootill, *The Original Original Program*, Resurrection 20 (Computer Conservation Society, 1998). For a = 2¹⁸ the machine executes 2,097,157 instructions, stops at line 17 and leaves the answer minus one, 131,071, in line 20. `kilburnJuly1948(a)` is the amended version of 18 July 1948 from Tootill's notebook, the only listing that survives from 1948; it stops at line 13 with the answer, 131,072, in line 27. The original listing of June 1948 is lost, and line 16 of the reconstruction is uncertain. The programs are historical texts; the comments are ours.

## Checks and facts

A task (`MachineTask`) lists cases: input numbers, cells set before the run and a predicate over the facts after the run, such as `machine.out[0] = 9`. Generated cases come from the seed of the attempt (`seed.ts`), so a program that only memorises the fixed answers fails. The check never reads the program text. The facts scope `machine` holds `profile`, `steps`, `halted`, `reason`, `pc`, `regs`, `files`, `mem` and `smem` (unsigned and signed cells), `out` and `sout`, `inputsUsed`, `selfModified`, `passed` and `tasks`.

## Sources and licence

The code is written anew for this project under the repository's licence. The Baby's instruction set is taken from Burton and Sharp's manual (<https://curation.cs.manchester.ac.uk/computer50/www.computer50.org/mark1/prog98/ssemref.html>); Kilburn's programs come from Resurrection 20 (<https://www.computerconservationsociety.org/resurrection/res20.htm>). The demo lesson is `blocks/machine-demo`.
