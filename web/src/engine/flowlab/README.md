# flowlab

English · [Русский](README.ru.md)

flowlab is the flow-of-work simulator of the methodology block. The learner runs a Kanban board for a small online tea shop: cards go from the backlog through analysis, development, testing and deployment to the customers, while an operations lane takes incidents and routine requests. Each day the learner plans (moves cards, sets work-in-progress limits, moves people, chooses a deployment policy, answers decision notes) and then ends the day; the team spends its capacity, deployments succeed or fail, outages happen and money is counted. At the end a debrief compares the run with two bots on the same seed and shows which of the learner's decisions changed the result. The same engine also runs in the lab terminal as the `flow` command, so placement checks and exam tasks can test flow skills by the state of the board.

## What it can do

- Five scenarios, defined in `scenarios.ts`: `s0` "One desk" (8 days), `s1` "Traffic jam" (15 days), `s2` "Black Friday" (20 days, with an operations lane, a sale, an SLO and an error budget), and the short terminal scenarios `p5` "Five days" (5 days) and `p10` "Ten days" (10 days).
- A board widget, `flowlab.board`, with drag and drop by pointer and a full keyboard path (Tab to a card, Space to pick it up, arrows to choose a column, Space to drop, Esc to cancel). Every move is announced for screen readers.
- Work-in-progress limits per column, with a strict mode that refuses a move into a full column instead of highlighting it; pull orders `fifo`, `cod` (cost of delay) and `cd3` (cost of delay divided by remaining work); deployment policies `train:<days>`, `manual` and `on-merge`; an autopilot that pulls cards every morning up to the limits; moving people between columns (outside their own stage they work at half speed).
- Decision notes (dilemmas) on fixed days, whose options add cards, hire people, spend money, change capabilities, deploy at once or freeze deployments.
- Charts: a cumulative flow diagram, a cycle-time scatter plot, a throughput chart, line charts and an error-budget gauge (`charts.ts`).
- Fifteen "why?" theory cards (`theory.ts`): pull, switching, WIP, cycle time, Little's law, bottleneck, batch size, cost of delay, toil, automation, DORA, error budget, blameless review, the Three Ways and CALMS.
- A debrief (`debrief.ts`) with the run's metrics next to both bots, the counterfactuals, the scenario's goal conditions (`goals.ts`) and an "explain it yourself" question whose answer is checked for key ideas by word stems in both languages.
- Money is shown in roubles in Russian and in dollars in English, at the fixed rate `RUB_PER_USD = 80` (`money.ts`).

The design document describes scenarios S0–S8 (`design/07-methodology-kanban.md` §8); the code implements the five scenarios listed above. The board has no points or badges: it shows consequences and reasons only.

## How it works

The engine is plain TypeScript without the DOM, and the state is a plain serialisable object (`types.ts`).

- `rng.ts` keys every random number by a stream name and a position, for example `cap:DEV-1:5` for the capacity die of `DEV-1` on day 5 (mulberry32 seeded through an xmur3 string hash). This is the common-random-numbers technique: when the learner changes one decision, the dice of everyone else and the events of every day stay the same, so a counterfactual replay differs only because of that decision.
- `sim.ts` is the day engine: `createState(scenario, seed)`, then for each day any number of `act(state, scenario, action)` calls and one `endDay(state, scenario)`. `runToEnd` finishes a run. The rules come from the design document (07 §8.3–8.5) and are written as exported functions: `weinberg(k)` keeps 1, 0.8, 0.6, 0.4 and 0.25 of a person's time for 1 to 5+ parallel tasks (Weinberg, "Quality Software Management", vol. 1); off-skill work goes at `OFF_SKILL = 0.5`; a manual deployment costs the operations engineer `DEPLOY_COST = 2` points; `pFail` gives the failure probability of a deployment batch from the risks of its changes, test automation and batch size; `detectMinutes`, `diagnoseMinutes` and `restoreMinutes` model detection by monitoring (240 minutes without monitoring, 5 minutes with fast-burn SLO alerts), diagnosis that grows with the batch, the absent expert and blame, and restore in 10 minutes with rollback or 120 without.
- `metrics.ts` computes `FlowMetrics`: throughput, cycle and lead time with percentiles, flow efficiency, DORA metrics (deployment frequency, lead time for changes, change failure rate, recovery time), error budget, cost of delay, downtime losses and net money, plus the series for the cumulative flow diagram and a Little's-law check.
- `bots.ts` holds the baseline bot (no limits, first in first out, no improvements, the first option of every dilemma) and the reference bot (limit = people on the stage + 1, pull by CD3, swarming when a queue is at least twice its limit, the listed improvements at once, frequent deployment, the reference option of every dilemma). `passLine` lies between the two bots. `policyTrace`, `replayPolicy` and `counterfactuals` replay the learner's run as a policy, change one decision and compare.
- `board.ts` is the widget. It keeps a run log of actions per day and rebuilds the state with `replayLog`, saves the log through `store.saveSnapshot` under the key `flowlab:<lesson>/<section>`, and records the events `x.flowlab.decision`, `x.flowlab.day`, `x.flowlab.result` and `x.flowlab.predict`. Styles are in `flowlab.css`, card titles in `catalog.ts`.
- `cli.ts` is the terminal side. `FlowSession` is attached to a simulated machine and survives snapshots and reset by replaying its actions. `flowCommand` is the `flow` command with `--help` and a man page; `flowFacts` exposes `facts.flow` (day, finished cards by type, metrics, stations, policies, the routine share of operations over the last ten days, both bots, the pass line and pass flags); `flowSetup` starts a scenario from `TerminalSetup.ext.flow = { scenario, seed? }`.

The module plugs in through `module.ts`, which calls `defineModule({ widgets, commands, facts, setup })`. Engine modules are discovered automatically by `src/core/registry.ts`, and the registry adds the man page of `flow` to the documentation corpus. The contracts are described in [`web/CONTRACTS.md`](../../../CONTRACTS.md), the types in `src/core/types.ts`, and the design source is [`design/07-methodology-kanban.md`](../../../../design/07-methodology-kanban.md) §7–8 and §10.

## Using it on its own

Run the site locally and open a lesson with the board:

```bash
cd web
npm ci
npm run dev        # http://localhost:5173
```

The board of the "One desk" lesson is at `http://localhost:5173/#/lesson/methodology.board`, and the simulator has its own page in the Sandbox section: https://damn.academy/#/sandbox/flowlab.

A lesson embeds the board as a widget section:

```ts
{ id: 'practice', kind: 'widget', widget: 'flowlab.board', props: { scenario: 's1' } }
```

`props` take `scenario` (one of `s0`, `s1`, `s2`, `p5`, `p10`; `s1` by default) and an optional `seed`. A terminal task starts a run with `setup: { ext: { flow: { scenario: 'p5' } } }` and checks a goal over `facts.flow`. The `flow` command supports `status`, `backlog`, `wip <column> <n|none>`, `move <card> <column>`, `pull <column>`, `station <role> <column>`, `auto on|off`, `policy pull fifo|cod|cd3`, `policy deploy train:<days>|manual|on-merge`, `deploy`, `decide <id> <option>`, `next [days]`, `metrics`, `goal` and `reset [seed]`. It exits with 0 on success, 1 when a decision is refused and 2 on a usage error.

The engine can also be driven from TypeScript, for example in a Vitest test, because it does not touch the DOM:

```ts
import { scenario } from '../src/engine/flowlab/scenarios';
import { act, createState, endDay } from '../src/engine/flowlab/sim';
import { metrics } from '../src/engine/flowlab/metrics';
import { bots } from '../src/engine/flowlab/bots';

const sc = scenario('s1');
const s = createState(sc, 7);
act(s, sc, { k: 'wip', stage: 'dev', limit: 2 });
act(s, sc, { k: 'policy', auto: true });
while (!s.finished) endDay(s, sc, { autopull: {} });
console.log(metrics(s, sc).cycleP85, bots(sc, 7).reference.cycleP85);
```

## Tests

- `web/tests/methodology-flowlab.test.ts` checks the randomness, the formulas against the calibration table of 07 §8.4, the "One desk" scenario, moves and limits, determinism and replay, the bots and pass lines, counterfactuals, the "explain it yourself" check and the `flow` command with `facts.flow`, snapshots and reset.
- `web/tests/methodology-practice.test.ts` runs the methodology block's terminal tasks on `flow`.
- `web/tests/learner-feedback-nov29b.test.ts` checks the goal conditions of `s0` and `s1`.
- `web/e2e/smoke.spec.ts` drags a card from the backlog to the next column in a browser (`npm run test:e2e`).

```bash
cd web
npx vitest run tests/methodology-flowlab.test.ts tests/methodology-practice.test.ts
```

None of these tests is gated by an environment variable.

## Contributing

The code lives in `web/src/engine/flowlab`, and the lessons that use it are in `web/src/blocks/methodology`. Before sending a change, `npm run typecheck`, `npm test` and `npm run lint:explainers` must pass in `web`. If a formula changes, update the calibration test and the design document together. The general rules are in [CONTRIBUTING.md](../../../../CONTRIBUTING.md).

## License

[Apache License 2.0](../../../../LICENSE). The project lives in the [damn-academy](https://github.com/damn-academy) GitHub organization, and contributions are welcome.
