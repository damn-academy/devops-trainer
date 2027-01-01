// The semi engine: models of semiconductors and analog circuits for the
// course arch (plan §9.4). This package holds the circuit solver (modified
// nodal analysis with capacitors, diodes and LEDs), its facts
// (semi.facts/v1) and the breadboard widget «Цепь». The particle lattice
// and the p-n junction solver live in lattice.ts and junction.ts (module 3),
// the MOSFET cross-section in mosfet.ts (module 4).
// See README.md.

import type { WidgetReg } from '../../core/types';
import { lazyWidget } from '../v86/lazy';

export * from './circuit';
export { semiFacts, semiScope, SEMI_FACTS_SCHEMA, type SemiState, type ChargeFact } from './facts';
export {
  runBoard, boardFacts, toCircuit, parseValue, si, num, currentsAt, allPoints, pointId, pointPos, KIND_NAMES, KIND_UNIT,
  type BoardKind, type BoardPart, type BoardLayout, type BoardPin, type BoardRun, type TransientSpec,
} from './board';
export type { BreadboardProps, BoardGoal } from './breadboard';
// Module 3: silicon data and the particle lattice, and the one-dimensional p-n junction solver.
export * as lattice from './lattice';
export * as junction from './junction';
// Module 4: the two-dimensional cross-section of a long-channel MOSFET (charge-sheet model and Poisson–Boltzmann columns).
export * as mosfet from './mosfet';

/** The widget `semi.breadboard`, loaded on the first page that shows it. A module that uses it lists SEMI_WIDGETS in its _WIDGETS. */
export const SEMI_WIDGETS: WidgetReg[] = [
  { ...lazyWidget('semi.breadboard', async () => (await import('./breadboard')).mountBreadboard as never), reportsReady: true },
];
