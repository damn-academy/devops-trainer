# Turing machines and finite automata

English · [Русский](README.ru.md)

This engine runs Turing machines with one or two tapes, finite automata, a universal machine and the busy beaver champions. The intro course (csintro) uses it in the module on the Turing machine and in the modules on automata, the universal machine and the limits of computation. A lesson uses the widget `tm`.

## Files

| File | What it holds |
|---|---|
| `core.ts` | The machine `TM`: tapes infinite in both directions, `step`, `back`, `run`; the history keeps 10,000 steps and a checkpoint every 1,000 steps, so Back works far into a long run |
| `fast.ts` | `runFast`, a runner on typed arrays for one tape, used by checks, Run to halt and the worker |
| `worker.ts` | Runs `runFast` in a Web Worker with progress messages, so BB(5) does not freeze the page |
| `format.ts` | The text format: `parseSpec`, `formatSpec`, `ruleText` |
| `machines.ts` | The library: Turing's first machine, binary increment, three automata, two-tape copy, the busy beaver champions |
| `utm.ts` | The universal machine, `encode` and `decode` |
| `check.ts` | Checking by test tapes and the busy beaver check |
| `facts.ts` | Facts in `dt.facts/v1`, scope `tm` |
| `widget.ts`, `tm.css` | The lesson widget |

## The text format

The format is a subset of YAML compatible with [turingmachine.io](https://turingmachine.io/) (BSD-3-Clause, by Andy Li), so a machine from that site loads here unchanged. The code that reads it is our own.

```yaml
name: binary increment
input: '1011'
blank: ' '
start state: scan
table:
  scan:
    [0, 1]: R
    ' ': {L: carry}
  carry:
    1: {write: 0, L}
    [0, ' ']: {write: 1, L: done}
  done:
```

A rule is a move (`L`, `R` and, as our extension, `N` for no move), or an object with an optional `write` and a move whose value is the next state. A list of symbols shares one rule. Our extensions are `accept states: [q1, q2]` (the machine accepts when it halts in one of them and rejects when it halts elsewhere), `mode: dfa` (each state maps a symbol to the next state, and the automaton reads the input left to right once) and `tapes: 2` with keys like `'0| '` and rules `{write: '0|0', move: 'R|R', next: copy}`.

When no rule fits, the machine stops. Without accept states, stopping in a state that has no rules counts as a normal halt (`halt`), and stopping anywhere else counts as getting stuck (`stuck`), and the caption names the final states the machine did not reach.

## Turing's first machine

`TURING_1936` is example I from §3 of A. M. Turing, *On Computable Numbers, with an Application to the Entscheidungsproblem*, Proc. London Math. Soc. (2) 42 (1936), pp. 230–265, received on 28 May 1936. Its four m-configurations b, c, e and f print 0 and 1 on every other square forever; the gothic letters of the paper are written as Latin letters, and every row of the table reads a blank square. The table is a historical text.

## The universal machine

`universalMachine()` returns one fixed one-tape machine that executes any one-tape machine with at most three symbols and no accept states, reading its table from the tape. The tape is

```
>  *rule,rule,rule  +rule,rule,rule  …  |  data
```

Each group holds the rules of one state for the blank, the second and the third symbol; the group of the current state starts with `+`. A rule is the symbol to write (`a`, `b`, `c`), the move (`L`, `R`, `N`) and the number of the next state in unary; a missing rule is `aH`, where the simulated machine halts. After `|` comes the simulated tape, with the cell under the simulated head in capitals. One cycle of the universal machine finds the capital letter, walks to the rule for it in the `+` group, writes and moves in the data (shifting the data right when the head leaves it on the left), and finds the next group by counting the ones of the rule with a pointer. `encode(spec, input)` builds the tape and `decode(spec, tape)` reads the simulated machine back; the tests run the universal machine in lockstep with binary increment, Turing's first machine and the busy beavers for two to four states.

## Busy beavers

`BB_CHAMPIONS` holds the champions of the bbchallenge wiki in the standard notation (`1RB1LB_1LA1RZ`, states A, B, C…, Z is the halt): BB(2) halts after 6 steps with 4 ones, BB(3) after 21 steps with 5 ones, BB(4) after 107 steps with 13 ones and BB(5) after 47,176,870 steps with 4,098 ones. The halting transition counts as a step, as on the wiki. BB(5) runs to the halt in the worker; the tests check every count. Tibor Radó posed the problem in 1962; the BB(5) champion was found by Heiner Marxen and Jürgen Buntrock in 1989, and the bbchallenge project announced its proof that no five-state machine runs longer on 2 July 2024.

## Beyond tasks

A language is *recognizable* if some Turing machine accepts exactly its strings, halting in an accept state on each of them; on other strings the machine may reject or run forever. A two-tape machine reads and writes both tapes in one step, and its rules are keyed by the pair of symbols under the two heads; `TWO_TAPE_COPY` copies the input to the second tape.

## Checks and facts

A task (`TmTask`) lists test tapes with what must hold after the stop: accepted or rejected, the tape without blank margins, the head position and a normal halt; generated tapes come from the seed of the attempt. The busy beaver check takes a number of states and a number of steps. The facts scope `tm` holds `mode`, `steps`, `cells`, `outcome`, `state`, `tape`, `head`, `states`, `rules`, `passed` and `tasks`.

## Sources and licence

The code is written anew under the repository's licence. Turing's paper: <https://www.cs.virginia.edu/~robins/Turing_Paper_1936.pdf>. Champions: <https://wiki.bbchallenge.org/wiki/Champions>. The demo lesson is `blocks/tm-demo`.
