// The C1 module labs in course order on ONE platform, as a learner who takes
// the course from module 1 to module 12 keeps one saved platform: the lab
// files of groups a (modules 1-4), b (5-8) and c (9-12) run here one after
// another with one shared harness (C1_WALK, cozystack-c1-labs-harness.ts), so
// every lab starts from the tenant the labs before it left. After each lab
// the trace gets a QUOTA line: the tenant's CPU, memory and storage in use
// and every claim with its owner, so a lab that leaves the next one without
// room shows up here before a learner meets it. The capstone runs on a
// platform of its own (CozyLab.platform 'own', cozystack-c1-final-e2e).
//
//   COZYSTACK_KW=/w/kw HEAVY_TEST_TIMEOUT_MS=21600000 COZYSTACK_LAB_LOG=/w/walk.log \
//     npx vitest run tests/cozystack-c1-walk-e2e.test.ts --maxWorkers=1

import './cozystack-c1-walk-env';
import { writeFileSync } from 'node:fs';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { harness, quotaLine, walkStop } from './cozystack-c1-labs-harness';
// In course order; C1_LABS_ONLY narrows the walk as it narrows each file.
import './cozystack-c1-labs-a-e2e.test';
import './cozystack-c1-labs-b-e2e.test';
import './cozystack-c1-labs-e2e.test';

const w = harness('walk');
afterEach(async (ctx) => {
  if (!w.tab) return;
  const line = await quotaLine(w.tab, ctx.task.name.slice(0, 60));
  w.log.push(line);
  console.log(line);
});
// The trace every 15 s, so a run the watchdog kills still leaves it.
let live: ReturnType<typeof setInterval> | undefined;
beforeAll(() => {
  const file = process.env.COZYSTACK_LAB_LOG;
  if (file) live = setInterval(() => { try { writeFileSync(file, w.log.join('\n')); } catch { /* the next tick retries */ } }, 15_000);
});
afterAll(() => { clearInterval(live); walkStop(); });
