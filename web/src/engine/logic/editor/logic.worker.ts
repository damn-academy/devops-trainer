// The worker entry of the circuit editor: the engine's worker protocol
// (worker.ts serves requests as soon as it runs in a worker) with the chips
// of the courses registered, so a lesson checks a circuit against its spec by id.

import { COURSE_SPECS } from './course';
import { registerSpecs } from '../worker';

registerSpecs(COURSE_SPECS);
