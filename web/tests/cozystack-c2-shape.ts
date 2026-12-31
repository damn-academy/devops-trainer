// The course shape of «Оператор платформы Cozystack» for the module tests
// (cozystack-c2-mN.test.ts): the shared checks of cozystack-c1-shape.ts with
// this course's block, quiz and lab prefixes and its lab registry.

import { C2_LABS } from '../src/blocks/cozystack/c2/labs';
import type { CourseShape } from './cozystack-c1-shape';

export const C2_SHAPE: CourseShape = { block: 'cozystack-platform-operator', quizPrefix: 'cozy.q.c2-', labPrefix: 'c2.', labs: C2_LABS };
