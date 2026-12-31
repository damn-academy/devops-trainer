// Tasks of the machine showcase with their reference and wrong solutions,
// kept apart from the lesson so the tests check them (tests/machine-demo.test.ts).

import { bi } from '../../core/i18n';
import type { MachineTask } from '../../engine/machine/check';

/** Print the larger of two numbers read by IN. Numbers 0–60 keep b − a inside the signed byte. */
export const MAX_TASK: MachineTask = {
  id: 'max2',
  profile: 'toycpu',
  limit: 200,
  cases: [
    { input: [3, 9], expect: 'machine.out[0] = 9', label: bi('входы 3 и 9', 'inputs 3 and 9') },
    { input: [9, 3], expect: 'machine.out[0] = 9', label: bi('входы 9 и 3', 'inputs 9 and 3') },
    { input: [5, 5], expect: 'machine.out[0] = 5', label: bi('два равных числа', 'two equal numbers') },
  ],
  gen: (rng) => {
    const a = rng.int(0, 60);
    const b = rng.int(0, 60);
    return { input: [a, b], expect: `machine.out[0] = ${Math.max(a, b)}` };
  },
  genCount: 6,
};

export const MAX_STARTER = `; Read two numbers and print the larger one
        IN
        OUT
        HALT
`;

export const MAX_REFERENCE = `; Read two numbers and print the larger one
        IN
        STORE a
        IN
        STORE b
        SUB a          ; A = b - a
        JN first       ; negative: a is larger
        LOAD b
        OUT
        HALT
first:  LOAD a
        OUT
        HALT
a:      DATA 0
b:      DATA 0
`;

/** Wrong: compares in the wrong direction, so it prints the smaller number. */
export const MAX_WRONG = `        IN
        STORE a
        IN
        STORE b
        SUB a
        JN first
        LOAD a
        OUT
        HALT
first:  LOAD b
        OUT
        HALT
a:      DATA 0
b:      DATA 0
`;
