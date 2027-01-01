// Starting circuits of the module 7 tasks that the lessons pass to the
// editor. They use only the small builder of the engine, so the lessons can
// import them without pulling the engine into the course chunk.

import { chipDef, circuit, part } from '../../../engine/logic/build';
import type { CircuitFile } from '../../../engine/logic/types';

/**
 * The 4-bit adder task starts with the buses already cut into bits: the
 * splitters of a and b and the merger of s are placed and wired, so the
 * learner places the four FA chips and joins the carries.
 */
export const ADD4_START: CircuitFile = circuit('add4', chipDef('add4', ['a:4', 'b:4', 'cin'], ['s:4', 'cout'],
  [
    part('sa', 'split', { params: { parts: [1, 1, 1, 1] }, x: 110, y: 60 }),
    part('sb', 'split', { params: { parts: [1, 1, 1, 1] }, x: 110, y: 240 }),
    part('ms', 'merge', { params: { parts: [1, 1, 1, 1] }, x: 560, y: 150 }),
  ],
  'a sa.a; b sb.a; ms.y s'));

/** The ALU task of lesson 5 starts with the operation code cut into its bits. */
export const ALU4_START: CircuitFile = circuit('alu4', chipDef('alu4', ['a:4', 'b:4', 'op:4'], ['y:4', 'z', 'n', 'c', 'v'],
  [part('sop', 'split', { params: { parts: [1, 1, 1, 1] }, x: 110, y: 320 })],
  'op sop.a'));
