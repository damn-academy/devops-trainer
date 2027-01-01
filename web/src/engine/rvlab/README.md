# rvlab: the teaching RISC-V machine

English · [Русский](README.ru.md)

rvlab is the RISC-V computer of the architecture course (`arch`). The platform's `rv64` emulator runs Linux on RV64; the course also needs a small 32-bit machine on which a learner steps through a program instruction by instruction, watches interrupts arrive from a timer or a keyboard, drives a stepper motor from GPIO pins and compares a processor built in the logic simulator with a reference. rvlab is that machine: an emulator of RV32IMA with Zicsr and Zifencei, the machine, supervisor and user modes, Sv32 virtual memory and up to four harts, together with an assembler, an ELF loader, devices mapped into memory, a journal for stepping back, a trace stream for the microarchitecture simulators and checks by facts. It is TypeScript without runtime dependencies and runs in a browser tab or in Node. The user interface (editor, registers, memory view) is not part of this directory; later packages of the course build it on top of the API below.

## Files

| File | What it holds |
|---|---|
| `machine.ts` | `Machine`: memory, devices, the scheduler of harts, `run`, `step`, `retire`, `undo`, breakpoints, the journal and the trace hook |
| `hart.ts` | One hart: the interpreter `exec`, CSRs, traps and interrupts, Sv32 translation, PMP |
| `devices.ts` | Power device, CLINT, PLIC, UART, keyboard, GPIO with the peripherals of module 23, DMA, framebuffer control |
| `map.ts` | The memory map and interrupt numbers |
| `asm.ts`, `isa.ts` | The assembler and the instruction table |
| `disasm.ts` | The disassembler |
| `elf.ts` | The ELF32 loader |
| `explain.ts` | Explanations of exceptions, interrupts and stops for the learner, in Russian and English |
| `trace.ts` | The `arch.trace/v1` stream |
| `facts.ts`, `check.ts` | Facts `rvlab.facts/v1` and checking a program on hidden inputs |
| `cosim.ts` | The reference for the logic simulator's co-simulation harness |
| `demos.ts` | Programs that a lesson starts already running |
| `screen.ts` | The framebuffer as RGBA pixels for a canvas |
| `font8x8.ts` | The 8×8 font ROM |
| `ui/view.ts`, `ui/view.css`, `ui/task.ts`, `ui/lib.ts` | The learner's view (the widget `rvlab.view`), the program task, the harness and the course's print library |
| `module.ts`, `ui/index.ts` | The lazy registration of the widget `rvlab.view` |
| `riscv-tests/build.sh`, `riscv-tests.test.ts` | Building riscv-tests and running them on rvlab |
| `*.test.ts` | Tests of the engine (Node, vitest) |

## Quick start

```ts
import { Machine, assemble, loadProgram, explainHalt } from './index';

const r = assemble(`
    la   a0, msg
    li   t0, 0x10000000     # the UART
1:  lbu  t1, 0(a0)
    beqz t1, 2f
    sb   t1, 0(t0)
    addi a0, a0, 1
    j    1b
2:  li   a7, 93             # exit(0)
    li   a0, 0
    ecall
    .data
msg: .string "Hello\\n"`);
if (!r.ok) console.log(r.errors.map((e) => `${e.line}: ${e.msg.en}`));
const m = new Machine();
loadProgram(m, r);
m.run(1_000_000);
console.log(m.uart.text(), explainHalt(m.halted!).en); // "Hello\n", "The program finished with exit code 0."
```

## The machine

`new Machine(config)` takes:

| Field | Default | Meaning |
|---|---|---|
| `harts` | 1 | number of harts, 1 to 4; all start at the entry and tell themselves apart by `mhartid` |
| `ramSize` | 1 MiB | RAM size, up to 64 MiB |
| `ramBase` | `0x8000_0000` | where RAM starts: `0x8000_0000` or 0 (for processors from the logic simulator that fetch from address 0; RAM is then at most 1 MiB, so that it ends below the power device) |
| `seed` | 1 | the seed of the interleaving of harts |
| `quantum` | 8 | the longest slice one hart runs before the scheduler may switch (several harts) |
| `misaligned` | true | misaligned loads and stores are carried out; `false` makes them raise exceptions 4 and 6 |
| `pmp` | 0 | number of PMP entries, 0 or 16; with 16, user and supervisor code needs a PMP entry, as on real hardware |
| `stopOnUnhandledTrap` | true | stop on an exception while `mtvec` is 0, see below |
| `idle` | `'halt'` | when every hart waits in `wfi` and nothing will wake it: stop (`'halt'`) or return to the caller and wait for input (`'wait'`, for an interactive view) |
| `tohost` | — | the address of `tohost` of riscv-tests |

**Time.** The machine has one clock, `m.time`, in ticks. One tick is one microsecond of model time, and every hart executes one instruction per tick, so the machine runs at 1 MHz of model time. `mtime`, `rdtime`, PWM periods, the stepper's inertia and the DMA rate are all measured in ticks. When every hart waits in `wfi`, the clock jumps to the next event (a timer compare, scheduled input, the end of a DMA transfer).

**How a program stops.** A program stops the machine in one of four ways, and `m.halted` says which: `exit` with a code, `ebreak`, `trap` and `idle`.

- The power device: a write of `0x5555` to `0x0010_0000` stops the machine with code 0, a write of `0x3333 | code << 16` stops it with that code. This works in any mode and with trap handlers installed.
- While no trap handler is installed (`mtvec` is 0, its value after reset), an exception stops the machine instead of jumping to address 0: `ecall` with `a7 = 93` is `exit(a0)` as in Linux, `ebreak` stops like a breakpoint, and any other exception stops with `reason: 'trap'` and its cause, address and `mtval`. So a beginner's program can end with `ecall` and a crash is explained instead of running into empty memory. Once a program sets `mtvec`, exceptions go to its handler as the specification says.
- `idle`: every hart waits in `wfi` and neither the timer nor a device will wake it.

`explainHalt(m.halted)` and `explainTrap(cause, irq, tval, pc)` turn these into full sentences in Russian and English.

**Running.**

- `m.run(limit)` runs up to `limit` instructions (all harts together) and returns `{ reason: 'halt' | 'limit' | 'breakpoint' | 'idle', steps }`. This is the fast path.
- `m.step()` executes one step and returns a `StepRecord`: one instruction of one hart (`kind: 'insn'`, or `'trap'` when it raised an exception), the entry into an interrupt handler (`'irq'`), or a jump of time while all harts wait (`'idle'`). The record carries the hart, time, `pc`, the instruction word, the mode, the destination and source registers, the value written, every data read and write with virtual and physical address, size and value, the branch outcome and target, the trap and the next `pc`.
- `m.breakpoints` is a set of addresses; `run` stops before executing an instruction at one of them and continues past it on the next call.
- `m.setJournal(n)` keeps the last `n` steps; `m.undo()` walks one step back, restoring registers, CSRs, memory, devices, time and the scheduler. While the journal is on, `run` goes step by step. Going forward again after `undo` repeats the same run.
- `m.setTrace(sink)` sends every step to `sink`; `captureTrace(m, n)` returns a header and events of `arch.trace/v1`.
- Input from outside: `m.uart.input(m, text, at?)`, `m.kbd.press(m, keys, at?)`, `m.gpio.setInput(m, pin, level)`; `at` schedules input at a model time.

**Several harts.** The harts share memory and devices. The scheduler works in rounds: in each round every runnable hart runs a slice of the same length, drawn from the seed between 1 and `quantum`, in an order also drawn from the seed. The same program with the same seed always gives the same interleaving, and another seed gives another one, which is how module 20 shows a race that loses increments (demo `race`) and atomics that do not (demo `atomic`). LR/SC reservations are broken by another hart's store to the reserved word.

## Memory map

The power device, the CLINT, the PLIC, the UART and RAM sit at the addresses they have on the QEMU `virt` board (`virt_memmap` in QEMU's `hw/riscv/virt.c`), and the UART is interrupt source 10 as there; their registers are a subset of the real devices, so what a learner reads about those devices elsewhere holds here. The course's own devices sit after the UART. All registers are 32-bit words except those of the UART, which are bytes.

| Address | Size | Device |
|---|---|---|
| `0x0010_0000` | 4 KiB | power device (SiFive test finisher) |
| `0x0200_0000` | 64 KiB | CLINT: timer and software interrupts |
| `0x0C00_0000` | 4 MiB | PLIC: interrupt controller of devices |
| `0x1000_0000` | 256 B | UART (16550 subset) |
| `0x1000_1000` | 256 B | keyboard port |
| `0x1000_2000` | 256 B | GPIO with PWM and the peripherals of module 23 |
| `0x1000_3000` | 256 B | DMA |
| `0x1000_4000` | 256 B | framebuffer control |
| `0x1100_0000` | 12 KiB | framebuffer pixels |
| `0x1200_0000` | 768 B | font ROM, 8×8, read-only |
| `0x8000_0000` | 1 MiB (configurable) | RAM; programs start at its beginning |

An access to any other address raises an access fault (exceptions 1, 5, 7); a write to the font ROM raises exception 7.

**Power device** (`0x0010_0000`): writing `0x5555` stops the machine with exit code 0; writing `0x3333 | code << 16` stops it with `code`.

**CLINT** (`0x0200_0000`): `msip` of hart *h* at `+4h` (bit 0 raises the machine software interrupt); `mtimecmp` of hart *h* at `+0x4000 + 8h` (low word, high word at `+4`), reset value all ones; `mtime` at `+0xBFF8` (low) and `+0xBFFC` (high). The timer interrupt of a hart is pending while `mtime ≥ mtimecmp`.

**PLIC** (`0x0C00_0000`), sources 1–31, two contexts per hart (context 2*h* is machine mode, 2*h* + 1 supervisor mode): priority of source *s* at `+4s` (0–7, 0 disables); pending bits at `+0x1000`; enable bits of context *c* at `+0x2000 + 0x80c`; threshold of context *c* at `+0x20_0000 + 0x1000c`; claim and complete at `+0x20_0004 + 0x1000c`. Sources: UART 10, keyboard 11, DMA 12, GPIO 13. Lines are level-triggered: a source that is still asserted after completion becomes pending again.

**UART** (`0x1000_0000`, byte registers): `+0` RBR when read (next received byte) and THR when written (the byte is sent at once, `m.uart.out`); `+1` IER (bit 0 interrupt when a byte arrives, bit 1 interrupt when the transmitter is empty); `+2` IIR when read (`0xC1` nothing, `0xC4` data, `0xC2` transmitter empty) and FCR when written (ignored); `+3` LCR (bit 7 switches `+0`/`+1` to the divisor latch, which is stored and has no effect); `+4` MCR; `+5` LSR (bit 0 data ready, bits 5 and 6 always 1); `+6` MSR; `+7` SCR.

**Keyboard** (`0x1000_1000`): `+0` DATA (reading takes the next key code, 0 when empty); `+4` STATUS (bit 0 a key is waiting, bits 8–15 the number of keys); `+8` CTRL (bit 0 interrupt while keys wait). Key codes: ASCII for printable keys, 10 Enter, 8 Backspace, 27 Escape, `0x80`–`0x83` arrows left, right, up, down.

**GPIO** (`0x1000_2000`): `+0x00` OUT (pin levels, read and write); `+0x04` IN (input pins); `+0x08` SET and `+0x0C` CLR (write ones to set or clear bits of OUT); `+0x10` IRQ_EN (interrupt on a rising edge of these input pins); `+0x14` IRQ_PEND (write ones to clear); `+0x20` PWM_PERIOD and `+0x24` PWM_DUTY in ticks; `+0x28` PWM_CTRL (bit 0 enable, bits 8–12 the pin the generator drives instead of OUT). The peripherals on the pins:

| Pin | Peripheral | Model |
|---|---|---|
| 0 | LED (output) | brightness is the average level seen through a 10 ms time constant, so PWM dims it |
| 1 | buzzer (output) | frequency is measured from PWM (`1 000 000 / PWM_PERIOD` Hz) or from the rising edges a program makes; every change is logged as a tone |
| 4–7 | stepper coils A, B, C, D (outputs) | 200 full steps per turn (1.8°, 400 half-steps); one coil or two neighbouring coils pull the rotor to their position; the rotor needs 1000 ticks per half-step and misses a step that comes sooner; a field from the opposite side makes it shake in place (a stall); counters of moves, missed steps and stalls |
| 8 | servo (output) | the width of a pulse from 500 to 2500 ticks sets the angle from 0° to 180° |
| 16 | zero-position sensor (input) | 1 while the stepper stands at its zero mark |
| 17 | button (input) | driven by `m.gpio.setInput` |

**DMA** (`0x1000_3000`): `+0x00` SRC, `+0x04` DST, `+0x08` LEN in bytes; `+0x0C` CTRL (bit 0 start, bit 1 interrupt when done); `+0x10` STATUS (bit 0 busy, bit 1 done, write bit 1 to clear); `+0x14` bytes copied so far. The copy runs at four bytes per tick between RAM and the framebuffer, in parallel with the harts, so a program sees the destination fill up over time.

**Framebuffer** (control at `0x1000_4000`, pixels at `0x1100_0000`): `+0x00` MODE (0 off; 1 is 64×64 with one bit per pixel, eight pixels per byte, bit 7 the left pixel, 8 bytes per row; 2 is 128×96 with one byte per pixel, the low four bits index the palette); `+0x08` PRESENT (a write counts a presented frame); `+0x04` FRAMES (the count); `+0x40`–`+0x7C` the 16-colour palette as `0x00RRGGBB`, the classic CGA colours by default.

**Font ROM** (`0x1200_0000`): the glyphs of characters `0x20`–`0x7F`, eight bytes each, top row first, bit 7 the left pixel; the glyph of character *c* starts at `0x1200_0000 + (c − 32) × 8`.

## The hart

- RV32I, M, A (LR/SC and all AMOs on words), Zicsr, Zifencei; no compressed instructions, so jumps to an address that is not a multiple of 4 raise exception 0.
- Modes M, S, U with `mstatus` (MIE, SIE, MPIE, SPIE, MPP, SPP, MPRV, SUM, MXR, TVM, TW, TSR), `medeleg`, `mideleg`, `mtvec` and `stvec` in direct and vectored mode, `mepc`, `mcause`, `mtval` (the faulting address or instruction word), the supervisor counterparts, `mscratch`, `sscratch`.
- Interrupts: machine and supervisor software, timer and external interrupts with the priority order of the specification; `mip.STIP`, `SSIP` and `SEIP` are writable from machine mode.
- Counters: `mcycle` (every executed instruction), `minstret` (retired instructions), `time`, with `mcounteren`, `scounteren`, `mcountinhibit` and the high halves; `mhpmcounter3`–`31` read as zero.
- Sv32 with a TLB that `sfence.vma` and writes of `satp` flush; the hardware sets the accessed and dirty bits of a page (as the Svadu extension does); physical addresses are 32 bits; there are no address-space identifiers.
- PMP with 16 entries (TOR, NA4, NAPOT, locking) when `pmp: 16`; the granularity is 4 bytes.
- `tselect` and `tdata1`–`3` exist without triggers.

## The assembler

`assemble(source, { textBase?, dataBase? })` returns `{ ok, errors, text, data, symbols, entry, lines }`. `.text` starts at `0x8000_0000` and `.data` at the next 4 KiB page; `entry` is `_start` if the program defines it, otherwise the start of `.text`; `lines` maps every instruction address to its source line. `loadProgram(m, result)` loads it.

- All instructions of RV32IMA, Zicsr and Zifencei, with register names `x0`–`x31` or `zero`, `ra`, `sp`, `gp`, `tp`, `t0`–`t6`, `s0`–`s11` (`fp`), `a0`–`a7`, and CSR names or numbers. AMOs take the suffixes `.aq`, `.rl`, `.aqrl`.
- Pseudo-instructions: `nop`, `li`, `la`, `lla`, `mv`, `not`, `neg`, `seqz`, `snez`, `sltz`, `sgtz`, `beqz`, `bnez`, `blez`, `bgez`, `bltz`, `bgtz`, `bgt`, `ble`, `bgtu`, `bleu`, `j`, `jr`, `jal label`, `jalr rs`, `ret`, `call`, `tail`, `csrr`, `csrw`, `csrs`, `csrc`, `csrwi`, `csrsi`, `csrci`, `rdcycle[h]`, `rdtime[h]`, `rdinstret[h]`, `fence` without operands, and loads and stores with a label (`lw a0, label`, `sw a0, label, t0`). `li` takes one instruction when the value fits and two (`lui` + `addi`) otherwise; `la` is `auipc` + `addi`. `call` and `tail` are a single `jal`, which reaches ±1 MiB, enough for any course program, and is clearer to step through than GNU's `auipc` + `jalr`.
- Directives: `.text`, `.data`, `.rodata`, `.bss`, `.section`, `.word` (`.long`, `.4byte`), `.half` (`.short`, `.2byte`), `.byte`, `.string`, `.asciz`, `.ascii`, `.space`, `.zero`, `.align` and `.p2align` (power of two), `.balign`, `.equ`, `.set`; `.globl`, `.type`, `.size`, `.option` and similar are accepted and ignored.
- Labels, numeric local labels (`1:` with `1b`, `1f`), the current address `.`, expressions with `+ - * / % << >> & | ^ ~` and parentheses, character literals, and the operators `%hi`, `%lo`, `%pcrel_hi`, `%pcrel_lo`.
- Every error has the line number and a full sentence in Russian and English: which instruction needs which operands, the allowed range of a number and how to load a larger one, a label that is not defined or defined twice, a register that does not exist, a branch that cannot reach its target. All errors of a program are reported, not only the first.

The test `asm.test.ts` compares the encoding of every instruction and pseudo-instruction with GNU as 2.42 (words in `gnu-encodings.fixture.ts`).

## The ELF loader

`loadElf(m, bytes)` loads the `PT_LOAD` segments of an ELF32 RISC-V executable at their physical addresses, zeroes the rest of each segment, points every hart at the entry and returns the symbol table. Programs built by clang or GCC for `rv32ima` with a linker script at `0x8000_0000` run as they are; `elf.test.ts` runs a C program built by GCC 13.2. A file that is not an ELF, a 64-bit or big-endian file, another architecture, an object file or a segment outside memory is refused with a sentence in both languages (`ElfError.text`).

## The trace stream `arch.trace/v1`

A stream is a header followed by events; as JSON Lines the header is the first line. The header is `{ format: 'arch.trace/v1', isa: 'rv32ima_zicsr', harts, seed }`. An event is one step:

| Field | Meaning |
|---|---|
| `k` | `i` retired instruction, `x` instruction that raised an exception, `q` entry into an interrupt handler, `w` all harts waited and time jumped |
| `n` | sequence number of retired instructions over all harts |
| `h`, `t` | hart and model time |
| `pc`, `insn`, `priv` | address, instruction word, mode before the step (0 U, 1 S, 3 M) |
| `rd`, `rdv` | destination register and the value written, when `rd` is not x0 |
| `rs1`, `rs2` | source registers, when not x0 |
| `ld`, `st` | data reads and writes as `[addr, size, value]`, with a fourth element, the physical address, when translation changed it |
| `br` | for branches and jumps: `[taken ? 1 : 0, target]` |
| `trap` | `[cause, interrupt ? 1 : 0, tval, mode of the handler]` |
| `next` | the program counter after the step |

## Co-simulation reference `cpu.rv32.v1`

The logic simulator compares a learner's processor with rvlab after every retired instruction. `m.retire()` steps until the next instruction retires (exceptions and interrupt entries are skipped) and returns:

```ts
interface RetireRecord {
  pc: number;           // address of the instruction, unsigned
  instruction: number;  // the instruction word
  rd: number;           // register written, 0 if none
  rdValue: number;      // value written to rd, unsigned; 0 when rd is 0
  memWrite?: { addr: number; value: number; size: 1 | 2 | 4 }; // the store, value in its low `size` bytes
}
```

It returns `null` when the machine has stopped. `toRetire(stepRecord)` converts a `StepRecord` in the same way.

The harness of the logic simulator (`engine/logic/cosim.ts`) expects a reference with `reset(image, entry)`, which places the program image at address 0, and `step()`, which returns `{ pc, insn, rd, value, memWrite }` with `memWrite: null` when the instruction stored nothing. `rv32Reference(config?)` in `cosim.ts` is that reference: a machine with `ramBase: 0`, the same records under those names, and `disasm(insn, pc)` for the report. After the program stops the machine (for example with `ecall` and no trap handler), the next `step()` throws `RvlabStoppedError`. The type is repeated in `cosim.ts` instead of imported, so the two engines do not depend on each other. The accessed and dirty bits that the page walker sets are not part of any record: the program did not make that store, though the journal keeps it and `undo` restores it.

## Facts and checks

`rvlabFacts(name, m, watch?)` returns `dt.facts/v1` facts with the scope `rvlab` (schema `rvlab.facts/v1`), so lesson goals and exams use the platform's predicates. The scope holds `halted`, `reason`, `code`, `cause`, `steps`, `time`, `pc`, `priv`, `regs` (signed, by number and by name) and `uregs` (unsigned), `csr`, `harts[]`, `mem.<name>` (windows a task asks for), `uart` (the text sent), `fb` (`mode`, `frames`, `hash`, `lit`), `gpio` (`out`, `led`, `ledOn`, `buzzerHz`, `tones`, `stepper.angle/.moves/.missed/.stalls`, `servo.angle`), `dma.transfers`, `kbd.left`, `traps[]` (how many times a handler was entered, by `kind`, `code` and mode `to`), `irq.timer/.external/.software` and `ecalls`. Example: `rvlab.reason = exit && rvlab.uart = 'Hello\n' && rvlab.traps[kind=interrupt][code=7][to=M].count >= 3`.

`checkProgram(task, program, seed)` checks assembly text or an ELF file. A task (`RvlabTask`) lists cases with hidden inputs (UART text, keys, registers, memory by symbol, the stepper's starting position, GPIO inputs) and a predicate; generated cases come from the seed of the attempt, so a program that memorises the answers of the fixed cases fails. A case fails when the program does not stop within the limit, stops on an exception (the report explains which) or ends in the wrong state. The check never reads the program text.

## Demos

`DEMOS` holds programs that a lesson starts already running, following the rule that a model first shows the process and only then asks the learner to act: `hello` (text on the UART), `checker` (a checkerboard on the 64×64 screen), `text` (letters from the font ROM on the 128×96 screen), `blink` (the timer interrupt toggles the LED ten times a second), `echo` (the UART interrupt wakes the hart, which answers in capitals), `race` and `atomic` (two harts and a shared counter) and `turntable` (the stepper finds zero, turns 90° and the buzzer sounds 440 Hz). `check.test.ts` runs every demo to its expected end.

## The learner's view

`ui/` holds what a lesson shows the learner on top of the engine. The widget `rvlab.view` (registered in `module.ts` through `lazyWidget`, so its code loads on first mount) is a code editor with line numbers, the registers with ABI names and x-numbers in hex and decimal, memory, the UART output and a toolbar with Run/Pause, Step forward, Step back and Rebuild. A changed register is marked, the line that runs next is highlighted and the sentence above the panels names the instruction with its mnemonic and address. An assembler error is listed under the editor with its line, in the language of the page, and the line number turns red. A tap on a line number sets a breakpoint; Run stops before that line, and Step always carries out the instruction under a breakpoint. The memory panel opens at `.data`, at the stack (from `sp`, marked with `← sp`), at the code or at any label or address, and shows words as hex, decimal, ASCII or instructions through the disassembler.

The view opens with the program already running: it makes a few slow steps (`pauseAfter`, default 6), pauses and marks Step and Run for the first touch; with `pauseAfter: 0` it runs to the end, with `still` it waits at the first instruction (exams). A fast run keeps the journal off and goes in chunks of 200 000 instructions on timers, so the page stays responsive; the journal (20 000 steps) is switched on whenever the learner pauses or steps, so Back can undo from there. The machine is built with `idle: 'wait'`, so a program that waits for UART input shows an input field instead of stopping. Props: `source` or `demo` (by id) or `elf` (base64: the editor shows the disassembly), `hidden` (text assembled after the learner's, a task's harness), `input`, `config`, `editable`, `pauseAfter`, `still`, `mem: { at, form }`, `rows`, `title`. Under 700 px of container width the panels stack, under 420 px the registers go into one column, and the page never scrolls sideways.

`ui/task.ts` builds a program task on the view. The learner writes one function; the course harness (`ui/lib.ts`) sets `sp`, fills the stack and `s0–s11` with marks, loads the hidden input, calls the function and prints the result with the course subroutines `print_int` or `print_str`. The check runs 20 cases (the fixed ones and the rest from the seed of the learner and the task) to `ebreak` or the step limit and compares the result, the printed text, `sp` and `s0–s11` with the reference; a recursive task also checks the depth of the stack. The first mismatch is reported as a full sentence, a function that returns a fixed answer fails on the generated inputs, and a passed check reports `rvlab.passed` with the task id, which is what an exam goal reads. A task opens with a running example; under 768 px it opens as a puzzle, where the lines of a working function are given shuffled and the learner taps them in order. `mountRvlabExam` mounts the drawn tasks of an exam without examples.

The view and the task are 12.3 KB after gzip on top of the engine (`ui/size.test.ts` fails above 14 KB); the engine's entry `index.ts` does not import `ui/`, so the engine's own budget does not grow. `ui/view.test.ts` checks stepping, Back, errors, breakpoints, the memory forms, a passed and a failed task and the phone puzzle.

## Fidelity: riscv-tests

The workflow `.github/workflows/rvlab-riscv-tests.yml` installs `gcc-riscv64-unknown-elf` and `picolibc-riscv64-unknown-elf` (only the headers of the C library are used), builds riscv-tests at commit `3df703cd52d5f0d8224e3c50bf03c6cb70efff98` with `riscv-tests/build.sh` and runs every test on rvlab in Node. The suites are rv32ui, rv32um, rv32ua, rv32mi and rv32si in the physical-memory environment `p`, and rv32ui, rv32um and rv32ua also in the virtual-memory environment `v`, where a small supervisor runs the test under Sv32 with pages mapped on demand. All 142 pass: rv32ui-p 42, rv32ui-v 42, rv32um-p 8, rv32um-v 8, rv32ua-p 10, rv32ua-v 10, rv32mi-p 16, rv32si-p 6. The runner uses `pmp: 16` and `stopOnUnhandledTrap: false`, as a bare machine. Locally:

```sh
bash web/src/engine/rvlab/riscv-tests/build.sh /tmp/rvtests
cd web && RVLAB_TESTS_DIR=/tmp/rvtests npx vitest run src/engine/rvlab/riscv-tests.test.ts
```

The test programs are built from source in CI and not stored in the repository.

## Speed and size

Measured on 1 January 2027 in the `work` pod of the workshop cluster (AMD EPYC 9454P, shared with other jobs, load average about 14), Node 26, with `RVLAB_BENCH=1 npx vitest run src/engine/rvlab/bench.test.ts`, on a mix of byte and word accesses, multiplication and branches (a sieve and a checksum loop): one hart runs 95–195 million instructions per second over six runs of 100 million instructions in two series; four harts with the default quantum run 28 million instructions per second in total, because the scheduler switches every one to eight instructions; the step mode with the journal runs 250 000 to 360 000 steps per second. The plan's budget is 20 million instructions per second on a 2022 laptop. A server core is not a laptop, so this measurement does not prove the budget by itself, but the margin over it is five to ten times.

The engine with the assembler, the checks and the demos is 83 KB minified and 32.9 KB after gzip (`size.test.ts` builds it with rolldown and fails above 50 KB).

## Tests

All tests run in Node without a browser, one file at a time: `npx vitest run src/engine/rvlab/<file>.test.ts`.

- `asm.test.ts`: encodings compared with GNU as, a round trip through the disassembler, directives, local labels, the size of `li`, the error messages.
- `isa.test.ts`: ALU and M with the edge cases of division, branches and jumps, loads and stores aligned and not, a sieve.
- `traps.test.ts`: user mode, illegal CSR access, delegation to S and `sret`, timer interrupts at the compare time, vectored `mtvec`, the PLIC with claim and complete, `wfi` with nothing to wake it, an exception without a handler, counters and `misa`.
- `sv32.test.ts`: a two-level page table, accessed and dirty bits, page faults, SUM, a store fault delegated to S.
- `harts.test.ts`: every AMO and LR/SC, the race and atomic demos, determinism by seed, a reservation broken by another hart.
- `devices.test.ts`: UART, keyboard with interrupts, LED, buzzer, stepper (missed steps and stalls), zero sensor, servo, the turntable demo from three starting angles, DMA, both framebuffer modes, the font ROM, the power device.
- `step.test.ts`: step records, going back to the exact starting state through devices and interrupts, breakpoints, the trace stream, co-simulation records, equal results with and without the journal.
- `elf.test.ts`, `check.test.ts`: the ELF loader and checks by facts, every demo.
- `cosim.test.ts`: the reference with RAM at address 0 and its records.
- `riscv-tests.test.ts`, `bench.test.ts`: run only with `RVLAB_TESTS_DIR` and `RVLAB_BENCH`.

## Sources and licence

The code is written anew for this project under the repository's licence, Apache 2.0. The behaviour follows *The RISC-V Instruction Set Manual*, volumes I (unprivileged) and II (privileged), CC BY 4.0, <https://github.com/riscv/riscv-isa-manual>; the device registers follow the QEMU `virt` board, the SiFive test finisher, the PLIC specification (<https://github.com/riscv/riscv-plic-spec>) and the 16550 UART. riscv-tests (BSD 3-clause, <https://github.com/riscv-software-src/riscv-tests>) are built and run in CI and not copied into the repository. The font is font8x8_basic by Daniel Hepper, public domain, based on the public-domain IBM VGA font (<https://github.com/dhepper/font8x8>); the bit order is reversed so that bit 7 is the left pixel.
