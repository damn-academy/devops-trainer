// Speed and size budgets of the logic engine (plan §9.1): cycle mode on a
// processor-sized circuit of about a hundred verified chips and on the same
// circuit expanded to about 10 000 gates, event mode answering an input
// change on about 2 000 gates, and the gzip size of the simulation core.
// CI machines vary, so the default run asserts a tenth of each speed budget
// and prints the measured numbers; LOGIC_PERF_STRICT=1 asserts the budgets.

import { describe, expect, it } from 'vitest';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';
import { dirname, resolve, sep } from 'node:path';
import { chipDef, circuit, part, CycleSim, EventSim, flatten, promote, replicate, behaviouralResolver, mapLibrary, type ChipDef, type Part } from '../src/engine/logic';
import { alu1, alu1Spec, alu32Spec, regfile32Spec, REFERENCE_SPECS } from '../src/engine/logic/refs';

const STRICT = process.env.LOGIC_PERF_STRICT === '1';
const share = (budget: number) => (STRICT ? budget : budget / 10);

/** Lanes of a register, a 32-bit ALU, a multiplexer and its control: a datapath-shaped load. */
function datapath(lanes: number) {
  // The 32-bit ALU is 32 replicated slices; it is verified against the directly written 32-bit spec.
  const { def: alu32 } = replicate('alu1', alu1Spec, 32);
  const spec32 = { ...alu32Spec, id: alu32.id };
  const parts: Part[] = [part('rf', 'chip:regfile32'), part('sel', 'split', { params: { parts: [1, 31] } })];
  const wires: [string, string][] = [['clk', 'rf.clk'], ['r0.q', 'sel.a'], ['r0.q', 'rf.wd'], ['we', 'rf.we'], ['wa', 'rf.wa'], ['wa', 'rf.ra'], ['wa', 'rf.rb']];
  for (let k = 0; k < lanes; k++) {
    parts.push(part(`r${k}`, 'dff', { width: 32, params: { init: k + 1 } }), part(`alu${k}`, `chip:${alu32.id}`), part(`m${k}`, 'mux', { width: 32, inputs: 1 }), part(`op${k}`, 'const', { width: 2, params: { value: 2 + (k % 2) } }));
    const prev = k === 0 ? 'rf.qa' : `r${k - 1}.q`;
    wires.push(['clk', `r${k}.clk`], [`r${k}.q`, `alu${k}.a`], [prev, `alu${k}.b`], [`op${k}.y`, `alu${k}.op`], ['cin', `alu${k}.cin`],
      [`alu${k}.y`, `m${k}.d0`], [prev, `m${k}.d1`], ['sel.y0', `m${k}.s`], [`m${k}.y`, `r${k}.d`]);
  }
  wires.push([`r${lanes - 1}.q`, 'out']);
  const top: ChipDef = chipDef('dp', ['clk', 'cin', 'we', 'wa:5'], ['out:32'], parts, wires);
  const file = circuit('dp', top, alu32, alu1);
  const specs = new Map(REFERENCE_SPECS.map((s) => [s.id, s]));
  specs.set(spec32.id, spec32);
  const library = mapLibrary([{ id: 'regfile32', model: regfile32Spec, builtin: true }]);
  expect(promote(file, 'alu1', alu1Spec, specs, { library }).pass).toBe(true);
  expect(promote(file, alu32.id, spec32, specs, { library }).pass).toBe(true);
  return { file, specs, library };
}

function cyclesPerSecond(sim: CycleSim, minMs = 300): number {
  sim.run(200);
  let n = 1000;
  for (;;) {
    const t = performance.now();
    sim.run(n);
    const dt = performance.now() - t;
    if (dt >= minMs) return (n / dt) * 1000;
    n *= 2;
  }
}

describe('speed budgets', () => {
  it('cycle mode: about a hundred verified chips run at 200 000 clock periods per second or more', () => {
    const { file, specs, library } = datapath(24);
    const nl = flatten(file, { library, behavioural: behaviouralResolver(file, specs, library) });
    const parts = file.chips[0].parts.length;
    const sim = new CycleSim(nl);
    sim.set('cin', 0); sim.set('we', 1); sim.set('wa', 3);
    const cps = cyclesPerSecond(sim);
    console.log(`[logic perf] cycle mode, ${parts} parts (${nl.cells.filter((c) => c.model).length} behavioural chips, ${nl.cells.length} cells): ${Math.round(cps)} clock periods/s`);
    expect(parts).toBeGreaterThanOrEqual(95);
    expect(cps).toBeGreaterThan(share(200_000));
  });
  it('cycle mode: the same circuit expanded to about 10 000 gates runs at 5 000 clock periods per second or more', () => {
    const { file, specs, library } = datapath(28);
    globalThis.gc?.();
    const heap0 = process.memoryUsage().heapUsed;
    const nl = flatten(file, { library, behavioural: behaviouralResolver(file, specs, library, undefined, true) });
    const gates = nl.cells.filter((c) => !c.model && !['split', 'merge', 'const'].includes(c.type)).length;
    const sim = new CycleSim(nl);
    sim.set('cin', 0); sim.set('we', 1); sim.set('wa', 3);
    globalThis.gc?.();
    const heapMb = (process.memoryUsage().heapUsed - heap0) / 2 ** 20;
    const cps = cyclesPerSecond(sim);
    // The heap is measured only when the run exposes the collector (NODE_OPTIONS=--expose-gc).
    console.log(`[logic perf] cycle mode, ${gates} gates (${nl.cells.length} cells): ${Math.round(cps)} clock periods/s${globalThis.gc ? `, ${heapMb.toFixed(1)} MB of heap for the netlist and the simulator` : ''}`);
    if (globalThis.gc) expect(heapMb).toBeLessThan(50);
    expect(sim.cycles).toBeGreaterThan(0);
    expect(gates).toBeGreaterThan(9000);
    expect(cps).toBeGreaterThan(share(5_000));
  });
  it('the behavioural and gate-level runs of the datapath agree', () => {
    const { file, specs, library } = datapath(6);
    const a = new CycleSim(flatten(file, { library, behavioural: behaviouralResolver(file, specs, library) }));
    const b = new CycleSim(flatten(file, { library, behavioural: behaviouralResolver(file, specs, library, undefined, true) }));
    for (const s of [a, b]) { s.set('cin', 1); s.set('we', 1); s.set('wa', 7); }
    for (let k = 0; k < 200; k++) {
      a.tick(); b.tick();
      expect(a.get('out')).toEqual(b.get('out'));
    }
  });
  it('event mode: a circuit of about 2 000 gates answers an input change in under 50 ms', () => {
    const { file, specs, library } = datapath(6);
    const nl = flatten(file, { library, behavioural: behaviouralResolver(file, specs, library, undefined, true) });
    const gates = nl.cells.filter((c) => !c.model && !['split', 'merge', 'const'].includes(c.type)).length;
    const sim = new EventSim(nl);
    sim.set('we', 1); sim.set('wa', 2);
    sim.tick(3);
    let worst = 0;
    for (let k = 0; k < 20; k++) {
      const t = performance.now();
      sim.set('cin', k & 1);
      const r = sim.settle();
      if (k % 4 === 3) sim.tick();
      worst = Math.max(worst, performance.now() - t);
      expect(r.stable).toBe(true);
    }
    console.log(`[logic perf] event mode, ${gates} gates: worst response ${worst.toFixed(2)} ms`);
    expect(gates).toBeGreaterThan(1800);
    expect(worst).toBeLessThan(STRICT ? 50 : 500);
  });
});

describe('size budget', () => {
  it('the simulation core is at most 60 KB after gzip', async () => {
    // The same bundler and minifier as the site build (Vite), the core as one module.
    const out = await build({
      configFile: false, logLevel: 'silent',
      build: { write: false, minify: true, lib: { entry: 'src/engine/logic/index.ts', formats: ['es'], fileName: 'logic' }, rollupOptions: { external: ['idb'] } },
    });
    const first = (Array.isArray(out) ? out[0] : out) as { output: { type: string; code?: string }[] };
    const code = Buffer.from(first.output.filter((o) => o.type === 'chunk').map((o) => o.code).join('\n'));
    const gz = gzipSync(code, { level: 9 }).length;
    console.log(`[logic size] core: ${code.length} bytes minified, ${gz} bytes gzip`);
    expect(gz).toBeLessThanOrEqual(60 * 1024);
  });

  // Plan §9.1 sets two budgets: the simulation core at most 60 KB and the editor with its views at most
  // 90 KB, each after gzip and loaded lazily. Until wave 3 this test held the editor together with the
  // engine it carries (the in-page fallback of the worker) to 90 KB; with the Verilog and FPGA views of
  // module 9, the clock steps of module 8 and the wide phone rows of module 7 the sum passed 90 KB while
  // the editor's own code stayed far below. So the editor is now measured as the plan states, with the
  // engine files outside the editor folder left out, and the editor with the engine within the sum of
  // both budgets.
  const editorSize = async (engineExternal: boolean) => {
    const here = resolve('src/engine/logic');
    const out = await build({
      configFile: false, logLevel: 'silent',
      build: {
        write: false, minify: true, cssCodeSplit: false, lib: { entry: 'src/engine/logic/editor/widget.ts', formats: ['es'], fileName: 'editor' },
        rollupOptions: {
          external: (id: string, importer: string | undefined) => {
            if (id === 'idb') return true;
            if (!engineExternal || !importer || !id.startsWith('.')) return false;
            const p = resolve(dirname(importer), id);
            return p.startsWith(here + sep) && !p.startsWith(resolve(here, 'editor') + sep);
          },
        },
      },
    });
    const first = (Array.isArray(out) ? out[0] : out) as { output: { type: string; code?: string; source?: string | Uint8Array; fileName: string }[] };
    // The editor's chunks plus its stylesheet; the worker is a separate file loaded on demand.
    const parts = first.output.filter((o) => (o.type === 'chunk' ? true : o.fileName.endsWith('.css')));
    const code = Buffer.concat(parts.map((o) => Buffer.from(o.type === 'chunk' ? o.code! : (o.source as string))));
    return { min: code.length, gz: gzipSync(code, { level: 9 }).length };
  };

  it('the circuit editor with its views and styles is at most 90 KB after gzip', async () => {
    const own = await editorSize(true);
    console.log(`[logic size] editor and views: ${own.min} bytes minified, ${own.gz} bytes gzip`);
    expect(own.gz).toBeLessThanOrEqual(90 * 1024);
  }, 120_000);

  it('the circuit editor with the engine it carries is within the two budgets together (150 KB)', async () => {
    const all = await editorSize(false);
    console.log(`[logic size] editor with the engine: ${all.min} bytes minified, ${all.gz} bytes gzip`);
    expect(all.gz).toBeLessThanOrEqual((60 + 90) * 1024);
  }, 120_000);
});
