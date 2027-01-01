// Fidelity: the riscv-tests suites rv32ui, rv32um, rv32ua, rv32mi and rv32si
// in the physical-memory environment `p`, and rv32ui, rv32um, rv32ua also in
// the virtual-memory environment `v` (a small supervisor with Sv32 paging),
// run on rvlab. The ELF files are built by riscv-tests/build.sh; the workflow
// rvlab-riscv-tests does it in CI. Point RVLAB_TESTS_DIR at them; without the
// variable the suite is skipped, so `npm test` stays fast.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { loadElf, parseElf } from './elf';
import { Machine } from './machine';

const DIR = process.env.RVLAB_TESTS_DIR;
const files = DIR ? readdirSync(DIR).filter((f) => /^rv32(ui|um|ua|mi|si)-[pv]-/.test(f)).sort() : [];
const passed: Record<string, number> = {};

function runRiscvTest(bytes: Uint8Array) {
  const m = new Machine({ pmp: 16, stopOnUnhandledTrap: false, tohost: parseElf(bytes).symbols.tohost });
  loadElf(m, bytes);
  const r = m.run(10_000_000);
  return { code: m.halted?.code ?? -1, reason: m.halted?.reason ?? r.reason, counts: m.counts };
}

describe.skipIf(!DIR)('riscv-tests on rvlab', () => {
  it('found every suite', () => {
    for (const s of ['rv32ui-p', 'rv32ui-v', 'rv32um-p', 'rv32um-v', 'rv32ua-p', 'rv32ua-v', 'rv32mi-p', 'rv32si-p']) expect(files.some((f) => f.startsWith(`${s}-`)), s).toBe(true);
  });
  for (const f of files)
    it(f, () => {
      const r = runRiscvTest(new Uint8Array(readFileSync(join(DIR!, f))));
      expect({ reason: r.reason, failedTest: r.code }).toEqual({ reason: 'exit', failedTest: 0 });
      // The `v` environment maps pages on demand, so a test that passed under it took page faults in S-mode.
      if (f.includes('-v-')) expect(Object.keys(r.counts).some((k) => /^exception:1[235]:S$/.test(k))).toBe(true);
      const suite = f.slice(0, 8);
      passed[suite] = (passed[suite] ?? 0) + 1;
    });
  afterAll(() => {
    console.log(`riscv-tests passed: ${Object.entries(passed).map(([k, v]) => `${k} ${v}`).join(', ')}; total ${Object.values(passed).reduce((a, b) => a + b, 0)} of ${files.length}`);
  });
});
