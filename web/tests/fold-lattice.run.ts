// Run by tests/fold-kernel.test.ts in a separate node process with a time limit: the layer
// search is synchronous, so a test in the same process could not be stopped if it ran long.
import { collapseDesign } from '../src/blocks/origami/models/design/kit';
import { bpLatticePattern } from '../src/blocks/origami/models/design/patterns';
import { applyOp } from '../src/engine/fold/ops/apply';
import { initialState } from '../src/engine/fold/state';

// The lattice size is the first argument (5 when it is missing).
const n = Number(process.argv[2] ?? 5);
const creases = bpLatticePattern(n).map((c) => ({ ...c, assign: 'U' as const }));
const t0 = performance.now();
const s = applyOp(initialState({ shape: 'square', sizeCm: [15, 15], front: 'paper.red', back: 'paper.white' }), collapseDesign(creases), 0).state;
const ms = performance.now() - t0;
const xs = s.Vf.map((p) => p[0]);
const ys = s.Vf.map((p) => p[1]);
console.log(
  JSON.stringify({
    ms,
    faces: s.FV.length,
    unassigned: s.EA.filter((a) => a === 'U').length,
    w: Math.max(...xs) - Math.min(...xs),
    h: Math.max(...ys) - Math.min(...ys),
  }),
);
