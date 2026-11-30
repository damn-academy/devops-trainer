# Process explainer

English · [Русский](README.ru.md)

The process explainer is the shared engine that draws a process as a diagram the learner drives. A block describes a process once as a model: the diagram (nodes, edges, groups), the knobs that change the process, the breaks that stop it, and a `run` function that returns the steps of the process for the given parameters. The engine draws the diagram, lets the learner step forward and back, recomputes the run at once when a knob changes, stops the process at a break, asks "what will happen?" before a change, and opens a card with an explanation for every element. Lessons across all courses use it, from the shell pipeline to DNS, Kubernetes and cloud billing.

## What it can do

- A scrub bar with step back, step forward, to the start, to the end, play and pause, and a speed control.
- Knobs of three kinds (`range`, `toggle`, `choice`), optionally grouped under the part of the system they change and opened only at some levels. After a change, one line "what changed and why" appears next to the knob; it comes from the model's `explainDelta`.
- Breaks that remove nodes and edges from the run; the process then reports where it stopped, under the model's `stopLabel` or a neutral "Stopped".
- "What will happen?" questions (`Prediction`) before a knob change and before a break; the answer is resolved from the recomputed run, not hard-coded.
- A picture built from zero: elements can stay hidden until a later step reveals them. Each step has one focus, moving tokens on the lines (labelled cards for the thing handed over) and a speech callout at the acting node.
- Cards for every node, edge and group ("what it is", "who creates it", "how to look at it", "where it is written"), with links into the offline documentation through `docChip`.
- Pictograms for kinds of participants (browser, server, DNS, router, switch, disk, process, file, folder, user, lock, cloud, container, terminal, database), a legend, a "how to use" note, metrics under the diagram and an optional DevTools-style request waterfall.
- A phone layout: a narrow variant of the diagram when the model provides one, a window that follows the current step, touch targets of at least 32 CSS pixels and a readable minimum label size.
- Keyboard access: every element is focusable and opens with Enter or Space, and Escape closes open popups.

The content linter (`src/core/lint.ts`, `lintModel`) enforces the limits of a model: at most 12 nodes per diagram ("one screen, one idea"), a label on every edge, a card with "what" and "who" on every node, edge and group, breaks and focuses that point at existing elements, and a `run` that works with default parameters and returns steps.

## How it works

- `render.ts` holds `fromModel(model)`, which turns a `ProcessModel` into an `ExplainerReg` for a block's `explainers` list, and `mountModel(root, model, ctx)`, which draws the SVG diagram, the controls, the cards and the popups. It records the events `explainer.step`, `explainer.done`, `explainer.predict`, `param`, `break` and `x.explainer.card`, and calls `ctx.onComplete()` once every step has been seen.
- `geometry.ts` is pure geometry and state folding: edge polylines from box borders and via points, positions along a line, `fold` (element states folded over steps 0..n), `changedElements`, `keepIndex` (which step to stay on after a recompute) and `metricDelta`.
- `tidy.ts` cleans the layout after the fonts are measured: a node label that is too wide shrinks and then wraps onto two lines, every edge label is placed where it overlaps no box and no other label, and the viewBox is fitted to what is drawn.
- `callout.ts` wraps and places the speech callouts (with `backtick` runs set in the mono font) and draws the bubble outline with its tail.
- `icons.ts` holds the pictograms on a 24×24 grid and the default busy animation of each kind of node.
- Styles are in `web/src/styles/explainer.css`.

The types (`ProcessModel`, `Diagram`, `ParamSpec`, `BreakSpec`, `Prediction`, `Step`, `ExplainerCtx`, `ExplainerReg`) are in `web/src/core/types.ts`, and models are declared with `defineModel` from `web/src/core/define.ts`. This folder has no `module.ts`: blocks register their explainers through `defineModule({ explainers: [fromModel(model)] })`, and `src/core/registry.ts` collects them. The contracts are described in [`web/CONTRACTS.md`](../../../CONTRACTS.md), and the design source is [`design/08-multimedia-engine.md`](../../../../design/08-multimedia-engine.md) §3.

## Using it on its own

Run the site locally and open an explainer on its own page:

```bash
cd web
npm ci
npm run dev        # then open http://localhost:5173/#/explainer/demo.pipe
```

Every registered explainer is available at `#/explainer/<id>`, and the engine has its own page in the Sandbox section: https://damn.academy/#/sandbox/explainer.

A working example of a model is `web/src/blocks/demo/pipe.ts` (the pipeline `ls /etc | grep conf`). A block plugs a model in and a lesson shows it in an `explainer` section:

```ts
import { defineModel, defineModule } from '../../core/define';
import { fromModel } from '../../engine/explainer/render';

const pipe = defineModel({ id: 'demo.pipe', block: 'demo', title, diagram, params, breaks, run, explainDelta });

export default defineModule({
  explainers: [fromModel(pipe)],
  lessons: [{ /* … */ sections: [{ id: 'look', kind: 'explainer', explainer: 'demo.pipe' }] }],
});
```

`mountModel` can also be called directly with any element and an `ExplainerCtx` (`level`, optional `params`, `onComplete`, `record`, `openDoc`), which is what the tests do in jsdom.

## Tests

- `web/tests/explainer.test.ts` checks the demo pipeline model and the geometry.
- `web/tests/explainer-tidy.test.ts` checks label placement.
- `web/tests/explainer-visual.test.ts` checks the picture built from zero, focus and callouts, pictograms, legend, intro, knobs, breaks and the stop label, the callout maths, the two gold explainers and that every registered explainer still mounts.
- `web/src/engine/explainer/regression.test.ts` holds regression cases for mounting, callouts and label fitting.
- `web/tests/lint-explainers.test.ts` and `web/tests/explainer-lint-report.test.ts` run the explainer text linter. `npm run lint:explainers` runs the report test and writes `web/explainer-lint-report.json`; concept-order and reading-time findings fail the run, while style, coverage and runtime findings are warnings.
- `web/e2e/smoke.spec.ts`, `web/e2e/open-points.spec.ts`, `web/e2e/business-fixes.spec.ts` and `web/e2e/platform-round2.spec.ts` exercise explainers in a browser (`npm run test:e2e`).

```bash
cd web
npx vitest run tests/explainer.test.ts tests/explainer-tidy.test.ts tests/explainer-visual.test.ts src/engine/explainer/regression.test.ts
npm run lint:explainers
```

None of these tests is gated by an environment variable.

## Contributing

The engine lives in `web/src/engine/explainer`, and the models live in the blocks under `web/src/blocks/*/explainers` or next to the lessons. Before sending a change, `npm run typecheck`, `npm test` and `npm run lint:explainers` must pass in `web`, and a changed diagram should be looked at in a browser on a wide screen and on a phone. The general rules are in [CONTRIBUTING.md](../../../../CONTRIBUTING.md).

## License

[Apache License 2.0](../../../../LICENSE). The project lives in the [damn-academy](https://github.com/damn-academy) GitHub organization, and contributions are welcome.
