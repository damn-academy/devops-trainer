# Analog circuits engine

English · [Русский](README.ru.md)

This engine solves the analog circuits of the computer architecture course (`arch`): batteries, resistors, wires, switches, capacitors, diodes and LEDs, measured by ammeters and voltmeters. Module 2 of the course uses it for Ohm's law, Kirchhoff's laws and the charging of a gate input; module 3 adds diodes and LEDs on the same breadboard. The engine is TypeScript without runtime dependencies and runs in Node (tests) and in the browser. The breadboard widget `semi.breadboard` is built on top of it and loads lazily.

## Files

| File | What it holds |
|---|---|
| `circuit.ts` | The solver: parts, modified nodal analysis, Newton's method for junctions, backward Euler for capacitors, transients, threshold crossings |
| `facts.ts` | Facts `dt.facts/v1` with the scope `semi` (`semi.facts/v1`) |
| `board.ts` | The breadboard model: points `A1`…, board parts, value parsing with SI prefixes, runs and facts of a board |
| `breadboard.ts` | The widget `semi.breadboard`: SVG board, probing, the part card, the palette, the charging chart, goals |
| `lattice.ts` | Silicon data (Ioffe NSM): the band gap and intrinsic concentration against temperature, lattice and Caughey–Thomas mobilities, conductivity, drift velocity; a seeded particle model of the lattice with thermal pairs, recombination and drift (module 3) |
| `junction.ts` | A one-dimensional drift-diffusion solver of a silicon p-n junction (Poisson and continuity equations, Scharfetter–Gummel scheme, Gummel iterations, continuation in voltage), the full-depletion approximation and the Shockley equation to check it (module 3) |
| `mosfet.ts` | A simplified two-dimensional cross-section of a long-channel MOSFET: the Brews charge-sheet model for the drain current, the surface potential per column under the gate, the electron and hole maps, the depletion edge, the regions and Vdsat; the threshold, square-law, bulk-charge and subthreshold-slope formulas to check it (module 4) |
| `breadboard.css` | Styles of the widget |
| `index.ts` | Exports and `SEMI_WIDGETS`, the lazy widget registration a module folder re-exports |

## The solver

A circuit (`Circuit`) is a list of two-terminal parts between named nodes and the name of the ground node. A part has a kind, two nodes `a` and `b` and a value: volts for a source (node `a` is the plus), ohms for a resistor, farads for a capacitor. Wires, closed switches and ammeters are resistors of `RON` = 10⁻⁴ Ω, an open switch and a voltmeter add nothing, and every node has a conductance `GMIN` = 10⁻¹² S to ground so that a node left hanging still has a voltage.

`solve(circuit)` builds the matrix of modified nodal analysis (one row per node and one per source) and solves it by Gaussian elimination with partial pivoting. A diode or an LED follows Shockley's equation I = Is · (exp(V / (n · VT)) − 1). The solver replaces it at each Newton iteration by a conductance and a current source and limits the change of the junction voltage as SPICE does (`pnjlim`), so a diode straight across a battery converges instead of overflowing `exp()`. An LED is a diode with n = 2 and a saturation current chosen so that 10 mA flows at the forward voltage of its colour (red 1.8 V, yellow 2.0 V, green 2.1 V, blue and white 3.0 V); it lights above 0.5 mA and is overloaded above 30 mA.

With `dt` the solve is one backward Euler step: a capacitor becomes a conductance C / dt with a current source from its previous voltage. `Transient` steps a circuit in time, `runTransient(circuit, tEnd, steps, nodes)` returns the voltages of the named nodes over time, and `crossing(t, v, level)` finds when a curve first reaches a level, by linear interpolation between samples.

The solution holds node voltages, the current of every part from `a` to `b` (a source delivering power has a negative current), the voltage across every junction, whether Newton converged, the sources that carry more than 5 A (`shorts`) and the LEDs that light.

Tests (`tests/semi-circuit.test.ts`) compare the solver with analytic answers: a divider, Ohm's law with meters, Kirchhoff's current law at a junction, the RC charge with τ = RC and half the supply at τ · ln 2, a diode with a series resistor against bisection, LEDs by colour, shorts, and a budget: a 50-node ladder with diodes and capacitors takes well under 5 ms per step.

## The breadboard

A board (`BoardLayout`) is a grid of points named by row letter and column number (`A1`, `B4`…), one of which is ground; a point can carry a pin with a name that goals refer to (`out`, `gate`). Board parts join two points. `runBoard(parts, layout, transient?)` solves the DC operating point, or, when the board has a capacitor and a transient window, steps it in time and reports for every pin its steady-state voltage, the time constant (to 63 % of it) and the time to half the supply.

`parseValue` reads what a learner types: a comma or a point, SI prefixes in Latin or Cyrillic (`2.2k`, `2,2к`, `4к7`, `100н`, `1p`), with or without the unit.

## Facts

`boardFacts(machine, id, run, layout)` returns facts with the scope `semi`:

```
semi.schema     'semi.facts/v1'
semi.converged  true when Newton converged
semi.shorts     the number of sources carrying more than 5 A
semi.nodes[]    { id, label, v }
semi.parts[]    { id, kind, value, i, v, closed?, on?, over?, burnt?, color? }
semi.charge[]   { node, label, final, tauNs, halfNs }   (boards with a transient)
semi.t          the model time of the last step
```

A goal reads the solver's numbers, not the drawing, so any circuit that gives the asked value passes: `semi.nodes[label=out].v >= 1.14 && semi.nodes[label=out].v <= 1.26 && semi.shorts = 0`.

## The widget

`semi.breadboard` takes `BreadboardProps`: the layout, the circuit the board opens with (it always works), the kinds of parts the learner may add, goals, a transient window and the first touch. The board is drawn in SVG; moving dashes show where current flows. Tapping a point shows its voltage and the currents that enter and leave it (Kirchhoff's current law at a glance); tapping a part shows the current through it with an arrow and opens its card, where a value can be typed. Everything works from the keyboard: points and parts take focus and react to Enter and Space, and a form under the board places a part by choosing its kind and two points from lists. On a phone the board can be viewed and probed, and the widget says once that building is easier on a wider screen.

When all goals hold, the widget completes the section. In an exam (`ctx.exam`) it hides the goals, reports its facts through `ctx.reportFacts` under the machine id from the props, and calls `ctx.ready()` once it is drawn.

## The semiconductor models

`lattice.ts` and `junction.ts` serve the models of module 3 and do not depend on the circuit solver. The particle lattice is deterministic for a given seed: it draws the logarithm of the real carrier concentration (one pair for every threefold rise), because at room temperature a picture of real scale would hold no free carrier at all. The junction solver takes the doping on both sides and a voltage and returns the profiles of potential, field and carriers, the width of the depletion region and the current density. Tests check it against the full-depletion approximation (within 3 % with the 2Vt correction), the built-in voltage Vt·ln(NaNd/nᵢ²) and the Shockley equation (within 5 % from 0.35 to 0.55 V, ideality 1.00). They are exported as the namespaces `lattice` and `junction`.

`mosfet.ts` serves the models of module 4. For a gate voltage and a drain voltage it solves the surface potential of each column under the gate by bisection (the charge-sheet approximation), takes the channel charge and the quasi-Fermi potential along the channel, and returns the drain current, the region, Vdsat, the electron and hole concentrations on a grid that is finer near the surface, and the depletion edge. A pMOS is solved as the mirror nMOS with the signs flipped and the hole mobility. The simplifications are named in the file: a long channel (no channel-length modulation, no short-channel effects), a constant mobility (the bulk value at the substrate doping), no quantum effects, and source and drain regions that are drawn but not solved. Tests check the threshold of the solver against Vfb + 2φF + γ√(2φF) (within 1 %), the subthreshold slope against its formula (within 5 %, about 75 mV per decade for the default device), the bulk-charge model (within 40 % in strong inversion, the gap narrowing with the gate, because the charge sheet keeps the surface potential a few kT/q above 2φF), and the square law with the threshold extracted by linear extrapolation (within 15 % at Vg ≥ 1 V). A cross-section of 40 × 22 cells is solved in a few milliseconds. It is exported as the namespace `mosfet`.

## License

Apache License 2.0, see [LICENSE](../../../../LICENSE). The project lives in the [damn-academy](https://github.com/damn-academy) organization on GitHub, and contributions are welcome.
