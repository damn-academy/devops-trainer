// The chips and running presets of the courses. A course ships them in files
// named `logic-specs.ts` anywhere under its block folder (the arch course:
// `blocks/arch/mNN/logic-specs.ts`), exporting `LOGIC_SPECS` (ChipSpec[],
// checks and library chips) and `LOGIC_DEMOS` (Demo[], circuits that already
// run when an editor opens). Specs hold functions, so they cannot cross the
// message boundary of the worker: both the worker entry and the page import
// this file and look specs and demos up by id.

import { DEMOS, type Demo } from '../demos';
import type { ChipSpec } from '../spec';

const files = import.meta.glob<{ LOGIC_SPECS?: (ChipSpec & { builtin?: boolean })[]; LOGIC_DEMOS?: Demo[] }>('../../../blocks/**/logic-specs.ts', { eager: true });

export const COURSE_SPECS: (ChipSpec & { builtin?: boolean })[] = Object.values(files).flatMap((m) => m.LOGIC_SPECS ?? []);
export const COURSE_DEMOS: Demo[] = Object.values(files).flatMap((m) => m.LOGIC_DEMOS ?? []);

export function findDemo(id: string): Demo | undefined {
  return COURSE_DEMOS.find((d) => d.id === id) ?? DEMOS.find((d) => d.id === id);
}
