// A hard limit for the heavy cozystack tests (kube.wasm and cozy.wasm runs,
// browsers). vitest's own timeouts are timers of the test's event loop: when
// a Go wasm program or a stuck await never yields, they never fire, and a run
// once waited 44 hours. The watchdog runs on its own thread, prints the
// reason and kills the test process, so vitest reports the file as failed.
import { Worker } from 'node:worker_threads';
import { afterAll, beforeAll } from 'vitest';

const WATCHDOG = `
const { workerData, parentPort } = require('node:worker_threads');
const fs = require('node:fs');
const timer = setTimeout(() => {
  fs.writeSync(2, '\\nHARD TIMEOUT: ' + workerData.label + ' ran longer than ' + workerData.ms / 1000 + ' s; killing the test process\\n');
  process.kill(workerData.pid, 'SIGKILL');
}, workerData.ms);
parentPort.on('message', () => { clearTimeout(timer); process.exit(0); });
`;

/** Kill this test file's process if it runs longer than `ms` (default HEAVY_TEST_TIMEOUT_MS or 30 minutes). */
export function hardTimeout(label: string, ms = Number(process.env.HEAVY_TEST_TIMEOUT_MS ?? 30 * 60_000)): void {
  let worker: Worker | undefined;
  beforeAll(() => {
    worker = new Worker(WATCHDOG, { eval: true, workerData: { label, ms, pid: process.pid } });
    worker.unref();
  });
  afterAll(async () => {
    worker?.postMessage('done');
    await worker?.terminate();
  });
}
