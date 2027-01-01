# The fold engine

The fold engine of the origami course folds a model from the flat sheet step by step and gives every view of it from the same data: the 2D diagram in Yoshizawa–Randlett notation, the 3D build the learner steps through, the self-check after each step and the catalogue card. Because all of them come from one sequence of steps, the diagram never disagrees with the animation, and a diagram that cannot be folded does not get into the course. The full contract is `arts/origami/FOLD-ENGINE.md`; this file explains how to write a model, how to run the fold test and how to read its errors.

## How a model is written

A model is one file under `web/src/blocks/origami/models/<category>/<slug>.ts` that exports one `ModelDef` constant named after the slug in camelCase. Bases live in `models/bases/`, units of modular models anywhere under `models/`. The catalogue, the model pages and the fold test find every such file by themselves, so a new model needs no registration. A page loads only the model files it shows; it finds them through the generated index `model-index.gen.ts` (the file of each model and the models it needs) and `catalog-index.gen.ts` (the catalogue cards). After adding or changing a model, regenerate both with `UPDATE_MODEL_INDEX=1 npx vitest run tests/origami-model-index.test.ts`; the same test fails while they are stale.

The model describes the paper, the steps and the result it must reach:

```ts
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { use, valley, insideReverse } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const crane: ModelDef = {
  id: 'origami.model.crane',
  title: bi('Журавль', 'Crane'),
  blurb: bi('…', '…'),
  origin: { kind: 'traditional', note: bi('…', '…'), sources: ['senbazuru-met'] },
  catalog: { category: 'traditional', tags: ['bird'], sheets: 1, bases: ['origami.base.bird'], techniques: ['origami.inside-reverse'] },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.crimson', back: 'paper.white' },
  difficulty: 2,
  minutes: 15,
  steps: [use('origami.base.bird'), { do: [insideReverse({ /* … */ })], say: bi('…', '…'), check: bi('…', '…') }],
  expect: { flat: { silhouette: [/* the outline of the folded model */], tol: 0.01 } },
};
```

Each step names where a fold goes by references to the paper, not by coordinates: corners and midpoints of the sheet (`P.corner('bl')`, `P.mid('top')`), earlier creases by name (`L.crease('diag')`), and fold lines built by the Huzita–Justin operations (`O1`…`O7` in `axioms.ts`, the shortcuts `L.through`, `L.foldCornerTo`, `L.foldEdgeTo` in `refs.ts`). A paper point stays the same point of the paper however the sheet is folded later, so the same step reads correctly after any earlier fold. `use('origami.base.bird')` starts a model from a base and repeats the base's steps in the diagram.

A model from several sheets lists them in `paper.sheets`, each with its shape, colours and place (`at`, `rotate`). Sheet k has its own paper coordinates, `P.sheet(k, x, y)`, so every reference names one point of one sheet. Every sheet folds on its own, and `weave({ piece, to, rotate, stacks })` moves the sheet that holds the point `piece` as one rigid body to the point `to`, turned by `rotate` degrees. Each list in `stacks` names the layers at one crossing from the top down, by paper points; sheets the stacks do not mention end up with the moved sheet on top (`under: true` puts it below). Sheets that hold each other in a ring, such as the four strips of the Fröbel star, are drawn correctly because the weave splits the faces where the sheets cross (`new-year/froebel-star.ts`, `new-year/woven-heart.ts`).

An ordinary fold takes `stacks` as well: a strip end that is threaded through a loop or slid into a pocket of another sheet names, by paper points, the layers it comes to lie between, and the fold splits the faces where the sheets cross, as the weave does. The second woven square and the eight flat points of the Fröbel star are folded this way. The star's eight tips use the shaping `cone`: `{ kind: 'cone', region, line }` winds the tagged strip end into a cone that starts at `line` (across the strip), rises clear of the model and narrows towards its tip (`turns` and `height` set its shape). The cone leaves the flat state as it is: only the mesh of the strip end is cut finer and wound, so the flat checks still apply to the state before shaping and the collision check to the wound pose.

Every step has `say` in both languages, and every step that changes the paper has `check`: a sentence about what the learner sees when the step went right. A step may list `mistakes`, the usual wrong moves; the self-check draws each of them with the engine beside the correct result.

The catalogue reads `catalog`: `bases` take base ids (`origami.base.bird`), `techniques` take concept ids from `web/src/blocks/origami/concepts.ts` (`origami.squash`, `origami.petal-fold`), and `origin.sources` takes source ids from `web/src/blocks/origami/sources.ts`. An id outside those lists fails the catalogue test. A model with `catalog.hidden: true` (exam models) or the category `demo` or `exam` is folded and tested like any other but never appears in the catalogue.

## How the fold test is run

The fold test is `web/tests/origami-models.test.ts`. It folds every model, base and unit from the flat sheet and checks that every state is flat, that the paper never tears and never passes through itself, that the result matches `expect`, that the crease pattern folds flat, that the diagram is complete in both languages, and that the timeline is computed within 1.5 seconds. Heavy runs go to the shared pod, never to a laptop:

```sh
/w/orun.sh /w/<your-dir>/web npx vitest run tests/origami-models.test.ts
/w/orun.sh /w/<your-dir>/web npx vitest run tests/origami-models.test.ts -t origami.model.crane
```

The second form runs the tests whose names contain the model id. The catalogue has its own test, `web/tests/fold-catalog.test.ts`, which checks the addresses, the filters, the search and the ids of bases, techniques and sources.

## How to read the errors

An error names the step and the operation, counted from 1 after `use()` is expanded, and then the reason in words, for example `step 7 (petal): the layers cannot be ordered (taco-taco) near (0.354, 0.354): the paper would have to pass through itself`. The coordinates are in the folded frame of the sheet, where the flat sheet runs from (0, 0) at the bottom left corner to (1, 1) at the top right corner.

- **the layers cannot be ordered … the paper would have to pass through itself.** The layer solver found no order of the layers that keeps the paper from crossing itself near that point. Usually the step moves too few layers (a flap is folded while a layer joined to it stays behind) or too many; check `layers` and the moving point.
- **the creases do not fold flat at the paper point … the paper would tear or stretch.** The creases that meet at that point of the paper break Kawasaki's theorem: the step asks for a fold that real paper cannot make there. A crease is missing, usually one that continues the fold line into a hidden layer, or a precrease is used where the paper has none.
- **no paper under the moving point.** The point that names the moving flap lies outside the folded model; it often lies on the other half after a turn-over.
- **the fold line does not cross the layers that move.** The fold line misses the flap: the reference names a different crease or edge than intended, or a `pick` chose the other solution of a Huzita–Justin operation.
- **the result does not match `expect`.** The model folded, but its outline is not the declared one. Compare the picture the test writes to `web/test-results/origami/<id>.png` with the silhouette and decide which is wrong; never copy the engine's outline into `expect` without looking at it.

The engine reports the first failing step only. When a step fails, fix that step and run the test again: the later steps may depend on it.
