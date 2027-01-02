// The worker entry of the circuit editor: the engine's worker protocol
// (worker.ts serves requests as soon as it runs in a worker) with the chips
// of the courses registered, so a lesson checks a circuit against its spec by id.

import { COURSE_SPECS } from './course';
import { registerSpecs, setCosimLoader } from '../worker';

registerSpecs(COURSE_SPECS);
// The processor check of module 11 loads the rvlab engine inside the worker, on the first request that needs it.
setCosimLoader(() => import('../cosim-run'));
