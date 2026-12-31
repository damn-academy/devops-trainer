// The living-model engine: keyed objects per frame, motions chosen by meaning,
// background processes on a model clock. See README.md.
import './scene.css';

export * from './types';
export { KINDS, defineKind, rect, txt, lines, wrapText, ropeEnds } from './library';
export { place, diff, pickMotion, makeWorld, outside, bboxOf, arc, detachPath, settleMs, DURATION, SEQ_MS } from './motion';
export { ModelClock, stepMs, rateFor, cycleMs, modelAt, IDLE_RATE, SPEEDS, MIN_CYCLE_MS } from './clock';
export { Stage, dropTarget, stepTarget, undoubled, SL, type StageOptions, type ShowOptions } from './stage';
export { plane, planePt, planeProps, planeFrame, planeAt, gridTargets, parseXY, dropOnGrid, PLANE_LIMITS, type PlaneItem, type PlaneProps, type PlaneFam } from './plane';
export * as planeMath from './plane-math';
