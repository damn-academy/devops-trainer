// Tasks of the lambda showcase with reference and wrong definitions, kept
// apart from the lesson so the tests check them (tests/lambda-demo.test.ts).

import type { LambdaTask } from '../../engine/lambda/check';

/** OR on Church booleans, with TRUE and FALSE from the library. */
export const OR_TASK: LambdaTask = {
  id: 'or',
  define: ['OR'],
  allowed: ['TRUE', 'FALSE'],
  cases: [
    { expr: 'OR TRUE TRUE', expect: 'TRUE' },
    { expr: 'OR TRUE FALSE', expect: 'TRUE' },
    { expr: 'OR FALSE TRUE', expect: 'TRUE' },
    { expr: 'OR FALSE FALSE', expect: 'FALSE' },
  ],
};
export const OR_STARTER = 'OR = λp.λq.FALSE\n';
export const OR_REFERENCE = 'OR = λp.λq.p TRUE q\n';
/** Wrong: this is AND. */
export const OR_WRONG = 'OR = λp.λq.p q FALSE\n';

/** SQUARE on Church numerals, with MULT from the library. */
export const SQUARE_TASK: LambdaTask = {
  id: 'square',
  define: ['SQUARE'],
  allowed: ['MULT', 'PLUS'],
  cases: [
    { expr: 'SQUARE 0', expect: '0' },
    { expr: 'SQUARE 1', expect: '1' },
    { expr: 'SQUARE 3', expect: '9' },
    { expr: 'SQUARE 4', expect: '16' },
  ],
};
export const SQUARE_STARTER = 'SQUARE = λn.n\n';
export const SQUARE_REFERENCE = 'SQUARE = λn.MULT n n\n';
/** Wrong: doubles instead of squaring. */
export const SQUARE_WRONG = 'SQUARE = λn.PLUS n n\n';
