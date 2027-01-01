# Logic circuits engine

English · [Русский](README.ru.md)

This engine simulates the digital circuits of the computer architecture course (`arch`): gates, buses, flip-flops, memories, transistors and reversible gates, from a single NOT gate to a processor that runs RISC-V programs. A learner builds a circuit, and the engine runs it, checks it against a specification and reports facts that lesson goals and exams read. The engine is TypeScript without runtime dependencies and runs in Node (for tests and CI) and in a Web Worker (in the browser). The editor and the views (truth table, waveform, datapath, critical path overlay, virtual VGA monitor) are built on top of it in a separate package.

The behaviour of existing teaching simulators such as Digital, Logisim-evolution, DigitalJS and CircuitJS1 served as a reference for what a learner expects, but no code or material was taken from them: their GPL and NC licences do not fit the course.

## Files

| File | What it holds |
|---|---|
| `types.ts` | The stored format `arch.circuit/v1` (chips, ports, parts, wires), `Val`, `LogicError` |
| `values.ts` | Four-valued logic on 32-bit masks: parsing, printing, resolution of several drivers |
| `primitives.ts` | Every primitive: its pins, names for the learner, CMOS cost, default delay |
| `flatten.ts` | Elaboration of a hierarchical circuit into flat cells and nets, with width checks |
| `program.ts` | The compiled form shared by event and cycle modes: op records in an `Int32Array` and the code of every primitive |
| `event.ts` | Event mode: integer and inertial delays, timing wheel, oscillation guard |
| `cycle.ts` | Cycle mode: topological order, one clock, the tight loop |
| `switch.ts` | Switch mode: transistors after Bryant's switch-level model |
| `reversible.ts` | Reversible mode: bijectivity by enumeration, ancilla and garbage bits |
| `spec.ts` | `ChipSpec`, test vectors and sequences, the check and its first-mismatch sentence |
| `analysis.ts` | Parts, CMOS transistors, critical path depth and delay |
| `library.ts` | Verified chips (promotion and demotion), bit-slice replication |
| `cosim.ts` | Co-simulation with an RV32 reference through `cpu.rv32.v1` |
| `facts.ts` | Facts `dt.facts/v1` with the scope `logic` (`logic.facts/v1`) |
| `storage.ts` | JSON import and export, the IndexedDB store `dt-logic` |
| `worker.ts` | The worker protocol, a promise client and the worker entry |
| `demos.ts` | Running presets for the editor: a circuit that already works, with a sentence per step |
| `refs.ts` | Reference circuits with their specs (adders, ALU, register file, latches, CMOS cells, reversible adder) |
| `build.ts` | Helpers to write circuits in code |
| `vga.ts` | The virtual VGA monitor: modes, sync measurement, the picture and its hash |
| `module.ts` | Registers the editor widgets `logic.editor` and `logic.exam` (loaded on first use) |
| `editor/` | The circuit editor: `model.ts` (geometry, pins, routing, editing with undo), `draw.ts` (part shapes in the `gates` and `keys` looks), `widget.ts` (the widget), `views.ts` (truth table, waveform, monitor), `client.ts` and `logic.worker.ts` (the engine in a worker, or in the page as a fallback), `course.ts` (specs and demos of the courses) |

## Circuits and values

A circuit file (`CircuitFile`) holds chips and names the main one. A chip has input and output ports from 1 to 32 bits wide, parts and wires. A part is a primitive (`and`, `dff`, `nmos`…) or another chip (`chip:<id>`) from the same file or from the course library. A wire joins two endpoints, `<part>.<pin>` or the name of a chip port, and everything joined by wires is one net. Every endpoint of a net must have the same width; a bus changes width only through `split` and `merge`. The engine explains a mismatch in a full sentence that names both ends.

Every bit has one of four values: 0, 1, X (unknown or a conflict) and Z (nobody drives the wire). A value of up to 32 bits is two masks, `v` and `d`: where `d` is 1 the bit is defined by `v`; where `d` is 0, `v` = 1 means X and `v` = 0 means Z. A gate reads Z on an input as X, but a 0 on an AND input still gives 0 whatever the other inputs are. Several drivers on one net are resolved like a tri-state bus: Z gives way to any value, equal values agree, and 0 against 1 gives X and a conflict event that names both drivers.

The primitives are NOT, buffer, AND, OR, NAND, NOR, XOR and XNOR with 2 to 8 inputs; the tri-state buffer; the multiplexer with 2, 4 or 8 inputs and the decoder with up to 5 select bits; the splitter and merger; constants; the D latch and the D flip-flop (with optional enable and synchronous reset, starting at 0 or, with `init: 'x'`, unknown); ROM and RAM; nMOS and pMOS transistors, power, ground and the pull-up resistor; Toffoli, Fredkin and CNOT gates; the Muller C-element; and the devices switch, button, clock, LED, seven-segment display, hex display, keyboard port and framebuffer. The inputs of the circuit start at 0, as switches that are off.

## The four modes

**Event mode** (`EventSim`) is for lessons about time. Every primitive has an integer delay (1 by default; a lesson passes `delays: { xor: 2 }` or sets `delay` on a part), and changes travel as events on a timing wheel. The delay is inertial: when a gate is evaluated again before its pending change has happened, the pending change is cancelled, so a pulse shorter than the gate delay disappears. Feedback loops are allowed, so latches of gates work. If a circuit does not come to rest within the event limit, `settle()` returns `stable: false` with an `oscillation` that lists the ring of parts that keeps changing and explains it. With `trace: true` the simulator records every net change with its time for the waveform view. `tick()` runs a clock period on the clock inputs (by default `clk`, `clock`, `CLK`), and `run(dt)` lets `clock` parts toggle every `half` time units.

**Cycle mode** (`CycleSim`) is for large circuits such as the processor. The combinational ops between registers are sorted topologically once, and each clock period runs the flip-flops, memories and sequential chips, then the sorted ops in one loop over the records of an `Int32Array`, without allocation and without generating code (`new Function` is not used, so the site's content security policy needs no `unsafe-eval`). A combinational loop is rejected with the parts of the loop and the advice to break it with a flip-flop or to use a verified chip; a flip-flop whose clock passes through gates is rejected with the advice to use event mode. Event and cycle modes run the same code for every primitive (`exec` in `program.ts`), so a settled circuit gives the same values in both; the test suite checks this on random circuits.

**Switch mode** (`SwitchSim`) follows Bryant's switch-level model (MOSSIM, 1984) in a simplified form. Transistors are bidirectional switches: an nMOS conducts when its gate is 1, a pMOS when its gate is 0, and an unknown gate makes an unknown switch. A node takes the value of the strongest signal that reaches it: from a supply or an input through switches, where a signal is no stronger than the weakest switch on its way (`strength: 'strong'` on an access transistor lets an SRAM write win); from a pull-up resistor; or from the charge the node held. A node cut off from every source keeps its charge, `held()` reports it as `charge`, and with `decayAfter` the charge becomes X after that many settles. Equal signals of 0 and 1 at switch strength are a short circuit: the nodes become X and `shorts` names the transistors and the supplies. Unknown switches are computed open and closed, and where the results differ the node is X.

**Reversible mode** (`checkReversible`) accepts only Toffoli, Fredkin, CNOT and NOT gates and constants, with every wire read once (copying a bit takes a CNOT and a constant bit). It enumerates every input combination up to 16 input bits, reports whether different inputs always give different outputs and whether the map is a permutation, and counts the ancilla bits (inputs with `ancilla: 0 | 1`) and the garbage bits (outputs with `garbage: true`).

## Specs and checks

A `ChipSpec` names the ports and gives the behaviour as a model: `comb(i, o, s)` computes the outputs from the inputs and the state on plain word arrays, and a sequential spec adds `clock`, `state`, `tick(i, s)` for the rising edge and `through` for the inputs with a combinational path to the outputs (the read addresses of a register file). A spec without a clock but with `tick` describes a level-sensitive element, such as a latch of gates: its state follows the inputs after every step. The same model is the reference of the check and the fast implementation of a verified chip.

The tests are every input combination when the inputs have 16 bits or fewer; otherwise edge values (0, all ones, 1, the top bit, 0101…, 1010…) for every input and random vectors from the seed of the attempt; fixed `vectors`; and clock `sequences` (random ones by default for a sequential spec). `checkChip(file, chip, spec, { seed, mode })` runs them in event mode by default and returns `CheckResult`: the pass, the counts, the first mismatch, the violated constraints, the bus conflicts, the oscillation, and the measurements. The constraints are the palette of allowed parts, the number of parts, the number of transistors, the depth and the delay of the critical path, and no bus conflicts (on by default). The first mismatch is a sentence in both languages, for example: «При a = 1, b = 0, cin = 1 ваш выход cout равен 0, а по условию должен быть 1. Посмотрите, что получает вентиль И g3, к которому подключён cout.» and "With a = 1, b = 0, cin = 1 your output cout is 0, but the specification requires 1. Look at what AND gate g3, which drives cout, receives." The check looks only at behaviour, so any correct circuit passes.

## Verified chips and bit slices

`promote(file, id, spec, specs)` checks a chip against its spec and, when it passes, stores a hash of the chip's structure in `file.verified`. The hash covers the parts, parameters and wires of the chip and of every chip inside it, but not positions or labels. `behaviouralResolver(file, specs)` then runs a verified chip as its model inside larger circuits; with `gates: true` (the «run my gates» switch) everything runs from gates again. Any change to the chip or to a chip it uses changes the hash, `isVerified` becomes false and `refreshMarks` removes the mark, so a model never replaces a circuit that has not passed. Chips of the course library (`LibEntry` with `builtin: true`) have a model and no circuit.

`replicate(id, spec, width)` builds a wider chip from a 1-bit or 4-bit slice whose spec declares `slice` (carry in, carry out, shared inputs, allowed widths): lane ports are split and merged, shared inputs go to every slice, the carry ripples upwards. The result gets its own spec (`replicateSpec`), the slice model chained, with random tests.

## Measurements

`countTransistors` uses this model's CMOS cost table: NOT 2, NAND and NOR with n inputs 2n, AND and OR 2n + 2, XOR and XNOR 12 per two inputs, buffer 4, tri-state buffer 8, multiplexer 6 per data input and bit plus the select inverters, D latch 12 and D flip-flop 24 per bit, RAM 6 and ROM 1 per bit, a transistor 1; a library chip declares `transistors`. `criticalPath` returns the gate levels and the sum of delays of the longest path between inputs or register outputs and outputs or register inputs, and the parts on the slowest path.

## Co-simulation

A processor declares the ports of `cpu.rv32.v1` (`CPU_PORTS`): inputs `clk`, `rst`, `imem_data`, `dmem_rdata`; outputs `imem_addr`, `dmem_addr`, `dmem_wdata`, `dmem_we`, optionally `dmem_size` and the retire signals `retire`, `retire_pc`, `retire_rd`, `retire_value`. A processor without `retire` is taken as single-cycle, and the harness reads the register write from the register file's write port named in `opts.regfile`. `cosim(sim, reference, image)` owns one memory, feeds instruction and data words, performs stores on the clock edge and after every completed instruction compares the PC, the register write and the memory write with the reference. The first difference is reported with the clock period, the instruction and both values. The reference implements `Rv32Reference` (`reset(image, entry)`, `step()` returning `{ pc, insn, rd, value, memWrite }`, optional `disasm`). The course emulator `rvlab` is built in parallel; it is wired to this interface when it lands, and until then the harness is tested with a small RV32I stub in `tests/logic-circuits.test.ts`.

## Facts

`logicFacts(machine, state)` returns `dt.facts/v1` with the scope `logic` (`schema: 'logic.facts/v1'`): `chip`, `mode`, `passed` (ids of passed specs), `specs[id=…]` with `pass`, `passed`, `total` and the first mismatch, `verified`, `parts`, `transistors`, `depth`, `delay`, `conflicts`, `oscillating`, `shorts`, `reversible`, `cosim` (with `cpi`) and `frameHash`. A goal reads them with the platform predicates, for example `logic.passed has 'full-adder' && logic.depth <= 3`.

## In the browser

`worker.ts` is the worker entry: `new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })` and `new LogicClient(worker).call({ type: 'load', file, mode: 'event' })`. Requests are `load`, `set`, `settle`, `tick`, `run`, `read` and `check` (with `promote`). Specs hold functions and cannot cross the message boundary, so the worker looks them up by id; a course adds its own with a worker entry that calls `registerSpecs` and `serveLogic`. The editor also sends `trace` (the net changes since a given index, with the ports and their nets, for the waveform), `analyze` (part and transistor counts and the critical path), `table` (the truth table from a spec's vectors or from given input rows, with the expected outputs), `vga` (runs the clock and feeds a part's pins to a `VgaMonitor`) and `switches` (the transistor states in switch mode). Each port has its own simulation, so several editors on one page do not share a circuit; `localPort()` gives the same protocol inside the page when a worker cannot start. `saveCircuit` and `loadCircuit` keep a learner's circuit per course and lesson in IndexedDB (in memory outside a browser), and `exportCircuit` and `importCircuit` move it as JSON with validation.

`demos.ts` has running presets (`full-adder`, `sr-latch`, `counter`, `cmos-nand`, `reversible-adder`). `new DemoPlayer(demo).step()` applies the next input change and returns the values and a sentence about what has just happened in the circuit, so an editor can open with a circuit that is already working, as the project's rule «show first, then act» requires.

## The circuit editor

The widget `logic.editor` opens with a running demo when the lesson names one: the script plays at reading pace, a sentence says what has just happened, and the first input carries a «press here» mark with two buttons, one to toggle that input and one to build the circuit yourself. In the build phase the learner adds parts from a palette with search, drags them, and joins pins by pressing one pin and then another; every pin is focusable, Enter lists the pins it can join and the reason when it cannot (different widths, two outputs on one wire). Wires show their value by colour and by a label; an X or a short circuit highlights the parts named in the engine's message. The side panel holds the task with the check, the truth table (on a phone it becomes a fill-in task), the waveform with two cursors, the counts with the critical path, the monitor, and the circuit as text for screen readers. A passed check calls `ctx.complete()` and reports `logic` facts. Props: `demo`, `spec`, `start`, `palette`, `look` (`gates`, or `keys` for relay keys, a battery and lamps in switch mode), `views`, `task`, `vgaMode`, `frameHash`. `logic.exam` runs several editor tasks as an exam.

Courses add specs and demos in a `logic-specs.ts` file next to their lessons (`LOGIC_SPECS`, `LOGIC_DEMOS`); `editor/course.ts` collects them for the page and for the worker.

The monitor (`vga.ts`) samples `hs`, `vs` and the colour once per pixel clock, measures the line, the sync widths and the frame, and locks when they match the mode (the standard 640 × 480 at 60 Hz and two small course modes, 64 × 48 and 32 × 24, with the same structure of visible area, front porch, sync and back porch). When the signal does not match, it says what it measured and what the mode needs, for example that the horizontal sync lasts 6 clocks where the mode needs 4, or that the polarity is inverted. A locked frame has a hash, so a task can require a particular picture.

The lamp (`lamp`) is a sink like the LED; in switch mode it is also a weak load to ground, so a lamp with no closed path to the supply is dark rather than holding charge. `checkChip` runs a spec with `mode: 'switch'` in switch mode, which is how module 1 checks circuits of relay keys.

## Budgets and measurements

The plan sets these budgets: at most 60 KB of gzip for the core; in cycle mode at least 200 000 clock periods per second for a processor of about a hundred verified chips and 5 000 for the same processor expanded to about 10 000 gates; in event mode an answer to an input change on 2 000 gates in under 50 ms. `tests/logic-perf.test.ts` measures them: the default run asserts a tenth of each speed budget because CI machines vary, and `LOGIC_PERF_STRICT=1` asserts the budgets themselves. Measured in the shared build pod of the workshop cluster at `nice 10` under load, on 1 January 2027: 31.1 KB of gzip (99 KB minified, with the monitor and the editor requests of the worker); 460 000 clock periods per second on 98 parts with 25 verified 32-bit ALUs running their direct spec; 8 000 clock periods per second on 9 912 gates, whose netlist and simulator take 12.7 MB of heap (the budget is 50 MB); 0.9 ms for an input change on 2 124 gates. The circuit editor with the engine and its styles took 58.5 KB of gzip (190 KB minified) after wave 1. After wave 3 (the Verilog and FPGA views, the clock steps, the wide phone rows) the editor with its views and styles takes 56.4 KB of gzip (195 KB minified; the plan budgets it at 90 KB), and together with the engine it carries as the in-page fallback of the worker 97.9 KB (the test holds the sum to the two budgets, 150 KB). A 32-bit ALU that runs the chained model of its 1-bit slice instead of a direct spec is about three and a half times slower: 133 000 clock periods per second.

## Tests

- `tests/logic-primitives.test.ts`: every primitive in both modes, X and Z, tri-state buses and conflicts, memories, sequential elements, reversible gates, devices, wiring errors.
- `tests/logic-circuits.test.ts`: reference circuits against their specs, mismatch sentences, constraints, event and cycle modes on random circuits, delays and glitches, inertial delay, oscillation, loops, verified chips, bit slices, measurements, storage, facts, demos, the worker protocol, co-simulation.
- `tests/logic-switch.test.ts`: CMOS NOT and NAND, stored charge, the SRAM cell, short circuits, a ring oscillator, reversible checks.
- `tests/logic-editor.test.ts`: relay keys and switch-mode checks, the VGA monitor, the worker requests of the views, the editing model, and the widget from the demo to a passed check.
- `tests/logic-perf.test.ts`: speed and size budgets.

Run one file at a time: `npx vitest run tests/logic-circuits.test.ts`.

## License

Apache License 2.0, see [LICENSE](../../../../LICENSE). The project lives in the [damn-academy](https://github.com/damn-academy) organization on GitHub, and contributions are welcome.
